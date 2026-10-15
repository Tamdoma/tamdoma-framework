---
name: "analysis/service-page-coverage"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Invoke the coverage entry to emit one CoverageFinding per cluster.csv row;
  coverage evaluation runs in scripts/service-page-coverage.ts and counts
  live indexable HTML pages whose URL path segments match the cluster
  taxonomy against the shared pack's declared page_inventory.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
  optional:
    - key: "shared_pack_root"
      type: "path"
      description: "The selected technical pack from manifest.technical_pack.root, resolved against the workspace root when recorded."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/coverage-findings.json"
    description: "Bare CoverageFinding[] array written by the coverage entry."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/coverage-unclear-marks.json"
    description: "Optional agent-written marks file consulted on rerun; a bare [{page, cluster_id}] array."
outputs:
  - key: "coverage_findings"
    type: "array"
    description: "CoverageFinding values the entry wrote to analysis/coverage-findings.json."
---

# Subroutine: analysis/service-page-coverage

## Purpose

Emit one structured `CoverageFinding` per `cluster.csv` row. The entry is deterministic and performs no network access. When the bound shared technical pack declares `page_inventory`, each finding counts live indexable HTML pages whose URL path segments match the cluster's taxonomy phrases; otherwise findings report `coverage_status: "unavailable"`.

The agent does not cross-reference by hand. Coverage evaluation is code in `scripts/service-page-coverage.ts`:

```text
bun .claude/skills/test-audit-backlink-portfolio/scripts/service-page-coverage.ts --manifest <manifest_path> [--shared-pack-root <path>]
```

The entry writes `<run_root>/analysis/coverage-findings.json` and prints the same bare array on stdout. The subroutine reads the written file and returns it. A refusal exits non-zero with `CODE: <path>` on stderr and is propagated.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest; `manifest.technical_pack` is the only technical-pack binding the entry honors, and `manifest.target_site_tokens.cluster_taxonomy` plus `manifest.cluster_taxonomy_source` drive phrase resolution and seed gating. |

Optional input:

| Input | Type | Description |
|-------|------|-------------|
| `shared_pack_root` | path | The selected technical pack from `manifest.technical_pack.root`, resolved against the workspace root. The entry verifies it equals the recorded binding before reading. |

## Output Shape

```typescript
interface CoverageFinding {
  detector_id: "service-page-coverage";
  severity?: "low" | "medium" | "high";
  cluster_id: string;
  cluster_signature: string;
  cluster_anchor_count: number;
  coverage_status: "zero" | "one" | "covered" | "unavailable";
  service_page_count: number;
  service_page_urls: string[];
  source_used: "technical-seo-audit" | "unavailable";
  unavailable_reason?: string;
  recommendation_seed?: string;
  // present only on inventory-backed rows (source_used: "technical-seo-audit")
  crawl_date?: string;
  not_live_pages?: { url: string; status_code: number; indexability: string; seed: "fix-this-page" }[];
  unresolved_pages?: { url: string; missing: string[] }[];
  unclear_pages?: { url: string; cluster_id: string }[];
}
```

`cluster_id`, `cluster_signature`, and `cluster_anchor_count` come from the `normalized_label`, `cluster_signature`, and `link_count` columns of `cluster.csv`, the canonical cluster file produced by `analysis/anchor-cluster-keywords`. `coverage_status` bands on `service_page_count`: `zero` (0 counted), `one` (1), `covered` (>= 2), `unavailable` (pack failure, missing inventory, or veto). `unavailable_reason` is populated on every `unavailable` finding.

`crawl_date` carries `page_inventory.crawl_date` verbatim. `not_live_pages` lists matched pages that failed the live-page rule; `unresolved_pages` lists matched pages whose `incomplete` facts leave membership undecidable; `unclear_pages` lists agent-marked ambiguous pages applied to the cluster. All four keys appear only on inventory-backed rows; no-pack rows keep exactly the old shape with none of them.

