---
name: "prep/csv-ingest-doctor"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "prep"
description: |
  Verify user-supplied Ahrefs CSV exports are present and have required headers.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
outputs_written:
  - path: "[manifest_path]"
    description: "Manifest updated with CSV preflight doctor status and notes."
outputs:
  - key: "manifest_path"
    type: "path"
    description: "Manifest containing CSV doctor status."
---

# Subroutine: prep/csv-ingest-doctor

## Purpose

Verify user-supplied Ahrefs CSV exports are present and have required headers, including optional competitor folders when supplied.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest. |

## Required CSV Columns

The required-column set is derived from Ahrefs API v3 response-schema field names for the corresponding CSV-capable endpoints:

- `anchors.csv`: `anchor`, `links_to_target`, `refdomains`, `refpages`.
- `referring-domains.csv`: `domain`, `domain_rating`, `links_to_target`, `first_seen`, `last_seen`.
- `backlinks.csv`: `url_from`, `url_to`, `anchor`, `link_type`, `domain_rating_source`, `url_rating_source`, `first_seen_link`, `last_visited`, `is_dofollow`.

Validate required-column presence only. Do not validate order, exact full-header equality, row counts, or row content in this doctor.

## Procedure

1. Validate inputs. Confirm `manifest_path` is present and points to an existing `manifest.json`; otherwise HALT with the matching condition.
2. Read the manifest and HALT `INPUT_SOURCE_MISMATCH` unless `manifest.input_source == user-csv`.
3. Resolve `raw_dir` as `seo/[site_slug]/backlink-pulls/[run_id]/raw/` from manifest fields. Do not derive `site_slug` locally.
4. Verify `anchors.csv`, `referring-domains.csv`, and `backlinks.csv` exist directly under `raw_dir`; HALT with the per-file missing condition when absent.
5. Read the first row of each target CSV.
6. Validate required-column presence against the documented sets in this file. HALT `HEADER_REQUIRED_COLUMN_MISSING` with the filename and missing columns.
7. If `raw/competitors/` exists, walk each direct subfolder as one competitor slug. For each slug, verify `anchors.csv`, `referring-domains.csv`, and `backlinks.csv` exist and validate their first-row headers against the same required-column sets used for the target files. Do not recurse below a competitor slug folder.
8. HALT with the matching per-competitor condition when a competitor file or required header is missing. Include the slug in every competitor HALT.
9. Update only `preflight_doctor_status: ok` and `preflight_doctor_notes: all three target CSVs present; competitor folders, when present, validated identically to target; required columns present; mode=user-csv` in the manifest through read-modify-write via a temp file in the same directory, then atomic rename over `manifest.json`.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| manifest_path | `[manifest_path]` | Manifest containing CSV doctor status. |

## Verification

After completion, verify:

- [ ] `anchors.csv`, `referring-domains.csv`, and `backlinks.csv` were checked under the resolved `raw_dir`.
- [ ] Required-column presence was validated for all three target CSVs.
- [ ] Competitor folders, when present, were validated identically to the target.
- [ ] CSV header order and extra columns did not affect success.
- [ ] Manifest mutation used temp-file write plus atomic rename.

## HALT Conditions

- `HALT: MISSING_INPUT: [manifest_path]` - Required input missing.
- `HALT: INPUT_SOURCE_MISMATCH: expected user-csv` - Manifest input source is not CSV mode.
- `HALT: MISSING_ANCHORS_CSV: [raw_dir]/anchors.csv` - Anchors CSV missing.
- `HALT: MISSING_REFERRING_DOMAINS_CSV: [raw_dir]/referring-domains.csv` - Referring domains CSV missing.
- `HALT: MISSING_BACKLINKS_CSV: [raw_dir]/backlinks.csv` - Backlinks CSV missing.
- `HALT: HEADER_REQUIRED_COLUMN_MISSING: [file, columns]` - One or more required columns missing.
- `HALT: MISSING_COMPETITOR_ANCHORS_CSV: [slug]` - Competitor anchors CSV missing.
- `HALT: MISSING_COMPETITOR_REFERRING_DOMAINS_CSV: [slug]` - Competitor referring domains CSV missing.
- `HALT: MISSING_COMPETITOR_BACKLINKS_CSV: [slug]` - Competitor backlinks CSV missing.
- `HALT: COMPETITOR_HEADER_REQUIRED_COLUMN_MISSING: [slug, file, columns]` - One or more required competitor columns missing.
