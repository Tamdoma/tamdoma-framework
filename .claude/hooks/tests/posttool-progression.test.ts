/**
 * posttool-progression Test (phase-advance brief 4)
 *
 * - Check-first inside withProgression: a completion whose dispatched phase is
 *   not in the current slot, or whose opened_at is not strictly after
 *   phase_entered_at, is refused with zero side effects (no gate, no cohort
 *   mark, no advance, no Git signal).
 * - Blueprint state without a finite phase_entered_at stops with the
 *   reconcile-phase message and writes nothing.
 * - A completion refused under a stale phase tuple points at reconcile-phase.
 * - parallelizable and repairs_with phases return without advancing.
 * - A passing completion advances once and emits Git signals only after the
 *   validated transition.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { specPath } from '../infrastructure/paths';
import { readHookState } from '../infrastructure/hook-state';
import { processProgression } from '../posttool/posttool-core';
import type { EffectivePhasesResult, ParsedPhase, WorkspaceStateSnapshot } from '../infrastructure/phase-actor';

const BLUEPRINT = 'test-progression-bp';
const SKILL = 'test-progression-worker';

let project: TempProjectRoot;

beforeAll(() => {
  project = createTempProjectRoot('posttool-progression-');
});

afterAll(() => {
  project.cleanup();
});

beforeEach(() => {
  resetHookState();
  fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
});

function makePhase(name: string, overrides: Partial<ParsedPhase> = {}): ParsedPhase {
  return {
    name,
    skill: SKILL,
    checkpoint: false,
    actor: null,
    scope: null,
    parallelizable: false,
    parallel_with: null,
    ...overrides
  };
}

function phaseResolution(phases: ParsedPhase[]): EffectivePhasesResult {
  return { status: 'resolved', blueprint: BLUEPRINT, phases, selectionFingerprint: 'test' };
}

function writeBlueprintState(content: string): string {
  const statePath = specPath('orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, content, 'utf8');
  return statePath;
}

function standardState(phaseIndex: number, enteredAt: number | null): string {
  const phases = ['phase-a', 'phase-b', 'phase-c'];
  const entered = enteredAt === null ? '' : 'phase_entered_at: ' + enteredAt + '\n';
  return '---\nmode: blueprint\nblueprint: ' + BLUEPRINT + '\nworkflow_state: ready\nphase: ' + phases[phaseIndex] +
    '\ncurrent_phase_index: ' + phaseIndex + '\n' + entered + 'blueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n';
}

function snapshotFor(statePath: string, phaseIndex: number, enteredAt: number | null): WorkspaceStateSnapshot {
  const phases = ['phase-a', 'phase-b', 'phase-c'];
  return {
    path: statePath,
    mode: 'blueprint',
    workflowState: 'ready',
    blueprint: BLUEPRINT,
    phase: phases[phaseIndex],
    currentPhaseIndex: phaseIndex,
    phaseEnteredAt: enteredAt,
    blueprintBindings: {},
    selectedExtensionIds: []
  };
}

function stateField(key: string): string | null {
  const content = fs.readFileSync(specPath('orchestrator', 'state.md'), 'utf8');
  const match = content.match(new RegExp('^' + key + ': (.*)$', 'm'));
  return match ? match[1] : null;
}

function stepCommits(): string[] {
  return readHookState(true).step_commits ?? [];
}

describe('processProgression blueprint check-first', () => {
  const phases = [makePhase('phase-a'), makePhase('phase-b'), makePhase('phase-c')];

  function ctxFor(phaseIndex: number, openedAt: number | null, statePath: string, content: string) {
    return {
      skillName: SKILL,
      logPath: '.spec/testing/logs/' + SKILL + '/x.md',
      mode: 'blueprint' as const,
      blueprintName: BLUEPRINT,
      phaseName: phases[phaseIndex].name,
      phaseIndex,
      phaseResolution: phaseResolution(phases),
      phaseSnapshot: snapshotFor(statePath, 1, 1000),
      phaseStateContent: content,
      opened_at: openedAt,
      verificationDisposition: 'skip' as const
    };
  }

  test('stale completion for phase-a while current is phase-b changes nothing', () => {
    const content = standardState(1, 1000);
    const statePath = writeBlueprintState(content);

    processProgression(ctxFor(0, Date.now(), statePath, content));

    expect(stateField('current_phase_index')).toBe('1');
    expect(stateField('phase_entered_at')).toBe('1000');
    expect(fs.readFileSync(statePath, 'utf8')).toBe(content);
    expect(readHookState(true).checkpoint_gate).toBeUndefined();
    expect(readHookState(true).cohort_tracker).toBeUndefined();
    expect(stepCommits()).toEqual([]);
  });

  test('completion refused under a stale tuple points at reconcile-phase', () => {
    // state.md says phase-c but index 1 names phase-b: the tuple is stale.
    const content = '---\nmode: blueprint\nblueprint: ' + BLUEPRINT + '\nworkflow_state: ready\nphase: phase-c\ncurrent_phase_index: 1\nphase_entered_at: 1000\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n';
    const statePath = writeBlueprintState(content);
    const spy = spyOn(console, 'error');
    processProgression(ctxFor(0, Date.now(), statePath, content));
    const emitted = spy.mock.calls.map((call) => String(call[0])).join('\n');
    spy.mockRestore();
    expect(emitted).toContain('stale-phase-completion');
    expect(emitted).toContain('reconcile-phase');
    expect(fs.readFileSync(statePath, 'utf8')).toBe(content);
    expect(stepCommits()).toEqual([]);
  });

  test('completion matching a stale index preserves the saved phase and names reconcile', () => {
    const content = standardState(1, 1000).replace('phase: phase-b', 'phase: phase-a');
    const statePath = writeBlueprintState(content);
    const spy = spyOn(console, 'error');
    processProgression(ctxFor(1, 2000, statePath, content));
    const emitted = spy.mock.calls.map((call) => String(call[0])).join('\n');
    spy.mockRestore();

    expect(fs.readFileSync(statePath, 'utf8')).toBe(content);
    expect(readHookState(true).checkpoint_gate).toBeUndefined();
    expect(readHookState(true).cohort_tracker).toBeUndefined();
    expect(stepCommits()).toEqual([]);
    expect(emitted).toContain('reconcile-phase');
  });

  test('equal tick (opened_at == phase_entered_at) is refused with no effect', () => {
    const content = standardState(1, 5000);
    const statePath = writeBlueprintState(content);

    processProgression(ctxFor(1, 5000, statePath, content));

    expect(stateField('current_phase_index')).toBe('1');
    expect(fs.readFileSync(statePath, 'utf8')).toBe(content);
    expect(stepCommits()).toEqual([]);
  });

  test('null opened_at is refused with no effect', () => {
    const content = standardState(1, 1000);
    const statePath = writeBlueprintState(content);

    processProgression({ ...ctxFor(1, 2000, statePath, content), opened_at: null });

    expect(stateField('current_phase_index')).toBe('1');
    expect(fs.readFileSync(statePath, 'utf8')).toBe(content);
    expect(stepCommits()).toEqual([]);
  });

  test('blueprint state without finite phase_entered_at stops and writes nothing', () => {
    const content = standardState(1, null);
    const statePath = writeBlueprintState(content);

    processProgression(ctxFor(1, Date.now(), statePath, content));

    expect(fs.readFileSync(statePath, 'utf8')).toBe(content);
    expect(stepCommits()).toEqual([]);
  });

  test('current-phase completion opened after entry advances once', () => {
    const content = standardState(1, 1000);
    const statePath = writeBlueprintState(content);
    const before = Date.now();

    processProgression(ctxFor(1, before, statePath, content));

    expect(stateField('current_phase_index')).toBe('2');
    expect(stateField('phase')).toBe('phase-c');
    expect(Number(stateField('phase_entered_at'))).toBeGreaterThanOrEqual(before);
    expect(stepCommits()).toEqual([]);
  });

  test('advance moves only the root tuple past nested phase keys (progression-field-write)', () => {
    // A nested consumer map holding phase:/current_phase_index: above the
    // top-level tuple, plus an entry_phase decoy (brief #773 ordering).
    const nested = ['url_indexing_status:', '  phase: frozen', '  current_phase_index: 7'];
    const content = '---\nmode: blueprint\nblueprint: ' + BLUEPRINT + '\nworkflow_state: ready\n' +
      nested.join('\n') + '\nphase: phase-b\nentry_phase: phase-a\ncurrent_phase_index: 1\n' +
      'phase_entered_at: 1000\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n';
    const statePath = writeBlueprintState(content);
    const before = Date.now();

    processProgression(ctxFor(1, before, statePath, content));

    expect(stateField('current_phase_index')).toBe('2');
    expect(stateField('phase')).toBe('phase-c');
    expect(Number(stateField('phase_entered_at'))).toBeGreaterThanOrEqual(before);
    const after = fs.readFileSync(statePath, 'utf8');
    expect(after).toContain(nested.join('\n'));
    expect(after).toContain('entry_phase: phase-a');
    expect(stepCommits()).toEqual([]);
  });

  test('stale completion on a checkpoint phase arms no gate', () => {
    const checkpointPhases = [makePhase('phase-a'), makePhase('phase-b', { checkpoint: true }), makePhase('phase-c')];
    const content = standardState(1, 1000);
    const statePath = writeBlueprintState(content);

    processProgression({
      skillName: SKILL,
      logPath: '.spec/testing/logs/' + SKILL + '/x.md',
      mode: 'blueprint',
      blueprintName: BLUEPRINT,
      phaseName: 'phase-a',
      phaseIndex: 0,
      phaseResolution: phaseResolution(checkpointPhases),
      phaseSnapshot: snapshotFor(statePath, 1, 1000),
      phaseStateContent: content,
      opened_at: Date.now(),
      verificationDisposition: 'skip'
    });

    expect(readHookState(true).checkpoint_gate).toBeUndefined();
    expect(stateField('current_phase_index')).toBe('1');
    expect(stepCommits()).toEqual([]);
  });

  test('checkpoint phase on a passing check sets the gate and never advances', () => {
    const checkpointPhases = [makePhase('phase-a'), makePhase('phase-b', { checkpoint: true }), makePhase('phase-c')];
    const content = standardState(1, 1000);
    const statePath = writeBlueprintState(content);

    processProgression({
      skillName: SKILL,
      logPath: '.spec/testing/logs/' + SKILL + '/x.md',
      mode: 'blueprint',
      blueprintName: BLUEPRINT,
      phaseName: 'phase-b',
      phaseIndex: 1,
      phaseResolution: phaseResolution(checkpointPhases),
      phaseSnapshot: snapshotFor(statePath, 1, 1000),
      phaseStateContent: content,
      opened_at: Date.now(),
      verificationDisposition: 'skip'
    });

    const gate = readHookState(true).checkpoint_gate;
    expect(gate?.phase).toBe('phase-b');
    expect(gate?.status).toBe('awaiting_user');
    expect(stateField('current_phase_index')).toBe('1');
    expect(stepCommits()).toEqual([]);
  });

  test('parallelizable phase returns without advancing', () => {
    const parallelPhases = [makePhase('phase-a'), makePhase('phase-b', { parallelizable: true }), makePhase('phase-c')];
    const content = standardState(1, 1000);
    const statePath = writeBlueprintState(content);

    processProgression({
      skillName: SKILL,
      logPath: '.spec/testing/logs/' + SKILL + '/x.md',
      mode: 'blueprint',
      blueprintName: BLUEPRINT,
      phaseName: 'phase-b',
      phaseIndex: 1,
      phaseResolution: phaseResolution(parallelPhases),
      phaseSnapshot: snapshotFor(statePath, 1, 1000),
      phaseStateContent: content,
      opened_at: Date.now(),
      verificationDisposition: 'skip'
    });

    expect(stateField('current_phase_index')).toBe('1');
    expect(stepCommits()).toEqual([]);
  });

  test('repairs_with phase returns without advancing', () => {
    const repairPhases = [makePhase('phase-a'), makePhase('phase-b', { repairs_with: 'meta-repair-batch' }), makePhase('phase-c')];
    const content = standardState(1, 1000);
    const statePath = writeBlueprintState(content);

    processProgression({
      skillName: SKILL,
      logPath: '.spec/testing/logs/' + SKILL + '/x.md',
      mode: 'blueprint',
      blueprintName: BLUEPRINT,
      phaseName: 'phase-b',
      phaseIndex: 1,
      phaseResolution: phaseResolution(repairPhases),
      phaseSnapshot: snapshotFor(statePath, 1, 1000),
      phaseStateContent: content,
      opened_at: Date.now(),
      verificationDisposition: 'skip'
    });

    expect(stateField('current_phase_index')).toBe('1');
    expect(stepCommits()).toEqual([]);
  });

  test('repairs_with phase completing under the batch skill never advances either (repair-skill-admission)', () => {
    const repairPhases = [makePhase('phase-a'), makePhase('phase-b', { repairs_with: 'meta-repair-batch' }), makePhase('phase-c')];
    const content = standardState(1, 1000);
    const statePath = writeBlueprintState(content);

    processProgression({
      skillName: 'meta-repair-batch',
      logPath: '.spec/testing/logs/meta-repair-batch/2026-11-12-x.md',
      mode: 'blueprint',
      blueprintName: BLUEPRINT,
      phaseName: 'phase-b',
      phaseIndex: 1,
      phaseResolution: phaseResolution(repairPhases),
      phaseSnapshot: snapshotFor(statePath, 1, 1000),
      phaseStateContent: content,
      opened_at: Date.now(),
      verificationDisposition: 'skip'
    });

    expect(fs.readFileSync(statePath, 'utf8'), 'gate-phase completion under the repair skill rewrites no state').toBe(content);
    expect(stateField('current_phase_index'), 'gate-phase advance stays operator-owned even for the repairs_with skill').toBe('1');
    expect(readHookState(true).checkpoint_gate, 'no gate is armed under the repair skill').toBeUndefined();
    expect(readHookState(true).cohort_tracker, 'no cohort mark under the repair skill').toBeUndefined();
    expect(stepCommits()).toEqual([]);
  });

  // Criterion 8: site-client-review is a checkpoint+repairs_with phase and
  // posttool-core arms checkpoint before the repairs_with return, so a repair
  // completion must leave checkpoint state and saved bytes untouched.
  test('checkpoint+repairs_with gate completing under the batch skill arms no gate and changes no state (repair-skill-admission)', () => {
    const gatePhases = [
      makePhase('phase-a'),
      makePhase('phase-b', { skill: 'dev-lens-connector', checkpoint: true, repairs_with: 'dev-assemble-batch' }),
      makePhase('phase-c')
    ];
    const content = standardState(1, 1000);
    const statePath = writeBlueprintState(content);

    processProgression({
      skillName: 'dev-assemble-batch',
      logPath: '.spec/testing/logs/dev-assemble-batch/2026-11-12-x.md',
      mode: 'blueprint',
      blueprintName: BLUEPRINT,
      phaseName: 'phase-b',
      phaseIndex: 1,
      phaseResolution: phaseResolution(gatePhases),
      phaseSnapshot: snapshotFor(statePath, 1, 1000),
      phaseStateContent: content,
      opened_at: Date.now(),
      verificationDisposition: 'skip'
    });

    expect(fs.readFileSync(statePath, 'utf8'), 'checkpoint gate completion under the repair skill rewrites no state').toBe(content);
    expect(stateField('current_phase_index'), 'checkpoint gate phase index is unchanged').toBe('1');
    expect(readHookState(true).checkpoint_gate, 'repair completion arms no checkpoint gate').toBeUndefined();
    expect(readHookState(true).cohort_tracker, 'repair completion writes no cohort mark').toBeUndefined();
    expect(stepCommits()).toEqual([]);
  });
});
