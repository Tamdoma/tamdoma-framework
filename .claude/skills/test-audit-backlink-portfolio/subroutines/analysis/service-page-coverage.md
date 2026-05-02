---
name: "analysis/service-page-coverage"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Cross-reference exact-match service clusters against the target's service pages.
  Emit one structured CoverageFinding per cluster.
inputs:
  required:
    - key: "clustered_anchors"
      type: "ClusteredAnchorSummaryRow[]"
      description: "Classified anchors with service-intent cluster IDs from analysis/anchor-cluster-keywords."
    - key: "backlink_pull"
      type: "BacklinkPull"
      description: |
        Canonical in-memory BacklinkPull. The subroutine derives target_url and
        site_slug from backlink_pull.manifest, and reads
        backlink_pull.manifest.target_site_tokens.cluster_taxonomy using the same
        three-state precedence rule documented in analysis/anchor-cluster-keywords.
  optional:
    - key: "shared_pack_root"
      type: "path"
      description: "Override of the default shared pack root for testing. Default: .spec/shared/deliverables/seo/technical-seo-audit/<site_slug>/."
outputs_written: []
outputs:
  - key: "coverage_findings"
    type: "CoverageFinding[]"
    description: "In-memory per-cluster coverage observations."
---

# Subroutine: analysis/service-page-coverage

## Purpose

Cross-reference exact-match service clusters against service-page URL evidence. This subroutine emits one structured `CoverageFinding` per cluster and does not crawl or write artifacts.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `clustered_anchors` | `ClusteredAnchorSummaryRow[]` | Classified anchors with service-intent cluster IDs from `analysis/anchor-cluster-keywords`. |
| `backlink_pull` | `BacklinkPull` | Canonical backlink pull used to derive target identity and cluster vocabulary. |

Optional input:

| Input | Type | Description |
|-------|------|-------------|
| `shared_pack_root` | path | Override of the default shared pack root for testing. Default: `.spec/shared/deliverables/seo/technical-seo-audit/<site_slug>/`. |

## Output Shape

```typescript
interface CoverageFinding {
  detector_id: "service-page-coverage";
  severity: "info" | "low" | "medium" | "high";
  cluster_id: string;
  cluster_anchor_count: number;
  coverage_status: "zero" | "one" | "covered" | "unavailable";
  service_page_count: number;
  service_page_urls: string[];
  source_used: "technical-seo-audit" | "sitemap-fallback" | "unavailable";
  unavailable_reason?: string;
  recommendation_seed?: string;
}
```

`unavailable_reason` is populated only when `source_used === "unavailable"`. `recommendation_seed` is populated only for `zero` and `one`.

## Severity

| `coverage_status` | `cluster_anchor_count` | Severity |
|---|---|---|
| `zero` | `> 10` | `high` |
| `zero` | `[3, 10]` | `medium` |
| `zero` | `< 3` | `low` |
| `one` | `> 10` | `medium` |
| `one` | `[3, 10]` | `low` |
| `one` | `< 3` | `info` |
| `covered` | any | `info` |
| `unavailable` | any | `info` |

## Sourcing

Try sources in order:

1. Technical SEO shared pack: resolve `${shared_pack_root | default}/findings.json`. The pack is usable when it parses, contains URL-scoped findings whose required `address` resolves to the target domain, and produces at least one apex or first-level `address` after filtering. Build candidates from distinct `address` values across URL-scoped findings, restricted to apex or first-level path depth.
2. Sitemap fallback: fetch `<target_url>/sitemap.xml`. If 404 or unreachable, fetch `<target_url>/robots.txt` and parse any `Sitemap:` directive only to decide whether sitemap evidence exists for this target; do not fetch any robots-declared third URL. Apply the same apex or first-level filter to fetched sitemap entries.
3. Unavailable: if neither source yields candidates, emit one `CoverageFinding` per exact-match cluster with `coverage_status: "unavailable"`, `source_used: "unavailable"`, populated `unavailable_reason`, and no `recommendation_seed`. Do not block the phase.

Excluded prefixes:

