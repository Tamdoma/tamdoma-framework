import { test, expect, afterAll } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Signal-origin coverage (excluded-worker-stop U3, criteria 5-7):
 * excluded-only HALT/verification/effort/deferred signals retire, selected,
 * shared, mixed, and unknown-origin signals keep blocking, and a concurrent
 * signal lands exactly once, retired or blocking, never lost.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'retirement-signals-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const SELECT_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/select-mockup.ts');

const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths');
const { resetWorkspaceCache, setTestSpecRoot } = require('../infrastructure/paths');
const {
  invalidateCache,
  readHookState,
  setPendingHalt,
  setPendingVerificationGate,
  setEffortFailure,
  putDeferredProgression,
  buildSignalOrigin,
  signalOriginRetired
} = require('../infrastructure/hook-state');
const { readRetiredPathSet } = require('../../skills/_shared/scripts/active-set');
const { pendingRefusals } = require('../../workflow/scripts/advance-phase');
const { writeFailure } = require('../scripts/effort-evidence-reconcile');

const WS = 'website';
const WS_STATE = path.join(TEST_SPEC_ROOT, 'workspaces', WS, 'orchestrator', 'state.md');
const MOCKUPS_REL = '.spec/workspaces/' + WS + '/deliverables/design/mockups/fixture-site';
const MOCKUPS_DIR = path.join(TEST_SPEC_ROOT, 'workspaces', WS, 'deliverables', 'design', 'mockups', 'fixture-site');
const HANDOFFS_DIR = path.join(TEST_SPEC_ROOT, 'workspaces', WS, 'orchestrator', 'handoffs');
const HOOK_STATE = path.join(TEST_SPEC_ROOT, 'workspaces', WS, 'orchestrator', '.hook-state.json');

const RETIRED_A = MOCKUPS_REL + '/variant-a.html';

function childEnvFor(root: string): NodeJS.ProcessEnv {
  return {
    ...process.env,
    CLAUDE_PROJECT_DIR: root,
    TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec'),
    TAMDOMA_TEST_MODE: 'true'
  };
}

function writeHandoff(dir: string, name: string, items: Array<{ unit_id: string; output_path: string }>): string {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), JSON.stringify({
    $schema: 'handoff-v1',
    id: 'sig-' + name,
    mode: 'direct',
    skill: 'test-sig',
    inputs: {},
    outputs: { log_path: '.spec/workspaces/' + WS + '/logs/testing/test-sig/' + name + '.md' },
    work: { items },
    user_confirmation: { proceed: true }
  }, null, 2) + '\n');
  return '.spec/workspaces/' + WS + '/orchestrator/handoffs/' + name;
}

function seedRoot(root: string, withSelection: boolean): { handoffA: string; handoffB: string; handoffMixed: string; handoffShared: string } {
  const spec = path.join(root, '.spec');
  fs.mkdirSync(path.join(spec, 'orchestrator'), { recursive: true });
  fs.mkdirSync(path.join(spec, 'workspaces', WS, 'orchestrator'), { recursive: true });
  fs.writeFileSync(path.join(spec, 'config.md'), '---\nmode: direct\nstarted: null\n---\n# Project Configuration\n');
  fs.writeFileSync(path.join(spec, 'orchestrator', 'state.md'), '---\nworkspace: website\n---\n');
  const selectionFields = withSelection
    ? [
      'selected_artifact_path: "' + MOCKUPS_REL + '/variant-b.html"',
      'selected_artifact_hash: "abc"',
      'selection_log: [{words: "take B", date: "2026-10-08T00:00:00.000Z", source: "planned"}]',
      'retired_designs:',
      '  - {"path": "' + RETIRED_A + '", "retired_at": "2026-10-08T00:00:00.000Z"}'
    ]
    : ['selected_artifact_path: null', 'selected_artifact_hash: null', 'selection_log: []'];
  fs.writeFileSync(path.join(spec, 'workspaces', WS, 'orchestrator', 'state.md'), [
    '---', 'mode: blueprint', 'blueprint: local-business-website', 'phase: mockups',
    'workflow_state: phase_active', ...selectionFields, '---', '# state', ''
  ].join('\n'));
  const mockups = path.join(spec, 'workspaces', WS, 'deliverables', 'design', 'mockups', 'fixture-site');
  fs.mkdirSync(mockups, { recursive: true });
  for (const name of ['variant-a.html', 'variant-b.html']) {
    fs.writeFileSync(path.join(mockups, name), '<html><body>' + name + '</body></html>');
  }
  fs.writeFileSync(path.join(mockups, '_variant-assignments.yaml'), 'variants:\n  - id: a\n    path: variant-a.html\n  - id: b\n    path: variant-b.html\n');
  const handoffs = path.join(spec, 'workspaces', WS, 'orchestrator', 'handoffs');
  const handoffA = writeHandoff(handoffs, 'run-a.json', [{ unit_id: 'u-a', output_path: RETIRED_A }]);
  const handoffB = writeHandoff(handoffs, 'run-b.json', [{ unit_id: 'u-b', output_path: MOCKUPS_REL + '/variant-b.html' }]);
  const handoffMixed = writeHandoff(handoffs, 'run-mixed.json', [
    { unit_id: 'u-a', output_path: RETIRED_A },
    { unit_id: 'u-b', output_path: MOCKUPS_REL + '/variant-b.html' }
  ]);
  const handoffShared = writeHandoff(handoffs, 'run-shared.json', [{ unit_id: 'u-s', output_path: '.spec/shared/report.md' }]);
  return { handoffA, handoffB, handoffMixed, handoffShared };
}

