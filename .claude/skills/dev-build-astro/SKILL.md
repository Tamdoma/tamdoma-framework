---
name: dev-build-astro
version: "2.3.0"
_schema_version: "3.0.1"
description: |
  Builds production-ready Astro websites with component-first architecture. Converts HTML/Tailwind mockups into Astro components by analyzing sections, extracting content to JSON, and building presentation-only components. Uses Svelte for islands (interactive components). Implements Content Collections, View Transitions, and modern security patterns (CSP, middleware auth). Includes BLOCKING checkpoint gates and post-execution verification to enforce architecture compliance.
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash, WebSearch, WebFetch
output-type: log
workspace: development
# Input Manifest (handoff.inputs.* contract)
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Where to build the Astro project under the active workspace artifact root"
    - key: project_name
      type: string
      description: "Project identifier (from blueprint)"
  optional:
    - key: mockup_path
      type: path
      description: "Path to HTML/Tailwind mockup file(s) to convert"
    - key: chosen_variant_path
      type: path
      description: "Path to the client-chosen mockup variant HTML file for page-assembly fidelity authority"
    - key: design_system_path
      type: path
      description: "Path to design system with tokens"
    - key: writer_content_path
      type: path
      description: "Path to per-page writer deliverables folder (contains manifest.yaml)"
    - key: component_map
      type: object
      description: "Component map object (output of phases/mockup-analysis; used for subroutine execution)"
    - key: analytics_config_path
      type: path
      description: "Path to analytics-config.yaml (from arch-create-analytics-config)"
    - key: component_library_path
      type: path
      description: "Path to design component library HTML (_component-library.html with comp-* IDs). Required when design chain includes design-create-components."
    - key: ia_path
      type: path
      description: "Path to IA deliverable. Used by content-extraction fallback when _navigation-spec.json is absent."
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory (custom/ and templates/ JSON files from design-create-compositions). Also contains _navigation-spec.json for navigation hierarchy."
    - key: meta_mapping_path
      type: path
      description: "Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description)"
    - key: media_manifest_path
      type: path
      description: "Path to media manifest JSON mapping photos to pages/sections"
    - key: media_manifest_mode
      type: enum
      values: [require, skip]
      description: "Controls behavior when media_manifest_path is absent. 'require' halts; 'skip' (default) allows the build to proceed without a supplied manifest."
    - key: media_path
      type: path
      description: "Path to user-provided photos directory. Always passed by orchestrator when /.spec/shared/business/media/photos/ contains files. Used by image variant selection in Phase 4D."
    - key: bundle_path
      type: path
      description: "Path to the reviewed mockup bundle root (design-create-mockup deliverable). Consumed by phases/site-media-map and phases/site-media-publish as the bundle lane."
    - key: site_media_map_path
      type: path
      description: "Path to the committed site-media-map.json written by phases/site-media-map (default <output_path>/public/site-media-map.json). Bound by phases/site-media-publish, phases/image-prop-wiring, prep/shared-data-prepass, and the Gate 1 URL check."
    - key: image_slots_path
      type: path
      description: "Satellite-network only: path to the project's 06-images/ directory for image-manifest-v1 slot wiring."
    - key: team_data_path
      type: path
      description: "Path to structured team JSON with provider-location assignments"
    - key: annotations_path
      type: path
      description: "Durable Lens annotation snapshot for a built-site review fix round."
    - key: site_url
      type: string
      description: "Canonical site URL. Required for whole-build routes (phases/whole-skill-default); written to <output_path>/.env.production as SITE."
    - key: dist_root
      type: path
      description: "Absolute path of the published build root (from `.build-published.json`); required for built-output gates."
    - key: offer_slug
      type: string
      description: "Bound offer slug for join-mode (offer) builds; scopes pages, media map, analytics, and forms provision to /<offer_slug>"
    - key: business_data_path
      type: path
      description: "Path to the shared business lane (goals/conversion.md, campaigns/brief.md, business/info.md); read by prep/forms-provision for form purposes and recipients"
  variants:
    - when:
        subroutines: ["prep/offer-reservation"]
      required:
        - key: offer_slug
          type: string
          description: "Offer namespace required only when reserving an offer"
    - when:
        subroutines: ["phases/mockup-analysis"]
      required:
        - key: mockup_path
          type: path
          description: "Path to mockup HTML/Tailwind file(s) to analyze"
    - when:
        subroutines: ["phases/content-extraction"]
      required:
        - key: component_map
          type: object
          description: "Component map object (from phases/mockup-analysis)"
    - when:
        subroutines: ["targeted/apply-site-annotations"]
      required:
        - key: annotations_path
          type: path
          description: "Byte-identical Lens annotation snapshot produced by connectors/pull."
    - when:
        subroutines: ["analytics/apply-config", "analytics/consent-lifecycle", "analytics/ga4-direct", "analytics/gtm", "phases/build-mockup"]
      required:
        - key: project_path
          type: path
          description: "Path to the built Astro project root; bound by post-build gates and dist_root resolution."
    - when:
        subroutines: ["targeted/apply-change"]
      required: []
    - when:
        subroutines: ["phases/component-library-analysis"]
      required:
        - key: component_library_path
          type: path
          description: "Path to component library HTML (required for design->dev chain)"
    - when:
        blueprint: ["local-business-website", "national-brand-website", "ecommerce-website"]
      required:
        - key: component_library_path
          type: path
          description: "Path to component library from design-create-components"
        - key: composition_maps_path
          type: path
          description: "Path to composition maps from design-create-compositions"
        - key: writer_content_path
          type: path
          description: "Path to writer deliverables folder"
        - key: analytics_config_path
          type: path
          description: "Path to analytics-config.yaml from arch-create-analytics-config"
        - key: schema_recommendations_path
          type: path
          description: "Path to seo-planning schema-recommendations.md from Phase 2c/2b; bound by the schema-conformance gate"
