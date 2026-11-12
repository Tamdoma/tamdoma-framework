---
name: local-business-website
version: 5.0.0
type: blueprint
_schema_version: "1.0.0"
workspace_package: website
workspace_scope: named
artifact_root: website/
planning_root: .spec/workspaces/website/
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
  - name: information-architecture
    skill: arch-create-ia
    checkpoint: true
    route: default
  - name: wireframing
    skill: arch-create-wireframe
    checkpoint: false
    route: default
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
  - name: composition-maps
    skill: design-compose-batch
    checkpoint: false
    parallelizable: true
  - name: composition-maps-finalize
    skill: design-create-compositions
    checkpoint: false
    route: finalize
    inputs:
      unit_specs_path: /.spec/workspaces/[workspace]/context/writing/[project]/unit-specs/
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
    route: data-extraction-prep
  - name: development-data-extraction
    skill: dev-extract-batch
    checkpoint: false
    scope: data-extraction
    parallelizable: true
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
    repairs_with: dev-extract-batch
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
      forms_path: /.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml
      analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml
      font_delivery_path: /.spec/workspaces/[workspace]/deliverables/design/components/[project]/_font-delivery.json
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
  - name: url-indexing
    skill: dev-index-urls
    checkpoint: true
    route: index-from-sitemap
extension_points:
  - after_phase: info-gathering-research
    extension_ids:
      - journey-strategy-buildout
  - after_phase: development-page-assembly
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
│               PHASE 2: INFORMATION ARCHITECTURE                  │
│  • Skill: arch-create-ia                                        │
│  • Creates site structure, URL hierarchy, navigation             │
│  • CHECKPOINT: User approves IA                                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  PHASE 2b: WIREFRAMING                           │
│  • Skill: arch-create-wireframe                                 │
│  • Produces section lists (names + order) per template type      │
│  • Continues without typed confirmation                          │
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
| `information-architecture` | arch-create-ia | skill | Yes |
| `wireframing` | arch-create-wireframe | skill | No |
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
| `development-data-extraction` | dev-extract-batch | data-extraction | No |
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
| `url-indexing` | dev-index-urls | skill | Yes |

**Extension point.** `journey-strategy-buildout` may attach after `info-gathering-research`. When the operator selects it, the full gated Journey Strategy audit (six operator gates) plus a distill phase run between `info-gathering-research` and `information-architecture`, making phase 1r→2 a multi-gate, potentially multi-day pause. When it is not selected, the sequence above is unchanged.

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
4. Orchestrator runs the photo intake optimizer (`bun .claude/skills/_shared/scripts/photo-intake-optimizer.ts --spec-root <project>`) so supplied photos become managed WebP derivatives plus `photo-map.json`; checkpoint approval refuses without a current complete result. Unsupported uploads (HEIC, animated, multipage TIFF) go through residue triage: name each file with the fix `export as JPEG` and wait for the operator's per-problem answer
5. Orchestrator declares each planned video use in `/.spec/shared/business/media/video-uses.json` from the brief (a `role` of `uncertain` is allowed), then runs the video intake optimizer (`bun .claude/skills/_shared/scripts/video-intake-optimizer.ts --spec-root <project>`) after the photo optimizer so declared videos become managed H.264 MP4 derivatives plus `video-map.json`; checkpoint approval refuses without a current complete result. Post-encode holds (missing or rejected quality judgment, missing or stale listening review) keep their produced bytes and the map's `holds[].candidate` records their output path, hash, captions and poster. The orchestrator judges each candidate by a rendered comparison against its original (extract frames at fixed timestamps with the project ffmpeg and compare), then writes `/.spec/shared/business/media/video-judgments/<use_id>.json` as `{verdict, reasons, recording, compared: {source: {sha256}, output: {sha256}}}` binding the candidate's recorded hashes, and reruns the optimizer (`--judgments` may override the conventional dir). For a content or uncertain use with audio, a named operator or client listens to the retained candidate and the review goes into `video-uses.json` before rerunning, binding `video_revision`/`caption_revision` to the candidate's recorded hashes. Holds (unencodable sources, image-based subtitles, oversized outputs, missing listening reviews) go through residue triage with their named remedies and wait for the operator's per-problem answer.
6. Orchestrator asks whether the client already has a Google Tag Manager container and a GA4 property. When the client lacks any of them, the operator creates only the missing ones in the client's Google account — a web GTM container left unpublished, a GA4 property, and a web stream for the intended production domain — keeping any existing IDs. The orchestrator then writes the GTM container public ID (`gtm.container_public_id`), GA4 measurement ID (`ga4.measurement_id`) and GA4 property ID (`ga4.property_id`) to `/.spec/shared/business/integrations/google-analytics.yaml`, before the build
7. User confirms all info provided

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

