---
name: national-brand-website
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
    route: national-brand
  - name: competition-research
    skill: arch-extract-competition-data
    checkpoint: false
    route: national-brand
  - name: information-architecture
    skill: arch-create-ia
    checkpoint: true
    route: national-brand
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
    route: planning-national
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
    inputs:
      analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml
    route: validation-national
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

# National Brand Website

End-to-end workflow for creating a website for a national brand: SaaS, e-commerce, nationwide services, media companies. SEO strategy is topical authority and content clusters rather than geographic proximity.

## Metadata
- **Name:** national-brand-website
- **Version:** 2.0.0
- **Complexity:** Sequential with parallel sub-phases, explicit verification phases, a client review ⇄ refine loop, optional SEO excursion tail, and terminal URL indexing
- **Business Models:** B2B, B2C, B2B2C, D2C

## Entry

New projects enter at `project-init` (index 0). A returning operator may re-enter at any declared `entry_phases` entry (`wireframing-prep`) through the `--at <phase>` flag on `enter-blueprint.ts` or `/admin-select-blueprint`.

## Workflow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER REQUEST                             │
│        "Create website for [national brand name]"                │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    PHASE 0: PROJECT INIT                         │
│  • Orchestrator changes config.md type to project                │
│  • Creates /.spec/shared/business/ folder structure (national)              │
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
│  • Skill: write-research-voc (route: default)                    │
│  • Saves sourced customer quotes to voc/research.md              │
│  • Reuses a current file, refreshes a stale one                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│              PHASE 1k: KEYWORD RESEARCH                          │
│  • Skill: arch-research-keywords (route: national-brand)         │
│  • Pulls keyword ideas and volumes from DataForSEO               │
│  • Saves phrases per service, solution, industry and homepage    │
│  • No checkpoint                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│              PHASE 1c: COMPETITION RESEARCH                     │
│  • Skill: arch-extract-competition-data (route: national-brand) │
│  • Reads Google pages 1-2 per head term, no place               │
│  • Runs in the operator's Chrome, one search at a time          │
│  • No checkpoint                                                │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│               PHASE 2: INFORMATION ARCHITECTURE                  │
│  • Skill: arch-create-ia (scope: NATIONAL)                      │
│  • Solution hierarchy, industry verticals, content hubs          │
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
│  • Skill: test-audit-technical-seo (scope: planning)             │
│  • Meta mapping, H1s, schema recommendations                     │
│  • No checkpoint                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│             PHASE 3: CONTENT WRITING (phase group)               │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  3a: CONTENT-WRITING-PREP                                  │  │
│  │  • Skill: write-content (scope: prep)                      │  │
│  │  • Extract unit specs, batch assignments                   │  │
│  │  • Verification follows                                         │  │
│  └────────────────────────────────────────────────────────────┘  │
│                              │                                   │
│                              ▼                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  3b: CONTENT-WRITING                                       │  │
│  │  • Skill: write-batch (scope: execution)                   │  │
│  │  • Batch writer execution (parallelizable)                 │  │
│  │  • automated continuation                                  │  │
│  └────────────────────────────────────────────────────────────┘  │
│                              │                                   │
│                              ▼                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  3c: CONTENT-WRITING-FINALIZE                              │  │
│  │  • Skill: write-content (scope: finalize)                  │  │
│  │  • Syncs manifest from disk                                │  │
│  └────────────────────────────────────────────────────────────┘  │
│                              │                                   │
│                              ▼                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  3c-r: CONTENT-WRITING-REVIEW                              │  │
│  │  • Skill: write-review-copy (route: website)               │  │
│  │  • Fixes copy defects in place and logs each edit          │  │
│  └────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   PHASE 4a: DESIGN SYSTEM                        │
│  • Skill: design-create-design-system                            │
│  • Creates Tailwind design tokens, color system, typography      │
│  • Continues without typed confirmation                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     PHASE 4b: MOCKUPS                            │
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
│                   PHASE 4c: DESIGN COMPONENTS                    │
│  • Skill: design-create-components                               │
│  • Extracts component library from chosen variant                │
│  • Produces _component-library.html + _component-map.json        │
│  • Continues without typed confirmation                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│               PHASE 4d: COMPOSITION MAPS                         │
│  • Prep: design-create-compositions (route: prep)                │
│  • Execution: design-compose-batch (parallelizable)              │
│  • Finalize: design-create-compositions (route: finalize)        │
│  • Per-page composition JSON mapping content to components       │
│  • No checkpoint                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                PHASE 4e: ANALYTICS CONFIGURATION                 │
│  • Skill: arch-create-analytics-config (scope: plan)             │
│  • GTM container, GA4 property, Clarity config                   │
│  • Funnel-oriented (MQL/SQL/demo/trial tracking)                 │
│  • No checkpoint                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│              PHASE 5: DEVELOPMENT (phase group)                  │
│                                                                  │
│  ┌──────────────────────────┐  ┌──────────────────────────────┐  │
│  │ 5a: DATA EXTRACTION      │  │ 5b: COMPONENT BUILD          │  │
│  │ • dev-build-astro         │  │ • dev-build-astro            │  │
│  │   (scope: data-extraction)│  │   (scope: component-build)   │  │
│  │ • Content extraction      │  │ • Astro component build      │  │
│  │   prep/close/finalize     │  │ • parallel-with: 5a          │  │
│  │   via dev-build-astro     │  │ • Verification follows            │  │
│  │ • Verification follows         │  │                              │  │
│  └────────────┬─────────────┘  └──────────────┬───────────────┘  │
│               └──────────────┬────────────────┘                  │
│                              ▼ (barrier)                         │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  5c: PAGE ASSEMBLY                                         │  │
│  │  • dev-assemble-batch (scope: page-assembly)               │  │
│  │  • Page assembly prep/batch/finalize via dev-build-astro   │  │
│  │  • Then declare forms, build and verify the rendered site  │  │
│  │  • automated continuation                                  │  │
│  └────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  PHASE 5d: SEO VALIDATION                        │
│  • Skill: test-audit-technical-seo (scope: validation)           │
│  • Technical SEO audit + content cluster link validation         │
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
┌─────────────────────────────────────────────────────────────────┐
│            PHASE 6a: ANALYTICS APPLY (phase group)               │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  6a-i: ANALYTICS-APPLY-PREFLIGHT                           │  │
│  │  • Skill: arch-create-analytics-config (scope: preflight)  │  │
│  │  • Credential check, workspace resolution                  │  │
│  │  • Verification follows                                         │  │
│  └────────────────────────────────────────────────────────────┘  │
│                              │                                   │
│                              ▼                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  6a-ii: ANALYTICS-APPLY-EXECUTE                            │  │
│  │  • Skill: arch-create-analytics-config (scope: execute)    │  │
│  │  • Creates GTM container and GA4 property via API          │  │
│  │  • Publishes container version                             │  │
│  │  • automated continuation                                  │  │
│  └────────────────────────────────────────────────────────────┘  │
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

