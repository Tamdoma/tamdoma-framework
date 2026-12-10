
import * as fs from 'fs';
import * as path from 'path';
import { createTempProjectRoot } from './harness/temp-project-root';
import { copySkillDefinitions } from './harness/skill-definitions';
import { spawnSync } from 'child_process';
import type { HandoffObject, InputManifest, OperatorInvariantDeclaration, ResolverReport, UserOverlay } from '../types/contracts';
import type { ParsedPhase } from '../infrastructure/phase-actor';
import { afterAll, describe, test, expect } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('handoff-resolver-');
const tempRoot = project.root;
copySkillDefinitions(sourceRoot, tempRoot);
for (const subtree of [['workspaces'], ['extensions'], ['schemas'], ['workflow']]) {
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
const { validateHandoffSchema, createHandoffValidationContext } = require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
const { extractH2Sections } = require('../validation/validate-body-blocks') as typeof import('../validation/validate-body-blocks');
const { collectObligations } = require('../infrastructure/deliverable-verification') as typeof import('../infrastructure/deliverable-verification');
const { activeWorkspace, repoRelativePath, resetWorkspaceCache, resolveInRepo, rootSpecPath } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { resolveAnalysisDirectory } = require('../../skills/test-audit-technical-seo/scripts/prepare-analysis-directory') as typeof import('../../skills/test-audit-technical-seo/scripts/prepare-analysis-directory');
const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths') as typeof import('../../skills/_shared/libraries/repo-paths');
resetRepoRootCache();
const { writeActiveWorkspaceState, resolvedEffectivePhases } = require('./harness/state-fixtures') as typeof import('./harness/state-fixtures');
const { parseBlueprintPhases, invalidatePhaseSkillCache } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { getSkillInputs } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');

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

const TEST_DIR = path.join(tempRoot, '.temp', 'handoff-resolver-tests');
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

test('data extraction finalize binds the checker inputs for websites and offers', () => {
  const cases = [
    { workspace: 'website', name: 'local-business-website', projectName: 'test-site', paths: {
      writer_content_path: '/.spec/workspaces/website/deliverables/writing/pages/test-site/',
      composition_maps_path: '/.spec/workspaces/website/deliverables/design/compositions/test-site/',
    } },
    { workspace: 'landing-pages', name: 'advertising-landing-page', projectName: 'offer-a', paths: {
      landing_copy_path: '/.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/offer-a/',
    } },
  ];
  for (const { workspace, name, projectName, paths } of cases) {
    const blueprint = `${workspace}/${name}`;
    const phases = parseBlueprintPhases(blueprint);
    expect(phases).not.toBeNull();
    const componentMap = `/.spec/workspaces/${workspace}/deliverables/design/components/${projectName}/_component-map.json`;
    const checkerPaths = { component_map: componentMap, ...paths };
    const manifestPath = workspace === 'website' ? 'website/manifest.yaml'
      : `/.spec/workspaces/${workspace}/context/development/${projectName}/manifest.yaml`;
    const offerBindings = workspace === 'landing-pages' ? { offer_slug: projectName } : null;
    const report = draft({
      skillName: 'dev-build-astro', mode: 'blueprint', blueprint, project: projectName, workspace,
      phase: 'development-data-extraction-finalize', scope: 'data-extraction-finalize',
      blueprintPhases: phases!,
      blueprintBindings: offerBindings ?? {},
      existingHandoff: {
        id: 'checker-finalize',
        inputs: { manifest_path: manifestPath, output_path: 'website' },
      },
      dependencyRegistry: loadSkillDependencies(),
      fileExists: existsFromSet(['website', manifestPath, ...Object.values(checkerPaths)]),
      loadInvariants: () => [],
    });
    expect(report.status).toBe('RESOLVED');
    expect(report.draft_handoff.inputs).toMatchObject({ ...checkerPaths, ...offerBindings });
  }
});

function setWorkspace(workspace: string | null): void {
  writeActiveWorkspaceState(STATE_PATH, workspace);
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: direct', '---'].join('\n'), 'utf8');
}

type OutputPathKey = 'log_path' | 'deliverable_dir';

function draftWithOutputPath(key: OutputPathKey, value: string): ResolverReport {
  const outputs: NonNullable<HandoffObject['outputs']> = {
    log_path: '.temp/handoff-resolver-tests/path-policy.md',
    deliverable_dir: '.spec/test/deliverables/'
  };
  outputs[key] = value;

  return draft({
    skillName: 'test-subroutine-stub',
    mode: 'direct',
    manifest: { required: [] },
    dependencyRegistry,
    userOverlay: { outputs }
  });
}

function setBlueprintState(blueprint: string, phase: string, blueprintBindings?: Record<string, string>): void {
  const workspace = blueprint.split('/')[0];
  const workspaceStatePath = rootSpecPath('workspaces', workspace, 'orchestrator', 'state.md');
  writeActiveWorkspaceState(STATE_PATH, workspace);
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  fs.mkdirSync(path.dirname(workspaceStatePath), { recursive: true });
  const phaseIndex = parseBlueprintPhases(blueprint)?.findIndex((candidate) => candidate.name === phase) ?? -1;
  const bindingsBlock = blueprintBindings === undefined
    ? []
    : [
        'blueprint_bindings:',
        ...Object.entries(blueprintBindings).map(([key, value]) => `  ${key}: ${value}`)
      ];
  fs.writeFileSync(workspaceStatePath, [
    '---',
    'mode: blueprint',
    `blueprint: ${blueprint}`,
    `phase: ${phase}`,
    `current_phase_index: ${phaseIndex}`,
    ...bindingsBlock,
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
  resetRepoRootCache();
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
      output_path_pattern: '/.spec/workspaces/[workspace]/deliverables/development/data/team-data.json',
      canonical_paths: ['/.spec/workspaces/[workspace]/deliverables/development/data/team-data.json']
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
    },
    slug_dir: {
      producer_skill: 'test-subroutine-stub',
      output_path_pattern: '/.spec/workspaces/[workspace]/deliverables/testing/slug-dir/[project_slug]/'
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
    fileExists: existsFromSet(['.spec/workspaces/acme/deliverables/architecture/ia/acme-plumbing.md']),
    userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md', deliverable_dir: '.spec/test/deliverables/' } }
  });

  expect(report.status, 'Should resolve').toBe('RESOLVED');
  assertField(report, 'ia_path', 'resolved_fields');
  expect(report.draft_handoff.inputs?.ia_path, 'Should use canonical path').toBe('/.spec/workspaces/acme/deliverables/architecture/ia/acme-plumbing.md');
  expect(report.verification_actions.length, 'Should require one verification action').toBe(1);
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
    fileExists: existsFromSet(['.spec/workspaces/acme/deliverables/writing/pages/acme-plumbing/']),
    userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
  });

  expect(report.status, 'Should resolve directory').toBe('RESOLVED');
  expect(report.draft_handoff.inputs?.writer_content_path, 'Should use directory path').toBe('/.spec/workspaces/acme/deliverables/writing/pages/acme-plumbing/');
});

test('team data path resolves from workspace deliverable path', () => {
  const manifest: InputManifest = {
    required: [{ key: 'team_data_path', type: 'path' }]
  };
  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'direct',
    workspace: 'acme',
    manifest,
    dependencyRegistry,
    fileExists: existsFromSet(['.spec/workspaces/acme/deliverables/development/data/team-data.json']),
    userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
  });

  expect(report.status, 'Should resolve').toBe('RESOLVED');
  expect(report.draft_handoff.inputs?.team_data_path, 'Should use workspace deliverable path').toBe('/.spec/workspaces/acme/deliverables/development/data/team-data.json');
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
    existingHandoff: { id: 'hr-existing-content', inputs: { content: { headline: 'Hello' } } },
    userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md', deliverable_dir: '.spec/test/deliverables/' } }
  });

  expect(report.status, 'Should accept deliverable-backed object from existing handoff').toBe('RESOLVED');
  expect(report.resolved_fields[0].verification_required, 'Deliverable-backed input must require verification').toBe(true);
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
        deliverable_dir: '/.spec/custom/out/',
        log_path: '/.spec/custom/log.md'
      },
      inputs: {
        style_notes: 'Keep the client wording intact'
      }
    })
  });

  expect(report.draft_handoff.objective, 'Objective should round-trip').toBe('Custom objective');
  expect(report.draft_handoff.outputs?.deliverable_dir, 'Output dir should round-trip').toBe('/.spec/custom/out/');
  expect(report.draft_handoff.inputs?.style_notes, 'Optional overlay input should round-trip').toBe('Keep the client wording intact');
});

test('resolver output overlay matches the complete spec, temp, and named-root key matrix', () => {
  try {
    setWorkspace('website');
    for (const key of ['log_path', 'deliverable_dir'] as const) {
      for (const value of ['.spec/path-policy/out.md', '/.spec/path-policy/out.md', '.temp/path-policy/out.md', '/.temp/path-policy/out.md']) {
        expect(draftWithOutputPath(key, value).draft_handoff.outputs?.[key], `${key} should preserve ${value}`).toBe(value);
      }
    }
    for (const key of ['deliverable_dir'] as const) {
      for (const value of ['website', 'website/', '/website', '/website/', 'website/project/out.md', '/website/project/out.md']) {
        expect(draftWithOutputPath(key, value).draft_handoff.outputs?.[key], `${key} should preserve active root ${value}`).toBe(value);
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
      for (const key of ['deliverable_dir'] as const) {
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
    for (const key of ['deliverable_dir'] as const) {
      expect(draftWithOutputPath(key, 'seo/').draft_handoff.outputs?.[key], `${key} should preserve seo/`).toBe('seo/');
    }
    assertThrowsWith(() => draftWithOutputPath('log_path', 'seo/logs/run.md'), 'Invalid output path for outputs.log_path', 'seo log_path should remain restricted');
  } finally {
    restoreWorkspace();
  }
});

test('workspace cache reset reverses the named-root output verdict after sentinel replacement', () => {
  try {
    setWorkspace('website');
    expect(activeWorkspace(), 'First workspace should warm the cache').toBe('website');
    writeActiveWorkspaceState(STATE_PATH, 'seo');

    assertThrowsWith(() => draftWithOutputPath('deliverable_dir', 'website/'), 'Invalid output path for outputs.deliverable_dir', 'Prior workspace root should be rejected');
    expect(draftWithOutputPath('deliverable_dir', 'seo/').draft_handoff.outputs?.deliverable_dir, 'Replacement workspace root should be accepted').toBe('seo/');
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

  expect(report.status, 'Missing overlay path should be ambiguous').toBe('AMBIGUOUS');
  assertField(report, 'ia_path', 'ambiguous_fields');
  expect(report.draft_handoff.inputs?.ia_path, 'Resolver must not substitute blueprint default').toBe(undefined);
  expect(report.ambiguous_fields[0].reason, 'Should explain missing overlay').toBe('invalid_overlay_missing_on_disk');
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

  expect(report.status, 'Invalid optional overlay path should be ambiguous').toBe('AMBIGUOUS');
  assertField(report, 'style_path', 'ambiguous_fields');
  expect(report.ambiguous_fields[0].reason, 'Should explain path-security failure').toBe('invalid_overlay_path_security');
  expect(report.draft_handoff.inputs?.style_path, 'Invalid optional overlay should not be copied').toBe(undefined);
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

  expect(report.status, 'Missing optional overlay path should be ambiguous').toBe('AMBIGUOUS');
  assertField(report, 'style_path', 'ambiguous_fields');
  expect(report.ambiguous_fields[0].reason, 'Should explain missing optional overlay').toBe('invalid_overlay_missing_on_disk');
  expect(report.orchestrator_next_steps[0].type, 'Should request overlay repair').toBe('fix_overlay');
  expect(report.draft_handoff.inputs?.style_path, 'Missing optional overlay should not be copied').toBe(undefined);
});

// flatten-variant-optional criterion 4: with no route, the resolver uses the
// SKILL.md manifest of test-audit-technical-seo; once url_lists_root and
// approved_redirect_map_path sit in its top-level inputs.optional, the
// overlay path check refuses traversal values with
// invalid_overlay_path_security exactly as the redirect-inventory route does
// through subroutines/prep/redirect-inventory.md.
for (const pathKey of ['url_lists_root', 'approved_redirect_map_path']) {
  test(`test-audit-technical-seo route-less handoff refuses traversal overlay ${pathKey} with invalid_overlay_path_security`, () => {
    const report = draft({
      skillName: 'test-audit-technical-seo',
      mode: 'direct',
      dependencyRegistry,
      userOverlay: { inputs: { scope: 'redirect-inventory', [pathKey]: '../outside/escape' } },
      fileExists: existsFromSet([])
    });

    expect(report.status, `${pathKey} traversal must make the draft ambiguous`).toBe('AMBIGUOUS');
    const field = report.ambiguous_fields.find((entry) => entry.key === pathKey);
    expect(field?.reason, `${pathKey} refusal must be the overlay path-security one`).toBe('invalid_overlay_path_security');
    expect(report.draft_handoff.inputs?.[pathKey], 'Refused overlay value must not be copied').toBe(undefined);
  });
}

const PRODUCER_EXISTING_PATH = '/.temp/handoff-resolver-tests/existing-input/';
const PRODUCER_NEW_OUTPUT_PATH = '/.spec/workspaces/website/deliverables/design/new-project-output/';

function producerOverlayInputs(manifest: InputManifest, outputPath: string): Record<string, unknown> {
  return Object.fromEntries((manifest.required || []).map((entry): [string, unknown] => [
    entry.key,
    entry.key === 'output_path' ? outputPath
      : entry.type === 'path' ? PRODUCER_EXISTING_PATH
        : entry.type === 'array' ? ['home']
          : entry.type === 'object' ? { primary: '#123456' }
            : 'value'
  ]));
}

function draftProducer(skillName: string, inputs: Record<string, unknown>): ResolverReport {
  return draft({
    skillName,
    mode: 'direct',
    manifest: getSkillInputs(skillName),
    dependencyRegistry,
    userOverlay: { inputs },
    fileExists: existsFromSet([PRODUCER_EXISTING_PATH])
  });
}

for (const skillName of ['design-create-mockup', 'design-create-design-system', 'design-create-components']) {
  test(`${skillName} keeps a not-yet-created overlay output_path with no ambiguity or pre-spawn verification`, () => {
    const report = draftProducer(skillName, producerOverlayInputs(getSkillInputs(skillName)!, PRODUCER_NEW_OUTPUT_PATH));

    expect(report.ambiguous_fields, JSON.stringify(report.ambiguous_fields)).toEqual([]);
    expect(report.draft_handoff.inputs?.output_path).toBe(PRODUCER_NEW_OUTPUT_PATH);
    const field = report.resolved_fields.find((entry) => entry.key === 'output_path');
    expect(field?.source).toBe('user_overlay');
    expect(field?.verification_required).toBe(false);
    expect(report.verification_actions.filter((action) => action.key === 'output_path')).toEqual([]);
  });

  for (const refused of ['/.spec/workspaces/website/../escape/', '/etc/mockups/']) {
    test(`${skillName} still refuses an unsafe overlay output_path ${refused}`, () => {
      const report = draftProducer(skillName, producerOverlayInputs(getSkillInputs(skillName)!, refused));

      expect(report.status).toBe('AMBIGUOUS');
      const field = report.ambiguous_fields.find((entry) => entry.key === 'output_path');
      expect(field?.reason).toBe('invalid_overlay_path_security');
      expect(report.draft_handoff.inputs?.output_path).toBe(undefined);
    });
  }

  test(`${skillName} still reports a missing consumed path input as invalid_overlay_missing_on_disk`, () => {
    const manifest = getSkillInputs(skillName)!;
    const consumed = [...(manifest.required || []), ...(manifest.optional || [])]
      .find((entry) => entry.type === 'path' && entry.key !== 'output_path')!;
    const missingPath = '/.temp/handoff-resolver-tests/missing-consumed-input/';
    const report = draftProducer(skillName, {
      ...producerOverlayInputs(manifest, PRODUCER_NEW_OUTPUT_PATH),
      [consumed.key]: missingPath
    });

    expect(report.status).toBe('AMBIGUOUS');
    const field = report.ambiguous_fields.find((entry) => entry.key === consumed.key);
    expect(field?.reason).toBe('invalid_overlay_missing_on_disk');
    expect(report.draft_handoff.inputs?.[consumed.key]).toBe(undefined);
    expect(report.draft_handoff.inputs?.output_path).toBe(PRODUCER_NEW_OUTPUT_PATH);
  });
}

test('default producer routes keep a not-yet-created overlay output_path', () => {
  const skills = ['design-create-mockup', 'design-create-design-system', 'design-create-components'] as const;
  const results = skills.map((skillName) => {
    const report = draft({
      skillName,
      mode: 'direct',
      dependencyRegistry,
      userOverlay: {
        route: 'default',
        inputs: {
          ...producerOverlayInputs(getSkillInputs(skillName)!, PRODUCER_NEW_OUTPUT_PATH),
          component_library_path: PRODUCER_EXISTING_PATH,
          chosen_variant_path: PRODUCER_EXISTING_PATH,
          composition_maps_path: PRODUCER_EXISTING_PATH
        },
        outputs: {
          log_path: `/.spec/workspaces/website/logs/design/${skillName}/2026-11-19-routed-output.md`,
          deliverable_dir: PRODUCER_NEW_OUTPUT_PATH
        }
      },
      fileExists: existsFromSet([PRODUCER_EXISTING_PATH])
    });
    return {
      skillName,
      status: report.status,
      outputPath: report.draft_handoff.inputs?.output_path,
      verificationRequired: report.resolved_fields.find((field) => field.key === 'output_path')?.verification_required,
      verificationActions: report.verification_actions.filter((action) => action.key === 'output_path')
    };
  });

  expect(results).toEqual(skills.map((skillName) => ({
    skillName,
    status: 'RESOLVED',
    outputPath: PRODUCER_NEW_OUTPUT_PATH,
    verificationRequired: false,
    verificationActions: []
  })));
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

  expect(report.status, 'Shared-business candidate should not auto-resolve').toBe('AMBIGUOUS');
  expect(report.ambiguous_fields[0].reason, 'Should use shared-business ambiguity reason').toBe('no_contract_for_shared_business_candidate');
});

test('subroutine manifest reports missing subroutine-declared inputs', () => {
  const manifest = loadSubroutineInputs('dev-build-astro', 'phases/component-build');
  expect(manifest, 'Expected real component-build subroutine manifest').toBeTruthy();

  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'direct',
    manifest,
    dependencyRegistry
  });

  expect(report.status, 'Subroutine manifest should produce missing inputs').toBe('MISSING');
  expect(report.missing_fields.length > 0, 'Expected at least one missing subroutine field').toBe(true);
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

  expect(report.draft_handoff.inputs?.ia_path, 'Excluded input should not be re-resolved').toBe(undefined);
  expect(report.draft_handoff.delta?.items_excluded, 'Delta exclusions should pass through').toBe(delta.items_excluded);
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

    expect(JSON.stringify(report.draft_handoff.operator_invariant_refs), 'Should carry active invariant refs').toBe(JSON.stringify(['INV-1']));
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

    expect(JSON.stringify(report.draft_handoff.operator_invariant_refs), 'Should carry successor without superseded predecessor').toBe(JSON.stringify(['INV-2']));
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

    expect(report.draft_handoff.phase, 'Should derive active phase').toBe('analytics-apply-execute');
    expect(report.draft_handoff.scope, 'Should derive active scope').toBe('execute');
    expect(report.draft_handoff.inputs?.mode, 'Should use derived phase inputs').toBe('apply');
    expect(JSON.stringify(report.draft_handoff.operator_invariant_refs), 'Should use derived invariant identity').toBe(JSON.stringify(['INV-EXECUTE']));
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
    expect(report.draft_handoff.phase, 'Should not derive phase for a different skill').toBe(undefined);
    expect(report.draft_handoff.scope, 'Should not derive scope for a different skill').toBe(undefined);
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
      manifest: { required: [] },
      dependencyRegistry
    });
    expect(report.draft_handoff.phase, 'Should preserve explicit earlier phase').toBe('lens-client-review');
    expect(report.draft_handoff.skill, 'Should preserve target phase skill').toBe('dev-lens-connector');
    expect(report.draft_handoff.subroutines, 'Slim handoffs must not carry subroutines').toBe(undefined);
  } finally {
    restoreWorkspace();
  }
});

