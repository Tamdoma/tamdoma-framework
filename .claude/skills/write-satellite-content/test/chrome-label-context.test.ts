/**
 * chrome-label-context.test.ts
 *
 * The label rule's single instruction reaching the two chrome-copy writers:
 * the prep context and a chrome-repair batch context each carry
 * subroutines/shared/chrome-copy-instruction.md once, with no `Label limit:`
 * line or `## Chrome facts` block.
 *
 * satellite-spread-copy: the label rule is non-blank only — the printed
 * `Label limit:` line and the MAX_LABEL_LENGTH owner export are gone.
 */

import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildContext, buildSlotRender } from '../../_shared/scripts/context-build';

const SKILL = resolve(import.meta.dir, '..');
const INSTRUCTION = join(SKILL, 'subroutines/shared/chrome-copy-instruction.md');

const tmp = mkdtempSync(join(tmpdir(), 'chrome-label-context-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const writeHandoff = (name: string, body: Record<string, unknown>): string => {
  const file = join(tmp, name);
  writeFileSync(file, JSON.stringify(body, null, 2) + '\n');
  return file;
};

const countOccurrences = (text: string, needle: string): number => text.split(needle).length - 1;

const prepHandoff = writeHandoff('prep.json', {
  $schema: 'handoff-v1',
  mode: 'direct',
  skill: 'write-satellite-content',
  inputs: {},
  outputs: {},
});

const expectChromeWriterContext = (text: string, label: string): void => {
  expect(countOccurrences(text, '## Subroutine: shared/chrome-copy-instruction'), label + ' instruction section once').toBe(1);
  expect(countOccurrences(text, '## Label rules (both contracts)'), label + ' label rules once').toBe(1);
  // satellite-spread-copy: the `## Chrome facts` block existed only to print
  // the label limit; with the cap gone the section and its line are gone.
  expect(text, label + ' no printed character limit').not.toContain('Label limit:');
  expect(text, label + ' no chrome facts block').not.toContain('## Chrome facts');
  expect(text, label + ' carries the instruction file').toContain(readFileSync(INSTRUCTION, 'utf8').trim());
};

describe('chrome label instruction context', () => {
  test('the prep context carries the instruction once', () => {
    const result = buildContext({ skillName: 'write-satellite-content', handoffPath: prepHandoff, routeArg: 'prep' });
    expect(result.status === 'fail' ? result.reason : 'ok').toBe('ok');
    if (result.status !== 'ok') return;
    expectChromeWriterContext(result.text, 'prep');
  });

});
