/**
 * chrome-label-context.test.ts
 *
 * The label limit's single owner reaching the two chrome-copy writers
 * (chrome-label-owner leaf):
 * (a) the prep context and a chrome-repair batch context each carry
 *     subroutines/shared/chrome-copy-instruction.md once and one printed
 *     `Label limit:` line bearing the value of MAX_LABEL_LENGTH;
 * (b) a patched owner's value moves both contexts and parseChromeJson's
 *     verdict together;
 * (c) contexts for batches and routes that write no chrome copy are
 *     byte-for-byte the base build's output;
 * (d) the two chrome documents state neither the limit as a number nor a
 *     label word count, and the prose four-word repeat rule stays.
 */

import { afterAll, describe, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildContext, buildSlotRender } from '../../_shared/scripts/context-build';
import { MAX_LABEL_LENGTH, parseChromeJson } from '../../_shared/libraries/chrome-copy';
import { createLinkedRepo } from '../../../hooks/tests/harness/linked-repo';

const SKILL = resolve(import.meta.dir, '..');
const REPO_ROOT = resolve(SKILL, '..', '..', '..');
const INSTRUCTION = join(SKILL, 'subroutines/shared/chrome-copy-instruction.md');
const REPAIR_CHROME = join(SKILL, 'subroutines/targeted/repair-chrome.md');
const CONTEXT_BUILD_REL = '.claude/skills/_shared/scripts/context-build.ts';
const CHROME_COPY_REL = '.claude/skills/_shared/libraries/chrome-copy.ts';
const PROCEDURE_FILE = join(SKILL, 'subroutines/shared/repair-page-procedure.md');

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

const chromeBatchHandoff = writeHandoff('chrome-batch.json', {
  $schema: 'handoff-v1',
  mode: 'direct',
  skill: 'write-satellite-batch',
  work: {
    items: [
      {
        unit_id: 'site-1/chrome',
        unit_type: 'chrome',
        repair: { kind: 'chrome' },
        path: 'site-1/04-content/chrome.json',
        spec_path: 'site-1/04-content/briefs/repairs/chrome.json',
      },
    ],
  },
});

const noChromeBatchHandoff = writeHandoff('no-chrome-batch.json', {
  $schema: 'handoff-v1',
  mode: 'direct',
  skill: 'write-satellite-batch',
  work: {
    items: [
      {
        unit_id: 'site-1/page-01',
        unit_type: 'article',
        spec_path: 'site-1/04-content/briefs/page-01.json',
      },
      {
        unit_id: 'site-1/page-02',
        unit_type: 'article',
        review_only: true,
        spec_path: 'site-1/04-content/briefs/page-02.json',
        path: 'site-1/04-content/bodies/page-02.body.md',
      },
      {
        unit_id: 'site-1/page-03',
        repair: { kind: 'links' },
        spec_path: 'site-1/04-content/briefs/repairs/page-03.json',
        path: 'site-1/04-content/bodies/page-03.body.md',
      },
      {
        unit_id: 'site-1/display',
        repair: { kind: 'display' },
        spec_path: 'site-1/04-content/briefs/repairs/display.json',
        path: 'site-1/04-content/display.json',
      },
    ],
  },
});

const routedHandoff = writeHandoff('routed.json', {
  $schema: 'handoff-v1',
  mode: 'direct',
  skill: 'write-satellite-content',
  inputs: {},
  outputs: {},
});

type BuildArgs = { skillName: string; handoffPath: string; routeArg?: string };