test('site review checkpoint permits the explicit earlier Astro annotation producer', () => {
  try {
    setBlueprintState('website/local-business-website', 'site-client-review');
    const report = draft({
      skillName: 'dev-assemble-batch',
      mode: 'blueprint',
      blueprint: 'local-business-website',
      phase: 'development-page-assembly',
      scope: 'page-assembly',
      phaseInputs: { annotations_path: '/.spec/workspaces/website/deliverables/development/site/site-review/round-001/annotations.json' },
      manifest: { required: [] },
      dependencyRegistry
    });
    expect(report.draft_handoff.phase, 'Should preserve earlier Astro phase').toBe('development-page-assembly');
    expect(report.draft_handoff.scope, 'Should preserve Astro phase scope').toBe('page-assembly');
    expect(report.draft_handoff.subroutines, 'Slim handoffs must not carry subroutines').toBe(undefined);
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
      phaseInputs: { deploy_action: 'review_deploy', affected_files: ['src/data/home.json'] },
      manifest: { required: [] },
      dependencyRegistry
    });
    expect(report.draft_handoff.phase, 'Should preserve earlier deployment phase').toBe('deployment-bringup');
    expect(report.draft_handoff.scope, 'Should preserve deployment phase scope').toBe('bring_up');
    expect(report.draft_handoff.inputs?.deploy_action, 'Should preserve explicit review action').toBe('review_deploy');
    expect(report.draft_handoff.subroutines, 'Slim handoffs must not carry subroutines').toBe(undefined);
  } finally {
    restoreWorkspace();
  }
});

test('drafts-not-refused criterion 3: a required list given empty is kept and not reported missing; a filled list wins; an ungiven list is missing', () => {
  // drafts-not-refused 2a: sources keep their order by filled values; when
  // no source is filled, an empty list that was given counts as given.
  const draftDeploy = (label: string, route: string, inputs: Record<string, unknown>, existingInputs?: Record<string, unknown>): ResolverReport => {
    const overlayPath = path.join(TEST_DIR, label + '-overlay.json');
    fs.mkdirSync(TEST_DIR, { recursive: true });
    fs.writeFileSync(overlayPath, JSON.stringify({ route, objective: label, inputs, outputs: {} }), 'utf8');
    const args = ['.claude/hooks/infrastructure/handoff-resolver.ts', 'draft', 'dev-cf-workers-deploy', '--mode', 'direct', '--overlay', overlayPath];
    if (existingInputs !== undefined) {
      const existingPath = path.join(TEST_DIR, label + '-existing.json');
      fs.writeFileSync(existingPath, JSON.stringify({
        $schema: 'handoff-v1', id: label + '-existing', mode: 'direct',
        skill: 'dev-cf-workers-deploy', route, inputs: existingInputs, outputs: {}
      }), 'utf8');
      args.push('--existing-handoff', existingPath);
    }
    const result = spawnSync('bun', args, { cwd: sourceRoot, encoding: 'utf8', env: childEnvironment });
    expect(result.status, label + ' CLI draft exits 0: ' + String(result.stderr)).toBe(0);
    return JSON.parse(result.stdout) as ResolverReport;
  };
  try {
    restoreWorkspace();
    const emptyReview = draftDeploy('dnr-empty-review', 'review-deploy', { deploy_action: 'review_deploy', affected_files: [] });
    expect(emptyReview.missing_fields.some((field) => field.key === 'affected_files'), 'given-empty affected_files is not missing: ' + JSON.stringify(emptyReview.missing_fields)).toBe(false);
    expect(emptyReview.draft_handoff.inputs?.affected_files, 'given-empty affected_files is kept as []').toEqual([]);

    const emptyPrep = draftDeploy('dnr-empty-prep', 'prep', { deploy_action: 'prep', custom_domains: [] });
    expect(emptyPrep.missing_fields.some((field) => field.key === 'custom_domains'), 'given-empty custom_domains is not missing: ' + JSON.stringify(emptyPrep.missing_fields)).toBe(false);
    expect(emptyPrep.draft_handoff.inputs?.custom_domains, 'given-empty custom_domains is kept as []').toEqual([]);

    const filledWins = draftDeploy('dnr-filled-wins', 'review-deploy', { deploy_action: 'review_deploy', affected_files: ['src/data/home.json'] }, { affected_files: [] });
    expect(filledWins.draft_handoff.inputs?.affected_files, 'filled overlay list wins over an empty existing list').toEqual(['src/data/home.json']);

    const filledExisting = draftDeploy('dnr-filled-existing', 'review-deploy', { deploy_action: 'review_deploy', affected_files: [] }, { affected_files: ['src/data/keep.json'] });
    expect(filledExisting.draft_handoff.inputs?.affected_files, 'filled existing list wins over an empty overlay list').toEqual(['src/data/keep.json']);
    expect(filledExisting.missing_fields.some((field) => field.key === 'affected_files'), 'filled existing list is not missing').toBe(false);

    const ungiven = draftDeploy('dnr-ungiven', 'review-deploy', { deploy_action: 'review_deploy' });
    expect(ungiven.missing_fields.some((field) => field.key === 'affected_files'), 'a list nobody gave is still missing: ' + JSON.stringify(ungiven.missing_fields)).toBe(true);
  } finally {
    restoreWorkspace();
  }
});

test('drafts-not-refused criterion 4: deployment-prep blueprint drafts carry zone_id null and a given zone id wins', () => {
  const blueprints: Array<[string, string]> = [
    ['website/local-business-website', 'local-business-website'],
    ['website/national-brand-website', 'national-brand-website'],
    ['website/ecommerce-website', 'ecommerce-website'],
    ['landing-pages/advertising-landing-page', 'advertising-landing-page']
  ];
  try {
    for (const [qualified, bare] of blueprints) {
      setBlueprintState(qualified, 'deployment-prep');
      const result = spawnSync('bun', [
        '.claude/hooks/infrastructure/handoff-resolver.ts',
        'draft', 'dev-cf-workers-deploy', '--mode', 'blueprint',
        '--blueprint', bare, '--phase', 'deployment-prep'
      ], { cwd: sourceRoot, encoding: 'utf8', env: childEnvironment });
      expect(result.status, qualified + ' prep draft exits 0: ' + String(result.stderr)).toBe(0);
      const report = JSON.parse(result.stdout) as ResolverReport;
      const inputs = report.draft_handoff.inputs ?? {};
      expect('zone_id' in inputs, qualified + ' prep draft carries the zone_id key').toBe(true);
      expect(inputs.zone_id, qualified + ' prep draft carries zone_id null with no zone given').toBeNull();
    }

    setBlueprintState('website/local-business-website', 'deployment-prep');
    const overlayPath = path.join(TEST_DIR, 'dnr-zone-given-overlay.json');
    fs.mkdirSync(TEST_DIR, { recursive: true });
    fs.writeFileSync(overlayPath, JSON.stringify({ inputs: { zone_id: 'zone-given-1' } }), 'utf8');
    const given = spawnSync('bun', [
      '.claude/hooks/infrastructure/handoff-resolver.ts',
      'draft', 'dev-cf-workers-deploy', '--mode', 'blueprint',
      '--blueprint', 'local-business-website', '--phase', 'deployment-prep',
      '--overlay', overlayPath
    ], { cwd: sourceRoot, encoding: 'utf8', env: childEnvironment });
    expect(given.status, 'prep draft with a given zone id exits 0: ' + String(given.stderr)).toBe(0);
    const givenReport = JSON.parse(given.stdout) as ResolverReport;
    expect(givenReport.draft_handoff.inputs?.zone_id, 'a given zone id wins over the phase-input null').toBe('zone-given-1');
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

test('explicit gate phase admits the repairs_with batch skill without copying the phase route (repair-skill-admission)', () => {
  try {
    setBlueprintState('website/local-business-website', 'site-client-review');
    const report = draft({
      skillName: 'dev-assemble-batch',
      mode: 'blueprint',
      blueprint: 'local-business-website',
      phase: 'site-client-review',
      scope: 'site-review',
      manifest: { required: [] },
      dependencyRegistry
    });
    expect(report.draft_handoff.phase, 'Should preserve the gate phase').toBe('site-client-review');
    expect(report.draft_handoff.skill, 'Should carry the batch skill').toBe('dev-assemble-batch');
    expect(report.draft_handoff.route, 'A route-less gate phase gives no draft route').toBe(undefined);
  } finally {
    restoreWorkspace();
  }
});

test('phase route is not copied onto a repairs_with batch skill draft', () => {
  try {
    setBlueprintState('seo/satellite-network-v2', 'content-verify');
    const report = draft({
      skillName: 'write-satellite-batch',
      mode: 'blueprint',
      blueprint: 'satellite-network-v2',
      phase: 'content-verify',
      manifest: { required: [] },
      dependencyRegistry
    });
    expect(report.draft_handoff.phase, 'Should preserve the gate phase').toBe('content-verify');
    expect(report.draft_handoff.route, 'The phase route belongs to write-satellite-content, not the batch skill').toBe(undefined);
  } finally {
    restoreWorkspace();
  }
});

test('phase route still copies onto the phase skill draft and an overlay route wins', () => {
  try {
    setBlueprintState('seo/satellite-network-v2', 'content-verify');
    const copied = draft({
      skillName: 'write-satellite-content',
      mode: 'blueprint',
      blueprint: 'satellite-network-v2',
      phase: 'content-verify',
      manifest: { required: [] },
      dependencyRegistry
    });
    expect(copied.draft_handoff.route, 'The phase skill keeps the phase route').toBe('verify');

    const overlaid = draft({
      skillName: 'write-satellite-content',
      mode: 'blueprint',
      blueprint: 'satellite-network-v2',
      phase: 'content-verify',
      manifest: { required: [] },
      dependencyRegistry,
      userOverlay: { route: 'prep' }
    });
    expect(overlaid.draft_handoff.route, 'An explicit overlay route overrides the phase route').toBe('prep');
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
    expect(report.draft_handoff.inputs?.mode, 'Should use explicit target phase inputs').toBe('apply');
    expect(JSON.stringify(report.draft_handoff.operator_invariant_refs), 'Should use explicit target invariant identity').toBe(JSON.stringify(['INV-PREFLIGHT']));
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
    expect(matching.draft_handoff.scope, 'Should carry validated explicit scope').toBe('execute');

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
    expect(report.draft_handoff.phase, 'Missing state phase').toBe(undefined);
    expect(report.draft_handoff.scope, 'Missing state scope').toBe(undefined);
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
    expect(report.draft_handoff.phase, 'Extension active phase').toBe('fixture-evidence-capture');
    expect(report.draft_handoff.scope, 'Extension active scope').toBe('fixture-evidence');
    expect(report.draft_handoff.inputs?.fixture_source_path, 'Extension phase inputs').toBe('fixture-extension-proof/source.md');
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
    fileExists: existsFromSet(['.spec/shared/business/media/photos/']),
    userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
  });

  expect(report.status, 'Resolver skip should not block').toBe('RESOLVED');
  expect(report.resolved_fields[0].source, 'Should declare resolver skip owner').toBe('resolver_skip');
  expect(report.draft_handoff.inputs?.media_path, 'Resolver must not write media_path when skipped').toBe(undefined);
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
    dependencyRegistry,
    userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
  });
  const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

  expect(report.status, 'Chosen variant should resolve page-assembly fidelity source').toBe('RESOLVED');
  assertField(report, 'fidelity_sources', 'resolved_fields');
  expect(sources.length, 'Should derive one canonical source').toBe(1);
  expect(sources[0].path, 'Should use chosen variant path').toBe('/.temp/handoff-resolver-tests/variant-01-clean.html');
  expect(sources[0].authority, 'Should mark source canonical').toBe('canonical');
  expect(sources[0].surface, 'Should mark page surface').toBe('page');
  expect(sources[0].page_id, 'Should key HOME source by page_id').toBe('homepage');
  expect(report.draft_handoff.libraries, 'Slim handoffs must not carry libraries').toBe(undefined);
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

  expect(report.status, 'Missing chosen variant should make report non-RESOLVED').toBe('MISSING');
  assertField(report, 'fidelity_sources', 'missing_fields');
  expect(report.missing_fields[0].reason, 'Should explain missing chosen variant').toBe('chosen_variant_path_missing');
  expect(report.orchestrator_next_steps[0].field, 'Should direct repair at chosen variant').toBe('chosen_variant_path');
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
      },
      outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' }
    },
    fileExists: existsFromSet(['.temp/handoff-resolver-tests/variant-02-bold.html'])
  });
  const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

  expect(report.status, 'Overlay chosen variant should resolve page-assembly fidelity source').toBe('RESOLVED');
  assertField(report, 'fidelity_sources', 'resolved_fields');
  expect(sources.length, 'Should derive one canonical source').toBe(1);
  expect(sources[0].path, 'Should use overlay chosen variant path').toBe('/.temp/handoff-resolver-tests/variant-02-bold.html');
  expect(report.draft_handoff.inputs?.chosen_variant_path, 'Overlay chosen variant should round-trip into inputs').toBe('/.temp/handoff-resolver-tests/variant-02-bold.html');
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
      },
      outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' }
    }
  });
  const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

  expect(report.status, 'Confirmed chosen variant should beat the producer glob').toBe('RESOLVED');
  expect(sources.length, 'Should derive one canonical source').toBe(1);
  expect(sources[0].path, 'Should use the confirmed chosen variant').toBe('/.temp/handoff-resolver-tests/variant-02-bold.html');
  expect(report.ambiguous_fields.length === 0, 'Confirmed chosen variant should not produce ambiguity').toBe(true);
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
      id: 'hr-existing-variant',
      inputs: {
        chosen_variant_path: '/.temp/handoff-resolver-tests/variant-01-clean.html'
      }
    },
    userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
  });
  const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

  expect(report.status, 'Existing handoff chosen variant should beat the producer glob').toBe('RESOLVED');
  expect(sources.length, 'Should derive one canonical source').toBe(1);
  expect(sources[0].path, 'Should use the existing handoff chosen variant').toBe('/.temp/handoff-resolver-tests/variant-01-clean.html');
  expect(report.ambiguous_fields.length === 0, 'Existing handoff chosen variant should not produce ambiguity').toBe(true);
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
    },
    userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
  });
  const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

  expect(report.status, 'Blueprint phase chosen variant should beat the producer glob without overlay').toBe('RESOLVED');
  expect(sources.length, 'Should derive one canonical source').toBe(1);
  expect(sources[0].path, 'Should use the phase-declared chosen variant').toBe('/.temp/handoff-resolver-tests/variant-02-bold.html');
  expect(report.draft_handoff.inputs?.chosen_variant_path, 'Phase chosen variant should round-trip into inputs').toBe('/.temp/handoff-resolver-tests/variant-02-bold.html');
  expect(report.ambiguous_fields.length === 0, 'Blueprint phase chosen variant should not produce ambiguity').toBe(true);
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
    },
    outputs: {
      log_path: '.temp/handoff-resolver-tests/path-policy.md'
    }
  }), 'utf8');

  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    'dev-assemble-batch',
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

  expect(result.status, `CLI should pass: ${result.stderr}`).toBe(0);
  const report = JSON.parse(result.stdout) as ResolverReport;
  const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

  expect(report.status, 'Real blueprint phase chosen variant should resolve despite multiple variant files').toBe('RESOLVED');
  expect(sources.length, 'Should derive one canonical source').toBe(1);
  expect(sources[0].path, 'Should use canonical final path').toBe('/.spec/workspaces/website/deliverables/design/mockups/handoff-resolver-tests/final.html');
  expect(report.draft_handoff.inputs?.chosen_variant_path, 'Draft handoff should carry interpolated final path').toBe('/.spec/workspaces/website/deliverables/design/mockups/handoff-resolver-tests/final.html');
  expect(report.ambiguous_fields.length === 0, 'Real blueprint final path should not produce ambiguity').toBe(true);
  restoreWorkspace();
});

