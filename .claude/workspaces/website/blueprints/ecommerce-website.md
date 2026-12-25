---
name: ecommerce-website
version: 2.0.0
type: blueprint
_schema_version: "1.0.0"
workspace_package: website
workspace_scope: named
artifact_root: website/
planning_root: .spec/workspaces/website/
entry_phases: [wireframing-prep]
phases:
  - name: project-init
    skill: manual
    checkpoint: true
    actor: system
  - name: info-gathering
    skill: manual
    checkpoint: true
  - name: info-gathering-research
    skill: write-research-voc
    checkpoint: false
    route: default
  - name: keyword-research
    skill: arch-research-keywords
    checkpoint: false
    route: ecommerce
  - name: competition-research
    skill: arch-extract-competition-data
    checkpoint: false
    route: ecommerce
  - name: information-architecture
    skill: arch-create-ia
    checkpoint: true
    route: ecommerce
  - name: wireframing-prep
    skill: arch-create-wireframe
    checkpoint: false
    scope: prep
    route: prep
  - name: wireframing
    skill: arch-template-build-batch
    checkpoint: false
    scope: execution
    parallelizable: true
  - name: wireframing-finalize
    skill: arch-create-wireframe
    checkpoint: false
    scope: finalize
    route: finalize
  - name: seo-planning
    skill: test-audit-technical-seo
    checkpoint: false
    scope: planning
    route: planning-ecommerce
  - name: content-writing-prep
    skill: write-content
    checkpoint: false
    scope: prep
    route: prep
  - name: content-writing
    skill: write-batch
    checkpoint: false
    scope: execution
    parallelizable: true
  - name: content-writing-finalize
    skill: write-content
    checkpoint: false
    scope: finalize
    route: finalize
  - name: content-writing-review
    skill: write-review-copy
    checkpoint: false
    inputs:
      writer_brief_path: /.claude/skills/write-content/libraries/writer-brief.md
    route: website
  - name: content-writing-verify
    skill: test-verify
    checkpoint: false
    scope: writing
    route: writing
    repairs_with: write-batch
  - name: design-system
    skill: design-create-design-system
    checkpoint: false
    route: default
  - name: design-system-impeccable-audit
    skill: test-audit-design-impeccable
    checkpoint: false
    route: default
  - name: mockups-prep
    skill: design-create-mockup
    checkpoint: false
    scope: prep
    route: variant-planner
  - name: mockups
    skill: design-variant-batch
    checkpoint: false
    scope: execution
    parallelizable: true
  - name: mockups-finalize
    skill: design-create-mockup
    checkpoint: false
    scope: finalize
    route: variant-finalize
  - name: mockups-content-verify
    skill: test-verify
    checkpoint: false
    route: mockup-content
  - name: mockups-impeccable-audit
    skill: test-audit-design-impeccable
    checkpoint: false
    route: rendered-variants
    repairs_with: design-variant-batch
  - name: lens-client-review
    skill: dev-lens-connector
    checkpoint: true
    route: default
  - name: mockups-refine
    skill: design-create-mockup
    checkpoint: true
    route: mockup-refine
  - name: design-components
    skill: design-create-components
    checkpoint: false
    route: default
  - name: design-components-impeccable-audit
    skill: test-audit-design-impeccable
    checkpoint: false
    route: default
  - name: composition-maps-prep
    skill: design-create-compositions
    checkpoint: false
    route: prep
    inputs:
      page_plan_path: /.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml
  - name: composition-maps
    skill: design-compose-batch
    checkpoint: false
    parallelizable: true
  - name: composition-maps-finalize
    skill: design-create-compositions
    checkpoint: false
    route: finalize
    inputs:
      meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md
      page_plan_path: /.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml
  - name: composition-maps-impeccable-audit
    skill: test-audit-design-impeccable
    checkpoint: false
    route: composition-slots
    repairs_with: design-compose-batch
  - name: analytics-config
    skill: arch-create-analytics-config
    checkpoint: false
    scope: plan
    inputs:
      privacy_context_path: /.spec/shared/business/legal/privacy-context.yaml
      ecommerce_platform: custom
    route: plan
  - name: development-data-extraction-prep
    skill: dev-build-astro
    checkpoint: false
    scope: data-extraction-prep
    inputs:
      meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md
      page_plan_path: /.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml
    route: data-extraction-prep
  - name: development-data-extraction
    skill: dev-build-astro
    checkpoint: false
    scope: data-extraction
    parallelizable: true
    route: data-extraction-finalize
    inputs:
      schema_recommendations_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md
      meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md
  - name: development-component-build
    skill: dev-build-astro
    checkpoint: false
    scope: component-build
    route: component-build
    parallel-with: development-data-extraction
    inputs:
      schema_recommendations_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md
      meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md
      analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml
  - name: development-data-extraction-finalize
    skill: dev-build-astro
    checkpoint: false
    scope: data-extraction-finalize
    route: data-extraction-finalize
  - name: development-foundation-verify
    skill: test-verify
    checkpoint: false
    scope: foundation
    route: foundation
  - name: development-page-assembly-prep
    skill: dev-build-astro
    checkpoint: false
    scope: page-assembly-prep
    inputs:
      chosen_variant_path: /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html
      analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml
    route: page-assembly-prep
  - name: development-page-assembly
    skill: dev-assemble-batch
    checkpoint: false
    scope: page-assembly
    parallelizable: true
    inputs:
      chosen_variant_path: /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html
      schema_recommendations_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md
      meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md
  - name: development-page-assembly-finalize
    skill: dev-build-astro
    checkpoint: false
    scope: page-assembly-finalize
    inputs:
      meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md
      page_plan_path: /.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml
      analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml
    route: page-assembly-finalize
  - name: development-forms-declaration
    skill: dev-build-astro
    checkpoint: false
    scope: forms-declaration
    route: finalize/forms-declaration
  - name: development-build-verify
    skill: dev-build-astro
    checkpoint: false
    scope: build-verify
    inputs:
      chosen_variant_path: /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html
      forms_path: /.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml
      analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml
      writer_content_path: /.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/
      composition_maps_path: /.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/
      component_library_path: /.spec/workspaces/[workspace]/deliverables/design/components/[project]/
      design_system_path: /.spec/workspaces/[workspace]/deliverables/design/systems/[project]/
      bundle_path: /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/
      meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md
      page_plan_path: /.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml
    route: build-verify
  - name: development-render-verify
    skill: test-verify
    checkpoint: false
    scope: render
    inputs:
      component_library_path: /.spec/workspaces/[workspace]/deliverables/design/components/[project]/
      composition_maps_path: /.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/
      design_system_path: /.spec/workspaces/[workspace]/deliverables/design/systems/[project]/
      page_mockups_path: /.spec/workspaces/[workspace]/deliverables/design/page-mockups/[project]/
      writer_content_path: /.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/
    route: render
    repairs_with: dev-assemble-batch
  - name: seo-validation
    skill: test-audit-technical-seo
    checkpoint: false
    scope: validation
    route: validation-ecommerce
  - name: deployment-prep
    skill: dev-cf-workers-deploy
    checkpoint: true
    scope: prep
    inputs:
      zone_id: null
    route: prep
  - name: deployment-bringup
    skill: dev-cf-workers-deploy
    checkpoint: false
    scope: bring_up
    route: bring-up
  - name: analytics-apply-preflight
    skill: arch-create-analytics-config
    checkpoint: false
    scope: preflight
    inputs:
      mode: apply
      analytics_election: apply
    route: preflight
  - name: analytics-apply-execute
    skill: arch-create-analytics-config
    checkpoint: false
    scope: execute
    inputs:
      mode: apply
      analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml
    route: execute
  - name: deployment-go-live
    skill: dev-cf-workers-deploy
    checkpoint: false
    scope: go_live
    route: go-live
  - name: seo-audit-offer
    skill: manual
    checkpoint: true
    actor: user
  - name: seo-audit-call
    skill: manual
    checkpoint: true
    actor: system
    invokes_blueprint: seo/technical-seo-audit
  - name: url-indexing-quote
    skill: dev-index-urls
    checkpoint: true
    approval_required: true
    scope: quote
    route: index-from-sitemap
    inputs:
      record_path: /.spec/workspaces/[workspace]/deliverables/development/[project]/url-indexing/indexing-record.json
  - name: url-indexing
    skill: dev-index-urls
    checkpoint: true
    scope: submit
    route: submit-indexing
    inputs:
      record_path: /.spec/workspaces/[workspace]/deliverables/development/[project]/url-indexing/indexing-record.json
extension_points:
  - after_phase: info-gathering
    extension_ids:
      - shopify-launch
  - after_phase: info-gathering-research
    extension_ids:
      - journey-strategy-buildout
  - after_phase: development-page-assembly-finalize
    extension_ids:
      - redirect-continuity
  - after_phase: analytics-apply-execute
    extension_ids:
      - emdash-cms
---

# E-Commerce Website

End-to-end workflow for creating an e-commerce website: online stores, product catalogs, DTC brands, marketplaces, and content-commerce hybrids. SEO strategy is product-focused keywords, category page authority, and content-commerce (buying guides, comparisons).

## Metadata
- **Name:** ecommerce-website
- **Version:** 2.0.0
- **Complexity:** Sequential with parallel sub-phases, explicit verification phases, a client review ⇄ refine loop, and optional SEO excursion tail
- **E-commerce Models:** B2C, DTC, Marketplace, B2B Commerce

## Entry

New projects enter at `project-init` (index 0). A returning operator may re-enter at any declared `entry_phases` entry (`wireframing-prep`) through the `--at <phase>` flag on `enter-blueprint.ts` or `/admin-select-blueprint`.

