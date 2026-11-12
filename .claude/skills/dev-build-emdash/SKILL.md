---
name: dev-build-emdash
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Converts a verified static Astro site into the same site running on EmDash through deterministic scripts. It writes the EmDash profile from kit patterns, builds setup and fill seeds from composition maps, fills a local site with media upload and PUT round trips, crawls and compares every route, reruns output gates, exports the site package, and imports it into an empty target with principal mapping and verified receipts. It also adds a later landing offer to a launched hub through the add-offer routes and ends one offer through the end-offer route.
model: claude-opus-5-5
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: development
lane: script
argument-hint: "[handoff-json-path]"
argument-kind: handoff
produces:
  - key: conversion-receipt
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/development/emdash/[project]/conversion-receipt.json"
    format: json
    description: "Conversion receipt with package digest, step list, run seconds, and written paths."
  - key: import-receipt
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/development/emdash/[project]/import-receipt.json"
    format: json
    description: "Import receipt with verification status, digest validity, and resolved entry IDs."
  - key: page-entry-map.json
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/development/emdash/[project]/page-entry-map.json"
    format: json
    description: "Page to entry ID map linking routes, data files, collections, and block keys."
inputs:
  required:
    - key: project_path
      type: path
      description: "Verified static Astro project root to convert."
    - key: workspace
      type: string
      description: "Active workspace name for evidence paths."
    - key: project
      type: string
      description: "Project identifier for evidence paths."
    - key: deploy_config_path
      type: path
      description: "Deploy config with account_label for registry lookup."
    - key: composition_maps_path
      type: path
      description: "Composition maps directory with section roles for seed building."
    - key: analytics_config_path
      type: path
      description: "Analytics config with security headers for middleware output."
    - key: registry_path
      type: path
      description: "Deploy accounts registry with the emdash block."
  optional:
    - key: redirect_map_path
      type: path
      description: "Approved redirect map for seed and worker table split."
    - key: offer_slug
      type: string
      description: "Landing offer slug for per-offer collection and routes."
    - key: window_minutes
      type: integer
      description: "Scheduled-publication conflict window in minutes."
      default: 120
    - key: canary
      type: boolean
      description: "Mark the run as the agency canary whose record gates later upgrades."
      default: false
    - key: dist_root
      type: path
      description: "Absolute path of the published build root (from `.build-published.json`); required for built-output gates."
kit:
  quickref: kit/quickref.md
routes:
  default:
    - convert
    - import
  convert:
    - convert
  import:
    - import
  targeted/apply-change:
    - targeted/apply-change
  content-fix-plan:
    - targeted/content-fix-plan
  content-fix-apply:
    - targeted/content-fix-apply
  launch-preflight:
    - launch/launch-preflight
  launch:
    - launch/launch
  first-boot:
    - launch/first-boot
  acceptance:
    - launch/acceptance
  go-live-ready:
    - launch/go-live-ready
  gate-close-recovery:
    - launch/gate-close-recovery
  go-live-checks:
    - launch/go-live-checks
  client-acceptance:
    - launch/client-acceptance
  upgrade:
    - upgrade
  add-offer-check:
    - add-offer/add-offer-check
  add-offer-schema:
    - add-offer/add-offer-schema
  add-offer-routes:
    - add-offer/add-offer-routes
  add-offer-publish:
    - add-offer/add-offer-publish
  end-offer:
    - end-offer/end-offer
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-emdash "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-emdash "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-emdash "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-emdash "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-emdash "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-emdash "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-emdash "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-emdash "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-emdash "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-emdash "$ARGUMENTS" --page 10`


# Build EmDash

## Purpose

