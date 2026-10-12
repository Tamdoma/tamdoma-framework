---
name: "data/ahrefs-anchors-pull"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "data"
description: |
  Pull aggregate Ahrefs anchor rows for the backlink audit target and write raw/anchors.csv.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
  optional:
    - key: "competitor_context"
      type: "CompetitorInvocationContext"
      description: "Bundled competitor pull override; omit for target pull behaviour."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/raw/anchors.csv"
    description: "Canonical Ahrefs v3 anchors CSV."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/raw/competitors/[slug]/anchors.csv"
    description: "Canonical Ahrefs v3 anchors CSV for a competitor when competitor_context is present."
  - path: "[manifest_path]"
    description: "Manifest updated with quota-cost pull metadata."
outputs:
  - key: "anchors_csv"
    type: "path"
    description: "Path to raw/anchors.csv."
---

# Subroutine: data/ahrefs-anchors-pull

## Purpose

Pull aggregate anchor rows from Ahrefs v3 for the audit target and write `raw/anchors.csv` using canonical field names.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest. |
| `AHREFS_API_KEY` | env | Ahrefs API key resolved by the bun runner from the project `.env`. |

## Optional Inputs

```typescript
interface CompetitorInvocationContext {
  target_override: string;
  output_dir_override: string;
  pull_scope: "target" | "competitor";
}
```

When `competitor_context` is absent, use `manifest.target_url`, write `raw/anchors.csv`, and record the endpoint line item as `data/ahrefs-anchors-pull`. When it is present, require the full bundle, call Ahrefs with `target=competitor_context.target_override`, write `competitor_context.output_dir_override/anchors.csv`, and record the line item as `data/ahrefs-anchors-pull@competitor:[slug]`, where `[slug]` is the final directory name in `output_dir_override`.

## Procedure

1. Validate `manifest_path`; otherwise HALT `MISSING_INPUT`.
2. Read the manifest and HALT `INPUT_SOURCE_MISMATCH` unless `manifest.input_source == "ahrefs-api"`.
3. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts anchors --manifest [manifest_path]` from the project root. The runner resolves `AHREFS_API_KEY` from `.env` via bun/`process.env` and HALTs `MISSING_ENV` when absent.
4. Resolve pull context:
   - Default target context: `target = manifest.target_url`, `output_dir = seo/[site_slug]/backlink-pulls/[run_id]/raw/`, `endpoint = data/ahrefs-anchors-pull`.
   - Competitor context: `target = competitor_context.target_override`, `output_dir = competitor_context.output_dir_override`, `endpoint = data/ahrefs-anchors-pull@competitor:[slug]`.
5. HALT `WORKSPACE_NOT_FOUND` if `output_dir` is absent.
6. Call `GET https://api.ahrefs.com/v3/site-explorer/anchors` with the scope-keyed profile from `scripts/libraries/ahrefs-cost.ts`: target scope uses `limit=50`, competitor scope uses `limit=25`, both use `mode=subdomains`, `order_by=refdomains:desc`, and `select=anchor,links_to_target,refdomains,refpages,dofollow_links,top_domain_rating,first_seen,last_seen,is_spam`. On non-200, HALT `API_ERROR` with status and response body.
7. Write `anchors.csv` in the resolved `output_dir` with canonical headers: `anchor,links_to_target,refdomains,refpages,dofollow_links,top_domain_rating,first_seen,last_seen,is_spam`. Use a temp file in `output_dir` followed by atomic rename.
8. Read response header `x-api-units-cost-total-actual`; add it to `manifest.quota_cost` after initializing null to `0`. When the header is absent, record this pull with `cost: null` and `cost_warning: missing x-api-units-cost-total-actual`; do not HALT. Append the resolved endpoint name to `manifest.pulls[]`. When the active query profile returns `row_count >= limit`, append a `manifest.pull_bounds[]` record for the query id, scope, row count, row cap, and endpoint line item.
9. Update manifest through read-modify-write via a temp file in the same directory, then atomic rename over `manifest.json`.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| anchors_csv | `seo/[site_slug]/backlink-pulls/[run_id]/raw/anchors.csv` | Canonical Ahrefs v3 anchors CSV. |

## Verification

After completion, verify:

- [ ] `raw/anchors.csv` exists and includes every required [04] header: `anchor`, `links_to_target`, `refdomains`, `refpages`.
- [ ] Default-absent `competitor_context` uses `manifest.target_url`, writes `raw/anchors.csv`, and records `data/ahrefs-anchors-pull`.
- [ ] Present `competitor_context` uses the bundled target and output directory together and records `data/ahrefs-anchors-pull@competitor:[slug]`.
- [ ] The request includes a scope-keyed `limit` and `order_by` from `scripts/libraries/ahrefs-cost.ts`; no default anchors request is unbounded.
- [ ] A response that reaches the active profile `limit` records `manifest.pull_bounds[]`.
- [ ] API errors include status code and response body in the HALT message.
- [ ] Manifest mutation used temp-file write plus atomic rename.
- [ ] `manifest.pulls[]` contains an entry for `data/ahrefs-anchors-pull`.
- [ ] No live API call is made by tests; endpoint behavior is simulated offline.

## HALT Conditions

- `HALT: MISSING_INPUT: manifest_path` - Required input missing.
- `HALT: INPUT_SOURCE_MISMATCH: expected ahrefs-api` - Manifest input source is not API mode.
- `HALT: MISSING_ENV: AHREFS_API_KEY must be present in .env` - API key missing from the bun-loaded project `.env`.
- `HALT: WORKSPACE_NOT_FOUND: [raw_dir]` - Raw workspace is absent.
- `HALT: API_ERROR: [status, response_body]` - Ahrefs request failed.