### Phase 2: Information Architecture
- **Skill:** arch-create-ia
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Design website structure, URL hierarchy, navigation, template assignments

**Input:**
- All files from `/.spec/shared/business/`
- Business type (physical location or service area - auto-detected)

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/[project].md`
- `/.spec/workspaces/[workspace]/deliverables/architecture/ia/[project]-navigation.md`

---

### Phase 2b: Wireframing
- **Skill:** arch-create-wireframe
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Produce simplified section lists (names + order) per template type from IA

**Input:**
- Complete IA structure (architecture.md)
- Navigation structure (navigation.md)
- Template type list with pageType classifications
- Business type and scope

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/wireframes/[project]/[template-type].md`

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
- Title tags for all pages (50-60 characters)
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
- **Purpose:** Publish the audited variant set (round 1) or the refined canon (loop rounds) to the partner mockup host (Lens) for client annotation, and carry the client's decisions back into the walk

**Subroutines (ordered):**
- `connectors/doctor`
- `connectors/provision`
- `connectors/publish`

**Input:**
- `variants_dir`: audited variants directory (round 1) or the directory holding the refined canon (loop rounds)
- `deliverable_dir`: the mockups deliverable directory (owns `_lens-review/` round state)
- Partner identity at `.spec/shared/infrastructure/partner.yaml` (doctor halts `MISSING_PARTNER_IDENTITY` without it)
- `gallery_presentation`: object whose `brand_tokens` hold six values — `accent`, `on_accent`, `background`, `surface`, `text`, `font_family` — resolved by the handoff writer from the project's design-system `tokens.yaml`, each value's source token path written to the execution log; `font_delivery` carries the design system's recorded font note (`{assets_root, fonts[]}`) whenever `font_family` names a non-system family

**Output:**
- Shareable client review link (reported to the operator)
- `_lens-review/round-NNN/publish.json` round state

