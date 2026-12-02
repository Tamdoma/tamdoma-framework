import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { createHash } from 'node:crypto';

/**
 * phase-aware-residue test (phase-aware-acceptance leaf, done-criteria 1-7)
 *
 * residueDisposition voids an entry-time mismatch only inside the current
 * slot's phase set: an accepted phase-A problem keeps admitting in the next
 * entry, and the acceptance voids again on re-entry of its own phase, on
 * changed bindings or when the current slot cannot be derived.
 *
 * The proof chain is real: a blueprint fixture with a cohort, seeded
 * state.md entries, the spawned record-residue-acceptance CLI, the real
 * advance-phase decide() inside withProgression, and the real
 * verification-gate Skill rule.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'phase-aware-residue-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;

const {
  resetRepoRootCache,
  setRepoRootOverride
} = require('../../skills/_shared/libraries/repo-paths') as typeof import('../../skills/_shared/libraries/repo-paths');
const {
  resetWorkspaceCache
} = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const {
  collectDeniedDispatches,
  invalidateCache,
  mutateHookStateStrict,
  readHookState,
  resetState,
  setEffortFailure,
  withProgression
} = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const {
  verificationGateKey
} = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const {
  withLeaseLock
} = require('../infrastructure/session-lease') as typeof import('../infrastructure/session-lease');
const {
  parseWorkspaceStateSnapshot
} = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
import type { WorkspaceStateSnapshot } from '../infrastructure/phase-actor';
const {
  canonicalJson,
  checkerProblemId,
  problemBlocking,
  readResidueFreshness,
  residueDisposition
} = require('../infrastructure/residue-triage') as typeof import('../infrastructure/residue-triage');
const {
  decide
} = require('../../workflow/scripts/advance-phase') as typeof import('../../workflow/scripts/advance-phase');
const {
  reconcileBlocked
} = require('../scripts/effort-evidence-reconcile') as typeof import('../scripts/effort-evidence-reconcile');

const gateRule =
  require('../infrastructure/enforcement/rules/verification-gate-failure').default as
  (typeof import('../infrastructure/enforcement/rules/verification-gate-failure'))['default'];

const ACCEPT_CLI = path.join(SOURCE_ROOT, '.claude', 'workflow', 'scripts', 'record-residue-acceptance.ts');
const SKILL = 'test-pr-worker';
const EFFORT_SKILL = 'test-pr-effort';
const ENTERED = 1000;
const REENTERED = 2000;

function orchestratorDir(): string {
  return path.join(TEST_SPEC_ROOT, 'orchestrator');
}

function statePath(): string {
  return path.join(orchestratorDir(), 'state.md');
}

function writeState(phase: string, index: number, enteredAt: number | 'now' = 'now', blueprint = 'test-pr-ab'): void {
  const entered = enteredAt === 'now' ? Date.now() : enteredAt;
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(statePath(), [
    '---',
    'mode: blueprint',
    `blueprint: ${blueprint}`,
    `phase: ${phase}`,
    `current_phase_index: ${index}`,
    `phase_entered_at: ${entered}`,
    '---',
    '# state',
    ''
  ].join('\n'));
  resetWorkspaceCache();
}

function readState(): WorkspaceStateSnapshot {
  const snapshot = parseWorkspaceStateSnapshot(fs.readFileSync(statePath(), 'utf8'), statePath());
  if (snapshot === null) throw new Error('workspace state snapshot failed to parse');
  return snapshot;
}

function setHookField(mutate: (state: any) => void): void {
  const p = path.join(orchestratorDir(), '.hook-state.json');
  if (!fs.existsSync(p)) fs.writeFileSync(p, '{}');
  const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
  mutate(raw);
  fs.writeFileSync(p, JSON.stringify(raw));
  // Raw writes bypass the state cache; drop it so in-process readers see
  // the seeded fields inside the cache TTL.
  invalidateCache();
}

function checkerProblem(phase: string, opts: { binding?: boolean; id?: string; skill?: string } = {}): Record<string, any> {
  const finding = opts.id ?? 'f1';
  const problem: Record<string, any> = {
    problem_id: checkerProblemId('g1', finding, phase),
    kind: 'checker',
    location: `checker:g1:${finding}`,
    obligation: `gate g1 finding ${finding}`,
    phase,
    skill: opts.skill ?? SKILL,
    effect: 'e',
    recommendation: 'harmless',
    evidence: 'out',
    uncertainty: 'u',
    evidence_revision: finding,
    scope: { obligations: [`gate g1 finding ${finding}`], artifact_revision: finding },
    acceptable: true
  };
  if (opts.binding) {
    const abs = path.join(TEMP_ROOT, 'bound.txt');
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, 'v1');
    problem.bindings = {
      artifacts: { 'bound.txt': createHash('sha256').update('v1').digest('hex') }
    };
  }
  return problem;
}

// A dist tree plus `.build-published.json` record the way dev-build writes
// it, hashed into a build binding; `rebuild()` changes both so the binding
// goes stale.
function buildBindingProject(): { binding: Record<string, any>; rebuild: () => void } {
  const projDir = path.join(TEMP_ROOT, 'site-pr');
  const distDir = path.join(projDir, 'dist');
  fs.mkdirSync(distDir, { recursive: true });
  const publish = (version: string): { record: Record<string, unknown>; treeSha: string } => {
    fs.writeFileSync(path.join(distDir, 'index.html'), `<html>${version}</html>`);
    const record = {
      site: 'https://example.com', base: '/', built_root: distDir,
      build_id: `build-${version}`, built_at: `2026-01-01T00:00:0${version === 'v1' ? '1' : '2'}Z`,
      routes: ['/']
    };
    fs.writeFileSync(path.join(projDir, '.build-published.json'), JSON.stringify(record));
    const { treeHashSync } = require('../../skills/_shared/libraries/tree-hash') as { treeHashSync: (root: string, exclusions: string[]) => string };
    return { record, treeSha: treeHashSync(distDir, []) };
  };
  const first = publish('v1');
  return {
    binding: {
      project_path: projDir,
      root: distDir,
      tree_sha: first.treeSha,
      build_id: first.record.build_id,
      built_at: first.record.built_at
    },
    rebuild: () => { publish('v2'); }
  };
}

function checkerProblemBoundBuild(phase: string, opts: { id?: string } = {}): { problem: Record<string, any>; rebuild: () => void } {
  const problem = checkerProblem(phase, opts);
  const { binding, rebuild } = buildBindingProject();
  problem.bindings = { artifacts: {}, build: binding };
  return { problem, rebuild };
}

function checkerProblemBoundManifest(phase: string, opts: { id?: string } = {}): { problem: Record<string, any>; rewriteManifest: () => void } {
  const problem = checkerProblem(phase, opts);
  const rel = 'manifest-pr.yaml';
  const abs = path.join(TEMP_ROOT, rel);
  fs.writeFileSync(abs, 'units: [u1]');
  problem.bindings = {
    artifacts: {},
    manifest: { path: rel, sha: createHash('sha256').update('units: [u1]').digest('hex') }
  };
  return { problem, rewriteManifest: () => fs.writeFileSync(abs, 'units: [u1, u2]') };
}

// The real writer, so the effort problem and hard-break fact land beside
// the failure record.
function seedEffortMismatch(dispatchId: string, phase: string, skill = EFFORT_SKILL): void {
  setEffortFailure(dispatchId, { skill, phase, handoff_path: null, status: 'mismatch', record_id: `r-${dispatchId}` });
}

function seedProblem(problem: Record<string, any>, gate = true): void {
  setHookField((s) => {
    s.triage_problems = s.triage_problems || {};
    s.triage_problems[problem.problem_id] = problem;
    if (gate && problem.kind === 'checker') {
      const [gateId, findingId] = problem.location.slice('checker:'.length).split(':');
      s.pending_verification_gates = s.pending_verification_gates || {};
      s.pending_verification_gates[verificationGateKey(gateId, findingId)] = {
        skill: SKILL, gateId, finding_id: findingId,
        script: 's.sh', phase: problem.phase, output: 'out', set_at: 1
      };
    }
  });
}

function seedCompletedRecord(phase: string, blueprint = 'test-pr-ab', openedAt = ENTERED + 1): void {
  const handoffAbs = path.join(orchestratorDir(), 'handoffs', `h-${phase}.json`);
  fs.mkdirSync(path.dirname(handoffAbs), { recursive: true });
  const handoff = {
    $schema: 'handoff-v1',
    id: `h-${phase}`,
    mode: 'blueprint',
    skill: SKILL,
    blueprint,
    phase,
    inputs: {},
    outputs: { log_path: `/.spec/orchestrator/logs/${phase}.md` }
  };
  fs.writeFileSync(handoffAbs, JSON.stringify(handoff, null, 2));
  const logAbs = path.join(TEST_SPEC_ROOT, 'orchestrator', 'logs', `${phase}.md`);
  fs.mkdirSync(path.dirname(logAbs), { recursive: true });
  fs.writeFileSync(logAbs, '---\nskill: ' + SKILL + '\nresult: DONE\n---\n\n# log\n');
  const key = `/.spec/orchestrator/handoffs/h-${phase}.json`;
  setHookField((s) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[key] = {
      session_id: 'session-pr',
      skill: SKILL,
      handoff_path: key,
      log_path: `/.spec/orchestrator/logs/${phase}.md`,
      window_key: key,
      opened_at: openedAt,
      completed_at: openedAt + 1
    };
  });
}

function runAcceptCli(args: string[]): { status: number; stdout: string; stderr: string } {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT };
  const result = spawnSync('bun', [ACCEPT_CLI, ...args], { env, cwd: TEMP_ROOT, encoding: 'utf8', timeout: 60000 });
  return { status: result.status ?? -1, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

// Writes the acceptance row directly, stamped against the problem's stored
// bindings. The walk-history test seeds acceptance after the binding has
// rotted; a CLI answer at that point is correctly refused because it cannot
// take effect, so history is seeded as the record the original answer left.
function seedDirectAcceptance(problem: Record<string, any>): void {
  setHookField((s) => {
    s.residue_acceptances = s.residue_acceptances || {};
    s.residue_acceptances[problem.problem_id] = {
      bindings_sha: createHash('sha256').update(canonicalJson(problem.bindings ?? null)).digest('hex'),
      problem_id: problem.problem_id,
      operator_words: 'accepted before the binding rotted',
      recommendation: problem.recommendation,
      evidence_revision: problem.evidence_revision,
      operator: 'operator',
      date: new Date().toISOString(),
      phase: problem.phase,
      entered_at: ENTERED + 1
    };
  });
  invalidateCache();
}

function acceptViaCli(problem: Record<string, any>): void {
  const reportPath = path.join(orchestratorDir(), 'triage-report.json');
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify([problem]));
  const answersPath = path.join(orchestratorDir(), 'answers.txt');
  fs.writeFileSync(answersPath, `${problem.problem_id}: good enough\n`);
  const run = runAcceptCli(['--report', reportPath, '--answers', answersPath]);
  if (run.status !== 0 || run.stderr !== '') {
    throw new Error(`acceptance CLI failed: ${run.stderr}`);
  }
  invalidateCache();
}

function runDecide(from: string): any {
  return withLeaseLock(null, () => {
    const collected = collectDeniedDispatches();
    return withProgression((state: any, snapshot: any, content: string) =>
      decide({ from, manifest: null, gateHandoff: null }, state, snapshot, content, collected));
  });
}

async function gateBlocks(skillName = 'other-skill', phase = 'b'): Promise<string[]> {
  const verdict = await gateRule.run({
    tool: 'Skill', skillName, subagentType: null, taskPrompt: null,
    handoffPath: null, handoff: { phase }, skillPath: null, filePath: null,
    content: null, model: null, raw: {}
  } as never, { phase: 'pre' } as never);
  if (verdict === null) throw new Error('gate rule returned null');
  return (verdict.blocks as Array<{ message: string }>).map((block) => block.message);
}

function disposition(problemId: string): string {
  return residueDisposition(readHookState(true), problemId, readResidueFreshness()).status;
}

beforeAll(() => {
  setRepoRootOverride(TEMP_ROOT);
  process.chdir(TEMP_ROOT);

  const pkgDir = path.join(TEMP_ROOT, '.claude', 'workspaces', 'global');
  fs.mkdirSync(path.join(pkgDir, 'blueprints'), { recursive: true });
  fs.writeFileSync(path.join(pkgDir, 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n');

  const skillDir = path.join(TEMP_ROOT, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), [
    '---', `name: ${SKILL}`, 'description: fixture skill', 'argument-kind: handoff', 'output-type: log', '---',
    `# ${SKILL}`, ''
  ].join('\n'));

  // Effort-pinned fork skill so the gate's effort branch engages on seeded
  // mismatches.
  const effortDir = path.join(TEMP_ROOT, '.claude', 'skills', EFFORT_SKILL);
  fs.mkdirSync(effortDir, { recursive: true });
  fs.writeFileSync(path.join(effortDir, 'SKILL.md'), [
    '---', `name: ${EFFORT_SKILL}`, 'description: fixture effort skill', 'context: fork',
    'model: test-model', 'effort: high', 'argument-kind: handoff', 'output-type: log', '---',
    `# ${EFFORT_SKILL}`, ''
  ].join('\n'));

  // buildCurrent reads the published-build record through the builder's own
  // module, resolved inside the fixture repo.
  const distTarget = path.join(TEMP_ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'lib', 'dist-dir.js');
  fs.mkdirSync(path.dirname(distTarget), { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'lib', 'dist-dir.js'),
    distTarget
  );

  const writeBlueprint = (file: string, fm: string[]): void => {
    fs.writeFileSync(path.join(pkgDir, 'blueprints', file), '---\n' + fm.join('\n') + '\n---\n# body\n');
  };
  writeBlueprint('test-pr-ab.md', [
    'blueprint: test-pr-ab',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: a',
    '    skill: ' + SKILL,
    '  - name: b',
    '    skill: ' + SKILL,
    ''
  ]);
  writeBlueprint('test-pr-cohort.md', [
    'blueprint: test-pr-cohort',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: c1',
    '    skill: ' + SKILL,
    '    parallel-with: c2',
    '  - name: c2',
    '    skill: ' + SKILL,
    '    parallel-with: c1',
    '  - name: after',
    '    skill: ' + SKILL,
    ''
  ]);
});

afterAll(() => {
  resetRepoRootCache();
  resetWorkspaceCache();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

beforeEach(() => {
  resetState();
  invalidateCache();
  fs.rmSync(TEST_SPEC_ROOT, { recursive: true, force: true });
  fs.mkdirSync(orchestratorDir(), { recursive: true });
});

// Criterion 1: accepted phase-A finding admits an unrelated skill in B.
describe('advance keeps an accepted phase-A problem admitted', () => {
  test('accepted checker problem in phase A does not block Skill dispatch in phase B', async () => {
    writeState('a', 0, ENTERED);
    const problem = checkerProblem('a');
    seedProblem(problem);
    acceptViaCli(problem);
    seedCompletedRecord('a');

    const outcome = runDecide('a');
    expect(outcome.status).toBe('advanced');
    expect(readState().phase).toBe('b');

    expect(await gateBlocks('other-skill', 'b')).toEqual([]);
  });
});

// Criterion 2: walking back into A at a new entry voids the acceptance.
test('re-entry into the accepted phase voids the acceptance again', async () => {
  writeState('a', 0, ENTERED);
  const problem = checkerProblem('a');
  seedProblem(problem);
  acceptViaCli(problem);

  writeState('a', 0, REENTERED);
  expect(disposition(problem.problem_id)).toBe('void');
  expect(await gateBlocks('other-skill', 'a')).not.toEqual([]);
});

// Criterion 3 (rewritten): closed-phase residue is history. The unaccepted
// phase-A problem still refuses A's own close and blocks while A is current,
// but in B it blocks nothing — pending findings and checker problems go
// quiet outside the current slot. Direct-mode, unknown and unlisted phase
// names keep today's blocking and rerun admission. Effort failures block
// no spawn at all now (effort-from-transcript): the leaf deleted the
// gate's effort branch.
test('unaccepted residue of a closed phase admits dispatch; direct-mode and unknown still block', async () => {
  writeState('a', 0, ENTERED);
  seedProblem(checkerProblem('a'));
  seedCompletedRecord('a');

  // Open-slot behaviour today: A's close refuses and the gate blocks.
  expect(runDecide('a').status).toBe('refused');
  expect((await gateBlocks('other-skill', 'a')).join(';')).toContain('g1');

  // Outside the current slot, the same unaccepted finding admits — plus an
  // effort mismatch seeded for A (still drained through reconcile).
  seedEffortMismatch('d-eff-a', 'a');
  writeState('b', 1);
  expect(await gateBlocks('other-skill', 'b')).toEqual([]);
  expect(reconcileBlocked(readHookState(true), 'd-eff-a', null, { skill: EFFORT_SKILL, phase: 'a' })).toBeNull();

  // Residue attributed to non-walk phases stays open under today's rules.
  seedProblem(checkerProblem('direct-mode', { id: 'f-dm' }));
  seedProblem(checkerProblem('ghost', { id: 'f-ghost' }));
  const blocked = (await gateBlocks('other-skill', 'b')).join(';');
  expect(blocked).toContain('f-dm');
  expect(blocked).toContain('f-ghost');

  // Their matching reruns still admit: same skill + same phase.
  const rerun = await gateRule.run({
    tool: 'Skill', skillName: SKILL, subagentType: null, taskPrompt: null,
    handoffPath: null, handoff: { phase: 'direct-mode' }, skillPath: null, filePath: null,
    content: null, model: null, raw: {}
  } as never, { phase: 'pre' } as never);
  if (rerun === null) throw new Error('gate rule returned null');
  expect((rerun.blocks as Array<{ message: string }>).map((b) => b.message).join(';')).not.toContain('f-dm');
});

// Criterion 1 (rewritten; #492 shape): a checker problem accepted at A's
// entry and bound to a published build is history once the walk leaves A's
// slot — a later rebuild of that bound build vetoes nothing and the
// acceptance keeps admitting.
test('an accepted phase-A problem whose bound build was rebuilt admits Skill dispatch in phase B', async () => {
  writeState('a', 0, ENTERED);
  const { problem, rebuild } = checkerProblemBoundBuild('a');
  seedProblem(problem);
  acceptViaCli(problem);
  seedCompletedRecord('a');

  const outcome = runDecide('a');
  expect(outcome.status).toBe('advanced');
  expect(readState().phase).toBe('b');

  rebuild();
  const state = readHookState(true);
  expect(state.triage_problems?.[problem.problem_id], 'the leaving phase\'s problem is deleted at close').toBeUndefined();
  expect(state.residue_acceptances?.[problem.problem_id], 'its acceptance leaves with it').toBeUndefined();
  expect(await gateBlocks('other-skill', 'b')).toEqual([]);
});

// Criterion 2: the same holds when the changed binding is the manifest sha
// (#493's batch-lane sync), and --print-report drops the problem.
test('an accepted phase-A problem whose bound manifest changed admits dispatch and leaves the report', async () => {
  writeState('a', 0, ENTERED);
  const { problem, rewriteManifest } = checkerProblemBoundManifest('a');
  seedProblem(problem);
  acceptViaCli(problem);
  seedCompletedRecord('a');
  expect(runDecide('a').status).toBe('advanced');

  rewriteManifest();
  const afterClose = readHookState(true);
  expect(afterClose.triage_problems?.[problem.problem_id], 'the leaving phase\'s problem is deleted at close').toBeUndefined();
  expect(afterClose.residue_acceptances?.[problem.problem_id], 'its acceptance leaves with it').toBeUndefined();
  expect(await gateBlocks('other-skill', 'b')).toEqual([]);

  // An open phase-b control stays listed; the manifest-bound problem does
  // not.
  const open = checkerProblem('b', { id: 'f-open-b' });
  seedProblem(open, false);
  const report = runAcceptCli(['--print-report']);
  expect(report.status).toBe(0);
  const ids = (JSON.parse(report.stdout) as Array<{ problem_id: string }>).map((row) => row.problem_id);
  expect(ids).not.toContain(problem.problem_id);
  expect(ids).toContain(open.problem_id);
});

// Criterion 5: a cohort slot's shared entry admits an acceptance on the
// sibling's problem while the snapshot names the other member.
test('cohort slot: an acceptance on c2 admits while the snapshot names c1, then voids on re-entry', async () => {
  writeState('c1', 0, ENTERED, 'test-pr-cohort');
  const problem = checkerProblem('c2');
  seedProblem(problem);
  acceptViaCli(problem);

  expect(disposition(problem.problem_id)).toBe('accepted');
  expect(await gateBlocks('other-skill', 'c1')).toEqual([]);

  writeState('c1', 0, REENTERED, 'test-pr-cohort');
  expect(disposition(problem.problem_id)).toBe('void');
  expect(await gateBlocks('other-skill', 'c1')).not.toEqual([]);
});

// Criterion 6: when the current slot cannot be derived, a different-entry
// acceptance is void for every problem.
describe('underivable slot keeps the time-only void', () => {
  const caseSeed = (): string => {
    writeState('a', 0, ENTERED);
    const problem = checkerProblem('a');
    seedProblem(problem);
    acceptViaCli(problem);
    return problem.problem_id;
  };

  test('resolution unavailable (no blueprint mode)', () => {
    const id = caseSeed();
    fs.writeFileSync(statePath(), `---\nmode: direct\nphase_entered_at: ${REENTERED}\n---\n`);
    resetWorkspaceCache();
    expect(disposition(id)).toBe('void');
  });

  test('no current phase index', () => {
    const id = caseSeed();
    fs.writeFileSync(statePath(), [
      '---', 'mode: blueprint', 'blueprint: test-pr-ab', 'phase: a',
      `phase_entered_at: ${REENTERED}`, '---', ''
    ].join('\n'));
    resetWorkspaceCache();
    expect(disposition(id)).toBe('void');
  });

  test('indexed phase name differs from the snapshot phase', () => {
    const id = caseSeed();
    writeState('a', 1, REENTERED);
    expect(disposition(id)).toBe('void');
  });
});

// Criterion 4: a problem whose phase sits in the current slot keeps every
// freshness and rerun rule — including an already-completed cohort member.
// With c1 closed inside its slot and a changed bound build on c2's problem,
// an unrelated dispatch still blocks and a rerun of the complained skill in
// its own phase still admits.
test('a current-slot problem with a changed bound build still blocks; its own-skill rerun admits', async () => {
  writeState('c1', 0, ENTERED, 'test-pr-cohort');
  const { problem, rebuild } = checkerProblemBoundBuild('c2');
  seedProblem(problem, false);
  acceptViaCli(problem);

  rebuild();
  expect(disposition(problem.problem_id)).toBe('void');
  const blocked = (await gateBlocks('other-skill', 'c1')).join(';');
  expect(blocked).toContain('g1');

  // Rerun of the complained skill in its own phase is the legal recovery.
  expect(await gateBlocks(SKILL, 'c2')).toEqual([]);
});

// Criterion 4 (F1 case): an already-completed cohort member keeps its slot
// rules. c2 closes through the real cohort-waiting path — its member is
// recorded completed while the slot stays current — and its changed bound
// build still blocks an unrelated dispatch while its own-skill rerun admits.
test('a completed cohort member with a changed bound build still blocks; its own-skill rerun admits', async () => {
  writeState('c1', 0, ENTERED, 'test-pr-cohort');
  const { problem, rebuild } = checkerProblemBoundBuild('c2');
  seedProblem(problem, false);
  acceptViaCli(problem);
  seedCompletedRecord('c2', 'test-pr-cohort');

  // Real cohort path: c2's close records the member and waits on c1; the
  // slot (snapshot phase) stays current.
  const waiting = runDecide('c2');
  expect(waiting.status).toBe('cohort-waiting');
  expect(readHookState(true).cohort_tracker?.completed).toContain('c2');
  expect(readState().phase).toBe('c1');

  rebuild();
  expect(disposition(problem.problem_id)).toBe('void');
  expect((await gateBlocks('other-skill', 'c1')).join(';')).toContain('g1');
  expect(await gateBlocks(SKILL, 'c2')).toEqual([]);
});

// Criterion 6: a real final advance writes the checked completed tuple
// (phase: completed, index = phase count); every walk-phase residue then
// blocks nothing — dispatch, close and report all ignore it. Unresolved
// phase context keeps today's every-phase behaviour.
test('a completed walk makes walk-phase residue history; unresolved context keeps blocking', async () => {
  writeState('a', 0, ENTERED);
  const { problem, rebuild } = checkerProblemBoundBuild('a');
  seedProblem(problem, false);
  acceptViaCli(problem);
  seedCompletedRecord('a');

  expect(runDecide('a').status).toBe('advanced');
  seedCompletedRecord('b', 'test-pr-ab', Date.now() + 1000);
  const final = runDecide('b');
  expect(final.status).toBe('advanced');
  expect(readState().phase).toBe('completed');
  expect(readState().currentPhaseIndex).toBe(2);

  // The binding rots only after the walk is done, and the accepted legacy
  // problem plus an unaccepted walk-phase problem are seeded post-hoc (a
  // live walk leaves no walk-phase residue behind at close — the sweep
  // deletes it — so both are re-seeded to stand for completed-walk history).
  rebuild();
  seedProblem(problem, false);
  seedDirectAcceptance(problem);
  const open = checkerProblem('a', { id: 'f-open' });
  seedProblem(open, false);

  // Accepted-with-changed-binding and unaccepted walk-phase residue both
  // block nothing once the walk is completed.
  expect(disposition(problem.problem_id)).toBe('accepted');
  expect(await gateBlocks('other-skill', 'completed')).toEqual([]);
  const report = runAcceptCli(['--print-report']);
  expect(report.status).toBe(0);
  const ids = (JSON.parse(report.stdout) as Array<{ problem_id: string }>).map((row) => row.problem_id);
  expect(ids).not.toContain(problem.problem_id);
  expect(ids).not.toContain(open.problem_id);

  // With phase resolution unresolved (stale name/index tuple → no slot
  // shape), the same changed-binding acceptance blocks again, as today.
  writeState('b', 0);
  expect(disposition(problem.problem_id)).toBe('void');
  expect((await gateBlocks('other-skill', 'b')).join(';')).toContain('g1');
});

// Criterion 7: --print-report drops the accepted phase-A problem in B.
test('record-residue-acceptance --print-report no longer lists the accepted phase-A problem in B', () => {
  writeState('a', 0, ENTERED);
  const problem = checkerProblem('a');
  seedProblem(problem);
  // An open phase-B control stays listed in the next entry's report.
  const open = checkerProblem('b', { id: 'f2' });
  seedProblem(open, false);
  acceptViaCli(problem);
  seedCompletedRecord('a');
  const outcome = runDecide('a');
  expect(outcome.status).toBe('advanced');

  const report = runAcceptCli(['--print-report']);
  expect(report.status).toBe(0);
  const ids = (JSON.parse(report.stdout) as Array<{ problem_id: string }>).map((row) => row.problem_id);
  expect(ids).not.toContain(problem.problem_id);
  expect(ids).toContain(open.problem_id);
});
