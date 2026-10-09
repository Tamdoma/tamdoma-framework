/**
 * research-route.test.ts
 *
 * Proves each blueprint's info-gathering-research phase names the
 * write-research-voc route it needs (LBW `local`, the others `default`), and
 * that every `outputs.business_paths` declaration of that step, plus the
 * SKILL.md route table, states that route's exact business paths.
 */

import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';
import { parseBlueprintPhases } from '../infrastructure/phase-actor';
import { repoRoot } from '../infrastructure/paths';

type Route = 'default' | 'local';

const VOC = '/.spec/shared/business/voc/research.md';
const FACTS = '/.spec/shared/business/facts/local.md';
const ROUTE_PATHS: Record<Route, string[]> = { default: [VOC], local: [VOC, FACTS] };

const BLUEPRINT_ROUTES: Record<string, Route> = {
  'website/local-business-website': 'local',
  'website/national-brand-website': 'default',
  'website/ecommerce-website': 'default',
  'landing-pages/advertising-landing-page': 'default'
};

const SKILL_FILE: string = path.join(repoRoot(), '.claude/skills/write-research-voc/SKILL.md');

function blueprintText(qualifiedName: string): string {
  const [workspacePackage, name] = qualifiedName.split('/');
  return fs.readFileSync(path.join(repoRoot(), '.claude/workspaces', workspacePackage, 'blueprints', `${name}.md`), 'utf8');
}

function businessPathDeclarations(text: string): string[][] {
  return [...text.matchAll(/outputs\.business_paths: (\[[^\]]*\])/g)].map((match) => JSON.parse(match[1]) as string[]);
}

describe('write-research-voc route per blueprint', () => {
  for (const [blueprint, route] of Object.entries(BLUEPRINT_ROUTES)) {
    test(`${blueprint} research phase uses route ${route} and declares its business paths`, () => {
      const research = (parseBlueprintPhases(blueprint) ?? []).filter((phase) => phase.skill === 'write-research-voc');
      expect(research.map((phase) => [phase.name, phase.route])).toEqual([['info-gathering-research', route]]);
      const declarations: string[][] = businessPathDeclarations(blueprintText(blueprint));
      expect(declarations.length).toBeGreaterThan(0);
      expect(declarations).toEqual(declarations.map(() => ROUTE_PATHS[route]));
    });
  }
});

describe('write-research-voc SKILL.md routes', () => {
  const text: string = fs.readFileSync(SKILL_FILE, 'utf8');

  test('routes.local runs the VOC pass then the facts pass, routes.default is unchanged', () => {
    expect(extractFrontmatter(text)?.routes).toEqual({
      default: ['discovery/gather-quotes', 'finalize/save-research'],
      local: ['discovery/gather-quotes', 'finalize/save-research', 'discovery/gather-local-facts', 'finalize/save-local-facts']
    });
  });

  for (const [route, paths] of Object.entries(ROUTE_PATHS)) {
    test(`route table row for ${route} states its business paths`, () => {
      const rows: string[] = text.split('\n').filter((line) => line.startsWith(`| \`${route}\` |`));
      expect(rows.length).toBe(1);
      const declared: string = rows[0].match(/`(\[[^\]]*\])`/)?.[1] ?? '[]';
      expect(JSON.parse(declared)).toEqual(paths);
    });
  }
});

describe('location-page writer reads assigned area facts', () => {
  const text: string = fs.readFileSync(path.join(repoRoot(), '.claude/skills/write-content/subroutines/units/location-page.md'), 'utf8');

  test('drops the old area lists and reads inputs.area_facts', () => {
    expect(text).not.toContain('Emphasizes geographical entity vectors');
    expect(text).not.toContain('location_details.neighborhoods');
    expect(text).not.toContain('location_details.landmarks');
    expect(text).toContain('inputs.area_facts');
  });
});
