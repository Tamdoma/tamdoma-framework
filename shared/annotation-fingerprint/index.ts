import { createHash } from 'node:crypto';

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.keys(value as Record<string, unknown>)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson((value as Record<string, unknown>)[key])}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value);
}

export interface FingerprintAnnotation {
  comment: string;
  targetType: string;
  target: Record<string, unknown>;
}

export function annotationFingerprint(annotation: FingerprintAnnotation): string {
  return createHash('sha256')
    .update(canonicalJson({
      comment: annotation.comment,
      targetType: annotation.targetType,
      target: annotation.target
    }))
    .digest('hex');
}
