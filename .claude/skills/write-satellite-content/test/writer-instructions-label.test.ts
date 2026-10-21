// criterion-label criterion 7: writer and repair instructions must name
// ranking.label, never tell the writer to print ranking.criterion, and list
// `label` in the ranking input enumeration.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const REPO_ROOT = join(import.meta.dir, '..', '..', '..', '..');
const TARGETED = join(REPO_ROOT, '.claude/skills/write-satellite-content/subroutines/targeted');
const PAGE_KIND_FILES = ['page-kind-topn_list.md', 'page-kind-comparison.md', 'page-kind-provider_review.md'];
const REPAIR_FILES = ['repair-links.md', 'repair-paragraphs.md', 'repair-review.md'];

function read(name: string): string {
  return readFileSync(join(TARGETED, name), 'utf8');
}

describe('page-kind instructions name ranking.label', () => {
  test.each(PAGE_KIND_FILES)('%s enumerates label among the ranking inputs and names ranking.label', (name) => {
    const text = read(name);
    expect(text).toContain('`label`');
    expect(text).toContain('`ranking.label`');
  });
});

describe('repair instructions name the label for methodology_note_missing', () => {
  test.each(REPAIR_FILES)('%s tells the writer the methodology note names the ranking label', (name) => {
    const text = read(name);
    expect(text).toMatch(/methodology_note_missing[\s\S]*?ranking\.label|ranking\.label[\s\S]*?methodology_note_missing/);
  });
});

describe('no instruction tells the writer to print the raw criterion', () => {
  test.each([...PAGE_KIND_FILES, ...REPAIR_FILES])('%s never prints ranking.criterion wording', (name) => {
    const text = read(name);
    expect(text).not.toContain('`ranking.criterion`');
    expect(text).not.toMatch(/naming the ranking criterion/);
  });
});