- `/blog/`
- `/blogs/`
- `/news/`
- `/tag/`
- `/tags/`
- `/category/`
- `/categories/`
- `/author/`
- `/authors/`
- `/feed/`
- `/feeds/`
- `/rss/`
- `/sitemap`
- `/robots`

`unavailable_reason` values:

- `shared-pack-missing`: the shared pack file did not exist or did not parse and the sitemap branch was not attempted.
- `shared-pack-no-usable-evidence`: the shared pack parsed but produced no usable URL-scoped evidence after filtering, and the sitemap branch was not attempted.
- `sitemap-unreachable`: `sitemap.xml` was unreachable and `robots.txt` did not provide directly usable sitemap evidence within the two-fetch limit.
- `sitemap-no-usable-evidence`: sitemap was fetched but produced no candidates after the apex or first-level filter and exclusion list.

When sitemap was attempted, sitemap-prefixed reasons win. Shared-pack-prefixed reasons win only when the sitemap branch was not entered.

## Token Matching

Resolve cluster vocabulary from `backlink_pull.manifest.target_site_tokens.cluster_taxonomy` using the three-state precedence documented in `analysis/anchor-cluster-keywords`; that subroutine is the canonical owner of the rule.

Lowercase and tokenize candidate URL path segments and cluster vocabulary terms. A candidate matches a cluster when any normalized path segment exactly equals any normalized cluster vocabulary token. One candidate URL can match multiple clusters.

## Procedure

1. Validate `clustered_anchors`; otherwise HALT `MISSING_INPUT: clustered_anchors`.
2. Validate `backlink_pull`; otherwise HALT `MISSING_INPUT: backlink_pull`.
3. Group `clustered_anchors` by populated `cluster_id` to compute `cluster_anchor_count` per exact-match cluster.
4. Try the technical SEO shared pack source. If usable, set `source_used = "technical-seo-audit"` and continue with its candidate list.
5. Try the sitemap fallback source when the shared pack is not usable. If usable, set `source_used = "sitemap-fallback"` and continue with its candidate list.
6. If neither source is usable, set `source_used = "unavailable"`, populate `unavailable_reason` from the enumeration, and continue with an empty candidate list.
7. For each cluster, compute `service_page_urls` by intersecting candidates with the cluster vocabulary; derive `service_page_count = service_page_urls.length`.
8. Derive `coverage_status`: `zero` when `service_page_count == 0 && source_used != "unavailable"`, `one` when `service_page_count == 1 && source_used != "unavailable"`, `covered` when `service_page_count >= 2 && source_used != "unavailable"`, and `unavailable` when `source_used == "unavailable"`.
9. Look up severity from the severity table.
10. Populate `recommendation_seed` only for `zero` and `one` using this phrase set: `add-service-page-small-cluster`, `add-service-page-medium-cluster`, `add-service-page-large-cluster`, `expand-thin-coverage-small-cluster`, `expand-thin-coverage-medium-cluster`, `expand-thin-coverage-large-cluster`.
11. Sort findings by `cluster_id`.
12. Return `coverage_findings` to the caller. Do not write to disk.

## Outputs

Returns `coverage_findings` to the caller. Does not write the value to disk.

## Verification

After completion, verify:

- [ ] Cluster vocabulary is read from `backlink_pull.manifest.target_site_tokens.cluster_taxonomy` using the precedence rule cited from `analysis/anchor-cluster-keywords`, not re-derived from anchor text and not independently restated.
- [ ] Apex or first-level path filter is applied; excluded prefixes are listed.
- [ ] No HTTP fetch beyond `sitemap.xml` and `robots.txt`.
- [ ] `coverage_status == "unavailable"` does not block the phase.
- [ ] `unavailable_reason` is one of the four enumerated values.
- [ ] Severity table matches the contract.
- [ ] `recommendation_seed` is populated only on `zero` and `one`.

## HALT Conditions

- `HALT: MISSING_INPUT: clustered_anchors` - Required input missing.
- `HALT: MISSING_INPUT: backlink_pull` - Required input missing.
