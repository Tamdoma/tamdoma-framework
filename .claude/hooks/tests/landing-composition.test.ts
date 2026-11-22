/**
 * landing-composition test (blueprint-walk leaf, done-criteria 1, 3, 4, 5, 6)
 *
 * Criterion 1: a resolver draft for each advertising-landing-page
 * composition phase passes admission with no IA file and no writer manifest.
 * The staged deliverable set is the recorded landing copy from
 * client-voice-spine/landing/happy plus the recorded components map; the
 * landing contract requires landing_copy_path, never ia_path or the
 * write-content manifest key.
 *
 * Criterion 3 (synthetic): check-candidate-bindings.js with
 * --landing-census + --offer-slug resolves a link or fragment to a known
 * landing or legal route and fails a broken link or fragment.
 *
 * Criterion 4 (synthetic): the family rule's census mode
 * (family-membership.ts check --landing-census --offer-slug) assigns the
 * base page through its custom composition and the legal pages as SECONDARY
 * from the same census.
 *
 * Criterion 5 (synthetic): census mode halts naming a missing base page or
 * section sequence (the LandingCensusError surfaces through the resolver
 * CLI as a halt, not a finding list).
 *
 * Criterion 6: the shared offerRoutes() export produces the same routes,
 * optional_routes and sitemap_urls the reservation writes for the same
 * slug and variants.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, test, expect, describe } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { copySkillDefinitions } from './harness/skill-definitions';
import { resolvedEffectivePhases, seedWorkspaceState, resetWorkspaceCache } from './harness/state-fixtures';
import type { HandoffObject, ResolverReport } from '../types/contracts';
import type { ParsedPhase } from '../infrastructure/phase-actor';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('landing-composition-');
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
const { resolveReceivingManifest } =
  require('../infrastructure/subroutine-registry') as typeof import('../infrastructure/subroutine-registry');
const { validateHandoffSchema, createHandoffValidationContext } =
  require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
const { parseBlueprintPhases } =
  require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { resetRepoRootCache } =
  require('../../skills/_shared/libraries/repo-paths') as typeof import('../../skills/_shared/libraries/repo-paths');
resetRepoRootCache();

const dependencyRegistry = loadSkillDependencies();

const WS = 'landing-pages';
const BLUEPRINT = 'advertising-landing-page';
const SKILL = 'design-create-compositions';
const PROJECT = 'month-end-close-review';
const DELIV = `/.spec/workspaces/${WS}/deliverables`;

// Read-only recorded inputs stay anchored on the repo root; the staged
// copies land under the temp workspace at the producer-pattern paths.
const FIXTURES = path.join(sourceRoot, '.claude', 'hooks', 'tests', 'fixtures');
const LANDING_COPY = path.join(
  FIXTURES,
  'client-voice-spine', 'landing', 'happy', 'artifacts',
  'workspaces', 'landing-pages', 'deliverables', 'writing', 'landing-page-copy', 'month-end-close-review',
);
const COMPONENTS_OUTPUT = path.join(FIXTURES, 'declared-surfaces', 'recordings', 'components', 'output');

function stage(relTarget: string, srcAbs: string): void {
  const dest = path.join(tempRoot, relTarget);
  if (fs.statSync(srcAbs).isDirectory()) {
    fs.cpSync(srcAbs, dest, { recursive: true });
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(srcAbs, dest);
  }
}

function stageLandingInputs(): void {
  stage(`${DELIV}/design/components/${PROJECT}/_component-map.json`, path.join(COMPONENTS_OUTPUT, '_component-map.json'));
  stage(`${DELIV}/writing/landing-page-copy/${PROJECT}/`, LANDING_COPY);
  stage(`${DELIV}/design/systems/${PROJECT}/tokens.yaml`,
    path.join(FIXTURES, 'declared-surfaces', 'recordings', 'design-system', 'output', 'tokens.yaml'));
  fs.mkdirSync(path.join(tempRoot, DELIV, 'design', 'compositions', PROJECT), { recursive: true });
  // business_data_path resolves through the shared-business canonical path,
  // which must exist under the temp checkout for the draft to bind it.
  fs.mkdirSync(path.join(tempRoot, '.spec', 'shared', 'business'), { recursive: true });
}

function blueprintPhases(blueprint: string): ParsedPhase[] {
  // Workspace state stores the bare blueprint name (enter-blueprint writes
  // it verbatim); parseBlueprintPhases resolves it through the workspace
  // package, which needs the seeded state, so callers qualify explicitly.
  const phases = parseBlueprintPhases(`landing-pages/${blueprint}`);
  if (phases === null) throw new Error(`blueprint ${blueprint} has no phases`);
  return phases;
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

function runDraft(phaseName: string): ResolverReport {
  seedBlueprintState(BLUEPRINT, phaseName);
  stageLandingInputs();
  return draft({
    dependencyRegistry,
    skillName: SKILL,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase: phaseName,
    workspace: WS,
    project: PROJECT,
    blueprintPhases: blueprintPhases(BLUEPRINT),
    blueprintBindings: { offer_slug: PROJECT },
    userOverlay: {
      objective: `Run ${phaseName} for ${PROJECT}`,
      inputs: { output_path: `${DELIV}/design/compositions/${PROJECT}/` },
      outputs: {
        log_path: `.spec/workspaces/${WS}/logs/design/${SKILL}/2026-11-12-${PROJECT}.md`,
        deliverable_dir: `${DELIV}/design/compositions/${PROJECT}/`,
      },
    },
  });
}

afterAll(() => {
  project.cleanup();
  resetRepoRootCache();
});

// ---------------------------------------------------------------------------
// Criterion 1: landing composition drafts admit without IA or writer manifest
// ---------------------------------------------------------------------------

describe('criterion 1: landing composition phases draft + admit', () => {
  const phases = ['composition-maps-prep', 'composition-maps-finalize'] as const;
  for (const phaseName of phases) {
    test(`${phaseName} draft resolves and validates with no IA or writer manifest`, () => {
      const report = runDraft(phaseName);
      expect(report.status, JSON.stringify(report.missing_fields)).toBe('RESOLVED');
      const inputs = report.draft_handoff.inputs || {};
      expect(inputs.landing_copy_path, 'landing_copy_path must bind the landing copy deliverable dir')
        .toBe(`${DELIV}/writing/landing-page-copy/${PROJECT}/`);
      expect(inputs.component_map).toBe(`${DELIV}/design/components/${PROJECT}/_component-map.json`);
      expect(inputs.offer_slug, 'offer_slug binds from blueprint_bindings').toBe(PROJECT);
      for (const absent of ['ia_path', 'writer_content_path', 'ia_pages', 'component_library_path']) {
        expect(inputs[absent], `${absent} is never a landing composition input`).toBeUndefined();
      }
      if (phaseName === 'composition-maps-finalize') {
        expect(inputs.design_system_path).toBe(`${DELIV}/design/systems/${PROJECT}/tokens.yaml`);
      }

      const handoff: HandoffObject = {
        ...report.draft_handoff,
        user_confirmation: { proceed: true },
      };
      const context = createHandoffValidationContext(() =>
        resolvedEffectivePhases(BLUEPRINT, blueprintPhases(BLUEPRINT))
      );
      const result = validateHandoffSchema(handoff, SKILL, context);
      expect(result.errors, JSON.stringify(result.errors)).toEqual([]);
      expect(result.valid).toBe(true);
    });
  }

  test('composition-maps (batch) phase exists between prep and finalize', () => {
    const names = blueprintPhases(BLUEPRINT).map((phase) => phase.name);
    const prep = names.indexOf('composition-maps-prep');
    const batch = names.indexOf('composition-maps');
    const finalize = names.indexOf('composition-maps-finalize');
    expect(prep >= 0 && batch === prep + 1 && finalize === batch + 1,
      `expected composition-maps-prep, composition-maps, composition-maps-finalize in order; got ${names.join(', ')}`).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Criterion 3: census-mode candidate-binding checker resolves + fails refs
// ---------------------------------------------------------------------------

const CHECKER = path.join(sourceRoot, '.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js');
const FAMILY = path.join(sourceRoot, '.claude/skills/_shared/scripts/family-membership.ts');
const OFFER = 'offer-a';

interface RunResult { code: number; stdout: string; stderr: string }

function run(argv: string[]): RunResult {
  const proc = Bun.spawnSync(argv, { cwd: sourceRoot, stdout: 'pipe', stderr: 'pipe', env: { ...process.env } });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function checker(argv: string[]): RunResult {
  return run(['bun', CHECKER, ...argv]);
}

function familyCheck(argv: string[]): RunResult {
  return run(['bun', FAMILY, 'check', ...argv]);
}

// Synthetic landing deliverable per case: landing copy under contentDir,
// composition JSONs under compDir. The base file's only source id is `hero`
// so a content_source 'hero' composition binds the real boundary.
const LANDING_PAGE = [
  '# Landing Page Copy: Offer A',
  '',
  '## Hero Section',
  '',
  '**Headline:** Books done right.',
  '',
  'See [privacy](/offer-a/privacy) for the data policy, or jump to the [form](#form-cta).',
  '',
  '## Form (CTA)',
  '',
  'Fill the form.',
  '',
].join('\n');
const DISCLAIMER = '# Disclaimer\n\nStandard terms.\n';
const PRIVACY = '# Privacy Policy\n\nHow data is handled.\n';
const SEQUENCE = ['# Section sequence', '', '1. **Hero** only section', '2. **Form** (CTA)', ''].join('\n');

function landingCopyDir(): string {
  const dir = fs.mkdtempSync(path.join(tempRoot, 'landing-copy-'));
  fs.mkdirSync(path.join(dir, 'prep'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'landing-page.md'), LANDING_PAGE);
  fs.writeFileSync(path.join(dir, 'disclaimer.md'), DISCLAIMER);
  fs.writeFileSync(path.join(dir, 'privacy-policy.md'), PRIVACY);
  fs.writeFileSync(path.join(dir, 'prep', 'section-sequence.md'), SEQUENCE);
  return dir;
}

function writeComposition(compDir: string, body: string, link: string): string {
  fs.mkdirSync(path.join(compDir, 'custom'), { recursive: true });
  const composition = {
    $schema: 'composition-v1',
    page: '/offer-a',
    pageType: 'CUSTOM',
    title: 'Offer A',
    sections: [
      {
        order: 1,
        component: 'comp-section-content',
        variant: 'base',
        rationale: 'synthetic',
        content_source: 'hero',
        shape: 'body-prose',
        props: { body },
        binding: {
          consumer_id: 'hero',
          sources: ['hero'],
          component: 'comp-section-content',
          props: { body: { ref: 'hero' }, link: { literal: link } },
          shown: ['body'],
        },
      },
    ],
  };
  const file = path.join(compDir, 'custom', 'landing-page.json');
  fs.writeFileSync(file, JSON.stringify(composition, null, 2));
  return file;
}

function writeComponentMap(compDir: string): string {
  const map = path.join(compDir, '_component-map.json');
  fs.writeFileSync(map, JSON.stringify({
    components: {
      'comp-section-content': { status: 'needs-creation', astroComponent: '' },
    },
  }));
  return map;
}

describe('criterion 3: census-mode candidate bindings (synthetic)', () => {
  const censusArgs = (dir: string) => ['--landing-census', dir, '--offer-slug', OFFER];

  test('a link to the known legal route and a same-page fragment resolve', () => {
    const copyDir = landingCopyDir();
    const compDir = fs.mkdtempSync(path.join(tempRoot, 'comp-ok-'));
    const composition = writeComposition(compDir, 'Body copy.', '/offer-a/privacy');
    const result = checker([composition, copyDir, writeComponentMap(compDir), tempRoot, '-', ...censusArgs(copyDir)]);
    expect(result.stderr + result.stdout).not.toMatch(/unresolved-ref/);
    expect(result.code, result.stdout + result.stderr).toBe(0);
  });

  test('a link to an unknown route fails unresolved-ref', () => {
    const copyDir = landingCopyDir();
    const compDir = fs.mkdtempSync(path.join(tempRoot, 'comp-badlink-'));
    const composition = writeComposition(compDir, 'Body copy.', '/offer-a/no-such-page');
    const result = checker([composition, copyDir, writeComponentMap(compDir), tempRoot, '-', ...censusArgs(copyDir)]);
    expect(result.code, result.stdout + result.stderr).toBe(1);
    expect(result.stdout).toMatch(/unresolved-ref/);
  });

  test('a fragment missing on a known route fails unresolved-ref', () => {
    const copyDir = landingCopyDir();
    const compDir = fs.mkdtempSync(path.join(tempRoot, 'comp-badfrag-'));
    const composition = writeComposition(compDir, 'Body copy.', '/offer-a#no-such-fragment');
    const result = checker([composition, copyDir, writeComponentMap(compDir), tempRoot, '-', ...censusArgs(copyDir)]);
    expect(result.code, result.stdout + result.stderr).toBe(1);
    expect(result.stdout).toMatch(/unresolved-ref/);
  });

  test('trailing metadata ## blocks pair the census names with the leading sections', () => {
    // Reproduces the recorded landing copy shape: the writer template appends
    // `## VOC Sources Used` / `## Notes` H2s after the last census section, so
    // blocks outnumber census names. Pairing the first N blocks keeps hero
    // content bound; the tail keys under the file stem.
    const copyDir = landingCopyDir();
    fs.appendFileSync(path.join(copyDir, 'landing-page.md'),
      '## VOC Sources Used\n\nVoice records.\n\n## Notes for Designer/Developer\n\nNotes.\n');
    const compDir = fs.mkdtempSync(path.join(tempRoot, 'comp-tail-'));
    const composition = writeComposition(compDir, 'Body copy.', '/offer-a/privacy');
    const result = checker([composition, copyDir, writeComponentMap(compDir), tempRoot, '-', ...censusArgs(copyDir)]);
    expect(result.code, result.stdout + result.stderr).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Criterion 4: family rule assigns landing pages through the census
// ---------------------------------------------------------------------------

describe('criterion 4: family-membership census mode (synthetic)', () => {
  test('base page resolves custom and legal pages resolve secondary', () => {
    const copyDir = landingCopyDir();
    const compDir = fs.mkdtempSync(path.join(tempRoot, 'comp-family-'));
    writeComposition(compDir, 'Body copy.', '/offer-a/privacy');
    const result = familyCheck([
      '--compositions', compDir,
      '--landing-census', copyDir,
      '--offer-slug', OFFER,
    ]);
    expect(result.code, result.stdout + result.stderr).toBe(0);
    const out = JSON.parse(result.stdout) as { custom: string[]; secondary: string[]; families: Record<string, string[]> };
    expect(out.custom).toEqual(['landing-page']);
    expect(out.secondary.sort()).toEqual(['disclaimer', 'privacy-policy']);
    expect(out.families).toEqual({});
  });
});

// ---------------------------------------------------------------------------
// Criterion 5: missing base page or section sequence halts naming it
// ---------------------------------------------------------------------------

describe('criterion 5: census-mode halts name the missing input (synthetic)', () => {
  for (const missing of ['landing-page.md', path.join('prep', 'section-sequence.md')]) {
    test(`missing ${missing} halts naming it`, () => {
      const copyDir = landingCopyDir();
      fs.rmSync(path.join(copyDir, missing), { recursive: true, force: true });
      const compDir = fs.mkdtempSync(path.join(tempRoot, 'comp-missing-'));
      writeComposition(compDir, 'Body copy.', '/offer-a/privacy');
      const result = familyCheck([
        '--compositions', compDir,
        '--landing-census', copyDir,
        '--offer-slug', OFFER,
      ]);
      expect(result.code).not.toBe(0);
      expect(result.stderr + result.stdout).toContain(missing);
    });
  }
});

// ---------------------------------------------------------------------------
// Criterion 6: shared offerRoutes emits the reservation's route arrays
// ---------------------------------------------------------------------------

describe('criterion 6: shared offer route calculation', () => {
  test('offerRoutes routes match the reservation entry for the same slug and variants', () => {
    const { offerRoutes } = require('../../skills/_shared/scripts/offer-routes.ts');
    const { reserveOffer } = require('../../skills/dev-build-astro/scripts/reserve-offer.ts');
    const workspace = fs.mkdtempSync(path.join(tempRoot, 'ws-'));
    const projectRoot = fs.mkdtempSync(path.join(tempRoot, 'proj-'));
    for (const [slug, variants] of [['offer-a', ['v-b', 'v-c']], ['month-end-close-review', ['v-1']]] as const) {
      const result = reserveOffer({
        workspaceRoot: workspace,
        slug,
        variants: [...variants],
        formsSourceRef: '/.spec/receipt.md',
        projectRoot,
        reservedAt: '2026-10-18T00:00:00Z',
      });
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const shared = offerRoutes(slug, [...variants]);
      expect(shared.routes).toEqual(result.entry.routes);
      expect(shared.optional_routes).toEqual(result.entry.optional_routes);
      expect(shared.sitemap_urls).toEqual(result.entry.sitemap_urls);
    }
  });
});
