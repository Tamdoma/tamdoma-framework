/**
 * Blueprint Phase Split Tests
 *
 * Structural assertions for prep/exec/finalize phase splits:
 * - Each triple has a parallelizable exec phase with its configured skill
 * - No blueprint phase carries a subroutines: key (routes replaced them)
 * - Every phase route: resolves through the skill's routes: map
 * - Every repairs_with names an existing batch skill (batch: block)
 * - No phase skill is batch-writer and no route entry starts with batch/
 */

import * as fs from 'fs';
import * as path from 'path';
import { parseBlueprintPhases } from '../infrastructure/phase-actor';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { getSkillByName } from '../infrastructure/skill-registry';
import { repoRoot } from '../infrastructure/paths';

import { test, expect } from 'bun:test';

const ENUMERATED_BLUEPRINTS = [
  'website/local-business-website',
  'website/national-brand-website',
  'website/ecommerce-website',
  'landing-pages/advertising-landing-page',
  'seo/satellite-network-v2',
  'seo/data-led-pr-campaign',
  'global/_template'
];

interface TripleSpec {
  base: string;
  prep: string;
  finalize: string;
  execSkill: string;
  parentSkill: string;
}

const WEBSITE_TRIPLES: TripleSpec[] = [
  { base: 'wireframing', prep: 'wireframing-prep', finalize: 'wireframing-finalize', execSkill: 'arch-template-build-batch', parentSkill: 'arch-create-wireframe' },
  { base: 'content-writing', prep: 'content-writing-prep', finalize: 'content-writing-finalize', execSkill: 'write-batch', parentSkill: 'write-content' },
  { base: 'composition-maps', prep: 'composition-maps-prep', finalize: 'composition-maps-finalize', execSkill: 'design-compose-batch', parentSkill: 'design-create-compositions' },
  { base: 'development-data-extraction', prep: 'development-data-extraction-prep', finalize: 'development-data-extraction-finalize', execSkill: 'dev-build-astro', parentSkill: 'dev-build-astro' },
  { base: 'development-page-assembly', prep: 'development-page-assembly-prep', finalize: 'development-page-assembly-finalize', execSkill: 'dev-assemble-batch', parentSkill: 'dev-build-astro' }
];

const LANDING_TRIPLES: TripleSpec[] = [
  { base: 'development-data-extraction', prep: 'development-data-extraction-prep', finalize: 'development-data-extraction-finalize', execSkill: 'dev-extract-batch', parentSkill: 'dev-build-astro' },
  { base: 'development-page-assembly', prep: 'development-page-assembly-prep', finalize: 'development-page-assembly-finalize', execSkill: 'dev-assemble-batch', parentSkill: 'dev-build-astro' }
];

const TRIPLES_BY_BLUEPRINT: Record<string, TripleSpec[]> = {
  'website/local-business-website': WEBSITE_TRIPLES,
  'website/national-brand-website': WEBSITE_TRIPLES,
  'website/ecommerce-website': WEBSITE_TRIPLES,
  'landing-pages/advertising-landing-page': LANDING_TRIPLES
};

function blueprintFilePath(qualifiedName: string): string {
  const [workspacePackage, name] = qualifiedName.split('/');
  return path.join(repoRoot(), '.claude', 'workspaces', workspacePackage, 'blueprints', `${name}.md`);
}

function rawPhaseItems(qualifiedName: string): Record<string, unknown>[] {
  const content = fs.readFileSync(blueprintFilePath(qualifiedName), 'utf8');
  const frontmatter = extractFrontmatter(content);
  if (!frontmatter || isFrontmatterError(frontmatter) || !Array.isArray(frontmatter.phases)) {
    throw new Error(`Could not parse frontmatter phases for ${qualifiedName}`);
  }
  return frontmatter.phases as Record<string, unknown>[];
}

