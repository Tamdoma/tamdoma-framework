#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { createTempProjectRoot } from './harness/temp-project-root';
import { spawnSync } from 'child_process';
import type { HandoffObject, InputManifest, OperatorInvariantDeclaration, ResolverReport } from '../types/contracts';
import { test, finish } from './harness/test-harness';
import { assertEqual, assertTrue } from './harness/asserts';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('handoff-resolver-');
const tempRoot = project.root;
for (const subtree of [['skills'], ['workspaces'], ['extensions'], ['schemas'], ['workflow']]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const {
  draft,
  loadSkillDependencies,
  validateUserOverlayShape
} = require('../infrastructure/handoff-resolver') as typeof import('../infrastructure/handoff-resolver');
const { loadSubroutineInputs } = require('../infrastructure/subroutine-registry') as typeof import('../infrastructure/subroutine-registry');
const { validateHandoffSchema } = require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
const { activeWorkspace, resetWorkspaceCache, resolveInRepo, rootSpecPath } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { writeActiveWorkspaceState } = require('./harness/state-fixtures') as typeof import('./harness/state-fixtures');
const { parseBlueprintPhases } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');

function assertContains(haystack: string, needle: string, msg: string): void {
  if (!haystack.includes(needle)) {
    throw new Error(`${msg}: expected "${haystack}" to contain "${needle}"`);
  }
}

function assertField(report: ResolverReport, key: string, bucket: 'resolved_fields' | 'ambiguous_fields' | 'missing_fields'): void {
  if (!report[bucket].some(field => field.key === key)) {
    throw new Error(`Expected ${bucket} to contain ${key}. Report: ${JSON.stringify(report, null, 2)}`);
  }
}

interface TestPageAssemblyFidelitySource {
  path: string;
  authority: 'canonical';
  surface: 'page';
  page_id: string;
}

const TEST_DIR = resolveInRepo('.temp', 'handoff-resolver-tests');
const BLUEPRINT_MOCKUP_DIR = rootSpecPath('workspaces', 'website', 'deliverables', 'design', 'mockups', 'handoff-resolver-tests');
const CONFIG_PATH = rootSpecPath('config.md');
const STATE_PATH = rootSpecPath('orchestrator', 'state.md');
const childEnvironment = { ...process.env, CLAUDE_PROJECT_DIR: tempRoot };

function setup(): void {
  fs.rmSync(TEST_DIR, { recursive: true, force: true });
  fs.rmSync(BLUEPRINT_MOCKUP_DIR, { recursive: true, force: true });
  fs.mkdirSync(TEST_DIR, { recursive: true });
}

function cleanup(): void {
  fs.rmSync(TEST_DIR, { recursive: true, force: true });
  fs.rmSync(BLUEPRINT_MOCKUP_DIR, { recursive: true, force: true });
}

function existsFromSet(paths: string[]): (repoRelativePath: string) => boolean {
  const normalized = new Set(paths.map(value => value.replace(/^\/+/, '')));
  return (repoRelativePath: string): boolean => normalized.has(repoRelativePath.replace(/^\/+/, ''));
}

function setWorkspace(workspace: string | null): void {
  writeActiveWorkspaceState(STATE_PATH, workspace);
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: direct', '---'].join('\n'), 'utf8');
}

type OutputPathKey = 'log_path' | 'deliverable_path' | 'deliverable_dir';

function draftWithOutputPath(key: OutputPathKey, value: string): ResolverReport {
  const outputs: NonNullable<HandoffObject['outputs']> = {
    log_path: '.spec/test/logs/path-policy.md',
    deliverable_path: '.spec/test/deliverables/path-policy.md'
  };
  if (key === 'deliverable_dir') {
    delete outputs.deliverable_path;
  }
  outputs[key] = value;

  return draft({
    skillName: 'test-subroutine-stub',
    mode: 'direct',
    manifest: { required: [] },
    dependencyRegistry,
    userOverlay: { outputs }
  });
}

function setBlueprintState(blueprint: string, phase: string): void {
  const workspace = blueprint.split('/')[0];
  const workspaceStatePath = rootSpecPath('workspaces', workspace, 'orchestrator', 'state.md');
  writeActiveWorkspaceState(STATE_PATH, workspace);
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  fs.mkdirSync(path.dirname(workspaceStatePath), { recursive: true });
  const phaseIndex = parseBlueprintPhases(blueprint)?.findIndex((candidate) => candidate.name === phase) ?? -1;
  fs.writeFileSync(workspaceStatePath, [
    '---',
    'mode: blueprint',
    `blueprint: ${blueprint}`,
    `phase: ${phase}`,
    `current_phase_index: ${phaseIndex}`,
    'selected_extension_ids: []',
    '---'
  ].join('\n'), 'utf8');
}

function assertThrowsWith(fn: () => void, expected: string, message: string): void {
  try {
    fn();
  } catch (error) {
    assertContains(error instanceof Error ? error.message : String(error), expected, message);
    return;
  }
  throw new Error(`${message}: expected function to throw`);
}

function restoreWorkspace(): void {
  fs.rmSync(CONFIG_PATH, { force: true });
  fs.rmSync(STATE_PATH, { force: true });
  resetWorkspaceCache();
}

function cleanupFixture(): void {
  resetWorkspaceCache();
  project.cleanup();
}

const dependencyRegistry = {
  input_producers: {
    ia_path: {
      producer_skill: 'arch-create-ia',
      output_path_pattern: '/.spec/workspaces/[workspace]/deliverables/architecture/ia/[project].md',
      canonical_paths: ['/.spec/workspaces/[workspace]/deliverables/architecture/ia/[project].md']
    },
    writer_content_path: {
      producer_skill: 'write-content',
      format: 'directory',
      output_path_pattern: '/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/',
      canonical_paths: ['/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/']
    },
    team_data_path: {
      producer_skill: null,
      output_path_pattern: '/.spec/shared/business/team/team-data.json',
      shared_business_mode: 'candidate'
    },
    services_path: {
      producer_skill: null,
      output_path_pattern: '/.spec/shared/business/services/',
      shared_business_mode: 'candidate'
    },
    media_path: {
      producer_skill: null,
      output_path_pattern: '/.spec/shared/business/media/photos/',
      resolver_skip: true
    },
    chosen_variant_path: {
      producer_skill: 'design-create-mockup',
      output_path_pattern: '/.temp/handoff-resolver-tests/variant-*-*.html'
    }
  }
};

console.log('Handoff Resolver Tests');
console.log('======================');
console.log('');

setup();

test('single-file input resolves from canonical path and records verification action', () => {
  const manifest: InputManifest = {
    required: [{ key: 'ia_path', type: 'path', description: 'IA' }]
  };
  const report = draft({
    skillName: 'write-content',
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'content',
    blueprintPhases: [],
    workspace: 'acme',
    project: 'acme-plumbing',
    manifest,
    dependencyRegistry,
    fileExists: existsFromSet(['.spec/workspaces/acme/deliverables/architecture/ia/acme-plumbing.md'])
  });

  assertEqual(report.status, 'RESOLVED', 'Should resolve');
  assertField(report, 'ia_path', 'resolved_fields');
  assertEqual(report.draft_handoff.inputs?.ia_path, '/.spec/workspaces/acme/deliverables/architecture/ia/acme-plumbing.md', 'Should use canonical path');
  assertEqual(report.verification_actions.length, 1, 'Should require one verification action');
});

test('directory input resolves from canonical path', () => {
  const manifest: InputManifest = {
    required: [{ key: 'writer_content_path', type: 'path', description: 'Content directory' }]
  };
  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'blueprint',
    workspace: 'acme',
    project: 'acme-plumbing',
    manifest,
    dependencyRegistry,
    fileExists: existsFromSet(['.spec/workspaces/acme/deliverables/writing/pages/acme-plumbing/'])
  });

  assertEqual(report.status, 'RESOLVED', 'Should resolve directory');
  assertEqual(report.draft_handoff.inputs?.writer_content_path, '/.spec/workspaces/acme/deliverables/writing/pages/acme-plumbing/', 'Should use directory path');
});

