---
name: advertising-landing-page
version: 2.0.0
type: blueprint
_schema_version: "1.0.0"
workspace_package: landing-pages
workspace_scope: named
artifact_root: landing-pages/
planning_root: .spec/workspaces/landing-pages/
bindings:
  - offer_slug
project_binding: offer_slug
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
    checkpoint: true
    route: default
  - name: copy-prep
    skill: write-draft-landing-copy
    checkpoint: false
    inputs:
      campaign_brief_path: /.spec/shared/business/campaigns/brief.md
      audience_path: /.spec/shared/business/goals/audience.md
      conversion_path: /.spec/shared/business/goals/conversion.md
    scope: prep
    route: prep
  - name: copy-execution
    skill: write-draft-landing-copy
    checkpoint: false
    inputs:
      campaign_brief_path: /.spec/shared/business/campaigns/brief.md
      audience_path: /.spec/shared/business/goals/audience.md
      conversion_path: /.spec/shared/business/goals/conversion.md
    scope: execution
    route: execution
  - name: copy-review
    skill: write-review-copy
    checkpoint: false
    inputs:
      writer_brief_path: /.claude/skills/write-draft-landing-copy/SKILL.md
      writer_brief_section: Writer brief
    route: landing
  - name: copy-verify
    skill: test-verify
    checkpoint: false
    scope: writing
    route: writing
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
      output_path: /.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/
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
    route: offer-data-extraction-prep
  - name: development-data-extraction
    skill: dev-extract-batch
    checkpoint: false
    scope: data-extraction
    parallelizable: true
  - name: development-component-build
    skill: dev-build-astro
    checkpoint: false
    scope: component-build
    route: component-build
    parallelizable: true
    parallel-with: development-data-extraction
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
      chosen_variant_path: /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html
      analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml
      gtm_container: workspace
    route: page-assembly-prep
  - name: development-page-assembly
    skill: dev-assemble-batch
    checkpoint: false
    scope: page-assembly
    parallelizable: true
    inputs:
      chosen_variant_path: /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html
  - name: development-page-assembly-finalize
    skill: dev-build-astro
    checkpoint: false
    scope: page-assembly-finalize
    inputs:
      analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml
      gtm_container: workspace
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
      gtm_container: workspace
    route: build-verify
  - name: development-render-verify
    skill: test-verify
    checkpoint: false
    scope: render
    inputs:
      component_library_path: /.spec/workspaces/[workspace]/deliverables/design/components/[project]/
      composition_maps_path: /.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/
      design_system_path: /.spec/workspaces/[workspace]/deliverables/design/systems/[project]/
      writer_content_path: /.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/
    route: render-minimal
    repairs_with: dev-assemble-batch
  - name: pre-deploy-validation
    skill: internal
    checkpoint: true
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
      gtm_container: workspace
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
extension_points:
  - after_phase: deployment-bringup
    extension_ids:
      - emdash-add-offer
  - after_phase: analytics-apply-execute
    extension_ids:
      - emdash-cms
---

# Advertising Landing Page

End-to-end workflow for building an ad-driven landing page package: one conversion page plus required legal pages, analytics planning, split Astro implementation, and post-deploy analytics activation.

## Metadata
- **Name:** advertising-landing-page
- **Version:** 2.0.0
- **Complexity:** 4 grouped cohorts plus explicit verification phases and a client review ⇄ refine loop
- **Characteristics:** one scroll conversion page, static delivery, form-provider integration, client-voice copy system, A/B-ready route variants, post-deploy analytics activation

## Workflow Diagram

```text
USER REQUEST
  "Create advertising landing page for [campaign]"
        |
        v
Phase 0  Project Init
        |
        v
Phase 1  Info Gathering [checkpoint]
        |
        v
Phase 1r Info Gathering Research [checkpoint]
        |
        v
COPY GROUP
  2a Copy Prep
        |
        v
  2b Copy Execution
        |
        v
  2c Copy Review (write-review-copy)
        |
        v
DESIGN GROUP
  3a Design System
        |
        v
  3b Mockups
        |
        v
  3b-v Mockup Content Verify
        |
        v
  3b-audit Mockup Impeccable Audit
        |
        v
  3b-r Lens Client Review [checkpoint]
        |         ^
        v         |  (loop until operator approves)
  3b-f Mockups Refine [checkpoint]
        |
        v
  3c Design Components
        |
        v
  3d Composition Maps
        |
        v
  3e Analytics Config
        |
        +--------------------+
        |                    |
        v                    v
  4a Development Data   4b Development
     Extraction             Component Build
  [verification follows] [verification follows]
        \                    /
         \                  /
          +------ join -----+
                    |
                    v
             4c Development Page Assembly
             Forms declaration → Build verification → Render verification
                    |
                    v
Phase 5  Pre-Deploy Validation [checkpoint]
                    |
                    v
Phase 6-prep  Deployment Prep [checkpoint]
Phase 6-bringup  Deployment Bring-Up
                    |
                    v
ANALYTICS APPLY
  6a Analytics Apply Preflight
        |
        v
  6b Analytics Apply Execute
        |
        v
COMPLETED
  Landing package live with analytics resources activated
```

### Later offer

One advertising-landing-page walk is bound to one offer through the `offer_slug` binding. To build a landing package for a later offer, run `/admin-select-blueprint advertising-landing-page` again and answer the binding prompt with the new `offer_slug`, or enter directly with `bun .claude/workflow/scripts/enter-blueprint.ts advertising-landing-page --bind offer_slug=<slug>`.

A bound offer joins the client site the hub record points at: development outputs are offer-scoped, and the deployment phases run in join mode per the join notes in each deployment phase below.

## Architecture

Orchestrator-managed workflow. Manual phases collect or confirm inputs, skill phases generate artifacts, and internal validation gates enforce readiness before deployment and analytics apply.

```text
USER
  |
  v
ORCHESTRATOR
  - state tracking
  - task dispatch
  - checkpoint gating
  - validation routing
  |
  +--> skill phases run with explicit PHASE headers when skills repeat
  +--> manual phases pause for user action
  +--> internal validation blocks release on failed checks
```

## Verification Strategy

Every skill phase receives deterministic deliverable verification before the orchestrator advances. This blueprint also inserts explicit `test-verify` phases after copy execution, after mockup generation, after the split Astro foundation work, and after rendered page assembly so coverage failures surface before later checkpoints. Each design phase is followed by a `test-audit-design-impeccable` phase so anti-AI design findings block before the next design handoff.

- **Explicit verification phases:** `copy-verify`, `design-system-impeccable-audit`, `mockups-content-verify`, `mockups-impeccable-audit`, `design-components-impeccable-audit`, `composition-maps-impeccable-audit`, `development-foundation-data-verify`, `development-foundation-component-verify`, `development-render-verify`
- **Hook-only verification:** prep, analytics planning, analytics preflight, and execution phases without an adjacent `test-verify`
- **Excluded from adjacent verification phases:** `project-init`, `info-gathering`, `pre-deploy-validation`, `deployment-prep`, `deployment-bringup`, `deployment-go-live`

## Phases

### Phase Index

