---
name: local-business-website
version: 5.0.0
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
    actor: user
  - name: info-gathering-research
    skill: write-research-voc
    checkpoint: false
    route: local
  - name: keyword-research
    skill: arch-research-keywords
    checkpoint: false
    route: default
  - name: competition-research
    skill: arch-extract-competition-data
    checkpoint: false
    route: default
  - name: information-architecture
    skill: arch-create-ia
    checkpoint: true
    route: default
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
    route: planning-local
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
    route: plan
  - name: deployment-intake
    skill: manual
    checkpoint: true
    actor: user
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
  - name: development-foundation-data-verify
    skill: test-verify
    checkpoint: false
    scope: foundation
    route: foundation-data
  - name: development-foundation-component-verify
    skill: test-verify
    checkpoint: false
    scope: foundation
    route: foundation-component
    repairs_with: dev-build-astro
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
    inputs:
      analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml
    route: validation-local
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
  - name: site-client-review
    skill: dev-lens-connector
    checkpoint: true
    scope: site-review
    inputs:
      writer_content_path: /.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/
      composition_maps_path: /.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/
      component_library_path: /.spec/workspaces/[workspace]/deliverables/design/components/[project]/
      design_system_path: /.spec/workspaces/[workspace]/deliverables/design/systems/[project]/
      bundle_path: /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/
      meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md
      page_plan_path: /.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml
    route: site-review
    repairs_with: dev-assemble-batch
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
  - after_phase: info-gathering-research
    extension_ids:
      - journey-strategy-buildout
  - after_phase: development-page-assembly-finalize
    extension_ids:
      - redirect-continuity
  - after_phase: site-client-review
    extension_ids:
      - emdash-cms
---

# Local Business Website

End-to-end workflow for creating a website for a local business with physical locations (PLB) or service areas (SAB). Takes the project from initial setup through to publication.

## Metadata
- **Name:** local-business-website
- **Version:** 5.0.0
- **Complexity:** 3 phase groups with explicit verification sub-phases, mockup and built-site client review loops, 2 parallel cohorts, optional SEO excursion tail, and terminal URL indexing
- **Business Types:** PLB (Physical Location Business), SAB (Service Area Business)

## Entry

New projects enter at `project-init` (index 0). A returning operator may re-enter at any declared `entry_phases` entry (`wireframing-prep`) through the `--at <phase>` flag on `enter-blueprint.ts` or `/admin-select-blueprint`.

## Workflow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER REQUEST                             │
│            "Create website for [business name]"                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    PHASE 0: PROJECT INIT                         │
│  • Orchestrator changes config.md type to project                │
│  • Creates /.spec/shared/business/ folder structure                         │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  PHASE 1: INFO GATHERING                         │
│  • Operator supplies /.spec/shared/business/ info, or asks the  │
│    agent to fill it                                              │
│  • CHECKPOINT: User confirms all info provided                   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│              PHASE 1r: INFO GATHERING RESEARCH                   │
│  • Skill: write-research-voc (route: local)                      │
│  • Saves sourced customer quotes to voc/research.md              │
│  • Reuses a current file, refreshes a stale one                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│              PHASE 1k: KEYWORD RESEARCH                          │
│  • Skill: arch-research-keywords (route: default)                │
│  • Pulls keyword ideas and volumes from DataForSEO               │
│  • Saves phrases per service and place, homepage and geo areas   │
│  • No checkpoint                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│              PHASE 1c: COMPETITION RESEARCH                     │
│  • Skill: arch-extract-competition-data (route: default)        │
│  • Reads Google pages 1-2 per head term at its place            │
│  • Runs in the operator's Chrome, one search at a time          │
│  • No checkpoint                                                │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│               PHASE 2: INFORMATION ARCHITECTURE                  │
│  • Skill: arch-create-ia                                        │
│  • Creates site structure, URL hierarchy, navigation             │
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
│  • Generates meta mapping and schema recommendations             │
│  • No checkpoint                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────── CONTENT WRITING ────────────────────────────┐
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Phase 3a: Prep                                            │  │
│  │  • Skill: write-content (scope: prep)                      │  │
│  │  • verification follows                                         │  │
│  └───────────────────────────────────────────────────────────┘  │
│                              │                                   │
│                              ▼                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Phase 3b: Execution                                       │  │
│  │  • Skill: write-batch (scope: execution)                   │  │
│  │  • Parallelizable                                          │  │
│  │  • automated continuation                                │  │
│  └───────────────────────────────────────────────────────────┘  │
│                              │                                   │
│                              ▼                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Phase 3c: Finalize                                        │  │
│  │  • Skill: write-content (scope: finalize)                  │  │
│  │  • Syncs manifest from disk                                │  │
│  └───────────────────────────────────────────────────────────┘  │
│                              │                                   │
│                              ▼                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Phase 3c-r: Copy Review                                   │  │
│  │  • Skill: write-review-copy (route: website)               │  │
│  │  • Fixes copy defects in place and logs each edit          │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   PHASE 4a: DESIGN SYSTEM                        │
│  • Skill: design-create-design-system                           │
│  • Creates Tailwind design tokens, color system, typography      │
│  • Continues without typed confirmation                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     PHASE 4b: MOCKUPS                            │
│  • Skill: design-create-mockup                                  │
│  • Creates N homepage variant mockups for client choice          │
│  • Client preview and annotation happen in lens-client-review    │
│    via the partner mockup host (Lens); no separate deploy        │
│  • Continues to audited client review                            │
│  • Then: content coverage verify + impeccable audit              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│      PHASE 4b-r: LENS CLIENT REVIEW ⇄ PHASE 4b-f: MOCKUPS        │
│                           REFINE                                 │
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
│                  PHASE 4c: DESIGN COMPONENTS                     │
│  • Skill: design-create-components                              │
│  • Extracts component library from chosen variant                │
│  • Produces _component-library.html + _component-map.json        │
│  • Continues without typed confirmation                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│               PHASE 4d: COMPOSITION MAPS                         │
│  • Prep: design-create-compositions (route: prep)               │
│  • Execution: design-compose-batch (parallelizable)             │
│  • Finalize: design-create-compositions (route: finalize)       │
│  • Per-page composition JSON mapping content to components       │
│  • No checkpoint                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                PHASE 4e: ANALYTICS CONFIGURATION                 │
│  • Skill: arch-create-analytics-config (scope: plan)            │
│  • Creates GTM container config and GA4 property config          │
│  • Maps business goals to GA4 events                             │
│  • Generates Microsoft Clarity configuration                     │
│  • No checkpoint                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌───────────────────── DEVELOPMENT ───────────────────────────────┐
│  ┌────────────────────────┐  ┌────────────────────────┐         │
│  │  Phase 5a:              │  │  Phase 5b:              │         │
│  │  Data Extraction        │  │  Component Build        │         │
│  │  (lifecycle)            │  │  (single dispatch)      │         │
│  │  verification follows        │  │  verification follows        │         │
│  └───────────┬────────────┘  └───────────┬────────────┘         │
│              └──────────────┬─────────────┘                      │
│                             ▼                                    │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Phase 5c: Page Assembly                                   │  │
│  │  (lifecycle) · Parallelizable                              │  │
│  │  Then declare forms, build and verify the rendered site    │  │
│  │  automated continuation                                │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  PHASE 5d: SEO VALIDATION                        │
│  • Skill: test-audit-technical-seo (scope: validation)          │
│  • Audits built site for technical SEO issues                    │
│  • Verifies meta tag implementation against plan                 │
│  • Verification must pass before deployment                      │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   PHASE 6: DEPLOYMENT                            │
│  • Worker deploy skill brings site up on workers.dev             │
│  • Deployment prep pauses for operator approval to publish       │
│  • Bring-up then verifies the website is live and accessible     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌───────────────────── ANALYTICS APPLY ───────────────────────────┐
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Phase 6a: Preflight                                       │  │
│  │  • Skill: arch-create-analytics-config (scope: preflight)  │  │
│  │  • Checks credentials and environment                      │  │
│  │  • verification follows                                         │  │
│  └───────────────────────────────────────────────────────────┘  │
│                              │                                   │
│                              ▼                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Phase 6b: Execute                                         │  │
│  │  • Skill: arch-create-analytics-config (scope: execute)    │  │
│  │  • Creates GTM/GA4 resources via API                       │  │
│  │  • automated continuation                                │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│     PHASE 6r: SITE CLIENT REVIEW ⇄ SITE ANNOTATION FIXES        │
│  • Skills: dev-lens-connector / dev-build-astro / deployer      │
│  • Serve-time Lens injection; source and dist stay untouched     │
│  • Pull → apply → review_deploy → verify → resolve              │
│  • CHECKPOINT: loop until the operator relays client approval    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  PHASE 6-go-live: CUTOVER                       │
│  • Review mode is proved off before any DNS mutation             │
│  • Custom domains and canonical redirect are then applied        │
└─────────────────────────────────────────────────────────────────┘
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