function useRoot(root: string): void {
  process.env.CLAUDE_PROJECT_DIR = root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(root, '.spec');
  setTestSpecRoot(path.join(root, '.spec'));
  resetRepoRootCache();
  resetWorkspaceCache();
  invalidateCache();
}

function resetHookState(): void {
  fs.writeFileSync(HOOK_STATE, JSON.stringify({}, null, 2));
  invalidateCache();
}

function retiredCheck(origin: { dispatch_id: string; unit_id: string } | null): (() => boolean) | undefined {
  if (origin === null) return undefined;
  return () => signalOriginRetired(origin, readRetiredPathSet());
}

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

test('excluded-only HALT retires; selected, mixed, shared, unknown keep blocking', () => {
  const { handoffA, handoffB, handoffMixed, handoffShared } = seedRoot(TEMP_ROOT, true);
  useRoot(TEMP_ROOT);

  resetHookState();
  const originA = buildSignalOrigin(null, null, handoffA);
  expect(originA).toEqual({ dispatch_id: handoffA, unit_id: '' });
  setPendingHalt({ skill: 'test-sig', missingInputs: ['x'], reason: 'need x', origin: originA, isRetired: retiredCheck(originA) });
  let state = readHookState(true);
  expect(state.pending_halt).toBeUndefined();
  expect(state.retired_signals?.length).toBe(1);
  expect(state.retired_signals[0].kind).toBe('halt');
  expect(state.retired_signals[0].origin).toEqual(originA);

  for (const [name, handoff] of [['selected', handoffB], ['mixed', handoffMixed], ['shared', handoffShared]] as const) {
    resetHookState();
    const origin = buildSignalOrigin(null, null, handoff);
    setPendingHalt({ skill: 'test-sig', missingInputs: ['x'], reason: 'need x ' + name, origin, isRetired: retiredCheck(origin) });
    state = readHookState(true);
    expect(state.pending_halt?.reason).toBe('need x ' + name);
    expect(state.pending_halt?.origin).toEqual(origin);
    expect(state.retired_signals ?? []).toEqual([]);
    expect(pendingRefusals(state, 'mockups', { enteredAt: Date.now() }).some((entry: string) => entry.includes('pending_halt'))).toBe(true);
  }

  resetHookState();
  setPendingHalt({ skill: 'test-sig', missingInputs: ['x'], reason: 'no origin' });
  state = readHookState(true);
  expect(state.pending_halt?.reason).toBe('no origin');
  expect(pendingRefusals(state, 'mockups', { enteredAt: Date.now() }).some((entry: string) => entry.includes('pending_halt'))).toBe(true);
});

test('verification gates retire excluded-only and block the rest', () => {
  const { handoffA, handoffB } = seedRoot(TEMP_ROOT, true);
  useRoot(TEMP_ROOT);

  resetHookState();
  const originA = buildSignalOrigin(null, null, handoffA);
  setPendingVerificationGate({
    skill: 'test-sig', gateId: 'g1', script: 's.sh', phase: 'mockups', output: 'o',
    origin: originA, isRetired: retiredCheck(originA)
  });
  let state = readHookState(true);
  expect(state.pending_verification_gates ?? {}).toEqual({});
  expect(state.retired_signals?.length).toBe(1);
  expect(state.retired_signals[0].kind).toBe('verification');

  resetHookState();
  const originB = buildSignalOrigin(null, null, handoffB);
  setPendingVerificationGate({
    skill: 'test-sig', gateId: 'g1', script: 's.sh', phase: 'mockups', output: 'o',
    origin: originB, isRetired: retiredCheck(originB)
  });
  state = readHookState(true);
  const kept = Object.values(state.pending_verification_gates ?? {});
  expect(kept.map((gate: { gateId: string }) => gate.gateId)).toEqual(['g1']);
  expect(kept[0].origin).toEqual(originB);
  expect(pendingRefusals(state, 'mockups', { enteredAt: Date.now() }).some((entry: string) => entry.includes('pending_verification_gate'))).toBe(true);
});

