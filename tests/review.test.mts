import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  analyze,
  toggleBooking,
  baseline,
  booking,
  cases,
  comments,
  draftFor,
  suggestions,
} from '../src/app/demo/review.ts';
import {
  computeConversionScore,
  computeFreshness,
  computeGeoMentions,
} from '../src/lib/scoring.ts';

test('each sample has one label, and every reviewed ID exists exactly once', () => {
  const ids = new Set(comments.map((row) => row.id));
  assert.equal(ids.size, 88);
  assert.equal(ids.size, comments.length);
  assert.equal(new Set(cases.map((c) => c.id)).size, cases.length);
  for (const { id } of cases) assert.ok(ids.has(id));
  assert.equal(
    Object.values(baseline.counts).reduce((sum, n) => sum + n),
    ids.size,
  );
  assert.equal(baseline.counts[booking], 4);
  assert.equal(baseline.rawScore, 239);
});

test('changing the New York label moves exactly one row and adds 10 − 3 points', () => {
  const review = analyze({ 6: booking });
  assert.equal(review.counts[booking], 5);
  assert.equal(review.rows.find((r) => r.id === 6)?.location, 'New York');
  assert.equal(review.counts.GEOGRAPHIC_MENTION, 3);
  assert.equal(review.rawScore, baseline.rawScore + 7);
  assert.deepEqual(
    review.rows.filter((r) => r.original !== r.category).map((r) => r.id),
    [6],
  );
  assert.deepEqual(analyze({}), baseline);
});

test('the example review removes three false positives and recovers two questions', () => {
  const reviewed = analyze(suggestions);
  assert.deepEqual(
    reviewed.rows.filter((r) => r.category === booking).map((r) => r.id),
    [6, 11, 35],
  );
  assert.equal(reviewed.rawScore, 224);
  assert.match(
    draftFor(reviewed),
    /how to book, whether virtual visits are available, and which insurance/,
  );
  assert.doesNotMatch(draftFor(analyze({ ...suggestions, 35: 'GENERAL' })), /insurance/);
  assert.equal(
    draftFor(analyze({ ...suggestions, 6: 'GENERAL', 11: 'GENERAL', 35: 'GENERAL' })),
    '',
  );
});

test('scoring handles zero views, invalid dates and multi-place labels', () => {
  assert.equal(computeConversionScore(baseline.counts, 0).densityScore, 0);
  assert.equal(computeFreshness(['invalid']).lastCommentDate, null);
  assert.deepEqual(computeGeoMentions(['Boston, NYC', 'Boston', null]), [
    { location: 'Boston', count: 2 },
    { location: 'NYC', count: 1 },
  ]);
});

test('unchecking a corrected miss restores its original location label', () => {
  const row = analyze(suggestions).rows.find((r) => r.id === 6)!;
  assert.equal(toggleBooking(row, booking), 'GEOGRAPHIC_MENTION');
  assert.equal(
    toggleBooking(baseline.rows.find((r) => r.id === 2)!, 'GRATITUDE_ENGAGEMENT'),
    'GRATITUDE_ENGAGEMENT',
  );
});