test('resolver CLI with no arguments exits non-zero and prints usage on stderr', () => {
  const projectFlag = '[--project <name>]';

  const result = spawnSync('bun', ['.claude/hooks/infrastructure/handoff-resolver.ts'], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  expect(result.status !== 0, 'CLI usage should fail without draft args').toBe(true);
  expect(result.stdout.trim(), 'CLI usage failure should not emit stdout JSON').toBe('');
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

  expect(report.status, 'Multiple unconfirmed variants should make report ambiguous').toBe('AMBIGUOUS');
  assertField(report, 'fidelity_sources', 'ambiguous_fields');
  expect(report.ambiguous_fields[0].reason, 'Should explain multiple chosen variant candidates').toBe('chosen_variant_path_multiple_candidates');
  expect(report.orchestrator_next_steps[0].field, 'Should ask for a confirmed chosen variant').toBe('chosen_variant_path');
});

function writeSelectionState(workspace: string, selectedArtifactPath: string | null): string {
  const statePath = rootSpecPath('workspaces', workspace, 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const selectionLine = selectedArtifactPath === null
    ? 'selected_artifact_path: null'
    : 'selected_artifact_path: ' + JSON.stringify(selectedArtifactPath);
  fs.writeFileSync(statePath, [
    '---',
    'mode: blueprint',
    'selected_extension_ids: []',
    selectionLine,
    '---',
    ''
  ].join('\n'), 'utf8');
  return statePath;
}

function writeVariantPair(): void {
  fs.rmSync(TEST_DIR, { recursive: true, force: true });
  fs.mkdirSync(TEST_DIR, { recursive: true });
  fs.writeFileSync(path.join(TEST_DIR, 'variant-01-clean.html'), '<html><body>clean</body></html>', 'utf8');
  fs.writeFileSync(path.join(TEST_DIR, 'variant-02-bold.html'), '<html><body>bold</body></html>', 'utf8');
}

test('page-assembly selection record resolves chosen variant over stale glob candidates', () => {
  writeVariantPair();
  writeActiveWorkspaceState(STATE_PATH, 'website');
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  const statePath = writeSelectionState('website', '.temp/handoff-resolver-tests/variant-02-bold.html');

  try {
    const report = draft({
      skillName: 'dev-build-astro',
      mode: 'blueprint',
      scope: 'page-assembly',
      workspace: 'website',
      project: 'acme-site',
      manifest: { required: [] },
      dependencyRegistry,
      userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
    });
    const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

    expect(report.status, 'Recorded selection should resolve the chosen variant despite multiple variants').toBe('RESOLVED');
    expect(sources.length, 'Should derive one canonical source').toBe(1);
    expect(sources[0].path, 'Should use the recorded selected artifact').toBe('.temp/handoff-resolver-tests/variant-02-bold.html');
    expect(report.draft_handoff.inputs?.chosen_variant_path, 'Selected artifact should become the chosen variant input').toBe('.temp/handoff-resolver-tests/variant-02-bold.html');
    expect(report.ambiguous_fields.length === 0, 'Recorded selection should not produce ambiguity').toBe(true);
  } finally {
    restoreWorkspace();
    fs.rmSync(statePath, { force: true });
  }
});

test('page-assembly overlay chosen variant differing from the selection record is refused as a conflict', () => {
  writeVariantPair();
  writeActiveWorkspaceState(STATE_PATH, 'website');
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  const statePath = writeSelectionState('website', '.temp/handoff-resolver-tests/variant-02-bold.html');

  try {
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
          chosen_variant_path: '/.temp/handoff-resolver-tests/variant-01-clean.html'
        },
        outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' }
      }
    });
    const conflict = report.ambiguous_fields.find((field) => field.key === 'fidelity_sources');

    expect(report.status, 'A differing overlay chosen variant must be refused, not resolved').toBe('AMBIGUOUS');
    expect(conflict?.reason, 'Should report the selection conflict').toBe('chosen_variant_path_conflicts_with_selection');
    expect(conflict?.candidates, 'Should name the recorded and supplied paths').toEqual([
      '.temp/handoff-resolver-tests/variant-02-bold.html',
      '/.temp/handoff-resolver-tests/variant-01-clean.html'
    ]);
    expect(report.draft_handoff.fidelity_sources, 'Conflict must not produce fidelity sources').toBe(undefined);
    expect(
      report.draft_handoff.inputs?.chosen_variant_path,
      'Draft handoff must not adopt the differing supplied path'
    ).not.toBe('/.temp/handoff-resolver-tests/variant-01-clean.html');
    expect(
      report.orchestrator_next_steps.some((step) => step.field === 'chosen_variant_path'),
      'Should ask the operator to resolve the conflict'
    ).toBe(true);
  } finally {
    restoreWorkspace();
    fs.rmSync(statePath, { force: true });
  }
});

test('page-assembly overlay chosen variant equal to the selection record resolves', () => {
  writeVariantPair();
  writeActiveWorkspaceState(STATE_PATH, 'website');
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  const statePath = writeSelectionState('website', '.temp/handoff-resolver-tests/variant-02-bold.html');

  try {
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
          chosen_variant_path: '.temp/handoff-resolver-tests/variant-02-bold.html'
        },
        outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' }
      }
    });
    const sources = report.draft_handoff.fidelity_sources as TestPageAssemblyFidelitySource[];

    expect(report.status, 'An overlay chosen variant equal to the recorded selection should resolve').toBe('RESOLVED');
    expect(sources.length, 'Should derive one canonical source').toBe(1);
    expect(sources[0].path, 'Should use the recorded selected artifact').toBe('.temp/handoff-resolver-tests/variant-02-bold.html');
    expect(report.draft_handoff.inputs?.chosen_variant_path, 'Equal supplied path should round-trip into inputs').toBe('.temp/handoff-resolver-tests/variant-02-bold.html');
    expect(report.ambiguous_fields.length === 0, 'An equal supplied path must not produce ambiguity').toBe(true);
  } finally {
    restoreWorkspace();
    fs.rmSync(statePath, { force: true });
  }
});

const refinePhase: ParsedPhase = {
  name: 'mockups-refine',
  skill: 'design-create-mockup',
  checkpoint: false,
  actor: null,
  scope: null,
  parallelizable: false,
  parallel_with: null
};

const refineManifest: InputManifest = {
  required: [{ key: 'chosen_variant_path', type: 'path', description: 'Chosen mockup variant' }]
};

const refineOptionalManifest: InputManifest = {
  optional: [{ key: 'chosen_variant_path', type: 'path', description: 'Chosen mockup variant' }]
};

test('mockups-refine overlay chosen variant differing from the selection record is refused as a conflict', () => {
  writeVariantPair();
  writeActiveWorkspaceState(STATE_PATH, 'website');
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  const statePath = writeSelectionState('website', '.temp/handoff-resolver-tests/variant-02-bold.html');

  try {
    const report = draft({
      skillName: 'design-create-mockup',
      mode: 'blueprint',
      phase: 'mockups-refine',
      blueprintPhases: [refinePhase],
      workspace: 'website',
      project: 'acme-site',
      manifest: refineManifest,
      dependencyRegistry,
      userOverlay: {
        inputs: {
          chosen_variant_path: '/.temp/handoff-resolver-tests/variant-01-clean.html'
        },
        outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md', deliverable_dir: '.spec/test/deliverables/' }
      }
    });
    const conflict = report.ambiguous_fields.find((field) => field.key === 'chosen_variant_path');

    expect(report.status, 'A differing overlay chosen variant must be refused, not resolved').toBe('AMBIGUOUS');
    expect(conflict?.reason, 'Should report the selection conflict').toBe('chosen_variant_path_conflicts_with_selection');
    expect(conflict?.candidates, 'Should name the recorded and supplied paths').toEqual([
      '.temp/handoff-resolver-tests/variant-02-bold.html',
      '/.temp/handoff-resolver-tests/variant-01-clean.html'
    ]);
    expect(
      report.draft_handoff.inputs?.chosen_variant_path,
      'Draft handoff must not adopt the differing supplied path'
    ).not.toBe('/.temp/handoff-resolver-tests/variant-01-clean.html');
    expect(
      report.orchestrator_next_steps.some((step) => step.field === 'chosen_variant_path'),
      'Should ask the operator to resolve the conflict'
    ).toBe(true);
  } finally {
    restoreWorkspace();
    fs.rmSync(statePath, { force: true });
  }
});

test('mockups-refine overlay chosen variant equal to the selection record resolves', () => {
  writeVariantPair();
  writeActiveWorkspaceState(STATE_PATH, 'website');
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  const statePath = writeSelectionState('website', '.temp/handoff-resolver-tests/variant-02-bold.html');

  try {
    const report = draft({
      skillName: 'design-create-mockup',
      mode: 'blueprint',
      phase: 'mockups-refine',
      blueprintPhases: [refinePhase],
      workspace: 'website',
      project: 'acme-site',
      manifest: refineManifest,
      dependencyRegistry,
      userOverlay: {
        inputs: {
          chosen_variant_path: '/.temp/handoff-resolver-tests/variant-02-bold.html'
        },
        outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md', deliverable_dir: '.spec/test/deliverables/' }
      }
    });

    expect(report.status, 'An overlay chosen variant equal to the recorded selection should resolve').toBe('RESOLVED');
    expect(report.draft_handoff.inputs?.chosen_variant_path, 'Equal supplied path should round-trip into inputs').toBe('/.temp/handoff-resolver-tests/variant-02-bold.html');
    expect(report.ambiguous_fields.length === 0, 'An equal supplied path must not produce ambiguity').toBe(true);
  } finally {
    restoreWorkspace();
    fs.rmSync(statePath, { force: true });
  }
});

test('mockups-refine overlay final.html exempt from the selection conflict', () => {
  writeVariantPair();
  fs.writeFileSync(path.join(TEST_DIR, 'final.html'), '<html><body>final</body></html>', 'utf8');
  writeActiveWorkspaceState(STATE_PATH, 'website');
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  const statePath = writeSelectionState('website', '.temp/handoff-resolver-tests/variant-02-bold.html');

  try {
    const report = draft({
      skillName: 'design-create-mockup',
      mode: 'blueprint',
      phase: 'mockups-refine',
      blueprintPhases: [refinePhase],
      workspace: 'website',
      project: 'acme-site',
      manifest: refineManifest,
      dependencyRegistry,
      userOverlay: {
        inputs: {
          chosen_variant_path: '/.temp/handoff-resolver-tests/final.html'
        },
        outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md', deliverable_dir: '.spec/test/deliverables/' }
      }
    });
    const conflict = report.ambiguous_fields.find((field) => field.reason === 'chosen_variant_path_conflicts_with_selection');

    expect(report.status, 'Round-N final.html should resolve, not conflict with the round-1 selection').toBe('RESOLVED');
    expect(conflict, 'final.html basename must not emit the selection conflict').toBe(undefined);
    expect(report.draft_handoff.inputs?.chosen_variant_path, 'final.html should round-trip into inputs').toBe('/.temp/handoff-resolver-tests/final.html');
  } finally {
    restoreWorkspace();
    fs.rmSync(statePath, { force: true });
  }
});

test('mockups-refine existing handoff chosen variant differing from the selection record is refused as a conflict', () => {
  writeVariantPair();
  writeActiveWorkspaceState(STATE_PATH, 'website');
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  const statePath = writeSelectionState('website', '.temp/handoff-resolver-tests/variant-02-bold.html');

  try {
    const report = draft({
      skillName: 'design-create-mockup',
      mode: 'blueprint',
      phase: 'mockups-refine',
      blueprintPhases: [refinePhase],
      workspace: 'website',
      project: 'acme-site',
      manifest: refineManifest,
      dependencyRegistry,
      existingHandoff: {
        id: 'hr-existing-variant-conflict',
        inputs: {
          chosen_variant_path: '/.temp/handoff-resolver-tests/variant-01-clean.html'
        }
      },
      userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md', deliverable_dir: '.spec/test/deliverables/' } }
    });
    const conflict = report.ambiguous_fields.find((field) => field.key === 'chosen_variant_path');

    expect(report.status, 'A differing existing-handoff chosen variant must be refused, not resolved').toBe('AMBIGUOUS');
    expect(conflict?.reason, 'Should report the selection conflict').toBe('chosen_variant_path_conflicts_with_selection');
    expect(conflict?.source, 'Should attribute the conflict to the existing handoff').toBe('existing_handoff');
    expect(conflict?.candidates, 'Should name the recorded and supplied paths').toEqual([
      '.temp/handoff-resolver-tests/variant-02-bold.html',
      '/.temp/handoff-resolver-tests/variant-01-clean.html'
    ]);
    expect(
      report.draft_handoff.inputs?.chosen_variant_path,
      'Conflicting existing-handoff input merged into the draft must be deleted'
    ).toBe(undefined);
  } finally {
    restoreWorkspace();
    fs.rmSync(statePath, { force: true });
  }
});

