---
name: "data/ahrefs-competitor-pull"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "data"
description: |
  Pull Ahrefs raw CSVs for discovered competitors by orchestrating the existing endpoint pull subroutines.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest containing manifest.competitors[]."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/raw/competitors/[slug]/anchors.csv"
    description: "Canonical Ahrefs v3 anchors CSV for each completed competitor."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/raw/competitors/[slug]/referring-domains.csv"
    description: "Canonical Ahrefs v3 referring domains CSV for each completed competitor."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/raw/competitors/[slug]/backlinks.csv"
    description: "Canonical Ahrefs v3 backlinks CSV for each completed competitor."
  - path: "[manifest_path]"
    description: "Manifest updated with quota line items, competitor pull failures, pull-cap exclusions, and realised count."
outputs:
  - key: "manifest_path"
    type: "path"
    description: "Manifest with competitor pull accounting."
---

# Subroutine: data/ahrefs-competitor-pull

## Purpose

Pull the three canonical Ahrefs raw CSV files for each discovered competitor without creating competitor-specific endpoint implementations. This subroutine is an orchestration layer over `data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, and `data/ahrefs-backlinks-pull`.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest containing `manifest.competitors[]`. |
| `AHREFS_API_KEY` | env | Ahrefs API key resolved by the bun runner from the project `.env`. |

## Invocation Context

```typescript
interface CompetitorInvocationContext {
  target_override: string;
  output_dir_override: string;
  pull_scope: "target" | "competitor";
}
```

Pass this bundle as `competitor_context` to each endpoint leaf. Do not pass target override, output directory override, or pull scope as separate loose inputs.

## Procedure

1. Validate `manifest_path`; otherwise HALT `MISSING_INPUT: manifest_path`.
2. Read the manifest and HALT `INPUT_SOURCE_MISMATCH: expected ahrefs-api` unless `manifest.input_source == "ahrefs-api"`.
3. Read `manifest.competitors[]`; if absent or empty, set `manifest.discovery.realised_count = 0`, preserve `manifest.discovery.discovery_cap` and `manifest.discovery.competitor_pull_cap`, write the manifest through temp-file plus atomic rename, and return.
4. Legacy path: sort `manifest.competitors[]` by `discovery_rank`, then `competitor_slug`; apply `manifest.discovery.competitor_pull_cap` after dedupe (default 3) as a run-total cap. Record excluded competitors in `manifest.discovery.pull_excluded[]` with `reason: competitor_pull_cap`.
5. Segmented path (`manifest.discovery.cohorts` present): iterate cohorts by ascending `cluster_id`; within each cohort sort `members[]` by competitor `discovery_rank`, then `competitor_slug`; each cohort contributes up to `manifest.discovery.competitor_pull_cap` members to the deduped pull set. A competitor selected by multiple cohorts is pulled once. Members beyond a cohort's cap are recorded in `manifest.discovery.pull_excluded[]` with `reason: competitor_pull_cap` and `source_cluster_id`.
6. For each selected `DiscoveredCompetitor`, create `raw/competitors/[competitor_slug]/`.
7. Build `CompetitorInvocationContext` with `target_override = host`, `output_dir_override = raw/competitors/[competitor_slug]/`, and `pull_scope = "competitor"`.
8. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts competitor-pull --manifest [manifest_path]` from the project root. The runner resolves `AHREFS_API_KEY` from `.env` via bun/`process.env` and executes the anchors, referring-domains, and backlinks operations with the bundled competitor context.
9. Each endpoint records quota in `manifest.pulls[]` using `endpoint = "[endpoint_name]@competitor:[slug]"` and the same `cost` / `cost_warning` semantics as target pulls.
10. If one competitor leaf HALTs, record `manifest.discovery.competitor_pull_failures[]` with slug, endpoint, and halt reason. Continue to the next competitor; do not raise a top-level HALT for per-competitor failures.
11. Count a competitor as realised only when all three CSVs were written. Update `manifest.discovery.realised_count` to that completed count.
12. Write the manifest through read-modify-write via a temp file in the same directory, then atomic rename over `manifest.json`.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| anchors_csv | `raw/competitors/[slug]/anchors.csv` | Competitor anchors CSV. |
| referring_domains_csv | `raw/competitors/[slug]/referring-domains.csv` | Competitor referring domains CSV. |
| backlinks_csv | `raw/competitors/[slug]/backlinks.csv` | Competitor backlinks CSV. |
| manifest_path | `[manifest_path]` | Updated manifest with pull accounting and realised count. |

## Verification

After completion, verify:

- [ ] The three existing endpoint subroutines are used through `CompetitorInvocationContext`.
- [ ] Competitor raw files are written under `raw/competitors/[slug]/`.
- [ ] `manifest.pulls[]` contains endpoint names like `data/ahrefs-backlinks-pull@competitor:acme-services-com`.
- [ ] `manifest.discovery.competitor_pull_cap` defaults to 3 and caps competitor count, not endpoint row count.
- [ ] Legacy runs keep run-total cap semantics.
- [ ] Segmented runs apply the cap within each cohort and dedupe the final pull set by competitor slug.
- [ ] Competitors excluded by the cap are recorded under `manifest.discovery.pull_excluded[]`.
- [ ] Per-competitor failures are recorded under `manifest.discovery.competitor_pull_failures[]` and do not halt the whole subroutine.
- [ ] `manifest.discovery.realised_count` equals the number of competitors with all three files.
- [ ] No live API calls are made by tests or examples.

## HALT Conditions

- `HALT: MISSING_INPUT: manifest_path` - Required input missing.
- `HALT: INPUT_SOURCE_MISMATCH: expected ahrefs-api` - Manifest input source is not API mode.
- `HALT: MISSING_ENV: AHREFS_API_KEY must be present in .env` - API key missing from the bun-loaded project `.env`.
- `HALT: WORKSPACE_NOT_FOUND: [raw_dir]` - Raw workspace is absent.
- `HALT: INVALID_COMPETITOR_RECORD: [slug]` - A manifest competitor lacks required host or slug fields.