test('deliverable-backed existing input is resolved and verification-required', () => {
  const manifest: InputManifest = {
    required: [{ key: 'content', type: 'object', source: 'deliverable', description: 'Content object' }]
  };
  const report = draft({
    skillName: 'design-create-mockup',
    mode: 'direct',
    manifest,
    dependencyRegistry,
    existingHandoff: { inputs: { content: { headline: 'Hello' } } }
  });

  assertEqual(report.status, 'RESOLVED', 'Should accept deliverable-backed object from existing handoff');
  assertEqual(report.resolved_fields[0].verification_required, true, 'Deliverable-backed input must require verification');
});

test('overlay objective and output path are preserved verbatim', () => {
  const manifest: InputManifest = {
    required: [],
    optional: [{ key: 'style_notes', type: 'string', description: 'Style notes' }]
  };
  const report = draft({
    skillName: 'write-content',
    mode: 'blueprint',
    manifest,
    dependencyRegistry,
    userOverlay: validateUserOverlayShape({
      objective: 'Custom objective',
      outputs: {
        deliverable_path: '/.spec/custom/out.md',
        log_path: '/.spec/custom/log.md'
      },
      inputs: {
        style_notes: 'Keep the client wording intact'
      }
    })
  });

  assertEqual(report.draft_handoff.objective, 'Custom objective', 'Objective should round-trip');
  assertEqual(report.draft_handoff.outputs?.deliverable_path, '/.spec/custom/out.md', 'Output path should round-trip');
  assertEqual(report.draft_handoff.inputs?.style_notes, 'Keep the client wording intact', 'Optional overlay input should round-trip');
});

test('resolver output overlay matches the complete spec, temp, and named-root key matrix', () => {
  try {
    setWorkspace('website');
    for (const key of ['log_path', 'deliverable_path', 'deliverable_dir'] as const) {
      for (const value of ['.spec/path-policy/out.md', '/.spec/path-policy/out.md', '.temp/path-policy/out.md', '/.temp/path-policy/out.md']) {
        assertEqual(draftWithOutputPath(key, value).draft_handoff.outputs?.[key], value, `${key} should preserve ${value}`);
      }
    }
    for (const key of ['deliverable_path', 'deliverable_dir'] as const) {
      for (const value of ['website', 'website/', '/website', '/website/', 'website/project/out.md', '/website/project/out.md']) {
        assertEqual(draftWithOutputPath(key, value).draft_handoff.outputs?.[key], value, `${key} should preserve active root ${value}`);
      }
    }
    for (const value of ['website', 'website/logs/run.md', '/website/logs/run.md']) {
      assertThrowsWith(() => draftWithOutputPath('log_path', value), 'Invalid output path for outputs.log_path', `log_path should reject ${value}`);
    }
  } finally {
    restoreWorkspace();
  }
});

test('resolver output overlay rejects inactive, global, missing, and arbitrary roots', () => {
  const cases: Array<{ workspace: string | null; value: string }> = [
    { workspace: 'website', value: 'seo/' },
    { workspace: 'website', value: 'websites/project' },
    { workspace: 'global', value: 'global/project' },
    { workspace: null, value: 'website/project' },
    { workspace: 'website', value: 'arbitrary/project' }
  ];
  try {
    for (const testCase of cases) {
      setWorkspace(testCase.workspace);
      for (const key of ['deliverable_path', 'deliverable_dir'] as const) {
        assertThrowsWith(() => draftWithOutputPath(key, testCase.value), `Invalid output path for outputs.${key}`, `${key} should reject ${testCase.value}`);
      }
    }
  } finally {
    restoreWorkspace();
  }
});

test('resolver accepts seo deliverables and refuses seo logs', () => {
  try {
    setWorkspace('seo');
    for (const key of ['deliverable_path', 'deliverable_dir'] as const) {
      assertEqual(draftWithOutputPath(key, 'seo/').draft_handoff.outputs?.[key], 'seo/', `${key} should preserve seo/`);
    }
    assertThrowsWith(() => draftWithOutputPath('log_path', 'seo/logs/run.md'), 'Invalid output path for outputs.log_path', 'seo log_path should remain restricted');
  } finally {
    restoreWorkspace();
  }
});

test('workspace cache reset reverses the named-root output verdict after sentinel replacement', () => {
  try {
    setWorkspace('website');
    assertEqual(activeWorkspace(), 'website', 'First workspace should warm the cache');
    writeActiveWorkspaceState(STATE_PATH, 'seo');

    assertThrowsWith(() => draftWithOutputPath('deliverable_dir', 'website/'), 'Invalid output path for outputs.deliverable_dir', 'Prior workspace root should be rejected');
    assertEqual(draftWithOutputPath('deliverable_dir', 'seo/').draft_handoff.outputs?.deliverable_dir, 'seo/', 'Replacement workspace root should be accepted');
  } finally {
    restoreWorkspace();
  }
});

