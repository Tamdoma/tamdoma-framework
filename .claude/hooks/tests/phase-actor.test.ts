/**
 * Phase Actor Tests
 *
 * Tests the phase-actor helper:
 * - resolvePhaseActor with explicit actor field
 * - resolvePhaseActor inference: manual+checkpoint:true -> user
 * - resolvePhaseActor inference: manual+checkpoint:false -> system
 * - resolvePhaseActor inference: named skill -> skill
 * - parseBlueprintPhases with real blueprint content
 * - getCurrentPhaseActor with mock state.md pointing to user phase
 * - getCurrentPhaseActor returns null when not in Blueprint mode
 */

import * as path from 'path';
import * as fs from 'fs';
import type { BlueprintExtensionPoint, ParsedPhase, WorkspaceWorkflowState } from '../infrastructure/phase-actor';
import type { ExtensionDefinition, ExtensionRegistryResult } from '../infrastructure/extension-registry';
import { createTempProjectRoot } from './harness/temp-project-root';
import { copySkillDefinitions } from './harness/skill-definitions';
import { describe, test, expect } from 'bun:test';

import { afterAll } from 'bun:test';
import { blueprintPhaseCount, blueprintPhaseIndex, resetWorkspaceCache } from './harness/state-fixtures';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('phase-actor-');
const tempRoot = project.root;
copySkillDefinitions(sourceRoot, tempRoot);
for (const subtree of [
  ['workspaces', 'website'],
  ['workspaces', 'landing-pages'],
  ['workspaces', 'global'],
  ['extensions'],
  ['schemas'],
  ['workflow']
]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const {
  composeEffectivePhases,
  formatInvalidSelection,
  parseAllSelectablePhases,
  resolvePhaseActor,
  phaseAdmitsSkill,
  phaseRouteForSkill,
  formatPhaseSkillRefusal,
  parseBlueprintPhases,
  parseWorkspaceStateSnapshot,
  getActivePhaseSkill,
  getCurrentPhaseActor: resolveCurrentPhaseActor,
  invalidatePhaseSkillCache
} = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { validatePhaseSequence } = require('../validation/validate-phase-sequence') as typeof import('../validation/validate-phase-sequence');
const { ensureSpecExists } = require('../infrastructure/ensure-spec-exists') as typeof import('../infrastructure/ensure-spec-exists');

function getCurrentPhaseActor() {
  const resolution = resolveCurrentPhaseActor();
  return resolution.status === 'resolved' ? resolution.value : null;
}

// ============================================================================
// State File Helpers
// ============================================================================

const WEBSITE_WORKSPACE = 'website';
const SYNTHETIC_WORKSPACE = '__workspace-phase-actor__';
const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const GLOBAL_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'global', 'orchestrator', 'state.md');
const WEBSITE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', WEBSITE_WORKSPACE, 'orchestrator', 'state.md');
const SYNTHETIC_WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', SYNTHETIC_WORKSPACE, 'orchestrator', 'state.md');

function cleanupFixture(): void {
  resetWorkspaceCache();
  project.cleanup();
}

function writeFile(targetPath: string, content: string): void {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, 'utf8');
  resetWorkspaceCache();
}

function activateWorkspace(workspace: string): void {
  writeFile(ROOT_STATE_PATH, `---
workspace: ${workspace}
---

# Root State
`);
}

function assertSiteReviewPlacement(phases: ParsedPhase[]): void {
  const siteClientReviewIndex = phases.findIndex(p => p.name === 'site-client-review');
  const analyticsExecuteIndex = phases.findIndex(p => p.name === 'analytics-apply-execute');
  const deploymentGoLiveIndex = phases.findIndex(p => p.name === 'deployment-go-live');
  expect(siteClientReviewIndex, 'site-client-review follows analytics apply').toBe(analyticsExecuteIndex + 1);
  expect(deploymentGoLiveIndex, 'site-client-review precedes go-live').toBe(siteClientReviewIndex + 1);
  expect(phases[siteClientReviewIndex].checkpoint, 'site-client-review checkpoint').toBe(true);
}

function assertLocalBusinessOpening(phases: ParsedPhase[]): void {
  expect(phases.length, 'Phase count').toBe(blueprintPhaseCount('local-business-website'));
  expect(phases[phases.length - 1].name, 'Final phase name').toBe('url-indexing');
  expect(phases[0].name, 'Phase 0 name').toBe('project-init');
  expect(phases[0].skill, 'Phase 0 skill').toBe('manual');
  expect(phases[0].checkpoint, 'Phase 0 checkpoint').toBe(true);
  expect(phases[0].actor, 'Phase 0 explicit actor').toBe('system');
}

function writeWorkspaceState(workspace: string, content: string): void {
  writeFile(path.join(tempRoot, '.spec', 'workspaces', workspace, 'orchestrator', 'state.md'), content);
}

function writeSyntheticWorkspaceBlueprint(workspace: string): void {
  writeFile(path.join(tempRoot, '.claude', 'workspaces', workspace, 'manifest.yaml'), `name: ${workspace}
scope: named
default_artifact_root: ${workspace}/
default_planning_root: .spec/workspaces/${workspace}/
`);
  writeFile(path.join(tempRoot, '.claude', 'workspaces', workspace, 'blueprints', 'local-business-website.md'), `---
name: local-business-website
version: "1.0.0"
workspace_package: ${workspace}
workspace_scope: named
artifact_root: ${workspace}/
planning_root: .spec/workspaces/${workspace}/
phases:
  - name: project-init
    skill: manual
    checkpoint: false
    actor: system
  - name: info-gathering
    skill: manual
    checkpoint: true
    actor: user
---

# Synthetic Workspace Blueprint
`);
}

// ============================================================================
// Tests: resolvePhaseActor
// ============================================================================

console.log('\nPhase Actor Tests');
console.log('='.repeat(50));
console.log('\nresolvePhaseActor:');

test('explicit actor: user', () => {
  const phase: ParsedPhase = { name: 'info-gathering', skill: 'manual', checkpoint: true, actor: 'user', scope: null, parallelizable: false, parallel_with: null };
  expect(resolvePhaseActor(phase), 'Explicit user actor').toBe('user');
});

