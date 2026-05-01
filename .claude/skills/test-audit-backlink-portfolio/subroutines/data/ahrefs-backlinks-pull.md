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
outputs_written:
  - path: "seo/<site-slug>/backlink-pulls/<run_id>/raw/backlinks.csv"
    description: "Canonical Ahrefs v3 per-link backlinks CSV."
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

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest. |
| `AHREFS_API_KEY` | env | Ahrefs API key used as a bearer token. |

## Procedure

1. Validate `manifest_path`; otherwise HALT `MISSING_INPUT`.
2. Read the manifest and HALT `INPUT_SOURCE_MISMATCH` unless `manifest.input_source == "ahrefs-api"`.
3. Read `AHREFS_API_KEY`; HALT `MISSING_API_KEY` if absent.
4. Resolve `raw_dir` as `seo/<site_slug>/backlink-pulls/<run_id>/raw/` from manifest fields; HALT `WORKSPACE_NOT_FOUND` if absent.
5. Call `GET https://api.ahrefs.com/v3/site-explorer/all-backlinks` with `target=manifest.target_url`, `mode=subdomains`, `aggregation=all`, `select=url_from,url_to,anchor,link_type,is_nofollow,is_ugc,is_sponsored,is_redirect,is_dofollow,is_spam,domain_rating_source,url_rating_source,traffic,first_seen_link,last_visited,last_seen,snippet_left,snippet_right`, and `Accept: application/json`. On non-200, HALT `API_ERROR` with status and response body.
6. Write `raw/backlinks.csv` with canonical headers: `url_from,url_to,anchor,link_type,domain_rating_source,url_rating_source,first_seen_link,last_visited,is_dofollow,url_from_domain,is_nofollow,is_ugc,is_sponsored,is_redirect,is_spam,traffic,last_seen,link_status,snippet_left,snippet_right,spam_score_raw`. Use a temp file in `raw_dir` followed by atomic rename.
7. Read response header `x-api-units-cost-total-actual`; add it to `manifest.quota_cost` after initializing null to `0`. When the header is absent, record this pull with `cost: null` and `cost_warning: missing x-api-units-cost-total-actual`; do not HALT.
8. Update manifest through read-modify-write via a temp file in the same directory, then atomic rename over `manifest.json`.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| backlinks_csv | `seo/<site-slug>/backlink-pulls/<run_id>/raw/backlinks.csv` | Canonical Ahrefs v3 per-link backlinks CSV. |

## Verification

After completion, verify:

- [ ] `raw/backlinks.csv` exists and includes every required [04] header: `url_from`, `url_to`, `anchor`, `link_type`, `domain_rating_source`, `url_rating_source`, `first_seen_link`, `last_visited`, `is_dofollow`.
- [ ] API errors include status code and response body in the HALT message.
- [ ] Manifest mutation used temp-file write plus atomic rename.
- [ ] `manifest.pulls[]` contains an entry for `/site-explorer/all-backlinks`.
- [ ] No live API call is made by tests; endpoint behavior is simulated offline.

## HALT Conditions

- `HALT: MISSING_INPUT: manifest_path` - Required input missing.
- `HALT: INPUT_SOURCE_MISMATCH: expected ahrefs-api` - Manifest input source is not API mode.
- `HALT: MISSING_API_KEY: AHREFS_API_KEY` - API key missing.
- `HALT: WORKSPACE_NOT_FOUND: [raw_dir]` - Raw workspace is absent.
- `HALT: API_ERROR: [status, response_body]` - Ahrefs request failed.