test('missing overlay path becomes ambiguous without blueprint substitution', () => {
  const manifest: InputManifest = {
    required: [{ key: 'ia_path', type: 'path', description: 'IA' }]
  };
  const report = draft({
    skillName: 'write-content',
    mode: 'blueprint',
    workspace: 'acme',
    project: 'acme-plumbing',
    manifest,
    dependencyRegistry,
    userOverlay: { inputs: { ia_path: '/.spec/workspaces/acme/deliverables/architecture/ia/missing.md' } },
    fileExists: existsFromSet(['.spec/workspaces/acme/deliverables/architecture/ia/acme-plumbing.md'])
  });

  assertEqual(report.status, 'AMBIGUOUS', 'Missing overlay path should be ambiguous');
  assertField(report, 'ia_path', 'ambiguous_fields');
  assertEqual(report.draft_handoff.inputs?.ia_path, undefined, 'Resolver must not substitute blueprint default');
  assertEqual(report.ambiguous_fields[0].reason, 'invalid_overlay_missing_on_disk', 'Should explain missing overlay');
});

test('optional overlay path with path-security failure becomes ambiguous without throwing', () => {
  const manifest: InputManifest = {
    required: [],
    optional: [{ key: 'style_path', type: 'path', description: 'Style guide' }]
  };
  const report = draft({
    skillName: 'write-content',
    mode: 'direct',
    manifest,
    dependencyRegistry,
    userOverlay: { inputs: { style_path: 'C:\\bad.md' } }
  });

  assertEqual(report.status, 'AMBIGUOUS', 'Invalid optional overlay path should be ambiguous');
  assertField(report, 'style_path', 'ambiguous_fields');
  assertEqual(report.ambiguous_fields[0].reason, 'invalid_overlay_path_security', 'Should explain path-security failure');
  assertEqual(report.draft_handoff.inputs?.style_path, undefined, 'Invalid optional overlay should not be copied');
});

test('optional overlay path missing on disk becomes ambiguous without substitution', () => {
  const manifest: InputManifest = {
    required: [],
    optional: [{ key: 'style_path', type: 'path', description: 'Style guide' }]
  };
  const report = draft({
    skillName: 'write-content',
    mode: 'direct',
    manifest,
    dependencyRegistry,
    userOverlay: { inputs: { style_path: '/.spec/custom/style.md' } },
    fileExists: existsFromSet([])
  });

  assertEqual(report.status, 'AMBIGUOUS', 'Missing optional overlay path should be ambiguous');
  assertField(report, 'style_path', 'ambiguous_fields');
  assertEqual(report.ambiguous_fields[0].reason, 'invalid_overlay_missing_on_disk', 'Should explain missing optional overlay');
  assertEqual(report.orchestrator_next_steps[0].type, 'fix_overlay', 'Should request overlay repair');
  assertEqual(report.draft_handoff.inputs?.style_path, undefined, 'Missing optional overlay should not be copied');
});

test('shared-business non-exact services contract is ambiguous', () => {
  const manifest: InputManifest = {
    required: [{ key: 'services_path', type: 'path', description: 'Services data' }]
  };
  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'direct',
    manifest,
    dependencyRegistry,
    fileExists: existsFromSet([
      '.spec/shared/business/services/plumbing.md',
      '.spec/shared/business/services/emergency.md'
    ])
  });

  assertEqual(report.status, 'AMBIGUOUS', 'Shared-business candidate should not auto-resolve');
  assertEqual(report.ambiguous_fields[0].reason, 'no_contract_for_shared_business_candidate', 'Should use shared-business ambiguity reason');
});

test('subroutine manifest reports missing subroutine-declared inputs', () => {
  const manifest = loadSubroutineInputs('dev-build-astro', 'phases/component-build');
  assertTrue(manifest, 'Expected real component-build subroutine manifest');

  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'direct',
    subroutines: ['phases/component-build'],
    manifest,
    dependencyRegistry
  });

  assertEqual(report.status, 'MISSING', 'Subroutine manifest should produce missing inputs');
  assertTrue(report.missing_fields.length > 0, 'Expected at least one missing subroutine field');
});

test('delta scope and excluded items pass through without re-resolving keys', () => {
  const manifest: InputManifest = {
    required: [{ key: 'ia_path', type: 'path', description: 'IA' }]
  };
  const delta = {
    enabled: true,
    reason: 'revision',
    base_handoff_id: 'base',
    items_in_scope: ['homepage'],
    items_excluded: ['ia_path'],
    apply_to: 'handoff',
    selection_reason: 'user request',
    generated_at: '2026-04-24T00:00:00.000Z'
  };
  const report = draft({
    skillName: 'write-content',
    mode: 'direct',
    workspace: 'acme',
    project: 'acme-plumbing',
    manifest,
    dependencyRegistry,
    deltaScope: delta,
    fileExists: existsFromSet(['.spec/workspaces/acme/deliverables/architecture/ia/acme-plumbing.md'])
  });

  assertEqual(report.draft_handoff.inputs?.ia_path, undefined, 'Excluded input should not be re-resolved');
  assertEqual(report.draft_handoff.delta?.items_excluded, delta.items_excluded, 'Delta exclusions should pass through');
});

test('active workspace invariants auto-populate draft handoff from resolver-owned declarations', () => {
  const invariant: OperatorInvariantDeclaration = {
    id: 'INV-1',
    declared_at: { phase: 'alpha', skill: 'write-content' },
    status: 'active',
    verify_recipe: { kind: 'artifact-presence', path: '.spec/shared/business/example.md' },
    path: '.spec/workspaces/acme/orchestrator/invariants/INV-1.md'
  };

  try {
    setWorkspace('acme');
    const report = draft({
      skillName: 'write-content',
      mode: 'blueprint',
      phase: 'content',
      workspace: 'acme',
      manifest: { required: [] },
      dependencyRegistry,
      loadInvariants: () => [invariant]
    });

    assertEqual(JSON.stringify(report.draft_handoff.operator_invariant_refs), JSON.stringify(['INV-1']), 'Should carry active invariant refs');
  } finally {
    restoreWorkspace();
  }
});

test('active workspace invariant auto-population releases superseded predecessors', () => {
  const predecessor: OperatorInvariantDeclaration = {
    id: 'INV-1',
    declared_at: { phase: 'alpha', skill: 'write-content' },
    status: 'superseded',
    superseded_by: 'INV-2',
    verify_recipe: { kind: 'artifact-presence', path: '.spec/shared/business/old-example.md' },
    path: '.spec/workspaces/acme/orchestrator/invariants/INV-1.md'
  };
  const successor: OperatorInvariantDeclaration = {
    id: 'INV-2',
    declared_at: { phase: 'alpha', skill: 'write-content' },
    status: 'active',
    verify_recipe: { kind: 'artifact-presence', path: '.spec/shared/business/example.md' },
    path: '.spec/workspaces/acme/orchestrator/invariants/INV-2.md'
  };

  try {
    setWorkspace('acme');
    const report = draft({
      skillName: 'write-content',
      mode: 'blueprint',
      phase: 'content',
      workspace: 'acme',
      manifest: { required: [] },
      dependencyRegistry,
      loadInvariants: () => [predecessor, successor]
    });

    assertEqual(JSON.stringify(report.draft_handoff.operator_invariant_refs), JSON.stringify(['INV-2']), 'Should carry successor without superseded predecessor');
  } finally {
    restoreWorkspace();
  }
});

