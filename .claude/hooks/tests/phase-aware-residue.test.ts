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
  invalidateCache,
  mutateHookStateStrict,
  readHookState,
  resetState,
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
const {
  checkerProblemId,
  readResidueFreshness,
  residueDisposition
} = require('../infrastructure/residue-triage') as typeof import('../infrastructure/residue-triage');
const {
  decide
} = require('../../workflow/scripts/advance-phase') as typeof import('../../workflow/scripts/advance-phase');

const gateRule =
  require('../infrastructure/enforcement/rules/verification-gate-failure').default as
  (typeof import('../infrastructure/enforcement/rules/verification-gate-failure'))['default'];

const ACCEPT_CLI = path.join(SOURCE_ROOT, '.claude', 'workflow', 'scripts', 'record-residue-acceptance.ts');
const SKILL = 'test-pr-worker';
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

function readState() {
  return parseWorkspaceStateSnapshot(fs.readFileSync(statePath(), 'utf8'), statePath());
}

function setHookField(mutate: (state: any) => void): void {
  const p = path.join(orchestratorDir(), '.hook-state.json');
  if (!fs.existsSync(p)) fs.writeFileSync(p, '{}');
  const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
  mutate(raw);
  fs.writeFileSync(p, JSON.stringify(raw));
}

function checkerProblem(phase: string, opts: { binding?: boolean; id?: string } = {}): Record<string, any> {
  const finding = opts.id ?? 'f1';
  const problem: Record<string, any> = {
    problem_id: checkerProblemId('g1', finding, phase),
    kind: 'checker',
    location: `checker:g1:${finding}`,
    obligation: `gate g1 finding ${finding}`,
    phase,
    skill: SKILL,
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

function seedCompletedRecord(phase: string, blueprint = 'test-pr-ab'): void {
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
      opened_at: ENTERED + 1,
      completed_at: ENTERED + 2
    };
  });
}

function runAcceptCli(args: string[]): { status: number; stdout: string; stderr: string } {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT };
  const result = spawnSync('bun', [ACCEPT_CLI, ...args], { env, cwd: TEMP_ROOT, encoding: 'utf8', timeout: 60000 });
  return { status: result.status ?? -1, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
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
  return withLeaseLock(null, () =>
    withProgression((state: any, snapshot: any, content: string) =>
      decide({ from, manifest: null, gateHandoff: null }, state, snapshot, content)));
}

function gateBlocks(skillName = 'other-skill', phase = 'b'): string[] {
  const verdict = gateRule.run({
    tool: 'Skill', skillName, subagentType: null, taskPrompt: null,
    handoffPath: null, handoff: { phase }, skillPath: null, filePath: null,
    content: null, model: null, raw: {}
  } as never, { phase: 'pre' } as never);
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
  test('accepted checker problem in phase A does not block Skill dispatch in phase B', () => {
    writeState('a', 0, ENTERED);
    const problem = checkerProblem('a');
    seedProblem(problem);
    acceptViaCli(problem);
    seedCompletedRecord('a');

    const outcome = runDecide('a');
    expect(outcome.status).toBe('advanced');
    expect(readState().phase).toBe('b');

    expect(gateBlocks('other-skill', 'b')).toEqual([]);
  });
});

// Criterion 2: walking back into A at a new entry voids the acceptance.
test('re-entry into the accepted phase voids the acceptance again', () => {
  writeState('a', 0, ENTERED);
  const problem = checkerProblem('a');
  seedProblem(problem);
  acceptViaCli(problem);

  writeState('a', 0, REENTERED);
  expect(disposition(problem.problem_id)).toBe('void');
  expect(gateBlocks('other-skill', 'a')).not.toEqual([]);
});

// Criterion 3: an unaccepted phase-A problem still blocks in B.
test('an unaccepted checker problem from phase A still blocks Skill dispatch in phase B', () => {
  writeState('a', 0, ENTERED);
  seedProblem(checkerProblem('a'));
  seedCompletedRecord('a');
  const outcome = runDecide('a');
  expect(outcome.status).toBe('refused');

  // Move the walk to B directly; the unaccepted problem still blocks.
  writeState('b', 1);
  const blocks = gateBlocks('other-skill', 'b');
  expect(blocks.join(';')).toContain('g1');
});

// Criterion 4: changed bindings still void the accepted phase-A problem in B.
test('an accepted phase-A problem whose bound artifact changed still blocks in phase B', () => {
  writeState('a', 0, ENTERED);
  const problem = checkerProblem('a', { binding: true });
  seedProblem(problem);
  acceptViaCli(problem);
  seedCompletedRecord('a');

  const outcome = runDecide('a');
  expect(outcome.status).toBe('advanced');
  expect(readState().phase).toBe('b');

  fs.writeFileSync(path.join(TEMP_ROOT, 'bound.txt'), 'v2');
  expect(disposition(problem.problem_id)).toBe('void');
  const blocks = gateBlocks('other-skill', 'b');
  expect(blocks.join(';')).toContain('g1');
});

// Criterion 5: a cohort slot's shared entry admits an acceptance on the
// sibling's problem while the snapshot names the other member.
test('cohort slot: an acceptance on c2 admits while the snapshot names c1, then voids on re-entry', () => {
  writeState('c1', 0, ENTERED, 'test-pr-cohort');
  const problem = checkerProblem('c2');
  seedProblem(problem);
  acceptViaCli(problem);

  expect(disposition(problem.problem_id)).toBe('accepted');
  expect(gateBlocks('other-skill', 'c1')).toEqual([]);

  writeState('c1', 0, REENTERED, 'test-pr-cohort');
  expect(disposition(problem.problem_id)).toBe('void');
  expect(gateBlocks('other-skill', 'c1')).not.toEqual([]);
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