test('effort and deferred writers retire excluded-only inside the mutation', () => {
  const { handoffA, handoffB } = seedRoot(TEMP_ROOT, true);
  useRoot(TEMP_ROOT);

  resetHookState();
  writeFailure('d-excluded', 'test-sig', handoffA, { status: 'mismatch', record_id: 'r1' });
  let state = readHookState(true);
  expect(state.effort_failures ?? {}).toEqual({});
  expect(state.retired_signals?.length).toBe(1);
  expect(state.retired_signals[0].kind).toBe('effort');

  resetHookState();
  writeFailure('d-selected', 'test-sig', handoffB, { status: 'mismatch', record_id: 'r2' });
  state = readHookState(true);
  expect(state.effort_failures?.['d-selected']?.record_id).toBe('r2');
  expect(state.retired_signals ?? []).toEqual([]);

  resetHookState();
  const originA = buildSignalOrigin(null, null, handoffA);
  putDeferredProgression('d-excluded', { skillName: 'test-sig', logPath: 'l', handoff_path: handoffA, opened_at: 1 }, { origin: originA, isRetired: retiredCheck(originA) });
  state = readHookState(true);
  expect(state.deferred_progressions ?? {}).toEqual({});
  expect(state.retired_signals?.length).toBe(1);
  expect(state.retired_signals[0].kind).toBe('deferred');

  resetHookState();
  const originB = buildSignalOrigin(null, null, handoffB);
  putDeferredProgression('d-selected', { skillName: 'test-sig', logPath: 'l', handoff_path: handoffB, opened_at: 1 }, { origin: originB, isRetired: retiredCheck(originB) });
  state = readHookState(true);
  expect(state.deferred_progressions?.['d-selected']?.skillName).toBe('test-sig');
  expect(state.retired_signals ?? []).toEqual([]);
});

test('retired signals read as retired, never accepted or passed', () => {
  seedRoot(TEMP_ROOT, true);
  useRoot(TEMP_ROOT);
  resetHookState();
  const state = readHookState(true);
  expect(state.retired_signals ?? []).toEqual([]);
  const raw = fs.readFileSync(HOOK_STATE, 'utf8');
  expect(raw).not.toMatch(/accepted|passed/);
});