| YAML Name | Skill | Type | Checkpoint |
|-----------|-------|------|------------|
| `project-init` | manual | system | Yes |
| `info-gathering` | manual | user | Yes |
| `info-gathering-research` | write-research-voc | skill | No |
| `keyword-research` | arch-research-keywords | skill | No |
| `competition-research` | arch-extract-competition-data | skill | No |
| `information-architecture` | arch-create-ia | skill | Yes |
| `wireframing-prep` | arch-create-wireframe | prep | No |
| `wireframing` | arch-template-build-batch | execution | No |
| `wireframing-finalize` | arch-create-wireframe | finalize | No |
| `seo-planning` | test-audit-technical-seo | planning | No |
| `content-writing-prep` | write-content | prep | No |
| `content-writing` | write-batch | execution | No |
| `content-writing-finalize` | write-content | finalize | No |
| `content-writing-review` | write-review-copy | review | No |
| `content-writing-verify` | test-verify | verification | No |
| `design-system` | design-create-design-system | skill | No |
| `design-system-impeccable-audit` | test-audit-design-impeccable | verification | No |
| `mockups-prep` | design-create-mockup | prep | No |
| `mockups` | design-variant-batch | execution | No |
| `mockups-finalize` | design-create-mockup | finalize | No |
| `mockups-content-verify` | test-verify | verification | No |
| `mockups-impeccable-audit` | test-audit-design-impeccable | verification | No |
| `lens-client-review` | dev-lens-connector | skill | Yes |
| `mockups-refine` | design-create-mockup | skill | Yes |
| `design-components` | design-create-components | skill | No |
| `design-components-impeccable-audit` | test-audit-design-impeccable | verification | No |
| `composition-maps-prep` | design-create-compositions | prep | No |
| `composition-maps` | design-compose-batch | execution | No |
| `composition-maps-finalize` | design-create-compositions | finalize | No |
| `composition-maps-impeccable-audit` | test-audit-design-impeccable | verification | No |
| `analytics-config` | arch-create-analytics-config | plan | No |
| `deployment-intake` | manual | user | Yes |
| `development-data-extraction-prep` | dev-build-astro | data-extraction-prep | No |
| `development-data-extraction` | dev-build-astro | data-extraction | No |
| `development-component-build` | dev-build-astro | component-build | No |
| `development-data-extraction-finalize` | dev-build-astro | data-extraction-finalize | No |
| `development-foundation-data-verify` | test-verify | verification | No |
| `development-foundation-component-verify` | test-verify | verification | No |
| `development-page-assembly-prep` | dev-build-astro | page-assembly-prep | No |
| `development-page-assembly` | dev-assemble-batch | page-assembly | No |
| `development-page-assembly-finalize` | dev-build-astro | page-assembly-finalize | No |
| `development-forms-declaration` | dev-build-astro | forms-declaration | No |
| `development-build-verify` | dev-build-astro | skill | No |
| `development-render-verify` | test-verify | verification | No |
| `seo-validation` | test-audit-technical-seo | validation | No |
| `deployment-prep` | dev-cf-workers-deploy | prep | Yes |
| `deployment-bringup` | dev-cf-workers-deploy | bring_up | No |
| `analytics-apply-preflight` | arch-create-analytics-config | preflight | No |
| `analytics-apply-execute` | arch-create-analytics-config | execute | No |
| `site-client-review` | dev-lens-connector | site-review | Yes |
| `deployment-go-live` | dev-cf-workers-deploy | go_live | No |
| `seo-audit-offer` | manual | user | Yes |
| `seo-audit-call` | manual | system | Yes |
| `url-indexing-quote` | dev-index-urls | skill | Yes |
| `url-indexing` | dev-index-urls | skill | Yes |

**Extension point.** `journey-strategy-buildout` may attach after `info-gathering-research`. When the operator selects it, the full gated Journey Strategy audit (six operator gates) plus a distill phase run between `info-gathering-research` and `keyword-research`, making phase 1r→1k a multi-gate, potentially multi-day pause. When it is not selected, the sequence above is unchanged.

**Extension point.** `emdash-cms` may attach after `site-client-review`. When the operator selects it, the six launch phases run between `site-client-review` and `deployment-go-live`. The on-demand `go-live-checks` route runs right after `deployment-go-live` and before `seo-audit-offer`, and `client-acceptance` runs after the client gets access. When it is not selected, the sequence above is unchanged.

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
│   ├── info.md              # Business name, type (PLB/SAB), years in business
│   ├── usp.md               # Unique selling propositions, differentiators
│   └── competitors.md       # Main competitors, what to avoid/emulate
├── locations/
│   └── [location-slug]/     # One folder per location
│       ├── info.md          # Address, hours, phone, email
│       ├── services.md      # Services offered at this location
│       └── geo-areas.md     # Surrounding areas served (for local SEO)
├── services/
│   ├── categories.md        # Service categories (3-5 max)
│   └── [service-slug].md    # One file per service with details
├── team/
│   ├── overview.md          # Team culture, values
│   └── [member-slug].md     # Bio, role, credentials (optional)
├── brand/
│   ├── guidelines.md        # Colors, fonts, tone (if exists)
│   ├── voice.md             # Brand voice, personality
│   └── assets/              # Logo, existing images
├── media/
│   ├── photos/              # Business photos, location photos
│   └── credentials.md       # Licenses, certifications, awards
├── customers/
│   └── testimonials.md      # Customer reviews, quotes
├── voc/
│   └── research.md          # Written by info-gathering-research, not by the owner
└── goals/
    ├── audience.md          # Target customer profiles
    └── conversion.md        # Primary/secondary CTAs, form fields, success metrics