Own the deterministic static-to-EmDash conversion. This skill writes the EmDash profile, seeds, local fill, crawl compare, gates, export package, and import receipt through scripts with no model spend on the conversion path.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `targeted/apply-change` | Rerun convert from changed src/data before import, or REST update mode after import exists. | A bounded src/data edit is requested on a pre-import project. | no | project_path, workspace, project | affected_files |
| `targeted/content-fix-plan` | Plan stored-value fixes on an imported site through the entry map. | Stored values need planning on an imported EmDash site. | no | site_url, entry_map_path, fixes_path | plan_path |
| `targeted/content-fix-apply` | Apply the approved content-fix plan through REST with served-page proof. | An approved content-fix plan needs applying to EmDash. | no | site_url, entry_map_path, plan_path | receipt_path |
| `launch/launch-preflight` | Check registry keys, brand files, the import guard, and the convert fit check before conversion. | A static site is about to convert to EmDash. | no | project_path, workspace, project | preflight_path |
| `launch/launch` | Open the gate, deploy, claim setup, import once, prove post-import liveness before gate close, and close the gate. | The converted package needs gated launch to workers.dev. | no | project_path, workspace, project | launch_path |
| `launch/first-boot` | Verify the deployed EmDash site with the first-boot checks. | The launched site needs first-boot proof. | no | site_url, workspace, project | first_boot_path |
| `launch/acceptance` | Prove admin edits with revert plus the label check. | The deployed site needs agency acceptance. | no | site_url, workspace, project | acceptance_path |
| `launch/go-live-ready` | Confirm the domain callback before baseline go-live. | The accepted site is about to switch domains. | no | project_path, workspace, project, registry_path | launch_path |
| `launch/gate-close-recovery` | Close a gate left open by a crash, after the placeholder-and-quiescence proof. | A launch crashed with the gate record open. | no | workspace, project | launch_path |
| `launch/go-live-checks` | Verify the domain after go-live. | Go-live just switched the domain. | no | domain, workspace, project | go_live_checks_path |
| `launch/client-acceptance` | Send the client invite and verify its acceptance. | The client needs to accept on the domain. | no | site_url, workspace, project | client_acceptance_path |
| `add-offer/add-offer-check` | Refuse unless the hub check passed, the runtime is EmDash, and setup is complete. | A later offer is about to join a launched EmDash hub. | no | project_path, workspace, offer_slug, site_url, deploy_evidence_dir | check_path |
| `add-offer/add-offer-schema` | Create the offer schema, media, and draft entry. | The hub check passed for the offer. | no | project_path, workspace, offer_slug, site_url, deploy_evidence_dir | receipt_path |
| `add-offer/add-offer-routes` | Write the entry ID and commit the offer routes. | The offer draft entry exists. | no | project_path, workspace, offer_slug, site_url | receipt_path |
| `add-offer/add-offer-publish` | Compare the preview, publish, and prove served routes. | The join deploy finished for the offer. | no | project_path, workspace, offer_slug, site_url | receipt_path |
| `end-offer/end-offer` | End one offer after the operator confirms its ads are stopped. | The operator asks to end one EmDash offer. | no | project_path, workspace, offer_slug, site_url, end_target | end_receipt_path |

## Routes