test('mockups-refine optional-manifest overlay chosen variant differing from the selection record is refused as a conflict', () => {
  writeVariantPair();
  writeActiveWorkspaceState(STATE_PATH, 'website');
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  const statePath = writeSelectionState('website', '.temp/handoff-resolver-tests/variant-02-bold.html');

  try {
    const report = draft({
      skillName: 'design-create-mockup',
      mode: 'blueprint',
      phase: 'mockups-refine',
      blueprintPhases: [refinePhase],
      workspace: 'website',
      project: 'acme-site',
      manifest: refineOptionalManifest,
      dependencyRegistry,
      userOverlay: {
        inputs: {
          chosen_variant_path: '/.temp/handoff-resolver-tests/variant-01-clean.html'
        },
        outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md', deliverable_dir: '.spec/test/deliverables/' }
      }
    });
    const conflict = report.ambiguous_fields.find((field) => field.key === 'chosen_variant_path');

    expect(report.status, 'A differing overlay chosen variant must be refused even when the key is optional').toBe('AMBIGUOUS');
    expect(conflict?.reason, 'Should report the selection conflict').toBe('chosen_variant_path_conflicts_with_selection');
    expect(conflict?.source, 'Should attribute the conflict to the user overlay').toBe('user_overlay');
    expect(conflict?.candidates, 'Should name the recorded and supplied paths').toEqual([
      '.temp/handoff-resolver-tests/variant-02-bold.html',
      '/.temp/handoff-resolver-tests/variant-01-clean.html'
    ]);
    expect(
      report.draft_handoff.inputs?.chosen_variant_path,
      'Draft handoff must not adopt the differing supplied path'
    ).not.toBe('/.temp/handoff-resolver-tests/variant-01-clean.html');
    expect(
      report.orchestrator_next_steps.some((step) => step.field === 'chosen_variant_path'),
      'Should ask the operator to resolve the conflict'
    ).toBe(true);
  } finally {
    restoreWorkspace();
    fs.rmSync(statePath, { force: true });
  }
});

test('mockups-refine manifest-absent overlay chosen variant differing from the selection record is refused as a conflict', () => {
  writeVariantPair();
  writeActiveWorkspaceState(STATE_PATH, 'website');
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  const statePath = writeSelectionState('website', '.temp/handoff-resolver-tests/variant-02-bold.html');

  try {
    const report = draft({
      skillName: 'design-create-mockup',
      mode: 'blueprint',
      phase: 'mockups-refine',
      blueprintPhases: [refinePhase],
      workspace: 'website',
      project: 'acme-site',
      manifest: { required: [], optional: [] },
      dependencyRegistry,
      userOverlay: {
        inputs: {
          chosen_variant_path: '/.temp/handoff-resolver-tests/variant-01-clean.html'
        },
        outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md', deliverable_dir: '.spec/test/deliverables/' }
      }
    });
    const conflict = report.ambiguous_fields.find((field) => field.key === 'chosen_variant_path');

    expect(report.status, 'A differing overlay chosen variant must be refused even when the key is absent from the manifest').toBe('AMBIGUOUS');
    expect(conflict?.reason, 'Should report the selection conflict').toBe('chosen_variant_path_conflicts_with_selection');
    expect(conflict?.candidates, 'Should name the recorded and supplied paths').toEqual([
      '.temp/handoff-resolver-tests/variant-02-bold.html',
      '/.temp/handoff-resolver-tests/variant-01-clean.html'
    ]);
    expect(
      report.draft_handoff.inputs?.chosen_variant_path,
      'Draft handoff must not adopt the differing supplied path'
    ).not.toBe('/.temp/handoff-resolver-tests/variant-01-clean.html');
  } finally {
    restoreWorkspace();
    fs.rmSync(statePath, { force: true });
  }
});

const chosenVariantPrecedenceCases: Array<{ name: string; manifest: InputManifest; existing: string; overlay: string; conflict: boolean }> = [
  { name: 'optional conflicting overlay', manifest: refineOptionalManifest, existing: 'variant-02-bold.html', overlay: 'variant-01-clean.html', conflict: true },
  { name: 'manifest-absent conflicting overlay', manifest: { required: [] }, existing: 'variant-02-bold.html', overlay: 'variant-01-clean.html', conflict: true },
  { name: 'optional matching overlay replaces a stale existing pick', manifest: refineOptionalManifest, existing: 'variant-01-clean.html', overlay: 'variant-02-bold.html', conflict: false },
  { name: 'required matching existing pick takes precedence over overlay', manifest: refineManifest, existing: 'variant-02-bold.html', overlay: 'variant-01-clean.html', conflict: false }
];

for (const scenario of chosenVariantPrecedenceCases) {
  test(`mockups-refine input precedence: ${scenario.name}`, () => {
    writeVariantPair();
    writeActiveWorkspaceState(STATE_PATH, 'website');
    fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
    const selected: string = '.temp/handoff-resolver-tests/variant-02-bold.html';
    const statePath: string = writeSelectionState('website', selected);
    try {
      const report: ResolverReport = draft({
        skillName: 'design-create-mockup', mode: 'blueprint', phase: 'mockups-refine',
        blueprintPhases: [refinePhase], workspace: 'website', project: 'acme-site',
        manifest: scenario.manifest, dependencyRegistry,
        existingHandoff: { id: 'hr-existing-scenario', inputs: { chosen_variant_path: `.temp/handoff-resolver-tests/${scenario.existing}` } },
        userOverlay: {
          inputs: { chosen_variant_path: `.temp/handoff-resolver-tests/${scenario.overlay}` },
          outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md', deliverable_dir: '.spec/test/deliverables/' }
        }
      });
      expect(report.status).toBe(scenario.conflict ? 'AMBIGUOUS' : 'RESOLVED');
      expect(report.draft_handoff.inputs?.chosen_variant_path).toBe(scenario.conflict ? undefined : selected);
      if (scenario.conflict) {
        expect(report.ambiguous_fields.find((field) => field.key === 'chosen_variant_path')?.reason).toBe('chosen_variant_path_conflicts_with_selection');
      }
    } finally {
      restoreWorkspace();
      fs.rmSync(statePath, { force: true });
    }
  });
}

test('page-assembly null selection record keeps glob candidate behavior', () => {
  writeVariantPair();
  writeActiveWorkspaceState(STATE_PATH, 'website');
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  const statePath = writeSelectionState('website', null);

  try {
    const report = draft({
      skillName: 'dev-build-astro',
      mode: 'blueprint',
      scope: 'page-assembly',
      workspace: 'website',
      project: 'acme-site',
      manifest: { required: [] },
      dependencyRegistry
    });

    expect(report.status, 'Null selection should keep glob candidate ambiguity').toBe('AMBIGUOUS');
    expect(report.ambiguous_fields[0].reason, 'Should explain multiple chosen variant candidates').toBe('chosen_variant_path_multiple_candidates');
  } finally {
    restoreWorkspace();
    fs.rmSync(statePath, { force: true });
  }
});

test('page-assembly selection record naming a missing artifact reports it as the missing candidate', () => {
  writeVariantPair();
  writeActiveWorkspaceState(STATE_PATH, 'website');
  fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  const statePath = writeSelectionState('website', '.temp/handoff-resolver-tests/variant-03-gone.html');

  try {
    const report = draft({
      skillName: 'dev-build-astro',
      mode: 'blueprint',
      scope: 'page-assembly',
      workspace: 'website',
      project: 'acme-site',
      manifest: { required: [] },
      dependencyRegistry
    });

    expect(report.status, 'Recorded selection naming a missing file should not fall back to the glob').toBe('MISSING');
    assertField(report, 'fidelity_sources', 'missing_fields');
    expect(report.missing_fields[0].reason, 'Should explain missing chosen variant').toBe('chosen_variant_path_missing');
    expect(
      report.verification_actions.some((action) => action.target === '.temp/handoff-resolver-tests/variant-03-gone.html'),
      'Verification should target the recorded selected artifact'
    ).toBe(true);
    expect(
      report.verification_actions.some((action) => action.target.includes('variant-01-clean.html')),
      'Glob candidates must not be verified when a selection is recorded'
    ).toBe(false);
  } finally {
    restoreWorkspace();
    fs.rmSync(statePath, { force: true });
  }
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
      id: 'hr-existing-fidelity',
      fidelity_sources: existingSources
    },
    userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
  });

  expect(report.status, 'Existing fidelity sources should not block').toBe('RESOLVED');
  expect(JSON.stringify(report.draft_handoff.fidelity_sources), 'Existing fidelity sources should be preserved').toBe(JSON.stringify(existingSources));
  expect(!report.resolved_fields.some(field => field.key === 'fidelity_sources'), 'Should not report derivation when existing authority is present').toBe(true);
});

test('page-assembly preserves overlay fidelity sources without derivation', () => {
  const overlaySources: TestPageAssemblyFidelitySource[] = [{
    path: '/.spec/custom/overlay.html',
    authority: 'canonical',
    surface: 'page',
    page_id: 'homepage'
  }];
  const report = draft({
    skillName: 'dev-assemble-batch',
    mode: 'blueprint',
    scope: 'page-assembly',
    workspace: 'website',
    project: 'acme-site',
    manifest: { required: [] },
    dependencyRegistry,
    userOverlay: {
      fidelity_sources: overlaySources,
      outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' }
    }
  });

  expect(report.status, 'Overlay fidelity sources should not block').toBe('RESOLVED');
  expect(JSON.stringify(report.draft_handoff.fidelity_sources), 'Overlay fidelity sources should be preserved').toBe(JSON.stringify(overlaySources));
  expect(!report.resolved_fields.some(field => field.key === 'fidelity_sources'), 'Should not report derivation when overlay authority is present').toBe(true);
});

test('non-page-assembly scope does not derive fidelity sources', () => {
  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'blueprint',
    phase: 'development-component-build',
    scope: 'component-build',
    workspace: 'website',
    project: 'acme-site',
    manifest: { required: [] },
    dependencyRegistry,
    fileExists: existsFromSet(['.temp/handoff-resolver-tests/variant-01-clean.html']),
    userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
  });

  expect(report.status, 'Non-page-assembly scope should remain resolved').toBe('RESOLVED');
  expect(report.draft_handoff.fidelity_sources, 'Should not derive fidelity sources outside page-assembly').toBe(undefined);
});

test('canonical-path drift source includes the IA verification runbook path', () => {
  const deps = loadSkillDependencies();
  const iaPath = deps.input_producers?.ia_path?.canonical_paths?.[0] || '';
  const kit = fs.readFileSync(resolveInRepo('.claude', 'workflow', 'orchestrator', 'kit', 'input-verification-prompts.md'), 'utf8');
  expect(iaPath.length > 0, 'Expected ia_path canonical path').toBe(true);
  assertContains(kit, iaPath, 'Runbook should contain IA canonical path from machine-readable source');
});

test('complete synthetic handoff is admitted with or without verified_inputs', () => {
  setWorkspace('website');
  const handoff: HandoffObject = {
    $schema: 'handoff-v1',
    id: 'resolver-complete-synthetic',
    skill: 'dev-build-astro',
    mode: 'direct',
    route: 'default',
    inputs: {
      output_path: 'website/resolver-test',
      project_name: 'resolver-test',
      site_url: 'https://resolver-test.example',
      business_data_path: '.spec/shared/business/',
      project_path: '.spec/development/projects/resolver-test',
      component_library_path: '.spec/development/deliverables/design/components/resolver-test/',
      composition_maps_path: '.spec/development/deliverables/design/compositions/resolver-test/',
      analytics_config_path: '.spec/development/deliverables/architecture/analytics-config/resolver-test/analytics-config.yaml',
      schema_recommendations_path: '.spec/development/deliverables/testing/seo-planning/resolver-test/schema-recommendations.md'
    },
    outputs: {
      deliverable_dir: '.spec/development/deliverables/resolver-test/',
      log_path: '.spec/development/logs/dev-build-astro/2026-01-01-resolver-test.md'
    },
    verified_inputs: ['output_path', 'business_data_path'],
    user_confirmation: { proceed: true }
  };

  fs.mkdirSync(rootSpecPath('shared', 'business'), { recursive: true });
  const valid = validateHandoffSchema(handoff, 'dev-build-astro');
  expect(valid.valid, `Expected verified handoff to pass: ${JSON.stringify(valid.errors)}`).toBe(true);

  const omitted = { ...handoff };
  delete omitted.verified_inputs;
  const admitted = validateHandoffSchema(omitted, 'dev-build-astro');
  expect(admitted.valid, `Expected omitted verified_inputs to be admitted: ${JSON.stringify(admitted.errors)}`).toBe(true);

  const withoutProjectName: HandoffObject = { ...handoff, inputs: { ...handoff.inputs } };
  delete withoutProjectName.inputs!.project_name;
  const missingProjectName = validateHandoffSchema(withoutProjectName, 'dev-build-astro');
  expect(missingProjectName.valid, 'Expected handoff without project_name to fail the whole-skill-default route').toBe(false);
  expect(missingProjectName.errors.some(error => error.includes('Missing required input: project_name')), 'Expected missing project_name to block').toBe(true);
});

test('unknown overlay top-level key makes CLI exit non-zero without stdout JSON', () => {
  const overlayPath = path.join(TEST_DIR, 'unknown-overlay.json');
  fs.writeFileSync(overlayPath, JSON.stringify({ bad_key: true }), 'utf8');
  const result = spawnSync('bun', ['.claude/hooks/infrastructure/handoff-resolver.ts', 'draft', 'write-content', '--mode', 'direct', '--overlay', overlayPath], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  expect(result.status !== 0, 'CLI should fail').toBe(true);
  expect(result.stdout.trim(), 'CLI should not emit JSON on stdout').toBe('');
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

  expect(result.status !== 0, 'CLI should reject blueprint identity mismatch').toBe(true);
  expect(result.stdout.trim(), 'CLI mismatch should not emit a draft handoff').toBe('');
  assertContains(result.stderr, 'Handoff blueprint mismatch', 'CLI should explain the blueprint identity mismatch');
});

test('path-security-invalid overlay output makes CLI exit non-zero', () => {
  const overlayPath = path.join(TEST_DIR, 'bad-output-overlay.json');
  fs.writeFileSync(overlayPath, JSON.stringify({
    outputs: {
      deliverable_dir: 'C:\\bad\\out\\'
    }
  }), 'utf8');
  const result = spawnSync('bun', ['.claude/hooks/infrastructure/handoff-resolver.ts', 'draft', 'write-content', '--mode', 'direct', '--overlay', overlayPath], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  expect(result.status !== 0, 'CLI should fail').toBe(true);
  assertContains(result.stderr, 'absolute Windows paths not allowed', 'CLI should explain path security failure');
});

test('CLI rejects the removed --subroutines flag', () => {
  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    'write-content',
    '--mode',
    'direct',
    '--subroutines',
    'prep/extract-unit-specs'
  ], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  expect(result.status !== 0, 'CLI should fail').toBe(true);
  assertContains(result.stderr, '--subroutines is removed', 'CLI should explain the removal');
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

  expect(result.status !== 0, 'CLI should fail').toBe(true);
  assertContains(result.stderr, '--subroutines is removed', 'CLI should explain the removal');
});

test('CLI accepts repeated --prior-log flags', () => {
  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    'write-content',
    '--mode',
    'direct',
    '--prior-log',
    'a',
    '--prior-log',
    'b'
  ], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  expect(result.status, `CLI should pass: ${result.stderr}`).toBe(0);
});

test('direct draft of the apply-change route on meta-mapping inputs resolves with nothing missing', () => {
  // meta-row-change done-criterion 1: route apply-change requires only
  // meta_mapping_path; deliverable_dir is the mapping's own folder.
  const mappingDir = path.join(TEST_DIR, 'meta-row');
  fs.mkdirSync(mappingDir, { recursive: true });
  fs.copyFileSync(
    path.join(sourceRoot, '.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/meta-mapping.md'),
    path.join(mappingDir, 'meta-mapping.md')
  );
  const overlayPath = path.join(TEST_DIR, 'meta-row-overlay.json');
  fs.writeFileSync(overlayPath, JSON.stringify({
    route: 'apply-change',
    objective: 'Apply the named meta row edits.',
    inputs: { meta_mapping_path: '.temp/handoff-resolver-tests/meta-row/meta-mapping.md' },
    outputs: { deliverable_dir: '.temp/handoff-resolver-tests/meta-row/' }
  }), 'utf8');
  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    'test-audit-technical-seo',
    '--mode',
    'direct',
    '--overlay',
    overlayPath
  ], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  expect(result.status, `CLI should exit 0: ${result.stderr}`).toBe(0);
  const report = JSON.parse(result.stdout) as ResolverReport;
  expect(report.status, `draft should resolve: ${JSON.stringify(report.missing_fields)}`).toBe('RESOLVED');
  expect(report.missing_fields.length, 'nothing missing without page plan, wireframes, business data or scope').toBe(0);
  expect(report.draft_handoff.inputs?.meta_mapping_path, 'mapping input round-trips').toBe('.temp/handoff-resolver-tests/meta-row/meta-mapping.md');
  expect(report.draft_handoff.inputs?.scope, 'no scope is required or injected').toBe(undefined);
  expect(report.draft_handoff.outputs?.deliverable_dir, 'deliverable_dir is the mapping folder').toBe('.temp/handoff-resolver-tests/meta-row/');
});

