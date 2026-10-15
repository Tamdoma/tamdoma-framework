---
name: "analysis/anchor-classification"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Invoke the rebuild entry to classify canonical backlink anchor summaries into the five audit buckets; classification runs in scripts/lib/pull-rebuild.ts.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/classification.csv"
    description: "Target bucket,count rows written by the rebuild entry."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/shares.json"
    description: "Referring-domain bucket, cluster, and brand shares for the target pull."
outputs:
  - key: "classified_anchors"
    type: "array"
    description: "ClassifiedAnchorSummaryRow values carried on each pull inside the RebuildResult."
---

# Subroutine: analysis/anchor-classification

## Purpose

Classify `BacklinkPull.anchors` into the public five-bucket taxonomy:

- `branded`
- `naked-url`
- `exact-match`
- `generic`
- `other-spam`

The classifier consumes the shared `libraries/free-text-stripping.md` rules as evidence. The canonical top-down evaluation order decides the bucket.

The agent does not classify by hand. Classification is code in `scripts/lib/pull-rebuild.ts`, invoked through the same rebuild entry as `data/csv-normalise`:

```text
bun .claude/skills/test-audit-backlink-portfolio/scripts/rebuild-analysis-inputs.ts --manifest <manifest_path>
```

The subroutine consumes the entry's stdout `RebuildResult`; every pull carries its `classified_anchors`. A refusal exits non-zero with `CODE: <path>` on stderr and is propagated.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest; `manifest.target_site_tokens` must be present. |

## Bucket Rules

| Bucket | Rule |
|---|---|
| `branded` | Anchor contains owned brand evidence from `brand_tokens`, including exact brand anchors and mixed brand-plus-service anchors. For a competitor pull the brand tokens are the competitor's real names imported into `manifest.competitor_brands` (see `phases/whole-skill-analysis`); with no imported entry the pull's `brand_tokens` is empty and no competitor anchor classifies branded. |
| `naked-url` | Anchor is a target-owned URL or bare domain form after URL/domain normalization. |
| `exact-match` | Anchor residual contains service-intent text from `service_tokens` after target-owned URL, domain, and brand signals are stripped. |
| `generic` | Anchor is a generic navigation phrase such as `click here`, `read more`, `this article`, or `website`. |
| `other-spam` | Anchor is explicitly spam-like or falls through every earlier bucket. |

`other_spam_kind` is required when `bucket === "other-spam"` and absent otherwise:

- `spam`: Explicit positive spam signal exists.
- `other`: No explicit spam signal exists; the row fell through every earlier bucket.

## Classification Order

Evaluate each anchor in this exact order:

1. Naked URL: target-owned URL or bare-domain forms resolve to `naked-url`.
2. Branded: target-owned brand evidence resolves to `branded`.
3. Generic: closed generic navigation phrases resolve to `generic`.
4. Exact match: service-intent residual after free-text stripping resolves to `exact-match`.
5. Explicit spam: positive spam evidence resolves to `other-spam` with `other_spam_kind: "spam"`.
6. Fallthrough: any remaining anchor resolves to `other-spam` with `other_spam_kind: "other"`.

The library residual is evidence, not a verdict. For example, `ServiceCo core service` resolves to `branded` by top-down brand-token evidence even though stripping the brand leaves a non-empty service residual.

## Spam Signal Set

The day-1 spam signal set is standalone:

- `AnchorSummaryRow.is_spam === true`
- anchor text containing explicit link-scheme terms such as `buy backlinks`, `rank fast`, or `seo links`
- anchor text containing off-topic toxic commercial terms such as `casino`, `crypto trading signals`, or `essay writing`
- anchor text containing explicit spam directory terms such as `spam directory`

[16] toxicity tiering applies the same free-text-stripping rules for toxic-tail classification. This subroutine keeps the five anchor buckets independent from [16]'s Tier 0/1/2/3 output.

## Output Shape

```typescript
interface ClassifiedAnchorSummaryRow extends AnchorSummaryRow {
  bucket: "branded" | "naked-url" | "exact-match" | "generic" | "other-spam";
  other_spam_kind?: "spam" | "other";
  confidence: "high" | "medium" | "low";
  evidence: string;
  free_text_residual: string;
  strip_evidence: Array<{
    kind: "url" | "domain" | "brand";
    token: string;
    matched_text: string;
  }>;
}
```

`other_spam_kind` is present only when `bucket === "other-spam"`.

## Free-Text Stripping Contract

Free-text stripping is module data inside `scripts/lib/pull-rebuild.ts` implementing `libraries/free-text-stripping.md`. For every anchor, the code applies those rules with:

- `anchor`
- the pull's `manifest.target_site_tokens.domain_tokens`
- the pull's `manifest.target_site_tokens.brand_tokens`

Branded, Generic, and Exact Match rules may use `free_text_residual` and `strip_evidence` as evidence. Bucket selection still follows the canonical classification order above.

## Confidence Emission

Confidence is audit-only metadata:

- `high`: direct URL/domain/brand/generic/service/spam match
- `medium`: service residual match after one target-owned strip operation
- `low`: fallthrough `other-spam` with `other_spam_kind: "other"`

Confidence must not change bucket selection.

## Evidence String Format

Emit short deterministic evidence strings:

```text
bucket=<bucket>;rule=<rule-id>;matched=<token-or-phrase>;residual=<free_text_residual>
```

Use stable `rule-id` values:

- `naked-url`
- `brand-token`
- `generic-phrase`
- `service-token`
- `spam-signal`
- `fallthrough-other`

Do not emit free-form prose.

## Procedure

1. Validate `manifest_path`; otherwise HALT `MISSING_INPUT: manifest_path`.
2. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/rebuild-analysis-inputs.ts --manifest <manifest_path>`.
3. The entry runs the classification pass over every pull in the rebuild per the contract above; `manifest.target_site_tokens` must be present or the run refuses.
4. Consume the entry's stdout `RebuildResult`; `classified_anchors` is attached to each pull.
5. Propagate any refusal (`CODE: <path>` on stderr, non-zero exit) unchanged.

## Outputs

Writes `seo/[site_slug]/backlink-pulls/[run_id]/classification.csv` (`bucket,count`; count = referring-domain count, snake_case bucket names) and `seo/[site_slug]/backlink-pulls/[run_id]/analysis/shares.json` (`{ schema_version: 1, refdomains_total, bucket_shares, cluster_shares, brand_share }`, all shares = referring-domain count / `refdomains_total`) for the target pull. Returns `classified_anchors` inside the `RebuildResult`; the classified rows are not persisted per-anchor to disk.

## Verification

After completion, verify:

- [ ] All five public buckets are documented and emitted exactly as `branded`, `naked-url`, `exact-match`, `generic`, and `other-spam`.
- [ ] `other_spam_kind` is required only for `other-spam` rows and uses only `spam` or `other`.
- [ ] Free-text stripping order remains URL, bare-domain, brand, whitespace, lowercase.
- [ ] `ServiceCo core service` resolves to `branded`, not `exact-match`.
- [ ] Fallthrough rows resolve to `other-spam` with `other_spam_kind: "other"`.
- [ ] Target `classification.csv` and `analysis/shares.json` are written at the run path; no competitor files are written.

## Refusal Conditions

The entry exits non-zero with `CODE: <path>` on stderr and writes no outputs. Codes:

- `MISSING_INPUT: manifest_path` - Required input missing.
- `MISSING_TARGET_SITE_TOKENS` - `manifest.target_site_tokens` missing.
- Every refusal documented in `data/csv-normalise` propagates unchanged from the same entry.
