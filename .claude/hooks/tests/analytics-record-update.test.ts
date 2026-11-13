/**
 * Analytics Record Update Tests (criteria 1, 2, 3)
 *
 * Proves at the real hook boundary (INTAKE #445 reproduction):
 * - a targeted-route handoff for arch-create-analytics-config declaring
 *   outputs.business_paths [/.spec/shared/business/integrations/google-analytics.yaml]
 *   is admitted outside info-gathering, and that window's Write/Edit to the
 *   existing record pass the business write gate (c1)
 * - inside the same window a write to any other business path or to
 *   from-client is still refused, and admin-add-business-records still
 *   refuses an existing record (c2)
 * - the targeted route's instructions name the handoff inputs carrying the
 *   operator-confirmed fields and decision, the only-named-fields rule, the
 *   ID validation rules apply-config.md uses, and the no-live-API rule (c3)
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { blueprintPhaseIndex, seedWorkspaceState } from './harness/state-fixtures';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('analytics-record-update-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'website'],
  ['extensions'],
  ['schemas'],
]) {
  fs.cpSync(path.join(sourceRoot, '.claude', ...subtree), path.join(tempRoot, '.claude', ...subtree), { recursive: true });
}
// The real producer: registry resolution, produces classification, and the
// route's receiving manifest read the skill SKILL.md plus the routed
// subroutine's frontmatter.
for (const skill of ['arch-create-analytics-config', 'admin-add-business-records']) {
  fs.mkdirSync(path.join(tempRoot, '.claude', 'skills', skill), { recursive: true });
  fs.copyFileSync(
    path.join(sourceRoot, '.claude', 'skills', skill, 'SKILL.md'),
    path.join(tempRoot, '.claude', 'skills', skill, 'SKILL.md')
  );
}
fs.mkdirSync(path.join(tempRoot, '.claude', 'skills', 'arch-create-analytics-config', 'subroutines', 'targeted'), { recursive: true });
fs.copyFileSync(
  path.join(sourceRoot, '.claude', 'skills', 'arch-create-analytics-config', 'subroutines', 'targeted', 'apply-change.md'),
  path.join(tempRoot, '.claude', 'skills', 'arch-create-analytics-config', 'subroutines', 'targeted', 'apply-change.md')
);
// A real .spec/config.md keeps ensureSpecExists from reaching for the
// .spec-template folder the temp root does not carry.
fs.mkdirSync(path.join(tempRoot, '.spec'), { recursive: true });
fs.writeFileSync(path.join(tempRoot, '.spec', 'config.md'), '---\nmode: blueprint\n---\n', 'utf8');

const { runCliHook } = require('./harness/run-hook') as typeof import('./harness/run-hook');
const { closeDeclaredOutputWindow } =
  require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');

const SPEC_ROOT = path.join(tempRoot, '.spec');
const SKILL = 'arch-create-analytics-config';
const LANE_SKILL = 'admin-add-business-records';
const RECORD = '/.spec/shared/business/integrations/google-analytics.yaml';
const RECORD_YAML = 'gtm:\n  container_public_id: null\nga4:\n  measurement_id: null\n  property_id: null\n';
const HANDOFF = '/.spec/orchestrator/handoffs/analytics-record-update.json';
const LOG = '/.spec/architecture/logs/arch-create-analytics-config/2026-10-27-record-update.md';
const DELIVERABLE_DIR = '/.spec/workspaces/website/deliverables/architecture/analytics-config/example-site';
const LANE_HANDOFF = '/.spec/orchestrator/handoffs/add-business-records.json';
const LANE_LOG = '/.spec/administration/logs/admin-add-business-records/2026-10-27-records.md';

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

function handoffJson(): string {
  return JSON.stringify({
    $schema: 'handoff-v1',
    id: 'analytics-record-update-dispatch',
    mode: 'direct',
    skill: SKILL,
    route: 'targeted',
    objective: 'Record the operator-confirmed GA4 decision and public IDs in the integrations record',
    inputs: {
      project_slug: 'example-site',
      ga4_measurement_id: 'G-ABCDEF1234',
      ga4_property_id: '123456789',
      analytics_decision: 'Operator confirmed GA4 on 2026-10-27'
    },
    verified_inputs: [],
    outputs: { log_path: LOG, deliverable_dir: DELIVERABLE_DIR, business_paths: [RECORD] },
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
    inputs: { records: [{ path: RECORD, facts: [{ fact: 'Supplied by the operator', source: 'operator' }] }] },
    verified_inputs: [],
    outputs: { log_path: LANE_LOG, business_paths: [RECORD] },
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

writeTemp(RECORD.slice(1), RECORD_YAML);

// The existing record predates any window; the seed phase mirrors the #445
// report (development-data-extraction-prep, outside info-gathering).
seedWorkspaceState({
  workspace: 'website',
  mode: 'blueprint',
  blueprint: 'national-brand-website',
  phase: 'development-data-extraction-prep',
  currentPhaseIndex: blueprintPhaseIndex('website/national-brand-website', 'development-data-extraction-prep'),
  selectedExtensionIds: []
});

// ---------------------------------------------------------------- c1: admit + write

test('targeted handoff declaring the integrations record is admitted and its write window authorizes the existing record outside info-gathering', () => {
  writeTemp(HANDOFF.slice(1), handoffJson());
  const dispatch = dispatchHandoff(SKILL, HANDOFF);
  expect(dispatch.exitCode, 'targeted dispatch admitted: ' + (dispatch.stdout + dispatch.stderr).slice(0, 500)).toBe(0);

  // The window's write to the existing record is allowed for the forked
  // worker; both Write and Edit are declared-output writes.
  expect(runWrite(RECORD, RECORD_YAML.replace('measurement_id: null', 'measurement_id: "G-ABCDEF1234"'), 'analytics-worker-1').exitCode,
    'in-window Write to the existing record allowed').toBe(0);
  expect(runEdit(RECORD, 'property_id: null', 'property_id: "123456789"', 'analytics-worker-1').exitCode,
    'in-window Edit to the existing record allowed').toBe(0);

  // Criterion 2 inside the same live window: other business paths and
  // from-client stay refused, and a main-session write is never authorized.
  expectDeny(runWrite('.spec/shared/business/voc/research.md', '# v\n', 'analytics-worker-1'), 'business writes', 'undeclared sibling refused in-window');
  expectDeny(runWrite('.spec/shared/business/from-client/intake.md', '# v\n', 'analytics-worker-1'), 'from-client', 'from-client refused in-window');
  expect(runWrite('.spec/shared/business/team/overview.md', '# t\n').exitCode, 'main-session business write still refused').toBe(2);
});

test('admin-add-business-records still refuses the existing integrations record', () => {
  writeTemp(LANE_HANDOFF.slice(1), laneHandoffJson());
  const dispatch = dispatchHandoff(LANE_SKILL, LANE_HANDOFF);
  expect(dispatch.exitCode, 'lane dispatch admitted: ' + (dispatch.stdout + dispatch.stderr).slice(0, 500)).toBe(0);
  expectDeny(runWrite(RECORD, RECORD_YAML, 'lane-worker-1'), 'already exists', 'lane refuses the existing record');
  closeDeclaredOutputWindow('.spec/orchestrator/handoffs/add-business-records.json');
});

// ------------------------------------------------------- c3: writer instruction

test('the targeted route instructions name the record inputs, the keep rule, the ID rules, and the no-live-API rule', () => {
  const doc = fs.readFileSync(
    path.join(sourceRoot, '.claude', 'skills', 'arch-create-analytics-config', 'subroutines', 'targeted', 'apply-change.md'),
    'utf8'
  );
  // The instruction states the same literal path the write gate enforces.
  expect(doc).toContain('/.spec/shared/business/integrations/google-analytics.yaml');
  // The handoff inputs carrying the operator-confirmed fields and decision.
  for (const key of ['ga4_measurement_id', 'ga4_property_id', 'gtm_container_public_id', 'analytics_decision']) {
    expect(doc, 'apply-change names input ' + key).toContain(key);
  }
  // The record fields the operator-confirmed inputs map to.
  for (const field of ['ga4.measurement_id', 'ga4.property_id', 'gtm.container_public_id', 'decision']) {
    expect(doc, 'apply-change names record field ' + field).toContain(field);
  }
  // Only the named fields change; every other value is kept.
  expect(doc.toLowerCase()).toContain('keep every other value');
  // The same ID validation rules apply-config.md uses.
  expect(doc).toContain('analytics-id-rules.js');
  // The no-live-API rule stays.
  expect(doc.toLowerCase()).toContain('no live api');
});

afterAll(() => {
  project.cleanup();
});