## Workflow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER REQUEST                             │
│      "Create e-commerce website for [brand / store name]"        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    PHASE 0: PROJECT INIT                         │
│  • Orchestrator changes config.md type to project                │
│  • Creates /.spec/shared/business/ folder structure (ecommerce)             │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  PHASE 1: INFO GATHERING                         │
│  • Operator supplies /.spec/shared/business/ info, or asks the  │
│    agent to fill it                                              │
│  • Product catalog, departments, policies, brand assets          │
│  • CHECKPOINT: User confirms all info provided                   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│              PHASE 1r: INFO GATHERING RESEARCH                   │
│  • Skill: write-research-voc (route: default)                    │
│  • Saves sourced customer quotes to voc/research.md              │
│  • Reuses a current file, refreshes a stale one                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│              PHASE 1k: KEYWORD RESEARCH                          │
│  • Skill: arch-research-keywords (route: ecommerce)              │
│  • Pulls keyword ideas and volumes from DataForSEO               │
│  • Saves phrases per department, category and homepage           │
│  • No checkpoint                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│              PHASE 1c: COMPETITION RESEARCH                     │
│  • Skill: arch-extract-competition-data (route: ecommerce)      │
│  • Reads Google pages 1-2 per head term, no place               │
│  • Runs in the operator's Chrome, one search at a time          │
│  • No checkpoint                                                │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│               PHASE 2: INFORMATION ARCHITECTURE                  │
│  • Skill: arch-create-ia (scope: ECOMMERCE)                     │
│  • Catalog taxonomy, commerce pages, buying guides, URL design   │
│  • CHECKPOINT: User approves IA                                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  PHASE 2b: WIREFRAMING (3 sub-phases)           │
│  • wireframing-prep: arch-create-wireframe (route: prep)        │
│  • wireframing: arch-template-build-batch (parallelizable)      │
│  • wireframing-finalize: arch-create-wireframe (route: finalize)│
│  • Stem lists and page briefs per template type                 │
│  • Continues without typed confirmation                         │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   PHASE 2c: SEO PLANNING                         │
│  • Skill: test-audit-technical-seo (scope: planning)            │
│  • Product/Offer schema, meta mapping, category SEO              │
│  • No checkpoint                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    CONTENT WRITING (phase group)                        │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  PHASE 4: CONTENT-WRITING-PREP                                    │  │
│  │  • Skill: write-content (scope: prep)                             │  │
│  │  • Extract unit specs, batch assignments, manifest                │  │
│  │  • Verification follows                                                │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                              │                                          │
│                              ▼                                          │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  PHASE 4b: CONTENT-WRITING                                        │  │
│  │  • Skill: write-batch (scope: execution)                          │  │
│  │  • Product pages, category pages, buying guides, comparisons      │  │
│  │  • Parallelizable — batch writer execution                        │  │
│  │  • automated continuation                                        │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                              │                                          │
│                              ▼                                          │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  PHASE 4b-f: CONTENT-WRITING-FINALIZE                             │  │
│  │  • Skill: write-content (scope: finalize)                         │  │
│  │  • Syncs manifest from disk                                       │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                              │                                          │
│                              ▼                                          │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  PHASE 4b-r: CONTENT-WRITING-REVIEW                               │  │
│  │  • Skill: write-review-copy (route: website)                      │  │
│  │  • Fixes copy defects in place and logs each edit                 │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   PHASE 4c: DESIGN SYSTEM                        │
│  • Skill: design-create-design-system                            │
│  • Creates Tailwind design tokens, color system, typography      │
│  • Continues without typed confirmation                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     PHASE 4d: MOCKUPS                            │
│  • Skill: design-create-mockup                                   │
│  • Creates 3 homepage variant mockups for client choice          │
│  • Client preview and annotation happen in lens-client-review    │
│    via the partner mockup host (Lens); no separate deploy        │
│  • Continues to audited client review                            │
│  • Then: content coverage verify + impeccable audit              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│           LENS CLIENT REVIEW  ⇄  MOCKUPS REFINE                  │
│                  (phases 4e-r ⇄ 4e-f)                            │
│  • Skills: dev-lens-connector / design-create-mockup             │
│  • Publish audited variants (or refined canon) to Lens;          │
│    client annotates in the browser                               │
│  • Refine the chosen variant into final.html + content sync      │
│  • CHECKPOINTS: operator relays client pick + edits-done;        │
│    loop repeats until operator approves the refined canon        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   PHASE 4e: DESIGN COMPONENTS                    │
│  • Skill: design-create-components                               │
│  • Extracts component library from chosen variant                │
│  • Produces _component-library.html + _component-map.json        │
│  • Continues without typed confirmation                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│               PHASE 4f: COMPOSITION MAPS                         │
│  • Prep: design-create-compositions (route: prep)                │
│  • Execution: design-compose-batch (parallelizable)              │
│  • Finalize: design-create-compositions (route: finalize)        │
│  • Per-page composition JSON mapping content to components       │
│  • No checkpoint                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                PHASE 4g: ANALYTICS CONFIGURATION                 │
│  • Skill: arch-create-analytics-config (scope: plan)             │
│  • GTM container, GA4 property, Clarity config                   │
│  • E-commerce funnel tracking (cart, checkout, purchase)          │
│  • No checkpoint                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    DEVELOPMENT (phase group)                            │
│  ┌────────────────────────────┐  ┌────────────────────────────┐        │
│  │  PHASE 5a: DATA EXTRACTION │  │  PHASE 5b: COMPONENT BUILD │        │
│  │  • dev-build-astro        │  │  • dev-build-astro         │        │
│  │    (scope: data-extraction)│  │    (scope: component-build)│        │
│  │  • Content extraction      │  │  • Library analysis +      │        │
│  │    prep→close→finalize     │  │    Astro component build   │        │
│  │    via dev-build-astro     │  │  • parallel-with:          │        │
│  │  • Parallelizable          │  │    data-extraction         │        │
│  │  • Verification follows         │  │  • Verification follows         │        │
│  └─────────────┬──────────────┘  └─────────────┬──────────────┘        │
│                └────────────┬───────────────────┘                       │
│                             ▼ (barrier)                                 │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  PHASE 5c: PAGE ASSEMBLY                                          │  │
│  │  • Skill: dev-assemble-batch (scope: page-assembly)               │  │
│  │  • Page assembly prep→batch→finalize via dev-build-astro          │  │
│  │  • Parallelizable                                                 │  │
│  │  • Then declare forms, build and verify the rendered site         │  │
│  │  • automated continuation                                        │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  PHASE 5d: SEO VALIDATION                        │
│  • Skill: test-audit-technical-seo (scope: validation)           │
│  • Technical SEO audit + product schema + faceted nav check      │
│  • Verification must pass before deployment                      │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   PHASE 6: DEPLOYMENT                            │
│  • Worker deploy skill brings site up on workers.dev             │
│  • Deployment prep pauses for the operator repository push       │
│  • Bring-up then verifies the website is live and accessible     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    ANALYTICS APPLY (phase group)                        │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  PHASE 6a: ANALYTICS-APPLY-PREFLIGHT                              │  │
│  │  • Skill: arch-create-analytics-config (scope: preflight)         │  │
│  │  • Credential check, workspace resolution                         │  │
│  │  • Verification follows                                                │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                              │                                          │
│                              ▼                                          │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  PHASE 6b: ANALYTICS-APPLY-EXECUTE                                │  │
│  │  • Skill: arch-create-analytics-config (scope: execute)           │  │
│  │  • Creates GTM container and GA4 property via API                 │  │
│  │  • Publishes container version                                    │  │
│  │  • automated continuation                                        │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        COMPLETED                                 │
│               Website Live + Analytics Active                    │
└─────────────────────────────────────────────────────────────────┘
```

Content flow:

```text
content-writing (no checkpoint)
  -> content-writing-finalize (manifest sync)
  -> content-writing-review (write-review-copy, no checkpoint)
  -> content-writing-verify (deterministic coverage)
  -> design-system
