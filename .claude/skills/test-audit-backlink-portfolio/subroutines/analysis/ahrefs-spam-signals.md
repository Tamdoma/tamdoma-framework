---
name: "analysis/ahrefs-spam-signals"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Grade target and competitor backlinks against documented Ahrefs link-quality signals.
inputs:
  required:
    - key: "backlink_pull"
      type: "BacklinkPull"
      description: "Canonical target BacklinkPull from data/csv-normalise."
  optional:
    - key: "competitor_pulls"
      type: "Record<string, BacklinkPull>"
      description: "Canonical competitor BacklinkPull values keyed by competitor slug."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/link-grades.json"
    description: "Per-link Ahrefs signal findings and aggregate summaries for target plus competitors."
outputs:
  - key: "link_grade_findings"
    type: "LinkGradeFinding[]"
    description: "Per-link graded Ahrefs signal findings."
  - key: "link_grade_summaries"
    type: "LinkGradeSummary[]"
    description: "Aggregate grade summaries by target and competitor scope."
---

# Subroutine: analysis/ahrefs-spam-signals

## Purpose

Grade each normalized backlink row against documented Ahrefs fields: `is_spam`, `domain_rating_source`, `url_rating_source`, `traffic`, `link_type`, `rel_attributes`, and `is_redirect`. The subroutine emits an Ahrefs vendor-signal evidence stream for reporting and later [11] candidate-pool consensus. It does not make disavow decisions.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `backlink_pull` | `BacklinkPull` | Canonical target pull from `data/csv-normalise`. |

## Optional Inputs

| Input | Type | Description |
|-------|------|-------------|
| `competitor_pulls` | `Record<string, BacklinkPull>` | Competitor pulls from `data/csv-normalise`. Omit or pass `{}` for target-only runs. |

## Output Contracts

```typescript
interface AhrefsLinkSignals {
  is_spam: boolean | null;
  domain_rating_source: number | null;
  url_rating_source: number | null;
  traffic: number | null;
  traffic_domain: number | null;
  link_type: string;
  rel_attributes: {
    nofollow: boolean;
    ugc: boolean;
    sponsored: boolean;
  };
  is_redirect: boolean;
}

interface LinkGradeFinding {
  detector_id: "ahrefs-spam-signals";
  link_id: string;
  grade: "clean" | "low" | "medium" | "high" | "critical" | "ungraded";
  scope: "target" | "competitor";
  competitor_slug?: string;
  rule_hits: {
    rule_id: string;
    citation_chain: string[];
    matched_signals: Partial<AhrefsLinkSignals>;
  }[];
  link_summary: {
    source_url: string;
    target_url: string;
    anchor_text: string;
    ahrefs_signals: AhrefsLinkSignals;
  };
  recommendation_seed: "preserve" | "monitor" | "consider-disavow" | "disavow-candidate";
}

interface LinkGradeSummary {
  scope: "target" | "competitor";
  competitor_slug?: string;
  total_links: number;
  by_grade: { clean: number; low: number; medium: number; high: number; critical: number; ungraded: number };
  by_link_type: { dofollow: number; nofollow: number; ugc: number; sponsored: number; redirect: number };
  is_spam_distribution: { true_count: number; false_count: number; null_count: number };
  url_rating_buckets: { bucket_0_10: number; bucket_10_30: number; bucket_30_50: number; bucket_50_70: number; bucket_70_100: number; null_count: number };
  domain_rating_buckets: { bucket_0_10: number; bucket_10_30: number; bucket_30_50: number; bucket_50_70: number; bucket_70_100: number; null_count: number };
  surface_observations: string[];
}
```

`spam_score_raw` is not part of `AhrefsLinkSignals`, `LinkGradeFinding`, or `link-grades.json` derivation.

## Citation Keys

Every emitted rule hit cites keys from `kit/ahrefs-signal-reference/INDEX.md`:

- `ahrefs-is-spam-field`
- `ahrefs-domain-rating`
- `ahrefs-url-rating`
- `ahrefs-traffic`
- `ahrefs-link-attributes`
- `google-link-attributes`
- `ahrefs-no-spam-score-note`

## Grading Rules

Evaluation is top-to-bottom, first-match-wins. Rule order is part of the contract.

1. `critical-is-spam-corroborated`
   - When: `is_spam === true` and any of `url_rating_source < 10`, `domain_rating_source < 10`, or `traffic !== null && traffic === 0`.
   - Grade: `critical`.
   - Citation chain: `ahrefs-is-spam-field`, `ahrefs-url-rating`, `ahrefs-domain-rating`, `ahrefs-traffic`.
   - Recommendation seed: `disavow-candidate`.

2. `high-is-spam-uncorroborated`
   - When: `is_spam === true`.
   - Grade: `high`.
   - Citation chain: `ahrefs-is-spam-field`.
   - Recommendation seed: `consider-disavow`.

3. `high-multi-weak-source-followed`
   - When: `is_spam !== true`, `rel_attributes.nofollow === false`, `url_rating_source < 10`, `domain_rating_source < 20`, and `traffic !== null && traffic < 50`.
   - Grade: `high`.
   - Citation chain: `ahrefs-url-rating`, `ahrefs-domain-rating`, `ahrefs-traffic`, `ahrefs-link-attributes`.
   - Recommendation seed: `consider-disavow`.

4. `medium-weak-source-followed`
   - When: `is_spam !== true`, `rel_attributes.nofollow === false`, and any of `url_rating_source < 15`, `domain_rating_source < 20`, or `traffic !== null && traffic === 0`.
   - Grade: `medium`.
   - Citation chain: `ahrefs-url-rating`, `ahrefs-domain-rating`, `ahrefs-traffic`.
   - Recommendation seed: `monitor`.