function allBlueprintFiles(): string[] {
  const workspacesRoot = path.join(repoRoot(), '.claude', 'workspaces');
  return fs.readdirSync(workspacesRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((workspace) => {
      const blueprintsDir = path.join(workspacesRoot, workspace.name, 'blueprints');
      if (!fs.existsSync(blueprintsDir)) return [];
      return fs.readdirSync(blueprintsDir)
        .filter((file) => file.endsWith('.md'))
        .map((file) => path.join(blueprintsDir, file));
    });
}

console.log('\nBlueprint Phase Split Tests');
console.log('==================================================\n');

test('(a) each split phase has an ordered prep/exec/finalize triple with a parallelizable exec and its configured skill', () => {
  for (const [blueprint, triples] of Object.entries(TRIPLES_BY_BLUEPRINT)) {
    const phases = parseBlueprintPhases(blueprint);
    if (!phases) throw new Error(`Expected ${blueprint} to resolve`);
    const byName = new Map(phases.map((phase) => [phase.name, phase]));

    for (const triple of triples) {
      const prep = byName.get(triple.prep);
      const exec = byName.get(triple.base);
      const finalize = byName.get(triple.finalize);
      expect(prep, `${blueprint} missing ${triple.prep}`).toBeDefined();
      expect(exec, `${blueprint} missing ${triple.base}`).toBeDefined();
      expect(finalize, `${blueprint} missing ${triple.finalize}`).toBeDefined();

      expect(prep!.skill, `${blueprint}/${triple.prep} skill`).toBe(triple.parentSkill);
      expect(finalize!.skill, `${blueprint}/${triple.finalize} skill`).toBe(triple.parentSkill);
      expect(exec!.skill, `${blueprint}/${triple.base} skill`).toBe(triple.execSkill);
      expect(exec!.parallelizable, `${blueprint}/${triple.base} parallelizable`).toBe(true);

      const prepIndex = phases.indexOf(prep!);
      const execIndex = phases.indexOf(exec!);
      const finalizeIndex = phases.indexOf(finalize!);
      expect(prepIndex < execIndex && execIndex < finalizeIndex,
        `${blueprint} ${triple.base} triple must be ordered prep < exec < finalize`).toBe(true);
    }
  }
});

test('(b) zero subroutines: keys in any blueprint phase', () => {
  const offenders: string[] = [];
  for (const filePath of allBlueprintFiles()) {
    const frontmatter = extractFrontmatter(fs.readFileSync(filePath, 'utf8'));
    if (!frontmatter || isFrontmatterError(frontmatter) || !Array.isArray(frontmatter.phases)) continue;
    for (const phase of frontmatter.phases as Record<string, unknown>[]) {
      if (phase && typeof phase === 'object' && 'subroutines' in phase) {
        offenders.push(`${path.relative(repoRoot(), filePath)}:${String(phase.name)}`);
      }
    }
  }
  expect(offenders, 'phases carrying subroutines:').toEqual([]);
});

test('(c) every enumerated phase route resolves in the skill routes map', () => {
  for (const blueprint of ENUMERATED_BLUEPRINTS) {
    const phases = parseBlueprintPhases(blueprint);
    if (!phases) throw new Error(`Expected ${blueprint} to resolve`);
    for (const phase of phases) {
      if (phase.route === undefined) continue;
      if (blueprint === 'global/_template') continue; // placeholder route names
      const skill = getSkillByName(phase.skill);
      expect(skill, `${blueprint}/${phase.name} skill ${phase.skill} must exist`).not.toBeNull();
      expect(
        skill?.routes !== null && skill?.routes !== undefined && phase.route in skill.routes,
        `${blueprint}/${phase.name} route "${phase.route}" must resolve in ${phase.skill} routes`
      ).toBe(true);
    }
  }
});

test('(d) every repairs_with names a batch skill or an allowlisted direct-repair owner', () => {
  // foundation-check-split: direct-dispatch repair owners bypass batch-lane
  // by design; each skill here is an explicit allowlist entry, not a pattern.
  const DIRECT_REPAIR_ALLOWLIST = new Set(['dev-build-astro']);
  for (const blueprint of ENUMERATED_BLUEPRINTS) {
    const phases = parseBlueprintPhases(blueprint);
    if (!phases) throw new Error(`Expected ${blueprint} to resolve`);
    for (const phase of phases) {
      if (phase.repairs_with === undefined) continue;
      const skillPath = path.join(repoRoot(), '.claude', 'skills', phase.repairs_with, 'SKILL.md');
      expect(fs.existsSync(skillPath), `${blueprint}/${phase.name} repairs_with ${phase.repairs_with} SKILL.md must exist`).toBe(true);
      const frontmatter = extractFrontmatter(fs.readFileSync(skillPath, 'utf8'));
      const hasBatch = frontmatter !== null && !isFrontmatterError(frontmatter) && typeof frontmatter.batch === 'object' && frontmatter.batch !== null;
      const skill = getSkillByName(phase.repairs_with);
      const isDirectOwner = DIRECT_REPAIR_ALLOWLIST.has(phase.repairs_with)
        && skill?.routes !== null && skill?.routes !== undefined && 'apply-change' in skill.routes;
      expect(
        hasBatch || isDirectOwner,
        `${blueprint}/${phase.name} repairs_with ${phase.repairs_with} must carry a batch: block or be an allowlisted direct-repair owner`
      ).toBe(true);
    }
  }
});

test('(e) no phase skill is batch-writer and no route entry starts with batch/', () => {
  for (const blueprint of ENUMERATED_BLUEPRINTS) {
    const phases = parseBlueprintPhases(blueprint);
    if (!phases) throw new Error(`Expected ${blueprint} to resolve`);
    for (const phase of phases) {
      expect(phase.skill, `${blueprint}/${phase.name} must not dispatch batch-writer`).not.toBe('batch-writer');
      if (phase.route !== undefined) {
        expect(phase.route.startsWith('batch/'), `${blueprint}/${phase.name} route must not be batch/*`).toBe(false);
      }
      const entries = getSkillByName(phase.skill)?.routes ?? {};
      for (const [routeName, routeEntries] of Object.entries(entries)) {
        for (const entry of routeEntries) {
          expect(entry.startsWith('batch/'), `${phase.skill} route ${routeName} entry ${entry} must not be batch/*`).toBe(false);
        }
      }
    }
  }
});

test('(f) split blueprints run data then component foundation checks before page assembly', () => {
  for (const [blueprint, dataRepairOwner] of [
    ['website/local-business-website', undefined],
    ['landing-pages/advertising-landing-page', 'dev-extract-batch'],
  ] as const) {
    const phases = parseBlueprintPhases(blueprint);
    if (!phases) throw new Error(`Expected ${blueprint} to resolve`);
    const byName = new Map(phases.map((phase) => [phase.name, phase]));
    const data = byName.get('development-foundation-data-verify');
    const component = byName.get('development-foundation-component-verify');
    const prep = byName.get('development-page-assembly-prep');
    expect(data, `${blueprint} missing data check`).toBeDefined();
    expect(component, `${blueprint} missing component check`).toBeDefined();
    expect(prep, `${blueprint} missing page-assembly-prep`).toBeDefined();
    expect(data!.skill).toBe('test-verify');
    expect(data!.route).toBe('foundation-data');
    expect(data!.repairs_with).toBe(dataRepairOwner);
    expect(component!.skill).toBe('test-verify');
    expect(component!.route).toBe('foundation-component');
    expect(component!.repairs_with).toBe('dev-build-astro');
    const order = phases.map((phase) => phase.name);
    expect(
      order.indexOf(data!.name) < order.indexOf(component!.name)
        && order.indexOf(component!.name) < order.indexOf(prep!.name),
      `${blueprint} must order data < component < page-assembly-prep`
    ).toBe(true);
  }
  // global/_template carries placeholder frontmatter phases; its fenced
  // example block teaches the same split.
  const template = fs.readFileSync(blueprintFilePath('global/_template'), 'utf8');
  const dataAt = template.indexOf('name: development-foundation-data-verify');
  const componentAt = template.indexOf('name: development-foundation-component-verify');
  const prepAt = template.indexOf('name: development-page-assembly-prep');
  expect(dataAt !== -1 && componentAt !== -1 && prepAt !== -1, 'template must name both split phases and prep').toBe(true);
  expect(dataAt < componentAt && componentAt < prepAt, 'template must order data < component < prep').toBe(true);
  expect(template.slice(dataAt, componentAt).includes('repairs_with:'), 'template website data check has no repair owner').toBe(false);
  expect(template.includes('repairs_with: dev-build-astro'), 'template component check must name its owner').toBe(true);
});

test('(g) advertising-landing-page orders forms-declaration < build-verify < render-verify and its tables agree', () => {
  const blueprint = 'landing-pages/advertising-landing-page';
  const phases = parseBlueprintPhases(blueprint);
  if (!phases) throw new Error(`Expected ${blueprint} to resolve`);
  const byName = new Map(phases.map((phase) => [phase.name, phase]));
  const forms = byName.get('development-forms-declaration');
  const buildVerify = byName.get('development-build-verify');
  const renderVerify = byName.get('development-render-verify');
  expect(forms, 'development-forms-declaration must exist').toBeDefined();
  expect(buildVerify, 'development-build-verify must exist between forms-declaration and render-verify').toBeDefined();
  expect(renderVerify, 'development-render-verify must exist').toBeDefined();

  // The landing copy of the website build-verify phase must keep the same
  // skill, scope, route and two inputs so the walk compiles its CSP from
  // the declared forms before the build that ships; the writer finds
  // font-delivery.json itself (csp-finds-fonts-and-outputs criterion 3).
  expect(buildVerify!.skill).toBe('dev-build-astro');
  expect(buildVerify!.scope).toBe('build-verify');
  expect(buildVerify!.route).toBe('build-verify');
  expect(buildVerify!.checkpoint, 'development-build-verify must not checkpoint').toBe(false);
  const inputs = (buildVerify!.inputs ?? {}) as Record<string, unknown>;
  for (const key of ['forms_path', 'analytics_config_path']) {
    expect(inputs[key], `development-build-verify input ${key}`).toBeDefined();
  }

  // No blueprint binds font_delivery_path on development-build-verify: the
  // writer discovers font-delivery.json under the project root by name.
  for (const blueprint of ENUMERATED_BLUEPRINTS) {
    const phases = parseBlueprintPhases(blueprint);
    if (!phases) continue;
    const verify = phases.find((phase) => phase.name === 'development-build-verify');
    if (verify === undefined) continue;
    const bound = (verify.inputs ?? {}) as Record<string, unknown>;
    expect(bound['font_delivery_path'], `${blueprint} development-build-verify must not bind font_delivery_path`).toBeUndefined();
  }

  const order = phases.map((phase) => phase.name);
  expect(
    order.indexOf('development-forms-declaration') < order.indexOf('development-build-verify')
      && order.indexOf('development-build-verify') < order.indexOf('development-render-verify'),
    'phases must order forms-declaration < build-verify < render-verify'
  ).toBe(true);

  const content = fs.readFileSync(blueprintFilePath(blueprint), 'utf8');
  const indexRow = content.match(/^\| `development-build-verify` \| dev-build-astro \| build-verify \| No \| No \|$/m);
  expect(indexRow, 'Phase Index must carry the development-build-verify row dev-build-astro/build-verify/No/No').not.toBeNull();
});

test('(h) website blueprints run the wireframing triple unchecked, enter at wireframing-prep, and e-commerce wireframes before seo-planning', () => {
  for (const blueprint of ['website/local-business-website', 'website/national-brand-website', 'website/ecommerce-website']) {
    const phases = parseBlueprintPhases(blueprint);
    if (!phases) throw new Error(`Expected ${blueprint} to resolve`);
    const byName = new Map(phases.map((phase) => [phase.name, phase]));
    for (const name of ['wireframing-prep', 'wireframing', 'wireframing-finalize']) {
      expect(byName.get(name), `${blueprint} missing ${name}`).toBeDefined();
      expect(byName.get(name)!.checkpoint, `${blueprint}/${name} checkpoint`).toBe(false);
    }
    expect(byName.get('wireframing-prep')!.route, `${blueprint}/wireframing-prep route`).toBe('prep');
    expect(byName.get('wireframing-finalize')!.route, `${blueprint}/wireframing-finalize route`).toBe('finalize');

    const frontmatter = extractFrontmatter(fs.readFileSync(blueprintFilePath(blueprint), 'utf8'));
    if (!frontmatter || isFrontmatterError(frontmatter)) throw new Error(`Could not parse frontmatter for ${blueprint}`);
    expect(frontmatter.entry_phases, `${blueprint} entry_phases`).toContain('wireframing-prep');

    const order = phases.map((phase) => phase.name);
    expect(order.indexOf('wireframing-finalize') < order.indexOf('seo-planning'), `${blueprint} wireframing before seo-planning`).toBe(true);
  }
});

test('(i) every shipped walk blueprint binds chosen_variant_path on development-build-verify and development-page-assembly-prep exactly as on development-page-assembly', () => {
  // parity-mockup-scope: the parity gate is the binding consumer — build-verify
  // handoffs must carry the same final.html the page-assembly phase binds.
  // carried-scripts-keep-timing: the layout step on page-assembly-prep reads
  // the approved page to place each carried script in head or body.
  const walks = ['website/local-business-website', 'website/national-brand-website', 'website/ecommerce-website', 'landing-pages/advertising-landing-page'];
  for (const blueprint of walks) {
    const phases = parseBlueprintPhases(blueprint);
    if (!phases) throw new Error(`Expected ${blueprint} to resolve`);
    const byName = new Map(phases.map((phase) => [phase.name, phase]));
    const verify = byName.get('development-build-verify');
    const assembly = byName.get('development-page-assembly');
    const prep = byName.get('development-page-assembly-prep');
    expect(verify, `${blueprint} development-build-verify must exist`).toBeDefined();
    expect(assembly, `${blueprint} development-page-assembly must exist`).toBeDefined();
    expect(prep, `${blueprint} development-page-assembly-prep must exist`).toBeDefined();
    const verifyInputs = (verify!.inputs ?? {}) as Record<string, unknown>;
    const assemblyInputs = (assembly!.inputs ?? {}) as Record<string, unknown>;
    const prepInputs = (prep!.inputs ?? {}) as Record<string, unknown>;
    expect(typeof assemblyInputs['chosen_variant_path'], `${blueprint} development-page-assembly must bind chosen_variant_path`).toBe('string');
    expect(verifyInputs['chosen_variant_path'], `${blueprint} development-build-verify must bind chosen_variant_path exactly as development-page-assembly`).toBe(assemblyInputs['chosen_variant_path']);
    expect(typeof prepInputs['chosen_variant_path'], `${blueprint} development-page-assembly-prep must bind chosen_variant_path`).toBe('string');
    expect(prepInputs['chosen_variant_path'], `${blueprint} development-page-assembly-prep must bind chosen_variant_path exactly as development-page-assembly`).toBe(assemblyInputs['chosen_variant_path']);
  }
});
