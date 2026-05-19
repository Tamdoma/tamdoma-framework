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
  - name: per-site-persona
    skill: arch-define-entity
    checkpoint: false
    parallelizable: true
    parallel-with: per-site-ia
  - name: per-site-ia
    skill: arch-create-ia
    checkpoint: false
    parallelizable: true
  - name: per-site-design-system
    skill: design-create-design-system
    checkpoint: false
    parallelizable: true
    parallel-with: per-site-persona
  - name: per-site-design-system-impeccable-audit
    skill: test-audit-design-impeccable
    checkpoint: false
    subroutines:
      - validation/anti-ai-design-smell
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
    subroutines:
      - validation/anti-ai-design-smell
  - name: per-site-content-weave
    skill: write-pbn-content
    checkpoint: false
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
    skill: test-audit-pbn-network
    checkpoint: false
    scope: per-site
    parallelizable: true
  - name: network-preapproval-status
    skill: cast-pbn-status-report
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
    skill: cast-pbn-status-report
    checkpoint: false
    scope: final
---

# Satellite Network

End-to-end workflow for building, auditing, approving, deploying, and maintaining a five-or-more-site SEO satellite network.

## Entry

Operators start with `/admin-activate-workspace seo`, then `/admin-select-blueprint satellite-network`. Phase 1 (`foundation-init`) asks for `pbn-network-config.json`, creates network runtime folders, copies the per-site template, writes the initial ledger, and refuses divergent re-init for existing networks.

## Workflow

```text
foundation -> persona/ia/design -> schema/links -> image/content -> build/anonymize -> audit -> status -> gate -> domain/deploy -> status/drip
```

## Dispatch

The manifest delegates target selection to each `SKILL.md` unless a phase carries explicit `scope`. Duplicate-skill phases use `scope` so checkpoint and spawn enforcement can disambiguate them.

## Human Gate

`network-preapproval-status` refreshes STATUS.html immediately before the gate. `network-human-gate` is the only blueprint checkpoint. `/pbn-approve` and `/pbn-reject` are aliases for user-invocable `admin-pbn-*` skills; those wrappers validate PBN evidence and then resolve the existing framework checkpoint gate.

## Domain Artifacts

Schemas, examples, fixtures, scripts, and reference data live under `.claude/workspaces/seo/satellite-network/`, not beside this manifest in the `blueprints/` directory.

## Runbook

The operator runbook lives at `.claude/workspaces/seo/satellite-network/runbook.md` so the `blueprints/` directory remains pure manifests only.

## Verification

The fixture runner at `.claude/workflow/scripts/test-satellite-network-blueprint.ts` validates manifest frontmatter, command discoverability, coordination registry shape, checkpoint integration, and wrapper placement.