produces:
  - key: media_manifest_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json"

kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: libraries/astro-syntax-quickref.md
      purpose: Astro syntax quick reference
    - path: libraries/content-collections-guide.md
      purpose: Content Collections setup and usage
    - path: libraries/content-separation-patterns.md
      purpose: JSON data file patterns for content
    - path: libraries/csp-security-guide.md
      purpose: Content Security Policy configuration
    - path: libraries/islands-patterns.md
      purpose: Svelte islands architecture patterns
    - path: libraries/middleware-auth-patterns.md
      purpose: Middleware authentication patterns
    - path: libraries/mockup-to-components-guide.md
      purpose: Converting mockups to Astro components
    - path: libraries/motion-mount-guide.md
      purpose: Layout-level reveal motion mount contract
    - path: libraries/performance-checklist.md
      purpose: Performance optimization checklist
    - path: libraries/prohibitions.md
      purpose: Blocking prohibited-operation checks for build output
    - path: libraries/seo-structured-data.md
      purpose: SEO and structured data implementation
    - path: libraries/schema-graph-rendering.md
      purpose: Spec-driven JSON-LD @graph rendering from bound schema recommendations
    - path: libraries/tailwind-integration.md
      purpose: Tailwind CSS v4 integration
    - path: libraries/testing-setup.md
      purpose: Vitest and Playwright test setup
    - path: libraries/typed-nav-rendering.md
      purpose: navigation-spec-v1 typed nav render contract
    - path: libraries/view-transitions-guide.md
      purpose: View Transitions API usage
    - path: ../_shared/libraries/html-artifact-fidelity.md
      purpose: Mockup-fidelity contract for assembled page output
