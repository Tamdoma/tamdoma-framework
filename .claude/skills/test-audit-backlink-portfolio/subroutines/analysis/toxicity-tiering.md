---
name: "analysis/toxicity-tiering"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
runs_in_scope: "target-only"
description: |
  Classify target-scope backlinks into deterministic Tier 0/1/2/3 toxicity
  rows, write raw/toxic-links.csv and raw/toxic-links-summary.json, and update
  manifest.toxicity_summary from the same aggregate value.
inputs:
  required:
    - key: "run_root"
      type: "path"
      description: "Path shaped as seo/<site-slug>/backlink-pulls/<timestamp>/."
    - key: "manifest_path"
      type: "path"
      description: "Run manifest containing target_site_tokens and toxicity_window_days."
    - key: "backlink_pull"
      type: "BacklinkPull"
      description: "Canonical target BacklinkPull from data/csv-normalise."
outputs_written:
  - path: "seo/<site-slug>/backlink-pulls/<timestamp>/raw/toxic-links.csv"
    type: "text/csv"
  - path: "seo/<site-slug>/backlink-pulls/<timestamp>/raw/toxic-links-summary.json"
    type: "ToxicLinkSummary"
  - path: "[manifest_path]"
    description: "Manifest updated with toxicity_summary."
outputs:
  - key: "toxic_link_rows"
    type: "ToxicLinkRow[]"
    description: "In-window backlink rows extended with Tier, Reason, and Cluster."
  - key: "toxicity_summary"
    type: "ToxicLinkSummary"
    description: "Summary written to JSON and manifest.toxicity_summary."
depends_on:
  - libraries/free-text-stripping
  - kit/toxicity-rules
  - kit/spam-signals
  - kit/patent-reference
---

# Subroutine: analysis/toxicity-tiering

## Purpose

Produce the [16] toxic-tail source required by [11], [12], and [10]. The subroutine is a target-only classifier: it reads the target `BacklinkPull`, assigns an audit tier to each in-window link, writes `raw/toxic-links.csv`, writes `raw/toxic-links-summary.json`, and updates `manifest.toxicity_summary` from the same aggregate object.

It does not write disavow files, make upload decisions, or consume competitor pulls.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `run_root` | path | Existing run folder shaped as `seo/<site-slug>/backlink-pulls/<timestamp>/`. |
| `manifest_path` | path | Manifest produced by setup with `target_site_tokens` and `toxicity_window_days`. |
| `backlink_pull` | `BacklinkPull` | Canonical target pull from `data/csv-normalise`. |

## Runtime Kits

Read these sources before classification:

- `libraries/free-text-stripping.md`
- `kit/toxicity-rules/INDEX.md`
- `kit/toxicity-rules/EVALUATION-ORDER.md`
- `kit/spam-signals/INDEX.md`
- `kit/patent-reference/INDEX.md`

If any resolver key required by the evaluation order is missing, HALT `KIT_RESOLUTION_MISS`.

## Output Shapes

```typescript
interface ToxicLinkRow {
  Tier: "Tier 0" | "Tier 1" | "Tier 2" | "Tier 3";
  Reason: string;
  Cluster: string | null;
  Anchor: string;
  "Referring domain": string;
  "Referring page URL": string;
  "Target URL": string;
  "First seen": string;
  "Last seen": string;
  DR: number;
  Type: string;
  Nofollow: boolean;
  "Ahrefs Is spam": boolean | null;
  Platform: string | null;
  "Page type": string | null;
}

interface ToxicLinkSummary {
  generated_at: string;
  toxicity_window_days: number;
  total_in_window: number;
  by_tier: Record<"Tier 0" | "Tier 1" | "Tier 2" | "Tier 3", number>;
  by_cluster: Record<string, number>;
  by_reason: Record<string, number>;
}
```

The CSV column order is fixed:

```text
Tier, Reason, Cluster, Anchor, Referring domain, Referring page URL, Target URL, First seen, Last seen, DR, Type, Nofollow, Ahrefs Is spam, Platform, Page type
```

Do not add patent keys to the CSV. Consumers resolve patent support by translating the row's `Tier` to `toxicity-tier-{0,1,2,3}` and reading `kit/toxicity-rules/INDEX.md`.