```

### Phase Index

| # | YAML Name | Skill | Sub-Phase Type | Verification | Checkpoint |
|---|-----------|-------|----------------|---------|------------|
| 0 | project-init | manual | — | — | Yes |
| 1 | info-gathering | manual | — | — | Yes |
| 1r | info-gathering-research | write-research-voc | — | deliverable | No |
| 1k | keyword-research | arch-research-keywords | — | deliverable | No |
| 1c | competition-research | arch-extract-competition-data | — | deliverable | No |
| 2 | information-architecture | arch-create-ia | — | deliverable + checkpoint | Yes |
| 2b-p | wireframing-prep | arch-create-wireframe (prep) | single dispatch | deliverable | No |
| 2b-b | wireframing | arch-template-build-batch (execution) | lifecycle | deliverable | No |
| 2b-f | wireframing-finalize | arch-create-wireframe (finalize) | single dispatch | deliverable | No |
| 2c | seo-planning | test-audit-technical-seo (planning) | — | deliverable + checkpoint | No |
| 4 | content-writing-prep | write-content (prep) | single dispatch | deliverable | No |
| 4b | content-writing | write-batch (execution) | lifecycle | deliverable + verification | No |
| 4b-f | content-writing-finalize | write-content (finalize) | single dispatch | deliverable | No |
| 4b-r | content-writing-review | write-review-copy (website) | review | deliverable | No |
| 4b-v | content-writing-verify | test-verify | verification | deliverable verification | No |
| 4d | design-system | design-create-design-system | — | deliverable | No |
| 4d-audit | design-system-impeccable-audit | test-audit-design-impeccable | — | deliverable | No |
| 4e-prep | mockups-prep | design-create-mockup (prep) | single dispatch | deliverable | No |
| 4e | mockups | design-variant-batch | lifecycle | deliverable | No |
| 4e-fin | mockups-finalize | design-create-mockup (finalize) | single dispatch | deliverable | No |
| 4e-verify | mockups-content-verify | test-verify | verify/mockup-content-coverage | deliverable verification | No |
| 4e-audit | mockups-impeccable-audit | test-audit-design-impeccable | - | deliverable | No |
| 4e-r | lens-client-review | dev-lens-connector | - | deliverable + checkpoint | Yes |
| 4e-f | mockups-refine | design-create-mockup (refine) | - | deliverable + checkpoint | Yes |
| 4f | design-components | design-create-components | — | deliverable | No |
| 4f-audit | design-components-impeccable-audit | test-audit-design-impeccable | — | deliverable | No |
| 4g-prep | composition-maps-prep | design-create-compositions (prep) | single dispatch | deliverable | No |
| 4g | composition-maps | design-compose-batch | lifecycle | deliverable + checkpoint | No |
| 4g-fin | composition-maps-finalize | design-create-compositions (finalize) | single dispatch | deliverable | No |
| 4g-audit | composition-maps-impeccable-audit | test-audit-design-impeccable | — | deliverable | No |
| 4h | analytics-config | arch-create-analytics-config (plan) | — | deliverable + checkpoint | No |
| 5a-prep | development-data-extraction-prep | dev-build-astro (data-extraction-prep) | single dispatch | deliverable | No |
| 5a | development-data-extraction | dev-build-astro (data-extraction) | lifecycle | deliverable | No |
| 5b | development-component-build | dev-build-astro (component-build) | single dispatch | deliverable | No |
| 5a-fin | development-data-extraction-finalize | dev-build-astro (data-extraction-finalize) | single dispatch | deliverable | No |
| 5c-prep | development-page-assembly-prep | dev-build-astro (page-assembly-prep) | single dispatch | deliverable | No |
| 5c | development-page-assembly | dev-assemble-batch (page-assembly) | lifecycle | deliverable | No |
| 5c-fin | development-page-assembly-finalize | dev-build-astro (page-assembly-finalize) | single dispatch | deliverable | No |
| 5c-forms | development-forms-declaration | dev-build-astro (forms-declaration) | single dispatch | deliverable | No |
| 5c-build | development-build-verify | dev-build-astro (build-verify) | single dispatch | deliverable | No |
| 5d | seo-validation | test-audit-technical-seo (validation) | — | deliverable | No |
| 6-prep | deployment-prep | dev-cf-workers-deploy (prep) | single dispatch | deliverable + checkpoint | Yes |
| 6-bringup | deployment-bringup | dev-cf-workers-deploy (bring_up) | single dispatch | deliverable | No |
| 6a | analytics-apply-preflight | arch-create-analytics-config (preflight) | single dispatch | deliverable | No |
| 6b | analytics-apply-execute | arch-create-analytics-config (execute) | single dispatch | deliverable | No |
| 6-go-live | deployment-go-live | dev-cf-workers-deploy (go_live) | single dispatch | deliverable | No |
| 6c | seo-audit-offer | manual | user | checkpoint | Yes |
| 6d | seo-audit-call | manual | system | blueprint call | Yes |
| 6e | url-indexing-quote | dev-index-urls | single dispatch | free quote + approval checkpoint | Yes |
| 6f | url-indexing | dev-index-urls | single dispatch | indexing acceptance + checkpoint | Yes |

**Extension point.** `journey-strategy-buildout` may attach after `info-gathering-research`. When the operator selects it, the full gated Journey Strategy audit (six operator gates) plus a distill phase run between `info-gathering-research` and `keyword-research`, making phase 1r→1k a multi-gate, potentially multi-day pause. When it is not selected, the sequence above is unchanged.

**Extension point.** `emdash-cms` may attach after `analytics-apply-execute`. When the operator selects it, the six launch phases run between `analytics-apply-execute` and `deployment-go-live`. The on-demand `go-live-checks` route runs right after `deployment-go-live` and before `seo-audit-offer`, and `client-acceptance` runs after the client gets access. When it is not selected, the sequence above is unchanged.

**Extension point.** `shopify-launch` may attach after `info-gathering`. When the operator selects it, the manual checkpoint phase `shopify-store-facts` runs between `info-gathering` and `info-gathering-research`, recording the store's operating facts once (see `.claude/extensions/shopify-launch/extension.md` `## Store facts`). When it is not selected, the sequence above is unchanged.

## Architecture

Orchestrator spawns itself with skills. No sub-agents.

```
     ┌──────────┐
     │   USER   │
     └────┬─────┘
          │
          ▼
┌─────────────────────┐
│    ORCHESTRATOR     │
│                     │
│  • State Manager    │
│  • Task Dispatcher  │────▶ Respawns self with skill context
│  • Quality Gate     │
│                     │
└─────────────────────┘
```

## Verification Strategy

Insert explicit verification phases after lossy or fidelity-sensitive outputs. In this blueprint they follow content writing, mockups through `mockups-content-verify`, every design phase through `test-audit-design-impeccable`, Astro foundation assembly inputs, and rendered page assembly so failures surface before later checkpoints.

All skill phases still receive deterministic deliverable verification in the hooks. Manual/system phases such as project-init and info-gathering do not add adjacent `test-verify` phases because they do not produce skill deliverables.

## Phases

### Phase 0: Project Init
- **Skill:** Manual
- **Type:** system
- **Checkpoint:** Yes
- **Purpose:** Initialize project, change config.md type to project, create business folder structure

**Actions:**
1. Orchestrator updates `/.spec/config.md` to `mode: blueprint`
2. Orchestrator creates `/.spec/shared/business/` folder structure:

```
/.spec/shared/business/
├── .spec/shared/business/
│   ├── info.md              # Business name, model (B2C/DTC/Marketplace/B2B Commerce), industry
│   ├── usp.md               # Value proposition, unique selling points
│   └── competitors.md       # Competitive landscape, pricing analysis
├── products/
│   ├── catalog-overview.md  # Departments, categories, product count
│   ├── departments/
│   │   └── [dept-slug].md   # Department details (categories within)
│   └── sample-products/
│       └── [product-slug].md # Sample product data (price, specs, images) plus the purchase_facts frontmatter block: sale_quantity, storage_handling, bundle_fulfilment, each { state: known, value, source } or { state: not_applicable, reason }
├── customers/
│   ├── segments.md          # Target customer segments / buyer personas
│   └── testimonials.md      # Customer reviews, social proof
├── voc/
│   └── research.md          # Written by info-gathering-research, not by the owner
├── team/
│   └── overview.md          # Team culture, values; write-content requires it
├── brand/
│   ├── guidelines.md        # Colors, fonts, visual identity
│   ├── voice.md             # Brand voice, tone for product descriptions
│   └── assets/              # Logo, product photography, lifestyle shots
├── policies/
│   ├── shipping.md          # Shipping options, costs, timeframes
│   ├── returns.md           # Return policy, warranty info
│   └── privacy.md           # Privacy policy requirements
├── content/
│   ├── buying-guides.md     # Planned buying guides / comparison topics
│   └── existing-content.md  # Existing content to migrate
└── goals/
    ├── audience.md          # Target audience profiles
    ├── conversion.md        # Revenue targets, AOV goals, conversion rate targets
    └── metrics.md           # KPIs: revenue, AOV, cart abandonment, conversion rate
```

---

### Phase 1: Info Gathering
- **Skill:** Manual
- **Type:** system
- **Checkpoint:** Yes
- **Purpose:** Collect all business and product information. The operator supplies it, or the agent fills it when the operator asks during info-gathering

**Actions:**
1. Orchestrator presents folder structure to user
2. The operator populates the files, or asks the agent in the main session to fill them
3. Orchestrator validates required files exist
4. The main session writes the business facts records.
   1. Save both DataForSEO location lists into `/.spec/shared/dataforseo/` unless already there: `bun run integration dataforseo locations --country <country the research covers> --out .spec/shared/dataforseo` and the same with `--list ads` (`locations-<country>.json`, `locations-ads-<country>.json`).
   2. `Write` `/.spec/shared/business/facts/services.yaml` and `facts/market.yaml` only when the operator gives them (shapes in `admin-add-business-records`).
   3. List trust candidates from the raw business files the operator supplied, old-website claims included: licences, insurance, guarantees, pricing stance, and disclosures with the pageTypes they must appear on, each with where it was found. Show them. The operator confirms, corrects or rejects each.
   4. Write `/.temp/business-facts/trust-confirmation.yaml` `{candidates: [{fact, text, page_types?, source, confirmed: true|false}]}`. When nothing is confirmed, write no `facts/trust.yaml` and skip the next sub-step.
   5. Run `bun .claude/skills/admin-add-business-records/scripts/build-trust-facts.ts --confirm .temp/business-facts/trust-confirmation.yaml --business .spec/shared/business` and `Write` its stdout to `/.spec/shared/business/facts/trust.yaml`. `RECORD_EXISTS` means a confirmed record is already saved: keep it.
   6. Run the check `bun .claude/skills/admin-add-business-records/scripts/check-business-facts.ts --business .spec/shared/business --scope ecommerce --serp-list .spec/shared/dataforseo/locations-<country>.json --ads-list .spec/shared/dataforseo/locations-ads-<country>.json`. Fix and rerun until it prints `ok`.
5. Orchestrator runs the photo intake optimizer (`bun .claude/skills/_shared/scripts/photo-intake-optimizer.ts --spec-root <project>`) so supplied photos become managed WebP derivatives plus `photo-map.json`; checkpoint approval refuses without a current complete result. Unsupported uploads (HEIC, animated, multipage TIFF) go through residue triage: name each file with the fix `export as JPEG` and wait for the operator's per-problem answer
6. Orchestrator declares each planned video use in `/.spec/shared/business/media/video-uses.json` from the brief (a `role` of `uncertain` is allowed), then runs the video intake optimizer (`bun .claude/skills/_shared/scripts/video-intake-optimizer.ts --spec-root <project>`) after the photo optimizer so declared videos become managed H.264 MP4 derivatives plus `video-map.json`; checkpoint approval refuses without a current complete result. Post-encode holds (missing or rejected quality judgment, missing or stale listening review) keep their produced bytes and the map's `holds[].candidate` records their output path, hash, captions and poster. The orchestrator judges each candidate by a rendered comparison against its original (extract frames at fixed timestamps with the project ffmpeg and compare), then writes `/.spec/shared/business/media/video-judgments/<use_id>.json` as `{verdict, reasons, recording, compared: {source: {sha256}, output: {sha256}}}` binding the candidate's recorded hashes, and reruns the optimizer (`--judgments` may override the conventional dir). For a content or uncertain use with audio, a named operator or client listens to the retained candidate and the review goes into `video-uses.json` before rerunning, binding `video_revision`/`caption_revision` to the candidate's recorded hashes. Holds (unencodable sources, image-based subtitles, oversized outputs, missing listening reviews) go through residue triage with their named remedies and wait for the operator's per-problem answer.
7. Orchestrator asks whether the client already has a Google Tag Manager container and a GA4 property. When the client lacks any of them, the operator creates only the missing ones in the client's Google account — a web GTM container left unpublished, a GA4 property, and a web stream for the intended production domain — keeping any existing IDs. The orchestrator then writes the GTM container public ID (`gtm.container_public_id`), GA4 measurement ID (`ga4.measurement_id`) and GA4 property ID (`ga4.property_id`) to `/.spec/shared/business/integrations/google-analytics.yaml`, before the build
8. User confirms all info provided