test('selection migrates pre-existing excluded-only signals to retired', () => {
  const root = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'retirement-migrate-'));
  try {
    const { handoffA, handoffB } = seedRoot(root, false);
    useRoot(root);
    const statePath = path.join(root, '.spec', 'workspaces', WS, 'orchestrator', '.hook-state.json');
    fs.writeFileSync(statePath, JSON.stringify({}, null, 2));
    invalidateCache();
    const originA = buildSignalOrigin(null, null, handoffA);
    const originB = buildSignalOrigin(null, null, handoffB);
    setPendingHalt({ skill: 'test-sig', missingInputs: ['x'], reason: 'pre-a', origin: originA });
    setPendingVerificationGate({ skill: 'test-sig', gateId: 'g', script: 's', phase: 'mockups', output: 'o', origin: originB });
    const selected = spawnSync('bun', [SELECT_CLI, 'select', 'variant-b.html', '--words', 'take B', '--variants-dir',
      path.join(root, '.spec', 'workspaces', WS, 'deliverables', 'design', 'mockups', 'fixture-site')], {
      env: childEnvFor(root), cwd: root, encoding: 'utf8', timeout: 30000
    });
    expect(selected.status, 'select stderr=' + selected.stderr).toBe(0);
    const state = readHookState(true);
    expect(state.pending_halt).toBeUndefined();
    expect(Object.values(state.pending_verification_gates ?? {}).map((gate: { gateId: string }) => gate.gateId)).toEqual(['g']);
    expect(state.retired_signals?.length).toBe(1);
    expect(state.retired_signals[0].kind).toBe('halt');
    expect(state.retired_signals[0].origin).toEqual(originA);
  } finally {
    useRoot(TEMP_ROOT);
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('selection migration drops retired findings\' triage problems without acceptance', () => {
  const root = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'retirement-triage-'));
  try {
    const { handoffA } = seedRoot(root, false);
    useRoot(root);
    const statePath = path.join(root, '.spec', 'workspaces', WS, 'orchestrator', '.hook-state.json');
    fs.writeFileSync(statePath, JSON.stringify({}, null, 2));
    invalidateCache();
    const originA = buildSignalOrigin(null, null, handoffA);
    setPendingVerificationGate({ skill: 'test-sig', gateId: 'g', script: 's', phase: 'mockups', output: 'o', origin: originA });
    const { buildTriageProblems, saveTriageProblems } = require('../infrastructure/residue-triage') as typeof import('../infrastructure/residue-triage');
    saveTriageProblems(buildTriageProblems({
      leftovers: [],
      gateFindings: [{
        gateId: 'g', finding_id: 'default', location: 'checker:g:default',
        obligation: 'mockups', effect: 'e', evidence: 'o', uncertainty: '', evidence_revision: 'default'
      }],
      unrunChecks: [],
      hardBreaks: []
    }, { phase: 'mockups' }));
    const selected = spawnSync('bun', [SELECT_CLI, 'select', 'variant-b.html', '--words', 'take B', '--variants-dir',
      path.join(root, '.spec', 'workspaces', WS, 'deliverables', 'design', 'mockups', 'fixture-site')], {
      env: childEnvFor(root), cwd: root, encoding: 'utf8', timeout: 30000
    });
    expect(selected.status, 'select stderr=' + selected.stderr).toBe(0);
    const state = readHookState(true);
    expect(state.pending_verification_gates ?? {}).toEqual({});
    expect(state.triage_problems ?? {}).toEqual({});
    expect(state.residue_acceptances ?? {}).toEqual({});
    expect(state.retired_signals?.map((signal: { kind: string }) => signal.kind)).toEqual(['verification']);
    expect(pendingRefusals(state, 'mockups', { enteredAt: Date.now() })).toEqual([]);
  } finally {
    useRoot(TEMP_ROOT);
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('concurrent signal lands exactly once, retired or blocking', async () => {
  for (let iter = 0; iter < 6; iter++) {
    const root = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'retirement-race-'));
    try {
      const { handoffA } = seedRoot(root, false);
      const setterPath = path.join(root, 'setter.ts');
      fs.writeFileSync(setterPath, `
const { setPendingHalt, buildSignalOrigin, signalOriginRetired } = require(${JSON.stringify(SOURCE_ROOT + '/.claude/hooks/infrastructure/hook-state.ts')});
const { readRetiredPathSet } = require(${JSON.stringify(SOURCE_ROOT + '/.claude/skills/_shared/scripts/active-set.ts')});
const origin = buildSignalOrigin(null, null, ${JSON.stringify(handoffA)});
setPendingHalt({ skill: 'test-sig', missingInputs: ['x'], reason: 'race', origin, isRetired: () => signalOriginRetired(origin, readRetiredPathSet()) });
`);
      const env = childEnvFor(root);
      const mockups = path.join(root, '.spec', 'workspaces', WS, 'deliverables', 'design', 'mockups', 'fixture-site');
      const setter = Bun.spawn(['bun', setterPath], { env: env as Record<string, string>, cwd: root });
      const select = Bun.spawn(['bun', SELECT_CLI, 'select', 'variant-b.html', '--words', 'take B', '--variants-dir', mockups], { env: env as Record<string, string>, cwd: root });
      const [setterCode, selectCode] = await Promise.all([setter.exited, select.exited]);
      expect(setterCode).toBe(0);
      expect(selectCode).toBe(0);
      const state = JSON.parse(fs.readFileSync(path.join(root, '.spec', 'workspaces', WS, 'orchestrator', '.hook-state.json'), 'utf8'));
      const pending = state.pending_halt !== undefined ? 1 : 0;
      const retired = (state.retired_signals ?? []).length;
      expect(pending + retired, `iter ${iter}: pending=${pending} retired=${retired}`).toBe(1);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }
}, { timeout: 120000 });

test('halt runbook names the retirement case', () => {
  const halt = fs.readFileSync(path.join(SOURCE_ROOT, '.claude/workflow/orchestrator/halt.md'), 'utf8');
  expect(halt).toContain('retir');
});
