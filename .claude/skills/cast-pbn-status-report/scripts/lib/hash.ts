import { createHash } from 'node:crypto';

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function contentHash(html: string): string {
  return sha256(html
    .replace(/_generated_at: [^|<]+/g, '_generated_at: ZERO')
    .replace(/_last_refresh_attempt_at: [^|<]+/g, '_last_refresh_attempt_at: ZERO')
    .replace(/_renderer_content_hash: [a-f0-9]{64}/g, '_renderer_content_hash: ZERO'));
}

export function stableJson(value: object): string {
  return `${JSON.stringify(sortValue(value), null, 2)}\n`;
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => [key, sortValue(entry)]));
  }
  return value;
}
