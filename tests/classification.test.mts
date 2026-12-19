import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classifyComments } from '../src/lib/ai.ts';
import { InvalidClassification, parseClassifications } from '../src/lib/classification.ts';

const row = {
  comment_index: 0,
  category: 'BOOKING_INTENT',
  intent_score: 9,
  location: 'New York',
  key_phrase: 'book a visit',
};
const other = { ...row, comment_index: 1, category: 'GENERAL' };
const response = (...classifications: unknown[]) => JSON.stringify({ classifications });

test('preserves location and pairs reordered labels with the right source text', () => {
  assert.deepEqual(parseClassifications(response(other, row), 2), [row, other]);
});

for (const [name, content] of Object.entries({
  'malformed JSON': '{',
  'missing comment': response(row),
  'duplicate index': response(row, row),
  'out-of-range index': response(row, { ...other, comment_index: 2 }),
  'unknown category': response(row, { ...other, category: 'OTHER' }),
  'bad intent score': response(row, { ...other, intent_score: 11 }),
  'invalid location': response(row, { ...other, location: 4 }),
})) {
  test('rejects ' + name + ' before scoring', () => {
    assert.throws(() => parseClassifications(content, 2), InvalidClassification);
  });
}

test('retries a partial batch once, then rejects persistent invalid output', async (t) => {
  const previous = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = 'test-only';
  t.after(() => {
    if (previous === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = previous;
  });
  const reply = (content: string) => Response.json({ choices: [{ message: { content } }] });
  const request = t.mock.method(globalThis, 'fetch', async () => reply(response(row)));
  request.mock.mockImplementationOnce(async () => reply(response(other, row)), 1);
  const input = ['Can I book a visit?', 'What camera did you use?'];
  assert.deepEqual(await classifyComments(input), [row, other]);
  assert.equal(request.mock.callCount(), 2);
  await assert.rejects(classifyComments(input), InvalidClassification);
  assert.equal(request.mock.callCount(), 4);
});