test('active duplicate-skill phase derives phase and scope for handoff, inputs, and invariants', () => {
  const invariant: OperatorInvariantDeclaration = {
    id: 'INV-EXECUTE',
    declared_at: { phase: 'analytics-apply-preflight', skill: 'arch-create-analytics-config' },
    applies_to: {
      phases: ['analytics-apply-execute'],
      skills: ['arch-create-analytics-config'],
      scopes: ['execute']
    },
    status: 'active',
    verify_recipe: { kind: 'artifact-presence', path: '.spec/shared/business/analytics.md' },
    path: '.spec/workspaces/website/orchestrator/invariants/INV-EXECUTE.md'
  };

  try {
    setBlueprintState('website/local-business-website', 'analytics-apply-execute');
    const report = draft({
      skillName: 'arch-create-analytics-config',
      mode: 'blueprint',
      blueprint: 'local-business-website',
      manifest: { required: [] },
      dependencyRegistry,
      loadInvariants: () => [invariant]
    });

    assertEqual(report.draft_handoff.phase, 'analytics-apply-execute', 'Should derive active phase');
    assertEqual(report.draft_handoff.scope, 'execute', 'Should derive active scope');
    assertEqual(report.draft_handoff.inputs?.mode, 'apply', 'Should use derived phase inputs');
    assertEqual(JSON.stringify(report.draft_handoff.operator_invariant_refs), JSON.stringify(['INV-EXECUTE']), 'Should use derived invariant identity');
  } finally {
    restoreWorkspace();
  }
});

test('non-matching active phase leaves omitted identity unchanged', () => {
  try {
    setBlueprintState('website/local-business-website', 'information-architecture');
    const report = draft({
      skillName: 'admin-select-blueprint',
      mode: 'blueprint',
      blueprint: 'local-business-website',
      manifest: { required: [] },
      dependencyRegistry
    });
    assertEqual(report.draft_handoff.phase, undefined, 'Should not derive phase for a different skill');
    assertEqual(report.draft_handoff.scope, undefined, 'Should not derive scope for a different skill');
  } finally {
    restoreWorkspace();
  }
});

test('explicit earlier Lens phase is valid while mockups refine is active', () => {
  try {
    setBlueprintState('website/local-business-website', 'mockups-refine');
    const report = draft({
      skillName: 'dev-lens-connector',
      mode: 'blueprint',
      blueprint: 'local-business-website',
      phase: 'lens-client-review',
      subroutines: ['connectors/resolve'],
      manifest: { required: [] },
      dependencyRegistry
    });
    assertEqual(report.draft_handoff.phase, 'lens-client-review', 'Should preserve explicit earlier phase');
    assertEqual(report.draft_handoff.skill, 'dev-lens-connector', 'Should preserve target phase skill');
    assertEqual(JSON.stringify(report.draft_handoff.subroutines), JSON.stringify(['connectors/resolve']), 'Should preserve Lens resolve target');
  } finally {
    restoreWorkspace();
  }
});

test('site review checkpoint permits the explicit earlier Astro annotation producer', () => {
  try {
    setBlueprintState('website/local-business-website', 'site-client-review');
    const report = draft({
      skillName: 'dev-build-astro',
      mode: 'blueprint',
      blueprint: 'local-business-website',
      phase: 'development-page-assembly',
      scope: 'page-assembly',
      subroutines: ['targeted/apply-site-annotations'],
      phaseInputs: { annotations_path: '/.spec/workspaces/website/deliverables/development/site/site-review/round-001/annotations.json' },
      manifest: { required: [] },
      dependencyRegistry
    });
    assertEqual(report.draft_handoff.phase, 'development-page-assembly', 'Should preserve earlier Astro phase');
    assertEqual(report.draft_handoff.scope, 'page-assembly', 'Should preserve Astro phase scope');
    assertEqual(JSON.stringify(report.draft_handoff.subroutines), JSON.stringify(['targeted/apply-site-annotations']), 'Should preserve site annotation leaf');
  } finally {
    restoreWorkspace();
  }
});

test('site review checkpoint permits the explicit earlier review deploy action', () => {
  try {
    setBlueprintState('website/local-business-website', 'site-client-review');
    const report = draft({
      skillName: 'dev-cf-workers-deploy',
      mode: 'blueprint',
      blueprint: 'local-business-website',
      phase: 'deployment-bringup',
      scope: 'bring_up',
      subroutines: ['phases/review-deploy'],
      phaseInputs: { deploy_action: 'review_deploy', affected_files: ['src/data/home.json'] },
      manifest: { required: [] },
      dependencyRegistry
    });
    assertEqual(report.draft_handoff.phase, 'deployment-bringup', 'Should preserve earlier deployment phase');
    assertEqual(report.draft_handoff.scope, 'bring_up', 'Should preserve deployment phase scope');
    assertEqual(report.draft_handoff.inputs?.deploy_action, 'review_deploy', 'Should preserve explicit review action');
    assertEqual(JSON.stringify(report.draft_handoff.subroutines), JSON.stringify(['phases/review-deploy']), 'Should preserve review deploy leaf');
  } finally {
    restoreWorkspace();
  }
});

test('site review earlier dispatch rejects contradictory phase scope or skill', () => {
  try {
    setBlueprintState('website/local-business-website', 'site-client-review');
    for (const conflicting of [
      { skillName: 'dev-build-astro', phase: 'development-page-assembly', scope: 'bring_up' },
      { skillName: 'dev-lens-connector', phase: 'deployment-bringup', scope: 'bring_up' }
    ]) {
      assertThrowsWith(() => draft({
        ...conflicting,
        mode: 'blueprint',
        blueprint: 'local-business-website',
        manifest: { required: [] },
        dependencyRegistry
      }), 'Handoff phase identity contradiction', 'Should reject site-review discriminator contradiction');
    }
  } finally {
    restoreWorkspace();
  }
});

