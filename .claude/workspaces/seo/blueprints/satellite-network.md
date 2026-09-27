---
name: satellite-network
version: "1.0.0"
type: blueprint
workspace_package: seo
workspace_scope: named
artifact_root: seo/
planning_root: .spec/workspaces/seo/
phases:
  - name: foundation-init
    skill: manual
    checkpoint: false
    actor: system
  - name: network-provider-discovery
    skill: arch-discover-providers
    checkpoint: false
  - name: per-site-persona
    skill: arch-define-entity
    checkpoint: false
    parallelizable: true
    parallel-with: per-site-ia
  - name: per-site-ia
    skill: arch-differentiate-satellite-anatomy
    checkpoint: false
    parallelizable: true
  - name: per-site-design-system
    skill: design-create-design-system
    checkpoint: false
    route: satellite
    parallelizable: true
    parallel-with: per-site-persona
  - name: per-site-design-system-impeccable-audit
    skill: test-audit-design-impeccable
    checkpoint: false
  - name: per-site-schema-discovery
    skill: arch-discover-page-schema
    checkpoint: false
    parallelizable: true
    parallel-with: per-site-authority-links
  - name: per-site-authority-links
    skill: write-network-link-plan
    checkpoint: false
    parallelizable: true
  - name: per-site-image-bootstrap
    skill: design-bootstrap-image-slots
    checkpoint: false
  - name: per-site-image-bootstrap-impeccable-audit
    skill: test-audit-design-impeccable
    checkpoint: false
  - name: per-site-content-weave
    skill: write-satellite-content
    checkpoint: false
    inputs:
      mode: per-site
  - name: per-site-build
    skill: dev-build-astro
    checkpoint: false
    scope: satellite-network
    parallelizable: true
    parallel-with: per-site-dom-anonymize
  - name: per-site-dom-anonymize
    skill: dev-anonymize-dom
    checkpoint: false
    parallelizable: true
  - name: per-site-audit
    skill: test-audit-satellite-network
    checkpoint: false
    scope: per-site
    parallelizable: true
  - name: network-preapproval-status
    skill: cast-satellite-status-report
    checkpoint: false
    scope: preapproval
  - name: network-human-gate
    skill: manual
    checkpoint: true
    actor: user
  - name: per-site-domain-purchase
    skill: dev-cf-domain-purchase
    checkpoint: false
  - name: per-site-deploy
    skill: dev-cf-pages-deploy
    checkpoint: false
    parallelizable: true
    inputs:
      deploy_mode: satellite
  - name: network-status-and-drip
    skill: cast-satellite-status-report
    checkpoint: false
    scope: final
---

# Satellite Network

End-to-end workflow for building, auditing, approving, deploying, and maintaining a multi-site **client satellite network**: related websites the operator supplies as real properties connected to the client’s primary business site. Business identity (NAP) is operator-supplied only and is never invented.

## Entry

Operators start with `/admin-activate-workspace seo`, then `/admin-select-blueprint satellite-network`. Phase 1 (`foundation-init`) asks for `satellite-network-config.json` (including complete `entity_intake` on every `partner_business` site), creates network runtime folders, copies the per-site template, writes the initial ledger, and refuses divergent re-init for existing networks.

## Workflow

```text
foundation -> persona/ia/design -> schema/links -> image/content -> build/dom-differentiate -> audit -> status -> gate -> domain/deploy -> status/publish-cadence
```

## Dispatch

The manifest delegates target selection to each `SKILL.md` unless a phase carries explicit `scope`. Duplicate-skill phases use `scope` so checkpoint and spawn enforcement can disambiguate them.

## Human Gate

`network-preapproval-status` refreshes STATUS.html immediately before the gate. `network-human-gate` is the only blueprint checkpoint. `/satellite-approve` and `/satellite-reject` (and deprecated `/pbn-*` aliases) resolve the framework checkpoint gate after deploy-readiness evidence passes.

## Domain Artifacts

Schemas, examples, fixtures, scripts, and reference data live under `.claude/workspaces/seo/satellite-network/`, not beside this manifest in the `blueprints/` directory.

## Runbook

The operator runbook lives at `.claude/workspaces/seo/satellite-network/runbook.md` so the `blueprints/` directory remains pure manifests only.

## Verification

The fixture runner at `.claude/workflow/scripts/test-satellite-network-blueprint.ts` validates manifest frontmatter, command discoverability, coordination registry shape, checkpoint integration, and wrapper placement.

