---
source_type: toxicity_rule
citation_key: toxicity-evaluation-order
---

# Toxicity Evaluation Order

## Deterministic order

Evaluate only rows inside `manifest.toxicity_window_days`, using the window before tiering. Off-window rows are dropped and never emitted as Tier 0.

The tiering pass is first-match-wins:

1. Tier 3 direct spam before stripping:
   - direct spam-signal anchor hit from `kit/spam-signals/`;
   - long-form anchor over 80 characters with no target-owned domain or brand evidence and a `body_scrape_sentinels` hit;
   - competitor-domain token hit only when `target_site_tokens.competitor_domain_tokens` is non-empty.
2. Invoke `libraries/free-text-stripping.md` once to remove target-owned URL, domain, and brand evidence.
3. Tier 2 programmatic concatenation:
   - residual combines two or more service/location/commercial tokens without a natural brand or URL context.
4. Tier 1 exact-match keyword:
   - residual equals or contains one target service token after target-owned evidence is stripped.
5. Tier 0 clean residual:
   - every in-window row that does not match Tier 1, Tier 2, or Tier 3.
6. Anchor-content escalation (`anchor-content-mass-spam`):
   - after per-row first-match tiering, a normalized anchor (lowercase, whitespace collapsed, no word stripping) of at least `min_anchor_chars` characters appearing on at least `min_distinct_source_hosts` distinct exact source hosts escalates every row carrying it to Tier 3 with reason `anchor-mass-spam`, even when the anchor names the target;
   - URL-only anchors are excluded;
   - parameters are data in `kit/disavow-rules/rules-adopted.yaml`.
7. Cluster lookup:
   - apply after tier selection;
   - resolve `target_site_tokens.cluster_taxonomy` through `analysis/anchor-cluster-keywords`;
   - only explicit `cluster_taxonomy: {}` emits `Cluster: null` for every row.

## Worked examples

| input anchor | expected tier | reason |
|---|---|---|
| `Fixture ServiceCo` | Tier 0 | target-owned brand evidence leaves no toxic residual. |
| `repair service provider` | Tier 1 | service exact-match residual. |
| `sample repair service provider cheap` | Tier 2 | programmatic service-location-commercial concatenation. |
| `casino backlinks telegram` | Tier 3 | direct spam-signal anchor hit before stripping. |

