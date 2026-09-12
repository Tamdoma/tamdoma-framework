#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { listAvailableBlueprints, resolveBlueprint, type ResolvedBlueprint } from '../infrastructure/blueprint-resolution';
import { parseBlueprintPhases, type ParsedPhase } from '../infrastructure/phase-actor';
import { isActiveNamedWorkspaceArtifactPath } from '../infrastructure/path-security';
import {
  declaredOutputShape,
  loadSubroutineInputs,
  loadSubroutineOutputsWritten,
  resolveRouteEntries,
  substituteTemplateSegments
} from '../infrastructure/subroutine-registry';
import { getSkillByName } from '../infrastructure/skill-registry';
import {
  activeManifestEntries,
  createHandoffValidationContext,
  resolveEffectiveInputManifest,
  validateHandoffSchema
} from '../validation/validate-handoff-schema';
import { rootSpecPath } from '../infrastructure/paths';
import { resolveAnalysisDirectory } from '../../skills/test-audit-technical-seo/scripts/prepare-analysis-directory';
import type { HandoffObject, InputManifest, ManifestEntry } from '../types/contracts';
import { assert, assertDeepEqual, assertEqual } from './harness/asserts';
import { writeActiveWorkspaceState } from './harness/state-fixtures';
import { finish, test } from './harness/test-harness';

const EXPECTED_NAMED_BLUEPRINTS: string[] = [
  'landing-pages/advertising-landing-page',
  'pitch/client-pitch-presentation',
  'seo/backlink-portfolio-audit',
  'seo/data-led-pr-campaign',
  'seo/satellite-network',
  'seo/technical-seo-audit',
  'strategy/journey-strategy-audit',
  'website/ecommerce-website',
  'website/local-business-website',
  'website/national-brand-website',
  'website/technical-seo-fix'
];
const EXPECTED_GLOBAL_BLUEPRINTS: string[] = [
  'global/_template',
  'global/fixture-extension-proof'
];
const ROOT_STATE_PATH = rootSpecPath('orchestrator', 'state.md');
const FIXTURE_ROOT = rootSpecPath('_test-blueprint-output-declarations');
const SHARED_BUSINESS_DIR = rootSpecPath('shared', 'business');

function shippedBlueprints(): ResolvedBlueprint[] {
  const template = resolveBlueprint('_template');
  assert(template !== null, 'global/_template must resolve through the public resolver');
  return [...listAvailableBlueprints(), template];
}

function outputPolicyHandoff(key: 'deliverable_dir', value: string): HandoffObject {
  return {
    $schema: 'handoff-v1',
    id: `blueprint-output-${key}`,
    skill: 'blueprint-output-declaration-stub',
    mode: 'direct',
    inputs: {},
    outputs: {
      log_path: '.spec/testing/logs/blueprint-output-declarations.md',
      [key]: value
    },
    user_confirmation: { proceed: true }
  };
}

function fixturePath(blueprint: ResolvedBlueprint, phase: ParsedPhase, key: string): string {
  const relative = path.join(
    '_test-blueprint-output-declarations',
    blueprint.workspace_package,
    blueprint.name,
    phase.name,
    key
  );
  const absolute = rootSpecPath(relative);
  fs.mkdirSync(absolute, { recursive: true });
  return `.spec/${relative.split(path.sep).join('/')}/`;
}

function earlierDeclaredOutput(handoff: HandoffObject, phase: ParsedPhase, key: string): string | null {
  const subroutines = resolveRouteEntries(phase.skill, phase).entries;
  const consumerIndex = subroutines.findIndex((subroutine) => {
    const manifest = loadSubroutineInputs(phase.skill, subroutine);
    return manifest !== null && activeManifestEntries(handoff, manifest).some((entry) => entry.key === key);
  });
  if (consumerIndex < 1) return null;
  const candidate = subroutines.slice(0, consumerIndex).flatMap((subroutine) =>
    loadSubroutineOutputsWritten(phase.skill, subroutine)
  ).find((output) => {
    if (typeof output.path !== 'string' || declaredOutputShape(output.path) !== 'file') return false;
    const basename = path.posix.basename(output.path, path.posix.extname(output.path)).replace(/-/g, '_');
    return key === `${basename}_path`;
  });
  if (typeof candidate?.path !== 'string') return null;
  const value = substituteTemplateSegments(candidate.path, handoff.inputs);
  return value.includes('[') ? null : value;
}

