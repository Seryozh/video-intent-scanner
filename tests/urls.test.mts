import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseYouTubeInput } from '../src/lib/url-parser.ts';

test('long, short and embedded links identify the same video', () => {
  const id = 'l5YQOwGbDAk';
  for (const url of [
    'youtu.be/' + id + '?t=30',
    'https://www.youtube.com/watch?v=' + id + '&list=123',
    'youtube.com/shorts/' + id,
    'youtube.com/embed/' + id,
  ]) {
    assert.deepEqual(parseYouTubeInput(url), { type: 'videoId', value: id });
  }
});

test('handles are distinct from video IDs and unrelated hosts are rejected', () => {
  assert.deepEqual(parseYouTubeInput('@usamasyed'), { type: 'handle', value: 'usamasyed' });
  assert.equal(parseYouTubeInput('https://example.com/watch?v=l5YQOwGbDAk').type, 'unknown');
});
