/**
 * Amend Business Records Tests (criteria 1–5)
 *
 * Proves at the real hook boundary:
 * - an admin-amend-business-records handoff is admitted outside
 *   info-gathering, and its declared window lets a worker Edit an existing
 *   listed record (c1)
 * - under that window a Write to a listed record, an Edit to an unlisted
 *   record, an Edit to a listed-but-missing file and an Edit under
 *   from-client are each denied; the window is Edit-only (c2)
 * - admin-add-business-records still denies Edit and Write to an existing
 *   record (c3)
 * - an amend handoff whose item carries a blank decision.words or
 *   decision.date is refused at dispatch naming the item (c4)
 * - the skill manifest states the inputs, Edit-only rule, search scope and
 *   log list; the runbook line and the schema doc name the lane (c5)
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { blueprintPhaseIndex, seedWorkspaceState } from './harness/state-fixtures';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('admin-amend-business-records-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'website'],
  ['extensions'],
  ['schemas'],
]) {
  fs.cpSync(path.join(sourceRoot, '.claude', ...subtree), path.join(tempRoot, '.claude', ...subtree), { recursive: true });
}
// The registry resolves the amend skill and the unchanged create lane from
// their real manifests.
for (const skill of ['admin-amend-business-records', 'admin-add-business-records']) {
  fs.mkdirSync(path.join(tempRoot, '.claude', 'skills', skill), { recursive: true });
  fs.copyFileSync(
    path.join(sourceRoot, '.claude', 'skills', skill, 'SKILL.md'),
    path.join(tempRoot, '.claude', 'skills', skill, 'SKILL.md')
  );
}
fs.mkdirSync(path.join(tempRoot, '.spec'), { recursive: true });
fs.writeFileSync(path.join(tempRoot, '.spec', 'config.md'), '---\nmode: blueprint\n---\n', 'utf8');

const { runCliHook } = require('./harness/run-hook') as typeof import('./harness/run-hook');
const { closeDeclaredOutputWindow, matchDeclaredBusinessOutput, matchCreateOnlyBusinessOutput } =
  require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const { matchAmendBusinessOutput } =
  require('../infrastructure/hook-state-tracking');
const { classifyDeclaredBusinessPath } =
  require('../validation/business-write-gate') as typeof import('../validation/business-write-gate');
const { validateHandoffSchema } =
  require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
const { getSkillByName, getSkillEffortPin, isInlineSkill } =
  require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
const { extractFrontmatter, isFrontmatterError } =
  require('../infrastructure/frontmatter-utils') as typeof import('../infrastructure/frontmatter-utils');

const SPEC_ROOT = path.join(tempRoot, '.spec');
const AMEND_SKILL = 'admin-amend-business-records';
const LANE_SKILL = 'admin-add-business-records';
const TEAM = '/.spec/shared/business/team/overview.md';
const GAPS = '/.spec/shared/business/gaps/report.md';
const MISSING = '/.spec/shared/business/team/history.md';
const FROM_CLIENT = '/.spec/shared/business/from-client/intake.md';
const AMEND_HANDOFF = '/.spec/orchestrator/handoffs/amend-business-records.json';
const AMEND_LOG = '/.spec/administration/logs/admin-amend-business-records/2026-11-22-amend.md';
const LANE_HANDOFF = '/.spec/orchestrator/handoffs/add-business-records.json';
const LANE_LOG = '/.spec/administration/logs/admin-add-business-records/2026-11-22-records.md';

function hookEnv(): Record<string, string> {
  return { CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_SPEC_ROOT: SPEC_ROOT };
}

function writeTemp(rel: string, content: string): void {
  const abs = path.join(tempRoot, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

function runWrite(filePath: string, content: string, agentId?: string) {
  return runCliHook('index.ts',
    { tool_name: 'Write', tool_input: { file_path: filePath, content }, cwd: tempRoot, ...(agentId === undefined ? {} : { agent_id: agentId }) },
    { cwd: tempRoot, env: hookEnv() });
}

function runEdit(filePath: string, oldString: string, newString: string, agentId?: string) {
  return runCliHook('index.ts',
    { tool_name: 'Edit', tool_input: { file_path: filePath, old_string: oldString, new_string: newString }, cwd: tempRoot, ...(agentId === undefined ? {} : { agent_id: agentId }) },
    { cwd: tempRoot, env: hookEnv() });
}

function amendsFor(paths: string[], words: string = 'Remove the 4.9 rating claim', date: string = '2026-11-22') {
  return paths.map((recordPath) => ({
    path: recordPath,
    change: 'Drop the rating line the operator removed',
    decision: { words, date }
  }));
}

function amendHandoffJson(businessPaths: string[], amends: unknown): string {
  return JSON.stringify({
    $schema: 'handoff-v1',
    id: 'amend-business-records-dispatch',
    mode: 'direct',
    skill: AMEND_SKILL,
    objective: 'Amend existing business records per operator decision',
    inputs: { amends },
    verified_inputs: [],
    outputs: { log_path: AMEND_LOG, business_paths: businessPaths },
    user_confirmation: { proceed: true }
  }, null, 2) + '\n';
}

function laneHandoffJson(): string {
  return JSON.stringify({
    $schema: 'handoff-v1',
    id: 'add-business-records-dispatch',
    mode: 'direct',
    skill: LANE_SKILL,
    objective: 'Create missing business records',
    inputs: { records: [{ path: TEAM, facts: [{ fact: 'Supplied by the operator', source: 'operator' }] }] },
    verified_inputs: [],
    outputs: { log_path: LANE_LOG, business_paths: [TEAM] },
    user_confirmation: { proceed: true }
  }, null, 2) + '\n';
}

function dispatchHandoff(skill: string, handoffPath: string) {
  return runCliHook('pretool/pretool-skill.ts',
    { tool_name: 'Skill', tool_input: { skill, args: handoffPath } },
    { cwd: tempRoot, env: hookEnv() });
}

function expectDeny(result: { exitCode: number | null; stdout: string; stderr: string }, needle: string, label: string): void {
  expect(result.exitCode, label + ' exits 2 got ' + result.exitCode + ' ' + result.stderr.slice(0, 300)).toBe(2);
  const combined = result.stdout + '\n' + result.stderr;
  expect(combined.includes('[tamdoma][BLOCK][user-phase-write]'), label + ' keeps the block code in ' + combined.slice(0, 400)).toBe(true);
  expect(combined.toLowerCase().includes(needle.toLowerCase()), label + ' names ' + needle + ' in ' + combined.slice(0, 400)).toBe(true);
}

writeTemp(TEAM.slice(1), '# Team\n\n## Facts\n- Rating 4.9 stars (source: operator)\n');
writeTemp(GAPS.slice(1), '# Gaps\n\n## Facts\n- Rating 4.9 stars (source: operator)\n');
writeTemp(FROM_CLIENT.slice(1), '# Intake\n');

// Amends run outside info-gathering; seed the same skill-phase state the
// lane tests use so denials name the skill phase.
seedWorkspaceState({
  workspace: 'website',
  mode: 'blueprint',
  blueprint: 'ecommerce-website',
  phase: 'content-writing-prep',
  currentPhaseIndex: blueprintPhaseIndex('website/ecommerce-website', 'content-writing-prep'),
  selectedExtensionIds: []
});

// ---------------------------------------------------------------- c1: admit + edit

test('amend handoff declares the record and a worker Edit to the existing file is allowed outside info-gathering', () => {
  writeTemp(AMEND_HANDOFF.slice(1), amendHandoffJson([TEAM], amendsFor([TEAM])));
  const dispatch = dispatchHandoff(AMEND_SKILL, AMEND_HANDOFF);
  expect(dispatch.exitCode, 'amend dispatch admitted: ' + (dispatch.stdout + dispatch.stderr).slice(0, 500)).toBe(0);

  // The window carries the record on the amend list only: it never opens
  // the Write or create lanes.
  expect(matchAmendBusinessOutput('.spec/shared/business/team/overview.md'), 'amend list holds the record').toBe(true);
  expect(matchDeclaredBusinessOutput('.spec/shared/business/team/overview.md'), 'amend path stays off business_paths').toBe(false);
  expect(matchCreateOnlyBusinessOutput('.spec/shared/business/team/overview.md'), 'amend path stays off create_only_business_paths').toBe(false);

  expect(runEdit(TEAM.slice(1), 'Rating 4.9 stars', 'Rating removed per operator decision 2026-11-22', 'amend-worker-1').exitCode,
    'in-window Edit to the existing listed record allowed').toBe(0);

  // Criterion 2 inside the same live window: Write, unlisted, missing and
  // from-client stays refused, and the amend list is Edit-only.
  expectDeny(runWrite(TEAM.slice(1), '# overwrite\n', 'amend-worker-1'), 'amend', 'Write to the listed record denied');
  // A record outside the amend list denies as an ordinary business write,
  // not with the amend message: the amend window only governs its own paths.
  expectDeny(runEdit(GAPS.slice(1), 'Rating 4.9 stars', 'x', 'amend-worker-1'), 'business writes', 'Edit to an unlisted record denied');
  writeTemp(AMEND_HANDOFF.slice(1), amendHandoffJson([TEAM, MISSING], amendsFor([TEAM, MISSING])));
  closeDeclaredOutputWindow('.spec/orchestrator/handoffs/amend-business-records.json');
  expect(dispatchHandoff(AMEND_SKILL, AMEND_HANDOFF).exitCode, 'amend dispatch declaring the missing file admitted').toBe(0);
  expectDeny(runEdit(MISSING.slice(1), 'a', 'b', 'amend-worker-1'), 'amend', 'Edit to a listed missing file denied');
  writeTemp(AMEND_HANDOFF.slice(1), amendHandoffJson([TEAM, FROM_CLIENT], amendsFor([TEAM, FROM_CLIENT])));
  expectDeny(runEdit(FROM_CLIENT.slice(1), 'Intake', 'x', 'amend-worker-1'), 'from-client', 'Edit under from-client denied');
});

test('the amend branch is terminal: a Write to a listed record stays denied inside info-gathering', () => {
  writeTemp(AMEND_HANDOFF.slice(1), amendHandoffJson([TEAM], amendsFor([TEAM])));
  expect(dispatchHandoff(AMEND_SKILL, AMEND_HANDOFF).exitCode, 'amend dispatch admitted').toBe(0);
  seedWorkspaceState({
    workspace: 'website',
    mode: 'blueprint',
    blueprint: 'ecommerce-website',
    phase: 'info-gathering',
    currentPhaseIndex: blueprintPhaseIndex('website/ecommerce-website', 'info-gathering'),
    selectedExtensionIds: []
  });
  expectDeny(runWrite(TEAM.slice(1), '# overwrite\n', 'amend-worker-1'), 'amend', 'Write denied inside info-gathering');
  expect(runEdit(TEAM.slice(1), 'Rating', 'x', 'amend-worker-1').exitCode, 'Edit still allowed inside info-gathering').toBe(0);
  seedWorkspaceState({
    workspace: 'website',
    mode: 'blueprint',
    blueprint: 'ecommerce-website',
    phase: 'content-writing-prep',
    currentPhaseIndex: blueprintPhaseIndex('website/ecommerce-website', 'content-writing-prep'),
    selectedExtensionIds: []
  });
  closeDeclaredOutputWindow('.spec/orchestrator/handoffs/amend-business-records.json');
});

test('a worker Edit to a listed record is denied after the amend window closes, and never to the main session', () => {
  writeTemp(AMEND_HANDOFF.slice(1), amendHandoffJson([TEAM], amendsFor([TEAM])));
  expect(dispatchHandoff(AMEND_SKILL, AMEND_HANDOFF).exitCode, 'second amend dispatch admitted').toBe(0);
  closeDeclaredOutputWindow('.spec/orchestrator/handoffs/amend-business-records.json');
  expectDeny(runEdit(TEAM.slice(1), 'Rating', 'x', 'amend-worker-1'), 'business writes', 'closed-window Edit denied');
  expect(runEdit(TEAM.slice(1), 'Rating', 'x').exitCode, 'main-session business Edit denied').toBe(2);
});

// ---------------------------------------------------------------- c3: lane unchanged

test('admin-add-business-records still denies Edit and Write to the existing record', () => {
  writeTemp(LANE_HANDOFF.slice(1), laneHandoffJson());
  const dispatch = dispatchHandoff(LANE_SKILL, LANE_HANDOFF);
  expect(dispatch.exitCode, 'lane dispatch admitted: ' + (dispatch.stdout + dispatch.stderr).slice(0, 500)).toBe(0);
  expectDeny(runWrite(TEAM.slice(1), '# overwrite\n', 'lane-worker-1'), 'already exists', 'lane Write to existing record denied');
  expectDeny(runEdit(TEAM.slice(1), 'Rating', 'x', 'lane-worker-1'), 'create-only', 'lane Edit to existing record denied');
  closeDeclaredOutputWindow('.spec/orchestrator/handoffs/add-business-records.json');
});

// ---------------------------------------------------------------- c4: decision refusal

test('dispatch refuses an amend item whose decision.words or decision.date is blank', () => {
  const valid = validateHandoffSchema(
    JSON.parse(amendHandoffJson([TEAM], amendsFor([TEAM]))), AMEND_SKILL);
  expect(valid.errors, 'complete amend handoff validates: ' + valid.errors.join('; ')).toEqual([]);

  const blankWords = validateHandoffSchema(
    JSON.parse(amendHandoffJson([TEAM], [{ path: TEAM, change: 'c', decision: { words: '  ', date: '2026-11-22' } }])), AMEND_SKILL);
  expect(blankWords.errors.some((e: string) => e.includes('amend') && e.includes('amends[0]')), 'blank words names the item: ' + blankWords.errors.join('; ')).toBe(true);

  const blankDate = validateHandoffSchema(
    JSON.parse(amendHandoffJson([TEAM], [{ path: TEAM, change: 'c', decision: { words: 'keep', date: '' } }])), AMEND_SKILL);
  expect(blankDate.errors.some((e: string) => e.includes('amend') && e.includes('amends[0]')), 'blank date names the item: ' + blankDate.errors.join('; ')).toBe(true);

  const missing = validateHandoffSchema(
    JSON.parse(amendHandoffJson([TEAM], [{ path: TEAM, change: 'c' }])), AMEND_SKILL);
  expect(missing.errors.some((e: string) => e.includes('amend') && e.includes('amends[0]')), 'missing decision names the item: ' + missing.errors.join('; ')).toBe(true);

  writeTemp('.spec/orchestrator/handoffs/amend-blank.json',
    amendHandoffJson([TEAM], [{ path: TEAM, change: 'c', decision: { words: '', date: '2026-11-22' } }]));
  const refused = dispatchHandoff(AMEND_SKILL, '/.spec/orchestrator/handoffs/amend-blank.json');
  expect(refused.exitCode, 'blank decision refused at dispatch exit ' + refused.exitCode + ' ' + refused.stderr.slice(0, 300)).toBe(2);
  const combined = refused.stdout + '\n' + refused.stderr;
  expect(combined.includes('handoff-schema-invalid'), 'dispatch refusal is the schema rule in ' + combined.slice(0, 400)).toBe(true);
  expect(combined.includes('amends[0]'), 'dispatch refusal names the item in ' + combined.slice(0, 400)).toBe(true);
});

// ------------------------------------------------------- c5: manifest and docs

test('the amend skill resolves through the registry with the pinned shape', () => {
  const skill = getSkillByName(AMEND_SKILL);
  expect(skill, 'registry must resolve ' + AMEND_SKILL).not.toBeNull();
  expect(skill!.name).toBe(AMEND_SKILL);
  expect(skill!.category).toBe('administration');
  expect(isInlineSkill(AMEND_SKILL), 'the amend skill dispatches as a fork subagent').toBe(false);
  const pin = getSkillEffortPin(AMEND_SKILL);
  expect(pin, 'fork skills carry a model/effort pin').not.toBeNull();
  expect(pin!.model).toBe('claude-opus-5-5');
  expect(pin!.effort).toBe('medium');
  expect(skill!.argumentKind).toBe('handoff');
  expect(skill!.outputType).toBe('log');
  expect(skill!.produces, 'the amend skill declares no produces patterns').toBeFalsy();
});

test('the amend manifest requires the amends input', () => {
  const skill = getSkillByName(AMEND_SKILL);
  const required = skill && skill.inputs && Array.isArray(skill.inputs.required) ? skill.inputs.required : [];
  const keys = required.map((entry: { key?: string }) => entry.key);
  expect(keys).toContain('amends');
});

test('amend business paths classify declared; invalid shapes still refuse', () => {
  expect(classifyDeclaredBusinessPath(TEAM, null, AMEND_SKILL)).toBe('declared');
  expect(classifyDeclaredBusinessPath('/.spec/shared/business/from-client/x.md', null, AMEND_SKILL)).toBe('invalid');
  expect(classifyDeclaredBusinessPath('/.spec/shared/business/', null, AMEND_SKILL)).toBe('invalid');
  expect(classifyDeclaredBusinessPath('/.spec/shared/business/team/', null, AMEND_SKILL)).toBe('invalid');
});

test('SKILL.md carries the Edit-only toolset and the fixed references; the runbook and schema doc name the lane', () => {
  const skill = fs.readFileSync(path.join(sourceRoot, '.claude', 'skills', AMEND_SKILL, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(skill);
  if (fm === null || isFrontmatterError(fm)) {
    throw new Error('SKILL.md frontmatter does not parse');
  }
  // Edit-only is a parsed-field contract: the manifest admits Edit, never Write.
  for (const key of ['tools', 'allowed-tools']) {
    const toolset = Array.isArray(fm[key])
      ? (fm[key] as unknown[]).map(String)
      : String(fm[key] ?? '').split(',').map((t) => t.trim());
    expect(toolset, key + ' admits Edit').toContain('Edit');
    expect(toolset, key + ' never admits Write').not.toContain('Write');
  }
  // Fixed references the procedure must name: the declared write set and
  // the search scope's mapping file.
  expect(skill).toContain('outputs.business_paths');
  expect(skill).toContain('meta-mapping.md');

  const runbook = fs.readFileSync(path.join(sourceRoot, '.claude', 'workflow', 'orchestrator.md'), 'utf8');
  expect(runbook, 'runbook line names the amend lane').toContain(AMEND_SKILL);
  const schemaDoc = fs.readFileSync(path.join(sourceRoot, '.claude', 'workflow', 'orchestrator', 'handoff-schema.md'), 'utf8');
  expect(schemaDoc, 'handoff schema documents the amend exception').toContain(AMEND_SKILL);
});

afterAll(() => {
  project.cleanup();
});
