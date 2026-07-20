# Subroutine: prep/load-purchase-records

## Purpose

Load per-site purchase logs into a stable index for domain retirement and report traceability.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `site_roots` | array | Site folders. |
| `network_id` | string | Network id. |

## Procedure

1. For each site, read `08-domain/purchase_log.json`.
2. Validate the site id matches.
3. Extract purchase id.
4. Extract domain.
5. Extract hosting account id.
6. Extract zone id when present.
7. Extract auto-renew evidence when present.
8. Index rows by site id.
9. Preserve source path for every row.
10. Report missing logs as stage-2 blockers.
11. Do not query Cloudflare here.
12. Return the purchase index.

## Outputs

| Output | Location | Description |
|---|---|---|
| purchase_index | runtime | Per-site purchase records. |

## Verification

- [ ] Every domain has purchase id evidence.
- [ ] Missing logs halt stage 2.
- [ ] Auto-renew is read-only evidence.

