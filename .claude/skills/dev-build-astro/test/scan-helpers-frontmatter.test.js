// splitFrontmatter fence-line contract (#654): the opening fence is the
// file's first line and the closing fence is the next line that is exactly
// `---` — accepted at end of file and for an empty block. No match (no
// fence, unclosed fence) returns the whole source as body with no throw.

import { describe, expect, test } from 'bun:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { splitFrontmatter } = require('../scripts/lib/architecture/scan-helpers.js');

describe('splitFrontmatter closing fence', () => {
  test('accepts a closing fence at end of file', () => {
    const result = splitFrontmatter('---\nexport const prerender = false\n---');
    expect(result).toEqual({ frontmatter: 'export const prerender = false', body: '' });
  });

  test('accepts a closing fence at end of file with a trailing newline', () => {
    const result = splitFrontmatter('---\nconst a = 1;\n---\n');
    expect(result).toEqual({ frontmatter: 'const a = 1;', body: '' });
  });

  test('accepts an empty block and returns the real body', () => {
    const result = splitFrontmatter('---\n---\n<main><Hero /></main>');
    expect(result).toEqual({ frontmatter: '', body: '<main><Hero /></main>' });
  });
});

describe('splitFrontmatter unchanged results', () => {
  test('a file with no fence returns the whole source as body', () => {
    const source = '<main><p>hi</p></main>';
    expect(splitFrontmatter(source)).toEqual({ frontmatter: '', body: source });
  });

  test('an unclosed fence returns the whole source as body without throwing', () => {
    const source = '---\nexport const x = 1\n<main />';
    expect(splitFrontmatter(source)).toEqual({ frontmatter: '', body: source });
  });

  test('a --- inside a string never splits, but a fence line still closes', () => {
    const source = '---\nconst s = "a --- b";\nexport const prerender = false\n---\n<body/>';
    const result = splitFrontmatter(source);
    expect(result.frontmatter).toContain('const s = "a --- b";');
    expect(result.frontmatter).toContain('export const prerender = false');
    expect(result.body).toBe('<body/>');
  });
});
