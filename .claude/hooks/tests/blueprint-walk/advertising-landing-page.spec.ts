// advertising-landing-page row of the blueprint-essentials walk (leaf
// blueprint-walk-rows).
//
// The blueprint is the workspace's longest chain: copy through design
// through development through deployment, with one checkpointed skill phase
// (pre-deploy-validation) that names `internal` — a skill no registry entry
// resolves to. That missing hook is demonstrated, not faked: the row walks
// every phase before it through the real chain, then walks the deployment
// phases behind it through the same real skill machinery with explicit
// per-phase seeding, and asserts the pre-deploy phase itself hits the
// unresolved-skill boundary.
//
// Walk-local binding: one offer (walk-proj) under the recorded website
// project fixture, writer and business content from the client-voice-spine
// landing happy capture.

import { afterAll, beforeAll, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { validateHandoffSchema } from '../../validation/validate-handoff-schema';
import {
  prepareWalkRoot,
  finishWalkRoot,
  readBlueprintPhases,
  seedWalkPhase,
  walkSkillPhase,
  walkCheckpointPhase,
  type WalkRowDef,
  type WalkRoot
} from './driver';

// Per-row stub state: script-execution's stub blepsis writes one shared
// tmp file by default, and parallel lane rows race it; isolate per spec.
process.env.SCRIPT_EXECUTION_STUB_STATE = process.env.SCRIPT_EXECUTION_STUB_STATE ?? '/tmp/bwstub-advertising-landing-page.json';


const row: WalkRowDef = {
  workspace: 'landing-pages',
  blueprint: 'advertising-landing-page',
  bindings: {
    offer_slug: 'walk-offer'
  },
  inputs: {
    // dev-build-astro rows bind the recorded project fixture the row data
    // folder carries, with composition maps and the component library
    // inside it, exactly the shape the website rows prove the same gates
    // against.
    '*:*:business_data_path': { fixtureDir: 'business', into: 'business' },
    'dev-build-astro:*:project_path': { fixtureDir: 'website-project' },
    'dev-build-astro:*:composition_maps_path': { fixtureDir: 'website-project', subpath: 'composition-maps' },
    'dev-build-astro:*:component_library_path': { fixtureDir: 'website-project', subpath: 'component-library' },
    'dev-build-astro:*:analytics_config_path': { fixture: 'dev-inputs/analytics/walk-proj/analytics-config.yaml' },
    'dev-build-astro:*:schema_recommendations_path': { fixture: 'dev-inputs/seo/schema-recommendations.md' },
    'dev-build-astro:*:forms_path': { fixture: 'dev-inputs/forms/forms.yaml' },
    'dev-build-astro:*:chosen_variant_path': '/.spec/workspaces/landing-pages/deliverables/design/mockups/walk-proj/final.html',
    'design-create-design-system:*:output_path': { fixtureDir: 'design-system', as: '/.spec/workspaces/landing-pages/deliverables/design/brand-tokens/walk-proj/' },
    'dev-cf-workers-deploy:prep:deploy_action': 'prep',
    'dev-cf-workers-deploy:bring-up:deploy_action': 'bring_up',
    'dev-cf-workers-deploy:go-live:deploy_action': 'go_live',
    'arch-create-analytics-config:execute:deliverable_dir': { fixtureDir: 'analytics-deliverable', as: '/.spec/workspaces/landing-pages/deliverables/analytics/walk-proj/' }
  },
  assertGatesBindOnly: ['parity'],
  outputsPatches: {
    'write-review-copy:*:deliverable_dir': '/.spec/workspaces/landing-pages/deliverables/writing/walk-proj-review/'
  },
  canonicalContent: {
    // Pinned inputs carry real recorded producer bytes: the design system
    // tokens, component map, composition maps, mockup final, forms
    // declaration and analytics config the blueprint pins downstream
    // phases read.
    'dev-build-astro:component_library_path': 'dev-inputs/component-library',
    'dev-build-astro:composition_maps_path': 'dev-inputs/composition-maps',
    'dev-build-astro:analytics_config_path': 'dev-inputs/analytics/walk-proj/analytics-config.yaml',
    'dev-build-astro:schema_recommendations_path': 'dev-inputs/seo/schema-recommendations.md',
    'dev-build-astro:forms_path': 'dev-inputs/forms/forms.yaml'
  },
  verdictSeeds: {
    'first-paint': {
      projectKey: 'project_path',
      dependsOn: [
        '.claude/skills/dev-build-astro/scripts/verify-first-paint.js',
        '.claude/skills/dev-build-astro/scripts/lib/dist-dir.js',
        '.claude/skills/_shared/libraries/browser-owner/index.mjs',
        '.claude/skills/_shared/libraries/browser-owner/reaper.mjs',
        '.claude/skills/_shared/libraries/static-http.mjs',
        'integrations/lens/mockup-types.ts'
      ],
      settings: {
        viewports: [
          { name: '412x823', options: { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true } },
          { name: '1440x900', options: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false } }
        ],
        playwright: '$playwrightVersion'
      }
    },
    'lighthouse-floor': {
      projectKey: 'project_path',
      dependsOn: [
        '.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js',
        '.claude/skills/dev-build-astro/scripts/lib/dist-dir.js',
        '.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js',
        '.claude/skills/_shared/libraries/static-http.mjs',
        'integrations/lens/mockup-types.ts'
      ],
      settings: {
        FLOOR: 85,
        PAGE_LIMIT: 5,
        MAX_PAGE_RUNS: 3,
        ENVIRONMENT_BENCHMARK_MAX: 1000,
        lighthouseVersion: '$lighthouseVersion',
        chromeVersion: '$chromeVersion',
        throttling: 'simulate'
      }
    }
  },
  checkpointEvidence: {
    'info-gathering': {
      '.spec/shared/business/media/web/photo-map.json': JSON.stringify({ recipe_version: '1', entries: [], excluded: [] }),
      '.spec/shared/business/media/web/video-map.json': JSON.stringify({ recipe_version: '1', uses: [], holds: [] })
    }
  }
};

