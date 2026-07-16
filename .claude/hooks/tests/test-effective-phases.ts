#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import {
  composeEffectivePhases,
  parseAllSelectablePhases,
  parseBlueprintPhases,
  getActivePhaseSkill,
  getCurrentPhaseActor,
  invalidatePhaseSkillCache,
  parseWorkspaceStateSnapshot,
  type BlueprintExtensionPoint,
  type ParsedPhase
} from '../infrastructure/phase-actor';
import type { ExtensionDefinition, ExtensionRegistryResult } from '../infrastructure/extension-registry';
import { test, finish } from './harness/test-harness';
import { assert } from './harness/asserts';
import { draft } from '../infrastructure/handoff-resolver';
import { validateHandoffSchema } from '../validation/validate-handoff-schema';
import { validateParallelExecution } from '../validation/validate-parallel-execution';
import { validatePhaseSequence } from '../validation/validate-phase-sequence';

const ROOT_STATE_PATH = path.join(process.cwd(), '.spec', 'orchestrator', 'state.md');
const WORKSPACE_STATE_PATH = path.join(process.cwd(), '.spec', 'workspaces', 'global', 'orchestrator', 'state.md');
const HOOK_STATE_PATH = path.join(process.cwd(), '.spec', 'workspaces', 'global', 'orchestrator', '.hook-state.json');
const originalRootState = fs.existsSync(ROOT_STATE_PATH) ? fs.readFileSync(ROOT_STATE_PATH, 'utf8') : null;
const originalWorkspaceState = fs.existsSync(WORKSPACE_STATE_PATH) ? fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8') : null;
const originalHookState = fs.existsSync(HOOK_STATE_PATH) ? fs.readFileSync(HOOK_STATE_PATH, 'utf8') : null;

function resetCaches(): void {
  const pathsModule = require('../infrastructure/paths') as { resetWorkspaceCache: () => void };
  pathsModule.resetWorkspaceCache();
  invalidatePhaseSkillCache();
}

function activateFixtureState(phase: string, phaseIndex: number, selectedExtensionIds: string[]): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(ROOT_STATE_PATH, `---
workspace: global
---
`, 'utf8');
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(WORKSPACE_STATE_PATH, `---
mode: blueprint
blueprint: global/fixture-extension-proof
phase: ${phase}
current_phase_index: ${phaseIndex}
selected_extension_ids: [${selectedExtensionIds.join(', ')}]
---
`, 'utf8');
  resetCaches();
}

function restoreFile(filePath: string, content: string | null): void {
  if (content === null) {
    fs.rmSync(filePath, { force: true });
  } else {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content, 'utf8');
  }
}

const baseline: ParsedPhase[] = [
  { name: 'setup', skill: 'manual', checkpoint: false, actor: null, scope: null, parallelizable: false, parallel_with: null },
  { name: 'finish', skill: 'test-verify', checkpoint: false, actor: null, scope: null, parallelizable: false, parallel_with: null }
];
const points: BlueprintExtensionPoint[] = [{ afterPhase: 'setup', extensionIds: ['alpha', 'beta'] }];

function extension(id: string, phaseNames: string[]): ExtensionDefinition {
  return {
    id,
    directoryPath: `.claude/extensions/${id}`,
    manifestPath: `.claude/extensions/${id}/extension.yaml`,
    docPath: `.claude/extensions/${id}/extension.md`,
    manifest: {
      id,
      version: '1.0.0',
      description: `${id} fixture`,
      activation_mode: 'insert-or-skip',
      nesting: 'forbidden',
      phases: phaseNames.map((name) => ({ name, skill: 'TEST-VERIFY', checkpoint: false })),
      contributions: []
    }
  };
}

const registry: ExtensionRegistryResult = {
  extensions: [extension('alpha', ['alpha-one', 'alpha-two']), extension('beta', ['beta-one'])],
  findings: []
};

test('empty selection returns the baseline phase values unchanged', () => {
  const result = composeEffectivePhases({
    blueprint: 'fixture',
    baselinePhases: baseline,
    extensionPoints: points,
    selectedExtensionIds: [],
    registry
  });
  assert(result.status === 'resolved', `expected resolved, got ${JSON.stringify(result)}`);
  assert(JSON.stringify(result.phases) === JSON.stringify(baseline), 'empty selection must preserve baseline values and order');
});

test('attach allowlist order beats workspace selection order', () => {
  const result = composeEffectivePhases({
    blueprint: 'fixture',
    baselinePhases: baseline,
    extensionPoints: points,
    selectedExtensionIds: ['beta', 'alpha'],
    registry
  });
  assert(result.status === 'resolved', `expected resolved, got ${JSON.stringify(result)}`);
  assert(
    result.phases.map((phase) => phase.name).join(',') === 'setup,alpha-one,alpha-two,beta-one,finish',
    `unexpected effective order: ${result.phases.map((phase) => phase.name).join(',')}`
  );
  assert(result.phases[1].skill === 'test-verify', 'extension phase must use baseline skill normalization');
});

