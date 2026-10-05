/**
 * Render Ready Core Tests
 *
 * Verifies standardPageSlugs throws RenderReadyTableError on a missing
 * classification marker, missing/malformed table, or unparseable row, and
 * pins the seven standard page slugs from arch-create-ia/SKILL.md.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { afterAll, expect, test } from 'bun:test';
import { RenderReadyTableError, standardPageSlugs } from '../../skills/test-content-quality/scripts/render-ready-core';

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'render-ready-core-'));

function skillPathFor(name: string, lines: string[]): string {
  const target = path.join(tempRoot, name);
  fs.writeFileSync(target, `${lines.join('\n')}\n`, 'utf8');
  return target;
}

function skillWithRows(rows: string[]): string[] {
  return ['# Variant skill', '', '**Classification rules:**', '| Condition | pageType |', '|-----------|----------|', ...rows];
}

let variantCounter = 0;

function tableError(lines: string[]): { error: RenderReadyTableError; path: string } {
  const target = skillPathFor(`variant-${variantCounter++}.md`, lines);
  try {
    const result = standardPageSlugs(target);
    throw new Error(`expected standardPageSlugs to throw RenderReadyTableError, returned [${[...result].join(',')}]`);
  } catch (error) {
    if (error instanceof RenderReadyTableError) return { error, path: target };
    throw error;
  }
}

test('missing classification marker throws missing-marker with path', () => {
  const { error, path: target } = tableError(['# Variant skill', '', 'No classification table here.']);
  expect(error.reason).toBe('missing-marker');
  expect(error.path).toBe(target);
  expect(error.message).toContain(target);
});

test('prose between marker and table throws missing-table', () => {
  const { error } = tableError([
    '# Variant skill',
    '',
    '**Classification rules:**',
    'Some prose before the table.',
    '| Condition | pageType |',
    '|-----------|----------|',
    '| Homepage | `CUSTOM` |'
  ]);
  expect(error.reason).toBe('missing-table');
});

test('table without separator row throws malformed-table', () => {
  const { error } = tableError([
    '# Variant skill',
    '',
    '**Classification rules:**',
    '| Condition | pageType |',
    '| Homepage | `CUSTOM` |'
  ]);
  expect(error.reason).toBe('malformed-table');
});

const unparseableRows: Array<[string, string]> = [
  ['one cell', '| Homepage |'],
  ['three cells', '| Homepage | `CUSTOM` | extra |'],
  ['reworded uncertainty', '| When unsure | `CUSTOM` |']
];

for (const [label, row] of unparseableRows) {
  test(`row with ${label} throws unparseable-row`, () => {
    const { error } = tableError(skillWithRows([row]));
    expect(error.reason).toBe('unparseable-row');
  });
}

test('marker with header and separator but zero data rows throws no-slugs', () => {
  const { error } = tableError(skillWithRows([]));
  expect(error.reason).toBe('no-slugs');
});

test('named template and exact When uncertain rows parse without error', () => {
  const target = skillPathFor('valid.md', skillWithRows([
    '| Homepage | `CUSTOM` |',
    '| Dynamic route pages (such as services, locations) | Named template type matching their TYPE column |',
    '| Legal pages (privacy, terms) | `SECONDARY` |',
    '| When uncertain | `CUSTOM` |'
  ]));
  const slugs = standardPageSlugs(target);
  expect([...slugs].sort()).toEqual(['home', 'privacy', 'terms']);
});

const realSkillPath = fileURLToPath(new URL('../../skills/arch-create-ia/SKILL.md', import.meta.url));
const expectedSlugs = new Set(['home', 'about', 'pricing', '404', 'privacy', 'terms', 'contact']);

const malformedSeparators: Array<[string, string]> = [
  ['one column', '|-----------|'],
  ['three columns', '|-----------|----------|----------|']
];

for (const [label, separator] of malformedSeparators) {
  test(`real classification table with ${label} in separator throws malformed-table`, () => {
    const source = fs.readFileSync(realSkillPath, 'utf8');
    const { error } = tableError(source.replace('|-----------|----------|', separator).split('\n'));
    expect(error.reason).toBe('malformed-table');
  });
}

test('real arch-create-ia SKILL.md via explicit path returns pinned slugs', () => {
  expect(standardPageSlugs(realSkillPath)).toEqual(expectedSlugs);
});

test('real arch-create-ia SKILL.md via default path returns pinned slugs', () => {
  expect(standardPageSlugs()).toEqual(expectedSlugs);
});

afterAll(() => {
  fs.rmSync(tempRoot, { recursive: true, force: true });
});