| YAML Name | Skill | Type | Checkpoint | Parallelizable |
|---|---|---|---|---|
| `project-init` | manual | system | Yes | No |
| `info-gathering` | manual | user | Yes | No |
| `info-gathering-research` | write-research-voc | skill | Yes | No |
| `copy-prep` | write-draft-landing-copy | prep | No | No |
| `copy-execution` | write-draft-landing-copy | execution | No | No |
| `copy-review` | write-review-copy | review | No | No |
| `copy-verify` | test-verify | verification | No | No |
| `design-system` | design-create-design-system | skill | No | No |
| `design-system-impeccable-audit` | test-audit-design-impeccable | verification | No | No |
| `mockups-prep` | design-create-mockup | prep | No | No |
| `mockups` | design-variant-batch | execution | No | Yes |
| `mockups-finalize` | design-create-mockup | finalize | No | No |
| `mockups-content-verify` | test-verify | verification | No | No |
| `mockups-impeccable-audit` | test-audit-design-impeccable | verification | No | No |
| `lens-client-review` | dev-lens-connector | skill | Yes | No |
| `mockups-refine` | design-create-mockup | skill | Yes | No |
| `design-components` | design-create-components | skill | No | No |
| `design-components-impeccable-audit` | test-audit-design-impeccable | verification | No | No |
| `composition-maps-prep` | design-create-compositions | prep | No | No |
| `composition-maps` | design-compose-batch | execution | No | Yes |
| `composition-maps-finalize` | design-create-compositions | finalize | No | No |
| `composition-maps-impeccable-audit` | test-audit-design-impeccable | verification | No | No |
| `analytics-config` | arch-create-analytics-config | plan | No | No |
| `development-data-extraction-prep` | dev-build-astro | offer-data-extraction-prep | No | No |
| `development-data-extraction` | dev-extract-batch | data-extraction | No | Yes |
| `development-component-build` | dev-build-astro | component-build | No | Yes |
| `development-data-extraction-finalize` | dev-build-astro | data-extraction-finalize | No | No |
| `development-foundation-data-verify` | test-verify | verification | No | No |
| `development-foundation-component-verify` | test-verify | verification | No | No |
| `development-page-assembly-prep` | dev-build-astro | page-assembly-prep | No | No |
| `development-page-assembly` | dev-assemble-batch | page-assembly | No | Yes |
| `development-page-assembly-finalize` | dev-build-astro | page-assembly-finalize | No | No |
| `development-forms-declaration` | dev-build-astro | forms-declaration | No | No |
| `development-build-verify` | dev-build-astro | build-verify | No | No |
| `development-render-verify` | test-verify | verification | No | No |
| `pre-deploy-validation` | internal | system | Yes | No |
| `deployment-prep` | dev-cf-workers-deploy | prep | Yes | No |
| `deployment-bringup` | dev-cf-workers-deploy | bring_up | No | No |
| `analytics-apply-preflight` | arch-create-analytics-config | preflight | No | No |
| `analytics-apply-execute` | arch-create-analytics-config | execute | No | No |
| `deployment-go-live` | dev-cf-workers-deploy | go_live | No | No |

**Extension point.** `emdash-cms` may attach after `analytics-apply-execute`. When the operator selects it, the six launch phases run between `analytics-apply-execute` and `deployment-go-live`. The on-demand `go-live-checks` route runs right after `deployment-go-live`, and `client-acceptance` runs after the client gets access. When it is not selected, the sequence above is unchanged.

**Extension point (later offer).** `emdash-add-offer` may attach after `deployment-bringup` only when the walk's hub is a launched EmDash site. When the operator selects it, its six phases (`emdash-add-offer-check`, `emdash-add-offer-schema`, `emdash-add-offer-routes`, `emdash-add-offer-prep`, `emdash-add-offer-bringup`, `emdash-add-offer-publish`) run between `deployment-bringup` and `analytics-apply-preflight`. The on-demand `end-offer` route of `dev-build-emdash` runs when the operator asks to end one EmDash offer. When it is not selected, the sequence above is unchanged.

### Phase 0: Project Init
- **Skill:** Manual
- **Type:** system
- **Checkpoint:** Yes
- **Purpose:** Initialize the landing-page workspace and create the business-input structure needed for ad-driven copy, design, development, and analytics planning.

**Actions:**
1. Orchestrator creates `/.spec/shared/business/` with landing-specific inputs:

```text
/.spec/shared/business/
|-- campaigns/
|   `-- brief.md
|-- goals/
|   |-- audience.md
|   `-- conversion.md
|-- brand/
|   |-- voice.md
|   `-- assets/
|-- legal/
|   `-- privacy-context.yaml
|-- customers/
|   `-- testimonials.md
|-- voc/
|   `-- research.md        # Written by info-gathering-research, not by the owner
|-- integrations/
|   `-- google-analytics.yaml  # GTM, GA4 and google_ads records; provision writes formspark.yaml here (see Phase 4c)
`-- competitors/
    `-- swipe-file/
```

2. Orchestrator creates downstream workspace anchors when missing:
   - `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/`
   - `/.spec/workspaces/[workspace]/deliverables/design/`
   - `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/`
   - `/.spec/workspaces/[workspace]/deliverables/development/`
   - `/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/`

### Phase 1: Info Gathering
- **Skill:** Manual
- **Type:** user
- **Checkpoint:** Yes
- **Purpose:** Collect campaign inputs, conversion goals, the Google Ads conversion method, swipe references, and brand assets before copy prep begins. The operator supplies them, or the agent fills them when the operator asks during info-gathering.

**Required Files:**
- `/.spec/shared/business/campaigns/brief.md`
- `/.spec/shared/business/goals/audience.md`
- `/.spec/shared/business/goals/conversion.md`
- `/.spec/shared/business/integrations/google-analytics.yaml`
- `/.spec/shared/business/legal/privacy-context.yaml`

**Recommended Files:**
- `/.spec/shared/business/brand/voice.md`
- `/.spec/shared/business/customers/testimonials.md`
- `/.spec/shared/business/competitors/swipe-file/`

**Actions:**
1. The operator populates campaign, audience, conversion, and integration files, or asks the agent in the main session to fill them.
2. The operator adds brand assets and any swipe-file references or screenshots.
3. Orchestrator verifies required files exist.
4. Orchestrator runs the photo intake optimizer (`bun .claude/skills/_shared/scripts/photo-intake-optimizer.ts --spec-root <project>`) so supplied photos become managed WebP derivatives plus `photo-map.json`; checkpoint approval refuses without a current complete result. Unsupported uploads (HEIC, animated, multipage TIFF) go through residue triage: name each file with the fix `export as JPEG` and wait for the operator's per-problem answer.
5. Orchestrator declares each planned video use in `/.spec/shared/business/media/video-uses.json` from the brief (a `role` of `uncertain` is allowed), then runs the video intake optimizer (`bun .claude/skills/_shared/scripts/video-intake-optimizer.ts --spec-root <project>`) after the photo optimizer so declared videos become managed H.264 MP4 derivatives plus `video-map.json`; checkpoint approval refuses without a current complete result. Post-encode holds (missing or rejected quality judgment, missing or stale listening review) keep their produced bytes and the map's `holds[].candidate` records their output path, hash, captions and poster. The orchestrator judges each candidate by a rendered comparison against its original (extract frames at fixed timestamps with the project ffmpeg and compare), then writes `/.spec/shared/business/media/video-judgments/<use_id>.json` as `{verdict, reasons, recording, compared: {source: {sha256}, output: {sha256}}}` binding the candidate's recorded hashes, and reruns the optimizer (`--judgments` may override the conventional dir). For a content or uncertain use with audio, a named operator or client listens to the retained candidate and the review goes into `video-uses.json` before rerunning, binding `video_revision`/`caption_revision` to the candidate's recorded hashes. Holds (unencodable sources, image-based subtitles, oversized outputs, missing listening reviews) go through residue triage with their named remedies and wait for the operator's per-problem answer.
6. Orchestrator asks whether the client already has a Google Tag Manager container and a GA4 property. When the client lacks any of them, the operator creates only the missing ones in the client's Google account — a web GTM container left unpublished, a GA4 property, and a web stream for the intended production domain — keeping any existing IDs. The landing site needs its own GTM container, never the website's: when none exists yet, the operator (or the orchestrator through the Tag Manager API) creates an empty web container for the landing domain. The orchestrator then writes that container's public ID under `gtm.workspace_containers.<workspace>`, GA4 measurement ID (`ga4.measurement_id`) and GA4 property ID (`ga4.property_id`) to `/.spec/shared/business/integrations/google-analytics.yaml`, before the build. The orchestrator writes the `google_ads` record `{method: ga4_import | native_tags | none, customer_id | conversion_id + labels, source}` to the same file, and `advertising: on` to the privacy record when the method is `ga4_import` or `native_tags`. `ga4_import` imports the GA4 key events `generate_lead` and `phone_call` into the Google Ads account `customer_id` through a GA4-Ads link and needs `advertising: on` in the privacy record. `native_tags` builds signed Google Ads conversion tags in the workspace GTM container instead — one `dest_aw` config tag, one conversion linker and one conversion tag per label — from `conversion_id` in the form `AW-<digits>` and the two conversion labels `generate_lead` and `phone_call` copied from the Google Ads account; it also needs `advertising: on` in the privacy record and a `gtm` container. Exactly one method applies. Every method requires `source`, the line recording the operator's decision. Other ad platforms are unsupported.
7. User confirms inputs are complete and ready for copy prep.

### Phase 1r: Info Gathering Research
- **YAML:** `info-gathering-research`
- **Skill:** write-research-voc
- **Route:** `default`
- **Type:** artifact
- **Checkpoint:** Yes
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

**Empty result:** When no customer words are found, the file is saved with empty `entries` and every source tried with its reason. Writing then stops for the operator: `copy-prep` (write-draft-landing-copy) halts `NO_CUSTOMER_WORDS` unless its handoff carries `no_customer_words_approval`. The phase checkpoint shows the operator the saved quotes or the empty result before copy prep starts.

### Copy Group (Phases 2a-2c)

Landing pages do not use a separate wireframing phase. Copy prep produces the section sequence and trust map that design consumes directly.

#### Phase 2a: Copy Prep
- **Skill:** write-draft-landing-copy
- **Scope:** `prep`
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Transform campaign inputs into a conversion brief: VOC synthesis, awareness classification, trust-signal placement, and section order.

**Input:**
- `campaign_brief_path`: `/.spec/shared/business/campaigns/brief.md` (bound by this phase)
- `audience_path`: `/.spec/shared/business/goals/audience.md` (bound by this phase)
- `conversion_path`: `/.spec/shared/business/goals/conversion.md` (bound by this phase)
- `voc_research_path`: `/.spec/shared/business/voc/research.md` (required, resolved from the `write-research-voc` producer declaration)
- `approved_copy_path`: `/.spec/shared/business/brand/approved-copy.md` (optional)
- `voice_path`: `/.spec/shared/business/brand/voice.md` (optional)
- `testimonials_path`: `/.spec/shared/business/customers/testimonials.md` (optional)
- `/.spec/shared/business/competitors/swipe-file/` (optional)

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/voc-synthesis.md`
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/awareness-and-offer-mode.md`
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/trust-signal-plan.md`
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/section-sequence.md` (declared `produces` key `section_sequence_path`)

**Subroutines:**
- `/.claude/skills/write-draft-landing-copy/subroutines/prep/voc-research-synthesis.md`
- `/.claude/skills/write-draft-landing-copy/subroutines/prep/awareness-stage-classifier.md`
- `/.claude/skills/write-draft-landing-copy/subroutines/prep/trust-signal-planner.md`
- `/.claude/skills/write-draft-landing-copy/subroutines/prep/section-sequence-planner.md`

**Actions:**
1. Synthesize available VOC into pain points, desires, objections, and sticky language.
2. Classify audience awareness stage and offer commitment level, then recommend short or long copy mode with reasoning.
3. Map trust elements to the sections where hesitation is most likely.
4. Produce the landing-page section sequence that replaces wireframing for this blueprint.
5. If `voc/research.md` is missing or empty, halt `NO_CUSTOMER_WORDS` unless the handoff carries `no_customer_words_approval`. Never invent pseudo-VOC.
6. Record the recommended copy mode, section order, and trust-signal plan for automatic continuation into copy execution.

#### Phase 2b: Copy Execution
- **Skill:** write-draft-landing-copy
- **Scope:** `execution`
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Write landing copy in the client's voice from the prepared packet.

**Input:**
- `campaign_brief_path`: `/.spec/shared/business/campaigns/brief.md` (bound by this phase)
- `audience_path`: `/.spec/shared/business/goals/audience.md` (bound by this phase)
- `conversion_path`: `/.spec/shared/business/goals/conversion.md` (bound by this phase)
- `section_sequence_path`: `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/section-sequence.md` (resolved from the `write-draft-landing-copy` producer declaration; the single section authority, written by copy-prep)
- `voc_research_path`: `/.spec/shared/business/voc/research.md` (resolved from the `write-research-voc` producer declaration)
- All Phase 2a outputs inside the same prep directory
- `approved_copy_path`: `/.spec/shared/business/brand/approved-copy.md` (optional)
- `voice_path`: `/.spec/shared/business/brand/voice.md` (optional)

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/landing-page.md`
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/disclaimer.md`
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/privacy-policy.md`
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/field-mapping.md`

**Subroutines:**
- `/.claude/skills/write-draft-landing-copy/subroutines/sections/hero.md`
- `/.claude/skills/write-draft-landing-copy/subroutines/sections/benefits.md`

**Actions:**
1. Write the primary landing page in the recommended mode:
   - short mode for lower-commitment or highly aware traffic
   - long mode for colder or higher-commitment traffic
2. Include buyer-modality coverage for competitive, methodical, spontaneous, and humanistic readers.
3. Write disclaimer and privacy-policy copy for the required legal pages.
4. Document form labels, helper text, confirmation text, and field names in `field-mapping.md`.

#### Phase 2c: Copy Review
- **YAML:** `copy-review`
- **Skill:** write-review-copy (route `landing`)
- **Checkpoint:** No
- **Purpose:** Review the finished landing copy against the `## Writer brief` section of write-draft-landing-copy and fix concrete defects in place before `copy-verify`