```

---

### Phase 1: Info Gathering
- **Skill:** Manual
- **Type:** user
- **Checkpoint:** Yes
- **Purpose:** Collect all business information. The operator supplies it, or the agent fills it when the operator asks during info-gathering

**Actions:**
1. Orchestrator presents folder structure to user
2. The operator populates the files, or asks the agent in the main session to fill them
3. Orchestrator validates required files exist, including the privacy-context record (`/.spec/shared/business/legal/privacy-context.yaml` — territories, consent regions, governing law, Clarity on/off, source/confirmation)
4. The main session writes the business facts records. Both DataForSEO names must be in the project `.env` (run `bun run integration dataforseo doctor` first).
   1. Save both DataForSEO location lists into `/.spec/shared/dataforseo/` unless already there: `bun run integration dataforseo locations --country <country the research covers> --out .spec/shared/dataforseo` and the same with `--list ads` (`locations-<country>.json`, `locations-ads-<country>.json`).
   2. Write one `business-info` task per office: keyword `<brand> <city>`, or `<brand>` when the brand already names the city (later re-reads use `place_id:<id>`), `location_name` the office town's canonical name, `language_code` `en`. Run it with `bun run integration dataforseo business-info --input <tasks.json> --out .spec/shared/dataforseo/business-info --max-cost <usd>`.
   3. Write the offices input `/.temp/business-facts/offices.yaml` `{offices: [{name, phone, website, street_number, zip, city_place, response}]}` from `business/locations/<name>/info.md`; `response` is relative to the input file.
   4. Run `bun .claude/skills/admin-add-business-records/scripts/build-gbp-profiles.ts --offices .temp/business-facts/offices.yaml --serp-list .spec/shared/dataforseo/locations-<country>.json --ads-list .spec/shared/dataforseo/locations-ads-<country>.json` without `--confirm` and show the summary. Warn about any category that looks like nonsense for this business. The warning never blocks the save. If the client fixes the profile, re-read that office.
   5. The operator confirms, against the GBP dashboard, the place id of each office the build stopped on with `CONFIRMATION_REQUIRED`, and each office's `read_place`. Write `/.temp/business-facts/confirmation.yaml` `{offices: {<name>: {place_id, read_place?}}}` and rerun the build with `--confirm .temp/business-facts/confirmation.yaml`.
   6. `Write` the build stdout to `/.spec/shared/business/facts/gbp-profiles.yaml`. Then run `bun .claude/skills/admin-add-business-records/scripts/build-office-coordinates.ts` with the same arguments and `--confirm` as the successful build and `Write` its stdout to `/.spec/shared/business/facts/office-coordinates.yaml`. A stopped build writes neither record.
   7. `Write` `facts/services.yaml` and `facts/market.yaml` only when the operator gives them.
   8. List trust candidates from the raw business files the operator supplied, old-website claims included: licences, insurance, guarantees, pricing stance, and disclosures with the pageTypes they must appear on, each with where it was found. Show them. The operator confirms, corrects or rejects each.
   9. Write `/.temp/business-facts/trust-confirmation.yaml` `{candidates: [{fact, text, page_types?, source, confirmed: true|false}]}`. When nothing is confirmed, write no `facts/trust.yaml` and skip the next sub-step.
   10. Run `bun .claude/skills/admin-add-business-records/scripts/build-trust-facts.ts --confirm .temp/business-facts/trust-confirmation.yaml --business .spec/shared/business` and `Write` its stdout to `/.spec/shared/business/facts/trust.yaml`. `RECORD_EXISTS` means a confirmed record is already saved: keep it.
   11. Run the check `bun .claude/skills/admin-add-business-records/scripts/check-business-facts.ts --business .spec/shared/business --scope local --serp-list .spec/shared/dataforseo/locations-<country>.json --ads-list .spec/shared/dataforseo/locations-ads-<country>.json`. Fix and rerun until it prints `ok`.
   Record shapes:
   - `facts/gbp-profiles.yaml`: `{offices: [{name, place_id, phone, primary_category, secondary_categories: [..], office_type: plb|sab, read_place}]}`. `name` is the office folder under `business/locations/<name>/`. Categories are as in the `business-info` response. `office_type` is `sab` when the listing hides its address. `read_place` is a DataForSEO canonical location name, default the office city.
   - `facts/office-coordinates.yaml`: `{offices: [{name, coordinates: {latitude, longitude} | null}]}`, one row per `gbp-profiles.yaml` office in the same order. `coordinates` holds the listing's numbers, or null for a `sab` office or a listing without them.
   - `facts/services.yaml`, optional: `{always_page: [..], never_page: [..], aliases: {<service>: [..]}}`. A missing file means no exceptions and no aliases.
   - `facts/market.yaml`, optional: `{read_place, business_model: B2B|B2C|B2B2C|D2C, ecommerce_model: B2C|DTC|MARKETPLACE|B2B}`. Every key is optional.
   - `facts/trust.yaml`, optional: `{licences: [..], insurance: [..], guarantees: [..], pricing_stance, disclosures: [{text, page_types: [..]}]}`. Every key is optional. Lists are non-empty lists of non-blank text, and `pricing_stance` is one non-blank text. Only disclosures carry `page_types`, the pageTypes (`CUSTOM`, `SECONDARY` or a named template type such as `SERVICE` or `PRODUCT`) whose pages must show that disclosure. It holds only operator-confirmed facts. A missing file means no trust facts.
5. Orchestrator runs the photo intake optimizer (`bun .claude/skills/_shared/scripts/photo-intake-optimizer.ts --spec-root <project>`) so supplied photos become managed WebP derivatives plus `photo-map.json`; checkpoint approval refuses without a current complete result. Unsupported uploads (HEIC, animated, multipage TIFF) go through residue triage: name each file with the fix `export as JPEG` and wait for the operator's per-problem answer
6. Orchestrator declares each planned video use in `/.spec/shared/business/media/video-uses.json` from the brief (a `role` of `uncertain` is allowed), then runs the video intake optimizer (`bun .claude/skills/_shared/scripts/video-intake-optimizer.ts --spec-root <project>`) after the photo optimizer so declared videos become managed H.264 MP4 derivatives plus `video-map.json`; checkpoint approval refuses without a current complete result. Post-encode holds (missing or rejected quality judgment, missing or stale listening review) keep their produced bytes and the map's `holds[].candidate` records their output path, hash, captions and poster. The orchestrator judges each candidate by a rendered comparison against its original (extract frames at fixed timestamps with the project ffmpeg and compare), then writes `/.spec/shared/business/media/video-judgments/<use_id>.json` as `{verdict, reasons, recording, compared: {source: {sha256}, output: {sha256}}}` binding the candidate's recorded hashes, and reruns the optimizer (`--judgments` may override the conventional dir). For a content or uncertain use with audio, a named operator or client listens to the retained candidate and the review goes into `video-uses.json` before rerunning, binding `video_revision`/`caption_revision` to the candidate's recorded hashes. Holds (unencodable sources, image-based subtitles, oversized outputs, missing listening reviews) go through residue triage with their named remedies and wait for the operator's per-problem answer.
7. Orchestrator asks whether the client already has a Google Tag Manager container and a GA4 property. When the client lacks any of them, the operator creates only the missing ones in the client's Google account — a web GTM container left unpublished, a GA4 property, and a web stream for the intended production domain — keeping any existing IDs. The orchestrator then writes the GTM container public ID (`gtm.container_public_id`), GA4 measurement ID (`ga4.measurement_id`) and GA4 property ID (`ga4.property_id`) to `/.spec/shared/business/integrations/google-analytics.yaml`, before the build
8. User confirms all info provided

---

### Phase 1r: Info Gathering Research
- **YAML:** `info-gathering-research`
- **Skill:** write-research-voc
- **Route:** `local`
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Gather verbatim customer quotes for the offer, audience and market, and outside facts about each place the business serves, before any copy is written

**Input:**
- `business_data_path`: `/.spec/shared/business/`
- Optional `refresh: true` when the operator asks for a refresh

**Handoff outputs:**
- `outputs.deliverable_dir`: run folder for the draft research and facts files
- `outputs.business_paths: ["/.spec/shared/business/voc/research.md", "/.spec/shared/business/facts/local.md"]`

**Output:**
- `/.spec/shared/business/voc/research.md`: sourced quotes with a scope snapshot (format in the voc-mining library)
- `/.spec/shared/business/facts/local.md`: sourced outside facts per place, from the SAB service areas or each PLB `locations/<city>/geo-areas.md` row (format in the write-research-voc local-facts library)

**Reuse and refresh:** The skill compares the saved file's scope (offer, audience, market) with the current business folder. The same scope reuses the file and writes nothing. A changed scope, or a refresh the operator asked for, rebuilds it.

**Empty result:** When no customer words are found, the file is saved with empty `entries` and every source tried with its reason. Writing then stops for the operator: `content-writing-prep` halts `NO_CUSTOMER_WORDS` unless its handoff carries `no_customer_words_approval`.

**Local facts:** A separate facts decision runs even when the quotes are reused: `build` (no file), `reuse` (same places), `gap` (places added or removed, only added places researched) or `refresh`. An outside source that disagrees with the owner's folder is logged as a conflict, never saved as a fact, and the folder is never edited. The skill reply ends with these operator lines:
- `NO_AREA_FACTS <place>`: no outside fact was found for that place
- `OWNER_CONFLICT <place> <subject>`: an outside source disagrees with the owner's claim; the owner decides
- `AREA_FACTS_FAILED <reason>`: the facts pass failed; `voc/research.md` and any earlier `facts/local.md` are untouched

---

### Phase 1k: Keyword Research
- **YAML:** `keyword-research`
- **Skill:** arch-research-keywords
- **Route:** `default`
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Find the search phrases for each service and office place, the homepage and the geo areas from real search data, before information architecture

**Input:**
- `business_data_path`: `/.spec/shared/business/`
- `serp_list`: `/.spec/shared/dataforseo/locations-<country>.json`
- `ads_list`: `/.spec/shared/dataforseo/locations-ads-<country>.json`
- Optional `language`: the operator's chosen search language code, passed to keyword research when one is given

**Handoff outputs:**
- `outputs.deliverable_dir`: `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml`: head terms per service and office place, the homepage term, geo areas per office (no volume, no town phrases or town pages) and page queries

**DataForSEO cost:** The skill calls the paid DataForSEO `keyword-ideas` and `search-volume` commands, so both DataForSEO names must be in the project `.env`. Every call carries `--max-cost` set to `max_cost_usd_per_call` in the skill settings ($1.00). A rerun reuses the saved answers in the run folder at $0. The execution log records the spend.

---

### Phase 1c: Competition Research
- **YAML:** `competition-research`
- **Skill:** arch-extract-competition-data
- **Route:** `default`
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Read who ranks on Google result pages 1 and 2 for each page's head term, city pages at their office or town place, before information architecture

**Input:**
- `phrases_path`: `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml` (from Phase 1k)

**Handoff outputs:**
- `outputs.deliverable_dir`: `/.spec/workspaces/[workspace]/deliverables/architecture/competition/`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/competition/report.yaml`: competitor hosts and paths per page head term and the skipped reads per page
- `/.spec/workspaces/[workspace]/deliverables/architecture/competition/reads/`: one file per search, results 1-20 as host and path

