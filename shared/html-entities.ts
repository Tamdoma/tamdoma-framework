const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' '
};

const ENTITY_PATTERN = /&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]*);/g;

function decodeReference(reference: string): string | undefined {
  if (reference.startsWith('#x') || reference.startsWith('#X')) {
    const codePoint = Number.parseInt(reference.slice(2), 16);
    return Number.isNaN(codePoint) ? undefined : String.fromCodePoint(codePoint);
  }
  if (reference.startsWith('#')) {
    const codePoint = Number.parseInt(reference.slice(1), 10);
    return Number.isNaN(codePoint) ? undefined : String.fromCodePoint(codePoint);
  }
  return NAMED_ENTITIES[reference];
}

/**
 * Single-pass decode of HTML character references. One pass is the contract: a decoded `&amp;` is
 * never re-scanned, so `&amp;lt;` decodes to the literal `&lt;` rather than to `<`.
 * An unrecognized reference is left exactly as written.
 */
export function decodeHtml(raw: string): string {
  return raw.replace(ENTITY_PATTERN, (match, reference: string) => decodeReference(reference) ?? match);
}
