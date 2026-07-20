import { sha256, stableJsonForHash } from '../../../../hooks/infrastructure/hash-canonical';

export function contentHash(html: string): string {
  return sha256(html
    .replace(/_generated_at: [^|<]+/g, '_generated_at: ZERO')
    .replace(/_last_refresh_attempt_at: [^|<]+/g, '_last_refresh_attempt_at: ZERO')
    .replace(/_renderer_content_hash: [a-f0-9]{64}/g, '_renderer_content_hash: ZERO'));
}

export function stableJson(value: object): string {
  // hash-canonical keeps its JsonValue type module-private, so `object` cannot be
  // proven assignable; callers pass plain JSON-shaped objects.
  return stableJsonForHash(value as never);
}
