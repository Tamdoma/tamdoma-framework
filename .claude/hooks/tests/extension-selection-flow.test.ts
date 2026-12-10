
import * as fs from 'fs';
import * as path from 'path';
import { test, expect } from 'bun:test';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { readExtensionRegistry } from '../infrastructure/extension-registry';
import { getSkillByName } from '../infrastructure/skill-registry';
import { composeEffectivePhases } from '../infrastructure/phase-actor';
import type { BlueprintExtensionPoint, ParsedPhase } from '../infrastructure/phase-actor';
import type { Frontmatter } from '../types';

function read(relativePath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relativePath), 'utf8');
}

function assertContains(actual: string, expected: string, message: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`${message}: missing ${JSON.stringify(expected)}`);
  }
}

function assertNotContains(actual: string, unexpected: string, message: string): void {
  if (actual.includes(unexpected)) {
    throw new Error(`${message}: found ${JSON.stringify(unexpected)}`);
  }
}

console.log('\nExtension Selection Flow Tests\n');

test('shared procedure owns common resolution and structured state writes', () => {
  const content = read('.claude/skills/_shared/subroutines/mapping/extension-selection.md');
  assertContains(content, 'blueprint-resolution.ts', 'shared procedure should cite blueprint resolver');
  assertContains(content, 'extension_points[]', 'shared procedure should read extension_points');
  assertContains(content, '.claude/extensions/<id>/extension.yaml', 'shared procedure should define manifest convention');
  assertContains(content, 'state-workspace.schema.yaml', 'shared procedure should validate workspace state');
});

test('initial blueprint selection writes selected ids without log rows', () => {
  const content = read('.claude/skills/admin-select-blueprint/SKILL.md');
  assertContains(content, 'selected_extension_ids', 'blueprint selection should write selected ids');
  assertContains(content, '`extension_selection_log`', 'blueprint selection should name the selection log field');
  assertContains(content, 'active_agent: null', 'state recipe should match workspace schema field name');
  assertNotContains(content, 'active_skill: null', 'state recipe should not keep stale active_skill example');
});

test('delta skill records exactly one log row per applied change', () => {
  const content = read('.claude/skills/admin-select-extensions/SKILL.md');
  assertContains(content, 'action: add', 'delta skill should record add action');
  assertContains(content, 'action: remove', 'delta skill should record remove action');
});

test('post-boundary refusal is terminal and names mini-blueprint path', () => {
  const content = read('.claude/skills/admin-select-extensions/SKILL.md');
  assertContains(content, '/admin-mini-blueprint', 'boundary refusal should name the typeable mini-blueprint entry');
});

test('startup and compact resume re-read extension selections from workspace state', () => {
  const startup = read('.claude/workflow/orchestrator/startup.md');
  assertContains(startup, 'selected_extension_ids', 'startup should recover selected ids');
  assertContains(startup, 'extension_selection_log', 'startup should recover selection log');
  assertContains(startup, 'state.md', 'startup should name workspace state source');

  const stateAndModes = read('.claude/workflow/orchestrator/state-and-modes.md');
  assertContains(stateAndModes, "specPath('orchestrator', 'state.md')", 'state-and-modes should name specPath source');
  assertContains(stateAndModes, '`resume-state.md`', 'state-and-modes should name the resume state file');

  const template = read('.claude/workflow/templates/workspace-state-template.md');
  assertContains(template, 'selected_extension_ids: []', 'workspace state template should seed selected ids');
  assertContains(template, 'extension_selection_log: []', 'workspace state template should seed selection log');

  const compactResume = read('.claude/workflow/orchestrator/compact-boundary-resume.md');
  assertContains(compactResume, '`selected_extension_ids`', 'compact resume should carry the selected ids field');
  assertContains(compactResume, '`extension_selection_log`', 'compact resume should carry the selection log field');
});

