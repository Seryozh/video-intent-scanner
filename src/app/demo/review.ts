import { isCategory } from '../../lib/classification.ts';
import { countCategories, computeConversionScore } from '../../lib/scoring.ts';
import type { IntentCategory } from '../../lib/types.ts';
import sample from './sample.json' with { type: 'json' };

export const video = {
  id: 'l5YQOwGbDAk',
  title: 'Why Your Lips Are ALWAYS Dry',
  channel: 'Dr. Usama Syed',
  views: 141343,
  commentCount: 444,
};

export const comments = sample.map(({ id, text, category, location }) => {
  if (!isCategory(category)) throw new Error('Unknown label for comment ' + id);
  return { id, text, category, location };
});

export const booking = 'BOOKING_INTENT';
export type Decisions = Partial<Record<number, IntentCategory>>;

// Explicit editorial judgments on six edge cases, separate from the original labels.
export const cases = [
  {
    id: 6,
    suggested: booking,
    topic: 'how to book',
    reason: 'The viewer asks how to book. New York is context.',
  },
  {
    id: 11,
    suggested: booking,
    topic: 'whether virtual visits are available',
    reason: 'The question is whether virtual visits are available.',
  },
  {
    id: 35,
    suggested: booking,
    topic: 'which insurance plans are accepted',
    reason: 'Insurance could determine whether this viewer can book.',
  },
  {
    id: 1,
    suggested: 'GENERAL',
    reason: 'The viewer wants contact details but never mentions a visit.',
  },
  {
    id: 2,
    suggested: 'GRATITUDE_ENGAGEMENT',
    reason: 'Enthusiasm for the app alone says little about booking.',
  },
  { id: 50, suggested: 'GENERAL', reason: 'This person says they already booked.' },
] as const;

export const suggestions: Decisions = Object.fromEntries(cases.map((c) => [c.id, c.suggested]));

export function analyze(decisions: Decisions) {
  const rows = comments.map((row) => ({
    ...row,
    original: row.category,
    category: decisions[row.id] ?? row.category,
  }));
  const counts = countCategories(rows);
  const { rawScore, densityScore } = computeConversionScore(counts, video.views);
  return { rows, counts, rawScore, densityScore };
}

export type Report = ReturnType<typeof analyze>;
export const baseline = analyze({});

export function toggleBooking(
  row: Report['rows'][number],
  suggested: IntentCategory,
): IntentCategory {
  if (row.category !== booking) return booking;
  if (row.original !== booking) return row.original;
  return suggested === booking ? 'GENERAL' : suggested;
}

// This is a deterministic template. It makes no claims about a clinician's services.
export function draftFor({ rows }: Report) {
  const ids = new Set(rows.filter((row) => row.category === booking).map((row) => row.id));
  if (!ids.size) return '';
  const questions = cases.flatMap((item) =>
    ids.has(item.id) && 'topic' in item ? [item.topic] : [],
  );
  const topics = questions.length ? new Intl.ListFormat('en').format(questions) : 'appointments';
  return (
    'For questions about ' +
    topics +
    ', contact the office directly at [clinic link]. ' +
    'Please keep personal health details out of the comments.'
  );
}
