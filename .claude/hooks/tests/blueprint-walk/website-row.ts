// Shared row factory for the three website blueprints of the
// blueprint-essentials walk (leaf blueprint-walk): local-business,
// national-brand and ecommerce share their phase machinery almost
// exactly, so one row definition parameterized on the blueprint name
// serves all three.

import type { WalkRowDef } from './driver';

export function websiteRow(blueprint: string): WalkRowDef {
  return {
  workspace: 'website',
  blueprint,
  inputs: {
    // dev-build-astro rows bind the recorded project fixture the row data
    // folder carries; dist_root stays under it for every route.
    'dev-build-astro:*:project_path': { fixtureDir: '../website-project' },
    'dev-build-astro:*:composition_maps_path': { fixtureDir: '../website-project', subpath: 'composition-maps' },
    'dev-build-astro:*:component_library_path': { fixtureDir: '../website-project', subpath: 'component-library' },
    'dev-build-astro:*:analytics_config_path': { fixture: 'dev-inputs/analytics/walk-proj/analytics-config.yaml' },
    'dev-build-astro:*:schema_recommendations_path': { fixture: 'dev-inputs/seo/schema-recommendations.md' },
    'dev-build-astro:*:forms_path': { fixture: 'dev-inputs/forms/forms.yaml' },
    'dev-build-astro:*:business_data_path': { fixtureDir: 'business', into: 'business' },
    'arch-create-wireframe:*:evidence_path': { fixtureDir: 'evidence' },
    'arch-create-wireframe:*:business_data_path': { fixtureDir: 'business', into: 'business' },
    'arch-create-wireframe:*:ia_path': { fixture: 'ia/architecture.md' },
    'arch-create-wireframe:*:competition_report_path': { fixture: 'competition/report.md' },
    'arch-create-wireframe:*:competitor_marks_path': { fixture: 'competition/marks.yaml' },
    'arch-create-wireframe:*:page_plan_path': { fixture: 'ia/architecture.md' },
    'arch-create-wireframe:*:output_path': { fixtureDir: 'wireframes', into: 'project' },
    'design-create-design-system:*:output_path': { fixtureDir: 'design-system', as: '/.spec/workspaces/website/deliverables/design/brand-tokens/walk-proj/' },
    'arch-create-analytics-config:execute:deliverable_dir': { fixtureDir: 'analytics-deliverable', as: '/.spec/workspaces/website/deliverables/analytics/walk-proj/' }
  },
  canonicalContent: {
    'dev-build-astro:analytics_config_path': 'dev-inputs/analytics/walk-proj/analytics-config.yaml',
    'dev-build-astro:schema_recommendations_path': 'dev-inputs/seo/schema-recommendations.md',
    'dev-build-astro:forms_path': 'dev-inputs/forms/forms.yaml',
    'dev-build-astro:component_library_path': 'dev-inputs/component-library',
    'dev-build-astro:composition_maps_path': 'dev-inputs/composition-maps'
  },
  // Browser gates execute through the route-verdict reuse branch, seeded
  // against the recorded dist; parity and script-execution have no reuse
  // path, so the row proves their binding without executing them.
  assertGatesBindOnly: ['parity'],
  outputsPatches: {
    'write-review-copy:*:deliverable_dir': '/.spec/workspaces/website/deliverables/writing/walk-proj-review/'
  },
  checkpointEvidence: {
    'info-gathering': {
      '.spec/shared/business/media/web/photo-map.json': JSON.stringify({ recipe_version: '1', entries: [], excluded: [] }),
      '.spec/shared/business/media/web/video-map.json': JSON.stringify({ recipe_version: '1', uses: [], holds: [] })
    }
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
  }
};
}
