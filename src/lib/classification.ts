import { INTENT_WEIGHTS, type ClassifiedComment, type IntentCategory } from './types.ts';

export function isCategory(value: unknown): value is IntentCategory {
  return typeof value === 'string' && Object.hasOwn(INTENT_WEIGHTS, value);
}

export class InvalidClassification extends Error {}

// The provider may reorder rows. Only score a complete, one-to-one match to the input.
export function parseClassifications(content: string, expected: number): ClassifiedComment[] {
  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch {
    throw new InvalidClassification('Invalid JSON');
  }
  if (
    !data ||
    typeof data !== 'object' ||
    !('classifications' in data) ||
    !Array.isArray(data.classifications) ||
    data.classifications.length !== expected
  ) {
    throw new InvalidClassification('Expected one label per comment');
  }

  const rows: ClassifiedComment[] = [];
  for (const item of data.classifications) {
    if (!item || typeof item !== 'object') throw new InvalidClassification('Invalid row');
    const { comment_index, category, intent_score, location, key_phrase } = item;
    if (
      !Number.isInteger(comment_index) ||
      comment_index < 0 ||
      comment_index >= expected ||
      rows[comment_index] ||
      !isCategory(category) ||
      !Number.isInteger(intent_score) ||
      intent_score < 1 ||
      intent_score > 10 ||
      typeof key_phrase !== 'string' ||
      !(location === null || typeof location === 'string')
    ) {
      throw new InvalidClassification('Invalid or duplicate classification');
    }
    rows[comment_index] = { comment_index, category, intent_score, location, key_phrase };
  }
  return rows;
}
