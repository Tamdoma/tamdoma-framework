import { test, expect, beforeAll, afterAll, spyOn } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import { copySkillDefinitions } from './harness/skill-definitions';

/**
 * failure-path-close Test (new-rules-pilot criteria 5 and 8)
 *
 * One failure path: a failed dispatch record blocks phase close on the
 * ordinary, gate and manifest branches of decide() until a later dispatch of
 * the same skill supersedes it or the operator accepts it. A different
 * skill's success never supersedes it. A HALT completion leaves its failure
 * evidence and an acceptable triage problem, never a pending_halt gate, and
 * a loader stop completes as an ordinary failure, never a HALT.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'failure-path-close-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const { resetRepoRootCache, setRepoRootOverride } = require('../../skills/_shared/libraries/repo-paths');
const { withProgression, readHookState, resetState, mutateHookStateStrict, collectDeniedDispatches } = require('../infrastructure/hook-state');
const { withLeaseLock } = require('../infrastructure/session-lease');
const { parseWorkspaceStateSnapshot } = require('../infrastructure/phase-actor');
const { resetWorkspaceCache } = require('../infrastructure/paths');
const { applyAnswerToState } = require('../infrastructure/residue-triage');
const { evaluateAttempt } = require('../../skills/_shared/scripts/unit-outcomes');
const { loadRules } = require('../infrastructure/enforcement/engine');
const { completeDispatch } = require('../posttool/skill-completion');
const { finalizeDispatch } = require('../infrastructure/hook-state-tracking');
const { decide } = require('../../workflow/scripts/advance-phase');

const WORKER = 'test-fp-worker';
const OTHER = 'test-fp-other';
const THIRD = 'test-fp-third';
const BP_DIR = path.join(TEMP_ROOT, '.claude/workspaces/global/blueprints');
const TEMP_SCRIPTS = path.join(TEMP_ROOT, '.claude', 'skills', '_shared', 'scripts');

function skillMd(name: string): void {
  const dir = path.join(TEMP_ROOT, '.claude/skills', name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), [
    '---',
    'name: ' + name,
    'description: failure path fixture skill',
    'argument-kind: handoff',
    'output-type: log',
    '---',
    '# ' + name,
    ''
  ].join('\n'));
}

// The repair batch worker needs a batch frontmatter block so a spawned
// batch-lane.ts repair can render and fit its staged handoffs against the
// copied parent skill (write-content, targeted/violations for the fixtures).
function repairSkillMd(name: string): void {
  const dir = path.join(TEMP_ROOT, '.claude/skills', name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), [
    '---',
    'name: ' + name,
    'description: failure path fixture repair worker',
    'argument-kind: handoff',
    'output-type: log',
    'model: claude-opus-5-6',
    'effort: medium',
    'batch:',
    '  parent: write-content',
    '  repairs:',
    '    violations: targeted/violations',
    '---',
    '# ' + name,
    '',
    ...Array.from({ length: 10 }, (_, i) =>
      '!`bun .claude/skills/_shared/scripts/inject-context.ts ' + name + ' $ARGUMENTS --page ' + (i + 1) + '`'),
    ''
  ].join('\n'));
}

// batch-lane.ts repair and its context-build import anchor every .claude
// lookup at the script's own location plus the detected repo root, so the
// spawned call must run a copy of the skills it reads under TEMP_ROOT and
// reach the real hooks modules through a symlink. The copy holds every skill's
// definition plus the module closure batch-lane.ts loads, not the whole tree:
// the whole tree is 16,000 entries that afterAll then has to remove.
function installRepairSkillTrees(): void {
  const src = path.join(SOURCE_ROOT, '.claude');
  const dst = path.join(TEMP_ROOT, '.claude');
  fs.mkdirSync(dst, { recursive: true });
  copySkillDefinitions(SOURCE_ROOT, TEMP_ROOT);
  for (const rel of [
    'skills/_shared',
    'skills/write-content',
    'skills/dev-render-satellite/scripts',
    'skills/test-audit-satellite-network/scripts/contrast-core.ts',
    'workflow',
    'workspaces',
  ]) {
    fs.cpSync(path.join(src, rel), path.join(dst, rel), { recursive: true });
  }
  if (!fs.existsSync(path.join(dst, 'hooks'))) {
    fs.symlinkSync(path.join(src, 'hooks'), path.join(dst, 'hooks'), 'dir');
  }
  if (!fs.existsSync(path.join(dst, 'workflow', 'orchestrator.md'))) {
    fs.writeFileSync(path.join(dst, 'workflow', 'orchestrator.md'), '# orchestrator fixture\n');
  }
}

function writeBlueprint(file: string, lines: string[]): void {
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(path.join(BP_DIR, file), '---\n' + lines.join('\n') + '\n---\n# body\n');
}

let previousCwd = '';

beforeAll(() => {
  previousCwd = process.cwd();
  process.chdir(TEMP_ROOT);
  setRepoRootOverride(TEMP_ROOT);
  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(TEMP_ROOT, '.claude', 'workspaces', 'global', 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );
  skillMd(WORKER);
  skillMd(OTHER);
  skillMd(THIRD);
  installRepairSkillTrees();
  repairSkillMd(OTHER);
  const head = ['workspace_package: global', 'workspace_scope: global', 'artifact_root: testing/', 'planning_root: /testing/plans/', 'phases:'];
  writeBlueprint('test-fp-plain.md', ['blueprint: test-fp-plain', ...head,
    '  - name: p1', '    skill: ' + WORKER,
    '  - name: p2', '    skill: ' + WORKER]);
  writeBlueprint('test-fp-gate.md', ['blueprint: test-fp-gate', ...head,
    '  - name: units', '    skill: ' + WORKER, '    parallelizable: true',
    '  - name: review', '    skill: ' + WORKER, '    repairs_with: ' + OTHER,
    '  - name: done', '    skill: ' + WORKER]);
  writeBlueprint('test-fp-cohort.md', ['blueprint: test-fp-cohort', ...head,
    '  - name: review', '    skill: ' + WORKER, '    repairs_with: ' + OTHER, '    parallel-with: review-b',
    '  - name: review-b', '    skill: ' + WORKER, '    repairs_with: ' + OTHER, '    parallel-with: review',
    '  - name: done', '    skill: ' + WORKER]);
});

afterAll(() => {
  process.chdir(previousCwd);
  resetRepoRootCache();
  resetWorkspaceCache();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

function orchestratorDir(): string {
  return path.join(TEST_SPEC_ROOT, 'orchestrator');
}

function statePath(): string {
  return path.join(orchestratorDir(), 'state.md');
}

function resetAll(): void {
  setRepoRootOverride(TEMP_ROOT);
  fs.rmSync(TEST_SPEC_ROOT, { recursive: true, force: true });
  fs.rmSync(path.join(TEMP_ROOT, '.temp'), { recursive: true, force: true });
  resetWorkspaceCache();
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'config.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "tamdoma-framework/1.0.0"',
    'mode: direct',
    'started: null',
    '---',
    '# Project Configuration',
    ''
  ].join('\n'));
  resetState();
}

function blueprintState(blueprintName: string, phase: string, index: number): void {
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(statePath(), '---\nmode: blueprint\nblueprint: ' + blueprintName + '\nphase: ' + phase +
    '\ncurrent_phase_index: ' + index + '\nphase_entered_at: ' + (Date.now() - 100000) + '\n---\n# state\n');
}

function readState(): any {
  return parseWorkspaceStateSnapshot(fs.readFileSync(statePath(), 'utf8'), statePath());
}

function setHookField(mutate: (state: any) => void): void {
  const p = path.join(orchestratorDir(), '.hook-state.json');
  if (!fs.existsSync(p)) fs.writeFileSync(p, '{}');
  const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
  mutate(raw);
  fs.writeFileSync(p, JSON.stringify(raw));
}

let seq = 0;

interface Seeded { abs: string; handoff: Record<string, any>; key: string; arg: string }

function specRel(fieldPath: string): string {
  return fieldPath.startsWith('/.spec/')
    ? path.join(TEST_SPEC_ROOT, fieldPath.slice('/.spec/'.length))
    : path.join(TEMP_ROOT, fieldPath);
}

function specRef(absInSpec: string): string {
  return '/.spec/' + path.relative(TEST_SPEC_ROOT, absInSpec).split(path.sep).join('/');
}

function writeHandoff(skill: string, phase: string, blueprintName: string, opts: { units?: string[]; manifestPath?: string; reportDir?: string; id?: string; extra?: Record<string, any> } = {}): Seeded {
  const n = ++seq;
  const outputs: Record<string, string> = { log_path: '/.spec/testing/logs/' + phase + '-' + n + '.md' };
  if (opts.units || opts.manifestPath) outputs.deliverable_dir = '/.temp/outputs/' + phase + '-' + n;
  if (opts.reportDir) outputs.report_dir = opts.reportDir;
  const handoff: Record<string, any> = {
    $schema: 'handoff-v1',
    id: opts.id ?? 'h-' + n,
    mode: 'blueprint',
    skill,
    blueprint: blueprintName,
    phase,
    objective: 'phase ' + phase + ' work',
    inputs: opts.manifestPath ? { manifest_path: opts.manifestPath } : {},
    outputs
  };
  if (opts.extra) Object.assign(handoff, opts.extra);
  if (opts.units) handoff.work = { items: opts.units.map((unitId) => ({ unit_id: unitId })) };
  const abs = path.join(orchestratorDir(), 'handoffs', 'h-' + n + '-' + phase + '.json');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2));
  const rel = path.relative(TEST_SPEC_ROOT, abs).split(path.sep).join('/');
  return { abs, handoff, key: '.spec/' + rel, arg: '/.spec/' + rel };
}

function writeFactsLog(handoff: Record<string, any>, units: Array<{ unit_id: string; result: 'done' | 'failed' }>): void {
  const fm = [
    'skill: ' + handoff.skill,
    'result: DONE',
    'coverage: complete',
    'units:',
    ...units.flatMap((u) => ['  - unit_id: ' + u.unit_id, '    result: ' + u.result, '    outputs: []', '    findings: []'])
  ].join('\n');
  const abs = specRel(handoff.outputs.log_path);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, '---\n' + fm + '\n---\n\n# log\n');
}

// A completed dispatch record written straight into hook state. `at` orders
// records inside the phase window.
function seedRecord(skill: string, phase: string, blueprintName: string, at: number,
  opts: { units?: string[]; manifestPath?: string; reportDir?: string; failure?: string; id?: string;
    extra?: Record<string, any>; completionOutcome?: string; completedAt?: number;
    recordSkill?: string; workIdentity?: Record<string, any> } = {}): Seeded {
  const h = writeHandoff(skill, phase, blueprintName, opts);
  if (opts.manifestPath !== undefined && opts.units !== undefined) {
    writeFactsLog(h.handoff, opts.units.map((unit_id) => ({ unit_id, result: 'done' as const })));
    evaluateAttempt(h.arg, h.handoff.outputs.log_path);
  }
  const opened = readState().phaseEnteredAt + at;
  setHookField((s) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[h.key] = {
      session_id: 'session-fp',
      skill: opts.recordSkill ?? skill,
      handoff_path: h.arg,
      log_path: h.handoff.outputs.log_path,
      window_key: h.key,
      opened_at: opened,
      completed_at: opts.completedAt !== undefined ? readState().phaseEnteredAt + opts.completedAt : opened + 1,
      ...(opts.completionOutcome !== undefined ? { completion_outcome: opts.completionOutcome } : {}),
      ...(opts.workIdentity !== undefined ? { work_identity: opts.workIdentity } : {}),
      ...(opts.failure !== undefined ? { failure_evidence: opts.failure } : {})
    };
  });
  return h;
}

// A dispatch record bound to an already-written handoff file (e.g. one staged
// by a real batch-lane.ts repair run).
function seedRecordForHandoff(skill: string, handoffAbs: string, at: number,
  opts: { failure?: string; completionOutcome?: string } = {}): Seeded {
  const handoff = JSON.parse(fs.readFileSync(handoffAbs, 'utf8'));
  const rel = path.relative(TEST_SPEC_ROOT, handoffAbs).split(path.sep).join('/');
  const arg = '/.spec/' + rel;
  const opened = readState().phaseEnteredAt + at;
  setHookField((s) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches['.spec/' + rel] = {
      session_id: 'session-fp',
      skill,
      handoff_path: arg,
      log_path: handoff.outputs?.log_path ?? '',
      window_key: '.spec/' + rel,
      opened_at: opened,
      completed_at: opened + 1,
      ...(opts.completionOutcome !== undefined ? { completion_outcome: opts.completionOutcome } : {}),
      ...(opts.failure !== undefined ? { failure_evidence: opts.failure } : {})
    };
  });
  return { abs: handoffAbs, handoff, key: '.spec/' + rel, arg };
}

function writeManifest(name: string, units: string[]): string {
  const dir = path.join(TEST_SPEC_ROOT, 'testing', 'manifests');
  fs.mkdirSync(dir, { recursive: true });
  const abs = path.join(dir, name);
  fs.writeFileSync(abs, JSON.stringify({ units: units.map((unit_id) => ({ unit_id, path: unit_id + '.txt' })) }, null, 2));
  for (const unit of units) fs.writeFileSync(path.join(dir, unit + '.txt'), 'unit file\n');
  return abs;
}

function writeRepairs(dirRef: string, gateHandoffId: string, dispositions: Array<{ unit_id: string; judgment: string }> = [], blueprint = 'test-fp-gate'): void {
  writeEnvelope(path.join(specRel(dirRef), 'repairs.json'), gateHandoffId, [], {
    blueprint,
    ...(dispositions.length > 0 ? { operator_dispositions: dispositions } : {})
  });
}

// A repairs envelope file at an explicit path (frozen copies and split
// envelopes need names other than repairs.json).
function writeEnvelope(absPath: string, gateHandoffId: string, repairs: any[], extra: Record<string, any> = {}): string {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify({
    blueprint: 'test-fp-gate', output_dir: '', units_per_batch: 4, gate_handoff_id: gateHandoffId, repairs, ...extra
  }, null, 2));
  return absPath;
}

function specRefAbs(abs: string): string {
  if (abs.startsWith(TEST_SPEC_ROOT)) {
    return '/.spec/' + path.relative(TEST_SPEC_ROOT, abs).split(path.sep).join('/');
  }
  return '/' + path.relative(TEMP_ROOT, abs).split(path.sep).join('/');
}

// The gate run directory every record of one round shares (report_dir wins in
// gateReceiptDirs), plus the one spawn of the real batch-lane repair that
// stages handoffs from an envelope in it.
const RECEIPT_REF = '/.temp/grs-receipt';

function stageRepair(sourceName: string, gate: Seeded, entries: any[]): { emitted: string[] } {
  const receiptDir = specRel(RECEIPT_REF);
  const sourceAbs = writeEnvelope(path.join(receiptDir, sourceName), gate.handoff.id, entries);
  const gateAbs = path.join(TEMP_ROOT, '.temp', 'grs', 'gate-' + gate.handoff.id + '.json');
  fs.mkdirSync(path.dirname(gateAbs), { recursive: true });
  fs.writeFileSync(gateAbs, JSON.stringify(gate.handoff, null, 2));
  const gateLog = specRel(gate.handoff.outputs.log_path);
  fs.mkdirSync(path.dirname(gateLog), { recursive: true });
  fs.writeFileSync(gateLog, [
    '---', 'skill: ' + gate.handoff.skill, 'result: DONE', 'status: success', 'coverage: complete',
    '---', '', '# gate log', ''
  ].join('\n'));
  const objective = path.join(TEMP_ROOT, '.temp', 'grs', 'objective.txt');
  fs.writeFileSync(objective, 'Repair the flagged units.\n');
  const parentAbs = path.join(TEMP_ROOT, '.temp', 'grs', 'parent.json');
  fs.mkdirSync(path.dirname(parentAbs), { recursive: true });
  fs.writeFileSync(parentAbs, JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: OTHER,
    blueprint: 'test-fp-gate', phase: 'review',
    inputs: {}, outputs: { log_path: '/.temp/grs/parent.md' },
  }, null, 2) + '\n');
  const handoffDir = path.join(orchestratorDir(), 'handoffs');
  const before = new Set(fs.existsSync(handoffDir) ? fs.readdirSync(handoffDir) : []);
  const proc = Bun.spawnSync([
    'bun', path.join(TEMP_SCRIPTS, 'batch-lane.ts'), 'repair',
    sourceAbs, handoffDir, 'reppfx', '2', objective,
    path.join(TEST_SPEC_ROOT, 'testing', 'logs', 'test-fp-other'), parentAbs, OTHER, gateAbs
  ], { cwd: TEMP_ROOT, stdout: 'pipe', stderr: 'pipe',
       env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT } });
  if (proc.exitCode !== 0) {
    throw new Error('batch-lane repair exited ' + proc.exitCode + ': ' + proc.stderr.toString());
  }
  const emitted = fs.readdirSync(handoffDir).filter((f) => !before.has(f) && f.endsWith('.json'))
    .map((f) => path.join(handoffDir, f));
  return { emitted };
}

const GATE_SCOPE = { scope: 'prep', route: 'development-render-verify' };

// A failed repair-lane dispatch record pointing at a frozen envelope copy, an
// unresolved hard-break problem and/or a leftover problem attributed to its
// log, exactly the synthetic state the done-criteria name.
function seedFailedRepair(gate: Seeded, at: number, frozenAbs: string,
  opts: { leftover?: boolean; hardBreak?: boolean } = {}): Seeded {
  const rec = seedRecord(OTHER, 'review', 'test-fp-gate', at, {
    manifestPath: specRefAbs(frozenAbs), failure: 'repair batch reported failed',
    completionOutcome: 'blocked'
  });
  const problems: any = {};
  if (opts.leftover) {
    const loc = rec.handoff.outputs.log_path;
    problems['leftover-' + rec.handoff.id] = {
      problem_id: 'leftover-' + rec.handoff.id, kind: 'leftover', location: loc,
      obligation: 'repair batch ' + OTHER, phase: 'review', dispatch: rec.key,
      effect: 'leftover', recommendation: 'fix', evidence: 'failed batch output',
      uncertainty: 'none', evidence_revision: 'rev-' + rec.handoff.id,
      scope: { obligations: ['repair batch ' + OTHER], artifact_revision: 'rev' }, acceptable: true
    };
  }
  if (opts.hardBreak) {
    problems['hb-' + rec.handoff.id] = {
      problem_id: 'hb-' + rec.handoff.id, kind: 'hard-break',
      location: 'hard-break:execution:review', obligation: 'execution-failure',
      phase: 'review', dispatch: rec.key, effect: 'blocks', recommendation: 'fix',
      evidence: 'worker never delivered', uncertainty: 'none', evidence_revision: 'fact-' + rec.handoff.id,
      scope: { obligations: ['execution-failure'], artifact_revision: 'fact' }, acceptable: false
    };
  }
  const hb = opts.hardBreak === true;
  setHookField((s) => {
    s.triage_problems = { ...(s.triage_problems ?? {}), ...problems };
    if (hb) {
      s.hard_breaks = s.hard_breaks ?? {};
      s.hard_breaks['fact-' + rec.handoff.id] = {
        boundary: 'execution', category: 'execution-failure', detail: 'worker never delivered',
        phase: 'review', dispatch: rec.key, recorded_at: Date.now()
      };
    }
  });
  return rec;
}

function seedGate(at: number, opts: { id: string; extra?: Record<string, any>; receiptRef?: string }): Seeded {
  const receipt = opts.receiptRef ?? RECEIPT_REF;
  const g = seedRecord(WORKER, 'review', 'test-fp-gate', at, {
    reportDir: receipt, id: opts.id, extra: opts.extra ?? GATE_SCOPE
  });
  writeEnvelope(path.join(specRel(receipt), 'repairs.json'), g.handoff.id, []);
  return g;
}

// decide() prints one OPERATOR_DISPOSITION:<unit_id>:<judgment>:<receipt> line
// per bound-envelope disposition when the gate rule accepts; the spy captures
// stdout around the same runDecide call the outcome is read from.
function runDecideCaptured(args: { from: string; manifest?: string | null; gateHandoff?: string | null }): { outcome: any; stdout: string } {
  let stdout = '';
  const spy = spyOn(process.stdout, 'write').mockImplementation(((chunk: unknown) => {
    stdout += typeof chunk === 'string' ? chunk : String(chunk);
    return true;
  }) as typeof process.stdout.write);
  try {
    return { outcome: runDecide(args), stdout };
  } finally {
    spy.mockRestore();
  }
}

function runDecide(args: { from: string; manifest?: string | null; gateHandoff?: string | null }): any {
  return withLeaseLock(null, () => {
    const collected = collectDeniedDispatches();
    return withProgression((state: any, snapshot: any, content: any) =>
      decide({ from: args.from, manifest: args.manifest ?? null, gateHandoff: args.gateHandoff ?? null }, state, snapshot, content, collected));
  });
}

const HALT_TEXT = 'HALT: MISSING_INPUT: [providers_path]';

// A dispatch whose run ends in HALT, completed through the real completion
// path so failure evidence and any triage problem come from product code.
function haltThroughCompletion(skill: string, phase: string, blueprintName: string, terminal: string, reportDir?: string): Seeded {
  const h = writeHandoff(skill, phase, blueprintName, reportDir ? { reportDir } : {});
  const logAbs = specRel(h.handoff.outputs.log_path);
  fs.mkdirSync(path.dirname(logAbs), { recursive: true });
  fs.writeFileSync(logAbs, '---\nskill: ' + skill + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n');
  const dispatch = {
    session_id: 'session-fp',
    tool_use_id: 'tu-' + h.handoff.id,
    skill,
    handoff_path: h.arg,
    log_path: h.handoff.outputs.log_path,
    window_key: h.key,
    opened_at: readState().phaseEnteredAt + 5
  };
  mutateHookStateStrict((state: any) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[h.key] = dispatch;
  });
  completeDispatch(dispatch, { skillName: skill, argsPath: h.arg, handoff: h.handoff, terminalEvidence: terminal });
  return h;
}

function attributedProblems(key: string): any[] {
  return Object.values(readHookState(true).triage_problems ?? {}).filter((p: any) => p.dispatch === key);
}

function accept(problemId: string, phase: string): void {
  mutateHookStateStrict((state: any) => {
    applyAnswerToState(state, problemId, 'good enough', 'operator accepts the failed step', 'fp-op', { phase, enteredAt: readState().phaseEnteredAt });
  });
}

// ============================================================================
// Ordinary phase
// ============================================================================

test('ordinary: a failed record refuses close', () => {
  resetAll();
  blueprintState('test-fp-plain', 'p1', 0);
  seedRecord(WORKER, 'p1', 'test-fp-plain', 10, { failure: HALT_TEXT });
  expect(runDecide({ from: 'p1' }).status).toBe('refused');
});

test('ordinary: a later same-skill clean record supersedes the failed one', () => {
  resetAll();
  blueprintState('test-fp-plain', 'p1', 0);
  seedRecord(WORKER, 'p1', 'test-fp-plain', 10, { failure: HALT_TEXT });
  seedRecord(WORKER, 'p1', 'test-fp-plain', 20);
  const outcome = runDecide({ from: 'p1' });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('p2');
});

test('ordinary: a later different-skill clean record does not supersede', () => {
  resetAll();
  blueprintState('test-fp-plain', 'p1', 0);
  seedRecord(WORKER, 'p1', 'test-fp-plain', 10, { failure: HALT_TEXT });
  seedRecord(OTHER, 'p1', 'test-fp-plain', 20);
  expect(runDecide({ from: 'p1' }).status).toBe('refused');
});

test('ordinary: a HALT completion records an acceptable problem and acceptance closes', () => {
  resetAll();
  blueprintState('test-fp-plain', 'p1', 0);
  const h = haltThroughCompletion(WORKER, 'p1', 'test-fp-plain', HALT_TEXT);
  const record = readHookState(true).skill_dispatches?.[h.key];
  expect(record?.failure_evidence).toMatch(/HALT:/);
  expect(runDecide({ from: 'p1' }).status).toBe('refused');
  const problems = attributedProblems(h.key);
  expect(problems.length).toBe(1);
  accept(problems[0].problem_id, 'p1');
  const outcome = runDecide({ from: 'p1' });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('p2');
});

// ============================================================================
// Gate phase
// ============================================================================

test('gate: a failed gate record refuses close', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g = seedRecord(WORKER, 'review', 'test-fp-gate', 10, { reportDir: '/.spec/testing/gates/g1', failure: HALT_TEXT });
  writeRepairs('/.spec/testing/gates/g1', g.handoff.id);
  expect(runDecide({ from: 'review', gateHandoff: g.arg }).status).toBe('refused');
});

test('gate: a later same-skill clean gate record supersedes the failed one', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  seedRecord(WORKER, 'review', 'test-fp-gate', 10, { reportDir: '/.spec/testing/gates/g2a', failure: HALT_TEXT });
  const g = seedRecord(WORKER, 'review', 'test-fp-gate', 20, { reportDir: '/.spec/testing/gates/g2b' });
  writeRepairs('/.spec/testing/gates/g2b', g.handoff.id);
  const outcome = runDecide({ from: 'review', gateHandoff: g.arg });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('done');
});

test('gate: a later different-skill clean record does not supersede an earlier failure', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  seedRecord(WORKER, 'review', 'test-fp-gate', 10, { reportDir: '/.spec/testing/gates/g3a', failure: HALT_TEXT });
  const g = seedRecord(OTHER, 'review', 'test-fp-gate', 20, { reportDir: '/.spec/testing/gates/g3b' });
  writeRepairs('/.spec/testing/gates/g3b', g.handoff.id);
  expect(runDecide({ from: 'review', gateHandoff: g.arg }).status).toBe('refused');
});

test('gate: a HALT completion is accepted by the operator and the gate then closes', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const failed = haltThroughCompletion(WORKER, 'review', 'test-fp-gate', HALT_TEXT, '/.spec/testing/gates/g4');
  writeRepairs('/.spec/testing/gates/g4', failed.handoff.id);
  expect(readHookState(true).skill_dispatches?.[failed.key]?.failure_evidence).toMatch(/HALT:/);
  expect(runDecide({ from: 'review', gateHandoff: failed.arg }).status).toBe('refused');
  const problems = attributedProblems(failed.key);
  expect(problems.length).toBe(1);
  accept(problems[0].problem_id, 'review');
  const outcome = runDecide({ from: 'review', gateHandoff: failed.arg });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('done');
});

// ============================================================================
// Gate close operator dispositions (upstream-findings-to-operator criterion 2)
// ============================================================================

test('gate: a passing close prints one OPERATOR_DISPOSITION line per bound-envelope entry and advances', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g = seedRecord(WORKER, 'review', 'test-fp-gate', 10, { reportDir: '/.spec/testing/gates/gd1' });
  writeRepairs('/.spec/testing/gates/gd1', g.handoff.id, [
    { unit_id: 'site-review:/contact:shape-fit', judgment: 'shape-fit' },
    { unit_id: 'site-review:/pricing:missing-action', judgment: 'missing-action' },
  ]);
  const { outcome, stdout } = runDecideCaptured({ from: 'review', gateHandoff: g.arg });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('done');
  const receipt = path.join(specRel('/.spec/testing/gates/gd1'), 'repairs.json');
  const lines = stdout.split('\n').filter((l) => l.startsWith('OPERATOR_DISPOSITION:'));
  expect(lines).toEqual([
    'OPERATOR_DISPOSITION:site-review:/contact:shape-fit:shape-fit:' + receipt,
    'OPERATOR_DISPOSITION:site-review:/pricing:missing-action:missing-action:' + receipt,
  ]);
});

test('gate: a passing envelope with no operator dispositions prints none and advances', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g = seedRecord(WORKER, 'review', 'test-fp-gate', 10, { reportDir: '/.spec/testing/gates/gd2' });
  writeRepairs('/.spec/testing/gates/gd2', g.handoff.id);
  const { outcome, stdout } = runDecideCaptured({ from: 'review', gateHandoff: g.arg });
  expect(outcome.status).toBe('advanced');
  expect(stdout.includes('OPERATOR_DISPOSITION')).toBe(false);
});

test('gate: dispositions print and the result stays cohort-waiting until the sibling closes', () => {
  resetAll();
  blueprintState('test-fp-cohort', 'review', 0);
  const g = seedRecord(WORKER, 'review', 'test-fp-cohort', 10, { reportDir: '/.spec/testing/gates/gd3' });
  writeRepairs('/.spec/testing/gates/gd3', g.handoff.id, [
    { unit_id: 'site-review:/about:rhythm', judgment: 'rhythm' },
  ], 'test-fp-cohort');
  const { outcome, stdout } = runDecideCaptured({ from: 'review', gateHandoff: g.arg });
  expect(outcome.status).toBe('cohort-waiting');
  expect(outcome.waitingOn).toEqual(['review-b']);
  const receipt = path.join(specRel('/.spec/testing/gates/gd3'), 'repairs.json');
  expect(stdout).toContain('OPERATOR_DISPOSITION:site-review:/about:rhythm:rhythm:' + receipt + '\n');
});

test('gate: dispositions print when the gate rule passes even though a triage problem refuses the close', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g = seedRecord(WORKER, 'review', 'test-fp-gate', 10, { reportDir: '/.spec/testing/gates/gd4' });
  writeRepairs('/.spec/testing/gates/gd4', g.handoff.id, [
    { unit_id: 'site-review:/faq:colors', judgment: 'colors' },
  ]);
  setHookField((s) => {
    s.triage_problems = s.triage_problems || {};
    s.triage_problems['p-gate-open'] = {
      problem_id: 'p-gate-open', kind: 'hard-break', location: '/.spec/testing/logs/open.md',
      obligation: 'operator must resolve', phase: 'review', skill: WORKER,
      effect: 'blocks close', recommendation: 'resolve', evidence: 'seeded',
      uncertainty: 'none', evidence_revision: 'rev-gate-open',
      scope: { obligations: ['operator must resolve'], artifact_revision: 'rev-gate-open' },
      acceptable: true
    };
  });
  const { outcome, stdout } = runDecideCaptured({ from: 'review', gateHandoff: g.arg });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('p-gate-open');
  const receipt = path.join(specRel('/.spec/testing/gates/gd4'), 'repairs.json');
  expect(stdout).toContain('OPERATOR_DISPOSITION:site-review:/faq:colors:colors:' + receipt + '\n');
});

// ============================================================================
// Manifest phase
// ============================================================================

test('manifest: a failed unit-less record refuses close', () => {
  resetAll();
  blueprintState('test-fp-gate', 'units', 0);
  const m = specRef(writeManifest('m1.json', ['u1']));
  seedRecord(WORKER, 'units', 'test-fp-gate', 5, { manifestPath: m, units: ['u1'] });
  seedRecord(WORKER, 'units', 'test-fp-gate', 10, { failure: HALT_TEXT });
  expect(runDecide({ from: 'units', manifest: m }).status).toBe('refused');
});

test('manifest: complete units do not excuse a HALT without a later same-skill completion', () => {
  resetAll();
  blueprintState('test-fp-gate', 'units', 0);
  const manifest: string = specRef(writeManifest('halt-with-units.json', ['u1']));
  const failed: Seeded = seedRecord(WORKER, 'units', 'test-fp-gate', 10, { manifestPath: manifest, units: ['u1'] });
  const dispatch = readHookState(true).skill_dispatches[failed.key];
  completeDispatch(dispatch, { skillName: WORKER, argsPath: failed.arg, handoff: failed.handoff, terminalEvidence: HALT_TEXT });
  expect(readHookState(true).skill_dispatches[failed.key].failure_evidence).toContain('HALT:');
  expect(attributedProblems(failed.key).length).toBe(1);
  expect(runDecide({ from: 'units', manifest }).status).toBe('refused');
  const afterFailure: number = readHookState(true).skill_dispatches[failed.key].completed_at - readState().phaseEnteredAt + 1;
  seedRecord(OTHER, 'units', 'test-fp-gate', afterFailure, { manifestPath: manifest, units: ['u1'] });
  expect(runDecide({ from: 'units', manifest }).status).toBe('refused');
  seedRecord(WORKER, 'units', 'test-fp-gate', afterFailure + 2, { manifestPath: manifest, units: ['u1'] });
  expect(runDecide({ from: 'units', manifest }).status).toBe('advanced');
});

test('manifest: a later same-skill clean record supersedes the failed one', () => {
  resetAll();
  blueprintState('test-fp-gate', 'units', 0);
  const m = specRef(writeManifest('m2.json', ['u1']));
  seedRecord(WORKER, 'units', 'test-fp-gate', 5, { manifestPath: m, units: ['u1'] });
  seedRecord(WORKER, 'units', 'test-fp-gate', 10, { failure: HALT_TEXT });
  seedRecord(WORKER, 'units', 'test-fp-gate', 20);
  const outcome = runDecide({ from: 'units', manifest: m });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('review');
});

test('manifest: a later different-skill clean record does not supersede', () => {
  resetAll();
  blueprintState('test-fp-gate', 'units', 0);
  const m = specRef(writeManifest('m3.json', ['u1']));
  seedRecord(WORKER, 'units', 'test-fp-gate', 5, { manifestPath: m, units: ['u1'] });
  seedRecord(WORKER, 'units', 'test-fp-gate', 10, { failure: HALT_TEXT });
  seedRecord(OTHER, 'units', 'test-fp-gate', 20);
  expect(runDecide({ from: 'units', manifest: m }).status).toBe('refused');
});

test('manifest: a HALT completion is accepted by the operator and the phase closes', () => {
  resetAll();
  blueprintState('test-fp-gate', 'units', 0);
  const m = specRef(writeManifest('m4.json', ['u1']));
  seedRecord(WORKER, 'units', 'test-fp-gate', 1, { manifestPath: m, units: ['u1'] });
  const failed = haltThroughCompletion(WORKER, 'units', 'test-fp-gate', HALT_TEXT);
  expect(runDecide({ from: 'units', manifest: m }).status).toBe('refused');
  const problems = attributedProblems(failed.key);
  expect(problems.length).toBe(1);
  accept(problems[0].problem_id, 'units');
  const outcome = runDecide({ from: 'units', manifest: m });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('review');
});

// ============================================================================
// Input-gathering dispatch and pending-halt absence
// ============================================================================

test('an input-gathering dispatch is admitted by no halt gate and leaves the failed record', () => {
  resetAll();
  blueprintState('test-fp-plain', 'p1', 0);
  const failed = haltThroughCompletion(WORKER, 'p1', 'test-fp-plain', HALT_TEXT);
  expect(readHookState(true).pending_halt).toBeUndefined();
  const ids: string[] = loadRules().map((rule: { id: string }) => rule.id);
  expect(ids).not.toContain('pending-halt');
  for (const kept of ['checkpoint-gate', 'user-phase-gate', 'phase-sequence', 'handoff-schema']) {
    expect(ids).toContain(kept);
  }
  seedRecord(OTHER, 'p1', 'test-fp-plain', 30);
  expect(readHookState(true).skill_dispatches?.[failed.key]?.failure_evidence).toMatch(/HALT:/);
  expect(runDecide({ from: 'p1' }).status).toBe('refused');
});

test('a loader stop completes as an ordinary failure, never a HALT', () => {
  resetAll();
  blueprintState('test-fp-plain', 'p1', 0);
  const h = writeHandoff(WORKER, 'p1', 'test-fp-plain');
  const logAbs = specRel(h.handoff.outputs.log_path);
  fs.mkdirSync(path.dirname(logAbs), { recursive: true });
  fs.writeFileSync(logAbs, '---\nskill: ' + WORKER + '\nstatus: failed\n---\n\n# Execution Log\n\n' +
    'SITEMAP_INVALID: file=03-ia/sitemap.json field=/pages: must be array\n');
  const dispatch = {
    session_id: 'session-fp',
    tool_use_id: 'tu-loader',
    skill: WORKER,
    handoff_path: h.arg,
    log_path: h.handoff.outputs.log_path,
    window_key: h.key,
    opened_at: readState().phaseEnteredAt + 5
  };
  mutateHookStateStrict((state: any) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[h.key] = dispatch;
  });
  const line: string | null = completeDispatch(dispatch, {
    skillName: WORKER,
    argsPath: h.arg,
    handoff: h.handoff,
    toolOutput: 'Log: ' + h.handoff.outputs.log_path + '\nstatus: failed\nSITEMAP_INVALID: file=03-ia/sitemap.json field=/pages: must be array'
  });
  expect(line).not.toBeNull();
  expect(line as string).toContain('blocked');
  expect(line as string).not.toMatch(/blocked: HALT\b/);
  expect(readHookState(true).skill_dispatches?.[h.key]?.failure_evidence).toBeDefined();
  expect(readHookState(true).pending_halt).toBeUndefined();
});

// ============================================================================
// gate-rerun-supersede: a failed repair-lane record closes on the clean rerun
// of the gate that issued its repairs (#792 lock + supersede-cases forks)
// ============================================================================

test('gate: a clean rerun of the issuing gate supersedes a failed repair record after recheck', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g1 = seedGate(10, { id: 'grs-gate-1' });
  const frozen = writeEnvelope(path.join(specRel(RECEIPT_REF), 'grs-gate-1.repairs.json'), g1.handoff.id,
    [{ unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['rule: no-fluff'] }]);
  const r = seedFailedRepair(g1, 30, frozen, { leftover: true });
  const g2 = seedGate(40, { id: 'grs-gate-2' });
  // The recheck lands after the rerun opened: it must keep the failed
  // record's completed_at or the rerun never counts as "opened after".
  finalizeDispatch(r.key, undefined, readState().phaseEnteredAt + 45, 'blocked');
  expect(readHookState(true).skill_dispatches?.[r.key]?.completed_at).toBe(readState().phaseEnteredAt + 31);
  const outcome = runDecide({ from: 'review', gateHandoff: g2.arg });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('done');
  expect(Object.keys(readHookState(true).residue_acceptances ?? {}), 'no operator answer may be recorded').toEqual([]);
});

test('gate: a split-envelope repair record closes on the rerun that shared its receipt folder', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g1 = seedGate(10, { id: 'grs-gate-t1' });
  const { emitted } = stageRepair('repairs.dev-assemble-batch.json', g1, [
    { unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['rule: no-fluff'], producer: 'dev-assemble-batch' }
  ]);
  expect(emitted.length).toBe(1);
  seedRecordForHandoff(OTHER, emitted[0], 30, { failure: 'repair batch reported failed', completionOutcome: 'blocked' });
  const g2 = seedGate(40, { id: 'grs-gate-t1b' });
  const outcome = runDecide({ from: 'review', gateHandoff: g2.arg });
  expect(outcome.status).toBe('advanced');
});

test('gate: an unsplit-envelope repair record closes on the rerun that overwrote repairs.json', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g1 = seedGate(10, { id: 'grs-gate-t2' });
  const { emitted } = stageRepair('repairs.json', g1, [
    { unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['rule: no-fluff'] }
  ]);
  expect(emitted.length).toBe(1);
  seedRecordForHandoff(OTHER, emitted[0], 30, { failure: 'repair batch reported failed', completionOutcome: 'blocked' });
  // seedGate writes the rerun's clean repairs.json over the live one the
  // repair read from; the frozen copy keeps the failed record bound to g1.
  const g2 = seedGate(40, { id: 'grs-gate-t2b' });
  const outcome = runDecide({ from: 'review', gateHandoff: g2.arg });
  expect(outcome.status).toBe('advanced');
});

test('gate: a clean rerun closes after an earlier rerun still lists repairs', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const issuingGate: Seeded = seedGate(10, { id: 'grs-gate-multi-1' });
  const { emitted } = stageRepair('repairs.json', issuingGate, [
    { unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['shared file needs repair'] }
  ]);
  expect(emitted).toHaveLength(1);
  seedRecordForHandoff(OTHER, emitted[0], 30, { failure: 'repair batch reported failed', completionOutcome: 'blocked' });

  const gateWithFindings: Seeded = seedRecord(WORKER, 'review', 'test-fp-gate', 40, {
    id: 'grs-gate-multi-2', reportDir: RECEIPT_REF, extra: GATE_SCOPE, completionOutcome: 'passed'
  });
  writeEnvelope(path.join(specRel(RECEIPT_REF), 'repairs.json'), gateWithFindings.handoff.id,
    [{ unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['shared file still needs repair'] }]);
  expect(runDecide({ from: 'review', gateHandoff: gateWithFindings.arg }).status).toBe('refused');

  const cleanGate: Seeded = seedGate(60, { id: 'grs-gate-multi-3' });
  expect(runDecide({ from: 'review', gateHandoff: cleanGate.arg }).status).toBe('advanced');
  expect(Object.keys(readHookState(true).residue_acceptances ?? {})).toEqual([]);
});

test('gate: a rerun that still lists repairs does not supersede the failed repair record', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g1 = seedGate(10, { id: 'grs-gate-3a' });
  const frozen = writeEnvelope(path.join(specRel(RECEIPT_REF), 'grs-gate-3a.repairs.json'), g1.handoff.id,
    [{ unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['x'] }]);
  seedFailedRepair(g1, 30, frozen);
  const g2 = seedGate(40, { id: 'grs-gate-3b' });
  writeEnvelope(path.join(specRel(RECEIPT_REF), 'repairs.json'), g2.handoff.id,
    [{ unit_id: 'u2', path: 'u2.md', kind: 'violations', items: ['still broken'] }]);
  expect(runDecide({ from: 'review', gateHandoff: g2.arg }).status).toBe('refused');
});

test('gate: a rerun over a different scope does not supersede the failed repair record', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g1 = seedGate(10, { id: 'grs-gate-4a' });
  const frozen = writeEnvelope(path.join(specRel(RECEIPT_REF), 'grs-gate-4a.repairs.json'), g1.handoff.id,
    [{ unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['x'] }]);
  seedFailedRepair(g1, 30, frozen);
  const wrongScope = seedGate(35, { id: 'grs-gate-4b', extra: { scope: 'other', route: 'development-render-verify' } });
  // The wrong-scope run's own close while it is latest refuses: it cannot
  // supersede the failed repair record its identity does not match.
  expect(runDecide({ from: 'review', gateHandoff: wrongScope.arg }).status).toBe('refused');
  // A clean correct rerun beside it still refuses: removing the scope
  // comparison turns this case advanced, so the refusal names scope.
  const g2 = seedGate(40, { id: 'grs-gate-4c' });
  expect(runDecide({ from: 'review', gateHandoff: g2.arg }).status).toBe('refused');
});

test('gate: a rerun over a different route does not supersede the failed repair record', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g1 = seedGate(10, { id: 'grs-gate-4d' });
  const frozen = writeEnvelope(path.join(specRel(RECEIPT_REF), 'grs-gate-4d.repairs.json'), g1.handoff.id,
    [{ unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['x'] }]);
  seedFailedRepair(g1, 30, frozen);
  const wrongRoute = seedGate(35, { id: 'grs-gate-4e', extra: { scope: 'prep', route: 'other-route' } });
  // The wrong-route run's own close while it is latest refuses: it cannot
  // supersede the failed repair record its identity does not match.
  expect(runDecide({ from: 'review', gateHandoff: wrongRoute.arg }).status).toBe('refused');
  // A clean correct rerun beside it still refuses: removing the route
  // comparison turns this case advanced, so the refusal names route.
  const g2 = seedGate(40, { id: 'grs-gate-4f' });
  expect(runDecide({ from: 'review', gateHandoff: g2.arg }).status).toBe('refused');
});

test('gate: a later success of a different producer does not supersede the failed repair record', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g1 = seedGate(10, { id: 'grs-gate-5a' });
  const frozen = writeEnvelope(path.join(specRel(RECEIPT_REF), 'grs-gate-5a.repairs.json'), g1.handoff.id,
    [{ unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['x'] }]);
  seedFailedRepair(g1, 30, frozen);
  seedRecord(THIRD, 'review', 'test-fp-gate', 35, { reportDir: '/.spec/testing/gates/other-producer' });
  const g2 = seedGate(40, { id: 'grs-gate-5b' });
  expect(runDecide({ from: 'review', gateHandoff: g2.arg }).status).toBe('refused');
});

test('gate: a candidate whose parsed handoff is null never supersedes the failed repair record', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g1 = seedGate(10, { id: 'grs-gate-6a' });
  const frozen = writeEnvelope(path.join(specRel(RECEIPT_REF), 'grs-gate-6a.repairs.json'), g1.handoff.id,
    [{ unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['x'] }]);
  seedFailedRepair(g1, 30, frozen);
  // A clean later record admitted on its stored work identity whose handoff
  // file is gone: untied (different phase_entered_at + launcher skill), so it
  // must not be a refuse-all unresolvable record, only a non-candidate.
  const ghostKey = '.spec/testing/handoffs/ghost-g2.json';
  setHookField((s) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[ghostKey] = {
      session_id: 'session-fp', skill: THIRD, handoff_path: '/.spec/testing/handoffs/ghost-g2.json',
      log_path: '/.spec/testing/logs/review-ghost.md', window_key: ghostKey,
      opened_at: readState().phaseEnteredAt + 35, completed_at: readState().phaseEnteredAt + 36,
      work_identity: {
        skill: WORKER, worker_skill: WORKER, blueprint: 'test-fp-gate', phase: 'review',
        phase_entered_at: readState().phaseEnteredAt + 9999, mode: 'blueprint',
        units: [], unit_dispatch: false, handoff_id: 'ghost-g2',
        route: 'development-render-verify', step_outputs: []
      }
    };
  });
  const g2 = seedGate(40, { id: 'grs-gate-6b' });
  expect(runDecide({ from: 'review', gateHandoff: g2.arg }).status).toBe('refused');
});

test('gate: a repair record whose manifest_path is not a frozen copy is never superseded', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g1 = seedGate(10, { id: 'grs-gate-7a' });
  // Pre-leaf staging: the record names the live envelope (parses, bound to
  // g1), but the basename carries no gate id, so it fails closed.
  const live = writeEnvelope(path.join(specRel(RECEIPT_REF), 'repairs.json'), g1.handoff.id,
    [{ unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['x'] }]);
  seedFailedRepair(g1, 30, live);
  const g2 = seedGate(40, { id: 'grs-gate-7b', receiptRef: '/.temp/grs-receipt-2' });
  expect(runDecide({ from: 'review', gateHandoff: g2.arg }).status).toBe('refused');
});

test('gate: an unresolved hard break on the failed repair record keeps the close refused', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const g1 = seedGate(10, { id: 'grs-gate-8a' });
  const frozen = writeEnvelope(path.join(specRel(RECEIPT_REF), 'grs-gate-8a.repairs.json'), g1.handoff.id,
    [{ unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['x'] }]);
  seedFailedRepair(g1, 30, frozen, { hardBreak: true });
  const g2 = seedGate(40, { id: 'grs-gate-8b' });
  const outcome = runDecide({ from: 'review', gateHandoff: g2.arg });
  expect(outcome.status).toBe('refused');
  expect(outcome.message ?? '').toContain('hard-break');
});

// ============================================================================
// repair-gate-exits criterion 3: the repairs refusal keeps its text and ends
// with the pointer to the Repair Lane exits paragraph
// ============================================================================

test('gate: a repairs refusal keeps the repair-unit text and ends with the Repair Lane pointer', () => {
  resetAll();
  blueprintState('test-fp-gate', 'review', 1);
  const gateWithFindings = seedRecord(WORKER, 'review', 'test-fp-gate', 40, {
    id: 'rge-gate-2', reportDir: RECEIPT_REF, extra: GATE_SCOPE, completionOutcome: 'passed'
  });
  writeEnvelope(path.join(specRel(RECEIPT_REF), 'repairs.json'), gateWithFindings.handoff.id,
    [{ unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['shared file still needs repair'] }]);
  const outcome = runDecide({ from: 'review', gateHandoff: gateWithFindings.arg });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('did not accept');
  expect(outcome.message.endsWith('lists 1 repair unit(s); exits by cause: Repair Lane, .claude/workflow/orchestrator/parallel.md')).toBe(true);
});
