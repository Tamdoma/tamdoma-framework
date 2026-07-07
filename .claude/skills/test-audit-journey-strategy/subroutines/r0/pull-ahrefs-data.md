---
name: "r0/pull-ahrefs-data"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Pull real Ahrefs authority or keyword data for R0 through the runner over the shared Ahrefs client. Ahrefs-only: the leaf refuses to run unless the operator-recorded source choice is ahrefs.
inputs:
  required:
    - key: "operation"
      type: "enum"
      values: [authority-snapshot, keyword-surfaces]
      description: "Runner operation: authority-snapshot (Domain Rating, referring domains, organic keywords, traffic value, organic competitors) or keyword-surfaces (matching terms from seed keywords)."
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing source-choice.json."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/ahrefs/authority-snapshot.json"
    description: "Provenance-stamped authority pull (operation=authority-snapshot)."
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/ahrefs/keyword-surfaces.json"
    description: "Provenance-stamped keyword pull (operation=keyword-surfaces)."
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/ahrefs/pull-log.json"
    description: "Appended projected-versus-actual unit ledger, one entry per pull."
outputs:
  - key: "pull_output_path"
    type: "path"
    description: "Written Ahrefs pull output for the requested operation."
---

# Subroutine: r0/pull-ahrefs-data

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r0-intel-method/intel-sources.md`
- `../_shared/libraries/r0-intel-method/keyword-opportunity.md`

## Procedure

1. Validate `operation`, `client_slug`, and `run_path`; the leaf requires `<run_path>/source-choice.json` recording `selected_source: ahrefs` and does not run in web-search mode (the runner refuses with `SOURCE_CHOICE_MISSING` or `SOURCE_CHOICE_NOT_AHREFS`).
2. For `operation=authority-snapshot`, run `bun scripts/run-ahrefs-pull.ts authority-snapshot --run-path <run_path> --target <target-url> [--country <cc>]`.
3. For `operation=keyword-surfaces`, run `bun scripts/run-ahrefs-pull.ts keyword-surfaces --run-path <run_path> --keywords <comma-separated-seeds> [--country <cc>]` with seeds drawn from harvest/VOC vocabulary.
4. Surface any runner HALT verbatim (`MISSING_ENV`, `AHREFS_QUOTA_BELOW_PROJECTED_NEED`, `SOURCE_CHOICE_MISSING`, `SOURCE_CHOICE_NOT_AHREFS`, `AhrefsHalt` codes); never fall back to estimates inside this leaf.
5. Log the written output path and the pull-log projected-versus-actual units.

## Verification

- [ ] The requested output exists under `<run_path>/ahrefs/`.
- [ ] Every row carries `kind`, `source`, and `date`; keyword rows carry `kd` with `kd_source_field`.
- [ ] `pull-log.json` gained one entry for this pull.
- [ ] No secret value appears in any written artifact.
