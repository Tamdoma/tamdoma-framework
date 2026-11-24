/**
 * Business Record Lane Tests (criteria 2, 3, 4)
 *
 * Proves at the real hook boundary:
 * - admin-add-business-records resolves through the registry admission reads (c4)
 * - its handoff's business paths classify 'declared' without a produces match;
 *   root, directory, from-client, and lookalike refusals stand (c2, c3)
 * - its declared-output window writes are create-only Write through index.ts (c2)
 * - other skills' business paths stay exact-produces; an exact producer still
 *   overwrites its own file (c3)
 * - halt.md and handoff-schema.md state the lane procedure (c4)
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { blueprintPhaseIndex, seedWorkspaceState } from './harness/state-fixtures';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('business-record-lane-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'website'],
  ['workspaces', 'landing-pages'],
  ['extensions'],
  ['schemas'],
]) {
  fs.cpSync(path.join(sourceRoot, '.claude', ...subtree), path.join(tempRoot, '.claude', ...subtree), { recursive: true });
}
// Real skills the registry must resolve: the lane itself and the exact-produce
// producer whose overwrite must keep working.
for (const skill of ['admin-add-business-records', 'write-research-voc']) {
  fs.mkdirSync(path.join(tempRoot, '.claude', 'skills', skill), { recursive: true });
  fs.copyFileSync(
    path.join(sourceRoot, '.claude', 'skills', skill, 'SKILL.md'),
    path.join(tempRoot, '.claude', 'skills', skill, 'SKILL.md')
  );
}
// A real .spec/config.md keeps ensureSpecExists from reaching for the
// .spec-template folder the temp root does not carry.
fs.mkdirSync(path.join(tempRoot, '.spec'), { recursive: true });
fs.writeFileSync(path.join(tempRoot, '.spec', 'config.md'), '---\nmode: blueprint\n---\n', 'utf8');

const { runCliHook } = require('./harness/run-hook') as typeof import('./harness/run-hook');
const { closeDeclaredOutputWindow, openDeclaredOutputWindow } =
  require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const { classifyDeclaredBusinessPath } =
  require('../validation/business-write-gate') as typeof import('../validation/business-write-gate');
const { validateHandoffSchema } =
  require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
const { getSkillByName, getSkillEffortPin, isInlineSkill } =
  require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');

const SPEC_ROOT = path.join(tempRoot, '.spec');
const LANE_SKILL = 'admin-add-business-records';
const LANE_HANDOFF = '/.spec/orchestrator/handoffs/add-business-records.json';
const LANE_LOG = '/.spec/workspaces/website/logs/administration/admin-add-business-records/2026-10-21-records.md';
const TEAM = '/.spec/shared/business/team/overview.md';
const PRODUCT_A = '/.spec/shared/business/products/sample-products/widget.md';
const PREEXISTING = '/.spec/shared/business/products/sample-products/doohickey.md';
const PRODUCER = 'test-business-research';
const PRODUCER_HANDOFF = '/.spec/orchestrator/handoffs/producer.json';
const PRODUCER_LOG = '/.spec/testing/logs/test-business-research/2026-10-21-research.md';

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

function recordsFor(paths: string[]): Array<{ path: string; facts: Array<{ fact: string; source: string }> }> {
  return paths.map((recordPath) => ({
    path: recordPath,
    facts: [{ fact: 'Supplied by the operator during halt recovery', source: 'operator' }]
  }));
}

function handoffJson(skill: string, businessPaths: string[], logPath: string): string {
  return JSON.stringify({
    $schema: 'handoff-v1',
    id: skill + '-dispatch',
    mode: 'direct',
    skill,
    objective: 'Create missing business records',
    inputs: skill === LANE_SKILL ? { records: recordsFor(businessPaths) } : {},
    verified_inputs: [],
    outputs: { log_path: logPath, business_paths: businessPaths },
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

writeTemp('.claude/skills/' + PRODUCER + '/SKILL.md',
  '---\nname: ' + PRODUCER + '\nargument-kind: handoff\noutput-type: log\nproduces:\n'
  + '  - key: voc_research\n    output_path_pattern: "/.spec/shared/business/voc/research.md"\n    format: markdown\n'
  + '---\n# Fixture\n');

// Business writes at a skill phase are gated; seed the same phase the resume
// test uses so every denial names the skill phase, not a stale walk.
seedWorkspaceState({
  workspace: 'website',
  mode: 'blueprint',
  blueprint: 'ecommerce-website',
  phase: 'content-writing-prep',
  currentPhaseIndex: blueprintPhaseIndex('website/ecommerce-website', 'content-writing-prep'),
  selectedExtensionIds: []
});

// ---------------------------------------------------------------- c4: registry

test('admin-add-business-records resolves through the registry', () => {
  const skill = getSkillByName(LANE_SKILL);
  expect(skill, 'registry must resolve ' + LANE_SKILL).not.toBeNull();
  expect(skill!.name).toBe(LANE_SKILL);
  expect(skill!.category).toBe('administration');
  expect(isInlineSkill(LANE_SKILL), 'the lane dispatches as a fork subagent').toBe(false);
  expect(getSkillEffortPin(LANE_SKILL), 'fork skills carry a model/effort pin').not.toBeNull();
  expect(skill!.argumentKind).toBe('handoff');
  expect(skill!.outputType).toBe('log');
  expect(skill!.produces, 'the lane declares no produces patterns').toBeFalsy();
});

test('the lane manifest requires the records input', () => {
  const skill = getSkillByName(LANE_SKILL);
  const required = skill && skill.inputs && Array.isArray(skill.inputs.required) ? skill.inputs.required : [];
  const keys = required.map((entry: { key?: string }) => entry.key);
  expect(keys).toContain('records');
});

// ------------------------------------------------- c2/c3: business path classes

test('lane business paths classify declared without produces; invalid shapes still refuse', () => {
  expect(classifyDeclaredBusinessPath(TEAM, null, LANE_SKILL)).toBe('declared');
  expect(classifyDeclaredBusinessPath(PRODUCT_A, null, LANE_SKILL)).toBe('declared');
  expect(classifyDeclaredBusinessPath('/.spec/shared/business/from-client/x.md', null, LANE_SKILL)).toBe('invalid');
  expect(classifyDeclaredBusinessPath('/.spec/shared/business/', null, LANE_SKILL)).toBe('invalid');
  expect(classifyDeclaredBusinessPath('/.spec/shared/business/team/', null, LANE_SKILL)).toBe('invalid');
});

test('other skills keep exact-produces admission', () => {
  const voc = getSkillByName('write-research-voc');
  const produces = voc && voc.produces ? voc.produces : null;
  expect(classifyDeclaredBusinessPath('/.spec/shared/business/voc/research.md', produces, 'write-research-voc')).toBe('declared');
  expect(classifyDeclaredBusinessPath(TEAM, produces, 'write-research-voc')).toBe('undeclared');
  expect(classifyDeclaredBusinessPath(TEAM, [], 'any-other-skill')).toBe('undeclared');
});

test('a lane handoff declaring arbitrary record files passes schema; from-client refuses', () => {
  writeTemp(LANE_HANDOFF.slice(1), handoffJson(LANE_SKILL, [TEAM, PRODUCT_A], LANE_LOG));
  const valid = validateHandoffSchema(JSON.parse(fs.readFileSync(path.join(tempRoot, LANE_HANDOFF.slice(1)), 'utf8')), LANE_SKILL);
  expect(valid.errors, 'lane handoff must validate: ' + valid.errors.join('; ')).toEqual([]);
  writeTemp('.spec/orchestrator/handoffs/lane-from-client.json', handoffJson(LANE_SKILL, ['/.spec/shared/business/from-client/x.md'], LANE_LOG));
  const refused = validateHandoffSchema(
    JSON.parse(fs.readFileSync(path.join(tempRoot, '.spec/orchestrator/handoffs/lane-from-client.json'), 'utf8')), LANE_SKILL);
  expect(refused.errors.some((e: string) => e.includes('handoff-business-path-invalid')), 'from-client stays invalid: ' + refused.errors.join('; ')).toBe(true);
});

test('another skill declaring an undeclared business path still refuses', () => {
  writeTemp(PRODUCER_HANDOFF.slice(1), handoffJson(PRODUCER, [TEAM], PRODUCER_LOG));
  const refused = validateHandoffSchema(
    JSON.parse(fs.readFileSync(path.join(tempRoot, PRODUCER_HANDOFF.slice(1)), 'utf8')), PRODUCER);
  expect(refused.errors.some((e: string) => e.includes('handoff-business-path-undeclared')), 'undeclared refusal stands: ' + refused.errors.join('; ')).toBe(true);
});

// --------------------------------------------------- c2/c3: create-only writes

function dispatchLane(): void {
  writeTemp(LANE_HANDOFF.slice(1), handoffJson(LANE_SKILL, [TEAM, PRODUCT_A, PREEXISTING], LANE_LOG));
  writeTemp(PREEXISTING.slice(1), '# Doohickey\n\n## Facts\n- Already on disk before the halt (source: operator)\n');
  const result = dispatchHandoff(LANE_SKILL, LANE_HANDOFF);
  expect(result.exitCode, 'lane dispatch admitted: ' + result.stderr.slice(0, 400)).toBe(0);
}

test('create-only lane: missing-file Writes pass, existing files and Edits refuse', () => {
  dispatchLane();
  expect(runWrite('.spec/shared/business/team/overview.md', '# Team\n\n## Facts\n- Two founders (source: operator)\n', 'lane-agent-1').exitCode, 'lane Write creates the missing record').toBe(0);
  expect(runWrite('.spec/shared/business/products/sample-products/widget.md', '# Widget\n', 'lane-agent-1').exitCode, 'lane Write creates the product record').toBe(0);

  // Now both exist: a second Write to a declared path is denied. A declared
  // path that existed before the dispatch is never claimed at all.
  expectDeny(runWrite('.spec/shared/business/products/sample-products/doohickey.md', '# overwrite\n', 'lane-agent-1'), 'already exists', 'pre-existing declared record denied');
  expectDeny(runWrite('.spec/shared/business/team/overview.md', '# overwrite\n', 'lane-agent-1'), 'already exists', 'lane overwrite denied');
  expectDeny(runEdit('.spec/shared/business/products/sample-products/widget.md', 'Widget', 'Gizmo', 'lane-agent-1'), 'create-only', 'lane Edit denied');

  // Undeclared sibling, from-client, and main-session writes stay denied.
  expectDeny(runWrite('.spec/shared/business/customers/new.md', '# x\n', 'lane-agent-1'), 'business writes', 'undeclared sibling denied');
  expectDeny(runWrite('.spec/shared/business/from-client/new.md', '# x\n', 'lane-agent-1'), 'from-client', 'from-client denied');
  expect(runWrite('.spec/shared/business/goals/new.md', '# x\n').exitCode, 'main-session business write denied').toBe(2);
});

test('the create-only window closes with the dispatch', () => {
  dispatchLane();
  closeDeclaredOutputWindow('.spec/orchestrator/handoffs/add-business-records.json');
  expectDeny(runWrite('.spec/shared/business/team/overview.md', '# late\n', 'lane-agent-1'), 'business writes', 'closed-window write denied');
});

test('an exact producer still overwrites its own declared file', () => {
  writeTemp(PRODUCER_HANDOFF.slice(1), handoffJson(PRODUCER, ['/.spec/shared/business/voc/research.md'], PRODUCER_LOG));
  expect(dispatchHandoff(PRODUCER, PRODUCER_HANDOFF).exitCode, 'producer dispatch admitted').toBe(0);
  expect(runWrite('.spec/shared/business/voc/research.md', '# v1\n', 'producer-agent').exitCode, 'producer first Write').toBe(0);
  expect(runWrite('.spec/shared/business/voc/research.md', '# v2 overwritten\n', 'producer-agent').exitCode, 'producer overwrite of own file stands').toBe(0);
});

// -------------------------------------------------------------- c4: procedure

test('halt.md and the handoff contract document the lane', () => {
  const halt = fs.readFileSync(path.join(sourceRoot, '.claude/workflow/orchestrator/halt.md'), 'utf8');
  expect(halt).toContain('MISSING_BUSINESS_DATA');
  expect(halt).toContain('PRODUCT_RECORD_MISSING');
  expect(halt).toContain(LANE_SKILL);
  const schemaDoc = fs.readFileSync(path.join(sourceRoot, '.claude/workflow/orchestrator/handoff-schema.md'), 'utf8');
  expect(schemaDoc).toContain(LANE_SKILL);
});

// ------------------------------------------- business-facts-records criterion 7

test('past info-gathering, a missing gbp-profiles.yaml halts and the lane creates it through the same check', () => {
  const { spawnSync } = require('child_process') as typeof import('child_process');
  const check = path.join(sourceRoot, '.claude/skills/admin-add-business-records/scripts/check-business-facts.ts');
  const listArgs = [
    '--serp-list', path.join(sourceRoot, 'integrations/tests/fixtures/dataforseo/locations-us.json'),
    '--ads-list', path.join(sourceRoot, '.claude/hooks/tests/fixtures/ia-spine/recordings/locations-ads-us.json')
  ];
  const businessDir = path.join(tempRoot, '.spec/shared/business');
  const runCheck = () => spawnSync('bun', [check, '--business', businessDir, '--scope', 'local', ...listArgs], { cwd: sourceRoot, encoding: 'utf8' });

  const halted = runCheck();
  expect(halted.status, 'check halts without the record: ' + halted.stdout + halted.stderr).toBe(1);
  expect(halted.stderr).toContain('MISSING_BUSINESS_DATA');
  expect(halted.stderr).toContain('facts/gbp-profiles.yaml');

  const record = '/.spec/shared/business/facts/gbp-profiles.yaml';
  const coordinates = '/.spec/shared/business/facts/office-coordinates.yaml';
  const handoff = '/.spec/orchestrator/handoffs/add-gbp-profiles.json';
  writeTemp(handoff.slice(1), handoffJson(LANE_SKILL, [record, coordinates], '/.spec/workspaces/website/logs/administration/admin-add-business-records/2026-11-15-gbp-profiles.md'));
  expect(dispatchHandoff(LANE_SKILL, handoff).exitCode, 'gbp-profiles lane dispatch admitted').toBe(0);
  const content = fs.readFileSync(path.join(sourceRoot, '.claude/hooks/tests/fixtures/ia-spine/buffalo/business/facts/gbp-profiles.yaml'), 'utf8');
  const write = runWrite(record.slice(1), content, 'lane-agent-gbp');
  expect(write.exitCode, 'lane Write creates facts/gbp-profiles.yaml: ' + write.stderr.slice(0, 400)).toBe(0);
  writeTemp(record.slice(1), content);

  // office-coordinates-reach-schema criterion 2: the local route also requires the coordinates record.
  const halfway = runCheck();
  expect(halfway.status, 'check halts without the coordinates record: ' + halfway.stdout + halfway.stderr).toBe(1);
  expect(halfway.stderr).toContain('MISSING_BUSINESS_DATA');
  expect(halfway.stderr).toContain('facts/office-coordinates.yaml');

  const coordinatesContent = fs.readFileSync(path.join(sourceRoot, '.claude/hooks/tests/fixtures/ia-spine/buffalo/office-coordinates.yaml'), 'utf8');
  const coordinatesWrite = runWrite(coordinates.slice(1), coordinatesContent, 'lane-agent-gbp');
  expect(coordinatesWrite.exitCode, 'lane Write creates facts/office-coordinates.yaml: ' + coordinatesWrite.stderr.slice(0, 400)).toBe(0);
  writeTemp(coordinates.slice(1), coordinatesContent);

  const passed = runCheck();
  expect(passed.status, 'check passes on the created records: ' + passed.stderr).toBe(0);

  const halt = fs.readFileSync(path.join(sourceRoot, '.claude/workflow/orchestrator/halt.md'), 'utf8');
  expect(halt).toContain('facts/gbp-profiles.yaml');
  expect(halt).toContain('facts/office-coordinates.yaml');
});

afterAll(() => {
  project.cleanup();
});