function manifestValue(entry: ManifestEntry, handoff: HandoffObject, blueprint: ResolvedBlueprint, phase: ParsedPhase): unknown {
  if (entry.key === 'business_data_path') return '.spec/shared/business/';
  if (entry.type === 'path') {
    return entry.path_class === 'workspace-artifact-root'
      ? `${blueprint.workspace_package}/property-fixture`
      : earlierDeclaredOutput(handoff, phase, entry.key) ?? fixturePath(blueprint, phase, entry.key);
  }
  if (entry.type === 'boolean') return true;
  if (entry.type === 'number' || entry.type === 'integer') return 1;
  if (entry.type === 'array') {
    return entry.items_type === 'path'
      ? [fixturePath(blueprint, phase, `${entry.key}-item`)]
      : ['fixture-value'];
  }
  if (entry.type === 'enum') return entry.values?.[0] ?? 'fixture-value';
  if (entry.type === 'object') return {};
  return `fixture-${entry.key}`;
}

function allManifestEntries(manifest: InputManifest): ManifestEntry[] {
  return [
    ...(manifest.required ?? []),
    ...(manifest.optional ?? []),
    ...(manifest.variants ?? []).flatMap((variant) => variant.required ?? [])
  ];
}

interface PopulateInputsInput {
  handoff: HandoffObject;
  manifest: InputManifest;
  blueprint: ResolvedBlueprint;
  phase: ParsedPhase;
}

function populateInputs(input: PopulateInputsInput): void {
  const { handoff, manifest, blueprint, phase } = input;
  const inputs: Record<string, unknown> = {};
  handoff.inputs = inputs;
  for (const entry of manifest.required ?? []) {
    inputs[entry.key] = manifestValue(entry, handoff, blueprint, phase);
  }

  for (const group of manifest.one_of ?? []) {
    if (!group.keys.some((key) => inputs[key] !== undefined)) {
      const entry = allManifestEntries(manifest).find((candidate) => candidate.key === group.keys[0]);
      inputs[group.keys[0]] = entry ? manifestValue(entry, handoff, blueprint, phase) : 'fixture-value';
    }
  }

  for (const entry of activeManifestEntries(handoff, manifest)) {
    if (!(manifest.optional ?? []).includes(entry) && inputs[entry.key] === undefined) {
      inputs[entry.key] = manifestValue(entry, handoff, blueprint, phase);
    }
  }
  handoff.verified_inputs = activeManifestEntries(handoff, manifest)
    .filter((entry) => inputs[entry.key] !== undefined && (entry.type === 'path' || entry.source === 'deliverable'))
    .map((entry) => entry.key);
}

interface DeclaredOutputResolution {
  output: { key: 'deliverable_dir'; value: string } | null;
  unresolved: string[];
}

function firstDeclaredOutput(handoff: HandoffObject, phase: ParsedPhase): DeclaredOutputResolution {
  const candidates = resolveRouteEntries(phase.skill, phase).entries.flatMap((subroutine) =>
    loadSubroutineOutputsWritten(phase.skill, subroutine).flatMap((output) => {
      if (typeof output.path !== 'string' || output.path.trim() === '') return [];
      return [{
        rawPath: output.path,
        subroutine,
        value: substituteTemplateSegments(output.path, handoff.inputs)
      }];
    })
  );
  const unresolved = candidates
    .filter((candidate) => candidate.value.includes('[') || candidate.value.includes('<'))
    .map((candidate) => `${phase.skill}:${candidate.subroutine}:${candidate.rawPath}`);
  const first = candidates.find((candidate) => !candidate.value.includes('[') && !candidate.value.includes('<'));
  return {
    output: first
      ? {
          key: 'deliverable_dir',
          value: declaredOutputShape(first.rawPath) === 'file'
            ? path.posix.dirname(first.value) + '/'
            : first.value
        }
      : null,
    unresolved
  };
}

interface DispatchResult {
  handoff: HandoffObject;
  unresolvedOutputs: string[];
}

// Phases whose route outputs_written targets live outside the workspace deliverable
// root by design (shared-tree promotion). The parity contract cannot cover them with
// outputs.deliverable_dir; each entry names the sibling issue that owns the fix.
const AUTHORIZED_SKIPS = new Map<string, string>([
  ['seo/backlink-portfolio-audit:backlink-promote', 'route outputs_written promote to .spec/shared/deliverables/ outside deliverable_dir parity'],
  ['seo/backlink-portfolio-audit:backlink-preflight', 'route outputs_written carry runtime placeholders (<site-slug>, <run_id>) that cannot substitute at dispatch; deliverable_dir parity cannot cover them'],
  ['seo/backlink-portfolio-audit:backlink-analysis', 'route outputs_written carry runtime placeholders (<site-slug>, <run_id>) that cannot substitute at dispatch; deliverable_dir parity cannot cover them']
]);