**Required information:**
- Business name and description
- E-commerce model (B2C/DTC/Marketplace/B2B Commerce)
- Product catalog overview (departments, categories, product count)
- Sample product data (at least 2-3 products per department)
- Purchase facts for every product the run authors or revises: `sale_quantity`, `storage_handling`, `bundle_fulfilment` in each product record's `purchase_facts` frontmatter. An absent fact is unknown, never `not_applicable`; a single item is a known quantity of one; shelf-stable does not prove no handling constraint
- Target audience segments
- Competitive landscape
- Shipping and returns policies
- Brand voice (optional)
- Team record (`/.spec/shared/business/team/overview.md` — team culture, values; `write-content` prep halts without it)
- Privacy-context record (`/.spec/shared/business/legal/privacy-context.yaml` — territories, consent regions, governing law, Clarity on/off, source/confirmation)

---

### Phase 1r: Info Gathering Research
- **YAML:** `info-gathering-research`
- **Skill:** write-research-voc
- **Route:** `default`
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Gather verbatim customer quotes for the offer, audience and market before any copy is written

**Input:**
- `business_data_path`: `/.spec/shared/business/`
- Optional `refresh: true` when the operator asks for a refresh

**Handoff outputs:**
- `outputs.deliverable_dir`: run folder for the draft research file
- `outputs.business_paths: ["/.spec/shared/business/voc/research.md"]`

**Output:**
- `/.spec/shared/business/voc/research.md`: sourced quotes with a scope snapshot (format in the voc-mining library)

**Reuse and refresh:** The skill compares the saved file's scope (offer, audience, market) with the current business folder. The same scope reuses the file and writes nothing. A changed scope, or a refresh the operator asked for, rebuilds it.

**Empty result:** When no customer words are found, the file is saved with empty `entries` and every source tried with its reason. Writing then stops for the operator: `content-writing-prep` halts `NO_CUSTOMER_WORDS` unless its handoff carries `no_customer_words_approval`.

---

### Phase 1k: Keyword Research
- **YAML:** `keyword-research`
- **Skill:** arch-research-keywords
- **Route:** `ecommerce`
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Find the search phrases for each department and category and the homepage from real search data, before information architecture

**Input:**
- `business_data_path`: `/.spec/shared/business/`
- `serp_list`: `/.spec/shared/dataforseo/locations-<country>.json`
- `ads_list`: `/.spec/shared/dataforseo/locations-ads-<country>.json`
- Optional `language`: the operator's chosen search language code, passed to keyword research when one is given

**Handoff outputs:**
- `outputs.deliverable_dir`: `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml`: head terms per department and category for the store's area, the homepage term and page queries (no town phrases on this route)

**DataForSEO cost:** The skill calls the paid DataForSEO `keyword-ideas` and `search-volume` commands, so both DataForSEO names must be in the project `.env`. Every call carries `--max-cost` set to `max_cost_usd_per_call` in the skill settings ($1.00). A rerun reuses the saved answers in the run folder at $0. The execution log records the spend.

---

### Phase 1c: Competition Research
- **YAML:** `competition-research`
- **Skill:** arch-extract-competition-data
- **Route:** `ecommerce`
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Read who ranks on Google result pages 1 and 2 for each page's head term, with no place, before information architecture

**Input:**
- `phrases_path`: `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml` (from Phase 1k)

**Handoff outputs:**
- `outputs.deliverable_dir`: `/.spec/workspaces/[workspace]/deliverables/architecture/competition/`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/competition/report.yaml`: competitor hosts and paths per page head term and the skipped reads per page
- `/.spec/workspaces/[workspace]/deliverables/architecture/competition/reads/`: one file per search, results 1-20 as host and path

**Prerequisite:** The operator's Chrome is open, signed in to Google and connected to claude-in-chrome.

**Google reads:** The skill runs Google searches in the operator's Chrome one at a time, so they show in the operator's Google activity. Every head term is read with no place (no city reads on this route). A CAPTCHA stops searching. Saved reads stay, and the report lists the skipped reads per page. The operator starts the `targeted` route to reread only the skipped reads.

---

### Phase 2: Information Architecture
- **Skill:** arch-create-ia
- **Scope:** ECOMMERCE
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Design website structure — catalog taxonomy, commerce pages, buying guides, URL hierarchy, navigation

**Input:**
- Keyword phrases (`phrases_path`: keywords `phrases.yaml`)
- Competition report (`competition_report_path`: competition `report.yaml`)
- All files from `/.spec/shared/business/` (`business_data_path`)
- E-commerce model (B2C/DTC/Marketplace/B2B Commerce) from `facts/market.yaml`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/[project].md` — site tree (`ia_path`)
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/navigation.md` — navigation structure (`navigation_path`)
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml` — page plan (`page_plan_path`)
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/competitors.yaml` — competitor marks (`competitor_marks_path`)
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/suggestions.yaml` — title suggestions

**Subroutines:**
1. `detection/competitors` -- marks competitor hosts and paths from the competition report
2. `mapping/title-suggestions` -- suggests page titles from competitor titles
3. `detection/ecommerce-model` -- classifies B2C/DTC/Marketplace/B2B
4. `mapping/product-catalog` -- builds catalog taxonomy (departments -> categories -> products)
5. `mapping/commerce-pages` -- defines functional pages (cart, checkout, account)
6. `mapping/buying-guides` -- plans content-commerce pages (guides, comparisons)
7. `structure/url-design` -- URLs per the URL Rule in arch-create-ia `kit/contracts.md`
8. `output/site-tree-diagram` -- ASCII tree with e-commerce emojis

**Key Differences from National:**
- Product-first navigation (not solution-first)
- Catalog taxonomy architecture (departments -> categories -> subcategories)
- Commerce functional pages (cart, checkout, account, wishlist, order tracking)
- Content-commerce integration (buying guides link to products)
- Catalog depth lives in taxonomy, breadcrumbs and navigation, not the URL path (the URL Rule in arch-create-ia `kit/contracts.md`)
- Faceted navigation considerations for category pages
- Canonical URL strategy for product variants (color, size)

---

### Phase 2b: Wireframing (3 sub-phases)
- **Skill:** arch-create-wireframe (prep/finalize) + arch-template-build-batch (execution)
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Build section lists (names + order) and page briefs per template type from counted competition evidence

**Sub-phases:** `wireframing-prep` (2b-p, route `prep`: evidence, route facts, one unit input per usable read, manifest and batch assignments by script) → `wireframing` (2b-b, arch-template-build-batch, parallelizable: one topic card per read) → `wireframing-finalize` (2b-f, route `finalize`: pools the cards into stems, writes stem lists and briefs by script, runs the traceability gate).

**Input:**
- IA site tree (`ia_path`), navigation (`navigation_path`), page plan (`page_plan_path`) and competitor marks (`competitor_marks_path`)
- Competition report (`competition_report_path`)
- All files from `/.spec/shared/business/` (`business_data_path`)
- Business type and scope

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/evidence/[project]/` — evidence, route facts and topic cards (`evidence_path`)
- `/.spec/workspaces/[workspace]/deliverables/architecture/wireframes/[project]/` — stem lists `[stem].md` and briefs under `briefs/` (`wireframes_path`)

---

### Phase 2c: SEO Planning
- **Skill:** test-audit-technical-seo
- **Scope:** planning
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Generate SEO meta tags, product schema recommendations, and category page SEO strategy

**Input:**
- IA deliverable (page inventory, target keywords, template types)
- Business name and model from `/.spec/shared/business/business/`
- Product catalog structure from `/.spec/shared/business/products/`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md`
- `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md`

**Subroutines:**
1. `planning/ecommerce-schema-recommendation` -- Product, Offer, AggregateOffer, ItemList, BreadcrumbList, FAQPage schema
2. `planning/ecommerce-meta-tag-generation` -- title tags and meta descriptions for e-commerce page types

**Generates:**
- Title tags for all pages
- Meta descriptions for all pages (150-160 characters)
- JSON-LD schema templates: Product, Offer, AggregateOffer, ItemList, BreadcrumbList, Organization, FAQPage
- Product variant canonical strategy (self-referential vs parameterized)
- Category page pagination strategy (view-all canonical or load-more)
- Implementation notes for developer

---

### Phase 4: Content Writing
- **Skill:** write-content (prep/finalize) + write-batch (execution)
- **Scope:** ECOMMERCE
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Write copy for all pages — product pages, category pages, buying guides, comparisons, commerce functional, core pages

**Sub-phases:** `content-writing-prep` (route `prep`, unit specs + batch assignments) → `content-writing` (write-batch, parallelizable) → `content-writing-finalize` (route `finalize`, manifest sync) → `content-writing-review` (write-review-copy, route `website`, reviews the finished pages against the writer brief and fixes concrete defects in place).

**Input:**
- IA deliverable (keywords, page list, catalog taxonomy)
- User files (business info, products, customers)
- Customer quotes at `/.spec/shared/business/voc/research.md` (from `info-gathering-research`)
- SEO meta mapping from Phase 2c

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/[page-name].md`

**Unit types for e-commerce:**
- `product-page` -- product descriptions, specs, features
- `category-page` -- category descriptions (unique per category)
- `buying-guide` -- "Best X for Y" content-commerce pages
- `comparison-page` -- "[Product A] vs [Product B]" comparisons
- `commerce-functional` -- micro-copy for cart, checkout, account
- `core-homepage` -- homepage content
- `core-about` / `core-contact` -- standard pages
- `legal-page` -- privacy, terms, shipping, returns

**E-Commerce Content Notes:**
- Product descriptions must be unique per product (no duplicate manufacturer copy)
- Category pages need original editorial introductions (not just product grids)
- Buying guides must naturally link to relevant product pages (content-commerce integration)
- Commerce micro-copy (cart, checkout) must be concise and trust-building
- Legal pages (shipping, returns) sourced from `/.spec/shared/business/policies/`

---

### Phase 4d: Design System
- **Skill:** design-create-design-system
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Create comprehensive Tailwind CSS design system with token architecture

**Input:**
- Brand assets from `/.spec/shared/business/brand/`
- Business type/industry for appropriate visual tone

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/design/systems/[project]/design-system.md`
- `/.spec/workspaces/[workspace]/deliverables/design/systems/[project]/tokens.yaml`