context_loading:
  mode: conditional
  always:
    libraries:
      - libraries/astro-syntax-quickref.md
  targets:
    full:
      libraries:
        - libraries/content-collections-guide.md
        - libraries/content-separation-patterns.md
        - libraries/csp-security-guide.md
        - libraries/islands-patterns.md
        - libraries/middleware-auth-patterns.md
        - libraries/mockup-to-components-guide.md
        - libraries/performance-checklist.md
        - libraries/seo-structured-data.md
        - libraries/schema-graph-rendering.md
        - libraries/tailwind-integration.md
        - libraries/testing-setup.md
        - libraries/view-transitions-guide.md
    subroutines:
      analytics/apply-config: { libraries: [libraries/csp-security-guide.md, libraries/view-transitions-guide.md] }
      analytics/consent-lifecycle:
        libraries: []
      analytics/ga4-direct: { libraries: [libraries/csp-security-guide.md, libraries/view-transitions-guide.md] }
      analytics/gtm: { libraries: [libraries/csp-security-guide.md, libraries/view-transitions-guide.md] }
      finalize/completion-check:
        libraries: []
      finalize/coverage: { libraries: [libraries/content-separation-patterns.md] }
      finalize/forms-declaration: { libraries: [] }
      finalize/page-assembly-finalize: { libraries: [libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/seo-structured-data.md, libraries/schema-graph-rendering.md] }
      phases/build-mockup: { libraries: [libraries/view-transitions-guide.md] }
      phases/build-verify: { libraries: [libraries/performance-checklist.md] }
      phases/component-build: { libraries: [libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/mockup-to-components-guide.md, libraries/tailwind-integration.md, libraries/prohibitions.md] }
      phases/component-library-analysis: { libraries: [libraries/mockup-to-components-guide.md, libraries/tailwind-integration.md] }
      phases/content-collections: { libraries: [libraries/content-collections-guide.md] }
      phases/content-extraction: { libraries: [libraries/content-separation-patterns.md] }
      phases/environment-check: { libraries: [libraries/tailwind-integration.md] }
      phases/content-rendering-helpers: { libraries: [libraries/content-separation-patterns.md, libraries/tailwind-integration.md] }
      phases/fidelity-gate: { libraries: [libraries/content-separation-patterns.md, libraries/mockup-to-components-guide.md] }
      phases/font-setup: { libraries: [libraries/csp-security-guide.md, libraries/performance-checklist.md, libraries/tailwind-integration.md] }
      phases/image-prop-wiring: { libraries: [libraries/content-separation-patterns.md, libraries/performance-checklist.md] }
      phases/islands: { libraries: [libraries/islands-patterns.md] }
      phases/layouts: { libraries: [libraries/content-separation-patterns.md, libraries/mockup-to-components-guide.md, libraries/typed-nav-rendering.md] }
      phases/media-asset-integration: { libraries: [libraries/content-separation-patterns.md, libraries/performance-checklist.md] }
      phases/mockup-analysis: { libraries: [libraries/mockup-to-components-guide.md] }
      phases/page-assembly: { libraries: [libraries/content-collections-guide.md, libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/mockup-to-components-guide.md, libraries/seo-structured-data.md, libraries/schema-graph-rendering.md, libraries/prohibitions.md, ../_shared/libraries/html-artifact-fidelity.md] }
      phases/plugin-dependency-setup: { libraries: [libraries/tailwind-integration.md] }
      phases/post-build-gate: { libraries: [libraries/content-separation-patterns.md, libraries/csp-security-guide.md, libraries/islands-patterns.md, libraries/mockup-to-components-guide.md, libraries/performance-checklist.md, libraries/seo-structured-data.md, libraries/schema-graph-rendering.md] }
      phases/pre-page-gate:
        libraries: []
      phases/setup:
        libraries: []
      phases/site-media-map:
        libraries: []
      phases/site-media-publish:
        libraries: []
      phases/tailwind-setup: { libraries: [libraries/tailwind-integration.md, libraries/motion-mount-guide.md] }
      phases/team-data-integration: { libraries: [libraries/content-separation-patterns.md] }
      phases/version-migration:
        libraries: [libraries/csp-security-guide.md, libraries/content-collections-guide.md]
      phases/whole-skill-default: { libraries: [libraries/content-collections-guide.md, libraries/content-separation-patterns.md, libraries/csp-security-guide.md, libraries/islands-patterns.md, libraries/middleware-auth-patterns.md, libraries/mockup-to-components-guide.md, libraries/performance-checklist.md, libraries/seo-structured-data.md, libraries/schema-graph-rendering.md, libraries/tailwind-integration.md, libraries/testing-setup.md, libraries/view-transitions-guide.md] }
      prep/compute-batch-assignments:
        libraries: []
      prep/compute-content-batch-assignments:
        libraries: []
      prep/forms-provision:
        libraries: []
      prep/offer-reservation:
        libraries: []
      prep/shared-data-prepass:
        libraries: []
      targeted/apply-change: { libraries: [libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/mockup-to-components-guide.md, libraries/tailwind-integration.md] }
      targeted/apply-site-annotations: { libraries: [libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/seo-structured-data.md] }
      targeted/failing-checks: { libraries: [libraries/content-collections-guide.md, libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/mockup-to-components-guide.md, libraries/seo-structured-data.md, libraries/schema-graph-rendering.md, libraries/prohibitions.md, ../_shared/libraries/html-artifact-fidelity.md] }
      targeted/missing-fields: { libraries: [libraries/content-separation-patterns.md] }
      targeted/rendered-review: { libraries: [libraries/content-collections-guide.md, libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/mockup-to-components-guide.md, libraries/seo-structured-data.md, libraries/schema-graph-rendering.md, libraries/prohibitions.md, ../_shared/libraries/html-artifact-fidelity.md] }