### Design Group (Phases 3a-3e)

#### Phase 3a: Design System
- **Skill:** design-create-design-system
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Create the visual system for the landing package using the prepared copy direction and brand inputs.

**Input:**
- `/.spec/shared/business/brand/assets/`
- `/.spec/shared/business/brand/voice.md` (optional)
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/landing-page.md`
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/landing-page-variants.md`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/design/systems/[project]/design-system.md`
- `/.spec/workspaces/[workspace]/deliverables/design/systems/[project]/tokens.yaml`

**Actions:**
1. Build the color and typography token system.
2. Keep the design tuned for fast-scanning ad traffic rather than deep multi-page browsing.
3. Record the completed token system and continue to mockups.

#### Phase 3b: Mockups (3 sub-phases)
- **Skill:** design-create-mockup (prep/finalize) + design-variant-batch (execution)
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Generate 3 diverse landing-page variant mockups for client choice

**Sub-phases:** `mockups-prep` (route `variant-planner`, variant brief planner) → `mockups` (design-variant-batch, parallelizable, one worker per variant) → `mockups-finalize` (route `variant-finalize`, variant assembler).

**Input:**
- `/.spec/workspaces/[workspace]/deliverables/design/systems/[project]/tokens.yaml`
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/landing-page.md`
- `/.spec/shared/business/brand/assets/`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/variant-01-[style].html` through `variant-03-[style].html`
- `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/_variant-notes.md`
- `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/_mockup-notes.md`

**Subroutines:**
- `/.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md`

**Actions:**
1. The `mockups-prep` handoff passes `landing: true`, `client_direction`, and `landing-page.md` as the content file; `landing-page-variants.md` is never passed to variant workers.
2. `mockups` builds the 3 variants in parallel, one design-variant-batch worker per variant.
3. `mockups-finalize` assembles the variant set and notes; client preview and annotation happen in the `lens-client-review` phase via the partner mockup host (Lens) — variants are not deployed separately for preview.
4. Continue the variant set to Lens client review, where the operator relays the client's choice.

**Re-run note:** `design-create-mockup` now appears in three phases of this blueprint (`mockups-prep`, `mockups-finalize`, `mockups-refine`). Any re-run of this phase while a checkpoint gate is pending (for example after a variant-set rejection) must carry an explicit `phase` + `scope` discriminator (`mockups-prep`/`mockups-finalize`) in the handoff — a duplicate-skill spawn without a `phase` (or `scope`) discriminator is blocked with `checkpoint-ambiguous`.

#### Phase 3b-v: Mockup Content Verify
- **Skill:** test-verify
- **Type:** verification
- **Checkpoint:** No
- **Purpose:** Verify every writer paragraph appears in the produced mockup HTML before design audit.

**Subroutines:**
- `verify/mockup-content-coverage`

**Actions:**
1. Run `verify/mockup-content-coverage` against the `design-create-mockup` handoff.
2. Fail before the design audit if any non-skipped writer paragraph is missing.

#### Phase 3b-r: Lens Client Review
- **Skill:** dev-lens-connector
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Publish the audited variant set, or `final.html` after round 1 with a recorded pick, to the partner mockup host (Lens) for client annotation, and carry the client's decisions back into the walk.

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
- `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/_lens-review/round-NNN/publish.json`

**Checkpoint contract:** The checkpoint presents the review link and waits. The operator relays (a) the client's chosen variant in plain words, (b) keep-these for several variants, and (c) edits-done. The orchestrator resolves the relayed pick against the active round's `_lens-review/round-NNN/publish.json` set — the published path and hash — and refuses the relay when it names anything else; a resolvable pick is recorded with `select-mockup.ts` (see Selection machine below). A failed `pull` later keeps the recorded pick — the selection fields are independent of pull state. The orchestrator then dispatches `dev-lens-connector` to `lens-client-review` with `route: pull` on the handoff — a same-phase dispatch, legal while this gate is pending — which copies the annotation snapshot to `_lens-review/round-NNN/annotations.json` and reports that path. When the operator relays a presentation restyle, the orchestrator dispatches `dev-lens-connector` to `lens-client-review` with `route: restyle` on the handoff — a same-phase dispatch, legal while this gate is pending — which repaints the active round's gallery in place and reports the recorded review link. On a one-pick relay, the checkpoint resolves and `mockups-refine` spawns with `chosen_variant_path` (the recorded selection's `selected_artifact_path` when a pick is recorded, `final.html` only when the active round published it) and `annotations_path` (pull's reported path). On a keep-these relay, follow `.claude/workflow/protocols/kept-variants-round.md` while this checkpoint waits instead of spawning refine. At relay, retain the resolved published path, SHA-256 hash, and publish round alongside the saved pick. Before dispatch, re-read the selection record and require both `selected_artifact_path` and `selected_artifact_hash` to equal that relay-time path and hash. Use the whole annotation snapshot pulled for the same publish round. If either selection field or the snapshot round differs, refuse dispatch until the matching selection and snapshot are established. Derive `chosen_variant_path` from that verified record when a pick is recorded, or `final.html` only when the active round published it; the round number does not decide it. Refuse any differing caller-supplied value.

**Selection machine:** A recorded pick lives on the workspace `orchestrator/state.md` frontmatter as `selected_artifact_path`, `selected_artifact_hash`, and `selection_log[]`. `.claude/workflow/scripts/select-mockup.ts` is the single writer of those keys — the Write/Edit guard refuses every other caller — and the mockup count is whatever the variant plan declared (default 3). The operator states the pick in plain words; the orchestrator resolves it against the published set and runs `bun .claude/workflow/scripts/select-mockup.ts select <artifact-path>... --words "<verbatim>" [--variants-dir <dir>]` for one planned variant or operator-made file under the mockups dir, or several distinct planned variants to keep them (the rest retire to `retired_designs`, the operator's words are logged, and no pick is recorded; a repeated or unplanned path is refused by name and changes nothing), or `select-mockup.ts import <outside-path> --source-root <dir> --words "<verbatim>"` for a design living elsewhere (it stages the file plus its local dependency closure into `imported/<slug>-<hash8>/` first). Downstream phases read the active set (`_shared/scripts/active-set.ts`), never a directory census: no selection means the live set (the declared plan minus `retired_designs`), a selection means only the selected artifact. Blueprint re-entry clears all three selection fields and `retired_designs`.

**Loop re-entry:** A loop round re-enters this whole phase — doctor and provision are idempotent. On re-entry, publish `final.html` with a recorded pick or the live variants without one. Never hand-pick individual subroutines on re-entry.

**Dependency:** `connectors/publish` halts typed with `UPLOAD_COMMAND_UNAVAILABLE` until the Lens upload command ships; there is no fallback transport. The phase is wired structurally now; a live publish walk is gated on that command.

#### Phase 3b-f: Mockups Refine
- **Skill:** design-create-mockup (`phases/whole-skill-mockup-refine`)
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Apply the client's Lens annotations to the chosen variant, producing the `final.html` canon plus the content edits recorded for the writer.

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

**Writer sync:** When the new round block has `applied_content` entries, the orchestrator dispatches `write-draft-landing-copy` with `mode: direct`, `route: apply-change` and `phase: copy-execution` on the handoff — an earlier-phase dispatch, legal while this gate is pending. `inputs.landing_copy_path` is the landing copy page those entries name, and `inputs.applied_annotations_path` is the `_applied-annotations.json` beside `final.html`. The writer applies each entry's `replacements`. Refine never writes the writer page.

**Verification:** After refine returns, and after the writer sync when it ran, the orchestrator runs `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <refine handoff path>`, which pairs `final.html` with the writer pages. A non-zero exit is `HALT: REFINE_COVERAGE_FAILURE` before the checkpoint. No separate verification phase follows.

**Checkpoint contract (the loop decision point):** Before either exit, the orchestrator closes the round's handled comments: it shows one list with each id, comment excerpt and edit proof or operator reason, then collects one confirmation for that list. Dispatch `dev-lens-connector` to `lens-client-review` with `route: resolve`, `annotations_path`, `applied_annotations_path` for edit proofs, `content_dir` (refine's `content_path`), any `operator_closures`, `resolve_confirmed: true` and `confirmed_ids` covering the entire approved list. This earlier-phase dispatch is legal while the gate is pending. Resolve reads the round's annotations snapshot, so it runs before any republish. Only then does the operator either send the walk backward to `lens-client-review` for another round (state-machine-sanctioned return to previous phase) or approve the refined canon and advance to `design-components`. The loop exits only here, on operator say-so; a client-confirmation republish is an ordinary loop round whose refine pass records `already_applied` only for comments an earlier round applied as they stand, sending every other known comment to the operator.

#### Phase 3c: Design Components
- **Skill:** design-create-components
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Extract the chosen mockup into a reusable component library that development can implement directly.

**Input:**
- Chosen variant from `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/`
- `/.spec/workspaces/[workspace]/deliverables/design/systems/[project]/tokens.yaml`
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/landing-page.md`
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/landing-page-variants.md`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/design/components/[project]/_component-library.html`
- `/.spec/workspaces/[workspace]/deliverables/design/components/[project]/_component-map.json`