test('explicit actor: system overrides inference', () => {
  const phase: ParsedPhase = { name: 'setup', skill: 'manual', checkpoint: true, actor: 'system', scope: null, parallelizable: false, parallel_with: null };
  expect(resolvePhaseActor(phase), 'Explicit system overrides inference').toBe('system');
});

test('explicit actor: skill', () => {
  const phase: ParsedPhase = { name: 'build', skill: 'dev-build-astro', checkpoint: false, actor: 'skill', scope: null, parallelizable: false, parallel_with: null };
  expect(resolvePhaseActor(phase), 'Explicit skill actor').toBe('skill');
});

test('inferred: manual + checkpoint:true -> user', () => {
  const phase: ParsedPhase = { name: 'info-gathering', skill: 'manual', checkpoint: true, actor: null, scope: null, parallelizable: false, parallel_with: null };
  expect(resolvePhaseActor(phase), 'Manual+checkpoint infers user').toBe('user');
});

test('inferred: manual + checkpoint:false -> system', () => {
  const phase: ParsedPhase = { name: 'project-init', skill: 'manual', checkpoint: false, actor: null, scope: null, parallelizable: false, parallel_with: null };
  expect(resolvePhaseActor(phase), 'Manual+no-checkpoint infers system').toBe('system');
});

test('inferred: named skill -> skill', () => {
  const phase: ParsedPhase = { name: 'wireframes', skill: 'arch-create-wireframe', checkpoint: true, actor: null, scope: null, parallelizable: false, parallel_with: null };
  expect(resolvePhaseActor(phase), 'Named skill infers skill actor').toBe('skill');
});

test('inferred: internal skill -> skill', () => {
  const phase: ParsedPhase = { name: 'validation', skill: 'internal', checkpoint: true, actor: null, scope: null, parallelizable: false, parallel_with: null };
  expect(resolvePhaseActor(phase), 'Internal skill infers skill actor').toBe('skill');
});

test('workspace workflow posture parses only the closed schema vocabulary', () => {
  const accepted: WorkspaceWorkflowState[] = [
    'not_started',
    'initializing',
    'ready',
    'phase_active',
    'phase_review',
    'blocked',
    'failed',
    'completed',
    'awaiting_operator_resume'
  ];
  for (const workflowState of accepted) {
    const snapshot = parseWorkspaceStateSnapshot(`---\nmode: blueprint\nworkflow_state: ${workflowState}\n---`, 'state.md');
    expect(snapshot?.workflowState, `Accepted workflow posture ${workflowState}`).toBe(workflowState);
  }
  expect(parseWorkspaceStateSnapshot('---\nmode: blueprint\nworkflow_state: future_state\n---', 'state.md')?.workflowState ?? null, 'Unknown workflow posture').toBeNull();
  expect(parseWorkspaceStateSnapshot('---\nmode: blueprint\n---', 'state.md')?.workflowState ?? null, 'Missing workflow posture').toBeNull();
});

// ============================================================================
// Tests: parseBlueprintPhases
// ============================================================================

console.log('\nparseBlueprintPhases:');

test('parses local-business-website blueprint', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  const phases = parseBlueprintPhases('local-business-website');
  expect(phases, 'Should parse real blueprint').not.toBeNull();
  if (!phases) throw new Error('unreachable');

  assertLocalBusinessOpening(phases);

  const infoGathering = phases[blueprintPhaseIndex('local-business-website', 'info-gathering')];
  expect(infoGathering.name, 'info-gathering name').toBe('info-gathering');
  expect(infoGathering.skill, 'info-gathering skill').toBe('manual');
  expect(infoGathering.checkpoint, 'info-gathering checkpoint').toBe(true);
  expect(infoGathering.actor, 'info-gathering explicit actor').toBe('user');

  const mockupsPrep = phases.find(p => p.name === 'mockups-prep');
  expect(mockupsPrep, 'Mockups-prep phase exists').not.toBeNull();
  if (!mockupsPrep) throw new Error('unreachable');
  expect(mockupsPrep.route, 'Mockups-prep phase route').toBe('variant-planner');
  expect(mockupsPrep.skill, 'Mockups-prep phase skill').toBe('design-create-mockup');
  expect(mockupsPrep.scope, 'Mockups-prep phase scope').toBe('prep');

  const mockups = phases.find(p => p.name === 'mockups');
  expect(mockups, 'Mockups phase exists').not.toBeNull();
  if (!mockups) throw new Error('unreachable');
  expect(mockups.skill, 'Mockups phase skill').toBe('design-variant-batch');
  expect(mockups.scope, 'Mockups phase scope').toBe('execution');

  const mockupsFinalize = phases.find(p => p.name === 'mockups-finalize');
  expect(mockupsFinalize, 'Mockups-finalize phase exists').not.toBeNull();
  if (!mockupsFinalize) throw new Error('unreachable');
  expect(mockupsFinalize.route, 'Mockups-finalize phase route').toBe('variant-finalize');
  expect(mockupsFinalize.scope, 'Mockups-finalize phase scope').toBe('finalize');

  const dataExtraction = phases.find(p => p.name === 'development-data-extraction');
  expect(dataExtraction, 'data-extraction sub-phase exists').not.toBeNull();
  if (dataExtraction) {
    expect(dataExtraction.scope, 'data-extraction scope').toBe('data-extraction');
  }

  const componentBuild = phases.find(p => p.name === 'development-component-build');
  expect(componentBuild, 'component-build sub-phase exists').not.toBeNull();
  if (componentBuild) {
    expect(componentBuild.parallel_with, 'component-build parallel-with').toBe('development-data-extraction');
  }

  const renderVerify = phases.find(p => p.name === 'development-render-verify');
  expect(renderVerify, 'development-render-verify phase exists').not.toBeNull();
  if (renderVerify) {
    expect(renderVerify.skill, 'development-render-verify skill').toBe('test-verify');
  }

  const deploymentGoLive = phases.find(p => p.name === 'deployment-go-live');
  expect(deploymentGoLive, 'deployment-go-live phase exists').not.toBeNull();
  if (deploymentGoLive) {
    expect(deploymentGoLive.skill, 'deployment-go-live skill').toBe('dev-cf-workers-deploy');
  }

  assertSiteReviewPlacement(phases);

  const seoAuditCall = phases.find(p => p.name === 'seo-audit-call');
  expect(seoAuditCall, 'seo-audit-call phase exists').not.toBeNull();
  if (seoAuditCall) {
    expect(seoAuditCall.skill, 'seo-audit-call skill').toBe('manual');
    expect(seoAuditCall.invokes_blueprint, 'seo-audit-call blueprint target').toBe('seo/technical-seo-audit');
  }
});