**Prerequisite:** The operator's Chrome is open, signed in to Google and connected to claude-in-chrome.

**Google reads:** The skill runs Google searches in the operator's Chrome one at a time, so they show in the operator's Google activity. Each city page head term is read at its office or town place. A CAPTCHA stops searching. Saved reads stay, and the report lists the skipped reads per page. The operator starts the `targeted` route to reread only the skipped reads.

---

### Phase 2: Information Architecture
- **Skill:** arch-create-ia
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Design website structure, URL hierarchy, navigation, template assignments

**Input:**
- Keyword phrases (`phrases_path`: keywords `phrases.yaml`)
- Competition report (`competition_report_path`: competition `report.yaml`)
- All files from `/.spec/shared/business/` (`business_data_path`)
- Office type per office from `facts/gbp-profiles.yaml`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/[project].md` — site tree (`ia_path`)
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/navigation.md` — navigation structure (`navigation_path`)
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml` — page plan (`page_plan_path`)
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/competitors.yaml` — competitor marks (`competitor_marks_path`)
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/suggestions.yaml` — title suggestions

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
- **Purpose:** Generate SEO meta tags and schema recommendations from IA

**Input:**
- IA deliverable (page inventory, target keywords, template types)
- Business name and type from `/.spec/shared/business/business/`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md`
- `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md`

**Generates:**
- Title tags for all pages
- Meta descriptions for all pages (150-160 characters)
- JSON-LD schema templates per page type
- Implementation notes for developer

---

### Phase 3: Content Writing

Phase group with prep/execution/finalize lifecycle. See SPLIT-01 in phase-decomposition-rules.md.

- **Skill:** write-content (prep/finalize) + write-batch (execution)
- **Type:** artifact
- **Purpose:** Write copy for all pages based on IA and content structure

**Input (shared across sub-phases):**
- IA deliverable (keywords, page list)
- User files (business info, services, team, testimonials at `/.spec/shared/business/customers/testimonials.md`)
- Customer quotes at `/.spec/shared/business/voc/research.md` (from `info-gathering-research`)
- Wireframe deliverables (canonical section names and order per template type)

#### Phase 3a: Prep
- **YAML:** `content-writing-prep`
- **Scope:** `prep`
- **Verification:** Deliverable verification only
- **Checkpoint:** No
- **Purpose:** Analyze IA, wireframes, and user files; produce content plan and batch assignments

#### Phase 3b: Execution
- **YAML:** `content-writing`
- **Skill:** write-batch
- **Scope:** `execution`
- **Verification:** Deliverable verification plus content-writing coverage verification
- **Checkpoint:** No
- **Parallelizable:** Yes
- **Purpose:** Write copy for all pages per batch assignments from prep

#### Phase 3c: Finalize
- **YAML:** `content-writing-finalize`
- **Scope:** `finalize`
- **Verification:** Deliverable verification only
- **Checkpoint:** No
- **Purpose:** Sync the writing manifest from disk and report per-unit status after all batches complete

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/[page-name].md`

#### Phase 3c-r: Copy Review
- **YAML:** `content-writing-review`
- **Skill:** write-review-copy (route `website`)
- **Checkpoint:** No
- **Purpose:** Review the finished pages against the writer brief and fix concrete defects in place before `content-writing-verify`

---

### Phase 4a: Design System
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

### Phase 4b: Mockups (3 sub-phases)
- **Skill:** design-create-mockup (prep/finalize) + design-variant-batch (execution)
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Generate N diverse homepage variant mockups for client choice (the variant plan fixes N; default 3)

**Sub-phases:** `mockups-prep` (route `variant-planner`, variant brief planner) → `mockups` (design-variant-batch, parallelizable, one worker per variant) → `mockups-finalize` (route `variant-finalize`, variant assembler).

**Input:**
- Design system tokens
- Written content from Phase 3
- Brand assets (logo, photos)
- Client direction (`client_direction`, hard requirements plus softer guidance; "explore freely" is valid)

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/`
  - `variant-01-[style].html` through `variant-NN-[style].html`
  - `_variant-notes.md` (comparison table)
  - `_mockup-notes.md`

**Deployment:**
- Client preview and annotation happen in the `lens-client-review` phase via the partner mockup host (Lens); variants are not deployed separately for preview

**Re-run note:** `design-create-mockup` now appears in three phases of this blueprint (`mockups-prep`, `mockups-finalize`, `mockups-refine`). Any re-run of this phase while a checkpoint gate is pending (for example after a variant-set rejection) must carry an explicit `phase` + `scope` discriminator (`mockups-prep`/`mockups-finalize`) in the handoff — a duplicate-skill spawn without a `phase` (or `scope`) discriminator is blocked with `checkpoint-ambiguous`.

---

### Phase 4b-v: Mockup Content Verify
- **Skill:** test-verify
- **Type:** verification
- **Checkpoint:** No
- **Purpose:** Verify every writer paragraph appears in the produced mockup HTML before design audit.

**Subroutines:**
- `verify/mockup-content-coverage`

---

### Phase 4b-r: Lens Client Review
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