**Subroutines:**
- `/.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md`

**Actions:**
1. Extract reusable sections, components, and states from the chosen mockup.
2. Encode variant-capable regions so development can expose headline and CTA slots as props instead of forking component structures.
3. Treat the component library as the authoritative source for individual component internals during development.
4. Continue the verified component library to composition mapping.

#### Phase 3d: Composition Maps (3 sub-phases)
- **Skill:** design-create-compositions (prep/finalize) + design-compose-batch (execution)
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Produce page-level composition contracts that define section order, component usage, and variant-bearing surfaces for the landing package.

**Sub-phases:** `composition-maps-prep` (route `prep`, page planner) -> `composition-maps` (design-compose-batch, parallelizable) -> `composition-maps-finalize` (route `finalize`, composition validator).

**Input:**
- `/.spec/workspaces/[workspace]/deliverables/design/components/[project]/_component-library.html`
- `/.spec/workspaces/[workspace]/deliverables/design/components/[project]/_component-map.json`
- `landing_copy_path`: `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/` — the landing copy deliverable dir, whose census is `landing-page.md`, `disclaimer.md`, `privacy-policy.md`, and `prep/section-sequence.md`
- `/.spec/workspaces/[workspace]/deliverables/design/systems/[project]/tokens.yaml`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/`
  - `custom/landing-page.json`
  - `custom/landing-page-variant-b.json` (when used)
  - `custom/landing-page-variant-c.json` (when used)
  - `_composition-notes.md` (at `output_path` root)

**Subroutines:**
- `/.claude/skills/design-create-compositions/subroutines/prep/page-planner.md`
- `/.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`

**Actions:**
1. Map the landing page and any variant-bearing surfaces to concrete component compositions.
2. Preserve a stable base layout while making variant differences explicit in the composition output.
3. Do not create individual composition files for disclaimer or privacy-policy pages. Those pages use a declared boilerplate layout: page header -> legal content -> page footer.
4. Treat composition maps as authoritative for page-level section order and page assembly decisions.

#### Phase 3e: Analytics Configuration
- **Skill:** arch-create-analytics-config
- **Scope:** `plan`
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Generate the desired-state analytics package for ad-driven landing traffic before Astro implementation begins.

**Input:**
- `/.spec/shared/business/goals/conversion.md`
- `google_ads` record from `/.spec/shared/business/integrations/google-analytics.yaml`
- `/.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/custom/`
- Landing routes implied by Phase 3d
- Privacy consent scope and Clarity choice from `/.spec/shared/business/legal/privacy-context.yaml`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/gtm-desired-state.json`
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/implementation-guide.md`

**Subroutines:**
- `/.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md`
- `/.claude/skills/arch-create-analytics-config/subroutines/decisions/container-type.md`
- `/.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md`
- `/.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md`

**Actions:**
1. Read the `google_ads` record; a missing record halts `ADS_METHOD_MISSING`, `ga4_import` or `native_tags` without `advertising: on` in the privacy record halts `ADS_CONSENT_MISSING`, and `native_tags` on a non-`gtm` container halts `INVALID_CONFIG`. When `google-analytics.yaml` or `privacy-context.yaml` already exists, the remedy is to add the `google_ads` record or `advertising: on` through `admin-amend-business-records`, as Phase 6a does for `gtm.workspace_containers`, then rerun this phase.
2. Generate GTM, GA4, and optional Clarity configuration aligned to landing routes and form-conversion goals.
3. Produce implementation guidance for dataLayer events, GA4 key events for Google Ads import, consent handling, and CSP hints.
4. Keep this handoff continuous into development rather than as a detached later add-on.

### Development Group (Phases 4a-4c)

Phase group with fork/join parallelism. Data extraction and page assembly are each prep/execution/finalize triples; component build runs parallel with data-extraction execution. When `offer_slug` is bound, outputs are offer-scoped: Astro source under `src/offers/<slug>/` and static assets under `public/offers/<slug>/`. All development sub-phases must use the shared execution-log convention at `/.claude/skills/_shared/subroutines/logging/execution-log.md`. Logs are written last and passed forward with each handoff.

#### Phase 4a: Development Data Extraction
- **YAML:** `development-data-extraction-prep` → `development-data-extraction` → `development-data-extraction-finalize`
- **Skills:** dev-build-astro (routes `offer-data-extraction-prep`/`data-extraction-finalize`) + dev-extract-batch
- **Finalize order:** inside `development-data-extraction-finalize`, `phases/site-media-publish` runs the media publisher (`site-media-publisher.ts publish`) after `phases/media-asset-integration` and before `phases/image-prop-wiring`
- **Scope:** `data-extraction-prep` / `data-extraction` / `data-extraction-finalize`
- **Type:** log
- **Checkpoint:** No
- **Parallelizable:** Yes (execution)
- **Purpose:** Convert validated copy, composition, and analytics planning into structured data inputs for Astro page assembly.

**Input:**
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/landing-page.md`
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/landing-page-variants.md`
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/field-mapping.md`
- `/.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/custom/`
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/implementation-guide.md`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/development/[project]/data/landing-page.json`
- `/.spec/workspaces/[workspace]/deliverables/development/[project]/data/variant-overrides.json`
- `/.spec/workspaces/[workspace]/deliverables/development/[project]/data/analytics-events.json`
- `/.spec/workspaces/[workspace]/logs/development/dev-build-astro/[YYYY-MM-DD]-landing-data-extraction.md`