test('parses advertising-landing-page blueprint', () => {
  const phases = parseBlueprintPhases('advertising-landing-page');
  expect(phases, 'Should parse real blueprint').not.toBeNull();
  if (!phases) throw new Error('unreachable');

  expect(phases.length, 'Phase count').toBe(blueprintPhaseCount('advertising-landing-page'));
  expect(phases[phases.length - 1].name, 'Final phase name').toBe('deployment-go-live');

  const deploymentPrep = phases.find(p => p.name === 'deployment-prep');
  expect(deploymentPrep, 'Deployment prep phase exists').not.toBeNull();
  if (!deploymentPrep) throw new Error('unreachable');
  expect(deploymentPrep.skill, 'Deployment prep skill').toBe('dev-cf-workers-deploy');
  expect(deploymentPrep.scope, 'Deployment prep scope').toBe('prep');

  const deploymentGoLive = phases.find(p => p.name === 'deployment-go-live');
  expect(deploymentGoLive, 'Deployment go-live phase exists').not.toBeNull();
  if (!deploymentGoLive) throw new Error('unreachable');
  expect(deploymentGoLive.skill, 'Deployment go-live skill').toBe('dev-cf-workers-deploy');
  expect(deploymentGoLive.scope, 'Deployment go-live scope').toBe('go_live');
});

test('returns null for non-existent blueprint', () => {
  const phases = parseBlueprintPhases('non-existent-blueprint');
  expect(phases, 'Should return null for missing blueprint').toBeNull();
});

// ============================================================================
// Tests: getCurrentPhaseActor
// ============================================================================

console.log('\ngetCurrentPhaseActor:');

test('returns user actor when in Blueprint mode on user phase', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  writeWorkspaceState(WEBSITE_WORKSPACE, `---
mode: blueprint
blueprint: local-business-website
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'info-gathering')}
phase: info-gathering
---

# Workspace State
`);
  const result = getCurrentPhaseActor();
  expect(result, 'Should return result').not.toBeNull();
  if (!result) throw new Error('unreachable');
  expect(result.actor, 'Actor should be user').toBe('user');
  expect(result.phase, 'Phase name').toBe('info-gathering');
  expect(result.phaseIndex, 'Phase index').toBe(blueprintPhaseIndex('local-business-website', 'info-gathering'));
  expect(result.blueprint, 'Blueprint name').toBe('local-business-website');
});

test('reads workspace-scoped execution state when root sentinel activates a synthetic workspace', () => {
  activateWorkspace(SYNTHETIC_WORKSPACE);
  writeSyntheticWorkspaceBlueprint(SYNTHETIC_WORKSPACE);
  writeWorkspaceState(SYNTHETIC_WORKSPACE, `---
mode: blueprint
blueprint: local-business-website
current_phase_index: 1
phase: info-gathering
---

# Workspace State
`);

  const result = getCurrentPhaseActor();
  expect(result, 'Should return result from workspace state').not.toBeNull();
  if (!result) throw new Error('unreachable');
  expect(result.actor, 'Actor should come from workspace execution state').toBe('user');
  expect(result.phase, 'Workspace phase name').toBe('info-gathering');
  expect(result.blueprint, 'Workspace blueprint name').toBe('local-business-website');
});

test('returns system actor for project-init phase', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  writeWorkspaceState(WEBSITE_WORKSPACE, `---
mode: blueprint
blueprint: local-business-website
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'project-init')}
phase: project-init
---

# Workspace State
`);
  const result = getCurrentPhaseActor();
  expect(result, 'Should return result').not.toBeNull();
  if (!result) throw new Error('unreachable');
  expect(result.actor, 'Actor should be system').toBe('system');
  expect(result.phase, 'Phase name').toBe('project-init');
});

test('returns skill actor for named skill phase', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  writeWorkspaceState(WEBSITE_WORKSPACE, `---
mode: blueprint
blueprint: local-business-website
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'information-architecture')}
phase: information-architecture
---

# Workspace State
`);
  const result = getCurrentPhaseActor();
  expect(result, 'Should return result').not.toBeNull();
  if (!result) throw new Error('unreachable');
  expect(result.actor, 'Actor should be skill').toBe('skill');
});

test('returns null when not in Blueprint mode', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  writeWorkspaceState(WEBSITE_WORKSPACE, `---
mode: single
blueprint: local-business-website
current_phase_index: 1
---

# Workspace State
`);
  const result = getCurrentPhaseActor();
  expect(result, 'Should return null when not in Blueprint mode').toBeNull();
});

test('returns null when state.md missing', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  fs.rmSync(WEBSITE_STATE_PATH, { force: true });
  resetWorkspaceCache();
  const result = getCurrentPhaseActor();
  expect(result, 'Should return null when state.md missing').toBeNull();
});

test('returns null when current_phase_index missing', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  writeWorkspaceState(WEBSITE_WORKSPACE, `---
mode: blueprint
blueprint: local-business-website
phase: info-gathering
---

# Workspace State
`);
  const result = getCurrentPhaseActor();
  expect(result, 'Should return null when index missing').toBeNull();
});

test('returns null when blueprint field missing', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  writeWorkspaceState(WEBSITE_WORKSPACE, `---
mode: blueprint
current_phase_index: 1
---

# Workspace State
`);
  const result = getCurrentPhaseActor();
  expect(result, 'Should return null when blueprint missing').toBeNull();
});