5. `low-sponsored-or-ugc-not-spam`
   - When: `is_spam !== true` and either `rel_attributes.sponsored === true` or `rel_attributes.ugc === true`.
   - Grade: `low`.
   - Citation chain: `ahrefs-link-attributes`, `google-link-attributes`.
   - Recommendation seed: `preserve`.

6. `low-modest-authority`
   - When: `is_spam !== true`, `domain_rating_source >= 15`, `domain_rating_source < 30`, and `url_rating_source >= 5`.
   - Grade: `low`.
   - Citation chain: `ahrefs-domain-rating`, `ahrefs-url-rating`.
   - Recommendation seed: `preserve`.

7. `clean-editorial-supported`
   - When: `is_spam !== true`, `rel_attributes.nofollow === false`, `rel_attributes.sponsored === false`, `rel_attributes.ugc === false`, `domain_rating_source >= 30`, and `traffic !== null && traffic >= 100`.
   - Grade: `clean`.
   - Citation chain: `ahrefs-is-spam-field`, `ahrefs-domain-rating`, `ahrefs-traffic`.
   - Recommendation seed: `preserve`.

8. `ungraded-missing-required-fields`
   - When: any of `is_spam === null`, `domain_rating_source === null`, `url_rating_source === null`, or a traffic-dependent rule would otherwise be the decisive rule but `traffic === null`.
   - Grade: `ungraded`.
   - Citation chain: `ahrefs-no-spam-score-note`.
   - Recommendation seed: `monitor`.

Default fallback: `low` with rule id `default-low-no-affirmative-quality-marker`, citation chain `ahrefs-no-spam-score-note`, and recommendation seed `preserve`.

## Worked Examples

| Input profile | Rule | Grade |
|---|---|---|
| `is_spam=true`, `url_rating_source=4`, `domain_rating_source=8`, `traffic=0` | `critical-is-spam-corroborated` | `critical` |
| `is_spam=true`, DR/UR/traffic above weak-source thresholds | `high-is-spam-uncorroborated` | `high` |
| followed link, `is_spam=false`, UR below 10, DR below 20, traffic below 50 | `high-multi-weak-source-followed` | `high` |
| followed link with one weak-source signal | `medium-weak-source-followed` | `medium` |
| sponsored or UGC link with `is_spam !== true` | `low-sponsored-or-ugc-not-spam` | `low` |
| DR 15-29 and UR at least 5 | `low-modest-authority` | `low` |
| followed editorial-looking link with DR at least 30 and traffic at least 100 | `clean-editorial-supported` | `clean` |
| missing `is_spam`, DR, UR, or required traffic after normalization | `ungraded-missing-required-fields` | `ungraded` |
| non-spam link that matches no affirmative clean or weak-source rule | `default-low-no-affirmative-quality-marker` | `low` |

## Procedure

1. Validate `backlink_pull`; otherwise HALT `MISSING_INPUT: backlink_pull`.
2. Load `kit/ahrefs-signal-reference/INDEX.md`; HALT `MISSING_CITATION_KEY` if any rule citation key is absent.
3. Evaluate `backlink_pull.links` with `scope: "target"`.
4. Evaluate each `competitor_pulls` entry with `scope: "competitor"` and `competitor_slug` set to its stable key.
5. Build `AhrefsLinkSignals` from normalized API-owned fields only.
6. Apply the grading rules exactly once per link in the documented order.
7. Emit one `LinkGradeFinding` per link and one `LinkGradeSummary` per scope.
8. Write `analysis/link-grades.json` with `{ findings, summaries }` sorted by `(scope, competitor_slug || "", grade, link_id)`.
9. Return `link_grade_findings` and `link_grade_summaries` to the caller.

## Summary Buckets

Use these bucket edges for `url_rating_buckets` and `domain_rating_buckets`:

- `bucket_0_10`: value >= 0 and value < 10
- `bucket_10_30`: value >= 10 and value < 30
- `bucket_30_50`: value >= 30 and value < 50
- `bucket_50_70`: value >= 50 and value < 70
- `bucket_70_100`: value >= 70 and value <= 100
- `null_count`: value is null

## Downstream Contract

[11] may read only target-scope `high` and `critical` findings into its candidate pool. Competitor findings never enter the disavow candidate pool. [11] still requires at least two distinct detectors before writing any disavow line, and [15] counts as only one detector regardless of how many grades it emits.

## Verification

After completion, verify:

- [ ] Citation keys resolve in `kit/ahrefs-signal-reference/INDEX.md`.
- [ ] The subroutine exists as `subroutines/analysis/ahrefs-spam-signals.md`, not a nested directory.
- [ ] Rule order is exactly the order documented above.
- [ ] `critical` requires `is_spam === true` plus weak-source corroboration.
- [ ] Single-signal `is_spam === true` emits `high`, not `critical`.
- [ ] Sponsored or UGC links with `is_spam !== true` emit `low`.
- [ ] Missing `is_spam`, DR, or UR emits `ungraded`.
- [ ] Missing competitor `traffic` emits `ungraded` when a traffic-dependent rule would otherwise decide the grade.
- [ ] Competitor findings retain `scope: "competitor"` and never enter [11]'s candidate-pool contract.
- [ ] No rule predicate reads `spam_score_raw` or any non-API enrichment field.

## HALT Conditions

- `HALT: MISSING_INPUT: backlink_pull` - Required target pull missing.
- `HALT: MISSING_CITATION_KEY: [key]` - A grading rule citation key is absent from `kit/ahrefs-signal-reference/INDEX.md`.