**Actions:**
1. Run `prep/shared-data-prepass` to produce shared data artifacts before batched extraction.
2. Normalize page copy and variant overrides into structured data.
3. Extract form field definitions and analytics-event metadata for downstream implementation.
4. Write the execution log using the shared execution-log convention and include the log path in the task output.

#### Phase 4b: Development Component Build
- **Skill:** dev-build-astro
- **Scope:** `component-build`
- **Type:** log
- **Checkpoint:** No
- **Parallelizable:** Yes
- **Parallel-with:** `development-data-extraction`
- **Purpose:** Translate the verified component library into Astro components and expose the agreed variant slots as component props.

**Input:**
- `/.spec/workspaces/[workspace]/deliverables/design/components/[project]/_component-library.html`
- `/.spec/workspaces/[workspace]/deliverables/design/components/[project]/_component-map.json`
- `/.spec/workspaces/[workspace]/deliverables/design/systems/[project]/tokens.yaml`
- `/.spec/shared/business/brand/assets/`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/development/[project]/components/`
- `/.spec/workspaces/[workspace]/deliverables/development/[project]/styles/`
- `/.spec/workspaces/[workspace]/logs/development/dev-build-astro/[YYYY-MM-DD]-landing-component-build.md`

**Actions:**
1. Build Astro component equivalents from the component library.
2. Keep headline and CTA variant differences in props or equivalent component inputs rather than duplicated component trees.
3. Write the execution log using the shared execution-log convention and include the log path in the task output.

#### Phase 4c: Development Page Assembly
- **YAML:** `development-page-assembly-prep` → `development-page-assembly` → `development-page-assembly-finalize`
- **Skills:** dev-build-astro (routes `page-assembly-prep`/`page-assembly-finalize`) + dev-assemble-batch
- **Prep order:** inside `development-page-assembly-prep`, `prep/forms-provision` runs between `analytics/apply-config` and `phases/pre-page-gate`
- **Scope:** `page-assembly-prep` / `page-assembly` / `page-assembly-finalize`
- **Type:** log
- **Checkpoint:** No
- **Parallelizable:** Yes (execution)
- **Purpose:** Join the structured data and built components into a static Astro landing package with bounded variants, analytics hooks, and production-ready routes.

**Input:**
- All Phase 4a outputs
- All Phase 4b outputs
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/implementation-guide.md`
- `/.spec/shared/business/goals/conversion.md` and `/.spec/shared/business/campaigns/brief.md` (form intents and recipients for `prep/forms-provision`)

**Output:**
- Assembled Astro source in the target project folder
- `/.spec/workspaces/[workspace]/deliverables/development/[project]/variant-manifest.json`
- `/.spec/workspaces/[workspace]/context/development/[project]/unit-specs/form-keys.yaml` (`prep/forms-provision`)
- `/.spec/workspaces/[workspace]/logs/development/dev-build-astro/[YYYY-MM-DD]-landing-page-assembly.md`

**Actions:**
1. Assemble the landing page from component outputs plus extracted content data.
2. Emit static route variants such as `/v/a`, `/v/b`, and `/v/c` when approved variants exist; root `/` may be omitted for an intentionally index-less package.
3. Run `prep/forms-provision` to provision a Formspark form for every rendered form and publish `unit-specs/form-keys.yaml`; the subroutine derives intents from `conversion.md` and `campaigns/brief.md`, inventory from `composition_maps_path`, and scopes by `offer_slug` when bound. Input problems are reported in one halt before any provider call.
4. Enforce the max-3-variant cap.
5. Produce `variant-manifest.json` documenting route, variant identity, headline, CTA, and enough structure for pre-deploy validation to detect drift. The exact JSON schema is implementation-owned by `dev-build-astro`.
6. Implement analytics hooks from `analytics-config.yaml` and `implementation-guide.md`. When `offer_slug` is bound, place a per-offer privacy page when the offer's vendors or purposes differ from the shared one.
7. Write the execution log using the shared execution-log convention and include the log path in the task output.

### Phase 5: Pre-Deploy Validation
- **Skill:** Internal
- **Type:** system
- **Checkpoint:** Yes
- **Purpose:** Validate the built landing package against its conversion, build, and integration contract before user deployment.

**Input:**
- Astro package built by `development-build-verify` after `development-forms-declaration` and checked by `development-render-verify`
- `/.spec/workspaces/[workspace]/deliverables/development/[project]/variant-manifest.json`
- `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/field-mapping.md`
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/implementation-guide.md`

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project].md`

**Checks:**
- `/.claude/skills/_shared/subroutines/validation/message-match.md`
- `/.claude/skills/_shared/subroutines/validation/page-speed.md`
- `/.claude/skills/_shared/subroutines/validation/form-integration.md`
- `/.claude/skills/_shared/subroutines/validation/build-check.md`

**Actions:**
1. Verify the ad promise and the landing-page promise still match.
2. Verify the build keeps the approved mockup navigation and its single conversion intent.
3. Verify the build succeeds, the required routes exist, and assets are present.
4. Verify form configuration, field mapping, required environment setup, the `forms.yaml` provenance chain back to the provision receipt, and — with per-run operator consent — live delivery evidence (`validation/form-integration` PASSes only on recorded delivery evidence; declined or unavailable probes report a delivery-unverified WARN).
5. Verify page-speed readiness and variant drift against `variant-manifest.json`.
6. Block deployment until the remaining validation checks pass or are resolved.

### Phase 6-prep: Deployment Prep
- **Skill:** dev-cf-workers-deploy
- **Type:** artifact
- **Checkpoint:** Yes
- **Purpose:** Emit preview-safe Cloudflare Workers deploy config, then pause for the operator to push the repository.

There is one `deploy.yaml` per workspace. Join mode engages when `offer_slug` is bound and a recorded hub (repo, Worker, domain) verifies live; an unbound walk, or a bound offer with no recorded hub, runs create mode; a recorded hub that fails verification halts `HUB_CHECK_FAILED` and never falls back to create.

**Actions (create mode):**
1. Skill writes `wrangler.jsonc` with Workers static assets config only.
2. Skill writes `.spec/workspaces/[workspace]/infrastructure/deploy.yaml`.
3. Operator reviews the generated config and pushes the repository to GitHub.