const expectChromeWriterContext = (text: string, label: string): void => {
  expect(countOccurrences(text, '## Subroutine: shared/chrome-copy-instruction'), label + ' instruction section once').toBe(1);
  expect(countOccurrences(text, '## Label rules (both contracts)'), label + ' label rules once').toBe(1);
  // Documents name the `## Chrome facts` section where the limit is printed;
  // once-ness binds on the printed fact itself.
  const facts = text.match(/## Chrome facts\n\n- Label limit: \d+ characters/g) ?? [];
  expect(facts.length, label + ' chrome facts section once').toBe(1);
  expect(countOccurrences(text, 'Label limit:'), label + ' limit line once').toBe(1);
  expect(text, label + ' prints the owner value').toContain('Label limit: ' + MAX_LABEL_LENGTH + ' characters');
  expect(text, label + ' carries the instruction file').toContain(readFileSync(INSTRUCTION, 'utf8').trim());
};

describe('chrome label owner context', () => {
  test('the prep context carries the instruction and the printed limit once', () => {
    const result = buildContext({ skillName: 'write-satellite-content', handoffPath: prepHandoff, routeArg: 'prep' });
    expect(result.status === 'fail' ? result.reason : 'ok').toBe('ok');
    if (result.status !== 'ok') return;
    expectChromeWriterContext(result.text, 'prep');
  });

  test('a batch with a chrome repair unit carries the instruction and the printed limit once', () => {
    const result = buildContext({ skillName: 'write-satellite-batch', handoffPath: chromeBatchHandoff });
    expect(result.status === 'fail' ? result.reason : 'ok').toBe('ok');
    if (result.status !== 'ok') return;
    expect(result.text).toContain('## Subroutine: targeted/repair-chrome');
    expectChromeWriterContext(result.text, 'chrome batch');
  });

  test('the slot render the batch-size-fit measures carries the printed limit', () => {
    const render = buildSlotRender('fit-probe', chromeBatchHandoff);
    expect(render.status === 'fail' ? render.reason : 'ok').toBe('ok');
    if (render.status !== 'ok') return;
    expect(render.text).toContain('Label limit: ' + MAX_LABEL_LENGTH + ' characters');
  });

  test('a changed owner value moves both contexts and the checker verdict together', async () => {
    const patchedLimit = 34;
    const linked = createLinkedRepo('chrome-label-owner-', {
      dirs: ['.claude'],
      links: ['node_modules'],
      realFiles: [CONTEXT_BUILD_REL, CHROME_COPY_REL],
    });
    try {
      const copyChrome = join(linked.root, CHROME_COPY_REL);
      writeFileSync(
        copyChrome,
        readFileSync(copyChrome, 'utf8').replace(
          'export const MAX_LABEL_LENGTH = 22;',
          `export const MAX_LABEL_LENGTH = ${patchedLimit};`,
        ),
      );
      const copyBuild = (await import(join(linked.root, CONTEXT_BUILD_REL))) as typeof import('../../_shared/scripts/context-build');
      const copyLib = (await import(copyChrome)) as typeof import('../../_shared/libraries/chrome-copy');
      expect(copyLib.MAX_LABEL_LENGTH, 'patched owner did not take').toBe(patchedLimit);
      for (const args of [
        { skillName: 'write-satellite-content', handoffPath: prepHandoff, routeArg: 'prep' },
        { skillName: 'write-satellite-batch', handoffPath: chromeBatchHandoff },
      ] satisfies BuildArgs[]) {
        const result = copyBuild.buildContext(args);
        if (result.status !== 'ok') throw new Error('copy build failed: ' + (result.status === 'fail' ? result.reason : ''));
        expect(result.text, args.skillName + ' prints the patched limit').toContain('Label limit: ' + patchedLimit + ' characters');
      }
      const chrome = {
        _schema_version: '1.0.0',
        site_id: 'site-7',
        nav_labels: { '/about/': 'About' },
        menu_label: 'x'.repeat(patchedLimit),
        not_found: { heading: 'Missing', body: 'Gone.', return_link: 'Back' },
        footer_line: 'A footer.',
      };
      // The copy's checker accepts what the live checker refuses, and each
      // refuses one character over its own limit: one export moved both.
      expect(copyLib.parseChromeJson(chrome, 'site-7').menu_label).toBe(chrome.menu_label);
      expect(() => copyLib.parseChromeJson({ ...chrome, menu_label: 'x'.repeat(patchedLimit + 1) }, 'site-7')).toThrow('CHROME_COPY_INVALID');
      expect(() => parseChromeJson(chrome, 'site-7')).toThrow('CHROME_COPY_INVALID');
      expect(() => parseChromeJson({ ...chrome, menu_label: 'x'.repeat(MAX_LABEL_LENGTH + 1) }, 'site-7')).toThrow('CHROME_COPY_INVALID');
    } finally {
      linked.cleanup();
    }
  });

  test('contexts without chrome-copy writers carry only the display-rule delta over the base build', async () => {
    const base = process.env.AKROGON_BASE ?? 'HEAD';
    const source = execFileSync('git', ['show', `${base}:${CONTEXT_BUILD_REL}`], { cwd: REPO_ROOT, encoding: 'utf8' });
    const linked = createLinkedRepo('chrome-label-base-', {
      dirs: ['.claude'],
      links: ['node_modules'],
      realFiles: [CONTEXT_BUILD_REL],
    });
    try {
      writeFileSync(join(linked.root, CONTEXT_BUILD_REL), source);
      const baseBuild = (await import(join(linked.root, CONTEXT_BUILD_REL))) as typeof import('../../_shared/scripts/context-build');
      // display-design-rule-owner and finding-remedy-records: the batch's
      // display repair unit gains `## Rule: display copy` and its page-repair
      // units gain `## Subroutine: shared/repair-page-procedure`, each one
      // section spliced after the subroutine sections — but only when the
      // comparison base predates each append. With AKROGON_BASE unset (HEAD)
      // or after these leaves land, the base build already carries both.
      // Expected text: the base output, plus each missing section spliced in
      // live order — the procedure lands before the display rule, the display
      // rule before `## Log facts`. When the base already carries one section
      // the other splices ahead of it, not at the log-facts anchor.
      const baseLacksDisplay = !source.includes('display-copy-rule.md');
      const baseLacksProcedure = !source.includes('repair-page-procedure.md');
      const displayRuleSection =
        '## Rule: display copy\n\n' +
        readFileSync(join(SKILL, 'subroutines/shared/display-copy-rule.md'), 'utf8').trim() +
        '\n\n---\n\n';
      const procedureSection =
        '## Subroutine: shared/repair-page-procedure\n\n' +
        readFileSync(PROCEDURE_FILE, 'utf8').trim() +
        '\n\n---\n\n';
      // satellite-writer-contract: the links repair unit in this batch also
      // gains `## Subroutine: shared/citation-rule`, appended after the
      // display rule section and only when the base build predates it.
      const baseLacksCitation = !source.includes('citation-rule.md');
      const citationRuleSection =
        '## Subroutine: shared/citation-rule\n\n' +
        readFileSync(join(SKILL, 'subroutines/shared/citation-rule.md'), 'utf8').trim() +
        '\n\n---\n\n';
      const cases: { name: string; args: BuildArgs; pageRepairDelta: boolean; displayRuleDelta: boolean; citationRuleDelta?: boolean }[] = [
        { name: 'batch without chrome', args: { skillName: 'write-satellite-batch', handoffPath: noChromeBatchHandoff }, pageRepairDelta: true, displayRuleDelta: true, citationRuleDelta: true },
        { name: 'verify route', args: { skillName: 'write-satellite-content', handoffPath: routedHandoff, routeArg: 'verify' }, pageRepairDelta: false, displayRuleDelta: false },
        { name: 'finalize route', args: { skillName: 'write-satellite-content', handoffPath: routedHandoff, routeArg: 'finalize' }, pageRepairDelta: false, displayRuleDelta: false },
        { name: 'default route', args: { skillName: 'write-satellite-content', handoffPath: routedHandoff, routeArg: 'default' }, pageRepairDelta: false, displayRuleDelta: false },
      ];
      for (const c of cases) {
        const live = buildContext(c.args);
        const baseResult = baseBuild.buildContext(c.args);
        expect(live.status === 'fail' ? live.reason : 'ok', c.name + ' live').toBe('ok');
        expect(baseResult.status === 'fail' ? baseResult.reason : 'ok', c.name + ' base').toBe('ok');
        if (live.status === 'ok' && baseResult.status === 'ok') {
          let expected = baseResult.text;
          if (c.displayRuleDelta && baseLacksDisplay) {
            expected = expected.replace('## Log facts', displayRuleSection + '## Log facts');
          }
          if (c.pageRepairDelta && baseLacksProcedure) {
            expected = expected.replace(/## Rule: display copy|## Log facts/, (anchor) => procedureSection + anchor);
          }
          if (c.citationRuleDelta && baseLacksCitation) {
            expected = expected.replace('## Log facts', citationRuleSection + '## Log facts');
          }
          expect(live.text, c.name + ' differs from the expected context').toBe(expected);
        }
      }
    } finally {
      linked.cleanup();
    }
  });

  test('chrome documents state neither the label number nor a label word count', () => {
    for (const [name, file] of [
      ['chrome-copy-instruction.md', INSTRUCTION],
      ['repair-chrome.md', REPAIR_CHROME],
    ] as const) {
      const doc = readFileSync(file, 'utf8');
      expect(doc, name + ' restates the limit as a number').not.toMatch(/\b22\b/);
      expect(doc, name + ' states a label word count').not.toMatch(/1[-–]3 words|1 to 3 words/i);
      expect(doc, name + ' names label_constraints').not.toContain('label_constraints');
    }
  });

  test('the cross-site prose repeat rule stays in the instruction text', () => {
    expect(readFileSync(INSTRUCTION, 'utf8')).toContain('a string of 4 or more words may never repeat across any site pair');
  });
});