# PE2: Parallel Execution Flags
parallelizable: true
parallel_mode: internal  # Mixed execution: sequential phases first, then parallel page assembly. Skill manages its own phase sequencing.
parallel_dimension: pages
parallel_max: 5
parallel_condition: "All components must exist before page assembly"
shared_inputs: [design_system_path, layout_components, global_styles, data_files]
unique_inputs: [page_route, page_data_file]
parallel_notes: "5.0 config/foundation (sequential); 5.1a schema definition (sequential); 5.1b shared-data prepass (single-writer, sequential); 5.1c+5.2 data extraction + component build (parallel); 5.3 page assembly (parallel up to 2 after barrier); 5.4 polish/verification (sequential)"

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash, WebSearch, WebFetch]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
docs:
  - {library: astro, query: upgrade and configuration, version_source: installed:astro, source_url: "https://docs.astro.build/en/upgrade-astro/"}
  - {library: svelte, query: component API and hydration, version_source: installed:svelte}
  - {library: tailwindcss, query: plugin registration, version_source: installed:tailwindcss}
  - {library: "@astrojs/sitemap", query: sitemap integration configuration, version_source: "installed:@astrojs/sitemap"}
routes:
  default:
    - phases/whole-skill-default
  data-extraction-prep:
    - phases/environment-check
    - phases/setup
    - phases/tailwind-setup
    - phases/font-setup
    - phases/content-collections
    - phases/site-media-map
    - prep/shared-data-prepass
    - prep/compute-content-batch-assignments
  offer-data-extraction-prep:
    - phases/environment-check
    - phases/setup
    - phases/tailwind-setup
    - phases/font-setup
    - phases/content-collections
    - phases/site-media-map
    - prep/offer-reservation
    - prep/shared-data-prepass
    - prep/compute-content-batch-assignments
  component-build:
    - phases/component-library-analysis
    - phases/content-rendering-helpers
    - phases/component-build
    - phases/islands
    - phases/fidelity-gate
  data-extraction-finalize:
    - finalize/completion-check
    - phases/media-asset-integration
    - phases/site-media-publish
    - phases/image-prop-wiring
    - phases/team-data-integration
    - finalize/coverage
  page-assembly-prep:
    - phases/plugin-dependency-setup
    - phases/layouts
    - analytics/consent-lifecycle
    - analytics/gtm
    - analytics/ga4-direct
    - analytics/apply-config
    - prep/forms-provision
    - phases/pre-page-gate
    - prep/compute-batch-assignments
  page-assembly-finalize:
    - finalize/page-assembly-finalize
    - phases/build-verify
    - phases/post-build-gate
  finalize/forms-declaration:
    - finalize/forms-declaration
  apply-change:
    - targeted/apply-change
  site-annotations:
    - targeted/apply-site-annotations
  analytics: [analytics/consent-lifecycle, analytics/gtm, analytics/ga4-direct, analytics/apply-config]
  build-verify: [phases/build-verify, phases/post-build-gate]
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-astro "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-astro "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-astro "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-astro "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-astro "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-astro "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-astro "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-astro "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-astro "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-astro "$ARGUMENTS" --page 10`

# Astro Development v2.0

## Purpose

Build production-ready Astro websites using component-first architecture. Every section from mockups becomes an Astro component, content is externalized into route-scoped data files, and pages stay compositional.

## Startup Contract

Before dispatching or local-planning, read the handoff JSON, resolve `handoff.inputs.output_path`, `project_name`, design/mockup/content inputs, media/team inputs, and `handoff.outputs.log_path`, then run startup checks before any file creation or modification.

Write execution logs exactly to the handoff output paths. Logs must include the chosen subroutine plan and rationale before subroutine work begins.

## Subroutines

