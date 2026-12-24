/**
 * walk-gates-carry-phase Criterion Tests (leaf: walk-gates-carry-phase, #816)
 *
 * A mini-blueprint walk phase whose (skill, route) matches the unique
 * repairs_with blueprint phase before the current slot runs as that phase:
 *
 * - criterion 1+4: `draft --mode direct` (no --phase) derives the earlier
 *   repairs phase identity (mode blueprint, blueprint, phase, scope) with no
 *   injected blueprint phase inputs, under a live slot and under the
 *   finished state; the derived handoff then flows run-dir, write-findings,
 *   emit, and batch-lane repair, whose emitted dev-assemble-batch handoffs
 *   pass validate-handoff-schema and the phase-sequence check.
 * - criterion 2: two distinct drafted handoffs of the same gate each run
 *   admission (pretool), bind (forked receipt), completion (subagent stop),
 *   then run-dir, write-findings and emit.
 * - criterion 3: a derived earlier-phase completion leaves workspace
 *   state.md byte-identical.
 * - criterion 5: a draft whose match is the current or a later slot stays
 *   direct with no blueprint or phase (drafts-not-refused 1a); a walk phase
 *   with no repairs match stays direct with no blueprint key.
 * - criterion 6: run-dir on a direct handoff exits 1 naming the earlier
 *   repairs phase, prints NOT_REPAIRS_GATE on a current-or-later match,
 *   and prints NOT_REPAIRS_GATE with no blueprint state.
 *
 * Fixture state: blueprint mode on website/local-business-website at
 * site-client-review (index 55) with blueprint_bindings {} — the Buffalo
 * shape. The finished state carries phase: completed with the index past
 * the last phase.
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, expect, test } from 'bun:test';
import { setTestSpecRoot, resetWorkspaceCache } from '../infrastructure/paths';
import { resetRepoRootCache, setRepoRootOverride } from '../../skills/_shared/libraries/repo-paths/index';
import { forkPromptEntry } from './harness/paged-prompt';
import { createScratchRepo } from './harness/scratch-repo';

const SOURCE_ROOT = process.cwd();
const scratch = createScratchRepo('walk-gates-');
const TEMP_ROOT = scratch.root;
setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));

const RESOLVER = path.join(SOURCE_ROOT, '.claude/hooks/infrastructure/handoff-resolver.ts');
const GATE_REPAIRS = path.join(SOURCE_ROOT, '.claude/skills/_shared/scripts/gate-repairs.ts');
const BATCH_LANE = path.join(SOURCE_ROOT, '.claude/skills/_shared/scripts/batch-lane.ts');
const FIXTURES = path.join(SOURCE_ROOT, '.claude/hooks/tests/fixtures/walk-gates');
const BLUEPRINT = 'website/local-business-website';
const GATE_PHASE = 'development-render-verify';
const CURRENT_PHASE = 'site-client-review';

const { blueprintPhaseIndex, blueprintPhaseCount } = require('./harness/state-fixtures') as typeof import('./harness/state-fixtures');
const { readHookState, invalidateCache } = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const { validateHandoffSchema } = require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
const { validatePhaseSequence } = require('../validation/validate-phase-sequence') as typeof import('../validation/validate-phase-sequence');

// In-process reads pin the scratch root through the declared override: the
// env/cwd checkout guard refuses CLAUDE_PROJECT_DIR != cwd, while spawned
// children carry it in their own env.
function inScratch<T>(fn: () => T): T {
  resetRepoRootCache();
  setRepoRootOverride(TEMP_ROOT);
  resetWorkspaceCache();
  try {
    return fn();
  } finally {
    resetRepoRootCache();
    resetWorkspaceCache();
  }
}

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function writeState(phase: string | null, index: number | null, opts: { enteredAt?: number } = {}): void {
  writeFile(path.join(TEMP_ROOT, '.spec', 'config.md'), '---\nmode: blueprint\n---\n\n# Config\n');
  writeFile(path.join(TEMP_ROOT, '.spec', 'orchestrator', 'state.md'), '---\nworkspace: website\n---\n');
  const lines = [
    'mode: blueprint',
    'blueprint: ' + BLUEPRINT,
    'blueprint_bindings: {}',
    'selected_extension_ids: []',
  ];
  if (phase !== null) lines.push('phase: ' + phase);
  if (index !== null) lines.push('current_phase_index: ' + String(index));
  if (opts.enteredAt !== undefined) lines.push('phase_entered_at: ' + String(opts.enteredAt));
  writeFile(path.join(TEMP_ROOT, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'),
    '---\n' + lines.join('\n') + '\n---\n\n# Workspace State\n');
  resetWorkspaceCache();
}

function removeState(): void {
  fs.rmSync(path.join(TEMP_ROOT, '.spec'), { recursive: true, force: true });
  invalidateCache();
}

function stateBytes(): string {
  return fs.readFileSync(path.join(TEMP_ROOT, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'), 'utf8');
}

function env(): Record<string, string | undefined> {
  return {
    ...process.env,
    CLAUDE_PROJECT_DIR: TEMP_ROOT,
    TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec'),
    TAMDOMA_TEST_MODE: 'true'
  };
}

function run(cmd: string[], opts: { input?: string } = {}): { code: number; stdout: string; stderr: string } {
  const proc = spawnSync(cmd[0], cmd.slice(1), { cwd: TEMP_ROOT, input: opts.input, encoding: 'utf8', env: env() });
  return { code: proc.status ?? 1, stdout: proc.stdout ?? '', stderr: proc.stderr ?? '' };
}

function spawnHook(relScript: string, payload: Record<string, unknown>): SpawnSyncReturns<string> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude/hooks', relScript)], {
    cwd: TEMP_ROOT, input: JSON.stringify(payload), encoding: 'utf8', timeout: 60000, env: env()
  });
}

// Draft the test-verify walk handoff through the real resolver CLI under the
// seeded state, then write its draft_handoff to a file the rest of the lane
// consumes. The overlay carries the plan-phase keys a walk planner emits.
function draftWalkHandoff(label: string, overlayInputs: Record<string, unknown>): { report: Record<string, any>; handoff: Record<string, any>; handoffPath: string } {
  const overlayPath = path.join(TEMP_ROOT, '.temp', 'walk-gates', label + '-overlay.json');
  writeFile(overlayPath, JSON.stringify({
    objective: 'Walk render review ' + label,
    route: 'render',
    inputs: overlayInputs,
    outputs: {}
  }, null, 2) + '\n');
  const r = run(['bun', RESOLVER, 'draft', 'test-verify', '--mode', 'direct', '--overlay', overlayPath]);
  expect(r.code, 'draft exits 0: ' + r.stderr).toBe(0);
  const report = JSON.parse(r.stdout) as Record<string, any>;
  const handoff = report.draft_handoff as Record<string, any>;
  const handoffPath = path.join(TEMP_ROOT, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'walk-' + label + '.json');
  writeFile(handoffPath, JSON.stringify(handoff, null, 2) + '\n');
  return { report, handoff, handoffPath };
}

function specRef(p: string): string {
  return '/' + path.relative(TEMP_ROOT, p);
}

function findingsDoc(gateId: string): Record<string, unknown> {
  const doc = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'findings-render-fail.json'), 'utf8')) as Record<string, unknown>;
  doc.gate_handoff_id = gateId;
  return doc;
}

function writeDoneLog(logRef: string, skill: string): void {
  writeFile(path.join(TEMP_ROOT, logRef.replace(/^\/+/, '')),
    '---\nskill: ' + skill + '\nresult: DONE\nstatus: success\ncoverage: complete\n---\n\n# walk gate run\n\nVerdict recorded.\n');
}

function writePhaseHandoffs(): { phaseHandoff: string; previousPhaseHandoff: string } {
  // `/website/dist` resolves repo-rooted when <root>/website exists; missing it
  // makes the input AMBIGUOUS before derivation runs.
  fs.mkdirSync(path.join(TEMP_ROOT, 'website', 'dist'), { recursive: true });
  fs.mkdirSync(path.join(TEMP_ROOT, '.temp', 'walk-gates', 'writer'), { recursive: true });
  const dir = path.join(TEMP_ROOT, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs');
  const a = path.join(dir, 'walk-src-phase.json');
  const b = path.join(dir, 'walk-prev-phase.json');
  for (const [file, id] of [[a, 'walk-src'], [b, 'walk-prev']] as const) {
    writeFile(file, JSON.stringify({
      $schema: 'handoff-v1', id, mode: 'blueprint', skill: 'dev-assemble-batch',
      blueprint: BLUEPRINT, phase: 'development-page-assembly', inputs: {},
      outputs: { deliverable_dir: '/.temp/walk-gates/pages/', log_path: '/.temp/walk-gates/logs/' + id + '.md' }
    }, null, 2) + '\n');
  }
  return { phaseHandoff: specRef(a), previousPhaseHandoff: specRef(b) };
}

interface HookRun { handoff: Record<string, any>; handoffPath: string; handoffRef: string; sessionId: string; toolUseId: string; agentId: string }

// One full admission->bind->completion pass for a derived walk gate handoff,
// mirroring gate-runs-outside-hooks' forkDispatch: pretool claims the slot and
// records admission, the forked receipt binds agent identity, the stop runs
// the claimed completion whose progression is refused out of slot.
function runGateHandoffCycle(runNo: number, handoff: Record<string, any>, handoffPath: string): void {
  const handoffRef = specRef(handoffPath);
  // One orchestrator session across sequential handoffs, as a walk runs it;
  // test-verify is lease-scoped so a second session would refuse.
  const sessionId = 'sess-walk';
  const toolUseId = 'tu-walk-' + runNo;
  const agentId = 'a9walk' + runNo + 'x1';
  const transcriptRel = '.temp/transcripts/' + sessionId + '.jsonl';
  writeFile(path.join(TEMP_ROOT, transcriptRel), JSON.stringify({
    type: 'assistant', sessionId, version: '2.1.295',
    message: { role: 'assistant', content: [{ type: 'tool_use', id: toolUseId, name: 'Skill', input: { skill: 'test-verify', args: handoffRef } }] }
  }) + '\n');

  const pre = spawnHook('pretool/pretool-skill.ts', {
    tool_name: 'Skill', tool_input: { skill: 'test-verify', args: handoffRef },
    session_id: sessionId, tool_use_id: toolUseId, transcript_path: path.join(TEMP_ROOT, transcriptRel)
  });
  expect(pre.status, 'admission exit: ' + String(pre.stderr)).toBe(0);

  const post = spawnHook('posttool/posttool-skill.ts', {
    tool_name: 'Skill', tool_input: { skill: 'test-verify', args: handoffRef },
    tool_response: { status: 'forked', agentId, background: true },
    session_id: sessionId, tool_use_id: toolUseId
  });
  expect(post.status, 'receipt exit: ' + String(post.stderr)).toBe(0);
  invalidateCache();
  const bound = inScratch(() => (readHookState(true).skill_dispatches ?? {})[handoffRef.replace(/^\/+/, '')]);
  expect(bound?.agent_id, 'forked receipt binds the agent id').toBe(agentId);

  const logRef = (handoff.outputs as Record<string, unknown>).log_path as string;
  writeDoneLog(logRef, 'test-verify');
  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
  const lines = [
    JSON.stringify(forkPromptEntry(agentId, sessionId)),
    JSON.stringify({ type: 'assistant', agentId, sessionId, version: '2.1.295', effort: 'medium', message: { role: 'assistant', model: 'claude-opus-5-6', stop_reason: 'end_turn', content: [{ type: 'text', text: 'DONE' }] } }),
    JSON.stringify({ type: 'assistant', agentId, sessionId, version: '2.1.295', effort: 'medium', message: { role: 'assistant', model: 'claude-opus-5-6', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_handback', name: 'SubagentHandback', input: { message: 'DONE\nLog: ' + logRef } }] } }),
    JSON.stringify({ type: 'user', agentId, sessionId, toolUseResult: { success: true, message: 'Handback delivered to parent' }, toolEndsTurn: true, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_handback', content: 'Handback delivered to parent' }] } })
  ];
  writeFile(forkTranscript, lines.join('\n') + '\n');
  const handback = spawnHook('posttool/lifecycle-posttool.ts', {
    tool_name: 'SubagentHandback', tool_use_id: 'toolu_handback',
    tool_input: { message: 'DONE' }, tool_response: { success: true },
    session_id: sessionId, agent_id: agentId
  });
  expect(handback.status, 'handback receipt exit: ' + String(handback.stderr)).toBe(0);
  const stop = spawnHook('posttool/subagentstop-skill.ts', {
    session_id: sessionId, agent_id: agentId,
    last_assistant_message: 'DONE\nLog: ' + logRef + '\nCoverage: complete',
    agent_transcript_path: forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + String(stop.stderr)).toBe(0);
  invalidateCache();
  const dispatches = inScratch(() => readHookState(true).skill_dispatches ?? {});
  const completed = dispatches[handoffRef.replace(/^\/+/, '')];
  expect(completed?.claimed_at, 'completion claims the dispatch record; stop stdout: ' + String(stop.stdout) + ' keys: ' + Object.keys(dispatches).join(',')).not.toBeUndefined();
  expect(completed?.completed_at, 'completion finalizes the dispatch record').not.toBeUndefined();
  expect(completed?.completion_outcome, 'terminal completion outcome is passed').toBe('passed');

  const runDir = run(['bun', GATE_REPAIRS, 'run-dir', specRef(handoffPath)]);
  expect(runDir.code === 0, 'run-dir exit: ' + runDir.stderr).toBe(true);
  const dir = runDir.stdout.trim();
  const findings = run(['bun', GATE_REPAIRS, 'write-findings', specRef(handoffPath)], { input: JSON.stringify(findingsDoc(String(handoff.id))) });
  expect(findings.code === 0, 'write-findings exit: ' + findings.stderr).toBe(true);
  expect(findings.stdout.startsWith('WRITTEN '), 'write-findings prints WRITTEN: ' + findings.stdout).toBe(true);
  const emit = run(['bun', GATE_REPAIRS, 'emit', path.join(dir, 'findings.json'), path.join(dir, 'repairs.json')]);
  expect(emit.code === 0, 'emit exit: ' + emit.stderr).toBe(true);
  expect(emit.stdout.startsWith('WRITTEN '), 'emit prints WRITTEN: ' + emit.stdout).toBe(true);
}

function gateRepairHandoffs(repairsPath: string, gateHandoffPath: string, label: string): string[] {
  const outDir = path.join(TEMP_ROOT, '.temp', 'walk-gates', 'repair-handoffs-' + label);
  const objectivePath = path.join(TEMP_ROOT, '.temp', 'walk-gates', 'objective.txt');
  writeFile(objectivePath, 'Repair the flagged render findings.\n');
  const parentPath = path.join(TEMP_ROOT, '.temp', 'walk-gates', 'parent.json');
  writeFile(parentPath, JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'test-verify',
    blueprint: BLUEPRINT, phase: GATE_PHASE,
    inputs: {}, outputs: { log_path: '/.temp/walk-gates/parent.md' },
  }, null, 2) + '\n');
  const r = run(['bun', BATCH_LANE, 'repair', repairsPath, outDir, 'walk' + label, '2',
    objectivePath, path.join(TEMP_ROOT, '.spec', 'workspaces', 'website', 'logs', 'development', 'dev-assemble-batch'),
    parentPath, 'dev-assemble-batch', gateHandoffPath]);
  expect(r.code === 0, 'repair exit: ' + r.stderr).toBe(true);
  return fs.existsSync(outDir) ? fs.readdirSync(outDir).filter((f) => f.endsWith('.json')).sort().map((f) => path.join(outDir, f)) : [];
}

function expectRepairHandoffsValid(files: string[]): void {
  expect(files.length, 'repair emits at least one handoff').toBeGreaterThan(0);
  invalidateCache();
  for (const file of files) {
    const handoff = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, any>;
    expect(handoff.mode, 'repair handoff is blueprint mode').toBe('blueprint');
    expect(handoff.phase, 'repair handoff carries the gate phase').toBe(GATE_PHASE);
    const schema = inScratch(() => validateHandoffSchema(handoff));
    expect(schema.valid, 'validate-handoff-schema accepts ' + file + ': ' + schema.errors.join('; ')).toBe(true);
    const seq = inScratch(() => validatePhaseSequence({
      skillName: handoff.skill,
      blueprintName: handoff.blueprint,
      phaseName: handoff.phase,
      scope: null,
      workItems: null,
      deltaItemsInScope: null,
      pageToWrite: null,
      skippedPhases: null
    }));
    expect(seq.allowed, 'phase-sequence admits ' + file + ': ' + seq.message).toBe(true);
  }
}

test('criterion 1: draft --mode direct derives the earlier repairs phase and the whole lane runs', () => {
  removeState();
  writeState(CURRENT_PHASE, blueprintPhaseIndex(BLUEPRINT, CURRENT_PHASE), { enteredAt: Date.now() - 60000 });
  const refs = writePhaseHandoffs();
  const inputs = {
    workspace: 'website',
    project_name: 'walk-fixture-site',
    dist_root: '/website/dist',
    phase_handoff_path: refs.phaseHandoff,
    previous_phase_handoff_path: refs.previousPhaseHandoff,
    writer_content_path: '/.temp/walk-gates/writer/'
  };

  const { report, handoff, handoffPath } = draftWalkHandoff('c1', inputs);
  expect(report.status, 'draft resolves: ' + JSON.stringify(report.ambiguous_fields)).toBe('RESOLVED');
  expect(handoff.mode, 'derived mode').toBe('blueprint');
  expect(handoff.blueprint, 'derived blueprint').toBe(BLUEPRINT);
  expect(handoff.phase, 'derived phase').toBe(GATE_PHASE);
  expect(handoff.scope, 'derived scope').toBe('render');
  expect(handoff.route, 'walk route kept').toBe('render');
  expect(handoff.inputs, 'inputs exactly as drafted — no injected blueprint phase inputs').toEqual({ ...inputs });
  expect(Object.keys(handoff.inputs as Record<string, unknown>)).not.toContain('page_mockups_path');

  const runDir = run(['bun', GATE_REPAIRS, 'run-dir', specRef(handoffPath)]);
  expect(runDir.code === 0, 'run-dir accepts the derived handoff: ' + runDir.stderr).toBe(true);
  const dir = runDir.stdout.trim();

  writeDoneLog(String((handoff.outputs as Record<string, unknown>).log_path), 'test-verify');
  const wf = run(['bun', GATE_REPAIRS, 'write-findings', specRef(handoffPath)], { input: JSON.stringify(findingsDoc(String(handoff.id))) });
  expect(wf.code === 0, 'write-findings exit: ' + wf.stderr).toBe(true);
  const emit = run(['bun', GATE_REPAIRS, 'emit', path.join(dir, 'findings.json'), path.join(dir, 'repairs.json')]);
  expect(emit.code === 0, 'emit exit: ' + emit.stderr).toBe(true);
  expect(emit.stdout.startsWith('WRITTEN '), 'emit prints WRITTEN: ' + emit.stdout).toBe(true);
  expect(emit.stdout.trim().endsWith(' 2'), 'two repair units emitted: ' + emit.stdout).toBe(true);

  const handoffs = gateRepairHandoffs(path.join(dir, 'repairs.json'), specRef(handoffPath), 'c1');
  expectRepairHandoffsValid(handoffs);
});

test('criteria 2+3: two distinct drafted handoffs of the same gate complete; state.md is unchanged', () => {
  removeState();
  writeState(CURRENT_PHASE, blueprintPhaseIndex(BLUEPRINT, CURRENT_PHASE), { enteredAt: Date.now() - 60000 });
  const refs = writePhaseHandoffs();
  const before = stateBytes();
  for (const runNo of [1, 2]) {
    const { report, handoff, handoffPath } = draftWalkHandoff('c2-' + runNo, {
      workspace: 'website',
      project_name: 'walk-fixture-site',
      dist_root: '/website/dist',
      phase_handoff_path: refs.phaseHandoff,
      previous_phase_handoff_path: refs.previousPhaseHandoff
    });
    expect(report.status, 'handoff ' + runNo + ' resolves: ' + JSON.stringify(report.ambiguous_fields)).toBe('RESOLVED');
    expect(handoff.mode, 'handoff ' + runNo + ' derives blueprint mode').toBe('blueprint');
    expect(handoff.phase, 'handoff ' + runNo + ' derives the gate phase').toBe(GATE_PHASE);
    runGateHandoffCycle(runNo, handoff, handoffPath);
    expect(stateBytes(), 'workspace state.md byte-identical after completion ' + runNo).toBe(before);
  }
});

test('criterion 4: the finished state derives the same identity and admits the handoff and repair handoffs', () => {
  removeState();
  writeState('completed', blueprintPhaseCount(BLUEPRINT), { enteredAt: Date.now() - 60000 });
  const refs = writePhaseHandoffs();
  const inputs = {
    workspace: 'website',
    project_name: 'walk-fixture-site',
    dist_root: '/website/dist',
    phase_handoff_path: refs.phaseHandoff,
    previous_phase_handoff_path: refs.previousPhaseHandoff
  };
  const { report, handoff, handoffPath } = draftWalkHandoff('c4', inputs);
  expect(report.status, 'draft resolves under the finished state: ' + JSON.stringify(report.ambiguous_fields)).toBe('RESOLVED');
  expect(handoff.mode, 'finished-state mode').toBe('blueprint');
  expect(handoff.blueprint, 'finished-state blueprint').toBe(BLUEPRINT);
  expect(handoff.phase, 'finished-state phase').toBe(GATE_PHASE);
  expect(handoff.scope, 'finished-state scope').toBe('render');

  invalidateCache();
  const seq = inScratch(() => validatePhaseSequence({
    skillName: 'test-verify', blueprintName: handoff.blueprint as string,
    phaseName: handoff.phase as string, scope: null,
    workItems: null, deltaItemsInScope: null, pageToWrite: null, skippedPhases: null
  }));
  expect(seq.allowed, 'phase-sequence admits the derived handoff under the finished state: ' + seq.message).toBe(true);
  const schema = inScratch(() => validateHandoffSchema(handoff));
  expect(schema.valid, 'schema accepts the derived handoff: ' + schema.errors.join('; ')).toBe(true);

  writeDoneLog(String((handoff.outputs as Record<string, unknown>).log_path), 'test-verify');
  const dir = run(['bun', GATE_REPAIRS, 'run-dir', specRef(handoffPath)]);
  expect(dir.code === 0, 'run-dir on the finished state: ' + dir.stderr).toBe(true);
  const wf = run(['bun', GATE_REPAIRS, 'write-findings', specRef(handoffPath)], { input: JSON.stringify(findingsDoc(String(handoff.id))) });
  expect(wf.code === 0, 'write-findings: ' + wf.stderr).toBe(true);
  const emit = run(['bun', GATE_REPAIRS, 'emit', dir.stdout.trim() + '/findings.json', dir.stdout.trim() + '/repairs.json']);
  expect(emit.code === 0, 'emit: ' + emit.stderr).toBe(true);
  const handoffs = gateRepairHandoffs(dir.stdout.trim() + '/repairs.json', specRef(handoffPath), 'c4');
  expectRepairHandoffsValid(handoffs);
});

test('a completed marker with an in-range saved index still uses the slot and requires reconciliation', () => {
  removeState();
  writeState('completed', blueprintPhaseIndex(BLUEPRINT, GATE_PHASE));
  const overlayPath: string = path.join(TEMP_ROOT, '.temp', 'walk-gates', 'stale-completion-overlay.json');
  writeFile(overlayPath, JSON.stringify({ route: 'render' }));

  const draft: ReturnType<typeof run> = run(['bun', RESOLVER, 'draft', 'test-verify', '--mode', 'direct', '--overlay', overlayPath]);
  const sequence: ReturnType<typeof validatePhaseSequence> = inScratch(() => validatePhaseSequence({
    skillName: 'test-verify', blueprintName: BLUEPRINT, phaseName: GATE_PHASE, scope: null,
    workItems: null, deltaItemsInScope: null, pageToWrite: null, skippedPhases: null
  }));

  expect({ draftExit: draft.code, admitted: sequence.allowed }).toEqual({ draftExit: 0, admitted: false });
  const report = JSON.parse(draft.stdout) as Record<string, any>;
  expect(report.draft_handoff.mode, 'a current-slot match drafts direct under drafts-not-refused 1a').toBe('direct');
  expect(report.draft_handoff.phase, 'no phase lands on a current-slot match').toBeUndefined();
  expect(sequence.message).toContain('.claude/workflow/scripts/reconcile-phase.ts');
});

test('criterion 5: draft stays direct on a current-or-later slot match; no-match walks stay direct', () => {
  removeState();
  const refs = writePhaseHandoffs();
  const overlayPath = path.join(TEMP_ROOT, '.temp', 'walk-gates', 'c5-overlay.json');
  writeFile(overlayPath, JSON.stringify({
    objective: 'walk', route: 'render',
    inputs: { workspace: 'website', phase_handoff_path: refs.phaseHandoff, previous_phase_handoff_path: refs.previousPhaseHandoff },
    outputs: {}
  }));

  for (const [label, phase] of [
    ['current', GATE_PHASE],
    ['earlier-than-gate', 'development-build-verify'],
  ] as const) {
    writeState(phase, blueprintPhaseIndex(BLUEPRINT, phase), { enteredAt: Date.now() - 60000 });
    const r = run(['bun', RESOLVER, 'draft', 'test-verify', '--mode', 'direct', '--overlay', overlayPath]);
    expect(r.code, label + ': current-or-later match drafts without refusal, exit ' + r.code + ': ' + r.stderr).toBe(0);
    const report = JSON.parse(r.stdout) as Record<string, any>;
    expect(report.draft_handoff.mode, label + ': match at or later than the slot stays direct').toBe('direct');
    expect(report.draft_handoff.blueprint, label + ': no blueprint key lands on a current-or-later match').toBeUndefined();
    expect(report.draft_handoff.phase, label + ': no phase lands on a current-or-later match').toBeUndefined();
  }

  // drafts-not-refused criterion 1 surface: the built-site client review
  // (dev-lens-connector site-review, repairs_with at site-client-review)
  // drafted direct while the walk waits at analytics-apply-preflight.
  writeState('analytics-apply-preflight', blueprintPhaseIndex(BLUEPRINT, 'analytics-apply-preflight'), { enteredAt: Date.now() - 60000 });
  writeFile(path.join(TEMP_ROOT, 'website', 'dist', 'index.html'), '<h1>Fixture</h1>\n');
  writeFile(path.join(TEMP_ROOT, '.temp', 'walk-gates', 'lens-evidence.md'), 'review_deploy evidence\n');
  fs.mkdirSync(path.join(TEMP_ROOT, '.temp', 'walk-gates', 'lens-site'), { recursive: true });
  const lensOverlay = path.join(TEMP_ROOT, '.temp', 'walk-gates', 'c5-lens-overlay.json');
  writeFile(lensOverlay, JSON.stringify({
    objective: 'Open the built-site client review', route: 'site-review',
    inputs: {
      site_host: 'fixture-site.workers.dev',
      deliverable_dir: '/.temp/walk-gates/lens-site/',
      built_dist_path: '/website/dist/index.html',
      deployment_evidence_path: '/.temp/walk-gates/lens-evidence.md'
    },
    outputs: { deliverable_dir: '/.temp/walk-gates/lens-site/' }
  }));
  const lens = run(['bun', RESOLVER, 'draft', 'dev-lens-connector', '--mode', 'direct', '--overlay', lensOverlay]);
  expect(lens.code, 'site-review draft at analytics-apply-preflight exits 0: ' + lens.stderr).toBe(0);
  const lensReport = JSON.parse(lens.stdout) as Record<string, any>;
  expect(lensReport.status, 'site-review draft resolves: ' + JSON.stringify(lensReport.missing_fields)).toBe('RESOLVED');
  expect(lensReport.draft_handoff.mode, 'site-review draft stays direct while an earlier phase waits').toBe('direct');
  expect(lensReport.draft_handoff.blueprint, 'site-review draft names no blueprint').toBeUndefined();
  expect(lensReport.draft_handoff.phase, 'site-review draft names no phase').toBeUndefined();

  writeState(CURRENT_PHASE, blueprintPhaseIndex(BLUEPRINT, CURRENT_PHASE), { enteredAt: Date.now() - 60000 });
  const applyOverlay = path.join(TEMP_ROOT, '.temp', 'walk-gates', 'c5-apply.json');
  writeFile(applyOverlay, JSON.stringify({ objective: 'walk apply change', route: 'apply-change', inputs: {}, outputs: {} }));
  const direct = run(['bun', RESOLVER, 'draft', 'dev-build-astro', '--mode', 'direct', '--overlay', applyOverlay]);
  expect(direct.code === 0, 'no-match draft still resolves: ' + direct.stderr).toBe(true);
  const report = JSON.parse(direct.stdout) as Record<string, any>;
  expect(report.draft_handoff.mode, 'no repairs match keeps the walk direct').toBe('direct');
  expect(report.draft_handoff.blueprint, 'no blueprint key lands on a no-match walk').toBeUndefined();
  expect(report.draft_handoff.phase, 'no phase lands on a no-match walk').toBeUndefined();
});

test('criterion 6: run-dir on the committed Buffalo handoff names the earlier phase; current-or-later prints the sentinel and no-state sentinel hold', () => {
  removeState();
  writeState(CURRENT_PHASE, blueprintPhaseIndex(BLUEPRINT, CURRENT_PHASE), { enteredAt: Date.now() - 60000 });
  const buffalo = path.join(FIXTURES, 'handoff-83a62e88.json');
  const earlier = run(['bun', GATE_REPAIRS, 'run-dir', buffalo]);
  expect(earlier.code === 1, 'direct walk handoff exits 1: ' + earlier.stdout).toBe(true);
  expect(earlier.stderr.includes(GATE_PHASE), 'refusal names development-render-verify: ' + earlier.stderr).toBe(true);
  expect(earlier.stderr.includes('carry mode "blueprint"'), 'earlier match prints the carry instruction: ' + earlier.stderr).toBe(true);

  const overlayPath = path.join(TEMP_ROOT, '.temp', 'walk-gates', 'c6-overlay.json');
  writeFile(overlayPath, JSON.stringify({ objective: 'walk', route: 'render', inputs: {}, outputs: {} }));
  for (const phase of [GATE_PHASE, 'development-build-verify']) {
    writeState(phase, blueprintPhaseIndex(BLUEPRINT, phase), { enteredAt: Date.now() - 60000 });
    const r = run(['bun', GATE_REPAIRS, 'run-dir', buffalo]);
    expect(r.code, phase + ': current-or-later match prints the sentinel, exit ' + r.code + ': ' + r.stdout + r.stderr).toBe(0);
    expect(r.stdout, phase + ': run-dir prints NOT_REPAIRS_GATE on a current-or-later match').toBe('NOT_REPAIRS_GATE\n');
    const d = run(['bun', RESOLVER, 'draft', 'test-verify', '--mode', 'direct', '--overlay', overlayPath]);
    expect(d.code, phase + ': draft stays direct on the same slot match: ' + d.stdout).toBe(0);
  }

  removeState();
  const noState = run(['bun', GATE_REPAIRS, 'run-dir', buffalo]);
  expect(noState.code === 0, 'no blueprint state exits 0: ' + noState.stderr).toBe(true);
  expect(noState.stdout === 'NOT_REPAIRS_GATE\n', 'no state prints the sentinel: ' + noState.stdout).toBe(true);
});

afterAll(() => {
  scratch.cleanup();
});