test('explicit earlier scoped phase drives phase inputs and invariant selection', () => {
  const invariant: OperatorInvariantDeclaration = {
    id: 'INV-PREFLIGHT',
    declared_at: { phase: 'deployment-prep', skill: 'dev-cf-workers-deploy' },
    applies_to: {
      phases: ['analytics-apply-preflight'],
      skills: ['arch-create-analytics-config'],
      scopes: ['preflight']
    },
    status: 'active',
    verify_recipe: { kind: 'artifact-presence', path: '.spec/shared/business/analytics.md' },
    path: '.spec/workspaces/website/orchestrator/invariants/INV-PREFLIGHT.md'
  };

  try {
    setBlueprintState('website/local-business-website', 'analytics-apply-execute');
    const report = draft({
      skillName: 'arch-create-analytics-config',
      mode: 'blueprint',
      blueprint: 'local-business-website',
      phase: 'analytics-apply-preflight',
      scope: 'preflight',
      manifest: { required: [] },
      dependencyRegistry,
      loadInvariants: () => [invariant]
    });
    assertEqual(report.draft_handoff.inputs?.mode, 'apply', 'Should use explicit target phase inputs');
    assertEqual(JSON.stringify(report.draft_handoff.operator_invariant_refs), JSON.stringify(['INV-PREFLIGHT']), 'Should use explicit target invariant identity');
  } finally {
    restoreWorkspace();
  }
});

test('explicit effective phase identity is carried and contradictions fail against that phase', () => {
  try {
    setBlueprintState('website/local-business-website', 'analytics-apply-execute');
    const matching = draft({
      skillName: 'arch-create-analytics-config',
      mode: 'blueprint',
      blueprint: 'local-business-website',
      phase: 'analytics-apply-execute',
      scope: 'execute',
      manifest: { required: [] },
      dependencyRegistry
    });
    assertEqual(matching.draft_handoff.scope, 'execute', 'Should carry validated explicit scope');

    for (const conflicting of [
      { skillName: 'arch-create-analytics-config', phase: 'analytics-apply-preflight', scope: 'execute' },
      { skillName: 'arch-create-analytics-config', phase: 'analytics-apply-execute', scope: 'preflight' },
      { skillName: 'write-content', phase: 'analytics-apply-execute', scope: 'execute' },
      { skillName: 'arch-create-analytics-config', phase: 'unknown-analytics-phase', scope: 'execute' }
    ]) {
      assertThrowsWith(() => draft({
        ...conflicting,
        mode: 'blueprint',
        blueprint: 'local-business-website',
        manifest: { required: [] },
        dependencyRegistry
      }), 'Handoff phase identity contradiction', 'Should reject explicit identity contradiction');
    }
  } finally {
    restoreWorkspace();
  }
});

test('missing active state preserves omitted identity', () => {
  try {
    restoreWorkspace();
    const report = draft({
      skillName: 'write-content',
      mode: 'blueprint',
      blueprint: 'local-business-website',
      manifest: { required: [] },
      dependencyRegistry
    });
    assertEqual(report.draft_handoff.phase, undefined, 'Missing state phase');
    assertEqual(report.draft_handoff.scope, undefined, 'Missing state scope');
  } finally {
    restoreWorkspace();
  }
});

test('extension-composed active phase derives its inserted identity and inputs', () => {
  const workspaceStatePath = rootSpecPath('workspaces', 'global', 'orchestrator', 'state.md');
  try {
    writeActiveWorkspaceState(STATE_PATH, 'global');
    fs.mkdirSync(path.dirname(workspaceStatePath), { recursive: true });
    fs.writeFileSync(workspaceStatePath, [
      '---',
      'mode: blueprint',
      'blueprint: global/fixture-extension-proof',
      'phase: fixture-evidence-capture',
      'current_phase_index: 1',
      'selected_extension_ids:',
      '  - fixture-extension-proof',
      '---'
    ].join('\n'), 'utf8');
    const report = draft({
      skillName: 'test-verify',
      mode: 'blueprint',
      blueprint: 'fixture-extension-proof',
      manifest: { required: [] },
      dependencyRegistry
    });
    assertEqual(report.draft_handoff.phase, 'fixture-evidence-capture', 'Extension active phase');
    assertEqual(report.draft_handoff.scope, 'fixture-evidence', 'Extension active scope');
    assertEqual(report.draft_handoff.inputs?.fixture_source_path, 'fixture-extension-proof/source.md', 'Extension phase inputs');
  } finally {
    restoreWorkspace();
  }
});

test('media_path is resolver-skipped from declarative host', () => {
  const manifest: InputManifest = {
    required: [{ key: 'media_path', type: 'path', description: 'Media photos' }]
  };
  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'direct',
    manifest,
    dependencyRegistry,
    fileExists: existsFromSet(['.spec/shared/business/media/photos/'])
  });

  assertEqual(report.status, 'RESOLVED', 'Resolver skip should not block');
  assertEqual(report.resolved_fields[0].source, 'resolver_skip', 'Should declare resolver skip owner');
  assertEqual(report.draft_handoff.inputs?.media_path, undefined, 'Resolver must not write media_path when skipped');
});

test('page-assembly derives HOME canonical fidelity source from chosen variant', () => {
  const variantPath = path.join(TEST_DIR, 'variant-01-clean.html');
  fs.writeFileSync(variantPath, '<html><body>mockup</body></html>', 'utf8');
  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'blueprint',
    scope: 'page-assembly',
    workspace: 'website',
    project: 'acme-site',
    manifest: { required: [] },
    dependencyRegistry
  });
  const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

  assertEqual(report.status, 'RESOLVED', 'Chosen variant should resolve page-assembly fidelity source');
  assertField(report, 'fidelity_sources', 'resolved_fields');
  assertEqual(sources.length, 1, 'Should derive one canonical source');
  assertEqual(sources[0].path, '/.temp/handoff-resolver-tests/variant-01-clean.html', 'Should use chosen variant path');
  assertEqual(sources[0].authority, 'canonical', 'Should mark source canonical');
  assertEqual(sources[0].surface, 'page', 'Should mark page surface');
  assertEqual(sources[0].page_id, 'homepage', 'Should key HOME source by page_id');
  assertEqual(JSON.stringify(report.draft_handoff.libraries?.force_load), JSON.stringify(['../_shared/libraries/html-artifact-fidelity.md']), 'Should force-load HTML fidelity library');
});

test('page-assembly chosen variant absence produces non-RESOLVED report', () => {
  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'blueprint',
    scope: 'page-assembly',
    workspace: 'website',
    project: 'acme-site',
    manifest: { required: [] },
    dependencyRegistry,
    fileExists: existsFromSet([])
  });

  assertEqual(report.status, 'MISSING', 'Missing chosen variant should make report non-RESOLVED');
  assertField(report, 'fidelity_sources', 'missing_fields');
  assertEqual(report.missing_fields[0].reason, 'chosen_variant_path_missing', 'Should explain missing chosen variant');
  assertEqual(report.orchestrator_next_steps[0].field, 'chosen_variant_path', 'Should direct repair at chosen variant');
});