let walk: WalkRoot;
let previousCwd: string;

beforeAll((): void => {
  previousCwd = process.cwd();
  walk = prepareWalkRoot();
});

afterAll((): void => {
  finishWalkRoot(walk, previousCwd);
});

test('advertising-landing-page row walks the chain to the internal-skill boundary, then the deployment phases behind it', (): void => {
  const phases = readBlueprintPhases(row.workspace, row.blueprint);
  const boundary = phases.findIndex((phase) => phase.name === 'pre-deploy-validation');
  expect(boundary).toBeGreaterThan(0);

  // The canonical mockup final.html sits where the blueprint pins it before
  // the chain starts; copy phases write the writer pages.
  const mockupsDir = path.join(process.cwd(), '.spec/workspaces/landing-pages/deliverables/design/mockups/walk-proj');
  fs.mkdirSync(mockupsDir, { recursive: true });
  const repoRoot = path.join(__dirname, '../../../..');
  fs.copyFileSync(
    path.join(repoRoot, '.claude/hooks/tests/fixtures/blueprint-walk/advertising-landing-page/design-mockups/final.html'),
    path.join(mockupsDir, 'final.html')
  );

  // Walk the chain manually phase by phase: manual checkpoints through the
  // checkpoint walker, skill phases through the skill walker, stopping at
  // the internal-skill boundary.
  const records: Array<{ phase: string; schemaValid: boolean; completionOutcome: string | null; notes: string[] }> = [];
  let chainBrokenAt: string | null = null;
  for (let index = 0; index < boundary; index++) {
    const phase = phases[index];
    if (index === 0) seedWalkPhase(row, phase, index);
    const record = phase.skill === 'manual'
      ? walkCheckpointPhase(row, phase, index)
      : phase.checkpoint === true
        ? walkCheckpointPhase(row, phase, index)
        : walkSkillPhase(row, phase, index);
    records.push({ phase: phase.name, schemaValid: record.schemaValid, completionOutcome: record.completionOutcome, notes: record.notes });
    console.log('[' + phase.name + ']', JSON.stringify({
      kind: record.kind,
      schemaValid: record.schemaValid,
      completion: record.completionOutcome,
      advancedTo: record.advancedTo,
      notes: record.notes.slice(0, 4),
      errors: record.schemaErrors.slice(0, 3)
    }));
    if (record.schemaValid !== true) {
      chainBrokenAt = phase.name;
      break;
    }
  }
  expect(chainBrokenAt, 'every phase before the boundary validates and passes').toBeNull();
  for (const record of records) {
    expect(record.schemaValid, record.phase + ' schema valid').toBe(true);
    const phaseDef = phases.find((phase) => phase.name === record.phase);
    if (phaseDef?.skill !== 'manual' && phaseDef?.checkpoint !== true) {
      expect(record.completionOutcome, record.phase + ' completion passed').toBe('passed');
    }
  }

  // The offer-slug collision refusal the walk proves at the schema boundary:
  // binding offer_slug on a non-reserving route refuses validation naming
  // the reservation rule, so a colliding offer can never pass the walk's
  // input gate sideways.
  const colliding = validateHandoffSchema({
    $schema: 'handoff-v1',
    id: 'walk-landing-collision-probe',
    skill: 'dev-build-astro',
    mode: 'blueprint',
    blueprint: '.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md',
    phase: 'development-data-extraction-prep',
    route: 'data-extraction-prep',
    objective: 'probe',
    inputs: { offer_slug: 'walk-offer' },
    outputs: { log_path: '.spec/workspaces/landing-pages/logs/development/dev-build-astro/2026-12-08-probe.md' },
    verified_inputs: ['offer_slug'],
    user_confirmation: { proceed: true }
  } as never, 'dev-build-astro');
  expect(colliding.valid).toBe(false);
  expect(colliding.errors.some((error) => error.includes('offer-route-required'))).toBe(true);

  // The demonstrated missing hook: pre-deploy-validation names `internal`,
  // which no registered skill resolves to, so the phase walker cannot walk
  // it. The deployment phases behind it are walked with explicit seeding.
  const boundaryRecord = walkCheckpointPhase(row, phases[boundary], boundary);
  expect(boundaryRecord.notes.some((note) => note.includes('did not resolve') || note.includes('no checkpoint gate'))).toBe(true);

  // Deployment phases behind the boundary: the same real machinery, seeded
  // phase by phase since the chain cannot pass through the internal phase.
  const deployPhases = phases.slice(boundary + 1);
  for (const phase of deployPhases) {
    const index = phases.indexOf(phase);
    seedWalkPhase(row, phase, index);
    const record = phase.checkpoint === true
      ? walkCheckpointPhase(row, phase, index)
      : walkSkillPhase(row, phase, index);
    console.log('[' + phase.name + ' (post-boundary)]', JSON.stringify({
      schemaValid: record.schemaValid,
      completion: record.completionOutcome,
      advancedTo: record.advancedTo,
      notes: record.notes.slice(0, 4),
      errors: record.schemaErrors.slice(0, 3)
    }));
    expect(record.schemaValid, phase.name + ' schema valid').toBe(true);
    expect(record.completionOutcome, phase.name + ' completion passed').toBe('passed');
  }
});