**Phase Index**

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
| `development-data-extraction-prep` | dev-build-astro | data-extraction-prep | No |
| `development-data-extraction` | dev-build-astro | data-extraction | No |
| `development-component-build` | dev-build-astro | component-build | No |
| `development-data-extraction-finalize` | dev-build-astro | data-extraction-finalize | No |
| `development-foundation-verify` | test-verify | verification | No |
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
| `deployment-go-live` | dev-cf-workers-deploy | go_live | No |
| `seo-audit-offer` | manual | user | Yes |
| `seo-audit-call` | manual | system | Yes |
| `url-indexing-quote` | dev-index-urls | skill | Yes |
| `url-indexing` | dev-index-urls | skill | Yes |

**Extension point.** `journey-strategy-buildout` may attach after `info-gathering-research`. When the operator selects it, the full gated Journey Strategy audit (six operator gates) plus a distill phase run between `info-gathering-research` and `keyword-research`, making phase 1r→1k a multi-gate, potentially multi-day pause. When it is not selected, the sequence above is unchanged.

**Extension point.** `emdash-cms` may attach after `analytics-apply-execute`. When the operator selects it, the six launch phases run between `analytics-apply-execute` and `deployment-go-live`. The on-demand `go-live-checks` route runs right after `deployment-go-live` and before `seo-audit-offer`, and `client-acceptance` runs after the client gets access. When it is not selected, the sequence above is unchanged.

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
│   ├── info.md              # Company name, model (B2B/B2C/B2B2C/D2C), industry, year founded
│   ├── usp.md               # Value proposition, differentiators, positioning
│   └── competitors.md       # Competitive landscape, feature comparison
├── solutions/
│   ├── categories.md        # Solution/product categories (3-7)
│   └── [solution-slug].md   # Features, benefits, use cases per solution
├── industries/
│   ├── overview.md          # Target industries/verticals
│   └── [industry-slug].md   # Industry pain points, use cases, terminology
├── customers/
│   ├── segments.md          # Buyer personas / ICP profiles
│   ├── case-studies/
│   │   └── [company-slug].md  # Customer story with metrics and outcomes
│   └── testimonials.md      # Customer quotes, logos
├── voc/
│   └── research.md          # Written by info-gathering-research, not by the owner
├── team/
│   ├── overview.md          # Leadership, culture, mission
│   └── [member-slug].md     # Bio, role (optional)
├── brand/
│   ├── guidelines.md        # Colors, fonts, visual identity
│   ├── voice.md             # Brand voice, messaging framework
│   └── assets/              # Logo, product screenshots, hero images
├── content/
│   ├── topics.md            # Content pillar topics for blog/resources
│   └── existing-content.md  # Existing content to migrate or reference
├── media/
│   ├── photos/              # Team photos, office, product shots
│   └── credentials.md       # Awards, press mentions, partnerships
└── goals/
    ├── audience.md          # Target audience profiles by segment
    ├── conversion.md        # CTAs by funnel stage (demo, trial, contact, gated)
    └── metrics.md           # KPIs: MQLs, SQLs, demos booked, trials started