// ============================================================================
// Folded cases (plan D3, brief-3)
// ============================================================================

describe('effective-phases', () => {
  const getCurrentPhaseActor = () => resolveCurrentPhaseActor();

  function resetCaches(): void {
    resetWorkspaceCache();
    invalidatePhaseSkillCache();
  }

  function activateFixtureState(phase: string, phaseIndex: number, selectedExtensionIds: string[]): void {
    fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
    fs.writeFileSync(ROOT_STATE_PATH, `---
workspace: global
---
`, 'utf8');
    fs.mkdirSync(path.dirname(GLOBAL_STATE_PATH), { recursive: true });
    fs.writeFileSync(GLOBAL_STATE_PATH, `---
mode: blueprint
blueprint: global/fixture-extension-proof
phase: ${phase}
current_phase_index: ${phaseIndex}
selected_extension_ids: [${selectedExtensionIds.join(', ')}]
---
`, 'utf8');
    resetCaches();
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
    expect(result.status === 'resolved', `expected resolved, got ${JSON.stringify(result)}`).toBe(true);
    if (result.status !== 'resolved') return;
    expect(JSON.stringify(result.phases) === JSON.stringify(baseline), 'empty selection must preserve baseline values and order').toBe(true);
  });

  test('attach allowlist order beats workspace selection order', () => {
    const result = composeEffectivePhases({
      blueprint: 'fixture',
      baselinePhases: baseline,
      extensionPoints: points,
      selectedExtensionIds: ['beta', 'alpha'],
      registry
    });
    expect(result.status === 'resolved', `expected resolved, got ${JSON.stringify(result)}`).toBe(true);
    if (result.status !== 'resolved') return;
    expect(result.phases.map((phase) => phase.name).join(',') === 'setup,alpha-one,alpha-two,beta-one,finish', `unexpected effective order: ${result.phases.map((phase) => phase.name).join(',')}`).toBe(true);
    expect(result.phases[1].skill === 'test-verify', 'extension phase must use baseline skill normalization').toBe(true);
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
    expect(result.status === 'invalid-selection', `expected invalid selection, got ${JSON.stringify(result)}`).toBe(true);
    if (result.status !== 'invalid-selection') return;
    expect(result.failures.map((failure) => `${failure.extensionId}:${failure.reason}`).join(',') ===
        'not-offered:not-offered,alpha:invalid-manifest,beta:not-in-registry', `unexpected failures: ${JSON.stringify(result.failures)}`).toBe(true);
    expect(result.failures[1].findings[0].field === 'phases', 'registry findings must be carried verbatim').toBe(true);
  });

  test('a phase declaring parallelizable and repairs_with is refused as invalid-selection', () => {
    const dual: ParsedPhase[] = [
      { name: 'setup', skill: 'manual', checkpoint: false, actor: null, scope: null, parallelizable: false, parallel_with: null },
      { name: 'verify-gate', skill: 'test-verify', checkpoint: false, actor: null, scope: null, parallelizable: true, parallel_with: null, repairs_with: 'batch-worker' },
      { name: 'finish', skill: 'test-verify', checkpoint: false, actor: null, scope: null, parallelizable: false, parallel_with: null }
    ];
    const result = composeEffectivePhases({
      blueprint: 'fixture',
      baselinePhases: dual,
      extensionPoints: points,
      selectedExtensionIds: [],
      registry
    });
    expect(result.status === 'invalid-selection', `expected invalid selection, got ${JSON.stringify(result)}`).toBe(true);
    const conflicts = result.status === 'invalid-selection'
      ? result.failures.filter((failure) => failure.reason === 'phase-conflict')
      : [];
    expect(conflicts.length === 1 && conflicts[0].extensionId === 'verify-gate', `unexpected failures: ${JSON.stringify(result.status === 'invalid-selection' ? result.failures : [])}`).toBe(true);
    if (result.status === 'invalid-selection') {
      const message = formatInvalidSelection(result);
      expect(message.includes('verify-gate') && message.includes('parallelizable') && message.includes('repairs_with'), `refusal must name the phase and both flags: ${message}`).toBe(true);
    }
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
    expect(snapshot?.selectedExtensionIds[0] === 'fixture-extension-proof', `unexpected snapshot: ${JSON.stringify(snapshot)}`).toBe(true);
  });

  test('live fixture parses extension points and normalizes enriched inserted phases', () => {
    const baselineFixture = parseBlueprintPhases('global/fixture-extension-proof');
    const result = parseAllSelectablePhases('global/fixture-extension-proof');
    expect(baselineFixture !== null, 'fixture baseline must parse').toBe(true);
    expect(result.status === 'resolved', `expected fixture resolution, got ${JSON.stringify(result)}`).toBe(true);
    if (baselineFixture === null || result.status !== 'resolved') return;
    expect(result.phases.length === baselineFixture.length + 2, 'fixture selection must insert both manifest phases').toBe(true);
    const capture = result.phases.find((phase) => phase.name === 'fixture-evidence-capture');
    const review = result.phases.find((phase) => phase.name === 'fixture-evidence-review');
    expect(capture?.scope === 'fixture-evidence', `expected inserted scope, got ${JSON.stringify(capture)}`).toBe(true);
    expect(capture?.inputs?.fixture_source_path === 'fixture-extension-proof/source.md', 'expected inserted phase input').toBe(true);
    expect(review?.checkpoint === true, 'expected inserted checkpoint phase').toBe(true);
  });

  test('inserted phase dispatches by name and direct scope through canonical runtime lanes', () => {
    activateFixtureState('fixture-evidence-capture', 1, ['fixture-extension-proof']);
    const actorResolution = getCurrentPhaseActor();
    const skillResolution = getActivePhaseSkill();
    const scopeResult = validatePhaseSequence({ skillName: 'test-verify', scope: 'fixture-evidence' });
    const actorValue = actorResolution.status === 'resolved' ? actorResolution.value : null;
    const skillValue = skillResolution.status === 'resolved' ? skillResolution.value : null;
    expect(actorResolution.status === 'resolved' && actorValue?.phase === 'fixture-evidence-capture', 'actor lookup must see inserted phase').toBe(true);
    expect(skillResolution.status === 'resolved' && skillValue?.phase === 'fixture-evidence-capture', 'skill lookup must see inserted phase').toBe(true);
    expect(scopeResult.allowed, `inserted direct scope should resolve: ${scopeResult.message}`).toBe(true);
  });

  test('phase skill cache fingerprints ordered extension selection', () => {
    activateFixtureState('fixture-final-check', 1, []);
    const baselineSkill = getActivePhaseSkill();
    activateFixtureState('fixture-evidence-capture', 1, ['fixture-extension-proof']);
    const selectedSkill = getActivePhaseSkill();
    const baselineValue = baselineSkill.status === 'resolved' ? baselineSkill.value : null;
    const selectedValue = selectedSkill.status === 'resolved' ? selectedSkill.value : null;
    expect(baselineSkill.status === 'resolved' && baselineValue?.phase === 'fixture-final-check', 'baseline cache entry must resolve').toBe(true);
    expect(selectedSkill.status === 'resolved' && selectedValue?.phase === 'fixture-evidence-capture', 'selection change must bypass stale cache entry').toBe(true);
  });
});

