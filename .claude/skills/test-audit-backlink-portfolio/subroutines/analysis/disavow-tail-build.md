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
      description: "PRIMARY [16] raw/toxic-links.csv."
    - key: "link_grade_findings"
      type: "LinkGradeFinding[]"
      description: "AUGMENTER A normalized link-grade findings from [15]."
    - key: "patent_findings"
      type: "PatentFinding[]"
      description: "AUGMENTER B findings from analysis/patent-source-topicality."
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
| `toxic_links_csv` | path | PRIMARY [16] `raw/toxic-links.csv`. |
| `link_grade_findings` | `LinkGradeFinding[]` | AUGMENTER A normalized findings from [15]. |
| `patent_findings` | `PatentFinding[]` | AUGMENTER B findings from `analysis/patent-source-topicality`. |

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
  confidence: "primary" | "corroborated" | "reviewer-only";
  section: "tier" | "link-grade" | "topicality" | "tld";
}
```

## Build Order

1. Define `DisavowCandidate`.
2. Implement the single formatter.
3. Read the YAML rule kit.
4. Build candidates from PRIMARY [16].
5. Add AUGMENTER A candidates after sponsored/UGC filtering.
6. Add AUGMENTER B candidates only with same-root-domain corroboration.
7. Render pass 1: `disavow.txt`.
8. Render pass 2: `disavow-tld-aggressive.txt`.
9. Render pass 3: `disavow-cumulative.txt`.
10. Write `manifest.disavow_summary`.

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

### PRIMARY [16]

Read `raw/toxic-links.csv`.

- Tier 3 rows emit domain candidates without additional corroboration.
- Tier 1 and Tier 2 rows require either:
  - at least three same-pattern rows on the same root domain, or
  - a same-domain critical link-grade finding.
- Tier 0 rows do not emit.

### AUGMENTER A [15]

Read normalized `LinkGradeFinding[]`.

1. Drop sponsored and UGC findings before candidate construction.
2. Select only `grade == "critical"`.
3. Carry `rule_hits[].citation_chain` into `source_ids`.
4. Emit domain candidates.

[11] consumes the normalized finding shape and does not name vendor-native fields.

### AUGMENTER B [08]

Read `PatentFinding[]` from `analysis/patent-source-topicality`.

- Select only `detector_id == "patent-source-topicality"`.
- Emit only when the same root domain already has PRIMARY or AUGMENTER A corroboration.
- Carry `citation_keys` into `source_ids`.

## TLD Review File

Build TLD candidates when all conditions hold:

- at least five toxic candidates share a TLD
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
    link_grade_critical: number;
    topicality_corroborated: number;
  };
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
- [ ] Tier 3 emits without additional corroboration.
- [ ] Tier 1 and Tier 2 require corroboration.
- [ ] Sponsored and UGC findings are dropped before candidates are built.
- [ ] Source-topicality findings require same-root-domain corroboration.
- [ ] TLD candidates appear only in `disavow-tld-aggressive.txt`.
- [ ] First-run cumulative output uses a baseline header.
- [ ] Explicit `prior_disavow` input is validated and recorded.
- [ ] Prior-run discovery ignores unparseable folders and blocks on tied timestamps.
- [ ] Cumulative prior lines preserve first-seen rendered text after dedup.
- [ ] Comments, headers, banners, and blank lines count against line and byte limits.
- [ ] Justification banner appears on all three files when status is not `justified`.
- [ ] No read path uses `.spec/shared/deliverables/`.
