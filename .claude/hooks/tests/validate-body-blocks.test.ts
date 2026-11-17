/**
 * Body-block blankness tests (wording-match-removals criterion 1).
 *
 * A heading is blank only when nothing sits between it and the next heading
 * of the same or higher level. Any non-whitespace line - image, HTML, list,
 * bold lead, rule or a lower-level subsection - counts as content.
 */

import { test, expect, describe } from 'bun:test';

const bodyBlocksModule = require('../validation/validate-body-blocks.ts') as {
  validateBodyBlocks: (filePath: string, content: string) => { allowed: boolean; message: string };
};

const PAGE = '.spec/deliverables/writing/pages/home.md';
const TRAILING = '\n\n## Next\n\nBody text.\n';

describe('validate-body-blocks blank rule', () => {
  test('image-only section is allowed', () => {
    expect(bodyBlocksModule.validateBodyBlocks(PAGE, '## Hero\n\n![chart](c.png)' + TRAILING).allowed).toBe(true);
  });

  test('HTML-only section is allowed', () => {
    expect(bodyBlocksModule.validateBodyBlocks(PAGE, '## Embed\n\n<div class="map"></div>' + TRAILING).allowed).toBe(true);
  });

  test('subsection-only section is allowed', () => {
    expect(bodyBlocksModule.validateBodyBlocks(PAGE, '## Details\n\n### Sub\n\nSub body.' + TRAILING).allowed).toBe(true);
  });

  test('bold-lead line is allowed', () => {
    expect(bodyBlocksModule.validateBodyBlocks(PAGE, '## Lead\n\n**Headline** follows the mark.' + TRAILING).allowed).toBe(true);
  });

  test('number-start line is allowed', () => {
    expect(bodyBlocksModule.validateBodyBlocks(PAGE, '## Year\n\n2026 saw the trend shift.' + TRAILING).allowed).toBe(true);
  });

  test('horizontal rule is allowed', () => {
    expect(bodyBlocksModule.validateBodyBlocks(PAGE, '## Break\n\n---' + TRAILING).allowed).toBe(true);
  });

  test('heading with nothing before the next same-level heading is blocked', () => {
    const r = bodyBlocksModule.validateBodyBlocks(PAGE, '## Empty' + TRAILING);
    expect(r.allowed).toBe(false);
    expect(r.message).toContain('Empty');
  });

  test('heading with nothing before a higher-level heading is blocked', () => {
    const r = bodyBlocksModule.validateBodyBlocks(PAGE, '## Empty\n\n# Top\n\ntext\n');
    expect(r.allowed).toBe(false);
    expect(r.message).toContain('Empty');
  });

  test('whitespace-only section is blocked', () => {
    const r = bodyBlocksModule.validateBodyBlocks(PAGE, '## Space\n\n   \n\t\n\n## Next\n\nBody text.\n');
    expect(r.allowed).toBe(false);
    expect(r.message).toContain('Space');
  });

  test('empty section is blocked regardless of its title words', () => {
    const r = bodyBlocksModule.validateBodyBlocks(PAGE, '## Navigation' + TRAILING);
    expect(r.allowed).toBe(false);
    expect(r.message).toContain('Navigation');
  });
});
