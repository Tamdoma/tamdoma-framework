const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' '
};

const ENTITY_PATTERN = /&(#[xX][0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]*);/g;

function decodeNumeric(codePoint: number): string | undefined {
  if (Number.isNaN(codePoint)) {
    return undefined;
  }
  if (codePoint === 0 || (codePoint >= 0xD800 && codePoint <= 0xDFFF) || codePoint > 0x10FFFF) {
    return '\uFFFD';
  }
  return String.fromCodePoint(codePoint);
}

function decodeReference(reference: string): string | undefined {
  if (reference.startsWith('#x') || reference.startsWith('#X')) {
    return decodeNumeric(Number.parseInt(reference.slice(2), 16));
  }
  if (reference.startsWith('#')) {
    return decodeNumeric(Number.parseInt(reference.slice(1), 10));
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
