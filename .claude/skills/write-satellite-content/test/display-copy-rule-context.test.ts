// display-design-rule-owner criterion 1/3: the display copy rule lives in one
// owner file and the real context builder delivers it exactly once to the
// display create dispatch (write-satellite-content/display-copy) and once to a
// display repair dispatch (write-satellite-batch repair.kind display), while
// every other context stays free of it. Free proof: no model session.
import { afterAll, describe, expect, test } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildContext } from '../../_shared/scripts/context-build';
import { TEST_SPEC_ROOT_ENV } from '../../_shared/libraries/repo-paths';
import * as homeDisplay from '../scripts/home-display';

const SKILL = resolve(import.meta.dir, '..');
const RULE_FILE = resolve(SKILL, 'subroutines/shared/display-copy-rule.md');
const PROCEDURE_FILE = resolve(SKILL, 'subroutines/shared/repair-page-procedure.md');
const DISPLAY_COPY = resolve(SKILL, 'subroutines/targeted/display-copy.md');
const REPAIR_DISPLAY = resolve(SKILL, 'subroutines/targeted/repair-display.md');

const ruleText = existsSync(RULE_FILE) ? readFileSync(RULE_FILE, 'utf8').trim() : '';

const occurs = (text: string, needle: string): number =>
  needle.length === 0 ? 0 : text.split(needle).length - 1;

const specRoot = mkdtempSync(join(tmpdir(), 'display-rule-context-'));
const writeHandoff = (name: string, body: Record<string, unknown>): string => {
  writeFileSync(join(specRoot, name), JSON.stringify(body));
  return '/.spec/' + name;
};

const build = (skillName: string, handoffPath: string): string => {
  const previous = process.env[TEST_SPEC_ROOT_ENV];
  process.env[TEST_SPEC_ROOT_ENV] = specRoot;
  try {
    const result = buildContext({ skillName, handoffPath });
    if (result.status === 'fail') throw new Error(result.reason);
    return result.text;
  } finally {
    if (previous === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
    else process.env[TEST_SPEC_ROOT_ENV] = previous;
  }
};

// The shape design-prep.ts displayCopyHandoff writes: mode direct, route
// display-copy, spec_path: ''.
const CREATE_HANDOFF = writeHandoff('display-create.json', {
  $schema: 'handoff-v1',
  id: 'display-copy-net-1-site-1-1',
  mode: 'direct',
  skill: 'write-satellite-content',
  route: 'display-copy',
  objective: 'Write home display copy.',
  inputs: { mode: 'display-copy' },
  outputs: { log_path: '/.spec/log/display-copy.md' },
  work: { items: [{ unit_id: 'site-1', unit_type: 'site', path: 'net-1/site-1/04-content/home-display.json', spec_path: '' }] },
});

const REPAIR_HANDOFF = writeHandoff('display-repair.json', {
  $schema: 'handoff-v1',
  id: 't',
  skill: 'write-satellite-batch',
  mode: 'direct',
  inputs: {},
  outputs: { log_path: '/.spec/log/repair.md' },
  work: { items: [{ unit_id: 'site-1/display', repair: { kind: 'display', items: ['unknown_proper_noun: Acme Consolidated'] }, path: 'net-1/site-1/04-content/home-display.json', spec_path: 'brief.json' }] },
});

const PREP_HANDOFF = writeHandoff('content-prep.json', {
  $schema: 'handoff-v1',
  id: 't',
  skill: 'write-satellite-content',
  mode: 'direct',
  route: 'prep',
  objective: 'prep',
  inputs: {},
  outputs: {},
});

const PARAGRAPHS_REPAIR_HANDOFF = writeHandoff('paragraphs-repair.json', {
  $schema: 'handoff-v1',
  id: 't',
  skill: 'write-satellite-batch',
  mode: 'direct',
  inputs: {},
  outputs: { log_path: '/.spec/log/repair.md' },
  work: { items: [{ unit_id: 'site-1/page-01', repair: { kind: 'paragraphs', items: ['x'] }, path: 'p.md', spec_path: 'brief.json' }] },
});

describe('display copy rule delivery', () => {
  test('the owner file exists and the display create context holds it once', () => {
    expect(existsSync(RULE_FILE), 'missing ' + RULE_FILE).toBe(true);
    expect(ruleText.length, 'empty rule file').toBeGreaterThan(0);
    const text = build('write-satellite-content', CREATE_HANDOFF);
    expect(occurs(text, ruleText), 'rule file text in create context').toBe(1);
    expect(occurs(text, '## Rule: display copy')).toBe(1);
  });

  test('a display repair context holds the owner text once', () => {
    const text = build('write-satellite-batch', REPAIR_HANDOFF);
    expect(occurs(text, ruleText), 'rule file text in repair context').toBe(1);
    expect(occurs(text, '## Rule: display copy')).toBe(1);
    // finding-remedy-records: a display repair is not a page repair; the
    // shared page-procedure section stays out of its context.
    expect(occurs(text, '## Subroutine: shared/repair-page-procedure')).toBe(0);
  });

  test('no second copy remains: constant deleted, documents carry a pointer only', () => {
    expect('DISPLAY_COPY_RULE' in homeDisplay).toBe(false);
    for (const file of [DISPLAY_COPY, REPAIR_DISPLAY]) {
      const doc = readFileSync(file, 'utf8');
      expect(doc, file + ' still holds the rule paragraph').not.toContain('Every run of two or more capitalized words must appear in the proper-noun allowlist');
      expect(doc, file + ' points at the owner file').toContain('display-copy-rule.md');
    }
  });

  test('the rule drops the no-URLs clause and keeps links and bindings', () => {
    // satellite-writer-contract: printed addresses are prose now; the clause
    // leaves the rule text while links and the binding clause stay.
    expect(ruleText).not.toContain('no bare URLs');
    expect(ruleText).toContain('no markdown links');
    expect(ruleText).toContain('claim binding');
  });

  test('contexts that need neither text are unchanged in the added text', () => {
    expect(occurs(build('write-satellite-content', PREP_HANDOFF), ruleText)).toBe(0);
    expect(occurs(build('write-satellite-batch', PARAGRAPHS_REPAIR_HANDOFF), ruleText)).toBe(0);
  });

  // finding-remedy-records: a page repair (paragraphs here) carries the shared
  // repair procedure once; the display rule stays out of that context.
  test('a page repair context carries the shared procedure and no display rule', () => {
    const text = build('write-satellite-batch', PARAGRAPHS_REPAIR_HANDOFF);
    expect(existsSync(PROCEDURE_FILE), 'shared procedure file exists').toBe(true);
    expect(occurs(text, '## Subroutine: shared/repair-page-procedure')).toBe(1);
    expect(occurs(text, readFileSync(PROCEDURE_FILE, 'utf8').trim())).toBe(1);
    expect(occurs(text, ruleText)).toBe(0);
  });
});

afterAll(() => {
  rmSync(specRoot, { recursive: true, force: true });
});
