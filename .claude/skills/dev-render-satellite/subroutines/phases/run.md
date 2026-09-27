---
name: phases/run
parent_skill: dev-render-satellite
version: "1.0.0"
description: Render all affected sites, run the per-site audit, and record network-build.
inputs:
  required:
    - key: network_id
      type: string
      description: Satellite network id under the satellite-network workspace.
  optional:
    - key: site_ids
      type: array
      description: Explicit site list; defaults to affectedSites(ledger, config).
    - key: renderer_upgrade_path
      type: path
      description: JSON file {to_version, site_ids[]} pinning a renderer upgrade.
    - key: audit_evidence_dir
      type: path
      description: Recorded audit tool outputs keyed by site id.
---

# Subroutine: phases/run

## Purpose

Run the complete per-site render plus audit pipeline for the affected sites and leave a network-build receipt in the ledger.

## Procedure

1. Read the parent handoff; resolve `network_id`, optional `site_ids`, `renderer_upgrade_path`, `audit_evidence_dir`.
2. Shell the CLI:
   `bun .claude/skills/dev-render-satellite/scripts/run-sites.ts --network <network_id> [--sites a,b] [--upgrade <file>] [--audit-evidence-dir <dir>] [--dev-source]`
   - `--dev-source` renders from the source tree for development; it writes no build record, ledger entry or audit.
3. Treat any non-zero exit as a failed build; the ledger already carries the failed site-render or network-build entry naming the site or check.
4. On success, report the render report path and per-site audit statuses.

## Output

- Per-site `07-build/dist`, `build-record.json`, `variant-assignment.json`.
- Per-site `08-audit` readiness + comparison payload.
- `09-network/` comparison artifacts; `reports/<network>-render-sites.md`.
- Ledger entries `site-render` (per site) and `network-build` (batch).
