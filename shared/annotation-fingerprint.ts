import { createHash } from 'node:crypto';

/**
 * The three annotation fields the fingerprint covers. An annotation carries more than this - id,
 * pageUrl, status, timestamps - and none of it is hashed, so a re-pull that only moves `updatedAt`
 * still recomputes to the same digest.
 */
export interface FingerprintedAnnotation {
  comment: string;
  targetType: string;
  target: Record<string, unknown>;
}

type CanonicalValue = string | number | boolean | null | CanonicalValue[] | { [key: string]: CanonicalValue };

function canonicalize(value: unknown): CanonicalValue {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === 'object') {
    const source = value as Record<string, unknown>;
    const sorted: { [key: string]: CanonicalValue } = {};
    for (const key of Object.keys(source).sort()) sorted[key] = canonicalize(source[key]);
    return sorted;
  }
  return value as CanonicalValue;
}

/**
 * Stable identity of an annotation's request: SHA-256 over the canonical JSON of exactly
 * `comment`, `targetType`, and `target`, with every object key sorted at every depth so two
 * serializations of the same request agree regardless of property order.
 *
 * Recorded manifest digests are recomputed against this recipe to prove a closure names the
 * annotation it claims, so the byte sequence hashed here is a compatibility contract - changing
 * the field set, the ordering rule, or the serialization invalidates every recorded fingerprint.
 */
export function annotationFingerprint(annotation: FingerprintedAnnotation): string {
  const canonical = JSON.stringify(
    canonicalize({
      comment: annotation.comment,
      targetType: annotation.targetType,
      target: annotation.target
    })
  );
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}