test('page-assembly derives HOME canonical fidelity source from overlay chosen variant', () => {
  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'blueprint',
    scope: 'page-assembly',
    workspace: 'website',
    project: 'acme-site',
    manifest: { required: [] },
    dependencyRegistry,
    userOverlay: {
      inputs: {
        chosen_variant_path: '/.temp/handoff-resolver-tests/variant-02-bold.html'
      }
    },
    fileExists: existsFromSet(['.temp/handoff-resolver-tests/variant-02-bold.html'])
  });
  const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

  assertEqual(report.status, 'RESOLVED', 'Overlay chosen variant should resolve page-assembly fidelity source');
  assertField(report, 'fidelity_sources', 'resolved_fields');
  assertEqual(sources.length, 1, 'Should derive one canonical source');
  assertEqual(sources[0].path, '/.temp/handoff-resolver-tests/variant-02-bold.html', 'Should use overlay chosen variant path');
  assertEqual(report.draft_handoff.inputs?.chosen_variant_path, '/.temp/handoff-resolver-tests/variant-02-bold.html', 'Overlay chosen variant should round-trip into inputs');
});

test('page-assembly confirmed chosen variant resolves when multiple variants exist', () => {
  fs.rmSync(TEST_DIR, { recursive: true, force: true });
  fs.mkdirSync(TEST_DIR, { recursive: true });
  fs.writeFileSync(path.join(TEST_DIR, 'variant-01-clean.html'), '<html><body>clean</body></html>', 'utf8');
  fs.writeFileSync(path.join(TEST_DIR, 'variant-02-bold.html'), '<html><body>bold</body></html>', 'utf8');

  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'blueprint',
    scope: 'page-assembly',
    workspace: 'website',
    project: 'acme-site',
    manifest: { required: [] },
    dependencyRegistry,
    userOverlay: {
      inputs: {
        chosen_variant_path: '/.temp/handoff-resolver-tests/variant-02-bold.html'
      }
    }
  });
  const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

  assertEqual(report.status, 'RESOLVED', 'Confirmed chosen variant should beat the producer glob');
  assertEqual(sources.length, 1, 'Should derive one canonical source');
  assertEqual(sources[0].path, '/.temp/handoff-resolver-tests/variant-02-bold.html', 'Should use the confirmed chosen variant');
  assertTrue(report.ambiguous_fields.length === 0, 'Confirmed chosen variant should not produce ambiguity');
});

test('page-assembly existing handoff chosen variant resolves when multiple variants exist', () => {
  fs.rmSync(TEST_DIR, { recursive: true, force: true });
  fs.mkdirSync(TEST_DIR, { recursive: true });
  fs.writeFileSync(path.join(TEST_DIR, 'variant-01-clean.html'), '<html><body>clean</body></html>', 'utf8');
  fs.writeFileSync(path.join(TEST_DIR, 'variant-02-bold.html'), '<html><body>bold</body></html>', 'utf8');

  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'blueprint',
    scope: 'page-assembly',
    workspace: 'website',
    project: 'acme-site',
    manifest: { required: [] },
    dependencyRegistry,
    existingHandoff: {
      inputs: {
        chosen_variant_path: '/.temp/handoff-resolver-tests/variant-01-clean.html'
      }
    }
  });
  const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

  assertEqual(report.status, 'RESOLVED', 'Existing handoff chosen variant should beat the producer glob');
  assertEqual(sources.length, 1, 'Should derive one canonical source');
  assertEqual(sources[0].path, '/.temp/handoff-resolver-tests/variant-01-clean.html', 'Should use the existing handoff chosen variant');
  assertTrue(report.ambiguous_fields.length === 0, 'Existing handoff chosen variant should not produce ambiguity');
});

test('page-assembly blueprint phase chosen variant resolves when multiple variants exist', () => {
  fs.rmSync(TEST_DIR, { recursive: true, force: true });
  fs.mkdirSync(TEST_DIR, { recursive: true });
  fs.writeFileSync(path.join(TEST_DIR, 'variant-01-clean.html'), '<html><body>clean</body></html>', 'utf8');
  fs.writeFileSync(path.join(TEST_DIR, 'variant-02-bold.html'), '<html><body>bold</body></html>', 'utf8');

  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'blueprint',
    scope: 'page-assembly',
    workspace: 'website',
    project: 'acme-site',
    manifest: { required: [] },
    dependencyRegistry,
    phaseInputs: {
      chosen_variant_path: '/.temp/handoff-resolver-tests/variant-02-bold.html'
    }
  });
  const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

  assertEqual(report.status, 'RESOLVED', 'Blueprint phase chosen variant should beat the producer glob without overlay');
  assertEqual(sources.length, 1, 'Should derive one canonical source');
  assertEqual(sources[0].path, '/.temp/handoff-resolver-tests/variant-02-bold.html', 'Should use the phase-declared chosen variant');
  assertEqual(report.draft_handoff.inputs?.chosen_variant_path, '/.temp/handoff-resolver-tests/variant-02-bold.html', 'Phase chosen variant should round-trip into inputs');
  assertTrue(report.ambiguous_fields.length === 0, 'Blueprint phase chosen variant should not produce ambiguity');
});

test('page-assembly real blueprint phase chosen variant resolves from canonical final path', () => {
  setBlueprintState('website/local-business-website', 'development-page-assembly');
  fs.rmSync(BLUEPRINT_MOCKUP_DIR, { recursive: true, force: true });
  fs.mkdirSync(BLUEPRINT_MOCKUP_DIR, { recursive: true });
  fs.writeFileSync(path.join(BLUEPRINT_MOCKUP_DIR, 'variant-01-clean.html'), '<html><body>clean</body></html>', 'utf8');
  fs.writeFileSync(path.join(BLUEPRINT_MOCKUP_DIR, 'variant-02-bold.html'), '<html><body>bold</body></html>', 'utf8');
  fs.writeFileSync(path.join(BLUEPRINT_MOCKUP_DIR, 'final.html'), '<html><body>final</body></html>', 'utf8');
  const existingHandoffPath = path.join(TEST_DIR, 'complete-page-assembly-handoff.json');
  fs.writeFileSync(existingHandoffPath, JSON.stringify({
    inputs: {
      output_path: 'website/handoff-resolver-tests',
      project_name: 'handoff-resolver-tests',
      component_library_path: '/.spec/workspaces/website/deliverables/design/components/handoff-resolver-tests/',
      composition_maps_path: '/.spec/workspaces/website/deliverables/design/compositions/handoff-resolver-tests/',
      writer_content_path: '/.spec/workspaces/website/deliverables/writing/pages/handoff-resolver-tests/',
      analytics_config_path: '/.spec/workspaces/website/deliverables/architecture/analytics-config/handoff-resolver-tests/analytics-config.yaml'
    }
  }), 'utf8');

  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    'dev-build-astro',
    '--mode',
    'blueprint',
    '--blueprint',
    'local-business-website',
    '--phase',
    'development-page-assembly',
    '--scope',
    'page-assembly',
    '--workspace',
    'website',
    '--project',
    'handoff-resolver-tests',
    '--existing-handoff',
    existingHandoffPath
  ], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  assertEqual(result.status, 0, `CLI should pass: ${result.stderr}`);
  const report = JSON.parse(result.stdout) as ResolverReport;
  const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

  assertEqual(report.status, 'RESOLVED', 'Real blueprint phase chosen variant should resolve despite multiple variant files');
  assertEqual(sources.length, 1, 'Should derive one canonical source');
  assertEqual(sources[0].path, '/.spec/workspaces/website/deliverables/design/mockups/handoff-resolver-tests/final.html', 'Should use canonical final path');
  assertEqual(report.draft_handoff.inputs?.chosen_variant_path, '/.spec/workspaces/website/deliverables/design/mockups/handoff-resolver-tests/final.html', 'Draft handoff should carry interpolated final path');
  assertTrue(report.ambiguous_fields.length === 0, 'Real blueprint final path should not produce ambiguity');
  restoreWorkspace();
});

