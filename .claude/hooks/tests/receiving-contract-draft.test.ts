/**
 * receiving-contract-draft test (blueprint-walk leaf, done-criteria 1-4)
 *
 * The draft must select the same receiving contract admission selects
 * (design decision: option (a) — the route's first-entry inputs, not the
 * whole-skill SKILL.md manifest), keep explicit phase and overlay values,
 * and reach admission with the real component map and IA file, no
 * hand-added alias.
 *
 * - criterion 1: for every website blueprint's composition-maps-prep and
 *   composition-maps-finalize phase, a real draft over a temp workspace
 *   seeded with the recorded design-create-components output RESOLVES and
 *   passes real validateHandoffSchema with component_map + ia_path bound,
 *   and no component_library_path/ia_pages alias is drafted
 * - criterion 2: a census over every committed blueprint phase asserts the
 *   keys the resolver reports as its required fields equal the keys the
 *   receiving manifest admission selects requires
 * - criterion 3: an explicit phase input and an overlay input each still
 *   replace the resolver-drafted value; an overlay route selects the
 *   override route's receiving manifest
 * - criterion 4: skill-dependencies.yaml regeneration from live producer
 *   declarations yields the same input_producers key set plus only the new
 *   component_map entry
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, test, expect, describe } from 'bun:test';
import { load as loadYaml } from 'js-yaml';
import { createTempProjectRoot } from './harness/temp-project-root';
import { copySkillDefinitions } from './harness/skill-definitions';
import { resolvedEffectivePhases, seedWorkspaceState, resetWorkspaceCache } from './harness/state-fixtures';
import type { HandoffObject, InputManifest, ManifestEntry, ResolverReport } from '../types/contracts';
import type { ParsedPhase } from '../infrastructure/phase-actor';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('receiving-contract-draft-');
const tempRoot = project.root;
copySkillDefinitions(sourceRoot, tempRoot);
for (const subtree of [['workspaces'], ['extensions'], ['schemas'], ['workflow']]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const { draft, loadSkillDependencies } =
  require('../infrastructure/handoff-resolver') as typeof import('../infrastructure/handoff-resolver');
const { resolveReceivingManifest, resolveRouteEntries } =
  require('../infrastructure/subroutine-registry') as typeof import('../infrastructure/subroutine-registry');
const { validateHandoffSchema, createHandoffValidationContext } =
  require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
const { parseBlueprintPhases } =
  require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { rootSpecPath } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { collectSkillContracts, generateYaml } =
  require('../../workflow/scripts/generate-skill-deps') as typeof import('../../workflow/scripts/generate-skill-deps');
const { resetRepoRootCache } =
  require('../../skills/_shared/libraries/repo-paths') as typeof import('../../skills/_shared/libraries/repo-paths');
resetRepoRootCache();

const dependencyRegistry = loadSkillDependencies();

const WS = 'website';
const PROJECT = 'spine-plumbing';
const DELIV = `/.spec/workspaces/${WS}/deliverables`;

const WEBSITE_BLUEPRINTS = [
  'website/local-business-website',
  'website/ecommerce-website',
  'website/national-brand-website',
] as const;
const COMPOSITION_PHASES = ['composition-maps-prep', 'composition-maps-finalize'] as const;

// Read-only fixture sources stay anchored on the repo root; only the
// blueprint/skill surfaces are copied under the temp root.
const FIXTURES = path.join(sourceRoot, '.claude', 'hooks', 'tests', 'fixtures');
const COMPONENTS_OUTPUT = path.join(
  FIXTURES, 'declared-surfaces', 'recordings', 'components', 'output'
);
const SPINE_FAMILY = path.join(FIXTURES, 'composition-spine', 'family');

function stage(relTarget: string, srcAbs: string): void {
  const dest = path.join(tempRoot, relTarget);
  if (fs.statSync(srcAbs).isDirectory()) {
    fs.cpSync(srcAbs, dest, { recursive: true });
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(srcAbs, dest);
  }
}

// Stage the recorded components output plus the spine-family artifacts under
// the canonical producer paths the live skill-dependencies registry names.
function stageDeliverables(): void {
  stage(`${DELIV}/design/components/${PROJECT}/_component-map.json`, path.join(COMPONENTS_OUTPUT, '_component-map.json'));
  stage(`${DELIV}/architecture/ia/${PROJECT}.md`, path.join(SPINE_FAMILY, 'ia', 'architecture.md'));
  stage(`${DELIV}/writing/pages/${PROJECT}/`, path.join(SPINE_FAMILY, 'content'));
  stage(`${DELIV}/design/systems/${PROJECT}/tokens.yaml`, path.join(SPINE_FAMILY, 'design-system', 'tokens.yaml'));
  stage(`${DELIV}/architecture/wireframes/${PROJECT}/`, path.join(FIXTURES, 'composition-spine', 'live', 'wireframes'));
  // finalize's output_path is a path-typed overlay input and must exist on disk.
  fs.mkdirSync(path.join(tempRoot, DELIV, 'design', 'compositions', PROJECT), { recursive: true });
  // business_data_path resolves through the shared-business canonical path,
  // which must exist under the temp checkout for the draft to bind it.
  fs.mkdirSync(path.join(tempRoot, '.spec', 'shared', 'business'), { recursive: true });
}

function blueprintPhases(blueprint: string): ParsedPhase[] {
  const phases = parseBlueprintPhases(blueprint);
  if (phases === null) throw new Error(`blueprint ${blueprint} has no phases`);
  return phases;
}

function phaseOf(blueprint: string, phaseName: string): ParsedPhase {
  const phase = blueprintPhases(blueprint).find((candidate) => candidate.name === phaseName);
  if (!phase) throw new Error(`blueprint ${blueprint} has no phase ${phaseName}`);
  return phase;
}

function runDraft(input: Parameters<typeof draft>[0]): ResolverReport {
  return draft({ dependencyRegistry, ...input });
}

const OUTPUTS_OVERLAY = {
  outputs: {
    log_path: `.spec/workspaces/${WS}/logs/design/design-create-compositions/2026-11-12-${PROJECT}.md`,
    deliverable_dir: `${DELIV}/design/compositions/${PROJECT}/`,
  },
};

function allManifestEntryKeys(manifest: InputManifest): Set<string> {
  const keys = new Set<string>();
  for (const group of [manifest.required || [], manifest.optional || []]) {
    group.forEach((entry) => { keys.add(entry.key); });
  }
  for (const variant of manifest.variants || []) {
    (variant.required || []).forEach((entry) => { keys.add(entry.key); });
  }
  return keys;
}

// Criterion 2 compares keys the resolver drafts as required against the
// receiving manifest's required set. Resolver-internal derivations like
// fidelity_sources are handoff fields, not manifest inputs, so the census
// only counts manifest-declared keys.
function draftedRequiredKeys(report: ResolverReport, manifest: InputManifest): string[] {
  const declared = allManifestEntryKeys(manifest);
  return Array.from(new Set(
    [...report.resolved_fields, ...report.ambiguous_fields, ...report.missing_fields]
      .map((field) => field.key)
      .filter((key) => !key.startsWith('outputs.') && declared.has(key))
  )).sort();
}

function receivingManifest(skill: string, route: string | null): InputManifest {
  const receiving = resolveReceivingManifest(skill, route);
  if (receiving.kind !== 'manifest') return { required: [], optional: [] };
  return receiving.manifest;
}

// Mirrors activeVariantInputs in validate-handoff-schema.ts: variant `when`
// clauses match on inputs first, then top-level handoff fields.
function admissionRequiredKeys(skill: string, route: string | null, handoff: HandoffObject): string[] {
  const manifest = receivingManifest(skill, route);
  const inputs = handoff.inputs || {};
  const required = new Set<string>((manifest.required || []).map((entry) => entry.key));
  for (const variant of manifest.variants || []) {
    if (!variant.when || !variant.required) continue;
    const matches = Object.entries(variant.when).every(([key, expected]) => {
      const value = inputs[key] !== undefined ? inputs[key] : handoff[key];
      return Array.isArray(expected) ? expected.includes(value) : value === expected;
    });
    if (matches) variant.required.forEach((entry) => { required.add(entry.key); });
  }
  return [...required].sort();
}

function seedBlueprintState(blueprint: string, phaseName: string): void {
  const index = blueprintPhases(blueprint).findIndex((candidate) => candidate.name === phaseName);
  seedWorkspaceState({
    workspace: WS,
    mode: 'blueprint',
    blueprint,
    phase: phaseName,
    currentPhaseIndex: index,
    selectedExtensionIds: [],
  });
}

afterAll(() => {
  project.cleanup();
  resetRepoRootCache();
});

// ---------------------------------------------------------------------------
// Criterion 1: website prep + finalize drafts resolve and pass admission
// ---------------------------------------------------------------------------

describe('criterion 1: website composition phases draft + admit', () => {
  for (const blueprint of WEBSITE_BLUEPRINTS) {
    for (const phaseName of COMPOSITION_PHASES) {
      test(`${blueprint} ${phaseName} draft resolves and validates`, () => {
        seedBlueprintState(blueprint, phaseName);
        stageDeliverables();
        const report = runDraft({
          skillName: 'design-create-compositions',
          mode: 'blueprint',
          blueprint,
          phase: phaseName,
          workspace: WS,
          project: PROJECT,
          blueprintPhases: blueprintPhases(blueprint),
          blueprintBindings: {},
          userOverlay: {
            ...OUTPUTS_OVERLAY,
            objective: `Run ${phaseName} for ${PROJECT}`,
            inputs: { output_path: `${DELIV}/design/compositions/${PROJECT}/` },
          },
        });
        expect(report.status, JSON.stringify(report.missing_fields)).toBe('RESOLVED');
        const inputs = report.draft_handoff.inputs || {};
        expect(inputs.component_map, 'component_map must bind the recorded _component-map.json')
          .toBe(`${DELIV}/design/components/${PROJECT}/_component-map.json`);
        expect(inputs.ia_path, 'ia_path must bind the IA architecture.md')
          .toBe(`${DELIV}/architecture/ia/${PROJECT}.md`);
        expect(inputs.content_path, 'content_path must bind the writer deliverables')
          .toBe(`${DELIV}/writing/pages/${PROJECT}/`);
        if (phaseName === 'composition-maps-finalize') {
          expect(inputs.design_system_path, 'finalize requires design_system_path bound to tokens.yaml')
            .toBe(`${DELIV}/design/systems/${PROJECT}/tokens.yaml`);
        }
        expect(inputs.ia_pages, 'no parsed-page alias may be drafted').toBeUndefined();
        expect(inputs.component_library_path, 'no hand-added alias may be drafted').toBeUndefined();

        const handoff: HandoffObject = {
          ...report.draft_handoff,
          user_confirmation: { proceed: true },
        };
        const context = createHandoffValidationContext(() =>
          resolvedEffectivePhases(blueprint, blueprintPhases(blueprint))
        );
        const result = validateHandoffSchema(handoff, 'design-create-compositions', context);
        expect(result.errors, JSON.stringify(result.errors)).toEqual([]);
        expect(result.valid).toBe(true);
      });
    }
  }
});

// ---------------------------------------------------------------------------
// Criterion 2: drafted required-key census equals admission's required keys
// ---------------------------------------------------------------------------

describe('criterion 2: required-key census across blueprint phases', () => {
  const blueprintDir = path.join(tempRoot, '.claude', 'workspaces');
  const allBlueprints: string[] = [];
  for (const workspace of fs.readdirSync(blueprintDir)) {
    const dir = path.join(blueprintDir, workspace, 'blueprints');
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir).filter((name) => name.endsWith('.md') && !name.startsWith('_'))) {
      const name = file.replace(/\.md$/, '');
      allBlueprints.push(`${workspace}/${name}`);
    }
  }
  expect(allBlueprints.length).toBeGreaterThan(0);

  for (const blueprint of allBlueprints) {
    const phases = blueprintPhases(blueprint);
    for (const phase of phases) {
      const skill = phase.skill;
      if (!skill || skill === 'manual' || skill === 'internal') continue;
      test(`${blueprint} ${phase.name}: draft required keys equal admission's`, () => {
        const { route } = resolveRouteEntries(skill, phase);
        seedBlueprintState(blueprint, phase.name);
        const report = runDraft({
          skillName: skill,
          mode: 'blueprint',
          blueprint,
          phase: phase.name,
          workspace: blueprint.split('/')[0],
          project: PROJECT,
          blueprintPhases: phases,
          blueprintBindings: {},
          userOverlay: OUTPUTS_OVERLAY,
          fileExists: () => true,
        });
        const expected = admissionRequiredKeys(skill, route, report.draft_handoff);
        expect(draftedRequiredKeys(report, receivingManifest(skill, route)), `${blueprint} ${phase.name} resolver/admission required-key drift`)
          .toEqual(expected);
      });
    }
  }
});

// ---------------------------------------------------------------------------
// Criterion 3: explicit phase input and overlay values still replace drafts
// ---------------------------------------------------------------------------

describe('criterion 3: explicit values still replace drafted bindings', () => {
  const blueprint = 'website/local-business-website';
  const phaseName = 'composition-maps-finalize';
  const overridePath = `${DELIV}/design/components/${PROJECT}/operator-override-map.json`;

  test('phase inputs: value wins over the canonical producer path', () => {
    seedBlueprintState(blueprint, phaseName);
    stageDeliverables();
    stage(overridePath.replace(/^\//, ''), path.join(COMPONENTS_OUTPUT, '_component-map.json'));
    const phases = blueprintPhases(blueprint).map((phase) =>
      phase.name === phaseName
        ? { ...phase, inputs: { ...(phase.inputs || {}), component_map: overridePath } }
        : phase
    );
    const report = runDraft({
      skillName: 'design-create-compositions',
      mode: 'blueprint',
      blueprint,
      phase: phaseName,
      workspace: WS,
      project: PROJECT,
      blueprintPhases: phases,
      blueprintBindings: {},
      userOverlay: { ...OUTPUTS_OVERLAY, objective: 'x', inputs: { output_path: `${DELIV}/design/compositions/${PROJECT}/` } },
    });
    expect(report.draft_handoff.inputs?.component_map).toBe(overridePath);
  });

  test('overlay inputs: value wins over phase input and producer', () => {
    seedBlueprintState(blueprint, phaseName);
    stageDeliverables();
    const report = runDraft({
      skillName: 'design-create-compositions',
      mode: 'blueprint',
      blueprint,
      phase: phaseName,
      workspace: WS,
      project: PROJECT,
      blueprintPhases: blueprintPhases(blueprint),
      blueprintBindings: {},
      fileExists: () => true,
      userOverlay: {
        ...OUTPUTS_OVERLAY,
        objective: 'x',
        inputs: {
          output_path: `${DELIV}/design/compositions/${PROJECT}/`,
          component_map: `/.temp/overlay-map.json`,
        },
      },
    });
    expect(report.draft_handoff.inputs?.component_map).toBe('/.temp/overlay-map.json');
  });

  test('overlay route: override selects that route\'s receiving manifest', () => {
    seedBlueprintState(blueprint, phaseName);
    stageDeliverables();
    const report = runDraft({
      skillName: 'design-create-compositions',
      mode: 'blueprint',
      blueprint,
      phase: phaseName,
      workspace: WS,
      project: PROJECT,
      blueprintPhases: blueprintPhases(blueprint),
      blueprintBindings: {},
      userOverlay: { ...OUTPUTS_OVERLAY, objective: 'x', route: 'prep' },
    });
    // prep/page-planner's manifest requires ia_path + content_path + component_map
    // (no output_path); finalize's requires output_path. The draft must follow
    // the overlay route, so output_path is absent from the drafted required set.
    // Note: overlay route is a pass-through, so draft_handoff.route = 'prep'.
    expect(report.draft_handoff.route).toBe('prep');
    const keys = draftedRequiredKeys(report, receivingManifest('design-create-compositions', 'prep'));
    expect(keys).toContain('component_map');
    expect(keys).toContain('ia_path');
    expect(keys).not.toContain('output_path');
  });
});

test('redrafting the recorded finalize handoff uses its preserved route', () => {
  const existing: HandoffObject = JSON.parse(fs.readFileSync(
    path.join(FIXTURES, 'composition-spine', 'recordings', 'finalize', 'handoff.json'), 'utf8'
  )) as HandoffObject;
  const report: ResolverReport = runDraft({
    skillName: 'design-create-compositions',
    mode: 'direct',
    workspace: WS,
    project: 'spine',
    existingHandoff: existing,
  });
  expect(report.draft_handoff.route).toBe('finalize');
  expect(report.status).toBe('RESOLVED');
  expect(draftedRequiredKeys(report, receivingManifest('design-create-compositions', 'finalize')))
    .toEqual(admissionRequiredKeys('design-create-compositions', 'finalize', report.draft_handoff));
  expect(report.missing_fields).toEqual([]);
});

test('finalize drafts bind business_data_path from the shared-business contract', () => {
  const landingBlueprint = 'landing-pages/advertising-landing-page';
  const landingPhases = blueprintPhases(landingBlueprint);
  const cases: Array<{ blueprint: string; phases: ParsedPhase[]; bindings: Record<string, string> }> = [
    ...WEBSITE_BLUEPRINTS.map((blueprint) => ({ blueprint, phases: blueprintPhases(blueprint), bindings: {} })),
    { blueprint: landingBlueprint, phases: landingPhases, bindings: { offer_slug: PROJECT } },
  ];
  for (const { blueprint, phases, bindings } of cases) {
    seedBlueprintState(blueprint, 'composition-maps-finalize');
    stageDeliverables();
    const report = runDraft({
      skillName: 'design-create-compositions',
      mode: 'blueprint',
      blueprint,
      phase: 'composition-maps-finalize',
      workspace: blueprint.split('/')[0],
      project: PROJECT,
      blueprintPhases: phases,
      blueprintBindings: bindings,
      userOverlay: { ...OUTPUTS_OVERLAY, inputs: { output_path: `${DELIV}/design/compositions/${PROJECT}/` } },
    });
    expect(report.draft_handoff.inputs?.business_data_path,
      `${blueprint} finalize drafts business_data_path`).toBe('/.spec/shared/business/');
    expect(report.resolved_fields.some(
      (field) => field.key === 'business_data_path' && field.source === 'shared_business'),
      `${blueprint} business_data_path resolves through shared_business`).toBe(true);
  }
});

test('website finalize phase unit specs resolve to the staged writer directory', () => {
  const unitSpecsPath: string = `/.spec/workspaces/${WS}/context/writing/${PROJECT}/unit-specs/`;
  stage(unitSpecsPath, path.join(FIXTURES, 'composition-spine', 'recordings', 'write-content', 'artifacts', 'unit-specs'));
  for (const blueprint of WEBSITE_BLUEPRINTS) {
    seedBlueprintState(blueprint, 'composition-maps-finalize');
    stageDeliverables();
    const report: ResolverReport = runDraft({
      skillName: 'design-create-compositions',
      mode: 'blueprint',
      blueprint,
      phase: 'composition-maps-finalize',
      workspace: WS,
      project: PROJECT,
      blueprintPhases: blueprintPhases(blueprint),
      blueprintBindings: {},
      userOverlay: { ...OUTPUTS_OVERLAY, inputs: { output_path: `${DELIV}/design/compositions/${PROJECT}/` } },
    });
    expect(report.draft_handoff.inputs?.unit_specs_path).toBe(unitSpecsPath);
    expect(fs.statSync(path.join(tempRoot, report.draft_handoff.inputs?.unit_specs_path as string)).isDirectory()).toBe(true);
  }
});

// ---------------------------------------------------------------------------
// Criterion 4: skill-dependencies.yaml matches a fresh generation
// ---------------------------------------------------------------------------

describe('criterion 4: skill-dependencies.yaml regenerates deterministically', () => {
  test('committed input_producers key set equals a fresh generation plus no extras', () => {
    const committed = loadYaml(
      fs.readFileSync(path.join(tempRoot, '.claude', 'workflow', 'skill-dependencies.yaml'), 'utf8')
    ) as { input_producers?: Record<string, { producer_skill?: string; output_path_pattern?: string | null }> };
    const committedKeys = Object.keys(committed.input_producers || {}).sort();

    const { contracts } = collectSkillContracts();
    const generated = loadYaml(
      generateYaml(contracts, { input_producers: committed.input_producers })
    ) as { input_producers?: Record<string, { producer_skill?: string; output_path_pattern?: string | null }> };
    const generatedKeys = Object.keys(generated.input_producers || {}).sort();

    expect(generatedKeys, 'regeneration must not add or drop producer keys')
      .toEqual(committedKeys);
    expect(committed.input_producers?.component_map, 'component_map must be a produced key after regeneration')
      .toBeDefined();
    expect(committed.input_producers?.component_map?.producer_skill).toBe('design-create-components');
    expect(committed.input_producers?.component_map?.output_path_pattern)
      .toBe(`/.spec/workspaces/[workspace]/deliverables/design/components/[project]/_component-map.json`);
  });
});