---

### Phase 4e: Mockups (3 sub-phases)
- **Skill:** design-create-mockup (prep/finalize) + design-variant-batch (execution)
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Generate 3 diverse homepage variant mockups for client choice

**Sub-phases:** `mockups-prep` (route `variant-planner`, variant brief planner) → `mockups` (design-variant-batch, parallelizable, one worker per variant) → `mockups-finalize` (route `variant-finalize`, variant assembler).

**Input:**
- Design system tokens
- Written content from Phase 4
- Brand assets (logo, product photography)
- Client direction (`client_direction`, hard requirements plus softer guidance; "explore freely" is valid)

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/`
  - `variant-01-[style].html` through `variant-03-[style].html`
  - `_variant-notes.md` (comparison table)
  - `_mockup-notes.md`

**Deployment:**
- Client preview and annotation happen in the `lens-client-review` phase via the partner mockup host (Lens); variants are not deployed separately for preview

**Re-run note:** `design-create-mockup` now appears in three phases of this blueprint (`mockups-prep`, `mockups-finalize`, `mockups-refine`). Any re-run of this phase while a checkpoint gate is pending (for example after a variant-set rejection) must carry an explicit `phase` + `scope` discriminator (`mockups-prep`/`mockups-finalize`) in the handoff — a duplicate-skill spawn without a `phase` (or `scope`) discriminator is blocked with `checkpoint-ambiguous`.

---

### Phase 4e-v: Mockup Content Verify
- **Skill:** test-verify
- **Type:** verification
- **Checkpoint:** No
- **Purpose:** Verify every writer paragraph appears in the produced mockup HTML before design audit.

**Subroutines:**
- `verify/mockup-content-coverage`

---

### Phase 4e-r: Lens Client Review
- **Skill:** dev-lens-connector
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Publish the audited variant set, or `final.html` after round 1 with a recorded pick, to the partner mockup host (Lens) for client annotation, and carry the client's decisions back into the walk

**Subroutines (ordered):**
- `connectors/doctor`
- `connectors/provision`
- `connectors/publish`

**Input:**
- `variants_dir`: audited variants directory, or the directory holding `final.html` after round 1 with a recorded pick
- `deliverable_dir`: the mockups deliverable directory (owns `_lens-review/` round state)
- Partner identity at `.spec/shared/infrastructure/partner.yaml` (doctor halts `MISSING_PARTNER_IDENTITY` without it)
- `gallery_presentation`: object whose `brand_tokens` hold six values — `accent`, `on_accent`, `background`, `surface`, `text`, `font_family` — resolved by the handoff writer from the project's design-system `tokens.yaml`, each value's source token path written to the execution log; `font_delivery` carries the design system's recorded font note (`{assets_root, fonts[]}`) whenever `font_family` names a non-system family

**Output:**
- Shareable client review link (reported to the operator)
- `_lens-review/round-NNN/publish.json` round state

**Checkpoint contract:** The checkpoint presents the review link and waits. The operator relays (a) the client's chosen variant in plain words, (b) keep-these for several variants, and (c) edits-done. The orchestrator resolves the relayed pick against the active round's `_lens-review/round-NNN/publish.json` set — the published path and hash — and refuses the relay when it names anything else; a resolvable pick is recorded with `select-mockup.ts` (see Selection machine below). A failed `pull` later keeps the recorded pick — the selection fields are independent of pull state. The orchestrator then dispatches `dev-lens-connector` to `lens-client-review` with `route: pull` on the handoff — a same-phase dispatch, legal while this gate is pending — which copies the annotation snapshot to `_lens-review/round-NNN/annotations.json` and reports that path. When the operator relays a presentation restyle, the orchestrator dispatches `dev-lens-connector` to `lens-client-review` with `route: restyle` on the handoff — a same-phase dispatch, legal while this gate is pending — which repaints the active round's gallery in place and reports the recorded review link. On a one-pick relay, the checkpoint resolves and `mockups-refine` spawns with `chosen_variant_path` (the recorded selection's `selected_artifact_path` when a pick is recorded, `final.html` only when the active round published it) and `annotations_path` (pull's reported path). On a keep-these relay, follow `.claude/workflow/protocols/kept-variants-round.md` while this checkpoint waits instead of spawning refine. At relay, retain the resolved published path, SHA-256 hash, and publish round alongside the saved pick. Before dispatch, re-read the selection record and require both `selected_artifact_path` and `selected_artifact_hash` to equal that relay-time path and hash. Use the whole annotation snapshot pulled for the same publish round. If either selection field or the snapshot round differs, refuse dispatch until the matching selection and snapshot are established. Derive `chosen_variant_path` from that verified record when a pick is recorded, or `final.html` only when the active round published it; the round number does not decide it. Refuse any differing caller-supplied value.

**Selection machine:** A recorded pick lives on the workspace `orchestrator/state.md` frontmatter as `selected_artifact_path`, `selected_artifact_hash`, and `selection_log[]`. `.claude/workflow/scripts/select-mockup.ts` is the single writer of those keys — the Write/Edit guard refuses every other caller — and the mockup count is whatever the variant plan declared (default 3). The operator states the pick in plain words; the orchestrator resolves it against the published set and runs `bun .claude/workflow/scripts/select-mockup.ts select <artifact-path>... --words "<verbatim>" [--variants-dir <dir>]` for one planned variant or operator-made file under the mockups dir, or several distinct planned variants to keep them (the rest retire to `retired_designs`, the operator's words are logged, and no pick is recorded; a repeated or unplanned path is refused by name and changes nothing), or `select-mockup.ts import <outside-path> --source-root <dir> --words "<verbatim>"` for a design living elsewhere (it stages the file plus its local dependency closure into `imported/<slug>-<hash8>/` first). Downstream phases read the active set (`_shared/scripts/active-set.ts`), never a directory census: no selection means the live set (the declared plan minus `retired_designs`), a selection means only the selected artifact. Blueprint re-entry clears all three selection fields and `retired_designs`.

**Loop re-entry:** A loop round re-enters this whole phase — doctor and provision are idempotent. On re-entry, publish `final.html` with a recorded pick or the live variants without one. Never hand-pick individual subroutines on re-entry.

**Dependency:** `connectors/publish` halts typed with `UPLOAD_COMMAND_UNAVAILABLE` until the Lens upload command ships; there is no fallback transport. The phase is wired structurally now; a live publish walk is gated on that command.

---

### Phase 4e-f: Mockups Refine
- **Skill:** design-create-mockup (`phases/whole-skill-mockup-refine`)
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Apply the client's Lens annotations to the chosen variant, producing the `final.html` canon plus the content edits the writer syncs into the writer deliverable

**Input:**
- `chosen_variant_path`: the recorded selection's `selected_artifact_path` when a pick is recorded (including after kept rounds), or `final.html` only when the active round published it; the round number does not decide it
- `annotations_path`: the pulled Lens annotation snapshot reported by `connectors/pull`
- `content_path`, `design_system_path`, `output_path`: today's mockup content/design-system/output paths

**Handoff requirements (both mandatory):** `design-create-mockup` appears in two phases of this blueprint, so the spawn must carry an explicit `phase: mockups-refine` discriminator — without it a gated spawn is blocked with `checkpoint-ambiguous`. And because the skill is a batching parallelizable skill, the handoff must carry `options.parallel_override` with non-empty `reason`, `authorized_by`, and `applies_to_round` — without it the spawn is blocked with `PARALLEL_EXECUTION_MANDATE_VIOLATION`; with it the spawn is allowed with a `parallel-mandate-override` NOTICE. Accepted handoff shape:

```json
{
  "skill": "design-create-mockup",
  "phase": "mockups-refine",
  "inputs": {
    "chosen_variant_path": ".spec/website/mockups/example-project/variant-2.html",
    "annotations_path": ".spec/website/mockups/example-project/_lens-review/round-001/annotations.json"
  },
  "options": {
    "parallel_override": {
      "reason": "Single-unit refine of the client-chosen variant; batching does not apply to a one-file refine round",
      "authorized_by": "operator",
      "applies_to_round": "round-001"
    }
  }
}
```

**Output:**
- `final.html` written into the directory of `chosen_variant_path` — the exact path downstream phases consume
- Content edits recorded for the writer sync below
- One appended round block in `_applied-annotations.json` beside `final.html`

**Writer sync:** When the new round block has `applied_content` entries, the orchestrator dispatches `write-content` once per writer page those entries name, with `mode: direct`, `route: apply-change` and `phase: content-writing-finalize` on the handoff — an earlier-phase dispatch, legal while this gate is pending. `inputs.content_path` is the writer page, `inputs.applied_annotations_path` is the `_applied-annotations.json` beside `final.html`, and `outputs.deliverable_dir` is the writer pages directory. The writer applies each entry's `replacements` and wraps approved literals in the approved marker. Refine never writes the writer page.

**Verification:** After refine returns, and after the writer sync when it ran, the orchestrator runs `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <refine handoff path>`, which pairs `final.html` with the writer pages. A non-zero exit is `HALT: REFINE_COVERAGE_FAILURE` before the checkpoint. No separate verification phase follows.

**Checkpoint contract (the loop decision point):** Before either exit, the orchestrator closes the round's handled comments: it shows one list with each id, comment excerpt and edit proof or operator reason, then collects one confirmation for that list. Dispatch `dev-lens-connector` to `lens-client-review` with `route: resolve`, `annotations_path`, `applied_annotations_path` for edit proofs, `content_dir` (refine's `content_path`), any `operator_closures`, `resolve_confirmed: true` and `confirmed_ids` covering the entire approved list. This earlier-phase dispatch is legal while the gate is pending. Resolve reads the round's annotations snapshot, so it runs before any republish. Only then does the operator either send the walk backward to `lens-client-review` for another round (state-machine-sanctioned return to previous phase) or approve the refined canon and advance to `design-components`. The loop exits only here, on operator say-so; a client-confirmation republish is an ordinary loop round whose refine pass records `already_applied` only for comments an earlier round applied as they stand, sending every other known comment to the operator.

---

### Phase 4f: Design Components
- **Skill:** design-create-components
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Extract reusable component library from client-chosen variant

**Input:**
- Chosen variant HTML (client picks from Phase 4e)
- Design system tokens
- Content object
- Page list from IA

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/design/components/[project]/`
  - `_component-library.html`
  - `_component-map.json`

