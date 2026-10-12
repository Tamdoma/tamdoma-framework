---
name: "data/ahrefs-backlinks-pull"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "data"
description: |
  Pull per-link Ahrefs backlink rows for the backlink audit target and write raw/backlinks.csv.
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
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/raw/backlinks.csv"
    description: "Canonical Ahrefs v3 per-link backlinks CSV."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/raw/competitors/[slug]/backlinks.csv"
    description: "Canonical Ahrefs v3 per-link backlinks CSV for a competitor when competitor_context is present."
  - path: "[manifest_path]"
    description: "Manifest updated with quota-cost pull metadata."
outputs:
  - key: "backlinks_csv"
    type: "path"
    description: "Path to raw/backlinks.csv."
---

# Subroutine: data/ahrefs-backlinks-pull

## Purpose

Pull per-link backlink rows from Ahrefs v3 for the audit target and write `raw/backlinks.csv` using canonical field names.

## Caveats

The API request does not select any numeric spam-score field. Ahrefs-owned spam evidence on this path is represented by `is_spam` plus the documented link, authority, and traffic fields selected below. User-supplied CSV enrichment can still preserve `spam_score_raw` through `data/csv-normalise`, but this API-write path must not emit that column.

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

When `competitor_context` is absent, use `manifest.target_url`, write `raw/backlinks.csv`, and record the endpoint line item as `data/ahrefs-backlinks-pull`. When it is present, require the full bundle, call Ahrefs with `target=competitor_context.target_override`, write `competitor_context.output_dir_override/backlinks.csv`, and record the line item as `data/ahrefs-backlinks-pull@competitor:[slug]`, where `[slug]` is the final directory name in `output_dir_override`.

## Procedure

1. Validate `manifest_path`; otherwise HALT `MISSING_INPUT`.
2. Read the manifest and HALT `INPUT_SOURCE_MISMATCH` unless `manifest.input_source == "ahrefs-api"`.
3. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts backlinks --manifest [manifest_path]` from the project root. The runner resolves `AHREFS_API_KEY` from `.env` via bun/`process.env` and HALTs `MISSING_ENV` when absent.
4. Resolve pull context:
   - Default target context: `target = manifest.target_url`, `output_dir = seo/[site_slug]/backlink-pulls/[run_id]/raw/`, `endpoint = data/ahrefs-backlinks-pull`.
   - Competitor context: `target = competitor_context.target_override`, `output_dir = competitor_context.output_dir_override`, `endpoint = data/ahrefs-backlinks-pull@competitor:[slug]`.
5. HALT `WORKSPACE_NOT_FOUND` if `output_dir` is absent.
6. Call `GET https://api.ahrefs.com/v3/site-explorer/all-backlinks` with the scope-keyed profiles from `scripts/libraries/ahrefs-cost.ts`. Target scope runs bounded named slices: a safety-tail slice with `aggregation=all`, `limit=80`, and `order_by=domain_rating_source:asc`; plus an authority-context slice with `aggregation=1_per_domain`, `limit=40`, and `order_by=domain_rating_source:desc`. Target slices retain `traffic`, `snippet_left`, and `snippet_right`. Competitor scope uses one lean profile with `aggregation=1_per_domain`, `limit=40`, `order_by=domain_rating_source:desc`, and a trimmed `select` that omits `traffic`, `snippet_left`, and `snippet_right`. On non-200, HALT `API_ERROR` with status and response body.
7. Write `backlinks.csv` in the resolved `output_dir` with canonical headers: `url_from,url_to,anchor,link_type,domain_rating_source,url_rating_source,first_seen_link,last_visited,is_dofollow,url_from_domain,is_nofollow,is_ugc,is_sponsored,is_redirect,is_spam,traffic,last_seen,link_status,snippet_left,snippet_right`. Use a temp file in `output_dir` followed by atomic rename.
8. Read response header `x-api-units-cost-total-actual`; add it to `manifest.quota_cost` after initializing null to `0`. When the header is absent, record this pull with `cost: null` and `cost_warning: missing x-api-units-cost-total-actual`; do not HALT. Append the resolved endpoint name to `manifest.pulls[]`. When any active query profile or target named slice returns `row_count >= limit`, append a `manifest.pull_bounds[]` record for the query id, scope, row count, row cap, and endpoint line item.
9. Update manifest through read-modify-write via a temp file in the same directory, then atomic rename over `manifest.json`.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| backlinks_csv | `seo/[site_slug]/backlink-pulls/[run_id]/raw/backlinks.csv` | Canonical Ahrefs v3 per-link backlinks CSV. |

## Verification

After completion, verify:

- [ ] `raw/backlinks.csv` exists and includes every required [04] header: `url_from`, `url_to`, `anchor`, `link_type`, `domain_rating_source`, `url_rating_source`, `first_seen_link`, `last_visited`, `is_dofollow`.
- [ ] Default-absent `competitor_context` uses `manifest.target_url`, writes `raw/backlinks.csv`, and records `data/ahrefs-backlinks-pull`.
- [ ] Present `competitor_context` uses the bundled target and output directory together and records `data/ahrefs-backlinks-pull@competitor:[slug]`.
- [ ] Target scope uses bounded slices from `scripts/libraries/ahrefs-cost.ts`; no default target backlinks request is unbounded.
- [ ] Competitor scope uses `aggregation=1_per_domain`, a row `limit`, authority ordering, and no `traffic` or snippet fields.
- [ ] Stable CSV headers are unchanged; omitted competitor fields serialize as empty cells.
- [ ] A response that reaches a target slice or competitor profile `limit` records `manifest.pull_bounds[]`.
- [ ] API errors include status code and response body in the HALT message.
- [ ] Manifest mutation used temp-file write plus atomic rename.
- [ ] `manifest.pulls[]` contains an entry for `data/ahrefs-backlinks-pull`.
- [ ] No live API call is made by tests; endpoint behavior is simulated offline.

## HALT Conditions

- `HALT: MISSING_INPUT: manifest_path` - Required input missing.
- `HALT: INPUT_SOURCE_MISMATCH: expected ahrefs-api` - Manifest input source is not API mode.
- `HALT: MISSING_ENV: AHREFS_API_KEY must be present in .env` - API key missing from the bun-loaded project `.env`.
- `HALT: WORKSPACE_NOT_FOUND: [raw_dir]` - Raw workspace is absent.
- `HALT: API_ERROR: [status, response_body]` - Ahrefs request failed.