test('all invalid selected ids accumulate in selected-id order', () => {
  const invalidRegistry: ExtensionRegistryResult = {
    extensions: [],
    findings: [{
      extension_id: 'alpha',
      file: '.claude/extensions/alpha/extension.yaml',
      field: 'phases',
      reason: 'required field is missing'
    }]
  };
  const result = composeEffectivePhases({
    blueprint: 'fixture',
    baselinePhases: baseline,
    extensionPoints: points,
    selectedExtensionIds: ['not-offered', 'alpha', 'beta'],
    registry: invalidRegistry
  });
  assert(result.status === 'invalid-selection', `expected invalid selection, got ${JSON.stringify(result)}`);
  assert(
    result.failures.map((failure) => `${failure.extensionId}:${failure.reason}`).join(',') ===
      'not-offered:not-offered,alpha:invalid-manifest,beta:not-in-registry',
    `unexpected failures: ${JSON.stringify(result.failures)}`
  );
  assert(result.failures[1].findings[0].field === 'phases', 'registry findings must be carried verbatim');
});

test('workspace state parser reads YAML selected_extension_ids', () => {
  const snapshot = parseWorkspaceStateSnapshot(`---
mode: blueprint
blueprint: fixture-extension-proof
phase: fixture-evidence-capture
current_phase_index: 1
selected_extension_ids:
  - fixture-extension-proof
---
`, '.spec/workspaces/global/orchestrator/state.md');
  assert(snapshot?.selectedExtensionIds[0] === 'fixture-extension-proof', `unexpected snapshot: ${JSON.stringify(snapshot)}`);
});

test('live fixture parses extension points and normalizes enriched inserted phases', () => {
  const baselineFixture = parseBlueprintPhases('global/fixture-extension-proof');
  const result = parseAllSelectablePhases('global/fixture-extension-proof');
  assert(baselineFixture !== null, 'fixture baseline must parse');
  assert(result.status === 'resolved', `expected fixture resolution, got ${JSON.stringify(result)}`);
  assert(result.phases.length === baselineFixture.length + 2, 'fixture selection must insert both manifest phases');
  const capture = result.phases.find((phase) => phase.name === 'fixture-evidence-capture');
  const review = result.phases.find((phase) => phase.name === 'fixture-evidence-review');
  assert(capture?.scope === 'fixture-evidence', `expected inserted scope, got ${JSON.stringify(capture)}`);
  assert(capture?.inputs?.fixture_source_path === 'fixture-extension-proof/source.md', 'expected inserted phase input');
  assert(review?.checkpoint === true, 'expected inserted checkpoint phase');
});

test('inserted phase dispatches by name and direct scope through canonical runtime lanes', () => {
  activateFixtureState('fixture-evidence-capture', 1, ['fixture-extension-proof']);
  const actorResolution = getCurrentPhaseActor();
  const skillResolution = getActivePhaseSkill();
  const scopeResult = validatePhaseSequence({ skillName: 'test-verify', scope: 'fixture-evidence' });
  assert(actorResolution.status === 'resolved' && actorResolution.value?.phase === 'fixture-evidence-capture', 'actor lookup must see inserted phase');
  assert(skillResolution.status === 'resolved' && skillResolution.value?.phase === 'fixture-evidence-capture', 'skill lookup must see inserted phase');
  assert(scopeResult.allowed, `inserted direct scope should resolve: ${scopeResult.message}`);
});

test('inserted phase inputs and continuity flow through handoff drafting and validation', () => {
  activateFixtureState('fixture-evidence-capture', 1, ['fixture-extension-proof']);
  const report = draft({
    skillName: 'test-verify',
    mode: 'blueprint',
    blueprint: 'global/fixture-extension-proof',
    phase: 'fixture-evidence-capture',
    manifest: null,
    fileExists: () => true,
    loadInvariants: () => []
  });
  assert(
    report.draft_handoff.inputs?.fixture_source_path === 'fixture-extension-proof/source.md',
    `inserted inputs missing from draft: ${JSON.stringify(report.draft_handoff)}`
  );

  const validation = validateHandoffSchema({
    $schema: 'handoff-v1',
    skill: 'test-verify',
    mode: 'blueprint',
    blueprint: 'global/fixture-extension-proof',
    phase: 'fixture-evidence-capture',
    scope: 'fixture-evidence',
    subroutines: ['verify/render-coverage'],
    inputs: {
      fixture_source_path: 'fixture-extension-proof/source.md',
      phase_handoff_path: '.spec/workspaces/global/orchestrator/handoffs/fixture-evidence-capture.json'
    },
    outputs: {
      log_path: '.spec/testing/logs/test-verify/fixture-evidence-capture.md'
    },
    user_confirmation: { proceed: true }
  }, 'test-verify');
  const continuityErrors = validation.errors.filter((error) =>
    error.includes('phase-not-in-blueprint') ||
    error.includes('phase-subroutines-not-carried') ||
    error.includes('subroutines[0] mismatch')
  );
  assert(continuityErrors.length === 0, `inserted phase continuity failed: ${JSON.stringify(continuityErrors)}`);
});