`recommendation_seed` is emitted only on `zero` findings and only when the inventory's `manifest_status` is `"complete"`, `rooted_at_site_root` is true, `manifest.cluster_taxonomy_source` is `"analyst"`, the cluster has no `not_live_pages` match, and no veto applies. Seed names band by `cluster_anchor_count`: `add-service-page-small-cluster` (< 3), `add-service-page-medium-cluster` (3-10), `add-service-page-large-cluster` (> 10). `one` and `covered` findings carry no seed and no severity.

## Counting Rule

The active taxonomy is the analyst `manifest.target_site_tokens.cluster_taxonomy` when it is a non-array mapping (an empty mapping still counts as analyst-authored), else the Default Fallback Taxonomy in `analysis/anchor-cluster-keywords`. `prep/target-resolution` records which source resolved as `manifest.cluster_taxonomy_source`.

Matching is phrase-to-URL-path-segment:

- Split each page URL path into segments; split each segment into tokens on `-` and `_`; strip one trailing `s` per token.
- A taxonomy phrase matches a page when its words appear consecutively inside one segment, at any path depth.
- Excluded section names — `blog blogs news tag tags category categories author authors feed feeds rss sitemap robots` — match whole segments at any depth and are never counted.
- A `cluster.csv` label that resolves to no phrase in the active taxonomy reports `unavailable` with `unavailable_reason` `cluster-not-in-taxonomy:<label>`.

Each matched page lands in exactly one bucket:

- **Counted**: `status_code` 200, `indexability` Indexable, `content_type` text/html, `canonical.state` `none` or `self`, `incomplete` empty, and not excluded. Counted URLs populate `service_page_urls` and `service_page_count`.
- **Not live**: dead, redirected, noindex, or non-HTML matched pages go to `not_live_pages` as `{url, status_code, indexability, seed: "fix-this-page"}`.
- **Unresolved**: matched pages with non-empty `incomplete` — including a conflicting canonical state — go to `unresolved_pages` as `{url, missing}`.
- **Dropped**: `canonical.state` `other` is dropped everywhere: never counted, never listed.

Vetoes: a marked unclear page on a cluster boundary sets `coverage_status: "unavailable"` with `unavailable_reason` `unclear-mark:<page>`. Unresolved candidates that could move the count veto with `unresolved-candidate:<n> page(s) could move the count`.

## Severity

| `coverage_status` | `cluster_anchor_count` | Severity |
|---|---|---|
| `zero` | `> 10` | `high` |
| `zero` | `[3, 10]` | `medium` |
| `zero` | `< 3` | `low` |

`one`, `covered`, and `unavailable` findings carry no `severity`.

## Unavailable Reasons

`unavailable_reason` strings the entry emits:

- `shared-pack-refused:<CODE>: <detail>` - the bound pack failed verification before read; the suffix carries the emitted HALT code (`PACK_MISSING`, `PACK_UNPARSEABLE`, `LEGACY_PACK`, `PACK_WRONG_SITE`, `PACK_CHANGED`) from `select-technical-pack.ts verify`.
- `shared-pack-none: no technical_pack recorded; no pack consulted` - the manifest records no technical pack and no bound override was passed; no pack is consulted.
- `shared-pack-missing-findings: no findings.json at <shared_pack_root>` - the verified shared pack has no readable `findings.json`.
- `shared-pack-no-page-inventory: no declared page_inventory in <shared_pack_root>/findings.json` - the pack's `findings.json` parsed and declared no `page_inventory`.
- `cluster-not-in-taxonomy:<label>` - the cluster label resolved to no phrase in the active taxonomy.
- `unclear-mark:<page>` - an agent-written unclear mark vetoed the cluster.
- `unresolved-candidate:<n> page(s) could move the count` - unresolved matched candidates could change the cluster's count.

The `shared-pack-*` reasons produce no-pack rows (`source_used: "unavailable"`, no inventory keys). Veto reasons appear on inventory-backed rows.

## Procedure

