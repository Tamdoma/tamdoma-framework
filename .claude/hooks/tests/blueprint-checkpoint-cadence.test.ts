
import * as fs from 'fs';
import * as path from 'path';
import { listAvailableBlueprints } from '../infrastructure/blueprint-resolution';
import { parseAllSelectablePhases, parseBlueprintPhases } from '../infrastructure/phase-actor';
import { test, expect } from 'bun:test';

interface ManualPhaseViolation {
  file: string;
  phase: string;
}

// Manual phases close only through a checkpoint gate: entry and advance arm
// it and approval advances without a dispatch, so a manual phase without
// checkpoint: true has no close path. Read every blueprint file on disk —
// never a copied list — and refuse any `skill: manual` phase that is not
// `checkpoint: true`.
function manualCheckpointViolations(sourceRoot: string): ManualPhaseViolation[] {
  const violations: ManualPhaseViolation[] = [];
  for (const source of blueprintSources(sourceRoot)) {
    const rel = path.relative(process.cwd(), source).replace(/\\/g, '/');
    const lines = fs.readFileSync(source, 'utf8').split('\n');
    let phase = '';
    let manual = false;
    let checkpoint = false;
    for (const line of lines) {
      const name = line.match(/^\s*- name: (\S+)/);
      if (name) {
        if (manual && !checkpoint) violations.push({ file: rel, phase });
        phase = name[1];
        manual = false;
        checkpoint = false;
        continue;
      }
      if (/^\s*skill: manual\s*$/.test(line)) manual = true;
      if (/^\s*checkpoint: true\s*$/.test(line)) checkpoint = true;
    }
    if (manual && !checkpoint) violations.push({ file: rel, phase });
  }
  return violations;
}

const EXPECTED_CHECKPOINTS: Record<string, string[]> = {
  'landing-pages/advertising-landing-page': [
    'project-init',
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
    'pr-journalist-pitch',
    'pr-final-review'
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
    'project-init',
    'info-gathering',
    'information-architecture',
    'lens-client-review',
    'mockups-refine',
    'deployment-prep',
    'seo-audit-offer',
    'seo-audit-call',
    'url-indexing'
  ],
  'website/local-business-website': [
    'project-init',
    'info-gathering',
    'information-architecture',
    'lens-client-review',
    'mockups-refine',
    'deployment-intake',
    'deployment-prep',
    'site-client-review',
    'seo-audit-offer',
    'seo-audit-call',
    'url-indexing'
  ],
  'website/national-brand-website': [
    'project-init',
    'info-gathering',
    'information-architecture',
    'lens-client-review',
    'mockups-refine',
    'deployment-prep',
    'seo-audit-offer',
    'seo-audit-call',
    'url-indexing'
  ],
  'website/technical-seo-fix': ['deliverable-discovery', 'review-and-plan', 'consumption-finalize']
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

test('every shipped blueprint resolves its effective phases and no phase declares parallelizable with repairs_with', () => {
  const blueprints = listAvailableBlueprints();
  const errors: string[] = [];
  for (const blueprint of blueprints) {
    const resolution = parseAllSelectablePhases(blueprint.qualified_name);
    if (resolution.status !== 'resolved') {
      errors.push(`${blueprint.qualified_name}: effective phases did not resolve (${resolution.status})`);
      continue;
    }
    for (const phase of resolution.phases) {
      if (phase.parallelizable && phase.repairs_with !== undefined) {
        errors.push(`${blueprint.qualified_name}: ${phase.name} declares parallelizable and repairs_with`);
      }
    }
  }
  expect(errors).toEqual([]);

  for (const name of ['website/national-brand-website', 'website/ecommerce-website']) {
    const phases = parseBlueprintPhases(name);
    expect(phases !== null, `expected parsed phases for ${name}`).toBe(true);
    const verify = phases.find((phase) => phase.name === 'development-render-verify');
    expect(verify !== undefined, `${name} must declare development-render-verify`).toBe(true);
    expect(verify?.repairs_with, `${name} development-render-verify must repair with dev-assemble-batch`).toBe('dev-assemble-batch');
    expect(verify?.parallelizable, `${name} development-render-verify must not be parallelizable`).toBe(false);
  }
});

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

test('every shipped manual phase carries checkpoint: true', () => {
  const sourceRoot = path.join(process.cwd(), '.claude', 'workspaces');
  const violations = manualCheckpointViolations(sourceRoot);
  expect(violations, `manual phases without a checkpoint have no close path: ${JSON.stringify(violations)}`).toEqual([]);
});

test('the manual-checkpoint check reports a planted non-checkpoint manual phase', () => {
  const scratch = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'manual-checkpoint-planted-'));
  try {
    const dir = path.join(scratch, 'blueprints');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'planted.md'), [
      '---',
      'name: planted',
      'type: blueprint',
      'phases:',
      '  - name: unclosable',
      '    skill: manual',
      '    checkpoint: false',
      '  - name: done',
      '    skill: test-worker',
      '---',
      '',
      '# Planted',
      ''
    ].join('\n'));
    const violations = manualCheckpointViolations(dir);
    expect(violations).toEqual([{ file: path.relative(process.cwd(), path.join(dir, 'planted.md')).replace(/\\/g, '/'), phase: 'unclosable' }]);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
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
