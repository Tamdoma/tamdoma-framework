---
name: "analysis/toxicity-tiering"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
runs_in_scope: "target-only"
description: |
  Classify target-scope backlinks into deterministic Tier 0/1/2/3 toxicity
  rows via the build-disavow entry: it writes raw/toxic-links.csv and
  raw/toxic-links-summary.json and updates manifest.toxicity_summary from the
  same aggregate value, including flagged_hosts.
inputs:
  required:
    - key: "run_root"
      type: "path"
      description: "Path shaped as seo/[site_slug]/backlink-pulls/[run_id]/."
    - key: "manifest_path"
      type: "path"
      description: "Run manifest containing target_site_tokens and toxicity_window_days."
    - key: "backlink_pull"
      type: "BacklinkPull"
      description: "Canonical target BacklinkPull from data/csv-normalise."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/raw/toxic-links.csv"
    description: "Tiered toxic-link rows written by the builder."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/raw/toxic-links-summary.json"
    description: "ToxicLinkSummary aggregate written by the builder."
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
| `run_root` | path | Existing run folder shaped as `seo/[site_slug]/backlink-pulls/[run_id]/`. |
| `manifest_path` | path | Manifest produced by setup with `target_site_tokens` and `toxicity_window_days`. |
| `backlink_pull` | `BacklinkPull` | Canonical target pull from `data/csv-normalise`. |

## Runtime Kits

Tiering is code, not procedure. The agent does not classify rows itself; it invokes the deterministic builder:

```
bun .claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts --manifest <manifest_path>
```

The builder owns the evaluation order and reads these sources as data:

- `libraries/free-text-stripping.md` (implemented by `scripts/lib/pull-rebuild.ts`)
- `kit/toxicity-rules/INDEX.md`
- `kit/toxicity-rules/EVALUATION-ORDER.md`
- `kit/toxicity-rules/tier-*.md` `parameters:` frontmatter
- `kit/spam-signals/` detection lists
- `kit/disavow-rules/rules-adopted.yaml` (`anchor-content-mass-spam` parameters)
- `kit/patent-reference/INDEX.md`
- `analysis/anchor-cluster-keywords` remains the owner of cluster assignment semantics; the builder applies that contract when writing the `Cluster` column.

If any resolver key required by the evaluation order is missing, the builder HALTs `KIT_RESOLUTION_MISS`.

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
  flagged_hosts: string[];
}
```

The CSV column order is fixed:

```text
Tier, Reason, Cluster, Anchor, Referring domain, Referring page URL, Target URL, First seen, Last seen, DR, Type, Nofollow, Ahrefs Is spam, Platform, Page type
```

Do not add patent keys to the CSV. Consumers resolve patent support by translating the row's `Tier` to `toxicity-tier-{0,1,2,3}` and reading `kit/toxicity-rules/INDEX.md`.

`flagged_hosts` is the sorted unique list of exact source hosts of in-window Tier 1, Tier 2, and Tier 3 rows. `analysis/findings-consolidate` embeds it in `findings.json` unchanged; the prior-pack diff reads it.

## Procedure

1. Validate `run_root`, `manifest_path`, and `backlink_pull` presence in the dispatch context; otherwise HALT `MISSING_INPUT`.
2. Confirm this invocation is target-scope. If the dispatch target is a competitor pull, HALT `WRONG_SCOPE` before invoking the builder.
3. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts --manifest <manifest_path>` at the step the phase subroutine names (after the detector and marks inputs exist). A non-zero exit propagates its HALT line unchanged.
4. The builder performs the classification: in-window filtering on `toxicity_window_days`, first-match-wins tiering per `kit/toxicity-rules/EVALUATION-ORDER.md` (Tier 3 spam signals, long-form sentinel and competitor-domain rules, free-text stripping, Tier 2 programmatic concatenation, Tier 1 exact-match, Tier 0 residual, then the `anchor-content-mass-spam` escalation), cluster assignment, fixed-order sorting, and writes `raw/toxic-links.csv`, `raw/toxic-links-summary.json` and `manifest.toxicity_summary` (including `flagged_hosts`) from one aggregate.
5. Read back `manifest.toxicity_summary` and `raw/toxic-links-summary.json` as this subroutine's returned values.

## Outputs

| Output | Location | Description |
|---|---|---|
| `toxic_link_rows` | in memory and `raw/toxic-links.csv` | In-window per-link tier rows. |
| `toxicity_summary` | `raw/toxic-links-summary.json` and `manifest.toxicity_summary` | Shared summary object. |

Empty-window runs are valid. They write a header-only CSV, a JSON summary with `total_in_window: 0`, and a populated manifest block.

## Verification

After completion, verify:

- [ ] The subroutine runs only on target scope and HALTs `WRONG_SCOPE` for competitor dispatch before invoking the builder.
- [ ] `run_root`, `manifest_path`, and `backlink_pull` are required frontmatter inputs.
- [ ] The builder produced `raw/toxic-links.csv`, `raw/toxic-links-summary.json`, and a manifest `toxicity_summary` carrying `flagged_hosts`.
- [ ] The CSV header matches the fixed column order exactly.
- [ ] Missing `brand_tokens`, `service_tokens`, or `body_scrape_sentinels` HALTs in `prep/target-resolution` before this subroutine runs.
- [ ] Off-window exclusion, first-match-wins tiering, sorting and aggregation are the builder's job; verify them through `test:backlink-toxicity-spam-kits` and the spine replay, not by re-deriving rows.
- [ ] No report or review file is written here.

## HALT Conditions

- `HALT: MISSING_INPUT: [input]`
- `HALT: WRONG_SCOPE`
- `HALT: MISSING_TARGET_SITE_TOKENS`
- `HALT: KIT_RESOLUTION_MISS`
- `HALT: FREE_TEXT_STRIPPING_LIBRARY_MISSING`