Phase ownership and evidence: [kit/ownership-record.md](kit/ownership-record.md).

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `analytics/apply-config` | Validates analytics-config.yaml, resolves the operator public analytics ID from the integrations file, writes `src/data/analytics.public.json`, and runs the verification checklist as the last analytics route entry. | The local plan needs the analytics/apply-config route entry. Runs last in the analytics group. | ordered-only | analytics_config_path | see subroutine outputs |
| `analytics/consent-lifecycle` | Emits the shared Consent Mode v2 lifecycle contract consumed by the provider entries; owns consent defaults and reachable grant paths. Ends itself when `offer_slug` is bound. | The local plan needs the analytics/consent-lifecycle route entry. | ordered-only | analytics_config_path | see subroutine outputs |
| `analytics/ga4-direct` | Implements direct GA4 tracking via gtag.js in an Astro project with SPA-safe page view handling. Ends itself when `container.type` is not `ga4-direct` or when `offer_slug` is bound. | The local plan needs the analytics/ga4-direct route entry. | ordered-only | analytics_config_path | see subroutine outputs |
| `analytics/gtm` | Implements Google Tag Manager container tracking in an Astro project with SPA-safe page view handling. GA4 is configured inside GTM, not via standalone gtag.js. Ends itself when `container.type` is not `gtm` or when `offer_slug` is bound. | The local plan needs the analytics/gtm route entry. | ordered-only | analytics_config_path | see subroutine outputs |
| `finalize/completion-check` | Verify all content extraction batch units completed or failed before single-writer integrations run. | The local plan needs the finalize/completion-check phase. | yes | manifest_path, output_path | see subroutine outputs |
| `finalize/coverage` | Verify content coverage across all extracted pages and apply the per-page-type hero field gate, then return. | The local plan needs the finalize/coverage phase. | yes | manifest_path, output_path, offer_slug, team_data_path | see subroutine outputs |
| `finalize/forms-declaration` | Single-writer merge of collected form declarations into forms.yaml. | Form entries were collected by page-assembly-finalize. | yes | workspace, form_entries_log | see subroutine outputs |
| `finalize/page-assembly-finalize` | Single-writer finalization for page assembly. Writes the default 404 page and generates status pages once after all page batches complete. | Single-writer page-assembly finalization is needed after bounded batch work. | yes | manifest_path, output_path, composition_maps_path, component_map | page_files |
| `phases/build-verify` | Run production build and verify output. Includes bundle size checking | The local plan needs the phases/build-verify phase. | yes | project_path, mockup_path, max_json_kb, build_report | see subroutine outputs |
| `phases/build-mockup` | Build a routerless review dist, rewrite root-absolute references for prefix serving, and verify the transformed output. | A static Astro mockup will be published beneath a path prefix. | yes | project_path | mockup_dist |
| `phases/component-build` | Converts comp-* definitions from the component library HTML into .astro components with Props interfaces, Tailwind classes, and content-area wiring. | The local plan needs the phases/component-build phase. | yes | component_library_path, component_map, design_system_path, batch | see subroutine outputs |
| `phases/component-library-analysis` | Cross-references component library comp-* definitions against existing Astro components to detect gaps and drift. | The local plan needs the phases/component-library-analysis phase. | yes | component_library_path, composition_maps_path, component_gap_report, updated_component_map | see subroutine outputs |
| `phases/content-collections` | Set up Astro Content Collections: src/content/config.ts with Zod schemas, collection folders, and type generation. | The local plan needs the phases/content-collections phase. | yes | output_path | see subroutine outputs |
| `phases/content-rendering-helpers` | Content rendering helpers: src/utils/inner-content-styles.ts contentAreaClasses and markdown.ts md()/mdInline() helpers with the set:html hard rules. | The local plan needs the phases/content-rendering-helpers phase. | yes | output_path | see subroutine outputs |
| `phases/content-extraction` | Extracts all mockup content to JSON data files, including writer content integration for local-business-website. | The local plan needs the phases/content-extraction phase. | yes | component_map, mockup_path, writer_content_path, composition_maps_path, meta_mapping_path | see subroutine outputs |
| `phases/environment-check` | Validates project state before any operations and determines the starting phase from existing artifacts. | The local plan needs the phases/environment-check phase. | yes | project_name, output_path, starting_phase, project_state | see subroutine outputs |
| `phases/fidelity-gate` | Mockup fidelity checkpoint gate. Verifies component markup, classes, content, component-library parity, and composition-map parity before layouts proceed. | The local plan needs the phases/fidelity-gate phase. | yes | mockup_path, chosen_variant_path, component_library_path, composition_maps_path | see subroutine outputs |
| `phases/font-setup` | Bridge font delivery note data to working browser font delivery. | The local plan needs the phases/font-setup phase. | yes | font_delivery_path, project_path, delivery_method, preload_imports | see subroutine outputs |
| `phases/image-prop-wiring` | Normalize image-bearing section entries to SectionImage[] and derive singular image aliases before page assembly. | The local plan needs image props wired from composition, media manifests, or satellite 06-images slots before pages render. | yes | data_files_path, component_map, composition_maps_path, media_manifest_path, image_slots_path | wired_data_files, wiring_report |
| `phases/islands` | Build Svelte islands for interactive components: .svelte files in src/components/islands/ with client:visible hydration and assetUrl() for browser-emitted local asset URLs. | The local plan needs the phases/islands phase. | yes | output_path | see subroutine outputs |
| `phases/layouts` | Create the layout system (BaseLayout and header/mobile-nav wiring) using components, including font preload consumption and the motion and variant script mounts. | The local plan needs the phases/layouts phase. | yes | output_path, offer_slug | see subroutine outputs |
| `phases/media-asset-integration` | Maps user-provided photos from a media manifest to service, location, and general page data files, with security and semantic validation. Manifest values are source identities resolved by the site-media publisher. | The local plan needs the phases/media-asset-integration phase. | yes | media_manifest_path, media_manifest_mode, component_library_path, media_path, site_media_map_path | see subroutine outputs |
| `phases/mockup-analysis` | Perform lossless translation from mockup HTML to Astro component map. | The local plan needs the phases/mockup-analysis phase. | yes | mockup_path, component_map, section_count | see subroutine outputs |
| `phases/page-assembly` | Generates Astro page files from composition JSON, rendering the specified components in order and branching on the resolved membership class (custom / family / secondary from `family-membership.ts check`, never pageType). | The local plan needs the phases/page-assembly phase. | yes | composition_maps_path, pages, component_map, data_files_path | see subroutine outputs |
| `phases/plugin-dependency-setup` | Install and register catalogued Tailwind plugins required by component-map class prefixes before page assembly. | The local plan needs plugin-dependent utility classes resolved before page assembly. | yes | output_path, project_name, component_map, matched_template_classes | affected_files |
| `phases/post-build-gate` | Post-execution verification gate. Runs architecture, data-granularity, content-safety, composition-compliance, and completeness checks before the skill reports completion; also carries hook-enforced gate docs and the gate failure-recovery table. | The local plan needs the phases/post-build-gate phase. | yes | output_path, project_name, mockup_path, chosen_variant_path, component_library_path, composition_maps_path, media_manifest_path, team_data_path, analytics_config_path | see subroutine outputs |
| `phases/pre-page-gate` | Pre-page assembly checkpoint gate. Blocks page assembly until data files, section components, and composition consumption checks pass. | The local plan needs the phases/pre-page-gate phase. | yes | mockup_path, chosen_variant_path, composition_maps_path, output_path | see subroutine outputs |
| `phases/setup` | Create the Astro project structure manually (no interactive wizards): src/ folders, config, package.json from the pinned template, env files, and kit pattern files copied byte-unchanged. | The local plan needs the phases/setup phase. | yes | output_path, project_name, site_url, offer_slug | see subroutine outputs |
| `phases/site-media-map` | Compute site-media-map.json: the planned /media/ destination for every media source identity, before component conversion consumes URLs. | The local plan needs the phases/site-media-map phase. | yes | output_path, bundle_path, composition_maps_path, design_system_path, offer_slug, site_media_map_path | site_media_map_path |
| `phases/site-media-publish` | Publish planned media: hash-verify sources, copy owned destinations under public/media/, rewrite data-file identities to mapped urls, sweep owned destinations. | The local plan needs the phases/site-media-publish phase. | yes | output_path, bundle_path, composition_maps_path, design_system_path, offer_slug, site_media_map_path, data_files_path | published_files, rewritten |
| `phases/tailwind-setup` | Configure Tailwind CSS v4: pinned install, src/styles/app.css with layer discipline, @theme tokens, and the vite plugin. | The local plan needs the phases/tailwind-setup phase. | yes | output_path, offer_slug | see subroutine outputs |
| `phases/team-data-integration` | Consume structured team data JSON and map providers to location page data files. This is Phase 4E of dev-build-astro, executed after media asset integration (Phase 4D). | The local plan needs the phases/team-data-integration phase. | yes | - | see subroutine outputs |
| `phases/version-migration` | Migrate an existing Astro project to the skill baseline as a byte-safe transaction: preflight, baseline capture, migrate steps on a temp copy, candidate build plus comparison, then a reviewed-patch apply. | The local plan needs the phases/version-migration phase. | yes | output_path, site_url | migration_report |
| `phases/whole-skill-default` | Execute the full dev-build-astro phase sequence when omitted-target local planning selects the whole-skill/default path. Bundles orphan phases inline and preserves the original monolithic process without sibling dispatch. | Full Astro build or omitted-target whole-skill/default path. | yes | output_path, project_name, site_url, mockup_path, design_system_path | see subroutine outputs |
| `prep/compute-batch-assignments` | Generates _batch-assignments.yaml for the page assembly phase. | Preparation is needed before bounded batch work. | yes | output_path, composition_maps_path, batch_assignments_path | see subroutine outputs |
| `prep/compute-content-batch-assignments` | Partitions page routes into batches for parallel content extraction. | Preparation is needed before bounded batch work. | yes | output_path, component_map, composition_maps_path, writer_content_path | see subroutine outputs |
| `prep/forms-provision` | Derives Formspark provision keys for rendered forms, runs the provision integration once, and publishes form-keys.yaml (form-keys-v1) for batch workers — an empty `forms: []` map when no forms render. | The local plan needs the prep/forms-provision route entry before pre-page-gate. | ordered-only | workspace, project_name, output_path, composition_maps_path, business_data_path, offer_slug | see subroutine outputs |
| `prep/offer-reservation` | Single-writer reservation of one offer's slug, folders and routes into offers.yaml (offers-v1) before any offer artifact is written. Refuses collisions with other offers or the built site. | Join-mode handoff binds offer_slug before content extraction. | ordered-only | workspace, offer_slug, output_path, forms_source_ref, variants | see subroutine outputs |
| `prep/shared-data-prepass` | Single-writer pre-pass producing all shared data artifacts (navigation, site chrome, canonical datasets, meta-lookup) before any extraction batch runs. | Preparation is needed before bounded batch work. | yes | output_path, composition_maps_path, ia_path, meta_mapping_path, design_system_path | see subroutine outputs |
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for existing Astro project edits. | Focused existing-project change without the full build DAG. | no | output_path, project_name | affected_files, matched_template_classes |
| `targeted/apply-site-annotations` | Apply one built-site Lens snapshot to bounded Astro sources and append proof only after build/regression gates pass. | A site-client-review fix round has a durable annotation snapshot. | no | output_path, project_name, annotations_path | applied_annotations_path, affected_files |
| `targeted/missing-fields` | Repair an extracted content data file that a gate flagged for missing fields; changes only the flagged parts. | A repair unit carries `repair.kind: missing_fields`. | yes | path, spec_path, output_path, repair | repaired artifact at output_path |
| `targeted/failing-checks` | Repair an assembled page that a gate flagged for failing checks; changes only the flagged parts. | A repair unit carries `repair.kind: failing_checks`. | yes | path, spec_path, output_path, repair | repaired artifact at output_path |
| `targeted/rendered-review` | Repair an assembled page that the rendered review flagged for surface, structure, rhythm, or status-page defects; changes only the flagged parts. | A repair unit carries `repair.kind: rendered_review`. | yes | path, spec_path, output_path, repair | repaired artifact at output_path |

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract` and `#subroutine-execution-contract`