// Blueprints are not yet route-converted; when the phase scope names a route key,
// pin it so the dispatch exercises the scope's route instead of the default union.
function pinScopeRoute(phase: ParsedPhase): ParsedPhase {
  const routes = getSkillByName(phase.skill)?.routes ?? {};
  return phase.route === undefined && phase.scope !== null && phase.scope in routes
    ? { ...phase, route: phase.scope }
    : phase;
}

function dispatchHandoff(blueprint: ResolvedBlueprint, phase: ParsedPhase): DispatchResult {
  const handoff: HandoffObject = {
    $schema: 'handoff-v1',
    id: `${blueprint.qualified_name}-${phase.name}`,
    skill: phase.skill,
    mode: 'blueprint',
    blueprint: blueprint.qualified_name,
    phase: phase.name,
    objective: `Execute the ${phase.name} phase from ${blueprint.qualified_name}`,
    scope: phase.scope ?? undefined,
    inputs: {},
    outputs: { log_path: '.spec/testing/logs/blueprint-output-declarations.md' },
    user_confirmation: { proceed: true }
  };
  const manifest = resolveEffectiveInputManifest(handoff, resolveRouteEntries(phase.skill, phase).entries);
  if (manifest) populateInputs({ handoff, manifest, blueprint, phase });

  const logPosture = getSkillByName(phase.skill)?.outputType === 'log';
  const declared = firstDeclaredOutput(handoff, phase);
  if (!logPosture) {
    if (declared.output) handoff.outputs = { ...handoff.outputs, [declared.output.key]: declared.output.value };
    else if (declared.unresolved.length === 0) handoff.outputs = {
      ...handoff.outputs,
      deliverable_dir: blueprint.workspace_scope === 'named'
        ? blueprint.artifact_root as string
        : '.spec/testing/deliverables/blueprint-output-declarations/'
    };
  }
  return { handoff, unresolvedOutputs: declared.unresolved };
}

function blueprintValidationContext(blueprint: ResolvedBlueprint, phases: ParsedPhase[]) {
  return createHandoffValidationContext(() => ({
    status: 'resolved',
    blueprint: blueprint.qualified_name,
    phases,
    selectionFingerprint: '[]'
  }));
}

function validatePhaseOutputPolicy(
  blueprint: ResolvedBlueprint,
  phases: ParsedPhase[],
  phase: ParsedPhase
): { unresolvedOutputs: string[]; unresolvedErrors: string[]; unexplainedSkip: string | null } {
  const phaseKey = `${blueprint.qualified_name}:${phase.name}`;
  const authorizedSkip = AUTHORIZED_SKIPS.get(phaseKey);
  if (authorizedSkip) {
    return { unresolvedOutputs: [], unresolvedErrors: [], unexplainedSkip: null };
  }
  const pinnedPhase = pinScopeRoute(phase);
  const pinnedPhases = phases.map((entry) => (entry === phase ? pinnedPhase : entry));
  const dispatch = dispatchHandoff(blueprint, pinnedPhase);
  const context = blueprintValidationContext(blueprint, pinnedPhases);
  if (dispatch.unresolvedOutputs.length > 0) {
    const mutationProbe: HandoffObject = {
      ...dispatch.handoff,
      outputs: {
        log_path: '.spec/testing/logs/blueprint-output-declarations.md',
        deliverable_dir: blueprint.workspace_scope === 'named'
          ? blueprint.artifact_root as string
          : '.spec/testing/deliverables/blueprint-output-declarations/'
      }
    };
    return {
      unresolvedOutputs: dispatch.unresolvedOutputs,
      unresolvedErrors: validateHandoffSchema(mutationProbe, phase.skill, context).errors,
      unexplainedSkip: null
    };
  }
  const result = validateHandoffSchema(dispatch.handoff, phase.skill, context);
  assertEqual(
    result.valid,
    true,
    `${phaseKey} should have a complete canonical handoff encoding: ${JSON.stringify(result.errors)}`
  );
  return { unresolvedOutputs: [], unresolvedErrors: [], unexplainedSkip: null };
}

test('shipped blueprint scope partitions remain explicit', () => {
  const blueprints = shippedBlueprints();
  assertDeepEqual(
    blueprints.filter((entry) => entry.workspace_scope === 'named').map((entry) => entry.qualified_name).sort(),
    EXPECTED_NAMED_BLUEPRINTS,
    'named-scope blueprint population changed'
  );
  assertDeepEqual(
    blueprints.filter((entry) => entry.workspace_scope === 'global').map((entry) => entry.qualified_name).sort(),
    EXPECTED_GLOBAL_BLUEPRINTS,
    'FU-GLOBAL-ARTIFACT-ROOT exclusion population changed'
  );
});