**Checkpoint contract:** The checkpoint presents the review link and waits. The operator relays (a) the client's chosen variant in plain words, (b) keep-these for several variants, and (c) edits-done. The orchestrator resolves the relayed pick against the active round's `_lens-review/round-NNN/publish.json` set — the published path and hash — and refuses the relay when it names anything else; a resolvable pick is recorded with `select-mockup.ts` (see Selection machine). A failed `pull` later keeps the recorded pick — the selection fields are independent of pull state. The orchestrator then dispatches `dev-lens-connector` to `lens-client-review` with `route: pull` on the handoff — a same-phase dispatch, legal while this gate is pending — which copies the annotation snapshot to `_lens-review/round-NNN/annotations.json` and reports that path. When the operator relays a presentation restyle, the orchestrator dispatches `dev-lens-connector` to `lens-client-review` with `route: restyle` on the handoff — a same-phase dispatch, legal while this gate is pending — which repaints the active round's gallery in place and reports the recorded review link. On a one-pick relay, the checkpoint resolves and `mockups-refine` spawns with `chosen_variant_path` (the recorded selection's `selected_artifact_path` when a pick is recorded, `final.html` only when the active round published it) and `annotations_path` (pull's reported path). On a keep-these relay, follow `.claude/workflow/protocols/kept-variants-round.md` while this checkpoint waits instead of spawning refine. At relay, retain the resolved published path, SHA-256 hash, and publish round alongside the saved pick. Before dispatch, re-read the selection record and require both `selected_artifact_path` and `selected_artifact_hash` to equal that relay-time path and hash. Use the whole annotation snapshot pulled for the same publish round. If either selection field or the snapshot round differs, refuse dispatch until the matching selection and snapshot are established. Derive `chosen_variant_path` from that verified record when a pick is recorded, or `final.html` only when the active round published it; the round number does not decide it. Refuse any differing caller-supplied value.

**Selection machine:** A recorded pick lives on the workspace `orchestrator/state.md` frontmatter as `selected_artifact_path`, `selected_artifact_hash`, and `selection_log[]`. `.claude/workflow/scripts/select-mockup.ts` is the single writer of those keys — the Write/Edit guard refuses every other caller — and the mockup count is whatever the variant plan declared (default 3). The operator states the pick in plain words; the orchestrator runs:

```bash
bun .claude/workflow/scripts/select-mockup.ts select <artifact-path>... --words "<verbatim>" [--variants-dir <dir>]
```

`select` accepts a planned variant or an operator-made file already under the mockups dir (the log row records `source: planned|operator`). Several paths keep those planned variants: distinct files the variant plan names, the rest retire to `retired_designs`, the operator's words are logged, and no pick is recorded. A repeated or unplanned path is refused by name and changes nothing. To pick a design that lives elsewhere, `import` stages the file plus its full local dependency closure — `src`/`href`/`poster`/`action`, `srcset` candidates, `url()` in HTML and copied CSS, static `import`/`src` in copied JS — into `imported/<slug>-<hash8>/` under the mockups dir, then records `source: 'imported'`. It refuses paths already under the variants dir, and one unresolved local reference aborts the import with the prior selection untouched:

```bash
bun .claude/workflow/scripts/select-mockup.ts import <outside-path> --source-root <dir> --words "<verbatim>" [--variants-dir <dir>]
```

Downstream phases read the active set (`_shared/scripts/active-set.ts`), never a directory census: no recorded selection means the live set (the declared plan minus `retired_designs`), a recorded selection means only the selected artifact. Before `mockups-refine` applies annotations it re-verifies the chosen artifact and its local assets against the accepted review (`check-refine-freshness.ts`); changed bytes refuse with `REVIEW_EVIDENCE_STALE` and require a fresh review — `final.html` the active round published is exempt. Blueprint re-entry clears all three selection fields and `retired_designs`.

**Loop re-entry:** A loop round re-enters this whole phase — doctor and provision are idempotent. On re-entry, publish `final.html` with a recorded pick or the live variants without one. Never hand-pick individual subroutines on re-entry.

**Dependency:** `connectors/publish` halts typed with `UPLOAD_COMMAND_UNAVAILABLE` until the Lens upload command ships; there is no fallback transport. The phase is wired structurally now; a live publish walk is gated on that command.

---

### Phase 4b-f: Mockups Refine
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

### Phase 4c: Design Components
- **Skill:** design-create-components
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Extract reusable component library from client-chosen variant

**Input:**
- Chosen variant HTML (client picks from Phase 4b)
- Design system tokens
- Content object
- Page list from IA

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/design/components/[project]/`
  - `_component-library.html`
  - `_component-map.json`

---

### Phase 4d: Composition Maps (3 sub-phases)
- **Skill:** design-create-compositions (prep/finalize) + design-compose-batch (execution)
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Produce per-page composition JSON files mapping written content to design components

**Sub-phases:** `composition-maps-prep` (route `prep`, page planner) → `composition-maps` (design-compose-batch, parallelizable) → `composition-maps-finalize` (route `finalize`, composition validator).

**Input:**
- Component library from Phase 4c
- Written content from Phase 3
- IA deliverable (page list, template types)
- Design system tokens

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/`
  - `custom/` (custom per-page compositions)
  - `templates/` (template-based compositions)

**Parallelizable:** Yes (up to 5 agents)

---

### Phase 4e: Analytics Configuration
- **Skill:** arch-create-analytics-config
- **Scope:** plan
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Generate analytics tracking configuration (GTM, GA4, Clarity)

**Input:**
- Business goals from `/.spec/shared/business/goals/conversion.md`
- Page inventory from IA (routes, template types)
- Privacy consent scope and Clarity choice from `/.spec/shared/business/legal/privacy-context.yaml`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/gtm-desired-state.json`
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/implementation-guide.md`

**Generates:**
- GTM container configuration (variables, triggers, tags)
- GA4 property configuration with goal-to-event mapping
- Microsoft Clarity heatmap/session recording config
- Consent mode patterns (GDPR/CCPA compliance)
- Typed CSP contributions for the build-time policy compiler

**Note:** Google Search Console requires manual domain verification and is not included in this skill.

---

### Phase 4f: Deployment Intake
- **Skill:** Manual
- **Type:** user
- **Checkpoint:** Yes
- **Purpose:** Collect deployment answers from the operator and seed the two deploy config files before build phases start, so `deployment-prep` (Phase 6-prep) does not open with every required input missing

**Operator questions:**
- Which Cloudflare account label to use, and the env var names holding the Cloudflare account id and API token (plus optional build-token-uuid and GitHub token env names)
- GitHub owner, GitHub provider account id, and the intended repository name
- The account's `workers.dev` subdomain
- Worker name, production branch, and Wrangler compatibility date
- Build command, output directory, and the repo subdirectory of the site (the workspace artifact root)
- Expected `workers.dev` URL, Cloudflare zone id, custom domains to attach at go-live, and the canonical production hostname

**Output:**
- `/.spec/shared/infrastructure/deploy-accounts.yaml` — full `deploy-accounts.schema.json` shape (`_schema_version: "1.0.0"`, `accounts[]` with `label`, `cf_account_id_env`, `cf_api_token_env`, `github_owner`, `github_provider_account_id`, `workers_dev_subdomain`, optional `build_token_uuid_env` and `github_token_env`). This file carries env var *names* only, never secret values; secrets live in the consumer repo's gitignored `.env`.
- `/.spec/workspaces/[workspace]/infrastructure/deploy.yaml` — intentionally partial seed:

```yaml
_schema_version: "3.0.0"
account_label: <label from deploy-accounts.yaml>
repo:
  owner: <github owner>
  name: <repository name>
worker:
  name: <worker name>
  production_branch: <branch>
  compatibility_date: <date>
  build_command: <command>
  output_dir: <directory counted from the repo clone root; includes repo_subdirectory when it is not `/`, e.g. `website/dist`>
  repo_subdirectory: <directory>
  workers_dev_url: <url>
  zone_id: null
  custom_domains: [<hostnames>]
  canonical_host: <hostname>
builds: {}
go_live:
  durability_model: config_declared
```

`zone_id: null` means no zone yet, and `custom_domains: []` is valid before go-live. Go-live requires a real zone id and at least one custom domain, including dry-run and unconfirmed preview.

The seed is not standalone schema-valid by design. `repo.id` is resolved by `dev-cf-workers-setup` provision-handoff before deployment-prep, and `worker.artifact_authority`, `worker.workers_dev_post_go_live`, and `worker.liveness_routes` are supplied by `prep/emit-deploy-config`. The seed still loads because the owned-region projection validates only `builds`, `go_live.config_sync_smoke`, and `review`, and `builds: {}` is schema-valid. `deployment-prep` handoff inputs are drafted from this seed.

---

### Phase 5: Development (7 sub-phases)

Phase group with fork/join parallelism. See SPLIT-02 in phase-decomposition-rules.md. Page assembly uses the prep/execution/finalize split (SPLIT-01). Website page data is derived in prep. See the [website cohort close](../../../workflow/orchestrator/parallel.md#forkjoin-with-parallel-with) for the zero-unit execution phase.

- **Skill:** dev-build-astro (prep/finalize/component-build) + dev-assemble-batch
- **Type:** log
- **Purpose:** Build actual website from component library with composition maps

**Input (shared across sub-phases):**
- Component library from Phase 4c (authoritative for individual component internals)
- Composition maps from Phase 4d — authoritative for section order, backgrounds, decorations per page
- Design system tokens
- Written content
- Media assets
- SEO meta mapping from Phase 2c
- Schema recommendations from Phase 2c
- Analytics config from Phase 4e

#### Phase 5a: Data Extraction
- **YAML:** `development-data-extraction-prep` → `development-data-extraction` → `development-data-extraction-finalize`
- **Skill:** dev-build-astro (routes `data-extraction-prep` and `data-extraction-finalize`)
- **Scope:** `data-extraction-prep` / `data-extraction` / `data-extraction-finalize`
- **Verification:** Deliverable verification only
- **Checkpoint:** No
- **Parallelizable:** Yes (execution)
- **Purpose:** Extract structured data from content files into collection schemas and JSON data files. The prep phase runs `phases/environment-check` and `prep/shared-data-prepass` before `prep/derive-page-data`. The extraction execution phase closes with its zero-unit manifest after component build. The finalize step runs `phases/site-media-publish` (the media publisher, `site-media-publisher.ts publish`) after `phases/media-asset-integration` and before `phases/image-prop-wiring`

#### Phase 5b: Component Build
- **YAML:** `development-component-build`
- **Scope:** `component-build`
- **Verification:** Deliverable verification only
- **Checkpoint:** No
- **Parallel-with:** `development-data-extraction`
- **Purpose:** Translate HTML component library into Astro components with Tailwind styling

#### Phase 5c: Page Assembly
- **YAML:** `development-page-assembly-prep` → `development-page-assembly` → `development-page-assembly-finalize`
- **Skills:** dev-build-astro (routes `page-assembly-prep`/`page-assembly-finalize`) + dev-assemble-batch
- **Scope:** `page-assembly-prep` / `page-assembly` / `page-assembly-finalize`
- **Verification:** Deliverable verification with automatic continuation
- **Checkpoint:** No
- **Parallelizable:** Yes (execution)
- **Purpose:** Assemble pages from components + data, implement SEO/analytics, polish and verify

**Output:**
- Assembled Astro source in the project folder
- Change log

**Developer implements (across sub-phases):**
- Title tags and meta descriptions from meta-mapping.md

---

### Phase 5d: SEO Validation
- **Skill:** test-audit-technical-seo
- **Scope:** validation
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Audit built site and verify SEO implementation

**Input:**
- Built website (URL or codebase path)
- Prior meta mapping from Phase 2c (for implementation verification)
- `analytics_config_path`: `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/testing/seo-audits/[YYYY-MM-DD]-[project].md`
- `/.spec/workspaces/[workspace]/deliverables/testing/seo-audits/[YYYY-MM-DD]-[project]-meta-mapping.md`

**Validates:**
- robots.txt configuration
- XML sitemap presence and validity
- Canonical tag implementation
- Title/description implementation matches plan
- Schema markup presence and validity
- HTTPS and security headers
- Mobile-first readiness

**Verdict:** Must pass (no Critical findings) before deployment.

---

### Phase 6-prep: Deployment Prep
- **Skill:** dev-cf-workers-deploy
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Emit preview-safe Cloudflare Workers deploy config, then pause for operator approval to publish the prepared outputs to the production branch

**Actions:**
1. Skill writes `wrangler.jsonc` with Workers static assets config only
2. Skill writes `.spec/workspaces/[workspace]/infrastructure/deploy.yaml`
3. Operator reviews the generated config and approves publishing the prepared outputs to the production branch

**Hard gate:** Operator approves publishing the prepared outputs to the production branch before deployment bring-up.

### Phase 6-bringup: Deployment Bring-Up
- **Skill:** dev-cf-workers-deploy
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Establish the Worker, wire Workers Builds, poll the first build, and verify `workers.dev`

**Actions:**
1. Skill validates env, registry, deploy config, and Wrangler version
2. Skill runs `wrangler deploy` with explicit Cloudflare env
3. Skill connects the GitHub repository to Workers Builds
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
3. When site review is active, skill commits the static-only config, awaits its source build, and proves the widget absent before any DNS mutation
4. Skill attaches Worker custom domains, creates the canonical redirect, and verifies the canonical host

**Hard gate:** Go-live is blocked until the config-sync smoke chooses the durability model.

When `emdash-cms` is selected, run the on-demand `go-live-checks` route right after `deployment-go-live` and before `seo-audit-offer`, and `client-acceptance` after the client gets access.

### Phase 6r: Site Client Review
- **Skill:** dev-lens-connector (checkpoint owner), with `dev-assemble-batch` for repairs and an explicit earlier-phase dispatch to dev-cf-workers-deploy
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Run the client's real built-site sign-off round on the verified workers.dev deployment

The review link may open while an earlier phase still waits: draft the Lens `site-review` step direct. Client fixes start only when `site-client-review` is the current phase. The review deploy remains the `deployment-bringup` dispatch named in the first pass below.

**First pass:** dispatch `deployment-bringup` with `route: review-deploy`, `deploy_action: review_deploy` and `affected_files: []`, register the exact staging host, verify local/served identity plus exactly-once wrapper markers, and open one review link at the host root.

**Fix loop:**

1. Pull a snapshot with `dev-lens-connector` at `site-client-review`, using `route: pull`.
2. Dispatch the phase's `repairs_with` worker, `dev-assemble-batch`, at `site-client-review` with `kind: site_annotations`. Set the repairs envelope's `output_dir` to the workspace deliverables directory shared by `writing/` and `development/`. This gives the batch a write window over the writer pages and project. Set the unit's `path` to `development/[project]/site-review/_applied-annotations.json`, the proof artifact the round produces. Set `project_path` and `annotations_path` relative to `output_dir`. Put the round's open annotation ids in `items`.
3. Use the successful repair log's outputs. Dispatch the earlier `deployment-bringup` phase with `route: review-deploy`, `deploy_action: review_deploy`, and the reported project-relative `affected_files`, including rewritten page data for derived edits. Writer and composition paths stay in `edit_evidence.source_files`.
4. Refresh site identity and widget verification. Dispatch `dev-lens-connector` at `site-client-review` with `route: resolve` and the produced `applied_annotations_path`. Repeat until the operator relays client approval.

**Hard gates:** source proof is appended only after Astro build/regression success; review deploy must verify the exact remote production commit and successful staging probe; closure requires supplied proof or a confirmed operator reason. Review state lives under `/.spec/workspaces/[workspace]/deliverables/development/[project]/site-review/`, outside the deployed project tree.

---

### Phase 6a: Analytics Apply (2 sub-phases)

Phase group with hard gate preflight. See SPLIT-03 in phase-decomposition-rules.md.

- **Skill:** arch-create-analytics-config
- **Type:** artifact
- **Purpose:** Configure the client's existing GTM container and GA4 property via Google APIs and publish the container

**Input (shared across sub-phases):**
- `project_slug` from project context
- `website_url` (verified `workers.dev` URL produced by `deployment-bringup`)
- `analytics_config_path` from Phase 4e (re-uses existing desired state)
- `deliverable_dir` from Phase 4e (writes `outputs.json` alongside existing files)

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
- **Purpose:** Execute the branch recorded in `analytics-apply-branch.json`: an `apply-elected` decision publishes GTM/GA4 resources via API and writes outputs, a `declined` decision writes the console import with zero API calls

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
| 1 | (manual) | user | Operator-supplied or agent-filled files |
| 1r | write-research-voc | artifact | /.spec/shared/business/voc/research.md |
| 1k | arch-research-keywords | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml |
| 1c | arch-extract-competition-data | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/competition/report.yaml |
| 2 | arch-create-ia | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/ |
| 2b-p | arch-create-wireframe (prep) | artifact | Evidence, unit inputs + batch assignments |
| 2b-b | arch-template-build-batch (execution) | artifact | Topic cards per read |
| 2b-f | arch-create-wireframe (finalize) | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/wireframes/ |
| 2c | test-audit-technical-seo (planning) | artifact | /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/ |
| 3a | write-content (prep) | artifact | Content plan + batch assignments |
| 3b | write-batch (execution) | artifact | /.spec/workspaces/[workspace]/deliverables/writing/ |
| 3c | write-content (finalize) | artifact | Manifest sync |
| 3c-r | write-review-copy (website) | log | Pages edited in place + edit log |
| 4a | design-create-design-system | artifact | /.spec/workspaces/[workspace]/deliverables/design/ |
| 4a-audit | test-audit-design-impeccable | artifact | /.spec/workspaces/[workspace]/deliverables/testing/impeccable/ |
| 4b | design-create-mockup | artifact | /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/ |
| 4b-v | test-verify | log | /.spec/workspaces/[workspace]/logs/ |
| 4b-audit | test-audit-design-impeccable | artifact | /.spec/workspaces/[workspace]/deliverables/testing/impeccable/ |
| 4b-r | dev-lens-connector | artifact | /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/_lens-review/ |
| 4b-f | design-create-mockup (refine) | artifact | final.html + _applied-annotations.json beside the chosen variant |
| 4c | design-create-components | artifact | /.spec/workspaces/[workspace]/deliverables/design/components/ |
| 4c-audit | test-audit-design-impeccable | artifact | /.spec/workspaces/[workspace]/deliverables/testing/impeccable/ |
| 4d | design-create-compositions (prep/finalize) + design-compose-batch | artifact | /.spec/workspaces/[workspace]/deliverables/design/compositions/ |
| 4d-audit | test-audit-design-impeccable | artifact | /.spec/workspaces/[workspace]/deliverables/testing/impeccable/ |
| 4e | arch-create-analytics-config (plan) | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/ |
| 5a | dev-build-astro (data-extraction prep/execution/finalize) | log | Collection schemas + JSON data |
| 5b | dev-build-astro (component-build) | log | Astro components |
| 5c | dev-build-astro (page-assembly-prep/finalize) + dev-assemble-batch | log | Assembled Astro source + change log |
| 5d | test-audit-technical-seo (validation) | artifact | /.spec/workspaces/[workspace]/deliverables/testing/seo-audits/ |
| 6-prep | dev-cf-workers-deploy (prep) | artifact | Deploy config + preview-safe wrangler.jsonc |
| 6-bringup | dev-cf-workers-deploy (bring_up) | log | Verified workers.dev URL |
| 6a | arch-create-analytics-config (preflight) | artifact | Credential/env validation |
| 6b | arch-create-analytics-config (execute) | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/ |
| 6r | dev-lens-connector | artifact | /.spec/workspaces/[workspace]/deliverables/development/[project]/site-review/ |
| 6-go-live | dev-cf-workers-deploy (go_live) | log | Custom-domain cutover evidence |

## Handoffs

### Phase 1 → Phase 1r (Info Gathering Research)
**Context to pass:**
- `business_data_path`: `/.spec/shared/business/`
- `outputs.deliverable_dir` for the drafts and `outputs.business_paths: ["/.spec/shared/business/voc/research.md", "/.spec/shared/business/facts/local.md"]`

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
- Place facts at `/.spec/shared/business/facts/local.md`
- Business name and type (PLB or SAB)
- Location list with addresses
- Service list with categories
- Target audience profile
- Goals and KPIs

**Validation criteria:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml` exists
- `/.spec/workspaces/[workspace]/deliverables/architecture/competition/report.yaml` exists
- `/.spec/shared/business/business/info.md` exists and has business type
- At least one location or service area defined
- Goals defined

**Failure action:** block

### Phase 2 → Phase 2b-p → Phase 2b-b → Phase 2b-f (Wireframing)
**Context to pass:**
- IA site tree (`ia_path`), navigation (`navigation_path`), page plan (`page_plan_path`) and competitor marks (`competitor_marks_path`)
- Competition report (`competition_report_path`)
- Business folder (`business_data_path`), business type and scope
- Evidence dir (`evidence_path`) and wireframes dir (`output_path`)
- `wireframing` runs the batch assignments from `wireframing-prep`. `wireframing-finalize` runs once after every batch completes

**Validation criteria:**
- `ia/[project].md` exists
- `ia/navigation.md` exists
- Template types assigned to all pages

**Failure action:** retry

### Phase 2b-f → Phase 2c (SEO Planning)
**Context to pass:**
- Complete IA structure (`ia/[project].md`)
- Page inventory with target keywords
- Business name and type

**Validation criteria:**
- `ia/[project].md` exists
- Target keywords assigned to all pages
- Wireframe files exist for each non-homepage template type

**Failure action:** retry

### Phase 2c → Phase 3a (Content Writing Prep)
**Context to pass:**
- Complete IA structure (`ia/[project].md`)
- Navigation structure (`ia/navigation.md`)
- Wireframe deliverables (`wireframes_path`) — canonical section names and order per template type
- Template type list with pageType classifications
- SEO meta mapping (for title alignment)

**Validation criteria:**
- `ia/[project].md` exists
- `ia/navigation.md` exists
- wireframes directory exists with section-list files
- All pages have template assignments and pageType classifications
- meta-mapping.md exists from Phase 2c

**Failure action:** retry

### Phase 3a → Phase 3b (Content Writing)
**Context to pass:**
- Content plan and batch assignments from prep
- All inputs from Phase 3a (pass-through)

**Validation criteria:**
- Content plan exists with batch assignments
- All pages assigned to batches

**Failure action:** retry

### Phase 3b → Phase 3c → Phase 3c-r → Phase 4a (via verify)
**Context to pass:**
- `content-writing-review` gets the finalize handoff as `previous_phase_handoff_path` and the writer brief as `writer_brief_path`
- All page content files
- Brand assets location
- Business type/industry

**Validation criteria:**
- Content exists for every page in IA
- Keywords assigned match IA

**Failure action:** retry

### Phase 4a → Phase 4b
**Context to pass:**
- Design system tokens
- Written content location
- `media_path` (when `/.spec/shared/business/media/web/photos/` contains files)

**Validation criteria:**
- design-system.md exists
- tokens.yaml exists

**Failure action:** retry

### Phase 4b → mockups-content-verify → mockups-impeccable-audit → Phase 4b-r (Lens Client Review)
**Context to pass:**
- `variants_dir`: audited variants directory from Phase 4b
- `deliverable_dir`: the mockups deliverable directory
- `phase_handoff_path`: the `mockups-prep` handoff (design-create-mockup prep)

**Validation criteria:**
- At least one variant HTML exists
- Mockup content coverage passed
- Mockup impeccable audit passed
- Partner identity exists at `.spec/shared/infrastructure/partner.yaml`

**Failure action:** retry

### Phase 4b-r → Phase 4b-f (Mockups Refine)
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

### Phase 4b-f → Phase 4c (Design Components)
**Context to pass:**
- Chosen variant HTML path (`final.html`, the operator-approved refined canon from Phase 4b-f)
- Design system tokens
- Content object
- Page list from IA
- `media_path` (when `/.spec/shared/business/media/web/photos/` contains files)
- `business_scope` from shared business data
- `industry` from shared business data

**Validation criteria:**
- `final.html` exists at the `chosen_variant_path` the blueprint consumes
- Refine checkpoint approved (operator approval given; batch resolve dispatched)
- tokens.yaml exists

**Failure action:** retry

### Phase 4c → Phase 4d (Composition Maps)
**Context to pass:**
- Component library from Phase 4c
- Written content from Phase 3
- IA deliverable (page list, template types)
- Design system tokens
- `media_path` (when `/.spec/shared/business/media/web/photos/` contains files)

**Validation criteria:**
- Component library files exist and the component audit passed
- Written content exists for all pages
- IA deliverable exists

**Failure action:** retry

### Phase 4d → Phase 4e (Analytics Configuration)
**Context to pass:**
- Business goals from `/.spec/shared/business/goals/conversion.md`
- Page inventory from IA (routes, template types)
- `media_path` (pass-through for chain continuity)

**Validation criteria:**
- Composition maps exist for all pages
- Goals defined in `/.spec/shared/business/goals/conversion.md`

**Failure action:** retry

### Phase 4e → Phase 5a/5b (Development: Data Extraction + Component Build)
**Context to pass:**
- `component_library_path`: `/.spec/workspaces/[workspace]/deliverables/design/components/[project]/` (`_component-library.html` + `_component-map.json`)
- `composition_maps_path`: `/.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/`
- `meta_mapping_path`: `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md`
- `schema_recommendations_path`: `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md`
- `design_system_path`: design system tokens path
- `media_path` (when `/.spec/shared/business/media/web/photos/` contains files)
- Content files
- Asset manifest
- SEO meta mapping from Phase 2c
- Schema recommendations from Phase 2c via `schema_recommendations_path`
- `analytics_config_path`: `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`
- Implementation guide path

**Validation criteria:**
- `_component-map.json` exists with component definitions
- Composition maps exist for all pages in `compositions/[project]/`
- Content integrated (no lorem ipsum)
- meta-mapping.md accessible
- schema-recommendations.md accessible via `schema_recommendations_path`
- analytics-config.yaml exists

**Failure action:** retry

### Phase 5c → Phase 5d (SEO Validation)
After assembly, `development-forms-declaration` declares the forms, `development-build-verify` builds and checks the site, and `development-render-verify` reviews the rendered pages before SEO validation.

**Context to pass:**
- Built website URL or codebase path
- Prior meta mapping from Phase 2c (for verification)
- Business name and type
- `analytics_config_path`: `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`

**Validation criteria:**
- Website is built and accessible
- All templates implemented
- meta-mapping.md path provided
- analytics-config.yaml exists

**Failure action:** retry

### Phase 5d → Phase 6-prep (Deployment Prep)
**Context to pass:**
- Built website location (codebase path)
- Deployment instructions (hosting platform)
- Business name (for deployment confirmation)

**Validation criteria:**
- SEO audit passed (no Critical findings)
- All pages implemented and accessible locally

**Failure action:** block

### Phase 6-bringup → Phase 6a (Analytics Apply Preflight)
**Context to pass:**
- `project_slug` from project context
- `website_url` (verified `workers.dev` URL from `deployment-bringup`)
- `analytics_config_path`: `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`
- `deliverable_dir`: `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/`

**Validation criteria:**
- User confirmed website is live at production URL
- `analytics-config.yaml` exists from Phase 4e

**Failure action:** block

### Phase 6a → Phase 6b (Analytics Apply Execute)
**Context to pass:**
- All inputs from Phase 6a (pass-through)
- Preflight branch artifact and integrations validation results

**Validation criteria (checked in preflight):**
- Preflight records `decision: apply-elected` in `analytics-apply-branch.json` with `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` and `GOOGLE_OAUTH_REFRESH_TOKEN` in `.env` and a passing read-only access check, or `decision: declined` when the operator asked for the JSON container import. A declined run does not require OAuth credentials
- Integrations file exists: `/.spec/shared/business/integrations/google-analytics.yaml` with `gtm.container_public_id`, `ga4.measurement_id`, and `ga4.property_id` (written at info-gathering)

**Failure action:** block on failed preflight or a missing branch artifact; otherwise execute the recorded branch

### SEO Tail to URL Indexing
**Context to pass:**
- `canonical_domain` resolved from the production domain confirmed during `deployment-go-live`
- `sitemap_url` when the deployed site uses a non-default sitemap location
- Accept path evidence from `seo-audit-call` when the Technical SEO Audit excursion runs
- Decline path evidence from `seo-audit-offer` when the operator skips the audit; this path still carries `canonical_domain` directly to `url-indexing-quote`

**Validation criteria:**
- The production canonical host is known before indexing
- `canonical_domain` is present for `phases/index-from-sitemap`
- Both terminal handoff paths reach `url-indexing-quote`: `seo-audit-call` through `PCC-LBW-915` and `seo-audit-offer` through `PCC-LBW-916`

**Failure action:** block

Before dispatching `url-indexing-quote`, ask the operator to choose `prime`, `monkey` or `none` and pass the choice as `indexer`. Both the completed audit via `seo-audit-call` and the declined audit via `seo-audit-offer` pass the production `canonical_domain` from `deployment-go-live` and any `sitemap_url` override to the quote. The checkpoint approves the resulting quote.

## User Checkpoints

1. **After Phase 1 (Info Gathering):** Confirm all business info provided
2. **After Phase 2 (IA):** Approve on one screen before wireframing begins: keyword groups, page list, every merge with its reason, title suggestions, geo pages with their office and fact count, and areas with no fact (no page yet)
3. **After Phase 4b-r (Lens Client Review):** Relay the client's chosen variant and edits-done; the orchestrator then pulls the annotation snapshot
4. **After Phase 4b-f (Mockups Refine):** Loop back to Lens Client Review for another round, or approve the refined canon (one batch confirmation resolves the annotations)
5. **After Phase 6-prep (Deployment Prep):** Approve publishing the prepared outputs to the production branch for Workers bring-up
6. **After Phase 6r (Site Client Review):** Relay annotations-done for each fix round, then relay client approval to leave the loop
7. **After `seo-audit-offer` (SEO Audit Offer):** Decide whether to run the Technical SEO Audit excursion
8. **After `url-indexing-quote` (URL Indexing Quote):** Approve the free quote (new pages, already-paid pages, cost, balance, chosen indexer) to spend `indexer: prime | monkey | none`; `none` quotes no pages and the paid step then ends with no call. SKIP is refused.
9. **After `url-indexing` (URL Indexing):** Review accepted URL submissions, rejected URLs, tracking IDs, and remaining indexer credits; when the Technical SEO Audit ran, start `website/technical-seo-fix` next as its own walk, and after its fixes are live resubmit changed URLs through `dev-index-urls` Direct Mode

**Note:** Intermediate skill subphases continue without typed confirmation; only the top-level IA boundary, the Lens operator loop, deployment prep, and retained manual or terminal operator decisions remain checkpoints.

## Constraints

1. One deliverable per phase
2. Include Handoff Notes in all outputs
3. PLB-specific: Locations must appear before Services in navigation
4. SAB-specific: Service areas follow service pages
5. All pages must have assigned keywords from IA
6. max-retries: 3
7. require-qa-logs: true
8. require-handoff-notes: true

## Prerequisites

### Required Skills
| Skill | Status | Category | Notes |
|-------|--------|----------|-------|
| arch-research-keywords | Exists | architecture | `/.claude/arch-research-keywords/` |
| arch-extract-competition-data | Exists | architecture | `/.claude/arch-extract-competition-data/` |
| arch-create-ia | Exists | architecture | `/.claude/arch-create-ia/` |
| arch-create-wireframe | Exists | architecture | `/.claude/arch-create-wireframe/` |
| test-audit-technical-seo | Exists | testing | `/.claude/test-audit-technical-seo/` (v2.0.0 with planning mode) |
| write-research-voc | Exists | writing | `/.claude/write-research-voc/` |
| write-content | Exists | writing | `/.claude/write-content/` |
| write-review-copy | Exists | writing | Route `website`, phase `content-writing-review` |
| design-create-design-system | Exists | design | `/.claude/design-create-design-system/` |
| design-create-mockup | Exists | design | `/.claude/design-create-mockup/` |
| dev-lens-connector | Exists | development | `/.claude/dev-lens-connector/` |
| design-create-components | Exists | design | `/.claude/design-create-components/` |
| design-create-compositions | Exists | design | `/.claude/design-create-compositions/` |
| dev-build-astro | Exists | development | `/.claude/dev-build-astro/` |
| arch-create-analytics-config | Exists | architecture | `/.claude/arch-create-analytics-config/` (v3.1.0 plan + apply mode) |
| dev-index-urls | Exists | development | `/.claude/dev-index-urls/` |

### Required Folders
- `/.spec/shared/business/` - Business input workspace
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

This blueprint covers the local business website workflow through deployment and analytics activation. Key points:

1. **Info gathering is critical** - All business info must be collected before IA begins
2. **Wireframing before SEO and content** - `wireframing-prep`, the parallelizable `wireframing` batch and `wireframing-finalize` produce the section structure that feeds into content writing and downstream phases
3. **SEO planning before content** - Meta mapping informs content structure and title alignment
4. **Content writing is a 3-sub-phase group** - Prep (plan + batch assignments), parallelizable batch execution, then finalize (manifest sync)
5. **Design phase lane** - Design system → homepage mockup variants → Lens client review ⇄ mockups refine → component extraction → composition maps
6. **Simplified wireframes define section structure; composition maps assign components to those sections** - Per-page JSON files map written content to design components with section order, rationale, and image assignments
7. **Mockups use real content** - No lorem ipsum; writer delivers before mockups
8. **Client preview via Lens** - Client preview and annotation happen in the `lens-client-review` phase via the partner mockup host (Lens); variants are not deployed separately for preview. The `mockups-refine` phase turns annotations into the `final.html` canon; the loop repeats until the operator approves
9. **Development is a 7-sub-phase group** - Data prep derives page JSON. Component build completes before the zero-unit manifest close and finalization. Page assembly follows the cohort.
10. **SEO validation gates deployment** - Site must pass technical SEO audit before going live
11. **Meta mapping carries through** - Generated in Phase 2c, implemented in Phase 5, verified in Phase 5d
12. **Analytics config before development** — GTM/GA4/Clarity specs generated in Phase 4e (plan), implemented in Phase 5 via `analytics/apply-config` subroutine
13. **Deployment is automated through Workers** — After SEO validation passes, run prep, operator approval, bring-up, built-site Lens review, then go-live; serve-time review injection is removed and proved absent before cutover
14. **Analytics apply is a 2-sub-phase group** — Preflight checks credentials/environment, then execute configures the client's existing GTM container and GA4 property via API. Requires OAuth credentials only for `decision: apply-elected`; `decision: declined` generates the GTM import without OAuth. The live URL is passed to the skill for GSC site verification
