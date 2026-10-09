
import * as fs from 'fs';
import * as path from 'path';
import { listAvailableBlueprints } from '../infrastructure/blueprint-resolution';
import { parseBlueprintPhases } from '../infrastructure/phase-actor';
import { test, expect } from 'bun:test';

const EXPECTED_CHECKPOINTS: Record<string, string[]> = {
  'landing-pages/advertising-landing-page': [
    'info-gathering',
    'info-gathering-research',
    'lens-client-review',
    'mockups-refine',
    'pre-deploy-validation',
    'deployment-prep',
    'analytics-apply-preflight',
    'analytics-apply-execute'
  ],
  'pitch/client-pitch-presentation': ['outline', 'composition', 'render', 'assemble'],
  'seo/backlink-portfolio-audit': ['backlink-preflight', 'backlink-review'],
  'seo/data-led-pr-campaign': [
    'pr-campaign-preflight',
    'pr-angle-review',
    'pr-research-qa',
    'pr-press-release',
    'pr-research-article',
    'pr-journalist-pitch'
  ],
  'seo/satellite-network-v2': ['network-human-gate'],
  'seo/technical-seo-audit': ['seo-spider-preflight', 'seo-review'],
  'strategy/journey-strategy-audit': [
    'r0-substrate-verify',
    'r0-diffusion-curve',
    'r1-reach',
    'r4-resonance-identity',
    'r7-reality-audit',
    'report-review'
  ],
  'website/ecommerce-website': [
    'info-gathering',
    'information-architecture',
    'lens-client-review',
    'mockups-refine',
    'deployment-prep',
    'seo-audit-offer',
    'seo-fix-call',
    'url-indexing'
  ],
  'website/local-business-website': [
    'info-gathering',
    'information-architecture',
    'lens-client-review',
    'mockups-refine',
    'deployment-intake',
    'deployment-prep',
    'site-client-review',
    'seo-audit-offer',
    'seo-fix-call',
    'url-indexing'
  ],
  'website/national-brand-website': [
    'info-gathering',
    'information-architecture',
    'lens-client-review',
    'mockups-refine',
    'deployment-prep',
    'seo-audit-offer',
    'seo-fix-call',
    'url-indexing'
  ],
  'website/technical-seo-fix': ['deliverable-discovery', 'review-and-plan']
};

function blueprintSources(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry): string[] => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return blueprintSources(entryPath);
    }
    return entry.name.endsWith('.md') && path.basename(directory) === 'blueprints' ? [entryPath] : [];
  });
}

test('production blueprint checkpoint cadence matches the reviewed exact sets', () => {
  const productionBlueprints = listAvailableBlueprints()
    .filter((blueprint) => blueprint.qualified_name !== 'global/fixture-extension-proof')
    .sort((left, right) => left.qualified_name.localeCompare(right.qualified_name));
  const expectedNames = Object.keys(EXPECTED_CHECKPOINTS).sort();

  expect(JSON.stringify(productionBlueprints.map((blueprint) => blueprint.qualified_name)) === JSON.stringify(expectedNames), `production blueprint inventory drift: expected ${JSON.stringify(expectedNames)}, got ${JSON.stringify(productionBlueprints.map((blueprint) => blueprint.qualified_name))}`).toBe(true);

  for (const blueprint of productionBlueprints) {
    const phases = parseBlueprintPhases(blueprint.qualified_name);
    expect(phases !== null, `expected parsed phases for ${blueprint.qualified_name}`).toBe(true);
    const checkpoints = phases.filter((phase) => phase.checkpoint).map((phase) => phase.name);
    const expected = EXPECTED_CHECKPOINTS[blueprint.qualified_name];
    expect(JSON.stringify(checkpoints) === JSON.stringify(expected), `${blueprint.qualified_name} checkpoint cadence drift: expected ${JSON.stringify(expected)}, got ${JSON.stringify(checkpoints)}`).toBe(true);
  }
});

test('checkpoint audit accounts for every blueprint source including non-production fixtures', () => {
  const sourceRoot = path.join(process.cwd(), '.claude', 'workspaces');
  const sources = blueprintSources(sourceRoot).map((source) => path.relative(process.cwd(), source).replace(/\\/g, '/')).sort();
  const expectedNonProduction = [
    '.claude/workspaces/global/blueprints/_template.md',
    '.claude/workspaces/global/blueprints/fixture-extension-proof.md'
  ];

  expect(sources.length === Object.keys(EXPECTED_CHECKPOINTS).length + expectedNonProduction.length, `blueprint source inventory drift: ${JSON.stringify(sources)}`).toBe(true);
  for (const source of expectedNonProduction) {
    expect(sources.includes(source), `missing audited non-production blueprint source: ${source}`).toBe(true);
  }
});

const researchBlueprints: readonly string[] = [
  'website/local-business-website',
  'website/national-brand-website',
  'website/ecommerce-website',
  'landing-pages/advertising-landing-page'
];

for (const blueprint of researchBlueprints) {
  test(`${blueprint}: research immediately follows info-gathering`, (): void => {
    const phases: ReturnType<typeof parseBlueprintPhases> = parseBlueprintPhases(blueprint);
    if (phases === null) throw new Error(`Cannot parse blueprint ${blueprint}`);
    const names: string[] = phases.map((phase) => phase.name);
    const infoIndex: number = names.indexOf('info-gathering');
    expect(infoIndex).toBeGreaterThanOrEqual(0);
    expect(names[infoIndex + 1]).toBe('info-gathering-research');
  });
}
