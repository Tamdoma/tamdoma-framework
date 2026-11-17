/**
 * Business Record Lane Resume Test (criterion 1)
 *
 * Disposable ecommerce-website fixture at content-writing-prep:
 * write-content prep completes blocked on a HALT; the lane dispatch is
 * admitted through real Skill admission; its worker's Writes land through the
 * real PreToolUse hook; state beyond the lane's own records is unchanged; a
 * fresh prep rerun is admitted.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { blueprintPhaseIndex, seedWorkspaceState } from './harness/state-fixtures';
import { spawnSync } from 'node:child_process';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('business-record-lane-resume-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'website'],
  ['workspaces', 'landing-pages'],
  ['extensions'],
  ['schemas'],
]) {
  fs.cpSync(path.join(sourceRoot, '.claude', ...subtree), path.join(tempRoot, '.claude', ...subtree), { recursive: true });
}
for (const skill of ['admin-add-business-records', 'write-content']) {
  fs.cpSync(path.join(sourceRoot, '.claude', 'skills', skill), path.join(tempRoot, '.claude', 'skills', skill), { recursive: true });
}
// A real .spec/config.md keeps ensureSpecExists from reaching for the
// .spec-template folder the temp root does not carry.
fs.mkdirSync(path.join(tempRoot, '.spec'), { recursive: true });
fs.writeFileSync(path.join(tempRoot, '.spec', 'config.md'), '---\nmode: blueprint\n---\n', 'utf8');

const { runCliHook } = require('./harness/run-hook') as typeof import('./harness/run-hook');
const { readHookState, invalidateCache, mutateHookStateStrict } =
  require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const { normalizeRepoRelative } =
  require('../infrastructure/paths') as typeof import('../infrastructure/paths');

const SPEC_ROOT = path.join(tempRoot, '.spec');
const SESSION = 'resume-session-1';
const PREP_HANDOFF = '/.spec/orchestrator/handoffs/write-content-prep.json';
const PREP_LOG = '/.spec/workspaces/website/logs/writing/write-content/2026-10-21-prep.md';
const PREP_RERUN_HANDOFF = '/.spec/orchestrator/handoffs/write-content-prep-rerun.json';
const PREP_RERUN_LOG = '/.spec/workspaces/website/logs/writing/write-content/2026-10-21-prep-rerun.md';
const LANE_HANDOFF = '/.spec/orchestrator/handoffs/add-business-records.json';
const LANE_LOG = '/.spec/workspaces/website/logs/administration/admin-add-business-records/2026-10-21-records.md';
const RECORDS = [
  '/.spec/shared/business/team/overview.md',
  '/.spec/shared/business/products/sample-products/widget.md',
  '/.spec/shared/business/products/sample-products/gizmo.md'
];

function hookEnv(): Record<string, string> {
  return { CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_SPEC_ROOT: SPEC_ROOT };
}

function writeTemp(rel: string, content: string): void {
  const abs = path.join(tempRoot, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

function runSkillPretool(skill: string, handoffPath: string, toolUseId: string) {
  return runCliHook('pretool/pretool-skill.ts',
    { tool_name: 'Skill', tool_input: { skill, args: handoffPath }, session_id: SESSION, tool_use_id: toolUseId },
    { cwd: tempRoot, env: hookEnv() });
}

function runSkillPosttool(skill: string, handoffPath: string, toolUseId: string, extra: Record<string, unknown>) {
  return runCliHook('posttool/posttool-skill.ts',
    { tool_name: 'Skill', tool_input: { skill, args: handoffPath }, session_id: SESSION, tool_use_id: toolUseId, ...extra },
    { cwd: tempRoot, env: hookEnv() });
}

function runWrite(filePath: string, content: string, agentId: string) {
  return runCliHook('index.ts',
    { tool_name: 'Write', tool_input: { file_path: filePath, content }, cwd: tempRoot, agent_id: agentId },
    { cwd: tempRoot, env: hookEnv() });
}

function prepHandoffJson(logPath: string): string {
  return JSON.stringify({
    $schema: 'handoff-v1',
    id: 'write-content-prep',
    mode: 'blueprint',
    blueprint: 'ecommerce-website',
    phase: 'content-writing-prep',
    route: 'prep',
    skill: 'write-content',
    objective: 'Write-content prep unit specs',
    inputs: {
      ia_path: '/.spec/workspaces/website/deliverables/ia/site.md',
      spec_output_path: '/.spec/workspaces/website/context/writing/site/unit-specs/',
      output_path: '/.spec/workspaces/website/deliverables/writing/site/',
      meta_mapping_path: '/.spec/workspaces/website/deliverables/seo/meta-mapping.md',
      page_plan_path: '/.spec/workspaces/website/deliverables/ia/page-plan.yaml',
      wireframes_path: '/.spec/workspaces/website/deliverables/design/wireframes/',
      business_data_path: '/.spec/shared/business/'
    },
    verified_inputs: [],
    outputs: { log_path: logPath, deliverable_dir: '/.spec/workspaces/website/context/writing/site/unit-specs/' },
    user_confirmation: { proceed: true }
  }, null, 2) + '\n';
}

function laneHandoffJson(): string {
  return JSON.stringify({
    $schema: 'handoff-v1',
    id: 'add-business-records',
    mode: 'direct',
    skill: 'admin-add-business-records',
    objective: 'Create missing business records for the halted prep',
    inputs: {
      records: RECORDS.map((recordPath) => ({
        path: recordPath,
        facts: [{ fact: 'Supplied by the operator during halt recovery', source: 'operator' }]
      }))
    },
    verified_inputs: [],
    outputs: { log_path: LANE_LOG, business_paths: RECORDS },
    user_confirmation: { proceed: true }
  }, null, 2) + '\n';
}

seedWorkspaceState({
  workspace: 'website',
  mode: 'blueprint',
  blueprint: 'ecommerce-website',
  phase: 'content-writing-prep',
  currentPhaseIndex: blueprintPhaseIndex('website/ecommerce-website', 'content-writing-prep'),
  selectedExtensionIds: []
});

function stateSnapshot(): { root: string; workspace: string; dispatches: string; checkpointOutcomes: string } {
  const read = (rel: string) => fs.readFileSync(path.join(tempRoot, rel), 'utf8');
  invalidateCache();
  return {
    root: read('.spec/orchestrator/state.md'),
    workspace: read('.spec/workspaces/website/orchestrator/state.md'),
    dispatches: JSON.stringify(readHookState(true).skill_dispatches ?? {}, null, 2),
    checkpointOutcomes: JSON.stringify(readHookState(true).checkpoint_outcomes ?? {}, null, 2)
  };
}

// The lane fork's real first prompt: the skill's own ten injector lines
// expanded against the lane handoff, exactly as the host runs them at
// dispatch. Forked handoff skills complete blocked without all ten
// fingerprints, so the transcript supplies this skill's pages, never a
// generic fixture build.
function realLanePrompt(handoffAbsPath: string): string {
  const source = fs.readFileSync(path.join(sourceRoot, '.claude', 'skills', 'admin-add-business-records', 'SKILL.md'), 'utf8');
  return source.replace(/^!`(.+)`$/gm, (_line: string, command: string): string => {
    const result = spawnSync('sh', ['-c', command], {
      cwd: sourceRoot,
      env: { ...process.env, ARGUMENTS: handoffAbsPath },
      encoding: 'utf8',
      timeout: 10000
    });
    expect(result.status, 'inject-context page fails: ' + result.stderr).toBe(0);
    return result.stdout;
  });
}

function dispatchRecord(handoffRel: string): Record<string, any> | undefined {
  invalidateCache();
  return readHookState(true).skill_dispatches?.[normalizeRepoRelative(handoffRel)];
}

test('halted prep -> lane records -> unchanged state -> rerun admitted', () => {
  // Seed the preserved surfaces criterion 1 names: phase_entered_at on the
  // workspace state and an earlier checkpoint approval in hook state.
  const statePath = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');
  const seeded = fs.readFileSync(statePath, 'utf8');
  expect(seeded, 'fixture state frontmatter found').toContain('current_phase_index:');
  fs.writeFileSync(statePath, seeded.replace('current_phase_index:', 'phase_entered_at: 1700000000000\ncurrent_phase_index:'), 'utf8');
  mutateHookStateStrict((state) => {
    state.checkpoint_outcomes = {
      ...(state.checkpoint_outcomes ?? {}),
      'ecommerce-website::info-gathering': {
        blueprint: 'ecommerce-website', phase: 'info-gathering', phaseIndex: 0,
        outcome: 'approved', origin: 'user-command', resolvedAt: 1700000000000
      }
    };
  });

  // Seed the halted prep dispatch.
  writeTemp(PREP_HANDOFF.slice(1), prepHandoffJson(PREP_LOG));
  expect(runSkillPretool('write-content', PREP_HANDOFF, 'tu-prep').exitCode, 'prep dispatch admitted').toBe(0);
  writeTemp(PREP_LOG.slice(1), '---\nskill: write-content\nresult: DONE\ncoverage: complete\n---\n# Prep\n');
  expect(runSkillPosttool('write-content', PREP_HANDOFF, 'tu-prep', {
    tool_output: 'HALT: MISSING_BUSINESS_DATA: team — no team records under /.spec/shared/business/'
  }).exitCode, 'halted completion exits clean').toBe(0);
  const prepRecord = dispatchRecord(PREP_HANDOFF.slice(1));
  expect(prepRecord, 'prep dispatch record exists').toBeTruthy();
  expect(prepRecord!.completed_at, 'halted prep completed').toBeTruthy();
  expect(prepRecord!.completion_outcome, 'halted prep is blocked').toBe('blocked');

  const before = stateSnapshot();
  expect(before.checkpointOutcomes, 'seeded approval present before the lane runs').toContain('approved');

  // Lane dispatch: admitted, writes land through the real Write gate.
  writeTemp(LANE_HANDOFF.slice(1), laneHandoffJson());
  expect(runSkillPretool('admin-add-business-records', LANE_HANDOFF, 'tu-lane').exitCode, 'lane dispatch admitted').toBe(0);
  for (const recordPath of RECORDS) {
    const content = '# Record\n\n## Facts\n- Supplied by the operator during halt recovery (source: operator)\n';
    expect(runWrite(recordPath.slice(1), content, 'lane-worker').exitCode,
      'lane Write creates ' + recordPath).toBe(0);
    // The hook only gates; the real Write tool materializes the file, which
    // the log-facts inventory obligation then verifies on disk.
    writeTemp(recordPath.slice(1), content);
  }
  writeTemp(LANE_LOG.slice(1), '---\nskill: admin-add-business-records\nresult: DONE\ncoverage: complete\ninventory:\n'
    + RECORDS.map((r) => '  - ' + r).join('\n') + '\n---\n# Records created\n');
  // Forked receipt binds the worker; the terminal stop completes the dispatch.
  expect(runSkillPosttool('admin-add-business-records', LANE_HANDOFF, 'tu-lane', {
    tool_response: { status: 'forked', agentId: 'lane-worker', taskId: 'lane-task' }
  }).exitCode, 'forked receipt binds cleanly').toBe(0);
  const agentTranscript = path.join(tempRoot, '.temp', 'lane-transcript.jsonl');
  fs.mkdirSync(path.dirname(agentTranscript), { recursive: true });
  // Synthetic, labelled: the first prompt is this skill's own injector
  // pages expanded against its real handoff, matching the host's delivery.
  fs.writeFileSync(agentTranscript, [
    JSON.stringify({ type: 'user', isSidechain: true, agentId: 'lane-worker', sessionId: SESSION, message: { role: 'user', content: realLanePrompt(path.join(tempRoot, LANE_HANDOFF.slice(1))) } }),
    JSON.stringify({ type: 'assistant', agentId: 'lane-worker', sessionId: SESSION, version: '2.1.302', effort: 'medium', message: { role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'text', text: 'done' }] } })
  ].join('\n') + '\n', 'utf8');
  const stop = runCliHook('posttool/subagentstop-skill.ts',
    { session_id: SESSION, agent_id: 'lane-worker', last_assistant_message: 'done', agent_transcript_path: agentTranscript, permission_mode: 'default', background_tasks: [] },
    { cwd: tempRoot, env: hookEnv() });
  expect(stop.exitCode, 'terminal stop exits clean: ' + stop.stderr.slice(0, 300)).toBe(0);
  const laneRecord = dispatchRecord(LANE_HANDOFF.slice(1));
  expect(laneRecord?.completion_outcome, 'lane completion is passed: ' + JSON.stringify(laneRecord)).toBe('passed');

  // State beyond the lane's own additions is unchanged.
  const after = stateSnapshot();
  expect(after.root, 'progression tuple untouched').toBe(before.root);
  expect(after.workspace, 'phase_entered_at / workspace state untouched').toBe(before.workspace);
  const afterDispatches = JSON.parse(after.dispatches) as Record<string, Record<string, unknown>>;
  expect(Object.keys(afterDispatches).sort()).toEqual(
    [PREP_HANDOFF.slice(1), LANE_HANDOFF.slice(1)].map((p) => normalizeRepoRelative(p)).sort());
  expect(after.checkpointOutcomes, 'earlier checkpoint approvals unchanged').toBe(before.checkpointOutcomes);
  expect(JSON.stringify(afterDispatches[normalizeRepoRelative(PREP_HANDOFF.slice(1))], null, 2),
    'earlier dispatch record unchanged').toBe(
      JSON.stringify((JSON.parse(before.dispatches) as Record<string, Record<string, unknown>>)[normalizeRepoRelative(PREP_HANDOFF.slice(1))], null, 2));
  invalidateCache();
  const windows = readHookState(true).active_declared_output_windows ?? {};
  expect(Object.keys(windows), 'no live declared-output windows').toEqual([]);

  // A fresh prep rerun handoff is admitted.
  writeTemp(PREP_RERUN_HANDOFF.slice(1), prepHandoffJson(PREP_RERUN_LOG));
  expect(runSkillPretool('write-content', PREP_RERUN_HANDOFF, 'tu-rerun').exitCode, 'prep rerun admitted').toBe(0);
});

afterAll(() => {
  project.cleanup();
});