| route | runs | use when |
|---|---|---|
| `convert` | write-profile, build-seed, fill-local, crawl-compare, run-gates, export in order; see subroutines/convert.md. | A verified static site needs full conversion to a site package. |
| `import` | import.ts; see subroutines/import.md. | The conversion package needs loading into a second local site or the deployed site. |
| `targeted/apply-change` | targeted/apply-change; see subroutines/targeted/apply-change.md. | A bounded src/data edit is requested on a pre-import project. |
| `content-fix-plan` | targeted/content-fix-plan; see subroutines/targeted/content-fix-plan.md. Runs scripts/run-content-fix-plan.ts to write content-fix-plan.json. | Stored values need planning on an imported EmDash site. |
| `content-fix-apply` | targeted/content-fix-apply; see subroutines/targeted/content-fix-apply.md. Runs scripts/run-content-fix-apply.ts to write content-fix-receipt.json. | An approved content-fix plan needs applying to EmDash. |
| `launch-preflight` | launch/launch-preflight; see subroutines/launch/launch-preflight.md. Runs scripts/launch-core.ts preflight to write preflight.json. | A static site needs preflight before conversion. |
| `launch` | launch/launch; see subroutines/launch/launch.md. Runs scripts/launch-core.ts launch to write launch.json. | The converted package needs gated launch. |
| `first-boot` | launch/first-boot; see subroutines/launch/first-boot.md. Runs scripts/verify-first-boot.ts to write first-boot.json. | The launched site needs first-boot proof. |
| `acceptance` | launch/acceptance; see subroutines/launch/acceptance.md. Runs scripts/run-acceptance.ts to write acceptance.json. | The deployed site needs agency acceptance. |
| `go-live-ready` | launch/go-live-ready; see subroutines/launch/go-live-ready.md. Confirms the OAuth callback before go-live. | The accepted site is about to switch domains. |
| `gate-close-recovery` | launch/gate-close-recovery; see subroutines/launch/gate-close-recovery.md. Deploys an inert placeholder, proves the routes and builds quiesced, deletes the build triggers, then closes. | A launch crashed with the gate open. |
| `go-live-checks` | launch/go-live-checks; see subroutines/launch/go-live-checks.md. Runs scripts/verify-go-live.ts to write go-live-checks.json. | Go-live just switched the domain. |
| `client-acceptance` | launch/client-acceptance; see subroutines/launch/client-acceptance.md. Runs scripts/verify-client-acceptance.ts to write client-acceptance.json. | The client needs to accept on the domain. |
| `upgrade` | upgrade; see subroutines/upgrade.md. Runs scripts/run-upgrade.ts through run, decide, record-db-restore, and unfreeze to write the upgrade record. | The deployed site needs the pinned EmDash pair bumped, canary first. |
| `add-offer-check` | add-offer/add-offer-check; see subroutines/add-offer/add-offer-check.md. Runs scripts/add-offer.ts check to write add-offer-check.json. | A later offer is about to join a launched EmDash hub. |
| `add-offer-schema` | add-offer/add-offer-schema; see subroutines/add-offer/add-offer-schema.md. Runs scripts/add-offer.ts schema to write add-offer-receipt.json. | The hub check passed for the offer. |
| `add-offer-routes` | add-offer/add-offer-routes; see subroutines/add-offer/add-offer-routes.md. Runs scripts/add-offer.ts routes to update add-offer-receipt.json. | The offer draft entry exists. |
| `add-offer-publish` | add-offer/add-offer-publish; see subroutines/add-offer/add-offer-publish.md. Runs scripts/add-offer.ts publish to write preview-compare.json and served-checks.json. | The join deploy finished for the offer. |
| `end-offer` | end-offer/end-offer; see subroutines/end-offer/end-offer.md. Runs scripts/end-offer.ts to write end-offer-receipt.json and ended-checks.json. | The operator asks to end one EmDash offer. |

## Dispatch

Load and validate the handoff before any work. A resolved route with entries runs only the listed targets in order. When the resolved route carries no entries, select the one route that matches the objective and resolved paths; halt with `NEEDS_CLARIFICATION` when more than one route could safely apply.

## Invariants

- Validate external JSON or YAML exactly once against the colocated schema before using it.
- Halt on the first non-zero script exit with the script code and named detail.
- Never print env values, tokens, or header values; names only in errors.
- Never derive env names from account_label; read names only from the registry.
- Never write or edit the deployed wrangler config; local starts use gitignored local config only.
- Preserve src/data as the source of truth until import; after import receipt exists, stored-value fixes use the content-fix-plan and content-fix-apply routes through scripts/run-content-fix-plan.ts and scripts/run-content-fix-apply.ts, never src/data edits.
- Never store media file URLs in project files; reference entries and media by ID only.

## Return

Write the ordinary handoff execution log and return only `DONE` plus its log path.

Last step, finish the dispatch: `bun .claude/hooks/scripts/recheck-completion.ts --step <phase|skill>` (the phase name on a blueprint dispatch, this skill's name otherwise). A blocked result keeps the record for a later rerun; a passed one completes and closes.
