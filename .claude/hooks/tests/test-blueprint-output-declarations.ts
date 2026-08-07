#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { listAvailableBlueprints, resolveBlueprint, type ResolvedBlueprint } from '../infrastructure/blueprint-resolution';
import { parseBlueprintPhases, type ParsedPhase } from '../infrastructure/phase-actor';
import { isActiveNamedWorkspaceArtifactPath } from '../infrastructure/path-security';
import {
  declaredOutputShape,
  loadSubroutineHandoffOutputMode,
  loadSubroutineOutputsWritten,
  substituteTemplateSegments
} from '../infrastructure/subroutine-registry';
import { activeManifestEntries, resolveEffectiveInputManifest, validateHandoffSchema } from '../validation/validate-handoff-schema';
import { rootSpecPath } from '../infrastructure/paths';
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
const SIBLING_BLOCKED_PHASES = new Map<string, string>([
  ['seo/technical-seo-audit:seo-analysis', 'intra-phase-dependency-undispatchable']
]);

function shippedBlueprints(): ResolvedBlueprint[] {
  const template = resolveBlueprint('_template');
  assert(template !== null, 'global/_template must resolve through the public resolver');
  return [...listAvailableBlueprints(), template];
}

function outputPolicyHandoff(key: 'deliverable_path' | 'deliverable_dir', value: string): HandoffObject {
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

function manifestValue(entry: ManifestEntry, blueprint: ResolvedBlueprint, phase: ParsedPhase): unknown {
  if (entry.type === 'path') {
    return entry.path_class === 'workspace-artifact-root'
      ? `${blueprint.workspace_package}/property-fixture`
      : fixturePath(blueprint, phase, entry.key);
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
  for (const entry of manifest.required ?? []) {
    inputs[entry.key] = manifestValue(entry, blueprint, phase);
  }
  handoff.inputs = inputs;

  for (const group of manifest.one_of ?? []) {
    if (!group.keys.some((key) => inputs[key] !== undefined)) {
      const entry = allManifestEntries(manifest).find((candidate) => candidate.key === group.keys[0]);
      inputs[group.keys[0]] = entry ? manifestValue(entry, blueprint, phase) : 'fixture-value';
    }
  }

  for (const entry of activeManifestEntries(handoff, manifest)) {
    if (!(manifest.optional ?? []).includes(entry) && inputs[entry.key] === undefined) {
      inputs[entry.key] = manifestValue(entry, blueprint, phase);
    }
  }
  handoff.verified_inputs = activeManifestEntries(handoff, manifest)
    .filter((entry) => inputs[entry.key] !== undefined && (entry.type === 'path' || entry.source === 'deliverable'))
    .map((entry) => entry.key);
}

function firstDeclaredOutput(handoff: HandoffObject, phase: ParsedPhase): { key: 'deliverable_path' | 'deliverable_dir'; value: string } | null {
  let first: { key: 'deliverable_path' | 'deliverable_dir'; value: string } | null = null;
  for (const subroutine of phase.subroutines ?? []) {
    for (const output of loadSubroutineOutputsWritten(phase.skill, subroutine)) {
      if (typeof output.path !== 'string' || output.path.trim() === '') continue;
      const value = substituteTemplateSegments(output.path, handoff.inputs);
      if (value.includes('[') || value.includes('<')) return null;
      first ??= {
        key: declaredOutputShape(output.path) === 'file' ? 'deliverable_path' : 'deliverable_dir',
        value
      };
    }
  }
  return first;
}

function dispatchHandoff(blueprint: ResolvedBlueprint, phase: ParsedPhase): HandoffObject {
  const handoff: HandoffObject = {
    $schema: 'handoff-v1',
    id: `${blueprint.qualified_name}-${phase.name}`,
    skill: phase.skill,
    mode: 'direct',
    scope: phase.scope ?? undefined,
    ...(phase.subroutines ? { subroutines: phase.subroutines } : {}),
    inputs: {},
    outputs: { log_path: '.spec/testing/logs/blueprint-output-declarations.md' },
    user_confirmation: { proceed: true }
  };
  const manifest = resolveEffectiveInputManifest(handoff);
  if (manifest) populateInputs({ handoff, manifest, blueprint, phase });

  const modes = (phase.subroutines ?? []).map((subroutine) =>
    loadSubroutineHandoffOutputMode(phase.skill, subroutine).status
  );
  const allLogOnly = modes.length > 0 && modes.every((mode) => mode === 'log-only');
  if (!allLogOnly) {
    const declared = firstDeclaredOutput(handoff, phase);
    if (declared) handoff.outputs = { ...handoff.outputs, [declared.key]: declared.value };
    else handoff.outputs = {
      ...handoff.outputs,
      deliverable_dir: blueprint.workspace_scope === 'named'
        ? blueprint.artifact_root as string
        : '.spec/testing/deliverables/blueprint-output-declarations/'
    };
  }
  return handoff;
}

function validatePhaseOutputPolicy(
  blueprint: ResolvedBlueprint,
  phase: ParsedPhase,
  unexplainedSkips: string[]
): void {
  const phaseKey = `${blueprint.qualified_name}:${phase.name}`;
  const blocker = SIBLING_BLOCKED_PHASES.get(phaseKey);
  if (blocker) {
    if (!['intra-phase-dependency-undispatchable', 'unit-execution-mandate-overreach'].includes(blocker)) {
      unexplainedSkips.push(`${phaseKey}:${blocker}`);
    }
    return;
  }
  const result = validateHandoffSchema(dispatchHandoff(blueprint, phase), phase.skill);
  assertEqual(
    result.valid,
    true,
    `${phaseKey} should have a complete canonical handoff encoding: ${JSON.stringify(result.errors)}`
  );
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
    for (const key of ['deliverable_path', 'deliverable_dir'] as const) {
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
  const handoff = dispatchHandoff(blueprint, phase);
  assertDeepEqual(handoff.subroutines, ['phases/whole-skill-setup'], 'technical-seo-audit-preflight-crawl-handoff target drifted');
  assertEqual(handoff.outputs?.deliverable_path, undefined, 'preflight must not fabricate a deliverable_path');
  assertEqual(handoff.outputs?.deliverable_dir, undefined, 'preflight must not fabricate a deliverable_dir');
  const result = validateHandoffSchema(handoff, phase.skill);
  assertEqual(result.valid, true, `preflight handoff should validate: ${JSON.stringify(result.errors)}`);
});

test('every non-manual shipped phase has a complete canonical handoff encoding or an explicit sibling block', () => {
  const unexplainedSkips: string[] = [];
  for (const blueprint of shippedBlueprints()) {
    writeActiveWorkspaceState(ROOT_STATE_PATH, blueprint.workspace_scope === 'named' ? blueprint.workspace_package : 'global');
    const phases = parseBlueprintPhases(blueprint.qualified_name) ?? [];
    for (const phase of phases.filter((entry) => entry.skill !== 'manual' && entry.actor !== 'user')) {
      validatePhaseOutputPolicy(blueprint, phase, unexplainedSkips);
    }
  }
  assertDeepEqual(unexplainedSkips, [], 'every skipped phase must name an authorized sibling issue');
});

fs.rmSync(FIXTURE_ROOT, { recursive: true, force: true });
finish();
