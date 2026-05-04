---
name: "analysis/disavow-tail-build"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Build per-run, TLD-review, and cumulative disavow text artifacts from
  patent-grounded toxicity rows plus normalized augmenter findings.
inputs:
  required:
    - key: "run_root"
      type: "path"
      description: "Path shaped as seo/<site-slug>/backlink-pulls/<timestamp>/."
    - key: "manifest_path"
      type: "path"
      description: "Run manifest containing site_slug and disavow_justification."
    - key: "toxic_links_csv"
      type: "path"
      description: "Detector [16] raw/toxic-links.csv."
    - key: "link_grade_findings"
      type: "LinkGradeFinding[]"
      description: "Detector [15] normalized link-grade findings."
    - key: "patent_findings"
      type: "PatentFinding[]"
      description: "Detector [08] findings from analysis/patent-source-topicality."
  optional:
    - key: "prior_disavow"
      type: "path"
      description: "Explicit prior disavow file to validate and use instead of discovery."
outputs_written:
  - path: "seo/<site-slug>/backlink-pulls/<timestamp>/disavow.txt"
    type: "text/plain"
  - path: "seo/<site-slug>/backlink-pulls/<timestamp>/disavow-tld-aggressive.txt"
    type: "text/plain"
  - path: "seo/<site-slug>/backlink-pulls/<timestamp>/disavow-cumulative.txt"
    type: "text/plain"
  - path: "[manifest_path]"
    description: "Manifest updated with disavow_summary."
outputs:
  - key: "disavow_summary"
    type: "object"
    description: "manifest.disavow_summary value."
---

# Subroutine: analysis/disavow-tail-build

## Purpose

Write three reviewer-facing disavow artifacts at the raw run path:

- `disavow.txt`: this-run domain and URL candidates only.
- `disavow-tld-aggressive.txt`: reviewer-only TLD-collapse candidates.
- `disavow-cumulative.txt`: prior submitted entries plus this run's domain and URL candidates.

All three files stay in `seo/<site-slug>/backlink-pulls/<timestamp>/`. They are never promoted to the shared deliverables pack.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `run_root` | path | Existing run folder shaped as `seo/<site-slug>/backlink-pulls/<timestamp>/`. |
| `manifest_path` | path | Run manifest containing `site_slug`, `timestamp`, and `disavow_justification`. |
| `toxic_links_csv` | path | Detector [16] `raw/toxic-links.csv`. |
| `link_grade_findings` | `LinkGradeFinding[]` | Detector [15] normalized findings. |
| `patent_findings` | `PatentFinding[]` | Detector [08] findings from `analysis/patent-source-topicality`. |

Optional input:

| Input | Type | Description |
|---|---|---|
| `prior_disavow` | path | Explicit prior file. When supplied, validate it under the same line-form rules and record it in `manifest.disavow_summary.prior_disavow_source`. |

## Runtime Kit

Read `.claude/skills/test-audit-backlink-portfolio/kit/disavow-rules/rules-adopted.yaml`.

The YAML file is the machine contract. If the file is missing, HALT `rules-not-found`. If it does not parse or required fields are missing, HALT `rules-yaml-malformed`.

## Candidate Shape

```typescript
interface DisavowCandidate {
  entry_type: "domain" | "url" | "tld";
  entry: string;
  source_ids: string[];
  rule_ids: string[];
  detector_ids: ("toxicity-tiering" | "ahrefs-spam-signals" | "patent-source-topicality")[];
  provenance: {
    detector_id: "toxicity-tiering" | "ahrefs-spam-signals" | "patent-source-topicality";
    source_ids: string[];
    rule_ids: string[];
    source_scope: "target";
  }[];
  confidence: "candidate-only" | "corroborated" | "reviewer-only";
  section: "consensus" | "single-detector" | "tld";
  withheld_reason?: "single-detector" | "sponsored-ugc-needs-tier-2-3-or-topicality";
}
```

## Build Order

1. Define `DisavowCandidate`.
2. Implement the single formatter.
3. Read the YAML rule kit.
4. Build target-scope detector observations from [16], [15], and [08].
5. Collapse observations by root domain while preserving each detector's identity and source provenance.
6. Split the collapsed pool into corroborated candidates and single-detector withheld candidates.
7. Apply the sponsored/UGC stricter corroboration rule.
8. Render pass 1: `disavow.txt`.
9. Render pass 2: `disavow-tld-aggressive.txt`.
10. Render pass 3: `disavow-cumulative.txt`.
11. Write `manifest.disavow_summary`.