## Procedure

1. Validate `run_root`, `manifest_path`, and `backlink_pull`; otherwise HALT `MISSING_INPUT`.
2. Confirm this invocation is target-scope. If `backlink_pull.manifest.competitor_slug` exists or the handoff dispatch target is a competitor pull, HALT `WRONG_SCOPE`.
3. Read the manifest and require `target_site_tokens`; otherwise HALT `MISSING_TARGET_SITE_TOKENS`.
4. Read `toxicity_window_days` from the manifest. Use no parallel config path.
5. Read the runtime kits and resolve `toxicity-tier-0`, `toxicity-tier-1`, `toxicity-tier-2`, and `toxicity-tier-3`.
6. Filter `backlink_pull.links` to rows whose first-seen timestamp is inside the toxicity window. Drop off-window rows before tier evaluation.
7. For each in-window row, evaluate first-match-wins:
   1. Tier 3 direct spam-signal hit from `kit/spam-signals/`.
   2. Tier 3 long-form row when the raw anchor is over 80 characters, has no target-owned domain or brand evidence, and surrounding text contains a required `body_scrape_sentinels` value.
   3. Tier 3 competitor-domain token hit only when `target_site_tokens.competitor_domain_tokens` is non-empty; otherwise this rule is a no-op.
   4. Invoke `libraries/free-text-stripping.md` once.
   5. Tier 2 programmatic concatenation when the residual combines multiple service, location, or commercial tokens.
   6. Tier 1 exact-match keyword when the residual matches one `service_tokens` entry.
   7. Tier 0 residual clean.
8. Assign `Cluster` after tier selection by resolving `target_site_tokens.cluster_taxonomy` through `analysis/anchor-cluster-keywords`; only explicit `cluster_taxonomy: {}` emits `null` for every row.
9. Sort rows by Tier 1, Tier 2, Tier 3, Tier 0, then by `First seen` ascending.
10. Aggregate once from `ToxicLinkRow[]` into one `ToxicLinkSummary`.
11. Write `raw/toxic-links.csv`.
12. Write `raw/toxic-links-summary.json` from the same `ToxicLinkSummary`.
13. Update `manifest.toxicity_summary` with the same `ToxicLinkSummary` through temp-file write and atomic rename.

## Outputs

| Output | Location | Description |
|---|---|---|
| `toxic_link_rows` | in memory and `raw/toxic-links.csv` | In-window per-link tier rows. |
| `toxicity_summary` | `raw/toxic-links-summary.json` and `manifest.toxicity_summary` | Shared summary object. |

Empty-window runs are valid. They write a header-only CSV, a JSON summary with `total_in_window: 0`, and a populated manifest block.

## Verification

After completion, verify:

- [ ] The subroutine runs only on target scope and HALTs `WRONG_SCOPE` for competitor dispatch.
- [ ] `run_root`, `manifest_path`, and `backlink_pull` are required frontmatter inputs.
- [ ] Off-window rows are excluded before tier evaluation.
- [ ] The CSV header matches the fixed column order exactly.
- [ ] CSV rows are sorted Tier 1, Tier 2, Tier 3, Tier 0, then `First seen` ascending.
- [ ] `raw/toxic-links-summary.json` and `manifest.toxicity_summary` are written from the same `ToxicLinkSummary`.
- [ ] Missing `brand_tokens`, `service_tokens`, or `body_scrape_sentinels` HALTs in `prep/target-resolution` before this subroutine runs.
- [ ] Empty `competitor_domain_tokens` and empty `cluster_taxonomy` no-op without relaxing required token fields.
- [ ] Sponsored links with service-keyword anchors may land in Tier 1; [11] decides whether they are renderable.
- [ ] No disavow file is written here.

## HALT Conditions

- `HALT: MISSING_INPUT: [input]`
- `HALT: WRONG_SCOPE`
- `HALT: MISSING_TARGET_SITE_TOKENS`
- `HALT: KIT_RESOLUTION_MISS`
- `HALT: FREE_TEXT_STRIPPING_LIBRARY_MISSING`