**Actions (join mode):**
1. Skill runs the hub check: the recorded repo, Worker, and domain must verify live.
2. Skill runs the unchanged-output gate: it builds the candidate, compares every existing route's HTML (asset references normalized to content digests) and every loaded asset against the build at the recorded `live_commit_sha`, and only additions declared in the offer's `offers.yaml` entry may differ.
3. Skill checks every form of the candidate build and halts `FORM_DELIVERY_FAILED` naming the owning offer.
4. Skill confirms the offer's receipt entries are `ready` in the provision receipt `/.spec/shared/business/integrations/formspark.yaml`.
5. Skill makes no `wrangler.jsonc` write and no hub-field writes to `deploy.yaml`. It records the candidate head sha and `prep_at`, then the operator pushes the merged repository to GitHub under the same push checkpoint as create mode.

**Hard gate:** Operator confirms the repo push before deployment bring-up.

### Phase 6-bringup: Deployment Bring-Up
- **Skill:** dev-cf-workers-deploy
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Establish the Worker, wire Workers Builds, poll the first build, and verify `workers.dev`.

**Actions (create mode):**
1. Skill validates env, registry, deploy config, and Wrangler version.
2. Skill runs `wrangler deploy` with explicit Cloudflare env.
3. Skill connects the pushed GitHub repository to Workers Builds.
4. Skill triggers and polls the first production build.
5. Skill verifies the `workers.dev` preview URL.

**Actions (join mode):**
1. Skill makes no local deploy or trigger call. The push drives Builds on the existing Worker.
2. Skill verifies the pushed branch head equals the candidate sha prep recorded (head-equality gate).
3. Skill polls the Cloudflare deployments list for a deployment created after `prep_at` and records it.
4. Skill runs full route checks: every declared new offer route plus every running route.

**Output:** `website_url` for Analytics Apply is the verified `workers.dev` URL in create mode, the recorded hub domain in join mode.

### Phase 6-go-live: Deployment Go-Live
- **Skill:** dev-cf-workers-deploy
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Operator-invoked custom-domain cutover after the config-sync durability model is settled.

**Actions (create mode):**
1. Skill previews DNS and custom-domain actions.
2. Operator confirms cutover intent.
3. Skill attaches Worker custom domains, creates the canonical redirect, and verifies the canonical host.

**Actions (join mode):**
1. Skill makes no DNS, certificate, custom-domain, or redirect calls. The hub domain and Worker already serve.
2. Skill checks every declared new offer route plus every running offer route.
3. Skill writes `go_live.completed_at` only on a full route-check pass.

**Hard gate:** Go-live is blocked until the config-sync smoke chooses the durability model.

When `emdash-cms` is selected, run the on-demand `go-live-checks` route right after `deployment-go-live`, and `client-acceptance` after the client gets access.

### Analytics Apply Group (Phases 6a-6b)

Same API path as the website blueprint. Each workspace owns its own GTM container: the apply run replaces every resource this skill created in its target container, so the landing workspace must never target the website's container. The target is `gtm.workspace_containers.<workspace>` in `/.spec/shared/business/integrations/google-analytics.yaml`. Preflight binds `gtm_container: workspace`, so a missing entry halts `MISSING_CREDENTIALS` instead of falling back to `gtm.container_public_id`. The page-assembly and build-verify phases bind the same input, so the build loads only this container and halts `MISSING_ANALYTICS_ID` when the entry is missing.

Both containers send to one GA4 property and one web stream. Reports split landing from website traffic by the built-in Hostname dimension, and leads also carry `form_location`. No extra event parameter, custom dimension, or per-workspace property key is added.

**Input (shared across sub-phases):**
- `project_slug` from project context
- `website_url` (verified `workers.dev` URL produced by `deployment-bringup`)
- `analytics_config_path` from Phase 3e (re-uses existing desired state)
- `deliverable_dir` from Phase 3e (writes `outputs.json` alongside existing files)

#### Phase 6a: Analytics Apply Preflight
- **Skill:** arch-create-analytics-config
- **Scope:** `preflight`
- **Route:** `preflight`
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Record the apply/decline election (bound to apply) and, on apply, check the `.env` OAuth keys, the integrations file and analytics-config.yaml, then sign in read-only to find this workspace's GTM container and the GA4 web stream before any change.

The phase binds `inputs.analytics_election: apply`, so the Google API path is the default: the operator only adds `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` and `GOOGLE_OAUTH_REFRESH_TOKEN` to the project-root `.env` (setup: `.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md`). When the landing workspace has no container of its own yet, the operator creates an empty web container (in Tag Manager or via the API) and records its public ID under `gtm.workspace_containers.<workspace>` through `admin-amend-business-records` before this phase. The orchestrator sets `analytics_election: decline` only when the operator asks for the JSON container import for this run, or when the analytics config uses `container.type: ga4-direct` (the API arm configures GTM containers only and halts `APPLY_NEEDS_GTM_CONTAINER`).

**Output:**
- `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-apply-branch.json`

#### Phase 6b: Analytics Apply Execute
- **Skill:** arch-create-analytics-config
- **Scope:** `execute`
- **Route:** `execute`
- **Type:** artifact
- **Checkpoint:** No
- **Purpose:** Execute the branch recorded in `analytics-apply-branch.json`: an `apply-elected` decision publishes GTM/GA4 resources via API and writes outputs, a `declined` decision writes the console import with zero API calls.

**Output:**
- `decision: apply-elected` -> `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/outputs.json` (real resource IDs and the live readback) and `gtm-container-import.json` (the file that was applied)
- `decision: declined` -> `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/gtm-container-import.json` (manual console import)
- Updated `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/api-log.md`

**What the skill does in execute mode:**
- Runs `apply/execute-run` on the branch recorded in `analytics-apply-branch.json`

## Skill Assignments

| Phase | Skill | Type | Output |
|---|---|---|---|
| 0 | (manual) | system | `/.spec/shared/business/` structure |
| 1 | (manual) | user | operator-supplied or agent-filled campaign and integration inputs |
| 1r | write-research-voc | artifact | `/.spec/shared/business/voc/research.md` |
| 2a | write-draft-landing-copy (`prep`) | artifact | copy prep packet |
| 2b | write-draft-landing-copy (`execution`) | artifact | landing copy package |
| 2c | write-review-copy (`landing`) | log | landing copy edited in place + edit log |
| 3a | design-create-design-system | artifact | `/.spec/workspaces/[workspace]/deliverables/design/systems/` |
| 3a-audit | test-audit-design-impeccable | artifact | `/.spec/workspaces/[workspace]/deliverables/testing/impeccable/` |
| 3b | design-create-mockup | artifact | `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/` |
| 3b-v | test-verify | log | `/.spec/workspaces/[workspace]/logs/` |
| 3b-audit | test-audit-design-impeccable | artifact | `/.spec/workspaces/[workspace]/deliverables/testing/impeccable/` |
| 3b-r | dev-lens-connector | artifact | `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/_lens-review/` |
| 3b-f | design-create-mockup (refine) | artifact | final.html + _applied-annotations.json beside the chosen variant |
| 3c | design-create-components | artifact | `/.spec/workspaces/[workspace]/deliverables/design/components/` |
| 3c-audit | test-audit-design-impeccable | artifact | `/.spec/workspaces/[workspace]/deliverables/testing/impeccable/` |
| 3d | design-create-compositions | artifact | `/.spec/workspaces/[workspace]/deliverables/design/compositions/` |
| 3d-audit | test-audit-design-impeccable | artifact | `/.spec/workspaces/[workspace]/deliverables/testing/impeccable/` |
| 3e | arch-create-analytics-config (`plan`) | artifact | `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/` |
| 4a | dev-build-astro (`offer-data-extraction-prep`/`data-extraction-finalize`) + dev-extract-batch | log | structured data files + execution log |
| 4b | dev-build-astro (`component-build`) | log | Astro components + execution log |
| 4c | dev-build-astro (`page-assembly-prep`/`page-assembly-finalize`) + dev-assemble-batch | log | assembled Astro source + variant manifest + execution log |
| 5 | (internal) | system | pre-deploy validation report |
| 6-prep | dev-cf-workers-deploy (`prep`) | artifact | deploy config + preview-safe wrangler.jsonc |
| 6-bringup | dev-cf-workers-deploy (`bring_up`) | log | verified workers.dev URL |
| 6a | arch-create-analytics-config (`preflight`) | artifact | branch artifact + read-only access check |
| 6b | arch-create-analytics-config (`execute`) | artifact | outputs.json (live readback) |
| 6-go-live | dev-cf-workers-deploy (`go_live`) | log | custom-domain cutover evidence |

