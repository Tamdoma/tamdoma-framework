---
name: "prep/ahrefs-credentials-doctor"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "prep"
description: |
  Validate Ahrefs API credentials and quota readiness without running backlink data pulls.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
    - key: "min_quota_threshold"
      type: "number"
      description: "Minimum remaining Ahrefs API units required before API-mode pulls may proceed."
outputs_written:
  - path: "[manifest_path]"
    description: "Manifest updated with API preflight doctor status and notes."
outputs:
  - key: "manifest_path"
    type: "path"
    description: "Manifest containing API doctor status."
---

# Subroutine: prep/ahrefs-credentials-doctor

## Purpose

Validate Ahrefs API credentials and quota readiness without running backlink data pulls.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest. |
| `min_quota_threshold` | number | Minimum remaining Ahrefs API units required before API-mode pulls may proceed; supplied from `manifest.projected_quota_cost`. |

For API mode, setup first dispatches:

```text
bun .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts project-cost --manifest <manifest_path>
```

The runner writes `manifest.projected_quota_cost` from `scripts/libraries/ahrefs-cost.ts`. This doctor checks only the supplied threshold against Ahrefs limits-and-usage. It does not compute the projection, discover competitors, or call anchors, referring-domains, backlinks, competitor, SERP, or Site Explorer data-pull endpoints.

## Procedure

1. Validate inputs. Confirm `manifest_path` and `min_quota_threshold` are present; otherwise HALT with the matching condition.
2. Read the manifest and HALT `INPUT_SOURCE_MISMATCH` unless `manifest.input_source == ahrefs-api`.
3. HALT `MISSING_QUOTA_THRESHOLD` if `min_quota_threshold` is absent, null, or not numeric. Do not substitute a default.
4. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts credentials-doctor --manifest <manifest_path> --min-quota-threshold <min_quota_threshold>` from the project root. The runner resolves `AHREFS_API_KEY` from `.env` via bun/`process.env`.
5. The runner requests only the Ahrefs v3 limits-and-usage endpoint.
6. HALT `INVALID_API_KEY` on HTTP 401 or 403. HALT `API_ERROR` on any other non-200 status and include status code plus response body in the halt reason.
7. Parse the remaining API-unit balance from the response. HALT `API_ERROR` if the response does not expose a remaining-unit value.
8. HALT `QUOTA_BELOW_THRESHOLD` when remaining units are lower than `min_quota_threshold`.
9. Update only `preflight_doctor_status: ok` and `preflight_doctor_notes: quota=<remaining>; threshold=<min_quota_threshold>; mode=ahrefs-api` in the manifest through read-modify-write via a temp file in the same directory, then atomic rename over `manifest.json`.
10. Do not call anchors, referring-domains, backlinks, competitor, or Site Explorer data-pull endpoints.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| manifest_path | `[manifest_path]` | Manifest containing API doctor status. |

## Verification

After completion, verify:

- [ ] `preflight_doctor_status` is `ok` on success.
- [ ] `preflight_doctor_notes` includes the remaining quota, threshold, and `mode=ahrefs-api`.
- [ ] No anchors, referring-domains, backlinks, competitor, SERP, or Site Explorer data-pull endpoint was called.
- [ ] `min_quota_threshold` is documented as the projected run cost and supplied by the caller.
- [ ] Missing `min_quota_threshold` HALTs instead of defaulting.
- [ ] Manifest mutation used temp-file write plus atomic rename.

## HALT Conditions

- `HALT: MISSING_INPUT: [manifest_path, min_quota_threshold]` - Required input missing.
- `HALT: INPUT_SOURCE_MISMATCH: expected ahrefs-api` - Manifest input source is not API mode.
- `HALT: MISSING_QUOTA_THRESHOLD: min_quota_threshold is required for API mode` - Threshold absent or invalid.
- `HALT: MISSING_ENV: AHREFS_API_KEY must be present in .env` - API key missing from the bun-loaded project `.env`.
- `HALT: INVALID_API_KEY: [status, response_body]` - Ahrefs returns 401 or 403.
- `HALT: QUOTA_BELOW_THRESHOLD: [remaining, threshold]` - Remaining quota is below the configured threshold.
- `HALT: API_ERROR: [status, response_body]` - Ahrefs quota request failed or returned an unparsable body.
