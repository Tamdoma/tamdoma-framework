---
name: "data/ahrefs-referring-domains-pull"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "data"
description: |
  Pull aggregate Ahrefs referring-domain rows for the backlink audit target and write raw/referring-domains.csv.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
outputs_written:
  - path: "seo/<site-slug>/backlink-pulls/<run_id>/raw/referring-domains.csv"
    description: "Canonical Ahrefs v3 referring domains CSV."
  - path: "[manifest_path]"
    description: "Manifest updated with quota-cost pull metadata."
outputs:
  - key: "referring_domains_csv"
    type: "path"
    description: "Path to raw/referring-domains.csv."
---

# Subroutine: data/ahrefs-referring-domains-pull

## Purpose

Pull aggregate referring-domain rows from Ahrefs v3 for the audit target and write `raw/referring-domains.csv` using canonical field names.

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
5. Call `GET https://api.ahrefs.com/v3/site-explorer/refdomains` with `target=manifest.target_url`, `mode=subdomains`, `select=domain,domain_rating,links_to_target,first_seen,last_seen,traffic_domain,is_spam`, and `Accept: application/json`. On non-200, HALT `API_ERROR` with status and response body.
6. Write `raw/referring-domains.csv` with canonical headers: `domain,domain_rating,links_to_target,first_seen,last_seen,traffic_domain,is_spam`. Use a temp file in `raw_dir` followed by atomic rename.
7. Read response header `x-api-units-cost-total-actual`; add it to `manifest.quota_cost` after initializing null to `0`. When the header is absent, record this pull with `cost: null` and `cost_warning: missing x-api-units-cost-total-actual`; do not HALT.
8. Update manifest through read-modify-write via a temp file in the same directory, then atomic rename over `manifest.json`.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| referring_domains_csv | `seo/<site-slug>/backlink-pulls/<run_id>/raw/referring-domains.csv` | Canonical Ahrefs v3 referring domains CSV. |

## Verification

After completion, verify:

- [ ] `raw/referring-domains.csv` exists and includes every required [04] header: `domain`, `domain_rating`, `links_to_target`, `first_seen`, `last_seen`.
- [ ] API errors include status code and response body in the HALT message.
- [ ] Manifest mutation used temp-file write plus atomic rename.
- [ ] `manifest.pulls[]` contains an entry for `/site-explorer/refdomains`.
- [ ] No live API call is made by tests; endpoint behavior is simulated offline.

## HALT Conditions

- `HALT: MISSING_INPUT: manifest_path` - Required input missing.
- `HALT: INPUT_SOURCE_MISMATCH: expected ahrefs-api` - Manifest input source is not API mode.
- `HALT: MISSING_API_KEY: AHREFS_API_KEY` - API key missing.
- `HALT: WORKSPACE_NOT_FOUND: [raw_dir]` - Raw workspace is absent.
- `HALT: API_ERROR: [status, response_body]` - Ahrefs request failed.