test('resolver documented command surfaces expose project interpolation flag', () => {
  const projectFlag = '[--project <name>]';
  const commandDocs = [
    '.claude/workflow/orchestrator/invoke-contract.md',
    '.claude/workflow/orchestrator/handoff-drafting.md',
    '.claude/workflow/orchestrator/input-resolution.md'
  ];

  for (const commandDoc of commandDocs) {
    assertContains(fs.readFileSync(resolveInRepo(commandDoc), 'utf8'), projectFlag, `${commandDoc} must expose --project`);
  }

  const result = spawnSync('bun', ['.claude/hooks/infrastructure/handoff-resolver.ts'], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  assertTrue(result.status !== 0, 'CLI usage should fail without draft args');
  assertEqual(result.stdout.trim(), '', 'CLI usage failure should not emit stdout JSON');
  assertContains(result.stderr, projectFlag, 'CLI usage must expose --project');
});

test('page-assembly bare producer glob is ambiguous when multiple variants exist', () => {
  fs.rmSync(TEST_DIR, { recursive: true, force: true });
  fs.mkdirSync(TEST_DIR, { recursive: true });
  fs.writeFileSync(path.join(TEST_DIR, 'variant-01-clean.html'), '<html><body>clean</body></html>', 'utf8');
  fs.writeFileSync(path.join(TEST_DIR, 'variant-02-bold.html'), '<html><body>bold</body></html>', 'utf8');

  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'blueprint',
    scope: 'page-assembly',
    workspace: 'website',
    project: 'acme-site',
    manifest: { required: [] },
    dependencyRegistry
  });

  assertEqual(report.status, 'AMBIGUOUS', 'Multiple unconfirmed variants should make report ambiguous');
  assertField(report, 'fidelity_sources', 'ambiguous_fields');
  assertEqual(report.ambiguous_fields[0].reason, 'chosen_variant_path_multiple_candidates', 'Should explain multiple chosen variant candidates');
  assertEqual(report.orchestrator_next_steps[0].field, 'chosen_variant_path', 'Should ask for a confirmed chosen variant');
});

test('page-assembly preserves existing fidelity sources without derivation', () => {
  const existingSources: TestPageAssemblyFidelitySource[] = [{
    path: '/.spec/custom/operator.html',
    authority: 'canonical',
    surface: 'page',
    page_id: 'homepage'
  }];
  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'blueprint',
    scope: 'page-assembly',
    workspace: 'website',
    project: 'acme-site',
    manifest: { required: [] },
    dependencyRegistry,
    existingHandoff: {
      fidelity_sources: existingSources
    }
  });

  assertEqual(report.status, 'RESOLVED', 'Existing fidelity sources should not block');
  assertEqual(JSON.stringify(report.draft_handoff.fidelity_sources), JSON.stringify(existingSources), 'Existing fidelity sources should be preserved');
  assertTrue(!report.resolved_fields.some(field => field.key === 'fidelity_sources'), 'Should not report derivation when existing authority is present');
});

test('page-assembly preserves overlay fidelity sources without derivation', () => {
  const overlaySources: TestPageAssemblyFidelitySource[] = [{
    path: '/.spec/custom/overlay.html',
    authority: 'canonical',
    surface: 'page',
    page_id: 'homepage'
  }];
  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'blueprint',
    scope: 'page-assembly',
    workspace: 'website',
    project: 'acme-site',
    manifest: { required: [] },
    dependencyRegistry,
    userOverlay: {
      fidelity_sources: overlaySources
    }
  });

  assertEqual(report.status, 'RESOLVED', 'Overlay fidelity sources should not block');
  assertEqual(JSON.stringify(report.draft_handoff.fidelity_sources), JSON.stringify(overlaySources), 'Overlay fidelity sources should be preserved');
  assertTrue(!report.resolved_fields.some(field => field.key === 'fidelity_sources'), 'Should not report derivation when overlay authority is present');
});

test('non-page-assembly scope does not derive fidelity sources', () => {
  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'blueprint',
    scope: 'component-build',
    workspace: 'website',
    project: 'acme-site',
    manifest: { required: [] },
    dependencyRegistry,
    fileExists: existsFromSet(['.temp/handoff-resolver-tests/variant-01-clean.html'])
  });

  assertEqual(report.status, 'RESOLVED', 'Non-page-assembly scope should remain resolved');
  assertEqual(report.draft_handoff.fidelity_sources, undefined, 'Should not derive fidelity sources outside page-assembly');
});

test('canonical-path drift source includes the IA verification runbook path', () => {
  const deps = loadSkillDependencies();
  const iaPath = deps.input_producers?.ia_path?.canonical_paths?.[0] || '';
  const kit = fs.readFileSync(resolveInRepo('.claude', 'workflow', 'orchestrator', 'kit', 'input-verification-prompts.md'), 'utf8');
  assertTrue(iaPath.length > 0, 'Expected ia_path canonical path');
  assertContains(kit, iaPath, 'Runbook should contain IA canonical path from machine-readable source');
});