describe('workspace-pathing-migration', () => {
  function writeRootState(frontmatter: string): void {
    writeFile(ROOT_STATE_PATH, `${frontmatter}\n\n# Root State\n`);
  }

  function writeWorkspaceStateFrontmatter(frontmatter: string): void {
    writeFile(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'), `${frontmatter}\n\n# Workspace State\n`);
  }

  function writeWorkspaceBlueprint(name: string, content?: string, workspace = 'website'): void {
    writeFile(
      path.join(tempRoot, '.claude', 'workspaces', workspace, 'blueprints', `${name}.md`),
      content ?? `---
name: ${name}
version: "1.0.0"
workspace_package: ${workspace}
workspace_scope: named
artifact_root: ${workspace}/
planning_root: .spec/workspaces/${workspace}/
phases:
  - name: drafting
    skill: write-content
    checkpoint: false
  - name: user-review
    skill: manual
    checkpoint: true
---
`
    );
  }

  function writeSkill(): void {
    writeFile(
      path.join(tempRoot, '.claude', 'skills', 'writing', 'write-content', 'SKILL.md'),
      `---
name: write-content
argument-kind: handoff
routes:
  default: [prep/init-manifest]
  batch: [batch/write]
---
`
    );
  }

  function resetCaches(): void {
    resetWorkspaceCache();
    invalidatePhaseSkillCache();
  }

  test('phase actor helpers read workspace execution state instead of the root sentinel', () => {
    writeWorkspaceBlueprint('workspace-demo');
    writeSkill();
    writeRootState(`---
workspace: website
phase: null
last_updated: null
---`);
    writeWorkspaceStateFrontmatter(`---
mode: blueprint
blueprint: workspace-demo
phase: drafting
current_phase_index: 0
last_updated: null
---`);
    resetCaches();

    const activePhaseSkillResolution = getActivePhaseSkill();
    const activePhaseSkill = activePhaseSkillResolution.status === 'resolved' ? activePhaseSkillResolution.value : null;
    expect(activePhaseSkill?.skill, 'Active phase skill from workspace state').toBe('write-content');
    expect(activePhaseSkill?.phase, 'Active phase name from workspace state').toBe('drafting');

    writeWorkspaceStateFrontmatter(`---
mode: blueprint
blueprint: workspace-demo
phase: user-review
current_phase_index: 1
last_updated: null
---`);
    resetCaches();

    const actorResolution = resolveCurrentPhaseActor();
    const actor = actorResolution.status === 'resolved' ? actorResolution.value : null;
    expect(actor?.actor, 'User actor inferred from workspace state').toBe('user');
    expect(actor?.phase, 'Current phase from workspace state').toBe('user-review');
  });
});

describe('workspace-state-scoping', () => {
  function invalidateCaches(): void {
    resetWorkspaceCache();
    invalidatePhaseSkillCache();
  }

  function writeRootState(frontmatter: string): void {
    const target = ROOT_STATE_PATH;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Root State\n`, 'utf8');
    invalidateCaches();
  }

  function writeWorkspaceStateFrontmatter(frontmatter: string, workspace = 'website'): void {
    const target = path.join(tempRoot, '.spec', 'workspaces', workspace, 'orchestrator', 'state.md');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Workspace State\n`, 'utf8');
    invalidateCaches();
  }

  test('phase actor reads workspace-package blueprints while root state stays direct', () => {
    writeFile(path.join(tempRoot, '.claude', 'workspaces', 'website', 'blueprints', 'mini-workspace.md'), `---
workspace_package: website
workspace_scope: named
artifact_root: website/
planning_root: .spec/workspaces/website/
phases:
  - name: content-writing-prep
    skill: write-content
    checkpoint: false
  - name: approval
    skill: manual
    checkpoint: true
    actor: user
---

# Mini Workspace Blueprint
`);
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    writeWorkspaceStateFrontmatter(`mode: blueprint
blueprint: mini-workspace
phase: approval
current_phase_index: 1
active_skill:
blocked: false`);

    const resolution = resolveCurrentPhaseActor();
    const result = resolution.status === 'resolved' ? resolution.value : null;
    expect(result?.actor, 'workspace phase actor should come from workspace blueprint').toBe('user');
    expect(result?.phase, 'workspace phase name should be read').toBe('approval');
  });
});

// ============================================================================
// Cleanup & Summary
// ============================================================================

afterAll(() => {
  cleanupFixture();
});

// ============================================================================
// Effective Phase Closure (folded from effective-phase-closure.test.ts)
// ============================================================================

function productionTypeScriptFiles(root: string): string[] {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      return entry.name === 'tests' ? [] : productionTypeScriptFiles(fullPath);
    }
    return entry.isFile() && entry.name.endsWith('.ts') ? [fullPath] : [];
  });
}

