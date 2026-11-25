---
name: phases/run
parent_skill: dev-render-satellite
version: "1.0.0"
description: Render all affected sites, apply photo placements from 06-images/photos.json, run the per-site audit, and record network-build.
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
   - Photo inputs come from the preceding `photo-gate` route: each site may carry `06-images/photos.json` plus photo files under `06-images/pages/<page>/`. The build validates entries and copies photo bytes into `dist/assets`; a site with no `photos.json` renders exactly as before.
   - A pooled site (resolved renderer below 1.12.0) carrying `05-design-system/homepage-design/` renders its homepage from the saved design (binding kinds and halt codes: SKILL.md "Homepage Design"); designed pooled sites need the upgrade pin to reach renderer 1.11.0 and halt `DESIGN_VERSION_UNSUPPORTED` below it, and every design halt precedes tokens.yaml and dist writes. Sites resolving at or above 1.12.0 ignore this legacy folder and render from their required site-design package.
   - For pooled sites, gate prep already ran the shared network variant-assignment pre-pass and the frozen bundle's prepare step, so `07-build/variant-assignment.json` exists for every affected pooled site; `run-sites` reruns the same pre-pass (migrating upgrade-listed files, releasing unprotected duplicate pairs, spreading missing files) and the build honors the resulting assignment verbatim while regenerating byte-identical `05-design-system/tokens.yaml` from the same persona. Package-era sites use no pooled variant assignment.
2. Shell the CLI:
   `bun .claude/skills/dev-render-satellite/scripts/run-sites.ts --network <network_id> [--sites a,b] [--upgrade <file>] [--audit-evidence-dir <dir>] [--dev-source]`
   - `--dev-source` renders from the source tree for development; it writes no build record, ledger entry or audit.
   - Each site's `site_url` resolves through the shared site-address lookup (ledger name first, else the config domain with its override rule) before any site renders; renderer 1.17.2+ also binds the site-owned JSON-LD URLs of each stored schema graph to that address at build, so a `write-site-domain` rename needs no replan. A recorded-invalid ledger name halts the run with LEDGER_DOMAIN_NAME_INVALID.
3. On `SATELLITE_COPY_REVIEW_DUE`, re-enter `content-review` for the named pages and let the walk reach the build again. This halt occurs before any ledger write. For other non-zero exits, report the CLI's failure and include the failed ledger entry if one was written.
4. On success, report the render report path and per-site audit statuses.

## Output

- Per-site `07-build/dist`, `build-record.json`; pooled sites also have `variant-assignment.json`.
- Per-site `08-audit` readiness + comparison payload.
- `09-network/` comparison artifacts; `reports/<network>-render-sites.md`.
- Ledger entries `site-render` (per site) and `network-build` (batch).