---

### Phase 4g: Composition Maps (3 sub-phases)
- **Skill:** design-create-compositions (prep/finalize) + design-compose-batch (execution)
- **Type:** artifact
- **Checkpoint:** No
- **Parallelizable:** Yes (execution, up to 5 agents)
- **Purpose:** Generate per-page composition JSON that maps written content to design components

**Sub-phases:** `composition-maps-prep` (route `prep`, page planner) → `composition-maps` (design-compose-batch) → `composition-maps-finalize` (route `finalize`, composition validator).

**Input:**
- Component library from Phase 4f (`_component-library.html`, `_component-map.json`)
- Written content from Phase 4
- IA deliverable (page list, template types)
- Design system tokens

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/`
  - One composition JSON per page (maps content blocks to components)
  - `_composition-notes.md`

**Notes:**
- Each composition specifies which component renders each content block, with layout order and responsive hints
- Parallelizable: independent pages can be composed simultaneously by up to 5 agents

---

### Phase 4h: Analytics Configuration
- **Skill:** arch-create-analytics-config
- **Scope:** plan
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Generate analytics tracking configuration (GTM, GA4, Clarity)

**Input:**
- Business goals from `/.spec/shared/business/goals/conversion.md` and `/.spec/shared/business/goals/metrics.md`
- Page inventory from IA (routes, template types)
- Commerce funnel stages (browse -> add-to-cart -> checkout -> purchase)
- Privacy consent scope and Clarity choice from `/.spec/shared/business/legal/privacy-context.yaml`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/gtm-desired-state.json`
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/implementation-guide.md`

**E-commerce-specific tracking:**
- Storefront funnel events (add-to-cart, checkout steps, product views, category browsing, revenue, cart abandonment, promo codes, internal search) have no framework builder; they become a dated open item naming no established owner, closed only by an operator-approved storefront event build.

---

### Phase 5: Development
- **Skill:** dev-build-astro (prep/finalize/component-build) + dev-assemble-batch
- **Type:** log
- **Checkpoint:** No
- **Purpose:** Build actual website from component library + composition maps

**Sub-phase YAML names:** `development-data-extraction-prep` → `development-data-extraction` (zero-unit manifest close) ∥ `development-component-build` → `development-data-extraction-finalize` → `development-foundation-verify` → `development-page-assembly-prep` → `development-page-assembly` (dev-assemble-batch) → `development-page-assembly-finalize` → `development-forms-declaration` → `development-build-verify` → `development-render-verify`.

**Input:**
- Component library from Phase 4f (authoritative for individual component internals)
- Composition maps from Phase 4g — authoritative for section order, backgrounds, decorations per page
- Design system tokens
- Written content
- Media assets
- SEO meta mapping from Phase 2c
- Schema recommendations from Phase 2c
- Analytics config from Phase 4h
- Composition maps from Phase 4g

**Sub-phases (DAG):**
```
5.0 Config/foundation (static-first default)
 │
 ▼
5.1a Schema definition (template-type collections only; CUSTOM pages use plain JSON)
 │
 ├──────────────────┐
 ▼                  ▼
5.1b Data         5.2 Component
 extraction        build
 │                  │
 ├──────────────────┘
 ▼ (barrier)
5.3 Assemble source pages
 │
 ▼
5.4 Declare forms, build and verify the rendered site
```

5.1b runs `prep/shared-data-prepass` before `prep/derive-page-data`. Follow the [website cohort close](../../../workflow/orchestrator/parallel.md#forkjoin-with-parallel-with) after component build. Inside `development-data-extraction-finalize`, `phases/site-media-publish` runs the media publisher (`site-media-publisher.ts publish`) after `phases/media-asset-integration` and before `phases/image-prop-wiring`.

**Output:**
- Website built by `development-build-verify` in the project folder
- Change log

**Developer implements:**
- Title tags and meta descriptions from meta-mapping.md
- JSON-LD schema markup from schema-recommendations.md (Product, Offer, ItemList, BreadcrumbList)
- Product variant canonical tags per schema-recommendations.md
- Category page pagination handling
- Faceted navigation with noindex/canonical strategy
- robots.txt and sitemap.xml (product pages included)
- GTM container script via `analytics/apply-config` subroutine
- dataLayer events per implementation-guide.md (enhanced e-commerce)
- CSP policy compiled from analytics-config.yaml security.csp_contributions plus forms/fonts/embeds, written pre-build to public/_headers

---

### Phase 5a: SEO Validation
- **Skill:** test-audit-technical-seo
- **Scope:** validation
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Audit built site and verify SEO implementation including product schema and e-commerce specifics

**Input:**
- Built website (URL or codebase path)
- Prior meta mapping from Phase 2c
- Schema recommendations from Phase 2c

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/testing/seo-audits/[YYYY-MM-DD]-[project].md`
- `/.spec/workspaces/[workspace]/deliverables/testing/seo-audits/[YYYY-MM-DD]-[project]-meta-mapping.md`

**Subroutines:**
1. `validation/crawling-analysis` -- robots.txt, sitemap, canonicals
2. `validation/security-audit` -- HTTPS, headers, status codes
3. `validation/ecommerce-seo-validation` -- product schema, canonical variants, pagination, faceted nav

**Validates:**
- robots.txt configuration (block faceted nav parameters if applicable)
- XML sitemap presence and validity (product pages, category pages included)
- Canonical tag implementation (self-referential + variant strategy)
- Title/description implementation matches plan
- Schema markup presence and validity (Product, Offer, AggregateOffer, ItemList, BreadcrumbList)
- Product variant canonical handling (color/size parameters)
- Category page pagination (view-all canonical or JavaScript load-more)
- Faceted navigation SEO (noindex or canonical consolidation)
- HTTPS and security headers
- Mobile-first readiness
- Core Web Vitals baseline (LCP for product images)

**Verdict:** Must pass (no Critical findings) before deployment.

---

### Phase 6-prep: Deployment Prep
- **Skill:** dev-cf-workers-deploy
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Emit preview-safe Cloudflare Workers deploy config, then pause for the operator to push the repository

**Actions:**
1. Skill writes `wrangler.jsonc` with Workers static assets config only
2. Skill writes `.spec/workspaces/[workspace]/infrastructure/deploy.yaml`
3. Operator reviews the generated config and pushes the repository to GitHub

**Hard gate:** Operator confirms the repo push before deployment bring-up.

### Phase 6-bringup: Deployment Bring-Up
- **Skill:** dev-cf-workers-deploy
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Establish the Worker, wire Workers Builds, poll the first build, and verify `workers.dev`

**Actions:**
1. Skill validates env, registry, deploy config, and Wrangler version
2. Skill runs `wrangler deploy` with explicit Cloudflare env
3. Skill connects the pushed GitHub repository to Workers Builds
4. Skill triggers and polls the first production build
5. Skill verifies the `workers.dev` preview URL

**Output:** `website_url` for Analytics Apply is the verified `workers.dev` URL.

### Phase 6-go-live: Deployment Go-Live
- **Skill:** dev-cf-workers-deploy
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Operator-invoked custom-domain cutover after the config-sync durability model is settled

**Actions:**
1. Skill previews DNS and custom-domain actions
2. Operator confirms cutover intent
3. Skill attaches Worker custom domains, creates the canonical redirect, and verifies the canonical host

**Hard gate:** Go-live is blocked until the config-sync smoke chooses the durability model.

When `emdash-cms` is selected, run the on-demand `go-live-checks` route right after `deployment-go-live` and before `seo-audit-offer`, and `client-acceptance` after the client gets access.

When `shopify-launch` is selected, run the `## Launch matrix` and `## Handover checks` from `.claude/extensions/shopify-launch/extension.md` before Action 2, show their results immediately before the operator is asked to confirm cutover intent, and do not ask for that confirmation while the matrix is not ready. Ask only when the current matrix is ready and every pre-cutover handover check passes; the checks that need the client domain or the final owner run after Action 3, and sales stay closed until they pass.

---

### Phase 6a: Analytics Apply (2 sub-phases)

- **Skill:** arch-create-analytics-config
- **Type:** artifact
- **Purpose:** Configure the client's existing GTM container and GA4 property via Google APIs and publish the container

**Input (shared across sub-phases):**
- `project_slug` from project context
- `website_url` (verified `workers.dev` URL produced by `deployment-bringup`)
- `mode: apply` (must be set explicitly in handoff `inputs.mode`)
- `analytics_config_path` from Phase 4h (re-uses existing desired state)
- `deliverable_dir` from Phase 4h (writes `outputs.json` alongside existing files)

#### Phase 6a: Preflight
- **YAML:** `analytics-apply-preflight`
- **Scope:** `preflight`
- **Verification:** Deliverable verification only
- **Checkpoint:** No
- **Purpose:** Record the apply/decline election (bound to apply) and, on apply, check the `.env` OAuth keys, the integrations file and analytics-config.yaml, then sign in read-only to find the GTM container and GA4 web stream before any change

The phase binds `inputs.analytics_election: apply`, so the Google API path is the default: the operator only adds `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` and `GOOGLE_OAUTH_REFRESH_TOKEN` to the project-root `.env` (setup: `.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md`). Preflight checks them and signs in read-only to find the GTM container and GA4 web stream. The orchestrator sets `analytics_election: decline` only when the operator asks for the JSON container import for this run, or when the analytics config uses `container.type: ga4-direct` (the API arm configures GTM containers only and halts `APPLY_NEEDS_GTM_CONTAINER`).