When the resolved route carries entries, the skill executes them in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to the whole-skill path.

When the resolved route carries no entries, the skill local-plans from `handoff.objective` plus resolved `handoff.inputs.*`. Choose an advertised subroutine, an ordered set of advertised subroutines, the whole-skill/default path, or halt with `NEEDS_CLARIFICATION` when no safe plan exists or required inputs are missing.

Examples:

```yaml
chosen_plan: ["targeted/apply-change"]
rationale: "objective is one-shot CSS class swap; matches targeted fast-path"

chosen_plan: ["phases/mockup-analysis", "phases/component-library-analysis", "phases/component-build"]
rationale: "objective requires fresh component derivation from a new mockup; analysis-then-library-then-build covers it"

chosen_plan: ["targeted/apply-change", "phases/plugin-dependency-setup"]
rationale: "objective changes catalogue-matched component-map or template classes; targeted change records matched_template_classes, then plugin setup installs/registers dependencies"

chosen_plan: []
rationale: "objective is a full Astro build from scratch; whole-skill/default DAG is the right fit"
```

When local planning selects `targeted/apply-change` for an objective that adds or modifies `contentArea.proseClasses` or literal catalogue-matched `.astro`/`.svelte` class strings, choose the ordered set `["targeted/apply-change", "phases/plugin-dependency-setup"]`. `targeted/apply-change` remains a leaf executor: it records `matched_template_classes` in its execution log, and the parent skill passes those tokens into `phases/plugin-dependency-setup` before collecting the combined affected-file result.

