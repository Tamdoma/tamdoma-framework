/**
 * Owner file for the dispatch-time fit check inside validateHandoffSchema
 * (validate-handoff-schema.ts fit block; plan D6, brief U9).
 *
 * The fit step rebuilds the same context the SKILL.md page lines inject and
 * refuses before dispatch when the build fails or does not fit the page
 * budget. Gates: no earlier errors, context.handoffPath present, the builder
 * sees this process's .claude tree, the file exists at the resolved path, and
 * the skill is present at the builder's anchor.
 *
 * Slot note: a bare meta-batch-slot-N name reaches this branch only when the
 * enforcement layer could not resolve the slot claim to the handoff's worker
 * (claimed slots resolve via resolveDispatchIdentity before the schema rule;
 * unresolved ones are refused by the skill-match error). Exercising the branch
 * therefore passes a slot-named handoff object while the handoff file names
 * the worker, the same way buildSlotRender itself reads the file.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { PAGE_COUNT, PAGE_SIZE } from '../../skills/_shared/scripts/context-pages';

const repoRoot = path.resolve(__dirname, '../../..');
const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-fit-'));
const OVER_LIMIT = PAGE_COUNT * PAGE_SIZE;
const NL = String.fromCharCode(10);

// The fit step's builder anchors reads at its own tree (import.meta.dir), so a
// fixture skill under this checkout's .claude would land in the live tree. Copy
// the closure the exercised code reaches into fixtureRoot and require the copy;
// worker SKILL.md files the test writes then live under the private root.
for (const rel of [
  '.claude/hooks/infrastructure',
  '.claude/hooks/validation',
  '.claude/hooks/types',
  '.claude/skills/_shared',
  '.claude/skills/write-batch',
  '.claude/skills/write-content',
  '.claude/skills/admin-factory-update',
  '.claude/skills/dev-build-astro',
  '.claude/skills/dev-render-satellite',
  '.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts',
  '.claude/skills/meta-batch-slot-1',
  '.claude/schemas',
]) {
  const dst = path.join(fixtureRoot, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.cpSync(path.join(repoRoot, rel), dst, { recursive: true });
}
fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(fixtureRoot, 'node_modules'), 'dir');

// CLAUDE_PROJECT_DIR names the private root for repo-paths reads and makes
// buildSeesProjectDir see the same tree the copied builder anchors at.
const origProjectDir = process.env.CLAUDE_PROJECT_DIR;
process.env.CLAUDE_PROJECT_DIR = fixtureRoot;

const {
  createHandoffValidationContext,
  validateHandoffSchema,
} = require(path.join(fixtureRoot, '.claude/hooks/validation/validate-handoff-schema')) as typeof import('../validation/validate-handoff-schema');

const specFile = path.join(fixtureRoot, 'spec.md');
fs.writeFileSync(specFile, '# spec' + NL);

function handoffBody(skill: string): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'handoff-fit-fixture',
    skill,
    mode: 'direct',
    inputs: { business_data_path: '.spec/shared/business/' },
    outputs: { log_path: '/.spec/handoff-fit/log.md', deliverable_dir: '/.spec/handoff-fit/d' },
    work: { items: [{ unit_id: 'u1', unit_type: 'buying-guide', spec_path: specFile, source_paths: [] }] },
    user_confirmation: { proceed: true },
  };
}

function writeHandoffFile(name: string, skill: string, minLength?: number): string {
  const file = path.join(fixtureRoot, name);
  let text = JSON.stringify(handoffBody(skill), null, 2) + NL;
  while (minLength !== undefined && text.length <= minLength) {
    text += NL.repeat(minLength - text.length + 1);
  }
  fs.writeFileSync(file, text);
  return file;
}

function validate(handoff: Record<string, unknown>, invokedSkill: string, handoffPath?: string) {
  return validateHandoffSchema(
    handoff,
    invokedSkill,
    createHandoffValidationContext(undefined, handoffPath === undefined ? {} : { handoffPath })
  );
}

const fitErrors = (errors: string[]): string[] => errors.filter((e) => e.includes('reason='));

// Oversize handoff (criterion 2): raw file over the 10x28000 budget refuses.
test('oversize handoff file refuses with reason=handoff-over-limit', () => {
  const file = writeHandoffFile('oversize.json', 'write-batch', OVER_LIMIT);
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  const result = validate(parsed, 'write-batch', file);
  expect(result.valid, 'over-limit handoff must be refused').toBe(false);
  expect(result.errors.some((e) => e.includes('reason=handoff-over-limit')),
    'expected reason=handoff-over-limit, got: ' + JSON.stringify(result.errors)).toBe(true);
});

// Slot render path (criterion 3): invokedSkill is the slot name, the file names
// the batch worker; buildSlotRender's failure lands verbatim in errors.
test('slot invocation routes through buildSlotRender: render failure lands verbatim', () => {
  const worker = '_test-fit-badrender';
  const workerDir = path.join(fixtureRoot, '.claude/skills', worker);
  fs.mkdirSync(workerDir, { recursive: true });
  fs.writeFileSync(path.join(workerDir, 'SKILL.md'), [
    '---',
    'name: ' + worker,
    'description: Temp fit test worker with no page lines.',
    'context: fork',
    'agent: general-purpose',
    'background: true',
    'allowed-tools: [Read, Write]',
    'argument-hint: "[handoff-json-path]"',
    'argument-kind: handoff',
    'output-type: log',
    'batch:',
    '  parent: write-content',
    '  libraries: []',
    '  units:',
    '    buying-guide: units/buying-guide',
    '---',
    '',
    '# Temp ' + worker,
    '',
    'No inject lines here.',
    '',
  ].join(NL));
  try {
    const file = writeHandoffFile('badrender.json', worker);
    const result = validate(handoffBody('meta-batch-slot-1'), 'meta-batch-slot-1', file);
    expect(result.valid, 'render failure must refuse').toBe(false);
    expect(result.errors.includes('worker ' + worker + ' has 0 inject lines, want exactly 10'),
      'expected the verbatim render reason, got: ' + JSON.stringify(result.errors)).toBe(true);
  } finally {
    fs.rmSync(workerDir, { recursive: true, force: true });
  }
});

test('slot invocation with a renderable worker passes', () => {
  const file = writeHandoffFile('goodrender.json', 'write-batch');
  const result = validate(handoffBody('meta-batch-slot-1'), 'meta-batch-slot-1', file);
  expect(result.valid, 'slot render of write-batch must validate: ' + JSON.stringify(result.errors)).toBe(true);
  expect(result.errors.length, 'no errors expected').toBe(0);
});

// Small valid handoff (criterion 4): the fit step adds nothing.
test('small valid write-batch handoff stays valid with a handoffPath', () => {
  const file = writeHandoffFile('small.json', 'write-batch');
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  const result = validate(parsed, 'write-batch', file);
  expect(result.valid, 'small handoff must stay valid: ' + JSON.stringify(result.errors)).toBe(true);
  expect(result.errors.length, 'fit step adds no errors').toBe(0);
});

// Skips (criterion 5a): no handoffPath in context, no fit errors even on oversize content.
test('no handoffPath in context skips the fit step', () => {
  const file = writeHandoffFile('oversize-nopath.json', 'write-batch', OVER_LIMIT);
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  const result = validate(parsed, 'write-batch');
  expect(fitErrors(result.errors).length, 'no reason= errors without handoffPath: ' + JSON.stringify(result.errors)).toBe(0);
  expect(result.valid, 'validation result unchanged by fit').toBe(true);
});

// Skips (criterion 5b): a handoff already carrying errors never reaches the fit step.
test('a handoff with existing errors skips the fit step', () => {
  const file = writeHandoffFile('oversize-broken.json', 'write-batch', OVER_LIMIT);
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  delete (parsed.outputs as Record<string, unknown>).deliverable_dir;
  const result = validate(parsed, 'write-batch', file);
  expect(result.valid, 'the handoff own error still refuses').toBe(false);
  expect(result.errors, 'only the deliverable_dir error may appear').toEqual([
    'work.items requires outputs.deliverable_dir (batch/multi-file output)',
  ]);
});

// Skips (criterion 5c): a foreign .claude tree fails the buildSeesProjectDir gate.
test('foreign CLAUDE_PROJECT_DIR skips the fit step', () => {
  const file = writeHandoffFile('oversize-foreign.json', 'write-batch', OVER_LIMIT);
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  const foreign = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-fit-foreign-'));
  fs.mkdirSync(path.join(foreign, '.claude'));
  const saved = process.env.CLAUDE_PROJECT_DIR;
  try {
    process.env.CLAUDE_PROJECT_DIR = foreign;
    const result = validate(parsed, 'write-batch', file);
    expect(fitErrors(result.errors).length, 'no reason= errors under a foreign project dir: ' + JSON.stringify(result.errors)).toBe(0);
    expect(result.valid, 'fit skipped means nothing added').toBe(true);
  } finally {
    if (saved === undefined) {
      delete process.env.CLAUDE_PROJECT_DIR;
    } else {
      process.env.CLAUDE_PROJECT_DIR = saved;
    }
    fs.rmSync(foreign, { recursive: true, force: true });
  }
});

afterAll(() => {
  if (origProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = origProjectDir;
  }
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
});