#### Phase 6b: Execute
- **YAML:** `analytics-apply-execute`
- **Scope:** `execute`
- **Verification:** Deliverable verification with automatic continuation
- **Checkpoint:** No
- **Purpose:** Execute the branch recorded in `analytics-apply-branch.json`: an `apply-elected` decision configures the client's existing GTM container and GA4 property via Google APIs and publishes the container, a `declined` decision writes the console import with zero API calls

**Output:**
- `decision: apply-elected` → `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/outputs.json` (real resource IDs and the live readback) and `gtm-container-import.json` (the file that was applied)
- `decision: declined` → `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/gtm-container-import.json` (manual console import)
- Updated `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/api-log.md`

**What the skill does in execute mode:**
- Runs `apply/execute-run` on the branch recorded in `analytics-apply-branch.json`

---

## Skill Assignments

| Phase | Skill | Type | Output |
|-------|-------|------|--------|
| 0 | (manual) | system | /.spec/shared/business/ structure |
| 1 | (manual) | system | Operator-supplied or agent-filled files |
| 1r | write-research-voc | artifact | /.spec/shared/business/voc/research.md |
| 1k | arch-research-keywords | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml |
| 1c | arch-extract-competition-data | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/competition/report.yaml |
| 2 | arch-create-ia | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/ia/ |
| 2b-p | arch-create-wireframe (prep) | artifact | Evidence, unit inputs + batch assignments |
| 2b-b | arch-template-build-batch (execution) | artifact | Topic cards per read |
| 2b-f | arch-create-wireframe (finalize) | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/wireframes/ |
| 2c | test-audit-technical-seo (planning) | artifact | /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/ |
| 4 | write-content (prep) | artifact | Content plan + batch assignments |
| 4b | write-batch (execution) | artifact | /.spec/workspaces/[workspace]/deliverables/writing/pages/ |
| 4b-f | write-content (finalize) | artifact | Manifest sync |
| 4b-r | write-review-copy (website) | log | Pages edited in place + edit log |
| 4b-v | test-verify | log | /.spec/workspaces/[workspace]/logs/ |
| 4d | design-create-design-system | artifact | /.spec/workspaces/[workspace]/deliverables/design/ |
| 4d-audit | test-audit-design-impeccable | artifact | /.spec/workspaces/[workspace]/deliverables/testing/impeccable/ |
| 4e | design-create-mockup | artifact | /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/ |
| 4e-v | test-verify | log | /.spec/workspaces/[workspace]/logs/ |
| 4e-audit | test-audit-design-impeccable | artifact | /.spec/workspaces/[workspace]/deliverables/testing/impeccable/ |
| 4e-r | dev-lens-connector | artifact | /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/_lens-review/ |
| 4e-f | design-create-mockup (refine) | artifact | final.html + _applied-annotations.json beside the chosen variant |
| 4f | design-create-components | artifact | /.spec/workspaces/[workspace]/deliverables/design/components/ |
| 4f-audit | test-audit-design-impeccable | artifact | /.spec/workspaces/[workspace]/deliverables/testing/impeccable/ |
| 4g | design-create-compositions (prep/finalize) + design-compose-batch | artifact | /.spec/workspaces/[workspace]/deliverables/design/compositions/ |
| 4g-audit | test-audit-design-impeccable | artifact | /.spec/workspaces/[workspace]/deliverables/testing/impeccable/ |
| 4h | arch-create-analytics-config (plan) | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/ |
| 5 | dev-build-astro (prep/finalize/component-build) + dev-assemble-batch | log | Project folder |
| 5a | test-audit-technical-seo (validation) | artifact | /.spec/workspaces/[workspace]/deliverables/testing/seo-audits/ |
| 6-prep | dev-cf-workers-deploy (prep) | artifact | Deploy config + preview-safe wrangler.jsonc |
| 6-bringup | dev-cf-workers-deploy (bring_up) | log | Verified workers.dev URL |
| 6a | arch-create-analytics-config (apply)  | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/ |
| 6-go-live | dev-cf-workers-deploy (go_live) | log | Custom-domain cutover evidence |
| 6e | dev-index-urls | log | indexing acceptance report + execution log |

## Handoffs

### Phase 1 → Phase 1r (Info Gathering Research)
**Context to pass:**
- `business_data_path`: `/.spec/shared/business/`
- `outputs.deliverable_dir` for the draft and `outputs.business_paths: ["/.spec/shared/business/voc/research.md"]`

**Validation criteria:**
- `/.spec/shared/business/business/info.md` exists

**Failure action:** block

### Phase 1r → Phase 1k (Keyword Research)
**Context to pass:**
- `business_data_path`: `/.spec/shared/business/`
- `serp_list` and `ads_list`: the saved lists in `/.spec/shared/dataforseo/`
- `outputs.deliverable_dir`: `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/`

**Validation criteria:**
- `/.spec/shared/business/business/info.md` exists
- `/.spec/shared/dataforseo/locations-<country>.json` and `locations-ads-<country>.json` exist

**Failure action:** block

### Phase 1k → Phase 1c (Competition Research)
**Context to pass:**
- `phrases_path`: `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml` (head terms that feed the reads)
- `outputs.deliverable_dir`: `/.spec/workspaces/[workspace]/deliverables/architecture/competition/`

**Validation criteria:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml` exists

**Failure action:** block

### Phase 1c → Phase 2
**Context to pass:**
- Competition report at `/.spec/workspaces/[workspace]/deliverables/architecture/competition/report.yaml` (`competition_report_path`)
- Search phrases at `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml`
- Customer quotes at `/.spec/shared/business/voc/research.md`
- Business name and model (B2C/DTC/Marketplace/B2B Commerce)
- Product catalog overview (departments, categories, product count)
- Sample product data
- Customer segments and buyer personas
- Goals and KPIs (revenue, AOV, conversion rate)

**Validation criteria:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml` exists
- `/.spec/workspaces/[workspace]/deliverables/architecture/competition/report.yaml` exists
- `/.spec/shared/business/business/info.md` exists and has e-commerce model
- `/.spec/shared/business/products/catalog-overview.md` exists with at least one department
- At least one sample product defined in `/.spec/shared/business/products/sample-products/`
- Goals defined

**Failure action:** block

### Phase 2 → Phase 2b-p → Phase 2b-b → Phase 2b-f (Wireframing)
**Context to pass:**
- IA site tree (`ia_path`), navigation (`navigation_path`), page plan (`page_plan_path`) and competitor marks (`competitor_marks_path`)
- Competition report (`competition_report_path`)
- Business folder (`business_data_path`), business type and scope
- Evidence dir (`evidence_path`) and wireframes dir (`output_path`)
- `wireframing` runs the batch assignments from `wireframing-prep`. `wireframing-finalize` runs once after every batch completes

**Skill:** `arch-create-wireframe` (prep/finalize) + `arch-template-build-batch` (execution) — produces stem lists (names + order) and page briefs per template type.

**Validation criteria:**
- `ia/[project].md` exists
- `ia/navigation.md` exists

**Failure action:** retry

### Phase 2b-f → Phase 2c (SEO Planning)
**Context to pass:**
- Complete IA structure (`ia/[project].md`)
- Page inventory with target keywords
- Catalog taxonomy (departments, categories, product URLs)
- Business name and model

**Validation criteria:**
- `ia/[project].md` exists
- Target keywords assigned to all pages
- Catalog taxonomy defined with URL patterns
- Wireframe files exist for each non-homepage template type

**Failure action:** retry

### Phase 2c → Phase 4 (Content Writing)
**Context to pass:**
- Complete IA structure (`ia/[project].md`)
- Navigation structure (`ia/navigation.md`)
- Wireframe deliverables (`wireframes_path`) — canonical section names and order per template type
- Template type list with page assignments
- SEO meta mapping (for keyword alignment)
- Schema recommendations (for structured data context)
- Product data from `/.spec/shared/business/products/`

**Validation criteria:**
- `ia/[project].md` exists
- `ia/navigation.md` exists
- wireframes directory exists with section-list files
- All pages have template assignments
- meta-mapping.md exists from Phase 2c
- schema-recommendations.md exists from Phase 2c

**Failure action:** retry

### Phase 4b-f → Phase 4b-r (Copy Review) → Phase 4b-v
**Context to pass:**
- `content-writing-review` gets the finalize handoff as `previous_phase_handoff_path` and the writer brief as `writer_brief_path`

**Failure action:** retry

### Phase 4b-v → Phase 4d (Design System)
**Context to pass:**
- All page content files
- Content-writing verification output
- Brand assets location
- Business model/industry
- E-commerce visual requirements (product grid density, trust signals)

**Validation criteria:**
- Content exists for every page in IA
- Keywords assigned match IA

**Failure action:** retry

### Phase 4d → Phase 4e (Mockups)
**Context to pass:**
- Design system tokens
- Written content location
- Product photography / sample product images

**Validation criteria:**
- design-system.md exists
- tokens.yaml exists

**Failure action:** retry

### Phase 4e → mockups-content-verify → mockups-impeccable-audit → Phase 4e-r (Lens Client Review)
**Context to pass:**
- `variants_dir`: audited variants directory from Phase 4e
- `deliverable_dir`: the mockups deliverable directory
- `phase_handoff_path`: the `mockups-prep` handoff (design-create-mockup prep)

**Validation criteria:**
- At least one variant HTML exists
- Mockup content coverage passed
- Mockup impeccable audit passed
- Partner identity exists at `.spec/shared/infrastructure/partner.yaml`

**Failure action:** retry

### Phase 4e-r → Phase 4e-f (Mockups Refine)
**Context to pass:**
- `chosen_variant_path`: the recorded selection's `selected_artifact_path` when a pick is recorded (including after kept rounds), or `final.html` only when the active round published it; the round number does not decide it
- `annotations_path`: the snapshot path reported by `connectors/pull`
- `content_path`, `design_system_path`, `output_path`
- Explicit `phase: mockups-refine` discriminator
- `options.parallel_override` with non-empty `reason`, `authorized_by`, `applies_to_round`

**Validation criteria:**
- Annotation snapshot exists at `annotations_path`
- Chosen variant HTML exists at `chosen_variant_path`
- Handoff carries the `phase` discriminator (else blocked `checkpoint-ambiguous`)
- Handoff carries `options.parallel_override` (else blocked `PARALLEL_EXECUTION_MANDATE_VIOLATION`)