For explicit handoffs, the resolved route must include `phases/plugin-dependency-setup` after `targeted/apply-change` when the objective or inputs identify catalogue-matched class changes. If the route omits that required follow-up, halt before subroutine execution with `NEEDS_CLARIFICATION` rather than substituting or appending targets.

When local planning sees `handoff.scope: page-assembly`, choose this scoped plan:

```yaml
chosen_plan:
  - prep/compute-batch-assignments
  - finalize/page-assembly-finalize
rationale: "page-assembly scope partitions page routes into bounded batches, runs all page batches, then performs one single-writer finalization pass for shared page outputs"

The batch step between prep and finalize is now `dev-assemble-batch` worker spawns, one per batch, not an inline subroutine.
```

The finalize step runs once after every `dev-assemble-batch` worker run has finished. It is not part of any batch and must not be executed from inside a batch worker.

## Universal Rules

| rule | invariant | executable owner |
|---|---|---|
| Component-first architecture | Every mockup section becomes a component before pages are assembled. | `phases/component-build`, `phases/page-assembly` |
| Content separation | Text, links, images, and structured values live in per-route data files, never inline page/component prose. Writer-authored prose renders through the hard rules in `libraries/content-separation-patterns.md`. | `phases/content-extraction`, `libraries/content-separation-patterns.md` |
| Route source discipline | Render-eligible URLs come from canonical per-route data or a declared canonical `dataSource` route projection; components never derive hrefs from sibling slugs. | `phases/component-build`, `phases/page-assembly`, `phases/post-build-gate` |
| Data granularity | Dynamic families use one file per slug and do not create centralized bundles or bulk re-export indexes. | `phases/content-extraction`, `libraries/prohibitions.md` |
| Render coverage | Every render-eligible data field is consumed or explicitly classified as metadata/conditional. | `phases/page-assembly`, `phases/post-build-gate` |
| Typed nav renderer | `navigation-spec-v1` desktop items render through the canonical typed header and mobile-nav templates without flattening dropdowns or mega-menus. | `kit/typed-header-template.astro`, `kit/typed-mobile-nav-template.astro`, `libraries/typed-nav-rendering.md` |
| Plugin-class dependency resolution | Plugin-dependent utility classes declared in the component map have their plugin installed and registered before page assembly. | `phases/plugin-dependency-setup`, `phases/pre-page-gate` |
| Svelte-only islands | Interactive islands use Svelte; static UI stays Astro. | `phases/whole-skill-default`, `libraries/islands-patterns.md` |
| Mockup fidelity | Preserve canonical markup, order, classes, component-library mapping, and composition authority. | `phases/mockup-analysis`, `phases/component-library-analysis`, `phases/component-build`, `phases/fidelity-gate` |
| Section padding ownership | Section containers own vertical rhythm; child blocks do not add competing section spacing. | `phases/component-build`, `phases/page-assembly` |
| CSS cascade discipline | Tailwind-expressible styling stays in utility classes; scoped styles are limited to behavior Tailwind cannot express. | `libraries/tailwind-integration.md`, `phases/fidelity-gate` |
| Composition-data vocabulary | Composition metadata keys are the single source of truth for data access. | `phases/content-extraction`, `phases/page-assembly`, `kit/contracts.md` |
| Organic overflow | Overflow content stays semantically attached and renders through subsection, accordion, or readmore strategies. | `libraries/content-separation-patterns.md`, `phases/component-build`, `phases/page-assembly` |