1. Validate `manifest_path`; otherwise HALT `MISSING_INPUT: manifest_path`.
2. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/service-page-coverage.ts --manifest <manifest_path>`; pass `--shared-pack-root <shared_pack_root>` only when `manifest.technical_pack` is recorded — the override must resolve to the recorded root, and a mismatching path is refused `PACK_MISMATCH`. When no pack is recorded, omit the flag and no pack is consulted.
3. The entry reads `<run_root>/cluster.csv` (the manifest's directory; owned and written by `analysis/anchor-cluster-keywords`), probes the shared pack, applies the counting rule, writes `<run_root>/analysis/coverage-findings.json` with one `CoverageFinding` per cluster row sorted by `cluster_signature`, and prints the same array on stdout.
4. Read the first-pass `coverage-findings.json` and inspect `service_page_urls`, `not_live_pages`, and `unresolved_pages` per cluster.
5. Write `<run_root>/analysis/coverage-unclear-marks.json`: a bare array `[{page, cluster_id}]` where `page` is a URL or path and `cluster_id` is the finding's `cluster_id`. Mark only genuinely ambiguous pages; write `[]` when none are unclear.
6. Rerun the same entry invocation once. The rerun applies the marks: a marked page on a cluster boundary vetoes the cluster to `unavailable`, and unresolved candidates veto per the counting rule.
7. Read the rerun `<run_root>/analysis/coverage-findings.json` and return it as `coverage_findings`.
8. Propagate any refusal (`CODE: <path>` on stderr, non-zero exit) unchanged.

## Outputs

Writes `seo/[site_slug]/backlink-pulls/[run_id]/analysis/coverage-findings.json` (bare `CoverageFinding[]`). Returns `coverage_findings`, the same array the entry wrote.

## Verification

After completion, verify:

- [ ] The entry was invoked with `--manifest`; `--shared-pack-root` was passed only when `manifest.technical_pack` is recorded.
- [ ] A supplied or recorded pack was verified before `findings.json` was read; a `PACK_*`/`LEGACY_PACK` refusal produces `unavailable` findings with `unavailable_reason` `shared-pack-refused:<CODE>`.
- [ ] One `CoverageFinding` exists per `cluster.csv` row, sorted by `cluster_signature`.
- [ ] Inventory-backed rows carry `crawl_date`, `not_live_pages`, `unresolved_pages`, and `unclear_pages`; no-pack rows carry none of the four keys.
- [ ] `service_page_count` counts only 200 + Indexable + text/html + canonical `none`/`self` + empty-`incomplete` pages, and excluded section names are never counted.
- [ ] `coverage_status` bands `zero`/`one`/`covered` on the counted total; vetoes and pack failures report `unavailable` with a populated `unavailable_reason`.
- [ ] `severity` and `recommendation_seed` appear only on `zero` findings that meet the seed gate; both are omitted on `one`, `covered`, and `unavailable` findings.
- [ ] The marks two-pass ran: `analysis/coverage-unclear-marks.json` was written (`[]` when nothing was ambiguous) and the entry was rerun before findings were consumed.
- [ ] No network fetch was performed.
- [ ] `analysis/coverage-findings.json` exists at the run root after a successful invocation.

## Refusal Conditions

The entry exits non-zero with `CODE: <path>` on stderr and writes no outputs. Codes:

- `MISSING_INPUT: manifest_path` - Required input missing.
- `USAGE` - Missing flag value, duplicate flag, unexpected argument, or missing required `--manifest`.
- `MISSING_MANIFEST` - The manifest path does not exist or does not parse.
- `PACK_MISMATCH` - `--shared-pack-root` was supplied but does not resolve to the recorded `technical_pack.root`.
- `MANIFEST_MISSING_TARGET` - `--shared-pack-root` was supplied on a manifest with no `technical_pack` and no `target_url`.
- `MANIFEST_PACK_MALFORMED` - `manifest.technical_pack` is not an object or lacks `root`, `findings_sha256`, `target_host` strings.
- `MISSING_CLUSTER_CSV` - `<run_root>/cluster.csv` does not exist.
- `CLUSTER_CSV_HEADER_MISSING` - `cluster.csv` lacks one or more of `cluster_signature`, `normalized_label`, `link_count`.
- `MALFORMED_CSV` - `cluster.csv` contains an unterminated quoted field.
- `MALFORMED_UNCLEAR_MARKS` - `<run_root>/analysis/coverage-unclear-marks.json` exists but is not a bare `[{page, cluster_id}]` array; the detail names the marks file.