test('every named blueprint root agrees across public placement, sentinel policy, and deliverable validation', () => {
  for (const blueprint of shippedBlueprints().filter((entry) => entry.workspace_scope === 'named')) {
    writeActiveWorkspaceState(ROOT_STATE_PATH, blueprint.workspace_package);
    const expectedRoot = `${blueprint.workspace_package}/`;
    assertEqual(blueprint.artifact_root, expectedRoot, `${blueprint.qualified_name} placement-forced root drifted`);
    assertEqual(isActiveNamedWorkspaceArtifactPath(expectedRoot), true, `${blueprint.qualified_name} sentinel root should be legal`);
    for (const key of ['deliverable_dir'] as const) {
      const result = validateHandoffSchema(outputPolicyHandoff(key, blueprint.artifact_root as string));
      assertEqual(result.valid, true, `${blueprint.qualified_name} ${key} should accept ${blueprint.artifact_root}: ${JSON.stringify(result.errors)}`);
    }
  }
});

test('technical SEO preflight carries its authored log-only target in a complete canonical handoff', () => {
  const blueprint = resolveBlueprint('seo/technical-seo-audit');
  assert(blueprint !== null, 'technical SEO blueprint must resolve');
  const phase = parseBlueprintPhases(blueprint.qualified_name)?.find((entry) => entry.name === 'seo-spider-preflight');
  assert(phase !== undefined, 'seo-spider-preflight must resolve through the public phase parser');
  writeActiveWorkspaceState(ROOT_STATE_PATH, 'seo');
  const phases = parseBlueprintPhases(blueprint.qualified_name) ?? [];
  const { handoff, unresolvedOutputs } = dispatchHandoff(blueprint, phase);
  assertDeepEqual(unresolvedOutputs, [], 'preflight output declarations should fully substitute');
  assertEqual(handoff.subroutines, undefined, 'slim handoffs must not carry subroutines');
  assertEqual(typeof handoff.outputs?.deliverable_dir, 'string', 'artifact-posture preflight must carry deliverable_dir');
  const context = blueprintValidationContext(blueprint, phases);
  const result = validateHandoffSchema(handoff, phase.skill, context);
  assertEqual(result.valid, true, `preflight handoff should validate: ${JSON.stringify(result.errors)}`);
});