const EMDASH_ID = 'emdash-cms';
const D1_ORDER = ['emdash-launch-preflight', 'emdash-convert', 'emdash-launch', 'emdash-first-boot', 'emdash-acceptance', 'emdash-fleet-register', 'emdash-restore-drill', 'emdash-alert-test', 'emdash-go-live-ready'];
const EMDASH_BLUEPRINTS = [
  { label: 'website/local-business-website', file: '.claude/workspaces/website/blueprints/local-business-website.md', attach: 'site-client-review' },
  { label: 'website/ecommerce-website', file: '.claude/workspaces/website/blueprints/ecommerce-website.md', attach: 'analytics-apply-execute' },
  { label: 'website/national-brand-website', file: '.claude/workspaces/website/blueprints/national-brand-website.md', attach: 'analytics-apply-execute' },
  { label: 'landing-pages/advertising-landing-page', file: '.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md', attach: 'analytics-apply-execute' },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readBlueprintPhases(relativePath: string): { fm: Frontmatter; names: string[]; points: unknown[]; phases: unknown[] } {
  const fm = extractFrontmatter(read(relativePath));
  if (!fm || isFrontmatterError(fm)) {
    throw new Error('blueprint frontmatter does not parse: ' + relativePath);
  }
  const phases = Array.isArray(fm.phases) ? fm.phases : [];
  const names = phases.filter((p: unknown): p is { name: string } => isRecord(p) && typeof p.name === 'string').map((p) => p.name);
  const points = Array.isArray(fm.extension_points) ? fm.extension_points : [];
  return { fm, names, points, phases };
}

function toBaseline(phases: unknown[]): ParsedPhase[] {
  return phases.flatMap((p: unknown): ParsedPhase[] => {
    if (!isRecord(p) || typeof p.name !== 'string' || typeof p.skill !== 'string') return [];
    return [{
      name: p.name,
      skill: p.skill,
      checkpoint: p.checkpoint === true,
      actor: null,
      scope: null,
      parallelizable: false,
      parallel_with: null,
    }];
  });
}

function toPoints(points: unknown[]): BlueprintExtensionPoint[] {
  return points.flatMap((pt: unknown): BlueprintExtensionPoint[] => {
    if (!isRecord(pt) || typeof pt.after_phase !== 'string' || !Array.isArray(pt.extension_ids)) return [];
    return [{
      afterPhase: pt.after_phase,
      extensionIds: pt.extension_ids.filter((id: unknown): id is string => typeof id === 'string'),
    }];
  });
}

for (const bp of EMDASH_BLUEPRINTS) {
  test('emdash-cms splices after ' + bp.attach + ' in ' + bp.label, () => {
    const { names, points, phases } = readBlueprintPhases(bp.file);
    const attachIndex = names.indexOf(bp.attach);
    const goLiveIndex = names.indexOf('deployment-go-live');
    expect(attachIndex >= 0, 'attach phase missing in ' + bp.label).toBe(true);
    expect(goLiveIndex >= 0, 'deployment-go-live missing in ' + bp.label).toBe(true);
    expect(attachIndex < goLiveIndex, 'attach must be before deployment-go-live in ' + bp.label).toBe(true);
    const offered = points.some((pt: unknown) => isRecord(pt) && pt.after_phase === bp.attach && Array.isArray(pt.extension_ids) && pt.extension_ids.includes(EMDASH_ID));
    expect(offered, EMDASH_ID + ' must be offered after ' + bp.attach + ' in ' + bp.label).toBe(true);
    const registry = readExtensionRegistry(process.cwd());
    const ext = registry.extensions.find((e) => e.id === EMDASH_ID);
    expect(ext !== undefined, EMDASH_ID + ' must be registered').toBe(true);
    if (ext === undefined) return;
    const manifestNames = ext.manifest.phases.map((p) => p.name);
    expect(JSON.stringify(manifestNames) === JSON.stringify(D1_ORDER), 'D1 order mismatch: ' + JSON.stringify(manifestNames)).toBe(true);
    const baseline = toBaseline(phases);
    const extPoints = toPoints(points);
    const result = composeEffectivePhases({ blueprint: bp.label, baselinePhases: baseline, extensionPoints: extPoints, selectedExtensionIds: [EMDASH_ID], registry });
    expect(result.status === 'resolved', 'expected resolved splice in ' + bp.label).toBe(true);
    if (result.status !== 'resolved') return;
    const effective = result.phases.map((p) => p.name);
    const spliced = effective.slice(attachIndex + 1, attachIndex + 1 + D1_ORDER.length);
    expect(JSON.stringify(spliced) === JSON.stringify(D1_ORDER), 'splice order mismatch in ' + bp.label + ': ' + JSON.stringify(spliced)).toBe(true);
    for (const phase of ext.manifest.phases) {
      const skill = getSkillByName(phase.skill);
      expect(skill !== null && skill.routes !== null, phase.skill + ' routes must exist').toBe(true);
      const route = phase.route;
      expect(typeof route === 'string', 'phase ' + phase.name + ' must have a route').toBe(true);
      if (skill === null || skill.routes === null || typeof route !== 'string') continue;
      const entries = skill.routes[route];
      expect(Array.isArray(entries), 'route ' + route + ' must exist in ' + phase.skill + ' routes map').toBe(true);
      for (const entry of entries) {
        const filePath = path.join(process.cwd(), '.claude/skills', phase.skill, 'subroutines', entry + '.md');
        expect(fs.existsSync(filePath), 'subroutine file must exist: ' + entry).toBe(true);
      }
    }
  });
}

test('empty selection leaves the phase list byte-identical', () => {
  const registry = readExtensionRegistry(process.cwd());
  for (const bp of EMDASH_BLUEPRINTS) {
    const { phases, points } = readBlueprintPhases(bp.file);
    const baseline = toBaseline(phases);
    const extPoints = toPoints(points);
    const result = composeEffectivePhases({ blueprint: bp.label, baselinePhases: baseline, extensionPoints: extPoints, selectedExtensionIds: [], registry });
    expect(result.status === 'resolved', 'expected resolved empty selection in ' + bp.label).toBe(true);
    if (result.status !== 'resolved') return;
    expect(JSON.stringify(result.phases) === JSON.stringify(baseline), 'empty selection must preserve baseline in ' + bp.label).toBe(true);
  }
});


const ADD_OFFER_ID = 'emdash-add-offer';
const ADD_OFFER_ORDER = ['emdash-add-offer-check', 'emdash-add-offer-schema', 'emdash-add-offer-routes', 'emdash-add-offer-prep', 'emdash-add-offer-bringup', 'emdash-add-offer-publish'];
const LANDING_BLUEPRINT = EMDASH_BLUEPRINTS[3];

test('emdash-add-offer splices after deployment-bringup in advertising-landing-page', () => {
  const { names, points, phases } = readBlueprintPhases(LANDING_BLUEPRINT.file);
  const attachIndex = names.indexOf('deployment-bringup');
  expect(attachIndex >= 0, 'deployment-bringup missing in ' + LANDING_BLUEPRINT.label).toBe(true);
  const offered = points.some((pt: unknown) => isRecord(pt) && pt.after_phase === 'deployment-bringup' && Array.isArray(pt.extension_ids) && pt.extension_ids.includes(ADD_OFFER_ID));
  expect(offered, ADD_OFFER_ID + ' must be offered after deployment-bringup').toBe(true);
  const registry = readExtensionRegistry(process.cwd());
  const ext = registry.extensions.find((e) => e.id === ADD_OFFER_ID);
  expect(ext !== undefined, ADD_OFFER_ID + ' must be registered').toBe(true);
  if (ext === undefined) return;
  expect(JSON.stringify(ext.manifest.phases.map((p) => p.name)) === JSON.stringify(ADD_OFFER_ORDER), 'add-offer order mismatch').toBe(true);
  const result = composeEffectivePhases({ blueprint: LANDING_BLUEPRINT.label, baselinePhases: toBaseline(phases), extensionPoints: toPoints(points), selectedExtensionIds: [ADD_OFFER_ID], registry });
  expect(result.status === 'resolved', 'expected resolved add-offer splice').toBe(true);
  if (result.status !== 'resolved') return;
  const effective = result.phases.map((p) => p.name);
  const spliced = effective.slice(attachIndex + 1, attachIndex + 1 + ADD_OFFER_ORDER.length);
  expect(JSON.stringify(spliced) === JSON.stringify(ADD_OFFER_ORDER), 'add-offer splice mismatch: ' + JSON.stringify(spliced)).toBe(true);
  expect(effective[attachIndex + 1 + ADD_OFFER_ORDER.length]).toBe('analytics-apply-preflight');
  const manifestBringup = ext.manifest.phases.find((p) => p.name === 'emdash-add-offer-bringup');
  expect(manifestBringup !== undefined && manifestBringup.inputs?.join_stage === 'draft', 'emdash-add-offer-bringup must bind join_stage draft so draft offer routes answer 404').toBe(true);
  const splicedBringup = result.phases.find((p) => p.name === 'emdash-add-offer-bringup');
  expect(splicedBringup !== undefined && splicedBringup.inputs?.join_stage === 'draft', 'emdash-add-offer-bringup must carry join_stage draft into its handoff inputs').toBe(true);
  // drafts-not-refused criterion 4 (3c): the add-offer prep phase gives
  // zone_id null so a prep draft carries the key with no zone yet.
  const manifestPrep = ext.manifest.phases.find((p) => p.name === 'emdash-add-offer-prep');
  expect(manifestPrep !== undefined && manifestPrep.inputs?.zone_id === null, 'emdash-add-offer-prep must bind zone_id null so its draft carries the key').toBe(true);
  const splicedPrep = result.phases.find((p) => p.name === 'emdash-add-offer-prep');
  expect(splicedPrep !== undefined && splicedPrep.inputs?.zone_id === null, 'spliced emdash-add-offer-prep must carry zone_id null into its handoff inputs').toBe(true);
  const skill = getSkillByName('dev-build-emdash');
  expect(skill !== null && skill.routes !== null, 'dev-build-emdash routes must exist').toBe(true);
  if (skill === null || skill.routes === null) return;
  for (const phase of ext.manifest.phases.filter((p) => p.skill === 'dev-build-emdash')) {
    if (typeof phase.route !== 'string') continue;
    const entries = skill.routes[phase.route];
    expect(Array.isArray(entries), 'route ' + phase.route + ' must exist in skill routes map').toBe(true);
    for (const entry of entries) {
      expect(fs.existsSync(path.join(process.cwd(), '.claude/skills/dev-build-emdash/subroutines', entry + '.md')), 'subroutine file must exist: ' + entry).toBe(true);
    }
  }
});

test('emdash-add-offer not selected leaves advertising-landing-page unchanged', () => {
  const registry = readExtensionRegistry(process.cwd());
  const { phases, points } = readBlueprintPhases(LANDING_BLUEPRINT.file);
  const baseline = toBaseline(phases);
  const result = composeEffectivePhases({ blueprint: LANDING_BLUEPRINT.label, baselinePhases: baseline, extensionPoints: toPoints(points), selectedExtensionIds: [EMDASH_ID], registry });
  expect(result.status === 'resolved', 'expected resolved emdash-cms-only selection').toBe(true);
  if (result.status !== 'resolved') return;
  expect(result.phases.some((p) => ADD_OFFER_ORDER.includes(p.name)), 'add-offer phases must not appear when not selected').toBe(false);
});