## Phase Contracts

### Blocking

| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |
|---|---|---|---|---|---|---|---|---|---|
| `satellite-foundation-persona-runtime-map` | foundation-init | per-site-persona | .claude/workspaces/seo/satellite-network/runbook.md | .claude/workspaces/seo/satellite-network/phase-input-map.json | handoff-schema | hook | validate-handoff-schema | PCC-SAT-001 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-foundation-provider-config` | foundation-init | network-provider-discovery | .claude/workspaces/seo/satellite-network/runbook.md | .claude/workspaces/seo/satellite-network/phase-input-map.json | handoff-schema | hook | validate-handoff-schema | PCC-SAT-028 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-persona-ia-voice-schema` | per-site-persona | per-site-ia | .claude/workspaces/seo/satellite-network/schemas/voice-seed.schema.json | .claude/workspaces/seo/satellite-network/schemas/page-inventory.schema.json | handoff-schema | hook | validate-handoff-schema | PCC-SAT-002 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-ia-design-runtime-schema` | per-site-ia | per-site-design-system | .claude/workspaces/seo/satellite-network/schemas/page-inventory.schema.json | .claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json | handoff-schema | hook | validate-handoff-schema | PCC-SAT-003 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-design-audit-handoff` | per-site-design-system | per-site-design-system-impeccable-audit | - | - | handoff-schema | hook | validate-handoff-schema | PCC-SAT-004 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-design-audit-schema-discovery-handoff` | per-site-design-system-impeccable-audit | per-site-schema-discovery | - | - | handoff-schema | hook | validate-handoff-schema | PCC-SAT-005 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-schema-links-runtime-schema` | per-site-schema-discovery | per-site-authority-links | .claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json | .claude/workspaces/seo/satellite-network/schemas/page-inventory.schema.json | handoff-schema | hook | validate-handoff-schema | PCC-SAT-006 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-links-image-bootstrap-handoff` | per-site-authority-links | per-site-image-bootstrap | .claude/workspaces/seo/satellite-network/phase-input-map.json | .claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts | handoff-schema | hook | validate-handoff-schema | PCC-SAT-007 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-image-bootstrap-audit-handoff` | per-site-image-bootstrap | per-site-image-bootstrap-impeccable-audit | - | - | handoff-schema | hook | validate-handoff-schema | PCC-SAT-008 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-image-audit-content-handoff` | per-site-image-bootstrap-impeccable-audit | per-site-content-weave | - | - | handoff-schema | hook | validate-handoff-schema | PCC-SAT-009 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-content-build-runtime-script` | per-site-content-weave | per-site-build | .claude/workspaces/seo/satellite-network/phase-input-map.json | .claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts | handoff-schema | hook | validate-handoff-schema | PCC-SAT-010 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-build-anonymize-runtime-script` | per-site-build | per-site-dom-anonymize | .claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts | .claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts | handoff-schema | hook | validate-handoff-schema | PCC-SAT-011 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-anonymize-audit-runtime-schema` | per-site-dom-anonymize | per-site-audit | .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json | .claude/workspaces/seo/satellite-network/schemas/site-domains.schema.json | handoff-schema | hook | validate-handoff-schema | PCC-SAT-012 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-audit-status-ledger` | per-site-audit | network-preapproval-status | .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json | .claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts | handoff-schema | hook | validate-handoff-schema | PCC-SAT-013 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-status-human-gate-handoff` | network-preapproval-status | network-human-gate | - | - | handoff-schema | hook | validate-handoff-schema | PCC-SAT-014 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-gate-domain-handoff` | network-human-gate | per-site-domain-purchase | - | - | handoff-schema | hook | validate-handoff-schema | PCC-SAT-015 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-domain-deploy-runtime-schema` | per-site-domain-purchase | per-site-deploy | .claude/workspaces/seo/satellite-network/schemas/site-domains.schema.json | .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json | handoff-schema | hook | validate-handoff-schema | PCC-SAT-016 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-anonymize-deploy-hash-baseline` | per-site-dom-anonymize | per-site-deploy | .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json | .claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts | skill-gate-script | skill-gate-script | anonymize-deploy-hash-contract | PCC-SAT-027 | .claude/skills/dev-cf-pages-deploy/test/anonymize-deploy-contract.test.ts |
| `satellite-deploy-status-handoff` | per-site-deploy | network-status-and-drip | - | - | handoff-schema | hook | validate-handoff-schema | PCC-SAT-017 | .claude/hooks/validation/validate-handoff-schema.ts |
| `satellite-persona-design-audit-barrier` | per-site-persona | per-site-design-system-impeccable-audit | - | - | deterministic-deliverable-verification | phase | per-site-design-system-impeccable-audit | PCC-SAT-018 | .claude/workflow/orchestrator/verification.md |
| `satellite-ia-design-audit-barrier` | per-site-ia | per-site-design-system-impeccable-audit | - | - | deterministic-deliverable-verification | phase | per-site-design-system-impeccable-audit | PCC-SAT-019 | .claude/workflow/orchestrator/verification.md |
| `satellite-design-system-design-audit-barrier` | per-site-design-system | per-site-design-system-impeccable-audit | - | - | deterministic-deliverable-verification | phase | per-site-design-system-impeccable-audit | PCC-SAT-020 | .claude/workflow/orchestrator/verification.md |
| `satellite-schema-image-bootstrap-barrier` | per-site-schema-discovery | per-site-image-bootstrap | .claude/skills/arch-discover-page-schema/schema.schema.json | .claude/skills/design-bootstrap-image-slots/scripts/load-model.mjs | deterministic-deliverable-verification | phase | per-site-image-bootstrap | PCC-SAT-021 | .claude/workflow/orchestrator/verification.md |
| `satellite-links-image-bootstrap-barrier` | per-site-authority-links | per-site-image-bootstrap | - | - | deterministic-deliverable-verification | phase | per-site-image-bootstrap | PCC-SAT-022 | .claude/workflow/orchestrator/verification.md |
| `satellite-build-audit-barrier` | per-site-build | per-site-audit | - | - | deterministic-deliverable-verification | phase | per-site-audit | PCC-SAT-023 | .claude/workflow/orchestrator/verification.md |
| `satellite-anonymize-audit-barrier` | per-site-dom-anonymize | per-site-audit | - | - | deterministic-deliverable-verification | phase | per-site-audit | PCC-SAT-024 | .claude/workflow/orchestrator/verification.md |
| `satellite-audit-deploy-gate` | per-site-audit | per-site-deploy | .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json | .claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts | deterministic-deliverable-verification | phase | per-site-deploy | PCC-SAT-025 | .claude/workflow/orchestrator/verification.md |
| `satellite-image-prop-wiring` | per-site-image-bootstrap | per-site-build | - | - | skill-gate-script | skill-gate-script | per-site-build | IPW-SAT-001 | .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js |
| `satellite-design-system-token-path` | per-site-design-system | per-site-image-bootstrap | .claude/skills/design-create-design-system/verification-gates.json | .claude/workspaces/seo/satellite-network/phase-input-map.json | skill-gate-script | skill-gate-script | satellite-tokens-schema | PCC-SAT-026 | .claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs |
| `design-system-motion` | per-site-design-system | per-site-build | .claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml | .claude/skills/dev-build-astro/libraries/motion-mount-guide.md | skill-gate-script | skill-gate-script | verify-astro-architecture | DSM-SAT-001 | .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js |
| `satellite-design-contrast-carrier` | per-site-design-system | per-site-audit | .claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml | .claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md | skill-gate-script | skill-gate-script | check-rendered-contrast | DCC-SAT-001 | .claude/skills/test-audit-satellite-network/scripts/check-rendered-contrast.ts |
| `section-shape-alignment` | per-site-content-weave | per-site-build | - | - | framework-verify | framework-verify-script | framework:verify | SCA-SAT-001 | .claude/hooks/scripts/scan-section-shape-alignment.ts |
| `satellite-section-markdown-piping` | per-site-build | per-site-audit | - | - | skill-gate-script | skill-gate-script | markdown-leak-dist | MLP-SAT-001 | .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js |

Upkeep owner for the section-shape-alignment row: `meta-create-blueprint; meta-update-skill-subroutines`.
Upkeep owner for the markdown piping row: `meta-update-skill-subroutines`.

### Advisory

| id | produced_by | consumed_by | reason_blocking_not_owned |
|---|---|---|---|

### No Blocking Cross-Phase Contract

| phase | reason_no_blocking_contract |
|---|---|