```

---

### Phase 1: Info Gathering
- **Skill:** Manual
- **Type:** system
- **Checkpoint:** Yes
- **Purpose:** Collect all business information. The operator supplies it, or the agent fills it when the operator asks during info-gathering

**Actions:**
1. Orchestrator presents folder structure to user
2. The operator populates the files, or asks the agent in the main session to fill them
3. Orchestrator validates required files exist, including the privacy-context record (`/.spec/shared/business/legal/privacy-context.yaml` — territories, consent regions, governing law, Clarity on/off, source/confirmation)
4. The main session writes the business facts records.
   1. Save both DataForSEO location lists into `/.spec/shared/dataforseo/` unless already there: `bun run integration dataforseo locations --country <country the research covers> --out .spec/shared/dataforseo` and the same with `--list ads` (`locations-<country>.json`, `locations-ads-<country>.json`).
   2. `Write` `/.spec/shared/business/facts/services.yaml` and `facts/market.yaml` only when the operator gives them (shapes in `admin-add-business-records`).
   3. List trust candidates from the raw business files the operator supplied, old-website claims included: licences, insurance, guarantees, pricing stance, and disclosures with the pageTypes they must appear on, each with where it was found. Show them. The operator confirms, corrects or rejects each.
   4. Write `/.temp/business-facts/trust-confirmation.yaml` `{candidates: [{fact, text, page_types?, source, confirmed: true|false}]}`. When nothing is confirmed, write no `facts/trust.yaml` and skip the next sub-step.
   5. Run `bun .claude/skills/admin-add-business-records/scripts/build-trust-facts.ts --confirm .temp/business-facts/trust-confirmation.yaml --business .spec/shared/business` and `Write` its stdout to `/.spec/shared/business/facts/trust.yaml`. `RECORD_EXISTS` means a confirmed record is already saved: keep it.
   6. Run the check `bun .claude/skills/admin-add-business-records/scripts/check-business-facts.ts --business .spec/shared/business --scope national --serp-list .spec/shared/dataforseo/locations-<country>.json --ads-list .spec/shared/dataforseo/locations-ads-<country>.json`. Fix and rerun until it prints `ok`.
5. Orchestrator runs the photo intake optimizer (`bun .claude/skills/_shared/scripts/photo-intake-optimizer.ts --spec-root <project>`) so supplied photos become managed WebP derivatives plus `photo-map.json`; checkpoint approval refuses without a current complete result. Unsupported uploads (HEIC, animated, multipage TIFF) go through residue triage: name each file with the fix `export as JPEG` and wait for the operator's per-problem answer
6. Orchestrator declares each planned video use in `/.spec/shared/business/media/video-uses.json` from the brief (a `role` of `uncertain` is allowed), then runs the video intake optimizer (`bun .claude/skills/_shared/scripts/video-intake-optimizer.ts --spec-root <project>`) after the photo optimizer so declared videos become managed H.264 MP4 derivatives plus `video-map.json`; checkpoint approval refuses without a current complete result. Post-encode holds (missing or rejected quality judgment, missing or stale listening review) keep their produced bytes and the map's `holds[].candidate` records their output path, hash, captions and poster. The orchestrator judges each candidate by a rendered comparison against its original (extract frames at fixed timestamps with the project ffmpeg and compare), then writes `/.spec/shared/business/media/video-judgments/<use_id>.json` as `{verdict, reasons, recording, compared: {source: {sha256}, output: {sha256}}}` binding the candidate's recorded hashes, and reruns the optimizer (`--judgments` may override the conventional dir). For a content or uncertain use with audio, a named operator or client listens to the retained candidate and the review goes into `video-uses.json` before rerunning, binding `video_revision`/`caption_revision` to the candidate's recorded hashes. Holds (unencodable sources, image-based subtitles, oversized outputs, missing listening reviews) go through residue triage with their named remedies and wait for the operator's per-problem answer.
7. Orchestrator asks whether the client already has a Google Tag Manager container and a GA4 property. When the client lacks any of them, the operator creates only the missing ones in the client's Google account — a web GTM container left unpublished, a GA4 property, and a web stream for the intended production domain — keeping any existing IDs. The orchestrator then writes the GTM container public ID (`gtm.container_public_id`), GA4 measurement ID (`ga4.measurement_id`) and GA4 property ID (`ga4.property_id`) to `/.spec/shared/business/integrations/google-analytics.yaml`, before the build
8. User confirms all info provided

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
- **Route:** `national-brand`
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Find the search phrases for each service, solution and industry and the homepage from real search data, before information architecture

**Input:**
- `business_data_path`: `/.spec/shared/business/`
- `serp_list`: `/.spec/shared/dataforseo/locations-<country>.json`
- `ads_list`: `/.spec/shared/dataforseo/locations-ads-<country>.json`
- Optional `language`: the operator's chosen search language code, passed to keyword research when one is given

**Handoff outputs:**
- `outputs.deliverable_dir`: `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml`: head terms per service, solution and industry for the national area, the homepage term and page queries (no town phrases on this route)

**DataForSEO cost:** The skill calls the paid DataForSEO `keyword-ideas` and `search-volume` commands, so both DataForSEO names must be in the project `.env`. Every call carries `--max-cost` set to `max_cost_usd_per_call` in the skill settings ($1.00). A rerun reuses the saved answers in the run folder at $0. The execution log records the spend.

---

### Phase 1c: Competition Research
- **YAML:** `competition-research`
- **Skill:** arch-extract-competition-data
- **Route:** `national-brand`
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
- **Scope:** NATIONAL
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Design website structure — solution hierarchy, industry verticals, content hub, URL hierarchy, navigation

**Input:**
- Keyword phrases (`phrases_path`: keywords `phrases.yaml`)
- Competition report (`competition_report_path`: competition `report.yaml`)
- All files from `/.spec/shared/business/` (`business_data_path`)
- Business model (B2B/B2C/B2B2C/D2C) from `facts/market.yaml`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/[project].md` — site tree (`ia_path`)
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/navigation.md` — navigation structure (`navigation_path`)
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml` — page plan (`page_plan_path`)
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/competitors.yaml` — competitor marks (`competitor_marks_path`)
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/suggestions.yaml` — title suggestions

**Key Differences from Local:**
- Solution-first navigation (not location-first)
- Content hub architecture (pillar + spoke pages)
- Solution, industry and resource hubs, with URLs per the URL Rule in arch-create-ia `kit/contracts.md`
- Industry vertical pages alongside solution pages
- Resource/blog section architecture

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
- **Purpose:** Generate SEO meta tags, H1s and schema recommendations from the page plan and wireframes

