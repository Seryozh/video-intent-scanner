import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const cookieName = 'scanner-session';
const lifetime = 60 * 60 * 8;

function matches(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function signature(expires: string, secret: string) {
  return createHmac('sha256', secret)
    .update('scanner:' + expires)
    .digest('hex');
}

export async function hasAccess() {
  const password = process.env.SCANNER_PASSWORD;
  const token = (await cookies()).get(cookieName)?.value;
  if (!password || !token) return false;
  const [expires, mac] = token.split('.');
  return Number(expires) > Date.now() && !!mac && matches(mac, signature(expires, password));
}

export async function startSession(input: string) {
  const password = process.env.SCANNER_PASSWORD;
  if (!password || !matches(input, password)) return false;

  const expires = String(Date.now() + lifetime * 1000);
  (await cookies()).set(cookieName, expires + '.' + signature(expires, password), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: lifetime,
    path: '/',
  });
  return true;
}

export async function endSession() {
  (await cookies()).delete(cookieName);
}

export function unauthorized() {
  return Response.json({ error: 'Sign in to the private scanner first.' }, { status: 401 });
}