**Failure action:** retry

### Phase 4e-f → Phase 4f (Design Components)
**Context to pass:**
- Chosen variant HTML path (`final.html`, the operator-approved refined canon from Phase 4e-f)
- Design system tokens
- Content object
- Page list from IA

**Validation criteria:**
- `final.html` exists at the `chosen_variant_path` the blueprint consumes
- Refine checkpoint approved (operator approval given; batch resolve dispatched)
- tokens.yaml exists

**Failure action:** retry

### Phase 4f → Phase 4g (Composition Maps)
**Context to pass:**
- Component library (`_component-library.html`, `_component-map.json`)
- Written content from Phase 4
- IA deliverable (page list, template types)
- Design system tokens

**Validation criteria:**
- Component library files exist and the component audit passed
- `_component-library.html` exists
- `_component-map.json` exists
- Content exists for every page in IA

**Failure action:** retry

### Phase 4g → Phase 4h (Analytics Configuration)
**Context to pass:**
- Business goals from `/.spec/shared/business/goals/conversion.md` and `/.spec/shared/business/goals/metrics.md`
- Page inventory from IA (routes, template types)
- Commerce funnel stages (browse, add-to-cart, checkout, purchase)

**Validation criteria:**
- Composition maps generated
- Goals defined in `/.spec/shared/business/goals/`

**Failure action:** retry

### Phase 4h → Phase 5 (Development)
**Context to pass:**
- Component library HTML and map
- Composition maps from Phase 4g
- `meta_mapping_path`: `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md`
- `schema_recommendations_path`: `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md`
- Design system tokens
- Content files
- Asset manifest
- SEO meta mapping from Phase 2c
- Schema recommendations from Phase 2c via `schema_recommendations_path`
- Analytics config path

**Validation criteria:**
- Mockup exists for each template type
- All mockups use design system tokens
- Content integrated (no lorem ipsum)
- Composition maps exist for all pages
- All Phase 2c outputs accessible, including schema-recommendations.md via `schema_recommendations_path`
- analytics-config.yaml exists

**Failure action:** retry

### Phase 5 → Phase 5a (SEO Validation)
**Context to pass:**
- Built website URL or codebase path
- Prior meta mapping from Phase 2c
- Schema recommendations from Phase 2c
- Analytics config path

**Validation criteria:**
- Website is built and accessible
- All templates implemented
- Phase 2c outputs accessible
- analytics-config.yaml exists

**Failure action:** retry

### Phase 5a → Phase 6-prep (Deployment Prep)
**Context to pass:**
- Built website location (codebase path)
- Deployment instructions (hosting platform)
- Business name (for deployment confirmation)

**Validation criteria:**
- SEO audit passed (no Critical findings)
- All pages implemented and accessible locally

**Failure action:** block

### Phase 6-bringup → Phase 6a (Analytics Apply)
**Context to pass:**
- `project_slug` from project context
- `website_url` (verified `workers.dev` URL from `deployment-bringup`)
- `inputs.mode: apply` (explicit — required because the skill defaults to plan mode)
- `analytics_config_path`: `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`
- `deliverable_dir`: `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/`

**Validation criteria:**
- User confirmed website is live at production URL
- The bound `analytics_election: apply` requires `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` and `GOOGLE_OAUTH_REFRESH_TOKEN` in `.env` and a passing read-only access check. A `decline` election (JSON container import) runs without OAuth
- Integrations file exists: `/.spec/shared/business/integrations/google-analytics.yaml` with `gtm.container_public_id`, `ga4.measurement_id`, and `ga4.property_id` (written at info-gathering)
- `analytics-config.yaml` exists from Phase 4h

**Failure action:** block on missing integrations/config or elected API apply without credentials. Allow explicitly declined runs

Before dispatching `url-indexing-quote`, ask the operator to choose `prime`, `monkey` or `none` and pass the choice as `indexer`. Both the completed audit via `seo-audit-call` and the declined audit via `seo-audit-offer` pass the production `canonical_domain` from `deployment-go-live` and any `sitemap_url` override to the quote. The checkpoint approves the resulting quote.

## User Checkpoints

1. **After Phase 1 (Info Gathering):** Confirm all business and product info provided
2. **After Phase 2 (IA):** Approve on one screen: keyword groups, page list (catalog taxonomy, commerce pages, buying guides, navigation), every merge with its reason, title suggestions, and geo pages (none outside local, so no area fact list)
3. **After Phase 4e-r (Lens Client Review):** Relay the client's chosen variant and edits-done; the orchestrator then pulls the annotation snapshot
4. **After Phase 4e-f (Mockups Refine):** Loop back to Lens Client Review for another round, or approve the refined canon (one batch confirmation resolves the annotations)
5. **After Phase 6-prep (Deployment Prep):** Push the prepared repository and confirm it is ready for Workers bring-up
6. **After Phase 6c (SEO Audit Offer):** Decide whether to run the Technical SEO Audit excursion
7. **After Phase 6e (URL Indexing Quote):** Approve the free quote (new pages, already-paid pages, cost, balance, chosen indexer) to spend `indexer: prime | monkey | none`; `none` quotes no pages and the paid step then ends with no call. SKIP is refused.
8. **After Phase 6f (URL Indexing):** Confirm canonical URLs were accepted for indexing, or waive at the checkpoint; when the Technical SEO Audit ran, start `website/technical-seo-fix` next as its own walk, and after its fixes are live resubmit changed URLs through `dev-index-urls` Direct Mode

**Note:** Intermediate skill subphases continue without typed confirmation; only the top-level IA boundary, the Lens operator loop, deployment prep, and retained manual or terminal operator decisions remain checkpoints.

## Constraints

1. One deliverable per phase
2. Include Handoff Notes in all outputs
3. Departments/categories MUST appear before content pages (buying guides) in navigation
4. Commerce functional pages (cart, checkout, account) go in utility nav, not main nav
5. All pages must have assigned keywords from IA
6. Product descriptions must be unique (no duplicate manufacturer copy)
7. max-retries: 3
8. require-qa-logs: true
9. require-handoff-notes: true

## Prerequisites

### Required Skills
| Skill | Status | Category | Notes |
|-------|--------|----------|-------|
| arch-research-keywords | Exists | architecture | `/.claude/arch-research-keywords/` |
| arch-extract-competition-data | Exists | architecture | `/.claude/arch-extract-competition-data/` |
| arch-create-ia | Exists | architecture | Running in ECOMMERCE scope |
| arch-create-wireframe | Exists | architecture | Section lists per template type |
| test-audit-technical-seo | Exists | testing | v2.0.0 with planning mode + product schema |
| write-research-voc | Exists | writing | Customer quotes before IA |
| write-content | Exists | writing | Running in ECOMMERCE scope |
| write-review-copy | Exists | writing | Route `website`, phase `content-writing-review` |
| design-create-design-system | Exists | design | Scope-agnostic |
| design-create-mockup | Exists | design | Scope-agnostic |
| dev-lens-connector | Exists | development | Scope-agnostic |
| design-create-components | Exists | design | Scope-agnostic |
| design-create-compositions | Exists | design | Per-page composition JSON mapping |
| dev-build-astro | Exists | development | Scope-agnostic |
| arch-create-analytics-config | Exists | architecture | v3.1.0 plan + apply mode |

### Required Folders
- `/.spec/shared/business/` - Business input workspace (ecommerce structure)
- `/.spec/architecture/` - Architecture workspace
- `/.spec/design/` - Design workspace
- `/.spec/writing/` - Writing workspace
- `/.spec/testing/` - Testing workspace (SEO planning + validation)
- `/.spec/development/` - Development workspace

## Error Handling

| Error Type | Action |
|------------|--------|
| Skill failure | Retry up to 3 times |
| Missing deliverable | Block and report |
| Validation failure | Retry with specific instruction |
| User rejection | Return to previous phase |
| Missing user input | Block and request input |

## Handoff Notes

This blueprint covers the e-commerce website workflow through deployment and analytics activation. Key points:

1. **Info gathering must include product data** - Catalog overview, sample products, and policies must be collected before IA begins; product data drives the entire taxonomy
2. **SEO planning focuses on product schema** - Not just meta tags but Product/Offer/AggregateOffer structured data and canonical variant strategy
3. **Catalog taxonomy is the backbone** - Departments -> categories -> subcategories -> products; this hierarchy drives navigation, URLs, breadcrumbs, and internal linking
4. **Content-commerce integration is critical** - Buying guides and comparison pages must link naturally to product pages; content drives discovery, products drive conversion
5. **Design phase lane** - Design system → mockup variants → Lens client review ⇄ mockups refine → component extraction → composition maps (with product photography)
6. **Simplified wireframes define section structure; composition maps assign components to those sections** - Per-page JSON mapping content blocks to components; parallelizable across pages
7. **Mockups use real content** - No lorem ipsum; writer delivers before mockups (product descriptions, category intros, buying guide copy)
8. **Client preview via Lens** - Client preview and annotation happen in the `lens-client-review` phase via the partner mockup host (Lens); variants are not deployed separately for preview. The `mockups-refine` phase turns annotations into the `final.html` canon; the loop repeats until the operator approves
9. **Commerce functional pages need micro-copy** - Cart, checkout, account pages require concise, trust-building copy
10. **Analytics tracks the full purchase funnel** - Browse -> add-to-cart -> checkout steps -> purchase; cart abandonment and AOV are primary KPIs
11. **SEO validation includes e-commerce specifics** — Product schema validity, canonical variant handling, faceted navigation SEO, category pagination
12. **Deployment is automated through Workers** — After SEO validation passes, run prep, operator push, bring-up, and optional go-live
13. **Analytics apply is post-deployment** — Phase 6b configures the client's existing GTM container and GA4 property via API after the website is live. Requires OAuth credentials only for `decision: apply-elected`; `decision: declined` generates the GTM import without OAuth. The live URL is passed to the skill for GSC site verification. `inputs.mode: apply` must be set explicitly in the handoff (not inferred from `scope`)
14. **Product-record update for a finished store is source-first** — edit `business/products/<area>/<slug>.md` first, then run the Selected-page rewrite procedure in `.claude/workflow/orchestrator/parallel.md` for exactly the affected product pages. No backfill