Render passes must only filter, sort, and map existing `DisavowCandidate[]` values through the single formatter. They must not implement independent line construction.

## Formatter Contract

The single formatter owns:

- lowercase host normalization
- protocol stripping for domain entries
- URL fragment stripping
- URL path preservation
- selected query preservation
- root-domain fallback for known two-level suffixes: `co.uk`, `co.za`, `com.au`, `com.br`, `com.mx`, `co.in`
- dedup key computation as `(entry_type, normalized_host_or_url)`
- rendered-line preservation for cumulative prior lines
- line-form validation: blank, `#` comment, `domain:<host>`, or bare URL
- per-URL length limit of 2,048 characters
- total line limit of 100,000, including comments, headers, banners, and blank lines
- total size limit of 2 MB, including comments, headers, banners, and blank lines

Do not silently truncate cumulative output. If a limit is exceeded, HALT with the matching named failure mode.

## Candidate Rules

### Detector [16]

Read `raw/toxic-links.csv`.

- Target-scope Tier 1, Tier 2, and Tier 3 rows enter the candidate pool as `detector_id: "toxicity-tiering"`.
- Tier 0 rows do not enter the candidate pool.
- No [16] row writes a disavow line by itself, including Tier 3.
- Tier 1, Tier 2, and Tier 3 rows become renderable only after the same root domain has at least one second detector from [15] or [08].
- Preserve the tier, reason, source URL, target URL, and citation keys in the candidate provenance.

### Detector [15]

Read normalized `LinkGradeFinding[]`.

1. Read only target-scope findings where `detector_id == "ahrefs-spam-signals"`.
2. Select `grade == "high"` and `grade == "critical"`.
3. Exclude every competitor-scope [15] finding from the candidate pool.
4. Carry `rule_hits[].citation_chain` into `source_ids`.
5. Carry the grade, source URL, target URL, `link_summary.link_type`, and matched signals into provenance.
6. Add domain candidates as `detector_id: "ahrefs-spam-signals"`.

[11] consumes the normalized finding shape and does not name vendor-native fields.

Sponsored and UGC findings are not blanket-dropped. They remain candidates, but when `link_summary.link_type` is `sponsored` or `ugc` and the matched [15] signal does not include `is_spam === true`, the candidate may render only when one same-root corroborating detector is either:

- [16] Tier 2 or Tier 3, or
- [08] patent-source-topicality.

If the only second detector is [16] Tier 1, keep the sponsored/UGC row in the single-detector review pool with `withheld_reason: "sponsored-ugc-needs-tier-2-3-or-topicality"`.

### Detector [08]

Read `PatentFinding[]` from `analysis/patent-source-topicality`.

- Select only `detector_id == "patent-source-topicality"`.
- Add target-scope source-topicality findings to the candidate pool as `detector_id: "patent-source-topicality"`.
- Do not render source-topicality alone.
- Carry `citation_keys` into `source_ids`.

### Consensus Gate

Group domain and URL candidates by normalized root domain after all detector observations are built.

- Render a candidate in `disavow.txt` and `disavow-cumulative.txt` only when the root domain has at least two distinct detector families among [16], [15], and [08].
- Count [15] as one detector regardless of how many high or critical findings it emits on the same root.
- Keep single-detector findings in `manifest.disavow_summary.single_detector_candidates` for team-report review.
- Render the withheld note `No corroborating [16] or [08] signal - disavow withheld.` for [15]-only candidates consumed by [12].
- Every rendered disavow line must retain merged detector identity and source provenance from at least two detectors.
- No competitor-scope [15] finding may appear in either the rendered disavow files or `single_detector_candidates`.

## TLD Review File

Build TLD candidates when all conditions hold:

- at least five corroborated toxic candidates share a TLD
- toxic share is at least 95 percent against the full backlinks export
- the YAML kit has `conditional_rules.tld_collapse.adopted: true`

Use the pinned token template from YAML: `domain:{tld_without_dot}`.

`disavow-tld-aggressive.txt` must start with a reviewer-only warning. TLD candidates must not appear in `disavow.txt` or `disavow-cumulative.txt`.

## Prior Disavow Resolution

If `prior_disavow` is supplied:

1. Verify it exists and is readable.
2. Verify size is at most 2 MB.
3. Validate every line under the GSC line-form rules.
4. Use it as the prior source.
5. Record the supplied path in `manifest.disavow_summary.prior_disavow_source`.

If `prior_disavow` is absent:

1. Enumerate `seo/<site-slug>/backlink-pulls/*/`.
2. Exclude the current `run_root`.
3. Parse folder names as ISO-8601 timestamps.
4. Ignore unparseable folder names.
5. Sort parsed timestamps descending.
6. Pick the first folder with readable `disavow.txt`.
7. If two folders parse to the same timestamp, HALT `prior-run-ambiguous`.
8. If no prior source exists, emit a baseline cumulative file.

The constructed prior source is always a raw-run path under `backlink-pulls/`. It never reads from `.spec/shared/deliverables/`.

## Output Rendering

### `disavow.txt`

- Includes only `entry_type` values `domain` and `url`.
- Groups by `section`.
- Uses this-run candidates only.

### `disavow-tld-aggressive.txt`

- Includes only `entry_type == "tld"`.
- Suppresses per-domain lines on collapsed TLDs inside this file.
- Starts with a reviewer-only banner.

### `disavow-cumulative.txt`

- Includes only `entry_type` values `domain` and `url`.
- Unions prior lines with this-run lines.
- Dedups by normalized key.
- Preserves the first-seen rendered line.
- Sorts by section, then alphabetically.
- States prior count, new count, and final count in the header.

## Justification Banner

Read `manifest.disavow_justification.status`.

When status is not `justified`, prepend a caveat banner to all three files. The banner must remain present. If the banner pushes a file over the line or byte limit, HALT with the matching cumulative or per-file limit failure.

## Manifest Summary

Write `manifest.disavow_summary`:

```typescript
interface DisavowSummary {
  per_domain_count: number;
  url_count: number;
  tld_aggressive_count: number;
  cumulative_count: number;
  disavow_paths: {
    per_domain: string;
    tld_aggressive: string;
    cumulative: string;
  };
  source_breakdown: {
    tier_1: number;
    tier_2: number;
    tier_3: number;
    link_grade_high: number;
    link_grade_critical: number;
    topicality: number;
  };
  detector_breakdown: {
    toxicity_tiering: number;
    ahrefs_spam_signals: number;
    patent_source_topicality: number;
  };
  rendered_candidates: DisavowCandidate[];
  single_detector_candidates: DisavowCandidate[];
  justification_status: "justified" | "unjustified-with-override" | "unevaluated";
  tld_syntax_status: "pinned-domain-abc" | "reviewer-only-fallback";
  prior_disavow_source: string | "baseline";
}
```

If a future kit adopts `per_url_on_isolated_page`, add its source-breakdown field in the same change as the kit update.

## HALT Conditions

- `HALT: rules-not-found`
- `HALT: rules-yaml-malformed`
- `HALT: prior-disavow-not-found-and-not-baseline`
- `HALT: prior-disavow-malformed`
- `HALT: prior-run-ambiguous`
- `HALT: cumulative-line-limit-exceeded`
- `HALT: cumulative-file-size-exceeded`
- `HALT: per-url-line-length-exceeded`

Non-blocking condition:

- `WARN: tld-syntax-unresolved`

## Verification

After completion, verify:

- [ ] `disavow.txt`, `disavow-tld-aggressive.txt`, and `disavow-cumulative.txt` are written under `seo/<site-slug>/backlink-pulls/<timestamp>/`.
- [ ] Tier 1, Tier 2, and Tier 3 enter the candidate pool but never render without a second detector.
- [ ] [15] target-scope `high` and `critical` findings enter the candidate pool.
- [ ] Competitor-scope [15] findings never enter the candidate pool.
- [ ] Sponsored and UGC findings use the stricter corroboration rule instead of a blanket drop.
- [ ] Source-topicality findings require same-root-domain corroboration before rendering.
- [ ] Every rendered `disavow.txt` and `disavow-cumulative.txt` line carries at least two distinct detector provenance entries.
- [ ] `manifest.disavow_summary.rendered_candidates` persists the provenance for every rendered line.
- [ ] Single-detector candidates are preserved for report review and are not written to `disavow.txt`.
- [ ] TLD candidates appear only in `disavow-tld-aggressive.txt`.
- [ ] First-run cumulative output uses a baseline header.
- [ ] Explicit `prior_disavow` input is validated and recorded.
- [ ] Prior-run discovery ignores unparseable folders and blocks on tied timestamps.
- [ ] Cumulative prior lines preserve first-seen rendered text after dedup.
- [ ] Comments, headers, banners, and blank lines count against line and byte limits.
- [ ] Justification banner appears on all three files when status is not `justified`.
- [ ] No read path uses `.spec/shared/deliverables/`.
