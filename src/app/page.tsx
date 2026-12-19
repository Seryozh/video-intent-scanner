import Link from 'next/link';
import { redirect } from 'next/navigation';
import { hasAccess, startSession, endSession } from '@/lib/access';
import Scanner from '@/components/Scanner';

async function unlock(data: FormData) {
  'use server';
  const ok = await startSession(String(data.get('password') ?? ''));
  redirect(ok ? '/' : '/?error=1');
}

async function logout() {
  'use server';
  await endSession();
  redirect('/');
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  if (!process.env.SCANNER_PASSWORD) redirect('/demo');
  if (await hasAccess()) return <Scanner logout={logout} />;

  return (
    <main className="min-h-screen grid place-items-center p-6">
      <div className="max-w-sm w-full space-y-6">
        <h1 className="font-semibold text-3xl">Video Intent Scanner</h1>
        <Link href="/demo" className="text-emerald-300 underline">
          Open the guided demo
        </Link>
        <form action={unlock} className="mt-8 grid gap-3">
          <label htmlFor="password">Private scanner password</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="rounded bg-slate-800 p-3"
          />
          {error && <p role="alert">Incorrect password. Try again.</p>}
          <button className="bg-emerald-300 text-slate-950 font-medium rounded p-3">Sign in</button>
        </form>
      </div>
    </main>
  );
}