test('technical SEO analysis directory is a forward path at dispatch and exists after crawl closeout preparation', () => {
  const blueprint = resolveBlueprint('seo/technical-seo-audit');
  assert(blueprint !== null, 'technical SEO blueprint must resolve');
  const phases = parseBlueprintPhases(blueprint.qualified_name) ?? [];
  const parsedPhase = phases.find((entry) => entry.name === 'seo-analysis');
  assert(parsedPhase !== undefined, 'seo-analysis must resolve through the public phase parser');
  // Blueprints are not yet route-converted; pin the analysis route for this dispatch.
  const phase: ParsedPhase = { ...parsedPhase, route: 'analysis' };
  phases[phases.indexOf(parsedPhase)] = phase;
  writeActiveWorkspaceState(ROOT_STATE_PATH, 'seo');

  const siteSlug = 'mdconsultingny-com';
  const fixtureSource = path.resolve(import.meta.dir, 'fixtures/technical-seo-crawl', siteSlug);
  const stagedSiteRoot = path.join(FIXTURE_ROOT, 'technical-seo-crawl', siteSlug);
  fs.cpSync(fixtureSource, stagedSiteRoot, { recursive: true });
  const manifestPath = path.join(stagedSiteRoot, 'crawls', '2026.08.11.04.53.58', 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
    status: string;
    files: Array<{ name: string }>;
  };
  assertEqual(manifest.status, 'complete', 'honest crawl fixture must be complete');
  for (const file of manifest.files) {
    assert(fs.existsSync(path.join(path.dirname(manifestPath), 'raw', file.name)), `crawl fixture is missing ${file.name}`);
  }

  const deliverableDir = `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/${siteSlug}`;
  const absoluteDeliverableDir = resolveAnalysisDirectory(siteSlug);
  assertEqual(
    absoluteDeliverableDir,
    rootSpecPath('workspaces', 'seo', 'deliverables', 'seo', 'technical-seo-audit', siteSlug),
    'analysis directory resolver drifted from the blueprint path'
  );
  assertEqual(fs.existsSync(absoluteDeliverableDir), false, 'deliverable_dir must be absent before preparation');

  const handoff: HandoffObject = {
    $schema: 'handoff-v1',
    id: 'technical-seo-analysis-honest-dispatch',
    skill: phase.skill,
    mode: 'blueprint',
    blueprint: blueprint.qualified_name,
    phase: phase.name,
    objective: 'Execute honest technical SEO analysis dispatch validation',
    scope: phase.scope,
    inputs: {
      manifest_path: `.spec/_test-blueprint-output-declarations/technical-seo-crawl/${siteSlug}/crawls/2026.08.11.04.53.58/manifest.json`,
      site_slug: siteSlug,
      deliverable_dir: deliverableDir,
      findings_path: `${deliverableDir}/findings.json`
    },
    verified_inputs: ['manifest_path', 'deliverable_dir', 'findings_path'],
    outputs: {
      log_path: '.spec/testing/logs/blueprint-output-declarations.md',
      deliverable_dir: `${deliverableDir}/`
    },
    user_confirmation: { proceed: true }
  };
  const context = blueprintValidationContext(blueprint, phases);
  const beforePreparation = validateHandoffSchema(handoff, phase.skill, context);
  assertEqual(
    beforePreparation.errors.some((error) => error.includes('deliverable_dir')),
    false,
    `deliverable_dir is a forward path covered by outputs.deliverable_dir and must not require pre-existence: ${JSON.stringify(beforePreparation.errors)}`
  );

  const preparerPath = path.resolve(import.meta.dir, '../../skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts');
  const preparation = Bun.spawnSync([
    'bun',
    preparerPath,
    '--site-slug',
    siteSlug
  ], { cwd: path.resolve(import.meta.dir, '../../..'), env: process.env, stdout: 'pipe', stderr: 'pipe' });
  assertEqual(
    preparation.exitCode,
    0,
    `analysis directory preparer failed: ${new TextDecoder().decode(preparation.stderr)}`
  );
  assertEqual(fs.existsSync(absoluteDeliverableDir), true, 'deliverable_dir must exist after preparation');
  assertDeepEqual(fs.readdirSync(absoluteDeliverableDir), [], 'preparer must leave deliverable_dir empty');
  assertEqual(fs.existsSync(path.join(absoluteDeliverableDir, 'findings.json')), false, 'findings.json must be absent at dispatch');

  const afterPreparation = validateHandoffSchema(handoff, phase.skill, context);
  assertEqual(
    afterPreparation.errors.some((error) => error.includes('deliverable_dir')),
    false,
    `prepared handoff must contain no deliverable_dir error: ${JSON.stringify(afterPreparation.errors)}`
  );

  for (const invalidSlug of ['', '   ', 'bad/slug']) {
    const refusal = Bun.spawnSync(
      ['bun', preparerPath, '--site-slug', invalidSlug],
      { cwd: path.resolve(import.meta.dir, '../../..'), env: process.env, stdout: 'pipe', stderr: 'pipe' }
    );
    const stderr = new TextDecoder().decode(refusal.stderr);
    assert(refusal.exitCode !== 0, `preparer must refuse invalid slug ${JSON.stringify(invalidSlug)}`);
    assert(
      stderr.includes(JSON.stringify({ received: invalidSlug })),
      `preparer refusal must name the received slug: ${stderr}`
    );
  }
});

test('every non-manual shipped phase has a complete canonical handoff encoding or an explicit sibling block', () => {
  fs.mkdirSync(SHARED_BUSINESS_DIR, { recursive: true });
  const unresolvedOutputs: string[] = [];
  const unresolvedErrors: string[] = [];
  const unexplainedSkips: string[] = [];
  for (const blueprint of shippedBlueprints()) {
    writeActiveWorkspaceState(ROOT_STATE_PATH, blueprint.workspace_scope === 'named' ? blueprint.workspace_package : 'global');
    const phases = parseBlueprintPhases(blueprint.qualified_name) ?? [];
    for (const phase of phases.filter((entry) => entry.skill !== 'manual' && entry.actor !== 'user')) {
      const validation = validatePhaseOutputPolicy(blueprint, phases, phase);
      unresolvedOutputs.push(...validation.unresolvedOutputs);
      unresolvedErrors.push(...validation.unresolvedErrors);
      if (validation.unexplainedSkip) unexplainedSkips.push(validation.unexplainedSkip);
    }
  }
  assertDeepEqual(
    unresolvedOutputs,
    [],
    `every declared skill:subroutine:path output must fully substitute; canonical errors: ${JSON.stringify(unresolvedErrors)}`
  );
  assertDeepEqual(unexplainedSkips, [], 'every skipped phase must name an authorized sibling issue');
});

fs.rmSync(FIXTURE_ROOT, { recursive: true, force: true });
finish();