**Input:**
- IA deliverable (page inventory, target keywords, template types)
- Business name and model from `/.spec/shared/business/business/`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md`
- `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md`

**Generates:**
- Title tags for all pages
- Meta descriptions for all pages (150-160 characters)
- JSON-LD schema templates: Organization, Product, Article, HowTo, BreadcrumbList
- Implementation notes for developer

---

### Phase 3a: Content Writing — Prep
- **Skill:** write-content
- **Scope:** prep
- **Type:** artifact
- **Verification:** Deliverable verification only
- **Checkpoint:** No
- **Purpose:** Extract unit specs, generate batch assignments and manifest from IA and wireframes

**Input:**
- IA deliverable (keywords, page list, content clusters)
- Wireframe deliverables (`wireframes_path`) — canonical section names and order per template type
- SEO meta mapping (for title alignment)
- User files (business info, solutions, industries, customers)
- Customer quotes at `/.spec/shared/business/voc/research.md` (from `info-gathering-research`)

**Output:**
- Unit spec directory, batch assignments, manifest

---

### Phase 3b: Content Writing — Execution
- **Skill:** write-batch
- **Scope:** execution
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Write copy for all pages — solution pages, industry pages, resources, case studies, core pages

**Input:**
- Unit specs, batch assignments, manifest from Phase 3a

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/[page-name].md`

**National Page Types:**
- Solution pages (features, use cases, topical authority vectors)
- Industry pages (vertical pain points, case study references)
- Resource pages (blog posts, guides — informational intent)
- Case study pages (customer stories with metrics)
- Pricing page (tier comparison, feature matrix)
- Core pages (homepage, about, contact)

---

### Phase 3c: Content Writing — Finalize
- **Skill:** write-content
- **Scope:** finalize
- **Type:** artifact
- **Verification:** Deliverable verification only
- **Checkpoint:** No
- **Purpose:** Sync the writing manifest from disk and report per-unit status after all batches complete

---

### Phase 3c-r: Content Writing — Review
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
- **Purpose:** Generate 3 diverse homepage variant mockups for client choice

**Sub-phases:** `mockups-prep` (route `variant-planner`, variant brief planner) → `mockups` (design-variant-batch, parallelizable, one worker per variant) → `mockups-finalize` (route `variant-finalize`, variant assembler).

**Input:**
- Design system tokens
- Written content from Phase 3b
- User data (brand assets, media, testimonials via `business_data_path` discovery)
- Client direction (`client_direction`, hard requirements plus softer guidance; "explore freely" is valid)

**Note:** `business_data_path` is a framework input — always present in handoff. Skills discover what they need via [business-data-discovery.md](../skills/_shared/business-data-discovery.md).

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/`
  - `variant-01-[style].html` through `variant-03-[style].html`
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

**Checkpoint contract:** The checkpoint presents the review link and waits. The operator relays (a) the client's chosen variant in plain words, (b) keep-these for several variants, and (c) edits-done. The orchestrator resolves the relayed pick against the active round's `_lens-review/round-NNN/publish.json` set — the published path and hash — and refuses the relay when it names anything else; a resolvable pick is recorded with `select-mockup.ts` (see Selection machine below). A failed `pull` later keeps the recorded pick — the selection fields are independent of pull state. The orchestrator then dispatches `dev-lens-connector` to `lens-client-review` with `route: pull` on the handoff — a same-phase dispatch, legal while this gate is pending — which copies the annotation snapshot to `_lens-review/round-NNN/annotations.json` and reports that path. When the operator relays a presentation restyle, the orchestrator dispatches `dev-lens-connector` to `lens-client-review` with `route: restyle` on the handoff — a same-phase dispatch, legal while this gate is pending — which repaints the active round's gallery in place and reports the recorded review link. On a one-pick relay, the checkpoint resolves and `mockups-refine` spawns with `chosen_variant_path` (the recorded selection's `selected_artifact_path` when a pick is recorded, `final.html` only when the active round published it) and `annotations_path` (pull's reported path). On a keep-these relay, follow `.claude/workflow/protocols/kept-variants-round.md` while this checkpoint waits instead of spawning refine. At relay, retain the resolved published path, SHA-256 hash, and publish round alongside the saved pick. Before dispatch, re-read the selection record and require both `selected_artifact_path` and `selected_artifact_hash` to equal that relay-time path and hash. Use the whole annotation snapshot pulled for the same publish round. If either selection field or the snapshot round differs, refuse dispatch until the matching selection and snapshot are established. Derive `chosen_variant_path` from that verified record when a pick is recorded, or `final.html` only when the active round published it; the round number does not decide it. Refuse any differing caller-supplied value.

**Selection machine:** A recorded pick lives on the workspace `orchestrator/state.md` frontmatter as `selected_artifact_path`, `selected_artifact_hash`, and `selection_log[]`. `.claude/workflow/scripts/select-mockup.ts` is the single writer of those keys — the Write/Edit guard refuses every other caller — and the mockup count is whatever the variant plan declared (default 3). The operator states the pick in plain words; the orchestrator resolves it against the published set and runs `bun .claude/workflow/scripts/select-mockup.ts select <artifact-path>... --words "<verbatim>" [--variants-dir <dir>]` for one planned variant or operator-made file under the mockups dir, or several distinct planned variants to keep them (the rest retire to `retired_designs`, the operator's words are logged, and no pick is recorded; a repeated or unplanned path is refused by name and changes nothing), or `select-mockup.ts import <outside-path> --source-root <dir> --words "<verbatim>"` for a design living elsewhere (it stages the file plus its local dependency closure into `imported/<slug>-<hash8>/` first). Downstream phases read the active set (`_shared/scripts/active-set.ts`), never a directory census: no selection means the live set (the declared plan minus `retired_designs`), a selection means only the selected artifact. Blueprint re-entry clears all three selection fields and `retired_designs`.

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
- Written content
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
- Written content from Phase 3b
- IA deliverable (page list, pageType classifications)
- Design system tokens

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/`
  - `custom/[page-slug].json` — per-page composition for CUSTOM pages
  - `templates/[template-type].json` — shared content area composition for each template type

