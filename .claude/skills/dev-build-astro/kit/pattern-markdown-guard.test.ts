import { describe, expect, test } from 'bun:test';
import { marked } from 'marked';
import { inlineMarkdown } from './pattern-markdown-guard.ts';

// inlineMarkdown refuses any input marked.lexer reads as a block token; every
// other input returns marked.parseInline output unchanged.
const BLOCK_CASES: Array<[string, string]> = [
  ['blockquote', '> "a pull quote"'],
  ['blockquote smart quotes', '> “a pull quote”'],
  ['list', '- one\n- two'],
  ['heading', '# Title'],
  ['code', '```js\nx\n```'],
  ['table', '| a | b |\n|---|---|'],
  ['hr', '---'],
];

describe('inlineMarkdown', () => {
  for (const [kind, input] of BLOCK_CASES) {
    test(`throws naming the text on ${kind} input`, () => {
      expect(() => inlineMarkdown(input)).toThrow(input);
    });
  }

  test('returns parseInline output for one-line inline markdown', () => {
    const input = 'Fast **bold** service and [a link](/services)';
    expect(inlineMarkdown(input)).toBe(marked.parseInline(input));
  });

  test('plain text containing > without a quote returns parseInline output', () => {
    const input = 'Coverage > 50% guaranteed';
    expect(inlineMarkdown(input)).toBe(marked.parseInline(input));
  });
});
