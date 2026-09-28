/**
 * Blueprint Phase Split Tests
 *
 * Structural assertions for the batch-backed prep/exec/finalize phase split:
 * - Each batch-backed phase is the prep/exec/finalize triple with exec
 *   parallelizable: true and the correct batch skill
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
  { base: 'content-writing', prep: 'content-writing-prep', finalize: 'content-writing-finalize', execSkill: 'write-batch', parentSkill: 'write-content' },
  { base: 'composition-maps', prep: 'composition-maps-prep', finalize: 'composition-maps-finalize', execSkill: 'design-compose-batch', parentSkill: 'design-create-compositions' },
  { base: 'development-data-extraction', prep: 'development-data-extraction-prep', finalize: 'development-data-extraction-finalize', execSkill: 'dev-extract-batch', parentSkill: 'dev-build-astro' },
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

test('(a) each batch-backed phase is the prep/exec/finalize triple with exec parallelizable and the batch skill', () => {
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

test('(d) every repairs_with names an existing skill with a batch: block', () => {
  for (const blueprint of ENUMERATED_BLUEPRINTS) {
    const phases = parseBlueprintPhases(blueprint);
    if (!phases) throw new Error(`Expected ${blueprint} to resolve`);
    for (const phase of phases) {
      if (phase.repairs_with === undefined) continue;
      const skillPath = path.join(repoRoot(), '.claude', 'skills', phase.repairs_with, 'SKILL.md');
      expect(fs.existsSync(skillPath), `${blueprint}/${phase.name} repairs_with ${phase.repairs_with} SKILL.md must exist`).toBe(true);
      const frontmatter = extractFrontmatter(fs.readFileSync(skillPath, 'utf8'));
      expect(
        frontmatter !== null && !isFrontmatterError(frontmatter) && typeof frontmatter.batch === 'object' && frontmatter.batch !== null,
        `${blueprint}/${phase.name} repairs_with ${phase.repairs_with} must carry a batch: block`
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