test('complete synthetic handoff isolates verified_inputs hook parity', () => {
  setWorkspace('website');
  const handoff: HandoffObject = {
    $schema: 'handoff-v1',
    id: 'resolver-complete-synthetic',
    skill: 'dev-build-astro',
    mode: 'direct',
    inputs: {
      output_path: 'website/resolver-test',
      project_name: 'resolver-test',
      business_data_path: '.spec/shared/business/'
    },
    outputs: {
      deliverable_dir: '.spec/development/deliverables/resolver-test/',
      log_path: '.spec/development/logs/dev-build-astro/resolver-test.md'
    },
    verified_inputs: ['output_path'],
    user_confirmation: { proceed: true }
  };

  fs.mkdirSync(rootSpecPath('shared', 'business'), { recursive: true });
  const valid = validateHandoffSchema(handoff, 'dev-build-astro');
  assertEqual(valid.valid, true, `Expected verified handoff to pass: ${JSON.stringify(valid.errors)}`);

  const omitted = { ...handoff };
  delete omitted.verified_inputs;
  const invalid = validateHandoffSchema(omitted, 'dev-build-astro');
  assertTrue(invalid.errors.some(error => error.includes('verified_inputs is required')), 'Expected omitted verified_inputs to block');
});

test('unknown overlay top-level key makes CLI exit non-zero without stdout JSON', () => {
  const overlayPath = path.join(TEST_DIR, 'unknown-overlay.json');
  fs.writeFileSync(overlayPath, JSON.stringify({ bad_key: true }), 'utf8');
  const result = spawnSync('bun', ['.claude/hooks/infrastructure/handoff-resolver.ts', 'draft', 'write-content', '--mode', 'direct', '--overlay', overlayPath], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  assertTrue(result.status !== 0, 'CLI should fail');
  assertEqual(result.stdout.trim(), '', 'CLI should not emit JSON on stdout');
  assertContains(result.stderr, 'Unknown overlay top-level key', 'CLI should explain unknown key');
});

test('CLI rejects a requested blueprint that differs from the active effective sequence', () => {
  setBlueprintState('global/fixture-extension-proof', 'fixture-base-start');
  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    'test-verify',
    '--mode',
    'blueprint',
    '--blueprint',
    'website/local-business-website',
    '--phase',
    'fixture-base-start'
  ], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  assertTrue(result.status !== 0, 'CLI should reject blueprint identity mismatch');
  assertEqual(result.stdout.trim(), '', 'CLI mismatch should not emit a draft handoff');
  assertContains(result.stderr, 'Handoff blueprint mismatch', 'CLI should explain the blueprint identity mismatch');
});

test('path-security-invalid overlay output makes CLI exit non-zero', () => {
  const overlayPath = path.join(TEST_DIR, 'bad-output-overlay.json');
  fs.writeFileSync(overlayPath, JSON.stringify({
    outputs: {
      deliverable_path: 'C:\\bad\\out.md'
    }
  }), 'utf8');
  const result = spawnSync('bun', ['.claude/hooks/infrastructure/handoff-resolver.ts', 'draft', 'write-content', '--mode', 'direct', '--overlay', overlayPath], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  assertTrue(result.status !== 0, 'CLI should fail');
  assertContains(result.stderr, 'absolute Windows paths not allowed', 'CLI should explain path security failure');
});

test('CLI writes repeatable --subroutines as ordered plural field without mirror', () => {
  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    'write-content',
    '--mode',
    'direct',
    '--subroutines',
    'prep/extract-unit-specs',
    '--subroutines',
    'units/core-homepage'
  ], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  assertEqual(result.status, 0, `CLI should pass: ${result.stderr}`);
  const report = JSON.parse(result.stdout) as ResolverReport;
  assertEqual(JSON.stringify(report.draft_handoff.subroutines), JSON.stringify(['prep/extract-unit-specs', 'units/core-homepage']), 'Should preserve plural order');
});

test('CLI rejects removed singular selected-target flag', () => {
  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    'write-content',
    '--mode',
    'direct',
    '--subroutine',
    'prep/extract-unit-specs'
  ], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  assertTrue(result.status !== 0, 'CLI should fail');
  assertContains(result.stderr, 'Use repeatable --subroutines for selected targets', 'CLI should explain the plural-only flag');
});

test('CLI carries satellite blueprint phase inputs into deploy handoff', () => {
  setBlueprintState('seo/satellite-network', 'per-site-deploy');
  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    'dev-cf-pages-deploy',
    '--mode',
    'blueprint',
    '--blueprint',
    'satellite-network',
    '--phase',
    'per-site-deploy'
  ], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  assertEqual(result.status, 0, `CLI should pass: ${result.stderr}`);
  const report = JSON.parse(result.stdout) as ResolverReport;
  assertEqual(report.draft_handoff.inputs?.deploy_mode, 'satellite', 'Should carry satellite deploy_mode');
  assertTrue(report.resolved_fields.some(field => field.key === 'deploy_mode' && field.source === 'blueprint_phase'), 'Should report blueprint phase source');
});

test('CLI carries pitch blueprint phase inputs into deploy handoff', () => {
  setBlueprintState('pitch/client-pitch-presentation', 'deploy');
  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    'dev-cf-pages-deploy',
    '--mode',
    'blueprint',
    '--blueprint',
    'client-pitch-presentation',
    '--phase',
    'deploy'
  ], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  assertEqual(result.status, 0, `CLI should pass: ${result.stderr}`);
  const report = JSON.parse(result.stdout) as ResolverReport;
  assertEqual(report.draft_handoff.inputs?.deploy_mode, 'pitch', 'Should carry pitch deploy_mode');
  assertTrue(report.resolved_fields.some(field => field.key === 'deploy_mode' && field.source === 'blueprint_phase'), 'Should report blueprint phase source');
});

test('CLI overlay overrides blueprint phase inputs for required keys', () => {
  setBlueprintState('pitch/client-pitch-presentation', 'deploy');
  const overlayPath = path.join(TEST_DIR, 'phase-input-overlay.json');
  fs.writeFileSync(overlayPath, JSON.stringify({ inputs: { deploy_mode: 'satellite' } }), 'utf8');
  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    'dev-cf-pages-deploy',
    '--mode',
    'blueprint',
    '--blueprint',
    'client-pitch-presentation',
    '--phase',
    'deploy',
    '--overlay',
    overlayPath
  ], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  assertEqual(result.status, 0, `CLI should pass: ${result.stderr}`);
  const report = JSON.parse(result.stdout) as ResolverReport;
  assertEqual(report.draft_handoff.inputs?.deploy_mode, 'satellite', 'Overlay should override phase deploy_mode');
  assertTrue(report.resolved_fields.some(field => field.key === 'deploy_mode' && field.source === 'user_overlay'), 'Should report user overlay source');
  assertTrue(report.missing_fields.some(field => field.key === 'site_id'), 'Satellite variant should be active after overlay');
  assertTrue(!report.missing_fields.some(field => field.key === 'pitch_id'), 'Pitch variant should not be active after overlay');
});

cleanup();
cleanupFixture();

finish();