## Handoffs

### Handoff 1: Phase 0 -> Phase 1
**Context to pass:**
- Created `/.spec/shared/business/` structure
- Required and recommended input file list

**Validation criteria:**
- All required folders exist
- `integrations/` path exists
- `competitors/swipe-file/` path exists

**Failure action:** block

### Handoff 2: Phase 1 -> Phase 1r -> Phase 2a
**Context to pass to Phase 1r:**
- `business_data_path`: `/.spec/shared/business/`
- `outputs.deliverable_dir` for the draft and `outputs.business_paths: ["/.spec/shared/business/voc/research.md"]`

**Context to pass to Phase 2a:**
- Campaign brief
- Audience and conversion goals
- Brand assets and voice guidance
- `voc_research_path`: `/.spec/shared/business/voc/research.md`, and `no_customer_words_approval` when the operator gave one
- Testimonials at `customers/testimonials.md`, if provided
- `google-analytics.yaml` `google_ads` record as a pass-through dependency for later analytics planning
- Swipe-file references, if provided

**Validation criteria:**
- Required Phase 1 files exist
- `google-analytics.yaml` carries the `google_ads` record with `method` `ga4_import`, `native_tags` or `none`
- Form intents in `conversion.md` and `campaigns/brief.md` are complete enough for `prep/forms-provision` (purposes and any stated recipients per rendered form)

**Failure action:** block

### Handoff 3: Phase 2a -> Phase 2b
**Context to pass:**
- VOC synthesis packet
- Awareness and offer-commitment recommendation
- Trust-signal plan
- Section sequence

**Validation criteria:**
- All Phase 2a prep outputs exist
- Copy mode recommendation is explicit
- Missing or empty customer words carry the operator's `no_customer_words_approval`

**Failure action:** retry

### Handoff 4: Phase 2b -> Phase 2c -> Phase 3a
**Context to pass:**
- `copy-review` gets the execution handoff as `previous_phase_handoff_path` and the writer brief as `writer_brief_path`
- Landing-page copy
- Variant headline and CTA set
- Legal-page copy
- Form-label and field-mapping text

**Validation criteria:**
- `landing-page.md` exists
- `landing-page-variants.md` exists
- `disclaimer.md` and `privacy-policy.md` exist

**Failure action:** retry

### Handoff 5: Phase 3a -> Phase 3b
**Context to pass:**
- Design tokens
- Copy package
- Brand assets

**Validation criteria:**
- `design-system.md` exists
- `tokens.yaml` exists
- Token system covers typography, color, spacing, and form styles

**Failure action:** retry

### Handoff 6: Phase 3b -> mockups-content-verify -> mockups-impeccable-audit -> Phase 3b-r
**Context to pass:**
- `variants_dir`: audited variants directory from Phase 3b
- `deliverable_dir`: the mockups deliverable directory
- `phase_handoff_path`: the `mockups-prep` handoff (design-create-mockup prep)
- Variant notes
- Rendered-variant review evidence from the `rendered-variants` audit

**Validation criteria:**
- At least one variant HTML exists
- Audited variant set exists for Lens client review
- Mockup content coverage passed
- Mockup impeccable audit passed
- Partner identity exists at `.spec/shared/infrastructure/partner.yaml`

**Failure action:** retry

### Handoff 7: Phase 3b-r -> Phase 3b-f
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

### Handoff 8: Phase 3b-f -> Phase 3c
**Context to pass:**
- Chosen variant HTML path (`final.html`, the operator-approved refined canon from Phase 3b-f)
- Design tokens
- Copy package

**Validation criteria:**
- `final.html` exists at the `chosen_variant_path` the blueprint consumes
- Refine checkpoint approved (operator approval given; batch resolve dispatched)
- `tokens.yaml` exists

**Failure action:** retry

### Handoff 9: Phase 3c -> Phase 3d
**Context to pass:**
- Component library HTML
- Component map
- Variant-capable component regions

**Validation criteria:**
- `_component-library.html` exists
- `_component-map.json` exists
- Variant slots are documented without duplicating component structures

**Failure action:** retry

### Handoff 10: Phase 3d -> Phase 3e
**Context to pass:**
- Composition maps for the landing page and approved variants
- Declared boilerplate legal-page layout
- `google_ads` record carried forward from Phase 1
- Conversion goals from `goals/conversion.md`

**Validation criteria:**
- Composition files exist for every variant-bearing landing surface
- Legal-page boilerplate layout is declared in Phase 3d documentation
- `google_ads` record remains present

**Failure action:** retry

### Handoff 11: Phase 3e -> Phase 4a + Phase 4b
**Context to pass:**
- `analytics-config.yaml`
- `implementation-guide.md`
- Component library and component map
- Composition maps
- Copy package and field mapping

**Validation criteria:**
- Desired-state analytics deliverables exist
- Component library exists
- Composition maps exist
- Copy package files exist

**Failure action:** retry

### Handoff 12: Phase 4a + Phase 4b -> Phase 4c
**Context to pass:**
- Structured content and analytics data from Phase 4a
- Astro components and styles from Phase 4b
- Execution logs from both sub-phases

**Validation criteria:**
- Data extraction outputs exist
- Component-build outputs exist
- Both execution logs exist and identify the correct phase scope

**Failure action:** retry

### Handoff 13: Phase 4c -> Phase 5
After assembly, run `development-forms-declaration`, `development-build-verify` and `development-render-verify` in order before handing off the built package.

**Context to pass:**
- Built Astro package
- Variant manifest
- Page-assembly execution log
- Analytics implementation inputs

**Validation criteria:**
- Build output exists
- `variant-manifest.json` exists when variants are used
- Page assembly log exists
- Landing routes and legal routes are present

**Failure action:** block

### Handoff 14: Phase 5 -> Phase 6-prep
**Context to pass:**
- Validation report
- Deployment instructions
- Required environment and form-integration notes

**Validation criteria:**
- Validation report shows all required checks passed
- Variant drift check passed
- Form integration check passed under the delivery-evidence verdict contract (PASS requires recorded delivery evidence; a delivery-unverified WARN is surfaced to the operator, never silently treated as PASS)

**Failure action:** block

### Handoff 15: Phase 6-bringup -> Phase 6a
**Context to pass:**
- `project_slug`
- `website_url` (verified `workers.dev` URL in create mode, the recorded hub domain in join mode)
- `analytics_config_path` and `deliverable_dir` from Phase 3e
- Deployment confirmation and host context

**Validation criteria:**
- User confirmed the site is live
- The live site loads this workspace's container (`src/data/analytics.public.json` holds its public ID)
- `analytics-config.yaml` still matches the deployed landing package
- `/.spec/shared/business/integrations/google-analytics.yaml` names this workspace's own container under `gtm.workspace_containers` and carries `ga4.measurement_id` and `ga4.property_id`

**Failure action:** block

### Handoff 16: Phase 6a -> Phase 6b
**Context to pass:**
- Branch artifact from preflight

**Validation criteria:**
- `analytics-apply-branch.json` exists with `decision: "apply-elected"` or `"declined"`
- On `apply-elected`, the three `GOOGLE_OAUTH_*` keys are present in `.env` and the read-only access check resolved this workspace's container and the GA4 web stream

**Failure action:** block

### Handoff 17: Phase 6b -> Phase 6-go-live
**Context to pass:**
- `outputs.json` with the published version and live readback

**Validation criteria:**
- On `apply-elected`, the live container version matches `gtm-container-import.json`
- On `declined`, `gtm-container-import.json` exists for the operator import

**Failure action:** block

## Landing-Specific Divergences