**Checkpoint contract:** The checkpoint presents the review link and waits. The operator relays (a) the client's chosen variant in plain words and (b) edits-done. The orchestrator resolves the relayed pick against the active round's `_lens-review/round-NNN/publish.json` set — the published path and hash — and refuses the relay when it names anything else; a resolvable pick is recorded with `select-mockup.ts` (see Selection machine). A failed `pull` later keeps the recorded pick — the selection fields are independent of pull state. The orchestrator then dispatches `dev-lens-connector` to `lens-client-review` with `route: pull` on the handoff — a same-phase dispatch, legal while this gate is pending — which copies the annotation snapshot to `_lens-review/round-NNN/annotations.json` and reports that path. When the operator relays a presentation restyle, the orchestrator dispatches `dev-lens-connector` to `lens-client-review` with `route: restyle` on the handoff — a same-phase dispatch, legal while this gate is pending — which repaints the active round's gallery in place and reports the recorded review link. The checkpoint resolves and `mockups-refine` spawns with `chosen_variant_path` (the recorded selection's `selected_artifact_path` on round 1, `final.html` on round N) and `annotations_path` (pull's reported path). At relay, retain the resolved published path, SHA-256 hash, and publish round alongside the saved pick. Before dispatch, re-read the selection record and require both `selected_artifact_path` and `selected_artifact_hash` to equal that relay-time path and hash. Use the whole annotation snapshot pulled for the same publish round. If either selection field or the snapshot round differs, refuse dispatch until the matching selection and snapshot are established. Derive `chosen_variant_path` from that verified record (round 1) or `final.html` (round N); refuse any differing caller-supplied value.

**Selection machine:** A recorded pick lives on the workspace `orchestrator/state.md` frontmatter as `selected_artifact_path`, `selected_artifact_hash`, and `selection_log[]`. `.claude/workflow/scripts/select-mockup.ts` is the single writer of those keys — the Write/Edit guard refuses every other caller — and the mockup count is whatever the variant plan declared (default 3). The operator states the pick in plain words; the orchestrator runs:

```bash
bun .claude/workflow/scripts/select-mockup.ts select <artifact-path> --words "<verbatim>" [--variants-dir <dir>]
```

`select` accepts a planned variant or an operator-made file already under the mockups dir (the log row records `source: planned|operator`). To pick a design that lives elsewhere, `import` stages the file plus its full local dependency closure — `src`/`href`/`poster`/`action`, `srcset` candidates, `url()` in HTML and copied CSS, static `import`/`src` in copied JS — into `imported/<slug>-<hash8>/` under the mockups dir, then records `source: 'imported'`. It refuses paths already under the variants dir, and one unresolved local reference aborts the import with the prior selection untouched:

```bash
bun .claude/workflow/scripts/select-mockup.ts import <outside-path> --source-root <dir> --words "<verbatim>" [--variants-dir <dir>]
```

Downstream phases read the active set (`_shared/scripts/active-set.ts`), never a directory census: no recorded selection means the full declared plan, a recorded selection means only the selected artifact. Before `mockups-refine` applies annotations it re-verifies the chosen artifact and its local assets against the accepted review (`check-refine-freshness.ts`); changed bytes refuse with `REVIEW_EVIDENCE_STALE` and require a fresh review — `final.html` (round N canon) is exempt. Blueprint re-entry clears all three selection fields.

**Loop re-entry:** A loop round re-enters this whole phase — doctor and provision are idempotent, and publish takes the refined canon as its input. Never hand-pick individual subroutines on re-entry.

**Dependency:** `connectors/publish` halts typed with `UPLOAD_COMMAND_UNAVAILABLE` until the Lens upload command ships; there is no fallback transport. The phase is wired structurally now; a live publish walk is gated on that command.

---

### Phase 4b-f: Mockups Refine
- **Skill:** design-create-mockup (`phases/whole-skill-mockup-refine`)
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Apply the client's Lens annotations to the chosen variant, producing the `final.html` canon plus the content edits the writer syncs into the writer deliverable

**Input:**
- `chosen_variant_path`: the recorded selection's `selected_artifact_path` (round 1) or the prior `final.html` (round N)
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

**Writer sync:** When the new round block has `applied_content` entries, the orchestrator dispatches `write-content` once per writer page those entries name, with `mode: direct`, `route: apply-change` and `phase: content-writing-finalize` on the handoff — an earlier-phase dispatch, legal while this gate is pending. `inputs.content_path` is the writer page, `inputs.applied_annotations_path` is the `_applied-annotations.json` beside `final.html`, and `outputs.deliverable_dir` is the writer pages directory. The writer applies each entry's `applied_text` and wraps approved literals in the approved marker. Refine never writes the writer page.

**Verification:** After refine returns, and after the writer sync when it ran, the orchestrator runs `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <refine handoff path>`, which pairs `final.html` with the writer pages. A non-zero exit is `HALT: REFINE_COVERAGE_FAILURE` before the checkpoint. No separate verification phase follows.

**Checkpoint contract (the loop decision point):** The operator either sends the walk backward to `lens-client-review` for another round (state-machine-sanctioned return to previous phase) or approves the refined canon. On approval the orchestrator collects one batch confirmation and dispatches `dev-lens-connector` to `lens-client-review` with `route: resolve` on the handoff, `applied_annotations_path`, and `resolve_confirmed: true` — an earlier-phase dispatch, legal while this gate is pending — then advances to `design-components`. The loop exits only here, on operator say-so; a client-confirmation republish is an ordinary loop round whose refine pass records all-`already_applied` dispositions.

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

Phase group with fork/join parallelism. See SPLIT-02 in phase-decomposition-rules.md. Data extraction and page assembly are each prep/execution/finalize triples (SPLIT-01); component build runs parallel with data-extraction execution.

- **Skill:** dev-build-astro (prep/finalize/component-build) + dev-extract-batch + dev-assemble-batch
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
- **Skills:** dev-build-astro (routes `data-extraction-prep`/`data-extraction-finalize`) + dev-extract-batch
- **Scope:** `data-extraction-prep` / `data-extraction` / `data-extraction-finalize`
- **Verification:** Deliverable verification only
- **Checkpoint:** No
- **Parallelizable:** Yes (execution)
- **Purpose:** Extract structured data from content files into collection schemas and JSON data files. The prep phase runs `phases/environment-check` and `prep/shared-data-prepass` (single-writer shared-data pre-pass) before batched extraction. The finalize step runs `phases/site-media-publish` (the media publisher, `site-media-publisher.ts publish`) after `phases/media-asset-integration` and before `phases/image-prop-wiring`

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
- Built website in project folder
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
- **Skill:** dev-lens-connector (checkpoint owner), with explicit earlier-phase dispatches to dev-cf-workers-deploy and dev-build-astro
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Run the client's real built-site sign-off round on the verified workers.dev deployment

**First pass:** dispatch `deployment-bringup` with `route: review-deploy`, `deploy_action: review_deploy` and `affected_files: []`, register the exact staging host, verify local/served identity plus exactly-once wrapper markers, and open one review link at the host root.

**Fix loop:** `connectors/pull` (dispatch `dev-lens-connector` to `site-client-review` with `route: pull`) → repair dispatch of `dev-assemble-batch` to `development-page-assembly` with `repair.kind: site_annotations` work items (the phase's `repairs_with` lane; the kind resolves `targeted/apply-site-annotations` from the parent's `batch.repairs` map) → explicit earlier `deployment-bringup` with `route: review-deploy`, `deploy_action: review_deploy` and the repaired source paths in `affected_files` → refreshed site identity/widget verification → `connectors/resolve` (dispatch `dev-lens-connector` to `site-client-review` with `route: resolve`) with the produced proof. Repeat until the operator relays client approval.

**Hard gates:** source proof is appended only after Astro build/regression success; review deploy must verify the exact remote production commit and successful staging probe; closure requires supplied proof. Review state lives under `/.spec/workspaces/[workspace]/deliverables/development/[project]/site-review/`, outside the deployed project tree.

---

### Phase 6a: Analytics Apply (2 sub-phases)

Phase group with hard gate preflight. See SPLIT-03 in phase-decomposition-rules.md.

- **Skill:** arch-create-analytics-config
- **Type:** artifact
- **Purpose:** Create real GTM container and GA4 property via Google APIs, publish container version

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
- **Purpose:** Record the operator's apply/decline election and validate OAuth credentials, integrations file, and analytics-config.yaml existence before API calls

Before dispatch, the orchestrator asks the operator "Apply analytics changes to the client's Google account now?" with options `apply` / `decline`, and sets `inputs.analytics_election` on the preflight handoff to the answer. The election is authority for this run only; a change of mind is a new election and a new preflight

#### Phase 6b: Execute
- **YAML:** `analytics-apply-execute`
- **Scope:** `execute`
- **Verification:** Deliverable verification with automatic continuation
- **Checkpoint:** No
- **Purpose:** Execute the branch recorded in `analytics-apply-branch.json`: an `apply-elected` decision publishes GTM/GA4 resources via API and writes outputs, a `declined` decision writes the console import with zero API calls

**Output:**
- `decision: apply-elected` → `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/outputs.json` (real resource IDs)
- `decision: declined` → `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/gtm-container-import.json` (manual console import)
- Updated `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/api-log.md`

**What the skill does in execute mode:**
- Reads `analytics-apply-branch.json` from preflight and executes only the recorded branch
- `apply-elected`: checks the planned `gtm-desired-state.json` against the branch artifact, then resolves the container/property target and the GTM workspace
- `apply-elected`: creates variables, triggers, and tags in the workspace, marks conversion events in GA4, publishes a container version, and writes real resource IDs to `outputs.json`
- `declined`: writes `gtm-container-import.json` with zero API calls

**Prerequisites (checked in preflight):**
- OAuth credentials configured only for `decision: apply-elected` (`GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REFRESH_TOKEN`); `decision: declined` proceeds without OAuth
- Google Analytics integrations file exists at `/.spec/shared/business/integrations/google-analytics.yaml` with `gtm.container_public_id`, `ga4.measurement_id`, and `ga4.property_id` (written at info-gathering)
- Website is live (for GSC site verification, optional but recommended)

---

## Skill Assignments

| Phase | Skill | Type | Output |
|-------|-------|------|--------|
| 0 | (manual) | system | /.spec/shared/business/ structure |
| 1 | (manual) | user | Operator-supplied or agent-filled files |
| 1r | write-research-voc | artifact | /.spec/shared/business/voc/research.md |
| 2 | arch-create-ia | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/ |
| 2b | arch-create-wireframe | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/wireframes/ |
| 2c | test-audit-technical-seo (planning) | artifact | /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/ |
| 3a | write-content (prep) | artifact | Content plan + batch assignments |
| 3b | write-batch (execution) | artifact | /.spec/workspaces/[workspace]/deliverables/writing/ |
| 3c | write-content (finalize) | artifact | Manifest sync |
| 3c-r | write-review-copy (website) | log | Pages edited in place + edit log |
| 4a | design-create-design-system | artifact | /.spec/workspaces/[workspace]/deliverables/design/ |
| 4a-audit | test-audit-design-impeccable | artifact | /.spec/workspaces/[workspace]/deliverables/testing/impeccable/ |
| 4b | design-create-mockup | artifact | /.spec/workspaces/[workspace]/deliverables/design/mockups/ |
| 4b-v | test-verify | log | /.spec/workspaces/[workspace]/logs/ |
| 4b-audit | test-audit-design-impeccable | artifact | /.spec/workspaces/[workspace]/deliverables/testing/impeccable/ |
| 4b-r | dev-lens-connector | artifact | /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/_lens-review/ |
| 4b-f | design-create-mockup (refine) | artifact | final.html + _applied-annotations.json beside the chosen variant |
| 4c | design-create-components | artifact | /.spec/workspaces/[workspace]/deliverables/design/components/ |
| 4c-audit | test-audit-design-impeccable | artifact | /.spec/workspaces/[workspace]/deliverables/testing/impeccable/ |
| 4d | design-create-compositions (prep/finalize) + design-compose-batch | artifact | /.spec/workspaces/[workspace]/deliverables/design/compositions/ |
| 4d-audit | test-audit-design-impeccable | artifact | /.spec/workspaces/[workspace]/deliverables/testing/impeccable/ |
| 4e | arch-create-analytics-config (plan) | artifact | /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/ |
| 5a | dev-build-astro (data-extraction-prep/finalize) + dev-extract-batch | log | Collection schemas + JSON data |
| 5b | dev-build-astro (component-build) | log | Astro components |
| 5c | dev-build-astro (page-assembly-prep/finalize) + dev-assemble-batch | log | Built website + change log |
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

### Phase 1r → Phase 2
**Context to pass:**
- Customer quotes at `/.spec/shared/business/voc/research.md`
- Place facts at `/.spec/shared/business/facts/local.md`
- Business name and type (PLB or SAB)
- Location list with addresses
- Service list with categories
- Target audience profile
- Goals and KPIs

**Validation criteria:**
- `/.spec/shared/business/business/info.md` exists and has business type
- At least one location or service area defined
- Goals defined

**Failure action:** block

### Phase 2 → Phase 2b (Wireframing)
**Context to pass:**
- Complete IA structure (architecture.md)
- Navigation structure (navigation.md)
- Template type list with pageType classifications
- Business type and scope

**Validation criteria:**
- architecture.md exists
- navigation.md exists
- Template types assigned to all pages

**Failure action:** retry

### Phase 2b → Phase 2c (SEO Planning)
**Context to pass:**
- Complete IA structure (architecture.md)
- Page inventory with target keywords
- Business name and type

**Validation criteria:**
- architecture.md exists
- Target keywords assigned to all pages
- Wireframe files exist for each non-homepage template type

**Failure action:** retry

### Phase 2c → Phase 3a (Content Writing Prep)
**Context to pass:**
- Complete IA structure (architecture.md)
- Navigation structure (navigation.md)
- Wireframe deliverables (`wireframes_path`) — canonical section names and order per template type
- Template type list with pageType classifications
- SEO meta mapping (for title alignment)

**Validation criteria:**
- architecture.md exists
- navigation.md exists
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

**Validation criteria:**
- At least one variant HTML exists
- Mockup content coverage passed
- Mockup impeccable audit passed
- Partner identity exists at `.spec/shared/infrastructure/partner.yaml`

**Failure action:** retry

### Phase 4b-r → Phase 4b-f (Mockups Refine)
**Context to pass:**
- `chosen_variant_path`: the recorded selection's `selected_artifact_path` (round 1) or the prior `final.html` (round N)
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
- `unit_specs_path` from Phase 3 writer-copy prep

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
- Preflight records `decision: declined` in `analytics-apply-branch.json`, or records `decision: apply-elected` with `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, and `GOOGLE_OAUTH_REFRESH_TOKEN` configured. A declined run does not require OAuth credentials
- Integrations file exists: `/.spec/shared/business/integrations/google-analytics.yaml` with `gtm.container_public_id`, `ga4.measurement_id`, and `ga4.property_id` (written at info-gathering)

**Failure action:** block on failed preflight or a missing branch artifact; otherwise execute the recorded branch

### SEO Tail to URL Indexing
**Context to pass:**
- `canonical_domain` resolved from the production domain confirmed during `deployment-go-live`
- `sitemap_url` when the deployed site uses a non-default sitemap location
- Accept path evidence from `seo-audit-call` when the Technical SEO Audit excursion runs
- Decline path evidence from `seo-audit-offer` when the operator skips the audit; this path still carries `canonical_domain` directly to `url-indexing`

**Validation criteria:**
- The production canonical host is known before indexing
- `canonical_domain` is present for `phases/index-from-sitemap`
- Both terminal handoff paths reach `url-indexing`: `seo-audit-call` through `PCC-LBW-915` and `seo-audit-offer` through `PCC-LBW-916`

**Failure action:** block

## Phase Contracts

### Blocking

| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |
|---|---|---|---|---|---|---|---|---|---|
| `local-business-project-info-handoff` | project-init | info-gathering | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-001 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-info-research-handoff` | info-gathering | info-gathering-research | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-002A | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-research-ia-handoff` | info-gathering-research | information-architecture | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-002 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-ia-wireframe-handoff` | information-architecture | wireframing | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-003 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-wireframe-seo-handoff` | wireframing | seo-planning | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-004 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-seo-content-prep-handoff` | seo-planning | content-writing-prep | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-005 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-content-prep-execution-handoff` | content-writing-prep | content-writing | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-006 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-content-finalize-review-handoff` | content-writing-finalize | content-writing-review | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-007 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-content-review-verify-handoff` | content-writing-review | content-writing-verify | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-031 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-content-verify-design-system-handoff` | content-writing-verify | design-system | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-008 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-design-system-audit-handoff` | design-system | design-system-impeccable-audit | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-010 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-design-audit-mockups-handoff` | design-system-impeccable-audit | mockups-prep | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-011 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-mockups-content-verify-handoff` | mockups-finalize | mockups-content-verify | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-012 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-mockups-audit-handoff` | mockups-content-verify | mockups-impeccable-audit | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-013 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-mockup-audit-components-handoff` | mockups-impeccable-audit | lens-client-review | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-014 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-lens-review-refine-handoff` | lens-client-review | mockups-refine | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-028 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-refine-components-handoff` | mockups-refine | design-components | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-029 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-components-audit-handoff` | design-components | design-components-impeccable-audit | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-015 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-component-audit-composition-handoff` | design-components-impeccable-audit | composition-maps-prep | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-016 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-composition-audit-handoff` | composition-maps-finalize | composition-maps-impeccable-audit | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-017 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-composition-audit-analytics-handoff` | composition-maps-impeccable-audit | analytics-config | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-018 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-analytics-data-handoff` | analytics-config | development-data-extraction-prep | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-019 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-consent-lifecycle-closure` | analytics-config | development-page-assembly-finalize | - | - | skill-gate-script | skill-gate-script | consent-lifecycle | CLC-LBW-001 | .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js |
| `local-business-data-component-handoff` | development-data-extraction | development-component-build | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-020 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-component-foundation-handoff` | development-component-build | development-foundation-data-verify | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-021 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-foundation-data-component-handoff` | development-foundation-data-verify | development-foundation-component-verify | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-937 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-foundation-page-handoff` | development-foundation-component-verify | development-page-assembly-prep | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-022 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-page-assembly-fidelity-source` | mockups-refine | development-page-assembly-prep | .claude/workflow/skill-dependencies.yaml | .claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md | hook | hook | handoff-resolver | PCC-LBW-930 | .claude/hooks/infrastructure/handoff-resolver.ts |
| `local-business-assembly-forms-handoff` | development-page-assembly-finalize | development-forms-declaration | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-030 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-forms-build-verify-handoff` | development-forms-declaration | development-build-verify | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-939 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-page-render-handoff` | development-build-verify | development-render-verify | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-023 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-render-seo-validation-handoff` | development-render-verify | seo-validation | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-024 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-seo-deployment-handoff` | seo-validation | deployment-prep | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-025 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-deployment-prep-bringup-handoff` | deployment-prep | deployment-bringup | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-928 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-deployment-analytics-preflight-handoff` | deployment-bringup | analytics-apply-preflight | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-026 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-analytics-preflight-execute-handoff` | analytics-apply-preflight | analytics-apply-execute | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-027 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-analytics-site-review-handoff` | analytics-apply-execute | site-client-review | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-929 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-analytics-apply-output` | analytics-apply-execute | site-client-review | - | - | skill-gate-script | skill-gate-script | analytics-apply-output | AAO-LBW-001 | .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js |
| `local-business-site-review-golive-handoff` | site-client-review | deployment-go-live | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-931 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-site-review-mode-on` | deployment-bringup | site-client-review | - | - | skill-gate-script | skill-gate-script | review-deploy | PCC-LBW-932 | .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts |
| `local-business-site-annotation-proof` | development-page-assembly-finalize | site-client-review | - | - | skill-gate-script | skill-gate-script | site-annotation-proof | PCC-LBW-933 | integrations/lens/closure-proof.ts |
| `local-business-site-redeploy-proof` | deployment-bringup | site-client-review | - | - | skill-gate-script | skill-gate-script | review-deploy | PCC-LBW-934 | .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts |
| `local-business-site-closure-confirmed` | site-client-review | deployment-go-live | - | - | skill-gate-script | skill-gate-script | lens-closure-proof | PCC-LBW-935 | integrations/lens/closure-proof.ts |
| `local-business-review-off-before-cutover` | site-client-review | deployment-go-live | - | - | skill-gate-script | skill-gate-script | review-off | PCC-LBW-936 | .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts |
| `local-business-golive-seo-offer-handoff` | deployment-go-live | seo-audit-offer | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-912 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-seo-offer-audit-call-handoff` | seo-audit-offer | seo-audit-call | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-913 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-seo-audit-indexing-handoff` | seo-audit-call | url-indexing | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-915 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-seo-offer-indexing-handoff` | seo-audit-offer | url-indexing | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-916 | .claude/hooks/validation/validate-handoff-schema.ts |
| `local-business-data-foundation-barrier` | development-data-extraction | development-foundation-data-verify | - | - | deterministic-deliverable-verification | phase | development-foundation-data-verify | PCC-LBW-905 | .claude/workflow/orchestrator/verification.md |
| `local-business-component-foundation-barrier` | development-component-build | development-foundation-data-verify | - | - | deterministic-deliverable-verification | phase | development-foundation-data-verify | PCC-LBW-906 | .claude/workflow/orchestrator/verification.md |
| `local-business-data-shape-mismatch-example` | development-data-extraction-finalize | development-foundation-data-verify | - | - | test-verify | verification-phase | development-foundation-data-verify | PCC-LBW-902 | .claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md |
| `local-business-canonical-source-split-example` | development-component-build | development-page-assembly-prep | - | - | test-verify | verification-phase | development-page-assembly-prep | PCC-LBW-903 | .claude/skills/test-verify/subroutines/verify/component-coverage.md |
| `local-business-rendered-output-omission-example` | development-page-assembly-finalize | development-render-verify | - | - | test-verify | verification-phase | development-render-verify | PCC-LBW-904 | .claude/skills/test-verify/subroutines/verify/render-coverage.md |
| `local-business-image-slot-coverage` | development-page-assembly-finalize | development-render-verify | handoff:fidelity_sources->approved_image_sources | runtime:image-coverage-report | test-verify | verification-phase | development-render-verify | PCC-LBW-911 | .claude/skills/test-verify/subroutines/verify/image-coverage.md |
| `local-business-nav-render-coverage` | development-page-assembly-finalize | development-render-verify | - | - | test-verify | verification-phase | development-render-verify | PCC-LBW-908 | .claude/skills/test-verify/subroutines/verify/nav-render-coverage.md |
| `local-business-nav-closure` | composition-maps-finalize | development-page-assembly-finalize | - | - | skill-gate-script | skill-gate-script | nav-closure | NVC-LBW-001 | .claude/skills/dev-build-astro/scripts/verify-nav-closure.js |
| `local-business-meta-slice-omission-example` | development-page-assembly-finalize | development-render-verify | - | - | test-verify | verification-phase | development-render-verify | PCC-LBW-909 | .claude/skills/test-verify/subroutines/verify/meta-content-coverage.md |
| `local-business-text-contrast-measurement` | development-page-assembly-finalize | development-render-verify | - | - | test-verify | verification-phase | development-render-verify | TCM-LBW-001 | .claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md |
| `local-business-finished-site-review` | development-page-assembly-finalize | development-render-verify | - | - | test-verify | verification-phase | development-render-verify | PCC-LBW-938 | .claude/skills/test-verify/subroutines/verify/finished-site-review.md |
| `local-business-canonical-data-source-coverage` | composition-maps-finalize | development-data-extraction-finalize | - | - | skill-gate-script | skill-gate-script | development-data-extraction-finalize | PCC-LBW-907 | .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js |
| `local-business-image-prop-wiring` | composition-maps-finalize | development-page-assembly-finalize | - | - | skill-gate-script | skill-gate-script | development-page-assembly-finalize | IPW-LBW-001 | .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js |
| `local-business-canonical-section-coverage` | design-components | composition-maps-prep | - | - | skill-gate-script | skill-gate-script | design-components | PCC-LBW-910 | .claude/skills/design-create-components/scripts/verify-local-business-coverage.ts |
| `section-shape-alignment` | composition-maps-finalize | development-data-extraction-prep | - | - | framework-verify | framework-verify-script | framework:verify | SCA-LBW-001 | .claude/hooks/scripts/scan-section-shape-alignment.ts |
| `local-business-parallelizable-skill-spawn-handoff` | mockups-refine | design-components | - | - | hook | hook | validate-parallel-execution | PXM-LBW-001 | .claude/hooks/validation/validate-parallel-execution.ts |
| `local-business-motion-driver-coverage` | mockups-refine | development-page-assembly-finalize | - | - | skill-gate-script | skill-gate-script | motion-coverage | MDC-LBW-001 | .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js |
| `design-system-motion` | design-system | development-page-assembly-finalize | .claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml | .claude/skills/dev-build-astro/libraries/motion-mount-guide.md | skill-gate-script | skill-gate-script | verify-astro-architecture | DSM-LBW-001 | .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js |
| `local-business-section-markdown-piping` | development-page-assembly-finalize | development-render-verify | - | - | skill-gate-script | skill-gate-script | markdown-leak-dist | MLP-LBW-001 | .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js |

Upkeep owner for the section-shape-alignment row: `meta-create-blueprint; meta-update-skill-subroutines`.
Upkeep owner for the canonical data-source, nav render coverage, nav closure, image coverage, and text contrast measurement rows: `meta-update-skill-subroutines`.
Upkeep owner for the canonical section coverage row: `meta-update-skill-subroutines`.
Upkeep owner for the parallelizable skill spawn handoff row: `meta-update-skill-subroutines`.
Upkeep owner for the markdown piping row: `meta-update-skill-subroutines`.

### Advisory

| id | produced_by | consumed_by | reason_blocking_not_owned |
|---|---|---|---|

### No Blocking Cross-Phase Contract

| phase | reason_no_blocking_contract |
|---|---|
| composition-maps | Batch exec phase; its contract boundaries are carried by composition-maps-prep (consumes) and composition-maps-finalize (produces) |
| mockups | Batch exec phase; its contract boundaries are carried by mockups-prep (consumes) and mockups-finalize (produces) |
| development-page-assembly | Batch exec phase; its contract boundaries are carried by development-page-assembly-prep (consumes) and development-page-assembly-finalize (produces) |
| deployment-intake | Manual checkpoint phase; the operator-answered seed files it writes are intentionally partial and `deployment-prep` tolerates them, so no enforcement layer owns the boundary. |

## User Checkpoints

1. **After Phase 1 (Info Gathering):** Confirm all business info provided
2. **After Phase 2 (IA):** Approve site structure before wireframing begins
3. **After Phase 4b-r (Lens Client Review):** Relay the client's chosen variant and edits-done; the orchestrator then pulls the annotation snapshot
4. **After Phase 4b-f (Mockups Refine):** Loop back to Lens Client Review for another round, or approve the refined canon (one batch confirmation resolves the annotations)
5. **After Phase 6-prep (Deployment Prep):** Approve publishing the prepared outputs to the production branch for Workers bring-up
6. **After Phase 6r (Site Client Review):** Relay annotations-done for each fix round, then relay client approval to leave the loop
7. **After `seo-audit-offer` (SEO Audit Offer):** Decide whether to run the Technical SEO Audit excursion
8. **After `url-indexing` (URL Indexing):** Review accepted URL submissions, rejected URLs, tracking IDs, and remaining indexer credits; when the Technical SEO Audit ran, start `website/technical-seo-fix` next as its own walk, and after its fixes are live resubmit changed URLs through `dev-index-urls` Direct Mode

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
2. **Wireframing before SEO and content** - Section structure from wireframes feeds into content writing and downstream phases
3. **SEO planning before content** - Meta mapping informs content structure and title alignment
4. **Content writing is a 3-sub-phase group** - Prep (plan + batch assignments), parallelizable batch execution, then finalize (manifest sync)
5. **Design phase lane** - Design system → homepage mockup variants → Lens client review ⇄ mockups refine → component extraction → composition maps
6. **Simplified wireframes define section structure; composition maps assign components to those sections** - Per-page JSON files map written content to design components with section order, rationale, and image assignments
7. **Mockups use real content** - No lorem ipsum; writer delivers before mockups
8. **Client preview via Lens** - Client preview and annotation happen in the `lens-client-review` phase via the partner mockup host (Lens); variants are not deployed separately for preview. The `mockups-refine` phase turns annotations into the `final.html` canon; the loop repeats until the operator approves
9. **Development is a 7-sub-phase group** - Data extraction (prep/batch/finalize) and component build run in parallel, then page assembly (prep/batch/finalize) after barrier
10. **SEO validation gates deployment** - Site must pass technical SEO audit before going live
11. **Meta mapping carries through** - Generated in Phase 2c, implemented in Phase 5, verified in Phase 5d
12. **Analytics config before development** — GTM/GA4/Clarity specs generated in Phase 4e (plan), implemented in Phase 5 via `analytics/apply-config` subroutine
13. **Deployment is automated through Workers** — After SEO validation passes, run prep, operator approval, bring-up, built-site Lens review, then go-live; serve-time review injection is removed and proved absent before cutover
14. **Analytics apply is a 2-sub-phase group** — Preflight checks credentials/environment, then execute creates real GTM/GA4 resources via API. Requires OAuth credentials only for `decision: apply-elected`; `decision: declined` generates the GTM import without OAuth. The live URL is passed to the skill for GSC site verification