test('invalid selection blocks phase validation, handoff validation, drafting, and parallel inference', () => {
  activateFixtureState('fixture-setup', 0, ['not-offered']);
  const phaseResult = validatePhaseSequence({ skillName: 'manual', phaseName: 'fixture-setup' });
  assert(!phaseResult.allowed && phaseResult.message.includes('Invalid extension selection'), 'phase validator must block invalid selection');

  const handoffResult = validateHandoffSchema({
    $schema: 'handoff-v1',
    skill: 'test-verify',
    mode: 'blueprint',
    blueprint: 'global/fixture-extension-proof',
    phase: 'fixture-setup',
    inputs: {},
    outputs: { log_path: '.spec/testing/logs/test-verify/fixture-setup.md' },
    user_confirmation: { proceed: true }
  }, 'test-verify');
  assert(handoffResult.errors.some((error) => error.includes('handoff-invalid: Invalid extension selection')), 'handoff validator must block invalid selection');

  let draftError = '';
  try {
    draft({
      skillName: 'test-verify',
      mode: 'blueprint',
      blueprint: 'global/fixture-extension-proof',
      phase: 'fixture-setup',
      manifest: null,
      fileExists: () => true,
      loadInvariants: () => []
    });
  } catch (error) {
    draftError = (error as Error).message;
  }
  assert(draftError.includes('Invalid extension selection'), `handoff drafting must stop: ${draftError}`);

  const parallelResult = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/design-create-components/SKILL.md',
    skillName: 'design-create-components',
    workItems: ['fixture'],
    handoffInputs: {},
    blueprint: 'global/fixture-extension-proof',
    phase: 'fixture-setup'
  });
  assert(!parallelResult.allowed && parallelResult.message?.includes('extension-selection-invalid') === true, 'parallel inference must block invalid selection');
});

test('phase skill cache fingerprints ordered extension selection', () => {
  activateFixtureState('fixture-final-check', 1, []);
  const baselineSkill = getActivePhaseSkill();
  activateFixtureState('fixture-evidence-capture', 1, ['fixture-extension-proof']);
  const selectedSkill = getActivePhaseSkill();
  assert(baselineSkill.status === 'resolved' && baselineSkill.value?.phase === 'fixture-final-check', 'baseline cache entry must resolve');
  assert(selectedSkill.status === 'resolved' && selectedSkill.value?.phase === 'fixture-evidence-capture', 'selection change must bypass stale cache entry');
});

test('checkpoint approval advances through inserted effective phase before clearing gate', () => {
  activateFixtureState('fixture-evidence-review', 2, ['fixture-extension-proof']);
  fs.rmSync(HOOK_STATE_PATH, { force: true });
  const hookState = require('../infrastructure/hook-state') as {
    setCheckpointGate: (gate: { blueprint: string; phase: string; phaseIndex: number; skill: string }) => void;
    resolveCheckpointGate: (input: { action: string }) => { status: string };
    getCheckpointGate: () => unknown;
  };
  hookState.setCheckpointGate({
    blueprint: 'global/fixture-extension-proof',
    phase: 'fixture-evidence-review',
    phaseIndex: 2,
    skill: 'test-verify'
  });
  const resolution = hookState.resolveCheckpointGate({ action: 'approve' });
  const state = parseWorkspaceStateSnapshot(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8'), WORKSPACE_STATE_PATH);
  assert(resolution.status === 'resolved', `checkpoint approval should resolve: ${JSON.stringify(resolution)}`);
  assert(state?.phase === 'fixture-final-check' && state.currentPhaseIndex === 3, `unexpected advanced state: ${JSON.stringify(state)}`);
  assert(hookState.getCheckpointGate() === null, 'checkpoint gate must clear after successful advance');
});

restoreFile(ROOT_STATE_PATH, originalRootState);
restoreFile(WORKSPACE_STATE_PATH, originalWorkspaceState);
restoreFile(HOOK_STATE_PATH, originalHookState);
resetCaches();

finish();