test('CLI carries satellite blueprint phase inputs into deploy handoff', () => {
  setBlueprintState('seo/satellite-network-v2', 'network-deploy');
  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    'dev-cf-pages-deploy',
    '--mode',
    'blueprint',
    '--blueprint',
    'satellite-network-v2',
    '--phase',
    'network-deploy'
  ], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: childEnvironment
  });

  expect(result.status, `CLI should pass: ${result.stderr}`).toBe(0);
  const report = JSON.parse(result.stdout) as ResolverReport;
  expect(report.draft_handoff.inputs?.deploy_mode, 'Should carry satellite deploy_mode').toBe('satellite-network');
  expect(report.resolved_fields.some(field => field.key === 'deploy_mode' && field.source === 'blueprint_phase'), 'Should report blueprint phase source').toBe(true);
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

  expect(result.status, `CLI should pass: ${result.stderr}`).toBe(0);
  const report = JSON.parse(result.stdout) as ResolverReport;
  expect(report.draft_handoff.inputs?.deploy_mode, 'Should carry pitch deploy_mode').toBe('pitch');
  expect(report.resolved_fields.some(field => field.key === 'deploy_mode' && field.source === 'blueprint_phase'), 'Should report blueprint phase source').toBe(true);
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

  expect(result.status, `CLI should pass: ${result.stderr}`).toBe(0);
  const report = JSON.parse(result.stdout) as ResolverReport;
  expect(report.draft_handoff.inputs?.deploy_mode, 'Overlay should override phase deploy_mode').toBe('satellite');
  expect(report.resolved_fields.some(field => field.key === 'deploy_mode' && field.source === 'user_overlay'), 'Should report user overlay source').toBe(true);
  // The phase routes per-pitch, so the draft's receiving manifest is
  // phases/per-pitch.md: its only variant lane fires on deploy_mode=pitch,
  // and site_id exists only in the SKILL.md manifest. Overlaying satellite
  // activates no lane — required inputs reduce to deploy_mode itself.
  expect(!report.missing_fields.some(field => field.key === 'site_id'), 'site_id exists only in the SKILL.md manifest, not the receiving per-pitch manifest').toBe(true);
  expect(!report.missing_fields.some(field => field.key === 'pitch_id'), 'pitch variant lane must not fire when overlay sets satellite').toBe(true);
  expect(report.missing_fields.every(field => field.key.startsWith('outputs.')), 'only output keys may be missing under the receiving manifest').toBe(true);
});

for (const [phase, skill] of [['outline', 'dev-create-pitch'], ['pitch-copy', 'write-draft-pitch-copy']] as const) {
  test(`CLI carries shared business path into pitch ${phase} handoff`, () => {
    setBlueprintState('pitch/client-pitch-presentation', phase);
    fs.mkdirSync(rootSpecPath('shared', 'business'), { recursive: true });
    const result = spawnSync('bun', [
      '.claude/hooks/infrastructure/handoff-resolver.ts',
      'draft',
      skill,
      '--mode',
      'blueprint',
      '--blueprint',
      'client-pitch-presentation',
      '--phase',
      phase
    ], {
      cwd: sourceRoot,
      encoding: 'utf8',
      env: childEnvironment
    });

    expect(result.status, `CLI should pass: ${result.stderr}`).toBe(0);
    const report = JSON.parse(result.stdout) as ResolverReport;
    expect(report.draft_handoff.inputs?.business_data_path, 'Should carry canonical business_data_path').toBe('/.spec/shared/business/');
    expect(report.resolved_fields.some(field => field.key === 'business_data_path' && field.source === 'shared_business'), 'Should report shared_business source').toBe(true);
  });
}

test('pitch-copy handoff without business_data_path fails schema validation', () => {
  setBlueprintState('pitch/client-pitch-presentation', 'pitch-copy');
  fs.mkdirSync(rootSpecPath('shared', 'business'), { recursive: true });
  const handoff: HandoffObject = {
    $schema: 'handoff-v1',
    id: 'resolver-pitch-copy-business-data',
    skill: 'write-draft-pitch-copy',
    mode: 'blueprint',
    inputs: {
      pitch_outline_path: '.spec/workspaces/pitch/deliverables/resolver-test/outline.json',
      source_manifest_path: '.spec/workspaces/pitch/deliverables/resolver-test/source-manifest.json',
      business_data_path: '.spec/shared/business/',
      output_path: '.spec/workspaces/pitch/deliverables/resolver-test/pitch-copy.md'
    },
    user_confirmation: { proceed: true }
  };
  const present = validateHandoffSchema(handoff, 'write-draft-pitch-copy');
  expect(present.errors.some(error => error.includes('Missing required input: business_data_path')), `Present key should not be reported: ${JSON.stringify(present.errors)}`).toBe(false);

  const withoutKey: HandoffObject = { ...handoff, inputs: { ...handoff.inputs } };
  delete withoutKey.inputs!.business_data_path;
  const missing = validateHandoffSchema(withoutKey, 'write-draft-pitch-copy');
  expect(missing.errors.some(error => error.includes('Missing required input: business_data_path')), `Expected missing business_data_path to block: ${JSON.stringify(missing.errors)}`).toBe(true);
});

// ============================================================================
// Folded cases (plan D3, brief-3)
// ============================================================================

