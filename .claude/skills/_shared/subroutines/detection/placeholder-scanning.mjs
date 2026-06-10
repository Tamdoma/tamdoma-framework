#!/usr/bin/env node

export const PLACEHOLDER_PATTERN = String.raw`<FILL:[^>]+>|\[[A-Z][A-Z0-9\s_-]*\]|\[\.\.\.\]|\[TBD\]|\[TODO\]|\[FIXME\]`;
const PLACEHOLDER_RE = new RegExp(PLACEHOLDER_PATTERN, 'g');

/**
 * @param {string} text
 * @returns {{ token: string, index: number }[]}
 */
export function scanPlaceholders(text) {
  return Array.from(text.matchAll(PLACEHOLDER_RE)).map((match) => ({
    token: match[0],
    index: match.index ?? 0,
  }));
}

/**
 * @param {string} text
 * @param {string} label
 */
export function assertNoPlaceholders(text, label) {
  const matches = scanPlaceholders(text);
  if (matches.length > 0) {
    const found = matches.slice(0, 10).map((match) => match.token).join(', ');
    throw new Error(`${label} contains unresolved placeholders: ${found}`);
  }
}

