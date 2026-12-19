import { hasAccess, unauthorized } from '@/lib/access';
import { classifyComments } from '@/lib/ai';
import {
  countCategories,
  computeConversionScore,
  computeFreshness,
  computeAverageIntentScore,
  computeGeoMentions,
} from '@/lib/scoring';

interface InputComment {
  text: string;
  publishedAt: string;
}

function validComments(rows: unknown): rows is InputComment[] {
  return (
    Array.isArray(rows) &&
    rows.length > 0 &&
    rows.length <= 100 &&
    rows.every(
      (row) =>
        typeof row?.text === 'string' &&
        row.text.length <= 10000 &&
        typeof row.publishedAt === 'string',
    )
  );
}

export async function POST(req: Request) {
  if (!(await hasAccess())) return unauthorized();
  const { comments, viewCount = 0 } = (await req.json().catch(() => null)) ?? {};
  if (!validComments(comments) || !Number.isSafeInteger(viewCount) || viewCount < 0) {
    return Response.json(
      { error: 'Expected 1–100 comments and a valid view count.' },
      { status: 400 },
    );
  }
  try {
    const classifications = await classifyComments(comments.map((row) => row.text));
    const categoryCounts = countCategories(classifications);
    return Response.json({
      classifications,
      categoryCounts,
      ...computeConversionScore(categoryCounts, viewCount),
      averageIntentScore: computeAverageIntentScore(classifications.map((row) => row.intent_score)),
      geoMentions: computeGeoMentions(classifications.map((row) => row.location)),
      freshness: computeFreshness(comments.map((row) => row.publishedAt)),
    });
  } catch {
    return Response.json(
      { error: 'No complete classification was returned. Please retry the scan.' },
      { status: 502 },
    );
  }
}