function hasRawFrontmatterPhaseRead(source: string): boolean {
  const assignments = source.matchAll(
    /\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=[^;]*\bextractFrontmatter\s*\(/gs
  );
  for (const assignment of assignments) {
    const identifier = assignment[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const phaseRead = new RegExp(`\\b${identifier}\\s*(?:\\.\\s*phases\\b|\\[['"]phases['"]\\])`);
    if (phaseRead.test(source.slice(assignment.index + assignment[0].length))) {
      return true;
    }
  }
  return /extractFrontmatter\s*\([^;]{0,500}\)\s*\.\s*phases\b/s.test(source);
}

test('runtime phase reasoning has no file-only phase consumers', () => {
  const hooksRoot = path.join(process.cwd(), '.claude', 'hooks');
  const violations = productionTypeScriptFiles(hooksRoot).flatMap((filePath) => {
    const normalizedPath = filePath.replace(/\\/g, '/');
    const source = fs.readFileSync(filePath, 'utf8');
    const approvedOwner = normalizedPath.endsWith('/infrastructure/phase-actor.ts');
    const parserUse = source.includes('parseBlueprintPhases(') && !approvedOwner;
    const rawFrontmatterPhases = hasRawFrontmatterPhaseRead(source) && !approvedOwner;
    return parserUse || rawFrontmatterPhases ? [normalizedPath] : [];
  });
  expect(violations.length === 0, `file-only runtime phase consumers: ${violations.join(', ')}`).toBe(true);
});

test('closure detector catches the prior indirect raw-frontmatter phase read', () => {
  const legacySource = `
    const blueprint = extractFrontmatter(blueprintSource.content);
    if (!blueprint || !Array.isArray(blueprint.phases)) return;
    const phases = blueprint['phases'];
  `;
  expect(hasRawFrontmatterPhaseRead(legacySource), 'legacy extract-then-read phase path must be rejected').toBe(true);
});

test('posttool mutation reuses one resolved workspace-state snapshot', () => {
  const posttoolRoot = path.join(process.cwd(), '.claude', 'hooks', 'posttool');
  const flat = (source: string): string => source.replace(/\s+/g, ' ');
  const core = flat(fs.readFileSync(path.join(posttoolRoot, 'posttool-core.ts'), 'utf8'));
  const skill = fs.readFileSync(path.join(posttoolRoot, 'skill-completion.ts'), 'utf8');
  expect(core.includes('withProgression<CheckedProgression>((state, snapshot, content) => checkedProgression(ctx, progression, state, snapshot, content))'), 'progression must run inside the single progression writer').toBe(true);
  expect(core.includes('withLeaseOwner(leaseScope.sessionId, leaseNow(), leaseScope.held, () => runProgression())'), 'lease-scoped progression must run inside withLeaseOwner').toBe(true);
  expect(core.includes('advanceFromChecked(progression.matchedPhase.name, progression.phases, snapshot, content)'), 'progression must advance from its supplied snapshot and array').toBe(true);
  expect(!core.includes('advancePhase()'), 'progression must not re-read state through public advancePhase').toBe(true);
  expect((skill.match(/readEffectivePhaseSnapshot\(\)/g) ?? []).length === 1, 'Skill completion must resolve one state snapshot').toBe(true);
});



describe('browser-packs-phase-field', () => {
// Reuses the outer temp project root: repoRoot()/claudeDir() cache at first call.

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

// ============================================================================
// Fixture workspace machinery (mirrors test-phase-actor.ts patterns)
// ============================================================================

const SYNTHETIC_WORKSPACE = '__workspace-browser-packs-field__';
const BROWSER_PACKS_ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const WORKSPACE_PACKAGE_DIR = path.join(tempRoot, '.claude', 'workspaces', SYNTHETIC_WORKSPACE);
const WORKSPACE_SPEC_DIR = path.join(tempRoot, '.spec', 'workspaces', SYNTHETIC_WORKSPACE);

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function writeFile(targetPath: string, content: string): void {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, 'utf8');
  resetWorkspaceCache();
}

function setupSyntheticWorkspace(blueprintBody: string): void {
  writeFile(BROWSER_PACKS_ROOT_STATE_PATH, `---
workspace: ${SYNTHETIC_WORKSPACE}
---

# Root State
`);
  writeFile(
    path.join(WORKSPACE_PACKAGE_DIR, 'manifest.yaml'),
    `name: ${SYNTHETIC_WORKSPACE}
scope: named
default_artifact_root: ${SYNTHETIC_WORKSPACE}/
default_planning_root: .spec/workspaces/${SYNTHETIC_WORKSPACE}/
`
  );
  writeFile(
    path.join(WORKSPACE_PACKAGE_DIR, 'blueprints', 'browser-packs-fixture.md'),
    blueprintBody
  );
}

function teardownSyntheticWorkspace(): void {
  fs.rmSync(WORKSPACE_PACKAGE_DIR, { recursive: true, force: true });
  fs.rmSync(WORKSPACE_SPEC_DIR, { recursive: true, force: true });
  resetWorkspaceCache();
}



// ============================================================================
// Tests
// ============================================================================

console.log('\nBrowser Packs Phase Field Tests');
console.log('='.repeat(50));

test('phase with browser_packs: carries field into ParsedPhase', () => {
  setupSyntheticWorkspace(`---
name: browser-packs-fixture
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE}
workspace_scope: named
phases:
  - name: inspect
    skill: test-audit-design-impeccable
    checkpoint: false
    browser_packs:
      - homepage-audit
      - ads-landing-audit
  - name: plain
    skill: manual
    checkpoint: false
    actor: system
---

# Browser Packs Fixture
`);

  try {
    const phases = parseBlueprintPhases('browser-packs-fixture');
    expect(phases, 'Should parse fixture blueprint').not.toBeNull();
    if (!phases) throw new Error('unreachable');

    assertEqual(phases.length, 2, 'Phase count');
    assertEqual(phases[0].name, 'inspect', 'Phase 0 name');
    assertEqual(phases[0].browser_packs, ['homepage-audit', 'ads-landing-audit'], 'Phase 0 browser_packs carries through');
    assertEqual(phases[1].browser_packs, undefined, 'Phase 1 browser_packs is undefined when absent');
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('phase without browser_packs preserves existing field carry', () => {
  setupSyntheticWorkspace(`---
name: browser-packs-fixture
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE}
workspace_scope: named
phases:
  - name: legacy
    skill: test-audit-design-impeccable
    checkpoint: true
    actor: skill
    scope: sub-one
    parallelizable: true
    route: browser-pack
---

# Browser Packs Fixture
`);

  try {
    const phases = parseBlueprintPhases('browser-packs-fixture');
    expect(phases, 'Should parse fixture blueprint').not.toBeNull();
    if (!phases) throw new Error('unreachable');

    assertEqual(phases.length, 1, 'Phase count');
    const phase = phases[0];
    assertEqual(phase.name, 'legacy', 'name carried');
    assertEqual(phase.skill, 'test-audit-design-impeccable', 'skill carried');
    assertEqual(phase.checkpoint, true, 'checkpoint carried');
    assertEqual(phase.actor, 'skill', 'actor carried');
    assertEqual(phase.scope, 'sub-one', 'scope carried');
    assertEqual(phase.parallelizable, true, 'parallelizable carried');
    assertEqual(phase.route, 'browser-pack', 'route carried');
    assertEqual(phase.browser_packs, undefined, 'browser_packs is undefined when absent');
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('non-string entries in browser_packs are filtered', () => {
  setupSyntheticWorkspace(`---
name: browser-packs-fixture
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE}
workspace_scope: named
phases:
  - name: defensive
    skill: test-audit-design-impeccable
    checkpoint: false
    browser_packs:
      - valid-pack
      - 42
      - null
      - another-valid
---

# Browser Packs Fixture
`);

  try {
    const phases = parseBlueprintPhases('browser-packs-fixture');
    expect(phases, 'Should parse fixture blueprint').not.toBeNull();
    if (!phases) throw new Error('unreachable');
    assertEqual(phases[0].browser_packs, ['valid-pack', 'another-valid'], 'Non-string entries filtered');
  } finally {
    teardownSyntheticWorkspace();
  }
});

});


// ============================================================================
// repairs_with admission helpers (repair-skill-admission)
// ============================================================================

describe('repair-skill-admission-helpers', () => {

const SYNTHETIC_WORKSPACE_RA = '__workspace-repair-admission__';
const RA_ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const RA_PACKAGE_DIR = path.join(tempRoot, '.claude', 'workspaces', SYNTHETIC_WORKSPACE_RA);
const RA_SPEC_DIR = path.join(tempRoot, '.spec', 'workspaces', SYNTHETIC_WORKSPACE_RA);

function raResetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function raWriteFile(targetPath: string, content: string): void {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, 'utf8');
  raResetWorkspaceCache();
}

function raSetupWorkspace(blueprintBody: string): void {
  raWriteFile(RA_ROOT_STATE_PATH, `---
workspace: ${SYNTHETIC_WORKSPACE_RA}
---

# Root State
`);
  raWriteFile(
    path.join(RA_PACKAGE_DIR, 'manifest.yaml'),
    `name: ${SYNTHETIC_WORKSPACE_RA}
scope: named
default_artifact_root: ${SYNTHETIC_WORKSPACE_RA}/
default_planning_root: .spec/workspaces/${SYNTHETIC_WORKSPACE_RA}/
`
  );
  raWriteFile(
    path.join(RA_PACKAGE_DIR, 'blueprints', 'repair-admission-fixture.md'),
    blueprintBody
  );
}

function raTeardownWorkspace(): void {
  fs.rmSync(RA_PACKAGE_DIR, { recursive: true, force: true });
  fs.rmSync(RA_SPEC_DIR, { recursive: true, force: true });
  raResetWorkspaceCache();
}

function phaseOf(overrides: Partial<ParsedPhase> = {}): ParsedPhase {
  return {
    name: 'gate',
    skill: 'test-gate-skill',
    checkpoint: false,
    actor: null,
    scope: null,
    parallelizable: false,
    parallel_with: null,
    ...overrides
  };
}

test('normalizePhase lowercases repairs_with', () => {
  raSetupWorkspace(`---
name: repair-admission-fixture
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE_RA}
workspace_scope: named
phases:
  - name: gate
    skill: test-gate-skill
    checkpoint: false
    repairs_with: Test-Repair-Batch
---

# Repair Admission Fixture
`);

  try {
    const phases = parseBlueprintPhases('repair-admission-fixture');
    expect(phases, 'Should parse fixture blueprint').not.toBeNull();
    if (!phases) throw new Error('unreachable');
    assertPhaseField(phases[0].repairs_with, 'test-repair-batch', 'repairs_with lowercased');
  } finally {
    raTeardownWorkspace();
  }
});

function assertPhaseField(actual: unknown, expected: unknown, msg: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

test('phaseAdmitsSkill admits phase.skill and phase.repairs_with only', () => {
  const gate = phaseOf({ repairs_with: 'test-repair-batch' });
  expect(phaseAdmitsSkill(gate, 'test-gate-skill'), 'phase skill admitted').toBe(true);
  expect(phaseAdmitsSkill(gate, 'Test-Gate-Skill'), 'phase skill match is case-insensitive').toBe(true);
  expect(phaseAdmitsSkill(gate, 'test-repair-batch'), 'repairs_with admitted').toBe(true);
  expect(phaseAdmitsSkill(gate, 'other-batch'), 'foreign skill refused').toBe(false);
  expect(phaseAdmitsSkill(phaseOf(), 'test-repair-batch'), 'absent repairs_with refuses').toBe(false);
});

test('phaseRouteForSkill yields phase.route only for the phase skill', () => {
  const gate = phaseOf({ route: 'verify', repairs_with: 'test-repair-batch' });
  expect(phaseRouteForSkill(gate, 'test-gate-skill'), 'phase skill reads phase.route').toBe('verify');
  expect(phaseRouteForSkill(gate, 'test-repair-batch'), 'repairs_with reads no route').toBeUndefined();
  expect(phaseRouteForSkill(phaseOf({ repairs_with: 'test-repair-batch' }), 'test-gate-skill'), 'no route yields undefined').toBeUndefined();
});

test('formatPhaseSkillRefusal names both admitted skills', () => {
  const gate = phaseOf({ repairs_with: 'test-repair-batch' });
  const refusal = formatPhaseSkillRefusal(gate);
  expect(refusal.includes('test-gate-skill'), 'refusal names phase skill').toBe(true);
  expect(refusal.includes('test-repair-batch'), 'refusal names repairs_with').toBe(true);
  const plain = formatPhaseSkillRefusal(phaseOf());
  expect(plain.includes('test-gate-skill'), 'plain refusal names phase skill').toBe(true);
});

});

// ============================================================================
// reviews_with admission helpers (verify-reviews-repairs criterion 1)
// ============================================================================

describe('reviews-with-admission-helpers', () => {

const SYNTHETIC_WORKSPACE_RW = '__workspace-review-admission__';
const RW_PACKAGE_DIR = path.join(tempRoot, '.claude', 'workspaces', SYNTHETIC_WORKSPACE_RW);
const RW_SPEC_DIR = path.join(tempRoot, '.spec', 'workspaces', SYNTHETIC_WORKSPACE_RW);
const RW_ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');

function rwResetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function rwWriteFile(targetPath: string, content: string): void {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, 'utf8');
  rwResetWorkspaceCache();
}

function rwSetupWorkspace(blueprintBody: string): void {
  rwWriteFile(RW_ROOT_STATE_PATH, `---
workspace: ${SYNTHETIC_WORKSPACE_RW}
---

# Root State
`);
  rwWriteFile(
    path.join(RW_PACKAGE_DIR, 'manifest.yaml'),
    `name: ${SYNTHETIC_WORKSPACE_RW}
scope: named
default_artifact_root: ${SYNTHETIC_WORKSPACE_RW}/
default_planning_root: .spec/workspaces/${SYNTHETIC_WORKSPACE_RW}/
`
  );
  rwWriteFile(
    path.join(RW_PACKAGE_DIR, 'blueprints', 'review-admission-fixture.md'),
    blueprintBody
  );
}

function rwTeardownWorkspace(): void {
  fs.rmSync(RW_PACKAGE_DIR, { recursive: true, force: true });
  fs.rmSync(RW_SPEC_DIR, { recursive: true, force: true });
  rwResetWorkspaceCache();
}

function rwPhaseOf(overrides: Partial<ParsedPhase> = {}): ParsedPhase {
  return {
    name: 'content-verify',
    skill: 'test-gate-skill',
    checkpoint: false,
    actor: null,
    scope: null,
    parallelizable: false,
    parallel_with: null,
    ...overrides
  };
}

test('normalizePhase parses and lowercases reviews_with and reviews_route', () => {
  rwSetupWorkspace(`---
name: review-admission-fixture
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE_RW}
workspace_scope: named
phases:
  - name: content-verify
    skill: test-gate-skill
    checkpoint: false
    repairs_with: test-repair-batch
    reviews_with: Test-Review-Copy
    reviews_route: Satellite
---

# Review Admission Fixture
`);

  try {
    const phases = parseBlueprintPhases('review-admission-fixture');
    expect(phases, 'Should parse fixture blueprint').not.toBeNull();
    if (!phases) throw new Error('unreachable');
    expect(phases[0].reviews_with, 'reviews_with parsed lowercased').toBe('test-review-copy');
    expect(phases[0].reviews_route, 'reviews_route parsed verbatim').toBe('Satellite');
  } finally {
    rwTeardownWorkspace();
  }
});

test('phaseAdmitsSkill admits the reviews_with skill and only with the key present', () => {
  const gate = rwPhaseOf({ repairs_with: 'test-repair-batch', reviews_with: 'test-review-copy' });
  expect(phaseAdmitsSkill(gate, 'test-review-copy'), 'reviews_with admitted').toBe(true);
  expect(phaseAdmitsSkill(gate, 'Test-Review-Copy'), 'reviews_with match is case-insensitive').toBe(true);
  expect(phaseAdmitsSkill(gate, 'test-gate-skill'), 'phase skill still admitted').toBe(true);
  expect(phaseAdmitsSkill(gate, 'test-repair-batch'), 'repairs_with still admitted').toBe(true);
  const plain = rwPhaseOf({ repairs_with: 'test-repair-batch' });
  expect(phaseAdmitsSkill(plain, 'test-review-copy'), 'a phase without reviews_with does not admit the review skill').toBe(false);
});

test('phaseRouteForSkill returns reviews_route for the reviews_with skill only', () => {
  const gate = rwPhaseOf({ route: 'verify', repairs_with: 'test-repair-batch', reviews_with: 'test-review-copy', reviews_route: 'satellite' });
  expect(phaseRouteForSkill(gate, 'test-review-copy'), 'reviews_with skill reads reviews_route').toBe('satellite');
  expect(phaseRouteForSkill(gate, 'test-gate-skill'), 'phase skill still reads phase.route').toBe('verify');
  expect(phaseRouteForSkill(gate, 'test-repair-batch'), 'repairs_with reads no route').toBeUndefined();
  const noReviewRoute = rwPhaseOf({ route: 'verify', reviews_with: 'test-review-copy' });
  expect(phaseRouteForSkill(noReviewRoute, 'test-review-copy'), 'absent reviews_route yields undefined').toBeUndefined();
});

test('formatPhaseSkillRefusal names the reviews_with skill beside repairs_with', () => {
  const gate = rwPhaseOf({ repairs_with: 'test-repair-batch', reviews_with: 'test-review-copy' });
  const refusal = formatPhaseSkillRefusal(gate);
  expect(refusal.includes('test-gate-skill'), 'refusal names phase skill').toBe(true);
  expect(refusal.includes('test-repair-batch'), 'refusal names repairs_with').toBe(true);
  expect(refusal.includes('test-review-copy'), 'refusal names reviews_with').toBe(true);
});

});