**Parallelizable:** Yes (up to 5 agents)

---

### Phase 4e: Analytics Configuration
- **Skill:** arch-create-analytics-config
- **Scope:** plan
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Generate analytics tracking configuration (GTM, GA4, Clarity)

**Input:**
- Business goals from `/.spec/shared/business/goals/conversion.md` and `/.spec/shared/business/goals/metrics.md`
- Page inventory from IA (routes, template types)
- Funnel stages (awareness → consideration → decision)
- Composition maps from Phase 4d (for event placement context)
- Privacy consent scope and Clarity choice from `/.spec/shared/business/legal/privacy-context.yaml`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/gtm-desired-state.json`
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/implementation-guide.md`

**National-Specific Tracking:**
- Funnel stage tracking (MQL, SQL, demo, trial, purchase)
- Content engagement events (resource downloads, video plays)
- Cross-page journey tracking (pillar → spoke → conversion)
- A/B test event framework (pricing page, CTA variants)

---

### Phase 5a: Development — Data Extraction
- **Skill:** dev-build-astro (routes `data-extraction-prep` and `data-extraction-finalize`)
- **Scope:** data-extraction-prep / data-extraction / data-extraction-finalize
- **Type:** log
- **Verification:** Deliverable verification only
- **Checkpoint:** No
- **Purpose:** Prep runs environment checks, schema definition, and `prep/shared-data-prepass` before `prep/derive-page-data`. Follow the [website cohort close](../../../workflow/orchestrator/parallel.md#forkjoin-with-parallel-with) after component build. The finalize step runs `phases/site-media-publish` (the media publisher, `site-media-publisher.ts publish`) after `phases/media-asset-integration` and before `phases/image-prop-wiring`

**Input:**
- Written content from Phase 3bb
- IA deliverable (page list, pageType classifications)
- Design system tokens
- SEO meta mapping from Phase 2c
- Schema recommendations from Phase 2c
- Media assets

**Output:**
- Data extraction directory, navigation artifacts, schema definitions

---

### Phase 5b: Development — Component Build
- **Skill:** dev-build-astro
- **Scope:** component-build
- **Type:** log
- **Verification:** Deliverable verification only
- **Checkpoint:** No
- **Parallel-with:** development-data-extraction
- **Purpose:** Build Astro components from component library (library analysis folded in as prerequisite)

**Input:**
- Component library from Phase 4c (authoritative for individual component internals)
- Design system tokens

**Output:**
- Astro component directory

---

### Phase 5c: Development — Page Assembly
- **Skill:** dev-build-astro (routes `page-assembly-prep`/`page-assembly-finalize`) + dev-assemble-batch
- **Scope:** page-assembly-prep / page-assembly / page-assembly-finalize
- **Type:** log
- **Checkpoint:** No
- **Parallelizable:** Yes (execution)
- **Purpose:** Page assembly prep/batch/finalize + verification. Barrier: requires both data-extraction and component-build complete

**Input:**
- Data directory from Phase 5a
- Components directory from Phase 5b
- Composition maps from Phase 4d (authoritative for section order, backgrounds, decorations per page/template)
- Analytics config from Phase 4e

**Output:**
- Assembled Astro source in the project folder
- Change log

**Developer implements:**
- Title tags and meta descriptions from meta-mapping.md
- JSON-LD schema markup from schema-recommendations.md
- Canonical tags (self-referential by default)
- robots.txt and sitemap.xml
- GTM container script via `analytics/apply-config` subroutine
- dataLayer events per implementation-guide.md
- CSP policy compiled from analytics-config.yaml security.csp_contributions plus forms/fonts/embeds, written pre-build to public/_headers

---

### Phase 5d: SEO Validation
- **Skill:** test-audit-technical-seo
- **Scope:** validation
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Audit built site and verify SEO implementation including content cluster links

**Input:**
- Built website (URL or codebase path)
- Prior meta mapping from Phase 2c
- IA page plan (`parent` routes) and navigation for cluster link checks
- `analytics_config_path`: `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/testing/seo-audits/[YYYY-MM-DD]-[project].md`
- `/.spec/workspaces/[workspace]/deliverables/testing/seo-audits/[YYYY-MM-DD]-[project]-meta-mapping.md`

**Validates:**
- robots.txt configuration
- XML sitemap presence and validity
- Canonical tag implementation
- Title/description implementation matches plan
- Schema markup presence and validity (Organization, Product, Article, FAQ, HowTo)
- Content cluster internal links (pillar ↔ spoke bidirectional)
- HTTPS and security headers
- Mobile-first readiness
- Core Web Vitals baseline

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

---

### Phase 6a-i: Analytics Apply — Preflight
- **Skill:** arch-create-analytics-config
- **Scope:** preflight
- **Type:** artifact
- **Verification:** Deliverable verification only
- **Checkpoint:** No
- **Purpose:** Record the apply/decline election (bound to apply) and, on apply, check the `.env` OAuth keys, the integrations file and analytics-config.yaml, then sign in read-only to find the GTM container and GA4 web stream before any change

The phase binds `inputs.analytics_election: apply`, so the Google API path is the default: the operator only adds `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` and `GOOGLE_OAUTH_REFRESH_TOKEN` to the project-root `.env` (setup: `.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md`). Preflight checks them and signs in read-only to find the GTM container and GA4 web stream. The orchestrator sets `analytics_election: decline` only when the operator asks for the JSON container import for this run, or when the analytics config uses `container.type: ga4-direct` (the API arm configures GTM containers only and halts `APPLY_NEEDS_GTM_CONTAINER`).

**Input:**
- `project_slug` from project context
- `website_url` (verified `workers.dev` URL produced by `deployment-bringup`)
- `analytics_config_path` from Phase 4e (re-uses existing desired state)

**Output:**
- `analytics-apply-branch.json` recording the apply/decline decision

---

### Phase 6a-ii: Analytics Apply — Execute
- **Skill:** arch-create-analytics-config
- **Scope:** execute
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Execute the branch recorded in `analytics-apply-branch.json`: an `apply-elected` decision configures the client's existing GTM container and GA4 property via Google APIs and publishes the container, a `declined` decision writes the console import with zero API calls

**Input:**
- `analytics-apply-branch.json` from Phase 6a-i
- `mode: apply` (must be set explicitly in handoff `inputs.mode`)
- `analytics_config_path` from Phase 4e (re-uses existing desired state)
- `deliverable_dir` from Phase 4e (writes `outputs.json` alongside existing files)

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
| 2 | arch-create-ia | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/ia/ |
| 2b-p | arch-create-wireframe (prep) | artifact | Evidence, unit inputs + batch assignments |
| 2b-b | arch-template-build-batch (execution) | artifact | Topic cards per read |
| 2b-f | arch-create-wireframe (finalize) | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/wireframes/ |
| 2c | test-audit-technical-seo (planning) | artifact | /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/ |
| 3a | write-content (prep) | artifact | Unit specs, batch assignments, manifest |
| 3b | write-batch (execution) | artifact | /.spec/workspaces/[workspace]/deliverables/writing/pages/ |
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
| 5a | dev-build-astro (data-extraction prep/execution/finalize) | log | Data directory, navigation artifacts |
| 5b | dev-build-astro (component-build) | log | Astro component directory |
| 5c | dev-build-astro (page-assembly-prep/finalize) + dev-assemble-batch | log | Assembled Astro source |
| 5d | test-audit-technical-seo (validation) | artifact | /.spec/workspaces/[workspace]/deliverables/testing/seo-audits/ |
| 6-prep | dev-cf-workers-deploy (prep) | artifact | Deploy config + preview-safe wrangler.jsonc |
| 6-bringup | dev-cf-workers-deploy (bring_up) | log | Verified workers.dev URL |
| 6a-i | arch-create-analytics-config (preflight) | artifact | analytics-apply-branch.json |
| 6a-ii | arch-create-analytics-config (execute) | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/ |
| 6-go-live | dev-cf-workers-deploy (go_live) | log | Custom-domain cutover evidence |
| url-indexing-quote | dev-index-urls | artifact | Indexing quote record (new pages, cost, balance) |
| url-indexing | dev-index-urls | artifact | URL indexing submission result |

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
- Business name and model (B2B/B2C/B2B2C/D2C)
- Solution categories and details
- Industry verticals and pain points
- Customer segments (ICP profiles)
- Goals and KPIs

**Validation criteria:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml` exists
- `/.spec/workspaces/[workspace]/deliverables/architecture/competition/report.yaml` exists
- `/.spec/shared/business/business/info.md` exists and has business model
- At least one solution defined in `/.spec/shared/business/solutions/`
- At least one industry defined in `/.spec/shared/business/industries/`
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
- Content hub structure (pillar + spoke assignments)
- Business name and model

**Validation criteria:**
- `ia/[project].md` exists
- Target keywords assigned to all pages
- Content hub structure defined
- Wireframe files exist for each non-homepage template type

**Failure action:** retry

### Phase 2c → Phase 3a (Content Writing — Prep)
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
- Unit spec directory from Phase 3a
- Batch assignments from Phase 3a
- Manifest from Phase 3a

**Validation criteria:**
- Unit spec directory exists and is non-empty
- Batch assignments file exists
- Manifest file exists

**Failure action:** retry

### Phase 3b → Phase 4a
**Context to pass:**
- `content-writing-review` gets the finalize handoff as `previous_phase_handoff_path` and the writer brief as `writer_brief_path`
- All page content files
- Brand assets location
- Business model/industry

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
- Written content
- Page list from IA
- `media_path` (when `/.spec/shared/business/media/web/photos/` contains files)

**Validation criteria:**
- `final.html` exists at the `chosen_variant_path` the blueprint consumes
- Refine checkpoint approved (operator approval given; batch resolve dispatched)
- tokens.yaml exists

**Failure action:** retry

### Phase 4c → Phase 4d (Composition Maps)
**Context to pass:**
- Component library from Phase 4c
- Written content from Phase 3b
- IA deliverable (page list, pageType classifications)
- Design system tokens
- `media_path` (pass-through for chain continuity)

**Validation criteria:**
- Component library files exist and the component audit passed
- Written content exists for all pages

**Failure action:** retry

### Phase 4d → Phase 4e (Analytics Configuration)
**Context to pass:**
- Business goals from `/.spec/shared/business/goals/conversion.md` and `/.spec/shared/business/goals/metrics.md`
- Page inventory from IA (routes, template types)
- Funnel stages
- `media_path` (pass-through for chain continuity)

**Validation criteria:**
- Composition maps produced for all CUSTOM pages and template types
- Goals defined in `/.spec/shared/business/goals/`

**Failure action:** retry

### Phase 4e → Phase 5a/5b (Development — Data Extraction + Component Build)
**Context to pass (shared by both sub-phases):**
- `component_library_path`: `/.spec/workspaces/[workspace]/deliverables/design/components/[project]/` (`_component-library.html` + `_component-map.json`)
- `composition_maps_path`: `/.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/`
- `meta_mapping_path`: `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md`
- `schema_recommendations_path`: `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md`
- `design_system_path`: design system tokens path
- `media_path`: `/.spec/shared/business/media/web/photos/` (when the managed pool contains image files)
- `media_manifest_mode`: `skip` (default — build without photos; set `require` to enforce a pre-existing manifest authored by `media/resolve-assets`)
- Content files
- Asset manifest
- SEO meta mapping from Phase 2c
- Schema recommendations from Phase 2c via `schema_recommendations_path`
- `analytics_config_path`: `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`
- Implementation guide path

**Validation criteria:**
- Composition maps exist for all CUSTOM pages and template types
- All composition section references exist in component library
- Content integrated (no lorem ipsum)
- All Phase 2c outputs accessible (meta-mapping.md, schema-recommendations.md via `schema_recommendations_path`)
- analytics-config.yaml exists
- If `/.spec/shared/business/media/web/photos/` contains files, `media_path` must be set in handoff

**Failure action:** retry

### Phase 5a + 5b → Phase 5c (Development — Page Assembly)
**Context to pass:**
- Data directory from Phase 5a (data extraction)
- Components directory from Phase 5b (component build)
- Composition maps from Phase 4d
- Analytics config from Phase 4e

**Validation criteria:**
- Data extraction directory exists and is non-empty (Phase 5a complete)
- Astro component directory exists and is non-empty (Phase 5b complete)
- Both Phase 5a and 5b must complete before 5c starts (barrier)

**Failure action:** retry

### Phase 5c → Phase 5d (SEO Validation)
After assembly, `development-forms-declaration` declares the forms, `development-build-verify` builds and checks the site, and `development-render-verify` reviews the rendered pages before SEO validation.

**Context to pass:**
- Built website URL or codebase path
- Prior meta mapping from Phase 2c
- IA page plan (`parent` routes) and navigation for cluster link checks
- `analytics_config_path`: `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`

**Validation criteria:**
- Website is built and accessible
- All templates implemented
- Phase 2c outputs accessible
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

### Phase 6-bringup → Phase 6a-i (Analytics Apply — Preflight)
**Context to pass:**
- `project_slug` from project context
- `website_url` (verified `workers.dev` URL from `deployment-bringup`)
- `analytics_config_path`: `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`

**Validation criteria:**
- User confirmed website is live at production URL
- The bound `analytics_election: apply` requires `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` and `GOOGLE_OAUTH_REFRESH_TOKEN` in `.env` and a passing read-only access check. A `decline` election (JSON container import) runs without OAuth
- Integrations file exists: `/.spec/shared/business/integrations/google-analytics.yaml` with `gtm.container_public_id`, `ga4.measurement_id`, and `ga4.property_id` (written at info-gathering)
- `analytics-config.yaml` exists from Phase 4e

**Failure action:** block on missing integrations/config or elected API apply without credentials. Allow explicitly declined runs

### Phase 6a-i → Phase 6a-ii (Analytics Apply — Execute)
**Context to pass:**
- `analytics-apply-branch.json` from Phase 6a-i
- `inputs.mode: apply` (explicit — required because the skill defaults to plan mode)
- `analytics_config_path`: `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`
- `deliverable_dir`: `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/`

**Validation criteria:**
- Preflight passed and `analytics-apply-branch.json` records the branch to execute
- `analytics-config.yaml` exists

**Failure action:** block

### SEO Tail to URL Indexing
**Context to pass:**
- `canonical_domain` resolved from the production domain confirmed during `deployment-go-live`
- `sitemap_url` when the deployed site uses a non-default sitemap location
- Accept path evidence from `seo-audit-call` when the Technical SEO Audit excursion runs
- Decline path evidence from `seo-audit-offer` when the operator skips the audit; this path still carries `canonical_domain` directly to `url-indexing-quote`

**Validation criteria:**
- The production canonical host is known before indexing
- `canonical_domain` is present for `phases/index-from-sitemap`
- Both terminal handoff paths reach `url-indexing-quote`: `seo-audit-call` through `PCC-NBW-037` and `seo-audit-offer` through `PCC-NBW-038`

**Failure action:** block

Before dispatching `url-indexing-quote`, ask the operator to choose `prime`, `monkey` or `none` and pass the choice as `indexer`. Both the completed audit via `seo-audit-call` and the declined audit via `seo-audit-offer` pass the production `canonical_domain` from `deployment-go-live` and any `sitemap_url` override to the quote. The checkpoint approves the resulting quote.

## User Checkpoints

1. **After Phase 1 (Info Gathering):** Confirm all business info provided
2. **After Phase 2 (IA):** Approve on one screen: keyword groups, page list (solution hierarchy, industry verticals, content hub, navigation), every merge with its reason, title suggestions, and geo pages (none outside local, so no area fact list)
3. **After Phase 4b-r (Lens Client Review):** Relay the client's chosen variant and edits-done; the orchestrator then pulls the annotation snapshot
4. **After Phase 4b-f (Mockups Refine):** Loop back to Lens Client Review for another round, or approve the refined canon (one batch confirmation resolves the annotations)
5. **After Phase 6-prep (Deployment Prep):** Push the prepared repository and confirm it is ready for Workers bring-up
6. **After `seo-audit-offer` (SEO Audit Offer):** Decide whether to run the Technical SEO Audit excursion
7. **After `url-indexing-quote` (URL Indexing Quote):** Approve the free quote (new pages, already-paid pages, cost, balance, chosen indexer) to spend `indexer: prime | monkey | none`; `none` quotes no pages and the paid step then ends with no call. SKIP is refused.
8. **After `url-indexing` (URL Indexing):** Review URL indexing submission result; when the Technical SEO Audit ran, start `website/technical-seo-fix` next as its own walk, and after its fixes are live resubmit changed URLs through `dev-index-urls` Direct Mode

**Note:** Intermediate skill subphases continue without typed confirmation; only the top-level IA boundary, the Lens operator loop, deployment prep, and retained manual or terminal operator decisions remain checkpoints.

## Constraints

1. One deliverable per phase
2. Include Handoff Notes in all outputs
3. Solutions MUST appear before Industries in navigation
4. Content hub pages (resources/blog) go after core sections in nav
5. All pages must have assigned keywords from IA
6. Internal links must follow the page plan `parent` routes and navigation
7. max-retries: 3
8. require-qa-logs: true
9. require-handoff-notes: true

## Prerequisites

### Required Skills
| Skill | Status | Category | Notes |
|-------|--------|----------|-------|
| arch-research-keywords | Exists | architecture | `/.claude/arch-research-keywords/` |
| arch-extract-competition-data | Exists | architecture | `/.claude/arch-extract-competition-data/` |
| arch-create-ia | Exists | architecture | Running in NATIONAL scope |
| arch-create-wireframe | Exists | architecture | Section lists per template type |
| test-audit-technical-seo | Exists | testing | v2.0.0 with planning mode |
| write-research-voc | Exists | writing | Customer quotes before IA |
| write-content | Exists | writing | Running in NATIONAL scope |
| write-review-copy | Exists | writing | Route `website`, phase `content-writing-review` |
| design-create-design-system | Exists | design | Scope-agnostic |
| design-create-mockup | Exists | design | Scope-agnostic |
| dev-lens-connector | Exists | development | Scope-agnostic |
| design-create-components | Exists | design | Scope-agnostic |
| design-create-compositions | Exists | design | Per-page composition maps |
| dev-build-astro | Exists | development | Scope-agnostic |
| arch-create-analytics-config | Exists | architecture | v3.1.0 plan + apply mode |
| dev-index-urls | Exists | development | Scope-agnostic |

### Required Folders
- `/.spec/shared/business/` - Business input workspace (national structure)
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

This blueprint covers the national brand website workflow through deployment and analytics activation. Key points:

1. **Info gathering is critical** - Solutions, industries, and customer data must be collected before IA begins
2. **Wireframing before content** - Phase 2b (`wireframing-prep` → `wireframing` → `wireframing-finalize`) produces section lists per template type; content writers and composition maps consume these as canonical structure
3. **SEO planning is technical only** - Meta tags, H1s and schema from the page plan and wireframes
4. **Content clusters come from the IA** - The page plan `parent` routes and navigation set pillar-spoke links, implemented in Phase 3b content and Phase 5 development, verified in Phase 5d
5. **Content writing is split** - Phase 3a (prep) extracts unit specs from IA and wireframes; Phase 3b (execution) batch-writes pages via write-batch; Phase 3c (finalize) syncs the manifest; Phase 3c-r (`content-writing-review`) reviews the copy in place. Lightweight QA between prep and execution
6. **Content before design** - Writer delivers content using wireframe-defined section structure; content shapes drive component design
7. **Design phase lane** - Design system → homepage mockup variants → Lens client review ⇄ mockups refine → component extraction → composition maps
8. **Simplified wireframes define section structure; composition maps assign components to those sections** - Per-page JSON files map written content to design components with section order, rationale, and image assignments
9. **Mockups use real content** - No lorem ipsum; writer delivers before mockups
10. **Client preview via Lens** - Client preview and annotation happen in the `lens-client-review` phase via the partner mockup host (Lens); variants are not deployed separately for preview. The `mockups-refine` phase turns annotations into the `final.html` canon; the loop repeats until the operator approves
11. **Development is split into 7 sub-phases** - Data prep derives page JSON. Component build completes before the zero-unit manifest close and finalization. Page assembly follows the cohort. Lightweight QA on the first two; deliverable verification with automatic continuation on page assembly
12. **SEO validation includes cluster links** - Verifies bidirectional pillar ↔ spoke internal linking
13. **Analytics tracks funnel stages** — MQL/SQL/demo/trial oriented, not just pageviews
14. **Deployment is automated through Workers** — After SEO validation passes, run prep, operator push, bring-up, and optional go-live
15. **Analytics apply is split** — Phase 6a-i (preflight) records the operator's apply/decline election and validates credentials with deliverable verification; Phase 6a-ii (execute) configures the declared GTM/GA4 resources via API. `inputs.mode: apply` must be set explicitly in the handoff (not inferred from `scope`)