| Website Blueprint Surface | Landing Blueprint Difference | Reason |
|---|---|---|
| Information architecture phase | Omitted | Landing pages have a fixed, narrow page package and do not need full IA before copy. |
| Wireframing phase | Replaced by copy prep section sequencing | Section order is a copy decision first for ad traffic and does not need separate wireframes. |
| SEO planning and SEO validation | Omitted | This workflow is optimized for paid-traffic conversion, not organic search growth. |
| Content writing phases | Renamed to `copy-prep` and `copy-execution` | Landing copy is conversion-specific and uses awareness plus offer-commitment mode selection instead of general page batching. |
| Mockup scope | Focused on one landing page with variants | The package centers on one conversion page, not a broad multi-page homepage plus inner-page set. |
| Composition maps | Only for landing and variant-bearing surfaces | Legal pages are boilerplate and do not justify individual composition files. |
| Development | Emits static route variants and a variant manifest | Landing pages require bounded A/B testing without client-side switching. |
| Typed nav render coverage | Excluded from `development-render-verify` | This blueprint validates `validation/no-navigation` at pre-deploy and does not emit a typed navigation header. |
| Pre-deploy validation | Uses conversion-focused validators | Message match, no navigation, page speed, form integration, and build integrity matter more than SEO validation here. |
| Deployment follow-up | Adds analytics apply preflight and execute | Paid campaigns need GTM and GA4 resources activated after the site is live. |
| Inputs | Adds the `google_ads` record and swipe-file references | Ad conversion import and competitive reference patterns are core landing-page inputs. |

## Subroutine Implementation Priority Tiers

### Tier 1

| Subroutine | Phase | Why First |
|---|---|---|
| `prep/voc-research-synthesis` | 2a | VOC synthesis anchors the strongest conversion copy decisions. |
| `prep/awareness-stage-classifier` | 2a | Copy mode depends on awareness and offer commitment. |
| `validation/message-match` | 5 | Ad promise and page promise must align for paid traffic. |
| `validation/page-speed` | 5 | Slow landing pages destroy conversion before copy can matter. |

### Tier 2

| Subroutine | Phase | Why Second |
|---|---|---|
| `prep/trust-signal-planner` | 2a | Trust placement changes conversion performance materially. |
| `prep/section-sequence-planner` | 2a | Section order replaces wireframing in this blueprint. |

### Tier 3

| Subroutine | Phase | Why Later |
|---|---|---|
| `validation/no-navigation` | 5 | Simple structural check with low implementation risk. |
| `validation/form-integration` | 5 | Formalizes a contract already implied by existing validation. |
| `validation/build-check` | 5 | Formalizes build and route verification already expected in this workflow. |

## User Checkpoints

1. **After Phase 1:** Confirm campaign inputs, the `google_ads` record, and form access are complete.
2. **After Phase 1r:** Review the saved customer quotes, or the empty result and its sources, before copy prep.
3. **After Phase 3b-r:** Relay the client's chosen variant and edits-done; the orchestrator then pulls the annotation snapshot.
4. **After Phase 3b-f:** Loop back to Lens Client Review for another round, or approve the refined canon (one batch confirmation resolves the annotations).
5. **After Phase 5:** Review validation results and confirm deployment readiness.
6. **After Phase 6-prep:** Push the prepared repository and confirm it is ready for Workers bring-up.

## Constraints

1. Blueprint scope is document contract plus stub surfaces only. No skill internals are changed here.
2. No separate wireframing phase exists in this workflow.
3. No SEO planning or SEO validation phases exist in this workflow.
4. The landing package always includes one main landing page plus disclaimer and privacy-policy pages.
5. The main landing page is a one-scroll conversion surface with one primary offer.
6. Maximum static variants is 3.
7. Composition maps cover landing and variant-bearing surfaces only.
8. Legal pages use the declared boilerplate layout and do not receive individual composition files.
9. Existing subroutine files remain untouched. This blueprint only adds new stub surfaces.
10. `variant-manifest.json` is required whenever more than one landing variant is assembled.
11. Development execution logs must follow the shared execution-log convention.
12. Authority language in this document is documentation-scoped only.

## Technical Requirements

### Stack
- **Framework:** Astro
- **Styling:** Tailwind CSS
- **Hosting:** static host such as Cloudflare Pages, Netlify, or Vercel
- **Forms:** form provider
- **Analytics:** GTM, GA4, optional Clarity via analytics config

### Pages Required
1. **Landing Page** (served by declared static route variants; root `/` is optional). When `offer_slug` is bound the offer routes are `/<slug>` plus its variants at `/<slug>/v/<variant>`.
2. **Disclaimer** (`/disclaimer`; per offer `/<slug>/disclaimer`)
3. **Privacy Policy** (`/privacy`). Per offer when its vendors or purposes differ from the shared one.
4. **Thank You** (form confirmation target; per offer `/<slug>/thank-you`)

### A/B Variant Requirements
- Copy execution may produce up to 3 route variants.
- Component build exposes approved variant slots as component props or equivalent inputs.
- Page assembly emits static routes rather than client-side experiments.
- `variant-manifest.json` must record route, variant identity, headline, CTA, and enough structural information for drift validation.
- Pre-deploy validation must reject variants that diverge outside the approved variant-bearing slots.

### Form Requirements
- All forms submit through the configured form provider, wired via the shared `forms/formspark` subroutine (provider rules live in `.claude/skills/_shared/libraries/formspark/INDEX.md`).
- Every provider-backed form is declared in `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml` (`forms-config-v1`) with `form_key` plus `source_ref` resolving to the provision receipt `/.spec/shared/business/integrations/formspark.yaml`; `form_id` and `botpoison_public_key` resolve from the receipt through `unit-specs/form-keys.yaml`.
- When `offer_slug` is bound, `finalize/forms-declaration` stamps each offer entry's `key_env` as a declared name only — nothing reads the env value.
- Field names and user-facing labels are documented in `field-mapping.md`.
- Form validation, confirmation, and error states must be implemented before deployment.

### Analytics Requirements
- The `google_ads` record in `google-analytics.yaml` sets the Google Ads conversion method: `ga4_import` (GA4 key events imported through a GA4-Ads link), `native_tags` (signed Google Ads conversion tags built in the GTM container from the record's `conversion_id` in the form `AW-<digits>` and its `generate_lead`/`phone_call` labels; needs `advertising: on` in the privacy record and a `gtm` container) or `none`. Other ad platforms are unsupported.
- Analytics config must produce desired-state files before development begins.
- Deployment must be complete before analytics apply preflight can run.
- Analytics apply preflight writes the branch artifact and checks access read-only; execute publishes this workspace's own GTM container via the API and writes `outputs.json` with the live readback.

## Prerequisites

### Required Skills

| Skill | Status | Notes |
|---|---|---|
| `write-research-voc` | Exists | customer quotes in `info-gathering-research` |
| `write-draft-landing-copy` | Exists | repeated across `copy-prep` and `copy-execution` |
| `write-review-copy` | Exists | route `landing`, phase `copy-review` |
| `design-create-design-system` | Exists | design-system generation |
| `design-create-mockup` | Exists | mockup generation; repeated across `mockups-prep`, `mockups-finalize`, and `mockups-refine` |
| `dev-lens-connector` | Exists | Lens client review publish/pull/resolve |
| `design-create-components` | Exists | component library extraction |
| `design-create-compositions` | Exists | composition mapping |
| `arch-create-analytics-config` | Exists | planning plus API preflight and execute routes |
| `dev-build-astro` | Exists | split development lifecycle |

### Required Folders
- `/.spec/shared/business/`
- `/.spec/writing/`
- `/.spec/design/`
- `/.spec/architecture/`
- `/.spec/development/`
- `/.spec/testing/`

## Error Handling

| Error Type | Action |
|---|---|
| Missing required user input | block and return to Phase 1 |
| Copy or design validation failure | retry the failing producing phase with the reported correction |
| Lens review or refine checkpoint rejection | return to the requested mockup review or refine phase |
| Validation failure in Phase 5 | block deployment until fixed in Phase 4c |
| Build failure during development | retry the failing development sub-phase with specific correction |
| Analytics preflight failure | block execute until credentials, the workspace container entry, or access are corrected |
| Analytics execute failure | block go-live until the live container version matches `gtm-container-import.json` |

## Handoff Notes

1. Landing workflows are conversion-first, so section sequence and message match matter more than wireframe completeness or SEO breadth.
2. Copy prep replaces wireframing by producing section order, trust placement, and copy mode before design begins.
3. The mockup variant set is judged by the `rendered-variants` review before variant selection.
4. The component library is authoritative for component internals; composition maps are authoritative for page-level layout and variant-bearing surfaces.
5. The `google_ads` record is an upstream input, not a late deployment note. It flows into analytics planning and the apply readback.
6. Development is a fork/join flow: data extraction and component build happen in parallel, but page assembly waits for both.
7. Analytics apply is a continuous post-build follow-through from deployment, not a separate discovery cycle.
8. Existing legacy subroutines remain valid. This blueprint adds new stub contracts without renaming or normalizing old ones.