describe('effective-phases', () => {
  const GLOBAL_STATE_PATH = rootSpecPath('workspaces', 'global', 'orchestrator', 'state.md');

  function resetCaches(): void {
    resetWorkspaceCache();
    invalidatePhaseSkillCache();
  }

  function activateFixtureState(phase: string, phaseIndex: number, selectedExtensionIds: string[]): void {
    fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
    fs.writeFileSync(STATE_PATH, `---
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
    expect(report.draft_handoff.inputs?.fixture_source_path === 'fixture-extension-proof/source.md', `inserted inputs missing from draft: ${JSON.stringify(report.draft_handoff)}`).toBe(true);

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
        log_path: '.spec/testing/logs/test-verify/2026-01-01-fixture-evidence-capture.md'
      },
      user_confirmation: { proceed: true }
    }, 'test-verify');
    const continuityErrors = validation.errors.filter((error) =>
      error.includes('phase-not-in-blueprint') ||
      error.includes('phase-subroutines-not-carried') ||
      error.includes('subroutines[0] mismatch')
    );
    expect(continuityErrors.length === 0, `inserted phase continuity failed: ${JSON.stringify(continuityErrors)}`).toBe(true);
  });
});

// ============================================================================
// Bound-project resolver (plan D1/D2, brief-2)
// ============================================================================

describe('project-binding', () => {
  function boundLandingState(phase: string, slug: string): void {
    setBlueprintState('landing-pages/advertising-landing-page', phase, { offer_slug: slug });
  }

  test('bound blueprint resolves [project] and [project_slug] candidate paths from blueprint_bindings', () => {
    const manifest: InputManifest = {
      required: [
        { key: 'ia_path', type: 'path', description: 'IA' },
        { key: 'slug_dir', type: 'path', description: 'Slug dir' }
      ]
    };
    try {
      boundLandingState('development-component-build', 'offer-a');
      const report = draft({
        skillName: 'dev-build-astro',
        mode: 'blueprint',
        blueprint: 'advertising-landing-page',
        phase: 'development-component-build',
        scope: 'component-build',
        workspace: 'landing-pages',
        manifest,
        dependencyRegistry,
        fileExists: existsFromSet([
          '.spec/workspaces/landing-pages/deliverables/architecture/ia/offer-a.md',
          '.spec/workspaces/landing-pages/deliverables/testing/slug-dir/offer-a/'
        ]),
        userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
      });

      expect(report.status, 'Bound candidates should resolve').toBe('RESOLVED');
      expect(report.draft_handoff.inputs?.ia_path, '[project] should carry the bound slug').toBe('/.spec/workspaces/landing-pages/deliverables/architecture/ia/offer-a.md');
      expect(report.draft_handoff.inputs?.slug_dir, '[project_slug] should carry the bound slug').toBe('/.spec/workspaces/landing-pages/deliverables/testing/slug-dir/offer-a/');
      expect(report.resolved_fields.some(field => field.key === 'ia_path' && field.source === 'canonical_path'), 'Bound [project] should resolve through the canonical registry path').toBe(true);
    } finally {
      restoreWorkspace();
    }
  });

  test('explicit context callers resolve the bound value through input.projectBinding', () => {
    const manifest: InputManifest = {
      required: [{ key: 'ia_path', type: 'path', description: 'IA' }]
    };
    const report = draft({
      skillName: 'dev-build-astro',
      mode: 'blueprint',
      blueprint: 'explicit-context',
      blueprintPhases: [],
      blueprintBindings: { offer_slug: 'offer-c' },
      projectBinding: 'offer_slug',
      workspace: 'landing-pages',
      manifest,
      dependencyRegistry,
      fileExists: existsFromSet(['.spec/workspaces/landing-pages/deliverables/architecture/ia/offer-c.md']),
      userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
    });

    expect(report.status, 'Explicit binding key should resolve').toBe('RESOLVED');
    expect(report.draft_handoff.inputs?.ia_path, 'projectBinding key should pick the bound value').toBe('/.spec/workspaces/landing-pages/deliverables/architecture/ia/offer-c.md');
  });

  test('a differing --project value refuses with PROJECT_BINDING_CONFLICT', () => {
    try {
      boundLandingState('development-component-build', 'offer-a');
      assertThrowsWith(() => draft({
        skillName: 'dev-build-astro',
        mode: 'blueprint',
        blueprint: 'advertising-landing-page',
        phase: 'development-component-build',
        scope: 'component-build',
        workspace: 'landing-pages',
        project: 'other-slug',
        manifest: { required: [] },
        dependencyRegistry
      }), 'PROJECT_BINDING_CONFLICT', 'A --project differing from the bound slug must be refused');
    } finally {
      restoreWorkspace();
    }
  });

  test('unbound blueprint resolves [project] from the project input unchanged', () => {
    const manifest: InputManifest = {
      required: [{ key: 'ia_path', type: 'path', description: 'IA' }]
    };
    try {
      setBlueprintState('website/local-business-website', 'development-component-build');
      const report = draft({
        skillName: 'dev-build-astro',
        mode: 'blueprint',
        blueprint: 'local-business-website',
        phase: 'development-component-build',
        scope: 'component-build',
        workspace: 'website',
        project: 'acme-plumbing',
        manifest,
        dependencyRegistry,
        fileExists: existsFromSet(['.spec/workspaces/website/deliverables/architecture/ia/acme-plumbing.md']),
        userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
      });

      expect(report.status, 'Unbound blueprint should resolve exactly as today').toBe('RESOLVED');
      expect(report.draft_handoff.inputs?.ia_path, 'Unbound [project] should follow the project input').toBe('/.spec/workspaces/website/deliverables/architecture/ia/acme-plumbing.md');
    } finally {
      restoreWorkspace();
    }
  });

  test('qualified request matches a bare workspace-state blueprint', () => {
    const phaseIndex = (parseBlueprintPhases('local-business-website') ?? []).findIndex((phase) => phase.name === 'development-component-build');
    try {
      writeActiveWorkspaceState(STATE_PATH, 'website');
      fs.writeFileSync(CONFIG_PATH, ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
      const workspaceStatePath = rootSpecPath('workspaces', 'website', 'orchestrator', 'state.md');
      fs.mkdirSync(path.dirname(workspaceStatePath), { recursive: true });
      fs.writeFileSync(workspaceStatePath, [
        '---',
        'mode: blueprint',
        'blueprint: local-business-website',
        'phase: development-component-build',
        `current_phase_index: ${phaseIndex}`,
        'selected_extension_ids: []',
        '---'
      ].join('\n'), 'utf8');
      const report = draft({
        skillName: 'dev-build-astro',
        mode: 'blueprint',
        blueprint: 'website/local-business-website',
        phase: 'development-component-build',
        scope: 'component-build',
        workspace: 'website',
        project: 'acme-plumbing',
        manifest: { required: [{ key: 'ia_path', type: 'path', description: 'IA' }] },
        dependencyRegistry,
        fileExists: existsFromSet(['.spec/workspaces/website/deliverables/architecture/ia/acme-plumbing.md']),
        userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
      });
      expect(report.status, 'Qualified handoff name must match the bare state value').toBe('RESOLVED');
    } finally {
      restoreWorkspace();
    }
  });

  test('repo-path request matches a qualified workspace-state blueprint', () => {
    try {
      setBlueprintState('website/local-business-website', 'development-component-build');
      const report = draft({
        skillName: 'dev-build-astro',
        mode: 'blueprint',
        blueprint: '.claude/workspaces/website/blueprints/local-business-website.md',
        phase: 'development-component-build',
        scope: 'component-build',
        workspace: 'website',
        project: 'acme-plumbing',
        manifest: { required: [{ key: 'ia_path', type: 'path', description: 'IA' }] },
        dependencyRegistry,
        fileExists: existsFromSet(['.spec/workspaces/website/deliverables/architecture/ia/acme-plumbing.md']),
        userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
      });
      expect(report.status, 'Repo-path handoff name must match the qualified state value').toBe('RESOLVED');
    } finally {
      restoreWorkspace();
    }
  });

  test('an unresolvable blueprint value still throws the mismatch', () => {
    try {
      setBlueprintState('website/local-business-website', 'development-component-build');
      assertThrowsWith(() => draft({
        skillName: 'dev-build-astro',
        mode: 'blueprint',
        blueprint: 'website/no-such-blueprint',
        phase: 'development-component-build',
        scope: 'component-build',
        workspace: 'website',
        manifest: { required: [] },
        dependencyRegistry
      }), 'Handoff blueprint mismatch', 'An unresolvable requested blueprint stays a mismatch');
    } finally {
      restoreWorkspace();
    }
  });

  test('bound project keys resolve from project_binding ahead of agreeing sources', () => {
    const manifest: InputManifest = {
      required: [
        { key: 'project_name', type: 'string', description: 'Project name' },
        { key: 'project_slug', type: 'string', description: 'Project slug' }
      ]
    };
    try {
      setBlueprintState('landing-pages/advertising-landing-page', 'development-component-build', {
        offer_slug: 'offer-a',
        project_name: 'offer-a'
      });
      const report = draft({
        skillName: 'dev-build-astro',
        mode: 'blueprint',
        blueprint: 'advertising-landing-page',
        phase: 'development-component-build',
        scope: 'component-build',
        workspace: 'landing-pages',
        manifest,
        dependencyRegistry,
        existingHandoff: { id: 'hr-existing-project-a', inputs: { project_name: 'offer-a' } },
        userOverlay: { inputs: { project_slug: 'offer-a' }, outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } },
        phaseInputs: { project_name: 'offer-a' }
      });

      expect(report.status, 'Agreeing sources should resolve').toBe('RESOLVED');
      expect(report.draft_handoff.inputs?.project_name, 'Bound value should write project_name').toBe('offer-a');
      expect(report.draft_handoff.inputs?.project_slug, 'Bound value should write project_slug').toBe('offer-a');
      const nameField = report.resolved_fields.find(field => field.key === 'project_name');
      const slugField = report.resolved_fields.find(field => field.key === 'project_slug');
      expect(nameField?.source, 'project_name should declare the project_binding source').toBe('project_binding');
      expect(slugField?.source, 'project_slug should declare the project_binding source').toBe('project_binding');
    } finally {
      restoreWorkspace();
    }
  });

  test('bound project keys refuse a differing literal binding, existing handoff, overlay, or phase input', () => {
    const manifest: InputManifest = {
      required: [{ key: 'project_name', type: 'string', description: 'Project name' }]
    };
    const differingCases: Array<{ label: string; bindings?: Record<string, string>; extra: Record<string, unknown> }> = [
      { label: 'literal binding', bindings: { offer_slug: 'offer-a', project_name: 'different' }, extra: {} },
      { label: 'existing handoff', extra: { existingHandoff: { inputs: { project_name: 'different' } } } },
      { label: 'user overlay', extra: { userOverlay: { inputs: { project_name: 'different' } } } },
      { label: 'phase input', extra: { phaseInputs: { project_name: 'different' } } }
    ];
    try {
      for (const testCase of differingCases) {
        setBlueprintState('landing-pages/advertising-landing-page', 'development-component-build', testCase.bindings ?? { offer_slug: 'offer-a' });
        assertThrowsWith(() => draft({
          skillName: 'dev-build-astro',
          mode: 'blueprint',
          blueprint: 'advertising-landing-page',
          phase: 'development-component-build',
          scope: 'component-build',
          workspace: 'landing-pages',
          manifest,
          dependencyRegistry,
          ...testCase.extra
        }), 'PROJECT_BINDING_CONFLICT', `A differing ${testCase.label} must be refused`);
      }
    } finally {
      restoreWorkspace();
    }
  });

  test('a malformed bound value fails closed with PROJECT_BINDING_CONFLICT', () => {
    try {
      boundLandingState('development-component-build', 'Bad Slug');
      assertThrowsWith(() => draft({
        skillName: 'dev-build-astro',
        mode: 'blueprint',
        blueprint: 'advertising-landing-page',
        phase: 'development-component-build',
        scope: 'component-build',
        workspace: 'landing-pages',
        manifest: { required: [] },
        dependencyRegistry
      }), 'PROJECT_BINDING_CONFLICT', 'A bound value failing the slug pattern must fail closed');
    } finally {
      restoreWorkspace();
    }
  });

  test('real dev-build-astro drafts diverge on project_name per bound slug', () => {
    try {
      const reports = ['offer-a', 'offer-b'].map((slug) => {
        boundLandingState('development-component-build', slug);
        return draft({
          skillName: 'dev-build-astro',
          mode: 'blueprint',
          blueprint: 'advertising-landing-page',
          phase: 'development-component-build',
          scope: 'component-build',
          workspace: 'landing-pages',
          manifest: getSkillInputs('dev-build-astro'),
          dependencyRegistry: loadSkillDependencies(),
          fileExists: () => false
        });
      });

      expect(reports[0].draft_handoff.inputs?.project_name, 'offer-a draft should bind project_name').toBe('offer-a');
      expect(reports[1].draft_handoff.inputs?.project_name, 'offer-b draft should bind project_name').toBe('offer-b');
      expect(reports[0].resolved_fields.find(field => field.key === 'project_name')?.source, 'astro project_name should declare project_binding').toBe('project_binding');
    } finally {
      restoreWorkspace();
    }
  });

  test('real arch-create-analytics-config drafts diverge on project_slug per bound slug', () => {
    try {
      const reports = ['offer-a', 'offer-b'].map((slug) => {
        boundLandingState('analytics-config', slug);
        return draft({
          skillName: 'arch-create-analytics-config',
          mode: 'blueprint',
          blueprint: 'advertising-landing-page',
          phase: 'analytics-config',
          scope: 'plan',
          workspace: 'landing-pages',
          manifest: getSkillInputs('arch-create-analytics-config'),
          dependencyRegistry: loadSkillDependencies(),
          fileExists: () => false
        });
      });

      expect(reports[0].draft_handoff.inputs?.project_slug, 'offer-a draft should bind project_slug').toBe('offer-a');
      expect(reports[1].draft_handoff.inputs?.project_slug, 'offer-b draft should bind project_slug').toBe('offer-b');
      expect(reports[0].resolved_fields.find(field => field.key === 'project_slug')?.source, 'analytics project_slug should declare project_binding').toBe('project_binding');
    } finally {
      restoreWorkspace();
    }
  });

  test('ecommerce-website analytics-config phase resolves ecommerce_platform into the draft handoff', () => {
    try {
      setBlueprintState('website/ecommerce-website', 'analytics-config');
      const report = draft({
        skillName: 'arch-create-analytics-config',
        mode: 'blueprint',
        blueprint: 'ecommerce-website',
        phase: 'analytics-config',
        scope: 'plan',
        workspace: 'website',
        manifest: getSkillInputs('arch-create-analytics-config'),
        dependencyRegistry: loadSkillDependencies(),
        fileExists: () => false
      });
      expect(report.draft_handoff.inputs?.ecommerce_platform, 'resolved handoff must carry inputs.ecommerce_platform: custom from the phase').toBe('custom');
    } finally {
      restoreWorkspace();
    }
  });

  test('real component-build subroutine manifest drafts diverge on [project] verification paths per bound slug', () => {
    const manifest = loadSubroutineInputs('dev-build-astro', 'phases/component-build');
    expect(manifest, 'Expected real component-build subroutine manifest').toBeTruthy();
    try {
      const reports = ['offer-a', 'offer-b'].map((slug) => {
        boundLandingState('development-component-build', slug);
        return draft({
          skillName: 'dev-build-astro',
          mode: 'blueprint',
          blueprint: 'advertising-landing-page',
          phase: 'development-component-build',
          scope: 'component-build',
          workspace: 'landing-pages',
          manifest,
          dependencyRegistry: loadSkillDependencies(),
          fileExists: () => false
        });
      });
      const targets = reports.map((report) => JSON.stringify(report.verification_actions.map((action) => action.target)));

      expect(targets[0].includes('offer-a'), 'offer-a draft should verify offer-a paths').toBe(true);
      expect(targets[0].includes('offer-b'), 'offer-a draft should not verify offer-b paths').toBe(false);
      expect(targets[1].includes('offer-b'), 'offer-b draft should verify offer-b paths').toBe(true);
      expect(targets[1].includes('offer-a'), 'offer-b draft should not verify offer-a paths').toBe(false);
    } finally {
      restoreWorkspace();
    }
  });

  test('real dev-cf-workers-deploy drafts stay clean and identical under both bindings', () => {
    try {
      const reports = ['offer-a', 'offer-b'].map((slug) => {
        boundLandingState('deployment-bringup', slug);
        return draft({
          skillName: 'dev-cf-workers-deploy',
          mode: 'blueprint',
          blueprint: 'advertising-landing-page',
          phase: 'deployment-bringup',
          scope: 'bring_up',
          workspace: 'landing-pages',
          manifest: getSkillInputs('dev-cf-workers-deploy'),
          dependencyRegistry: loadSkillDependencies(),
          fileExists: () => false
        });
      });

      expect(JSON.stringify(reports[0].draft_handoff.inputs), 'Deploy inputs should be identical under both bindings').toBe(JSON.stringify(reports[1].draft_handoff.inputs));
      expect(JSON.stringify(reports[0].resolved_fields), 'Deploy resolved fields should be identical under both bindings').toBe(JSON.stringify(reports[1].resolved_fields));
      expect(reports[0].resolved_fields.some(field => field.source === 'project_binding'), 'Deploy should record no project-binding fields').toBe(false);
    } finally {
      restoreWorkspace();
    }
  });

  test('bound slugs with consecutive or trailing hyphens resolve placeholders byte-exact', () => {
    const manifest: InputManifest = {
      required: [
        { key: 'ia_path', type: 'path', description: 'IA' },
        { key: 'slug_dir', type: 'path', description: 'Slug dir' }
      ]
    };
    for (const slug of ['offer--a', 'offer-a-']) {
      const report = draft({
        skillName: 'dev-build-astro',
        mode: 'blueprint',
        blueprint: 'explicit-context',
        blueprintPhases: [],
        blueprintBindings: { offer_slug: slug },
        projectBinding: 'offer_slug',
        workspace: 'landing-pages',
        manifest,
        dependencyRegistry,
        fileExists: existsFromSet([
          '.spec/workspaces/landing-pages/deliverables/architecture/ia/' + slug + '.md',
          '.spec/workspaces/landing-pages/deliverables/testing/slug-dir/' + slug + '/'
        ]),
        userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
      });

      expect(report.status, 'Bound slug ' + slug + ' should resolve').toBe('RESOLVED');
      expect(report.draft_handoff.inputs?.ia_path, '[project] should preserve ' + slug).toBe('/.spec/workspaces/landing-pages/deliverables/architecture/ia/' + slug + '.md');
      expect(report.draft_handoff.inputs?.slug_dir, '[project_slug] should preserve ' + slug).toBe('/.spec/workspaces/landing-pages/deliverables/testing/slug-dir/' + slug + '/');
    }
  });

  test('an agreeing existing project value does not mask a conflicting phase input', () => {
    try {
      boundLandingState('development-component-build', 'offer-a');
      assertThrowsWith(() => draft({
        skillName: 'dev-build-astro',
        mode: 'blueprint',
        blueprint: 'advertising-landing-page',
        phase: 'development-component-build',
        scope: 'component-build',
        workspace: 'landing-pages',
        manifest: { required: [{ key: 'project_name', type: 'string', description: 'Project name' }] },
        dependencyRegistry,
        phaseInputs: { project_name: 'offer-b' },
        existingHandoff: { id: 'hr-existing-project-conflict', inputs: { project_name: 'offer-a' } }
      }), 'PROJECT_BINDING_CONFLICT', 'A conflicting phase input masked by an agreeing existing value must be refused');
    } finally {
      restoreWorkspace();
    }
  });

  test('supplied non-required project keys still enforce the binding conflict', () => {
    const conflictingCases: Array<{ label: string; manifest: InputManifest; extra: Record<string, unknown> }> = [
      {
        label: 'overlay on optional key',
        manifest: { optional: [{ key: 'project_slug', type: 'string', description: 'Optional slug' }] },
        extra: { userOverlay: { inputs: { project_slug: 'offer-b' } } }
      },
      {
        label: 'existing handoff on optional key',
        manifest: { optional: [{ key: 'project_name', type: 'string', description: 'Optional name' }] },
        extra: { existingHandoff: { inputs: { project_name: 'offer-b' } } }
      },
      {
        label: 'phase input on undeclared key',
        manifest: { required: [] },
        extra: { phaseInputs: { project_name: 'offer-b' } }
      },
      {
        label: 'overlay on undeclared key',
        manifest: { required: [] },
        extra: { userOverlay: { inputs: { project_slug: 'offer-b' } } }
      }
    ];
    try {
      for (const testCase of conflictingCases) {
        boundLandingState('development-component-build', 'offer-a');
        assertThrowsWith(() => draft({
          skillName: 'dev-build-astro',
          mode: 'blueprint',
          blueprint: 'advertising-landing-page',
          phase: 'development-component-build',
          scope: 'component-build',
          workspace: 'landing-pages',
          manifest: testCase.manifest,
          dependencyRegistry,
          ...testCase.extra
        }), 'PROJECT_BINDING_CONFLICT', 'A conflicting ' + testCase.label + ' must be refused');
      }

      boundLandingState('development-component-build', 'offer-a');
      const report = draft({
        skillName: 'dev-build-astro',
        mode: 'blueprint',
        blueprint: 'advertising-landing-page',
        phase: 'development-component-build',
        scope: 'component-build',
        workspace: 'landing-pages',
        manifest: { optional: [
          { key: 'project_name', type: 'string', description: 'Optional name' },
          { key: 'project_slug', type: 'string', description: 'Optional slug' }
        ] },
        dependencyRegistry,
        existingHandoff: { id: 'hr-existing-project-agree', inputs: { project_name: 'offer-a' } },
        userOverlay: { inputs: { project_slug: 'offer-a' }, outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
      });
      expect(report.status, 'Agreeing non-required project values should pass through').toBe('RESOLVED');
      expect(report.draft_handoff.inputs?.project_name, 'Agreeing existing value should stay').toBe('offer-a');
      expect(report.draft_handoff.inputs?.project_slug, 'Agreeing overlay value should stay').toBe('offer-a');
    } finally {
      restoreWorkspace();
    }
  });

  test('a conflicting project input on the inferred active phase refuses with PROJECT_BINDING_CONFLICT', () => {
    const blueprintPath = path.join(tempRoot, '.claude', 'workspaces', 'global', 'blueprints', 'test-pb-infer.md');
    fs.writeFileSync(blueprintPath, [
      '---',
      'name: test-pb-infer',
      'version: "1.0.0"',
      'type: blueprint',
      'workspace_package: global',
      'workspace_scope: global',
      'artifact_root: test-pb-infer/',
      'planning_root: .spec/workspaces/global/',
      'bindings:',
      '  - offer_slug',
      'project_binding: offer_slug',
      'phases:',
      '  - name: p1',
      '    skill: test-subroutine-stub',
      '    inputs:',
      '      project_name: other-slug',
      '---'
    ].join('\n'), 'utf8');
    try {
      setBlueprintState('global/test-pb-infer', 'p1', { offer_slug: 'offer-a' });
      assertThrowsWith(() => draft({
        skillName: 'test-subroutine-stub',
        mode: 'blueprint',
        blueprint: 'test-pb-infer',
        manifest: { required: [{ key: 'project_name', type: 'string', description: 'Project name' }] },
        dependencyRegistry
      }), 'PROJECT_BINDING_CONFLICT', 'A conflicting project input on the inferred active phase must be refused');
    } finally {
      fs.rmSync(blueprintPath, { force: true });
      restoreWorkspace();
    }
  });
});

// ============================================================================
// Missing-output parity (resolver-missing-outputs D8-D10)
// ============================================================================

describe('missing-output parity', () => {
  const LOG_PATH = '.temp/handoff-resolver-tests/path-policy.md';
  const DIR_PATH = '.spec/test/deliverables/';
  const LOG_MESSAGE = 'Missing outputs.log_path (required for log enforcement)';
  const DIR_MESSAGE = 'Missing outputs.deliverable_dir (required unless the skill output-type is log)';
  const BATCH_MESSAGE = 'work.items requires outputs.deliverable_dir (batch/multi-file output)';
  const OBJECT_MESSAGE = 'Missing outputs object (required for deterministic handoffs)';

  function provideMessage(key: string): string {
    return 'Supply ' + key + ' via --existing-handoff or --overlay per invoke-contract Step 5; the destination need not exist yet. Ask the user only when no authorized destination exists.';
  }

  interface ParityRow {
    label: string;
    outputs: { log_path?: string; deliverable_dir?: string } | undefined;
    work: { items: string[] } | undefined;
    artifactExpected: string[];
    logExpected: string[];
  }

  const rows: ParityRow[] = [
    { label: 'no outputs', outputs: undefined, work: undefined, artifactExpected: ['outputs.log_path', 'outputs.deliverable_dir'], logExpected: ['outputs.log_path'] },
    { label: 'empty outputs', outputs: {}, work: undefined, artifactExpected: ['outputs.log_path', 'outputs.deliverable_dir'], logExpected: ['outputs.log_path'] },
    { label: 'only log', outputs: { log_path: LOG_PATH }, work: undefined, artifactExpected: ['outputs.deliverable_dir'], logExpected: [] },
    { label: 'only dir', outputs: { deliverable_dir: DIR_PATH }, work: undefined, artifactExpected: ['outputs.log_path'], logExpected: ['outputs.log_path'] },
    { label: 'both keys', outputs: { log_path: LOG_PATH, deliverable_dir: DIR_PATH }, work: undefined, artifactExpected: [], logExpected: [] },
    { label: 'both empty', outputs: { log_path: '', deliverable_dir: '' }, work: undefined, artifactExpected: ['outputs.log_path', 'outputs.deliverable_dir'], logExpected: ['outputs.log_path'] },
    { label: 'only log plus batch', outputs: { log_path: LOG_PATH }, work: { items: ['u1'] }, artifactExpected: ['outputs.deliverable_dir'], logExpected: ['outputs.deliverable_dir'] },
    { label: 'only log plus empty batch', outputs: { log_path: LOG_PATH }, work: { items: [] }, artifactExpected: ['outputs.deliverable_dir'], logExpected: [] }
  ];

  const postures = [
    { skill: 'cast-draft-changelog', kind: 'artifact' as const },
    { skill: 'dev-build-astro', kind: 'log' as const }
  ];

  for (const posture of postures) {
    for (const row of rows) {
      test(posture.skill + ' ' + row.label + ' reports literal outputs', () => {
        const expected = posture.kind === 'artifact' ? row.artifactExpected : row.logExpected;
        // The resolver fills outputs.log_path for every servable skill, so the
        // resolver-side expectation drops the literal key unless the overlay
        // supplied a present-but-empty value; the raw validator below keeps the
        // original contract expectation.
        const resolverExpected = row.outputs?.log_path === ''
          ? expected
          : expected.filter((key) => key !== 'outputs.log_path');
        const userOverlay: { outputs?: { log_path?: string; deliverable_dir?: string }; work?: { items: string[] } } = {};
        if (row.outputs !== undefined) {
          userOverlay.outputs = row.outputs;
        }
        if (row.work !== undefined) {
          userOverlay.work = row.work;
        }
        const report = draft({
          skillName: posture.skill,
          mode: 'direct',
          manifest: { required: [] },
          dependencyRegistry,
          ...(Object.keys(userOverlay).length > 0 ? { userOverlay } : {})
        });
        const missingOutputKeys = report.missing_fields.filter((field) => field.key.startsWith('outputs.')).map((field) => field.key);
        expect(JSON.stringify(missingOutputKeys), posture.skill + ' ' + row.label + ' missing keys').toBe(JSON.stringify(resolverExpected));
        expect(report.missing_fields.length, posture.skill + ' ' + row.label + ' has only output gaps').toBe(resolverExpected.length);
        for (const key of resolverExpected) {
          const field = report.missing_fields.find((candidate) => candidate.key === key);
          expect(field !== undefined, posture.skill + ' ' + row.label + ' finds ' + key).toBe(true);
          expect(field!.status, key + ' status').toBe('MISSING');
          expect(field!.source, key + ' source').toBe('handoff_contract');
          expect(field!.verification_required, key + ' verification').toBe(false);
          expect(field!.value, key + ' has no value').toBe(undefined);
          expect(field!.reason, key + ' has no reason').toBe(undefined);
          expect(field!.candidates, key + ' has no candidates').toBe(undefined);
          expect(field!.producer_skill, key + ' has no producer').toBe(undefined);
          const steps = report.orchestrator_next_steps.filter((step) => step.type === 'provide_output' && step.field === key);
          expect(steps.length, key + ' has one provide_output step').toBe(1);
          expect(steps[0].message, key + ' message').toBe(provideMessage(key));
          expect(steps[0].candidates, key + ' step has no candidates').toBe(undefined);
          expect(steps[0].producer_skill, key + ' step has no producer').toBe(undefined);
        }
        expect(report.verification_actions.some((action) => action.key.startsWith('outputs.')), posture.skill + ' ' + row.label + ' has no output verification').toBe(false);
        const minimal = {
          $schema: 'handoff-v1',
          id: 'parity-' + posture.skill + '-' + row.label.replace(/ /g, '-'),
          skill: posture.skill,
          mode: 'direct',
          inputs: {},
          ...(row.outputs !== undefined ? { outputs: row.outputs } : {}),
          ...(row.work !== undefined ? { work: row.work } : {})
        } as unknown as HandoffObject;
        const validation = validateHandoffSchema(minimal, posture.skill);
        if (expected.length > 0 && row.outputs === undefined) {
          expect(validation.errors.some((error) => error.includes(OBJECT_MESSAGE)), posture.skill + ' ' + row.label + ' validator reports missing object').toBe(true);
        } else if (expected.length > 0) {
          for (const key of expected) {
            if (key === 'outputs.log_path') {
              expect(validation.errors.some((error) => error.includes(LOG_MESSAGE)), posture.skill + ' ' + row.label + ' validator reports log').toBe(true);
            } else {
              const isBatch = row.work !== undefined && row.work.items.length > 0;
              if (posture.kind === 'artifact') {
                expect(validation.errors.some((error) => error.includes(DIR_MESSAGE)), posture.skill + ' ' + row.label + ' validator reports dir').toBe(true);
                if (isBatch) {
                  expect(validation.errors.some((error) => error.includes(BATCH_MESSAGE)), posture.skill + ' ' + row.label + ' validator reports batch').toBe(true);
                }
              } else if (isBatch) {
                expect(validation.errors.some((error) => error.includes(BATCH_MESSAGE)), posture.skill + ' ' + row.label + ' validator reports batch').toBe(true);
              } else {
                expect(validation.errors.some((error) => error.includes(DIR_MESSAGE)), posture.skill + ' ' + row.label + ' validator reports dir').toBe(true);
              }
            }
          }
        } else {
          expect(validation.errors.some((error) => error.includes('outputs.') || error.includes('work.items requires')), posture.skill + ' ' + row.label + ' validator is outputs-clean').toBe(false);
        }
      });
    }
  }

  test('partial overlay keeps log_path verbatim and reports only dir', () => {
    const report = draft({
      skillName: 'cast-draft-changelog',
      mode: 'direct',
      manifest: { required: [] },
      dependencyRegistry,
      userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
    });
    expect(report.draft_handoff.outputs?.log_path, 'Overlay log_path round-trips').toBe('.temp/handoff-resolver-tests/path-policy.md');
    expect(JSON.stringify(report.missing_fields.map((field) => field.key)), 'Only dir is missing').toBe(JSON.stringify(['outputs.deliverable_dir']));
  });

  test('existing-handoff partial keeps dir verbatim and the resolver fills the log', () => {
    const report = draft({
      skillName: 'cast-draft-changelog',
      mode: 'direct',
      manifest: { required: [] },
      dependencyRegistry,
      existingHandoff: { id: 'hr-existing-outputs', outputs: { deliverable_dir: '.spec/test/deliverables/' } }
    });
    expect(report.draft_handoff.outputs?.deliverable_dir, 'Existing dir round-trips').toBe('.spec/test/deliverables/');
    expect(JSON.stringify(report.missing_fields.map((field) => field.key)), 'Log is resolver-filled, nothing missing').toBe('[]');
  });

  test('non-existent destinations still resolve with byte-equal outputs', () => {
    const logPath = '.spec/test/deliverables/does-not-exist-resolver-missing-outputs/run.md';
    const dirPath = '.spec/test/deliverables/does-not-exist-resolver-missing-outputs/';
    const report = draft({
      skillName: 'cast-draft-changelog',
      mode: 'direct',
      manifest: { required: [] },
      dependencyRegistry,
      userOverlay: { outputs: { log_path: logPath, deliverable_dir: dirPath } },
      fileExists: () => false
    });
    expect(report.status, 'Non-existent destinations resolve').toBe('RESOLVED');
    expect(report.draft_handoff.outputs?.log_path, 'Log path is byte-equal').toBe(logPath);
    expect(report.draft_handoff.outputs?.deliverable_dir, 'Dir path is byte-equal').toBe(dirPath);
  });

  test('required empty with no outputs is MISSING with only output keys', () => {
    const report = draft({
      skillName: 'cast-draft-changelog',
      mode: 'direct',
      manifest: { required: [] },
      dependencyRegistry
    });
    expect(report.status, 'Outputs-only gap is MISSING').toBe('MISSING');
    expect(JSON.stringify(report.missing_fields.map((field) => field.key)), 'Only output keys are missing').toBe(JSON.stringify(['outputs.deliverable_dir']));
  });

  test('ambiguous overlay plus missing outputs reports both buckets', () => {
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
    expect(report.status, 'Ambiguous input plus missing outputs is AMBIGUOUS').toBe('AMBIGUOUS');
    assertField(report, 'ia_path', 'ambiguous_fields');
    expect(JSON.stringify(report.missing_fields.map((field) => field.key)), 'Outputs stay missing').toBe(JSON.stringify(['outputs.deliverable_dir']));
  });
});

test('media manifest relocation resolves workspace path via canonical_path', () => {
  const live = loadSkillDependencies();
  const entry = live.input_producers?.media_manifest_path;
  expect(entry?.canonical_paths?.[0], 'live canonical carries workspace placeholder at new path').toBe('/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json');
  expect(entry?.output_path_pattern, 'live pattern carries workspace placeholder at new path').toBe('/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json');
  const report = draft({
    skillName: 'dev-build-astro',
    mode: 'direct',
    workspace: 'acme',
    manifest: { required: [{ key: 'media_manifest_path', type: 'path', description: 'Media manifest' }] },
    dependencyRegistry: loadSkillDependencies(),
    fileExists: existsFromSet(['.spec/workspaces/acme/deliverables/development/media/media-manifest.json']),
    userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } }
  });
  expect(report.draft_handoff.inputs?.media_manifest_path, 'resolves to acme-interpolated path').toBe('/.spec/workspaces/acme/deliverables/development/media/media-manifest.json');
  expect(report.resolved_fields.find((field) => field.key === 'media_manifest_path')?.source, 'source is canonical_path').toBe('canonical_path');
});

// ============================================================================
// Draft handoff identity (brief criteria 1-5, plan T1/T2/T4/T5)
// ============================================================================

describe('draft-handoff-identity', () => {
  const NATIONAL_BLUEPRINT = 'website/national-brand-website';
  const PREP_PHASE = 'development-page-assembly-prep';
  const ANALYTICS_PATH = '/.spec/workspaces/website/deliverables/architecture/analytics-config/klobuk/analytics-config.yaml';

  function draftPrep(existingInputs: Record<string, unknown>, extra: Record<string, unknown> = {}): ResolverReport {
    return draft({
      skillName: 'dev-build-astro',
      mode: 'blueprint',
      blueprint: 'national-brand-website',
      phase: PREP_PHASE,
      scope: 'page-assembly-prep',
      dependencyRegistry,
      existingHandoff: { id: 'hr-existing-inputs', inputs: existingInputs },
      userOverlay: { outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' } },
      ...extra
    });
  }

  test('T1: page-assembly-prep draft fills [project] from existing inputs.project_name', () => {
    try {
      setBlueprintState(NATIONAL_BLUEPRINT, PREP_PHASE);
      const report = draftPrep({ project_name: 'klobuk', output_path: 'website/klobuk' }, { workspace: 'website' });
      expect(report.status, `klobuk draft should resolve: ${JSON.stringify(report.missing_fields)}`).toBe('RESOLVED');
      expect(report.draft_handoff.inputs?.analytics_config_path, '[project] must follow existing project_name, never the phase scope').toBe(ANALYTICS_PATH);
    } finally {
      restoreWorkspace();
    }
  });

  function assertUnresolvedProjectInput(report: ResolverReport): void {
    const input = report.draft_handoff.inputs?.analytics_config_path;
    expect(report.status, 'No project source must not report RESOLVED').not.toBe('RESOLVED');
    assertField(report, 'analytics_config_path', 'ambiguous_fields');
    const field = report.ambiguous_fields.find((candidate) => candidate.key === 'analytics_config_path');
    expect(field?.reason, 'Ambiguity must name the unresolved project placeholder').toBe('unresolved_project_placeholder');
    expect(JSON.stringify([field?.value, ...(field?.candidates ?? [])]), 'Report must name the literal [project] placeholder').toContain('[project]');
    expect(report.resolved_fields.some((candidate) => candidate.key === 'analytics_config_path'), 'Demoted input must leave resolved_fields').toBe(false);
    expect(report.verification_actions.some((action) => action.key === 'analytics_config_path' && action.target.includes('[project]')), 'Demoted input must not keep a templated verification action').toBe(false);
    if (typeof input === 'string') {
      expect(input.includes('page-assembly-prep'), 'Scope must never become the project segment').toBe(false);
      expect(input.includes('national-brand-website'), 'Blueprint name must never become the project segment').toBe(false);
    }
  }

  test('T2a: page-assembly-prep draft with no project source reports the optional analytics input unresolved', () => {
    try {
      setBlueprintState(NATIONAL_BLUEPRINT, PREP_PHASE);
      assertUnresolvedProjectInput(draftPrep({ output_path: 'website/klobuk' }, { workspace: 'website' }));
    } finally {
      restoreWorkspace();
    }
  });

  test('T2b: a required input interpolated with no project source demotes its resolved field and verification', () => {
    try {
      setBlueprintState(NATIONAL_BLUEPRINT, PREP_PHASE);
      const report = draftPrep(
        { output_path: 'website/klobuk' },
        {
          workspace: 'website',
          manifest: {
            required: [
              { key: 'output_path', type: 'path', description: 'Build root' },
              { key: 'analytics_config_path', type: 'path', description: 'Analytics config' }
            ]
          }
        }
      );
      assertUnresolvedProjectInput(report);
    } finally {
      restoreWorkspace();
    }
  });

  test('T4: page-assembly-prep draft with --workspace writes inputs.workspace and resolves the forms-provision obligation', () => {
    try {
      setBlueprintState(NATIONAL_BLUEPRINT, PREP_PHASE);
      const report = draftPrep({ project_name: 'klobuk', output_path: 'website/klobuk' }, { workspace: 'website' });
      const handoff = {
        ...report.draft_handoff,
        objective: 'Assemble pages for klobuk',
        user_confirmation: { proceed: true }
      };

      expect(report.draft_handoff.inputs?.workspace, '--workspace must write inputs.workspace').toBe('website');
      // Provenance: a supplied --workspace reads as a cli-arg-resolved field so
      // consumers like phase-capture's draft/operator provenance check find it.
      expect(report.resolved_fields.find((field) => field.key === 'workspace')?.source).toBe('cli_arg');
      const phases = parseBlueprintPhases(NATIONAL_BLUEPRINT);
      expect(phases, 'national-brand-website phases must parse').not.toBeNull();
      const validation = validateHandoffSchema(
        handoff,
        'dev-build-astro',
        createHandoffValidationContext(() => resolvedEffectivePhases(NATIONAL_BLUEPRINT, phases ?? []))
      );
      expect(validation.errors.some((error) => error.includes('subroutine-output-placeholder-unresolved')), `Dispatch validator must not report an unresolved placeholder: ${JSON.stringify(validation.errors)}`).toBe(false);
      expect(validation.valid, `Drafted handoff must pass the dispatch validator: ${JSON.stringify(validation.errors)}`).toBe(true);

      const { obligations, unknown } = collectObligations(null, handoff, 'dev-build-astro');
      expect(unknown.length, `Obligation templates must all resolve: ${JSON.stringify(unknown)}`).toBe(0);
      expect(obligations.some((obligation) => obligation.path === '/.spec/workspaces/website/context/development/klobuk/unit-specs/form-keys.yaml'), 'forms-provision obligation must resolve from inputs.workspace').toBe(true);
    } finally {
      restoreWorkspace();
    }
  });

  test('workspace overlays cannot replace a supplied workspace', () => {
    try {
      setBlueprintState(NATIONAL_BLUEPRINT, PREP_PHASE);
      for (const workspace of ['seo', '']) {
        expect(() => draftPrep(
          { project_name: 'klobuk', output_path: 'website/klobuk' },
          {
            workspace: 'website',
            userOverlay: {
              inputs: { workspace },
              outputs: { log_path: '.temp/handoff-resolver-tests/path-policy.md' }
            }
          }
        )).toThrow('WORKSPACE_BINDING_CONFLICT');
      }
    } finally {
      restoreWorkspace();
    }
  });

  test('T5: workspace binding agreement refuses a differing existing value and never synthesizes the key', () => {
    try {
      setBlueprintState(NATIONAL_BLUEPRINT, PREP_PHASE);
      assertThrowsWith(
        () => draftPrep({ workspace: 'seo', project_name: 'klobuk', output_path: 'website/klobuk' }, { workspace: 'website' }),
        'WORKSPACE_BINDING_CONFLICT',
        'A differing existing inputs.workspace must be refused'
      );
      let conflictMessage = '';
      try {
        draftPrep({ workspace: 'seo', project_name: 'klobuk', output_path: 'website/klobuk' }, { workspace: 'website' });
      } catch (error) {
        conflictMessage = error instanceof Error ? error.message : String(error);
      }
      assertContains(conflictMessage, 'seo', 'The conflict must name the existing value');
      assertContains(conflictMessage, 'website', 'The conflict must name the supplied value');

      const preserved = draftPrep({ workspace: 'seo', project_name: 'klobuk', output_path: 'website/klobuk' });
      expect(preserved.draft_handoff.inputs?.workspace, 'An existing value survives when no workspace is supplied').toBe('seo');

      const absent = draftPrep({ project_name: 'klobuk', output_path: 'website/klobuk' });
      expect(absent.draft_handoff.inputs?.workspace, 'No --workspace must never synthesize inputs.workspace').toBe(undefined);
    } finally {
      restoreWorkspace();
    }
  });
});

// ============================================================================
// resolver-declared-workspace (brief criteria 1-4): the producer writes
// inputs.workspace only when the receiver declares it.
// ============================================================================

describe('resolver-declared-workspace gate', () => {
  const { validateForHalt } = require('../../skills/dev-cf-workers-deploy/scripts/libraries/json-schema') as typeof import('../../skills/dev-cf-workers-deploy/scripts/libraries/json-schema');
  const deployHandoffSchema = JSON.parse(
    fs.readFileSync(path.join(sourceRoot, '.claude', 'skills', 'dev-cf-workers-deploy', 'data', 'deploy-handoff.schema.json'), 'utf8')
  ) as object;

  const DEPLOY_LOG_PATH = '.temp/handoff-resolver-tests/path-policy.md';

  function draftDeployPhase(phase: string, deployAction: string, overlayInputs: Record<string, unknown> = {}): ResolverReport {
    return draft({
      skillName: 'dev-cf-workers-deploy',
      mode: 'blueprint',
      blueprint: 'local-business-website',
      phase,
      workspace: 'website',
      dependencyRegistry,
      existingHandoff: {
        id: 'hr-declared-workspace',
        inputs: {
          project_root: 'website/test-site',
          project_config_path: '.spec/workspaces/website/infrastructure/deploy.yaml',
          registry_path: '.spec/shared/infrastructure/deploy-accounts.yaml'
        }
      },
      userOverlay: {
        inputs: { deploy_action: deployAction, ...overlayInputs },
        outputs: { log_path: DEPLOY_LOG_PATH }
      }
    });
  }

  test('go-live draft with deploy_action go_live carries no inputs.workspace and passes the deploy handoff schema', () => {
    try {
      setBlueprintState('website/local-business-website', 'deployment-go-live');
      const report = draftDeployPhase('deployment-go-live', 'go_live', { confirm_cutover: false });
      expect(report.draft_handoff.inputs?.workspace, 'A go-live receiver declares no workspace input, so the resolver must not write one').toBe(undefined);
      expect(report.resolved_fields.some((field) => field.key === 'workspace'), 'No key written means no cli_arg provenance line').toBe(false);
      const validation = validateForHalt(deployHandoffSchema, report.draft_handoff);
      expect(validation.ok, `The drafted go-live handoff must pass the deploy handoff schema with no hand edit: ${validation.ok === false ? validation.errors : ''}`).toBe(true);
    } finally {
      restoreWorkspace();
    }
  });

  test('direct dev-lens-connector draft with --workspace carries no inputs.workspace and reports no workspace provenance', () => {
    const report = draft({
      skillName: 'dev-lens-connector',
      mode: 'direct',
      workspace: 'website',
      dependencyRegistry,
      userOverlay: { route: 'default', outputs: { log_path: DEPLOY_LOG_PATH } }
    });
    expect(report.draft_handoff.inputs?.workspace, 'dev-lens-connector declares no workspace input in its manifest or route, so the resolver must not write one').toBe(undefined);
    expect(report.resolved_fields.some((field) => field.key === 'workspace'), 'No key written means no cli_arg provenance line').toBe(false);
  });

  test('dev-cf-workers-deploy prep draft with --workspace writes inputs.workspace with cli_arg provenance and no missing report', () => {
    try {
      setBlueprintState('website/local-business-website', 'deployment-prep');
      const report = draftDeployPhase('deployment-prep', 'prep');
      expect(report.draft_handoff.inputs?.workspace, 'The prep variant declares workspace, so the resolver must write it').toBe('website');
      const workspaceFields = report.resolved_fields.filter((field) => field.key === 'workspace');
      expect(workspaceFields.length, 'Exactly one resolved workspace field').toBe(1);
      expect(workspaceFields[0]?.source, 'A resolver-written key reports cli_arg provenance').toBe('cli_arg');
      expect(report.missing_fields.some((field) => field.key === 'workspace'), 'A written key must not stay reported missing').toBe(false);
      expect(report.orchestrator_next_steps.some((step) => step.field === 'workspace'), 'A written key must not keep an ask_user next step').toBe(false);
    } finally {
      restoreWorkspace();
    }
  });

  test('non-declaring receiver refuses a conflicting workspace from overlay or existing handoff', () => {
    for (const source of ['overlay', 'existing'] as const) {
      const input = {
        skillName: 'dev-lens-connector',
        mode: 'direct' as const,
        workspace: 'website',
        dependencyRegistry,
        userOverlay: source === 'overlay'
          ? { inputs: { workspace: 'seo' }, outputs: { log_path: DEPLOY_LOG_PATH } }
          : { outputs: { log_path: DEPLOY_LOG_PATH } },
        existingHandoff: source === 'existing'
          ? { id: 'hr-lens-existing', inputs: { workspace: 'seo' } }
          : undefined
      };
      assertThrowsWith(
        () => draft(input),
        'WORKSPACE_BINDING_CONFLICT',
        `A differing ${source} inputs.workspace must be refused even when the receiver declares no workspace`
      );
      let conflictMessage = '';
      try {
        draft(input);
      } catch (error) {
        conflictMessage = error instanceof Error ? error.message : String(error);
      }
      assertContains(conflictMessage, 'seo', `The conflict must name the ${source} value`);
      assertContains(conflictMessage, 'website', 'The conflict must name the supplied value');
    }

    const agreeing = draft({
      skillName: 'dev-lens-connector',
      mode: 'direct',
      workspace: 'website',
      dependencyRegistry,
      userOverlay: { inputs: { workspace: 'website' }, outputs: { log_path: DEPLOY_LOG_PATH } }
    });
    expect(agreeing.draft_handoff.inputs?.workspace, 'An agreeing overlay value passes through unharmed').toBe('website');
  });

  test('non-declaring receiver refuses a conflicting saved workspace even when the retry overlay agrees', () => {
    const input = {
      skillName: 'dev-lens-connector',
      mode: 'direct' as const,
      workspace: 'website',
      dependencyRegistry,
      existingHandoff: { id: 'hr-lens-retry', inputs: { workspace: 'seo' } },
      userOverlay: { inputs: { workspace: 'website' }, outputs: { log_path: DEPLOY_LOG_PATH } }
    };
    assertThrowsWith(
      () => draft(input),
      'WORKSPACE_BINDING_CONFLICT',
      'A saved conflicting inputs.workspace must be refused even when the retry overlay agrees with the CLI'
    );
    let conflictMessage = '';
    try {
      draft(input);
    } catch (error) {
      conflictMessage = error instanceof Error ? error.message : String(error);
    }
    assertContains(conflictMessage, 'seo', 'The conflict must name the saved value');
    assertContains(conflictMessage, 'website', 'The conflict must name the supplied value');
  });
});

describe('resolver-owned outputs.log_path (resolver-log-path leaf)', () => {
  const { logBasename } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');

  const businessOverlay: UserOverlay = {
    inputs: {
      records: [{ path: '.spec/shared/business/test/record.md', facts: [{ fact: 'f', source: 's' }] }]
    }
  };

  function draftBusiness(existingHandoff?: HandoffObject): ResolverReport {
    return draft({
      skillName: 'admin-add-business-records',
      mode: 'direct',
      dependencyRegistry,
      userOverlay: businessOverlay,
      existingHandoff
    });
  }

  test('draft fills outputs.log_path with the canonical workspace path and reports no output missing', () => {
    try {
      setWorkspace('website');
      const report = draftBusiness();
      const id = report.draft_handoff.id as string;
      const expected = `/.spec/workspaces/website/logs/administration/admin-add-business-records/${logBasename(id)}`;
      expect(report.draft_handoff.outputs?.log_path, 'filled log_path is the canonical builder path').toBe(expected);
      expect(
        report.missing_fields.some((field) => field.key === 'outputs.log_path'),
        'outputs.log_path is never among missing_fields'
      ).toBe(false);
    } finally {
      restoreWorkspace();
    }
  });

  test('draft fills the root .spec log path when no workspace is active', () => {
    try {
      setWorkspace(null);
      const report = draftBusiness();
      const id = report.draft_handoff.id as string;
      expect(
        report.draft_handoff.outputs?.log_path,
        'no-workspace draft fills the root category lane'
      ).toBe(`/.spec/administration/logs/admin-add-business-records/${logBasename(id)}`);
    } finally {
      restoreWorkspace();
    }
  });

  test('a crash-resume existing handoff keeps its id and resolves the canonical log path', () => {
    try {
      setWorkspace('website');
      const existing: HandoffObject = {
        $schema: 'handoff-v1',
        id: 'mini-blueprint-plan-7f9e2c',
        mode: 'direct',
        skill: 'admin-add-business-records',
        inputs: {
          records: [{ path: '.spec/shared/business/test/record.md', facts: [{ fact: 'f', source: 's' }] }]
        }
      };
      const report = draftBusiness(existing);
      const logPath = report.draft_handoff.outputs?.log_path as string;
      expect(
        logPath,
        'resolved log_path uses the handoff id inside the skill logs lane'
      ).toBe('/.spec/workspaces/website/logs/administration/admin-add-business-records/' + logBasename('mini-blueprint-plan-7f9e2c'));
      expect(
        /^\/\.spec\/workspaces\/website\/logs\/administration\/admin-add-business-records\/\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.md$/.test(logPath),
        `log_path carries the dated normalized basename: ${logPath}`
      ).toBe(true);
    } finally {
      restoreWorkspace();
    }
  });

  test('a caller-supplied admissible log_path is preserved verbatim', () => {
    try {
      setWorkspace('website');
      const supplied = '.spec/custom/manual-log.md';
      const report = draft({
        skillName: 'admin-add-business-records',
        mode: 'direct',
        dependencyRegistry,
        userOverlay: {
          inputs: {
            records: [{ path: '.spec/shared/business/test/record.md', facts: [{ fact: 'f', source: 's' }] }]
          },
          outputs: { log_path: supplied }
        }
      });
      expect(report.draft_handoff.outputs?.log_path, 'caller path is kept, not rebuilt').toBe(supplied);
    } finally {
      restoreWorkspace();
    }
  });

  test('a malformed .spec .md overlay log_path throws the judge message and the builder path', () => {
    try {
      setWorkspace('website');
      assertThrowsWith(
        () => draftWithOutputPath('log_path', '.spec/testing/logs/run.md'),
        'Malformed structured logs path',
        'the spec-path judge message reaches the draft refusal'
      );
      let thrown = '';
      try {
        draftWithOutputPath('log_path', '.spec/testing/logs/run.md');
      } catch (error) {
        thrown = error instanceof Error ? error.message : String(error);
      }
      // test-subroutine-stub has no registry entry, so the builder cannot
      // serve and the refusal carries the judge message alone.
      assertContains(thrown, 'Malformed structured logs path', 'the judge message is the whole refusal for unservable skills');
      let servedThrown = '';
      try {
        draft({
          skillName: 'admin-add-business-records',
          mode: 'direct',
          dependencyRegistry,
          userOverlay: {
            inputs: {
              records: [{ path: '.spec/shared/business/test/record.md', facts: [{ fact: 'f', source: 's' }] }]
            },
            outputs: { log_path: '.spec/testing/logs/run.md' }
          }
        });
      } catch (error) {
        servedThrown = error instanceof Error ? error.message : String(error);
      }
      assertContains(servedThrown, 'Malformed structured logs path', 'a served skill still throws the judge message');
      assertContains(servedThrown, 'expected outputs.log_path', 'the refusal names the expected path');
      assertContains(servedThrown, 'logs/administration/admin-add-business-records/', 'the refusal names the canonical skill folder');
    } finally {
      restoreWorkspace();
    }
  });

  test('a skill without output-type keeps outputs.log_path missing', () => {
    try {
      setWorkspace('website');
      const report = draft({
        skillName: 'admin-mini-blueprint',
        mode: 'direct',
        dependencyRegistry
      });
      expect(report.draft_handoff.outputs?.log_path, 'no registry output contract means no fill').toBe(undefined);
      expect(
        report.missing_fields.some((field) => field.key === 'outputs.log_path'),
        'outputs.log_path stays MISSING for an unservable skill'
      ).toBe(true);
    } finally {
      restoreWorkspace();
    }
  });
});

afterAll(() => {
  cleanup();
  cleanupFixture();
});


test('handoff-resolver draft over folders missing argument-kind prints no registry-argument-kind-invalid warning', () => {
  const missingDir = path.join(tempRoot, '.claude', 'skills', 'test-kind-missing');
  const invalidDir = path.join(tempRoot, '.claude', 'skills', 'test-kind-invalid');
  fs.mkdirSync(missingDir, { recursive: true });
  fs.writeFileSync(path.join(missingDir, 'SKILL.md'), `---\nname: test-kind-missing\ndescription: Fixture missing kind.\n---\n\n# Fixture\n`, 'utf8');
  fs.mkdirSync(invalidDir, { recursive: true });
  fs.writeFileSync(path.join(invalidDir, 'SKILL.md'), `---\nname: test-kind-invalid\ndescription: Fixture invalid kind.\nargument-kind: bogus\n---\n\n# Fixture\n`, 'utf8');
  try {
    const result = spawnSync('bun', [
      path.join(sourceRoot, '.claude', 'hooks', 'infrastructure', 'handoff-resolver.ts'),
      'draft',
      'write-content',
      '--mode',
      'direct'
    ], {
      cwd: sourceRoot,
      encoding: 'utf8',
      timeout: 30000,
      env: childEnvironment
    });

    expect(result.status, `CLI should pass: ${result.stderr}`).toBe(0);
    const report = JSON.parse(result.stdout) as ResolverReport;
    expect(report.draft_handoff?.skill, 'Resolver should return a draft for write-content').toBe('write-content');
    expect(result.stderr).not.toContain('registry-argument-kind-invalid');
  } finally {
    fs.rmSync(missingDir, { recursive: true, force: true });
    fs.rmSync(invalidDir, { recursive: true, force: true });
  }
});

test('technical SEO audit bind lines resolve deliverable_dir for preflight, crawl and analysis drafts', () => {
  const blueprintPath = path.join(tempRoot, '.claude', 'workspaces', 'seo', 'blueprints', 'technical-seo-audit.md');
  const blueprintBody = fs.readFileSync(blueprintPath, 'utf8');
  const handoffs: string | undefined = extractH2Sections(blueprintBody).find(({ heading }) => heading === 'Handoffs')?.content;
  if (handoffs === undefined) throw new Error('technical-seo-audit.md must have a Handoffs section');
  const sections: string[] = handoffs.split(/^### /m);
  const readBinding = (heading: string, pattern: RegExp): string => {
    const section: string | undefined = sections.find((text) => text.split('\n', 1)[0].trimEnd() === heading);
    const value: string | undefined = section?.match(pattern)?.[1];
    if (value === undefined) throw new Error(`technical-seo-audit.md must bind deliverable_dir under ${heading}`);
    return value;
  };
  const packRootBinding: RegExp = /^- Bind `outputs\.deliverable_dir` to `([^`\r\n]+)`/m;
  const preflightPackRoot: string = readBinding('Into Preflight', packRootBinding);
  const crawlPackRoot: string = readBinding('Preflight -> Crawl', packRootBinding);
  const analysisScript: string = readBinding(
    'Crawl -> Analysis',
    /^- Bind `inputs\.deliverable_dir` and `outputs\.deliverable_dir`[^\r\n]*`(scripts\/prepare-analysis-directory\.ts)`[^\r\n]*\bC4\b/m
  );

  const fixtureSlug = 'seo-audit-paths-fixture';
  const preparation = spawnSync('bun', [
    path.join(sourceRoot, '.claude', 'skills', 'test-audit-technical-seo', analysisScript),
    '--site-slug',
    fixtureSlug
  ], {
    cwd: sourceRoot,
    encoding: 'utf8',
    timeout: 30000,
    env: childEnvironment
  });
  expect(preparation.status, `analysis directory preparer failed: ${preparation.stderr}`).toBe(0);
  const analysisDirectoryAbsolute = resolveAnalysisDirectory(fixtureSlug);
  expect(JSON.parse(preparation.stdout).directory, 'preparer output must be resolveAnalysisDirectory').toBe(analysisDirectoryAbsolute);
  const analysisDirectory = repoRelativePath(analysisDirectoryAbsolute);
  const parentDirectory = repoRelativePath(path.dirname(analysisDirectoryAbsolute));
  const phases: Array<{ phase: string; route: string; bound: string; analysisInput: boolean }> = [
    { phase: 'seo-spider-preflight', route: 'setup', bound: preflightPackRoot, analysisInput: false },
    { phase: 'seo-spider-crawl', route: 'crawl', bound: crawlPackRoot, analysisInput: false },
    { phase: 'seo-analysis', route: 'analysis', bound: analysisDirectory, analysisInput: true }
  ];

  for (const { phase, route, bound, analysisInput } of phases) {
    if (!analysisInput) {
      expect(bound.replace(/^\/+/, ''), `${phase} pack root must be the parent of the analysis directory`).toBe(`${parentDirectory}/`);
    }
    setBlueprintState('seo/technical-seo-audit', phase);
    const overlayPath = path.join(TEST_DIR, `audit-bind-${phase}-overlay.json`);
    fs.writeFileSync(overlayPath, JSON.stringify({
      route,
      inputs: analysisInput ? { deliverable_dir: bound } : {},
      outputs: { deliverable_dir: bound }
    }), 'utf8');
    try {
      const result = spawnSync('bun', [
        '.claude/hooks/infrastructure/handoff-resolver.ts',
        'draft',
        'test-audit-technical-seo',
        '--mode',
        'blueprint',
        '--blueprint',
        'seo/technical-seo-audit',
        '--phase',
        phase,
        '--workspace',
        'seo',
        '--overlay',
        overlayPath
      ], {
        cwd: sourceRoot,
        encoding: 'utf8',
        timeout: 30000,
        env: childEnvironment
      });
      expect(result.status, `${phase} resolver CLI should exit 0: ${result.stderr}`).toBe(0);
      const report = JSON.parse(result.stdout) as ResolverReport;
      const missingKeys = report.missing_fields.map((field) => field.key);
      expect(missingKeys, `${phase} draft must not report outputs.deliverable_dir missing`).not.toContain('outputs.deliverable_dir');
      expect(missingKeys, `${phase} draft must not report deliverable_dir missing`).not.toContain('deliverable_dir');
      expect(report.draft_handoff.outputs?.deliverable_dir, `${phase} draft must carry the blueprint-bound value`).toBe(bound);
      if (analysisInput) {
        expect(report.draft_handoff.inputs?.deliverable_dir, `${phase} draft must carry the bound analysis input`).toBe(bound);
      }
    } finally {
      restoreWorkspace();
    }
  }
});