## Prohibited Operations

| prohibition | rationale | enforcement owner |
|---|---|---|
| Same-site raster URLs in built HTML (`<img src`/`srcset`, `<picture><source srcset>`) that are neither `site-media-map.json` urls nor build-emitted webp/avif files | Ships unoptimized rasters the media pipeline never approved. | `scripts/verify-astro-architecture.js`, `libraries/prohibitions.md` |
| External decorative assets | Production output must use local, provisioned assets. | `phases/media-asset-integration`, `libraries/prohibitions.md` |
| Scaffolding commands inside an existing project | Risks nested projects and overwritten configuration. | `phases/environment-check` |
| Changing an existing package module type | Astro supports `.mjs`; module-type changes are unrelated and risky. | `phases/environment-check` |
| Nested project creation without explicit multi-project blueprint | Violates workspace layout and handoff paths. | `phases/environment-check` |
| Centralized multi-page bundles | Recreates oversized data surfaces and breaks route-level ownership. | `phases/content-extraction`, `libraries/prohibitions.md` |
| Inline URL synthesis in components/pages | `.replace()` on hrefs, template-literal href construction from sibling slugs, or any other inline route derivation bypasses canonical route sources. | `phases/component-build`, `phases/page-assembly`, `phases/post-build-gate` |
| Inline HTML/content in page files | Pages compose components and data only. | `phases/page-assembly`, `libraries/prohibitions.md` |
| Content truncation in components or pages | Silent omission is data loss. | `phases/component-build`, `phases/page-assembly`, `libraries/prohibitions.md` |
| Nested `<p>` tags in markdown output | Invalid HTML and broken prose rendering. | `libraries/content-separation-patterns.md`, `libraries/prohibitions.md` |

## Final Verification

Before completing, run the gates named by the resolved route — the component-build route carries phases/fidelity-gate, page-assembly-prep carries phases/pre-page-gate, and both page-assembly-finalize and build-verify carry phases/post-build-gate after phases/build-verify. The framework migration also requires `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` from the framework repository.

When `offer_slug` is bound, the default map is `<output_path>/public/offers/<slug>/site-media-map.json`. Forward the same `offer_slug` to map, publish and check. An explicit `site_media_map_path` overrides that default and must be forwarded as `--map-path` to all three commands.

Last step, run gates: `bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS`; repeat until it reports the complete set.
