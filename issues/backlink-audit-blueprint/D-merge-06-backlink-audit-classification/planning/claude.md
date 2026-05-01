# Position

Classification looks deceptively easy. Five buckets, a vocabulary list, done. It is not. The hard part is the order of rule evaluation, the spam heuristic, and the extension-hook shape — and the Buffalo run got the right answer for those questions by hand and never wrote them down. This sub-issue's job is to write them down so the next vertical (plumbing, dentistry, HVAC) doesn't require another hand pass.

I take three positions:

1. **Classification order is part of the contract.** The seed lists five buckets but doesn't spell out evaluation order. Anchor "Pest Pro pest control" can plausibly fit Branded (matches "Pest Pro") and Exact Match (matches "pest control"). The right answer is Branded, because Branded is more specific to the target's known identity and Exact Match is a residual category. Without an explicit order, every reimplementation will pick a different default. Recommend documenting: Naked URL → Branded → Spam → Generic → Exact Match → fallback Other/Spam.

2. **Spam is a heuristic with documented signals, not a vocabulary list.** A vocabulary list of "spam terms" ages badly. The heuristic — foreign-language anchors on an English-domain target, high-density adult/gambling/pharma terms unrelated to vertical, anchors from referring_domains with sub-15 DR and high-volume identical anchor text — is more durable. The signals are documented in the subroutine so a maintainer can audit why an anchor was flagged spam.

3. **Per-target manifest extends the cluster set, never replaces it.** A plumbing audit needs `pipe`, `drain`, `water heater` clusters added; the pest-control defaults stay (because they'll all be empty for a plumbing target — that's fine). The merge semantics are additive. If a maintainer wants to remove default clusters for a vertical where they pollute results, that's a separate seed.

4. **Free-text stripping is a shared library at `libraries/free-text-stripping/`, not embedded regex inside the classifier.** `anchor-classification` needs to strip URL/domain/brand fragments to disambiguate Branded from Exact Match (e.g. "Visit pestpro.com for pest control" should resolve to Branded, not Exact Match on "pest control"). [16]'s toxicity tiering needs the SAME algorithm to disambiguate Tier 1 (exact-match-after-strip) from Tier 2 (programmatic concatenation patterns). If both subroutines re-implement the regex, drift is silent and impossible to debug. The library is the single source of truth; both consumers invoke it.

The traps on this sub-issue:

- Confidence flags become threshold prescriptions. The seed is clear: no percentage-target prescriptions in deliverables. So `bucket_confidence` is for audit only — it never feeds into a "your low-confidence anchors are X% of total" finding in either report. Internal-team report can show low-confidence audit, client report does not.
- Free-text stripping order is load-bearing. The methodology specifies URL → bare-domain → brand, in that exact order, with whitespace collapse and lowercase normalisation as a final pass. Reversing the order means the brand regex chews up half a URL before the URL regex sees it. The library encodes the order; the classifier consumes the library; neither re-implements.

# Recommended Direction

**Classification rules** (precise enough to implement, audit-friendly):

```yaml
classifier_rules:
  - id: naked-url
    pattern_kind: regex
    patterns:
      - "^https?://(www\\.)?{target_domain}/?.*$"
      - "^(www\\.)?{target_domain}/?.*$"
      - "^{target_domain}$"
    confidence: high

  - id: branded
    pattern_kind: substring-set
    inputs:
      - target_brand_normalised   # from manifest
      - target_brand_variants     # known variants
    matcher: case-insensitive substring; reject if anchor is exactly a Naked URL form
    confidence: high if exact-brand-match, medium if brand-plus-trailing-words

  - id: spam
    pattern_kind: heuristic-bundle
    signals:
      - foreign_language_on_english_target  # detect by char-set + dictionary heuristic
      - adult_gambling_pharma_terms_unrelated_to_vertical
      - referring_domain_DR_lt_15 AND identical_anchor_count_gt_5
      - gibberish_anchor (entropy heuristic)
    confidence: high if 2+ signals, medium if 1

  - id: generic
    pattern_kind: substring-set
    patterns: [click here, read more, here, this article, this site, website, link, more, learn more]
    confidence: high

  - id: exact-match
    pattern_kind: cluster-keyword-membership
    inputs:
      - resolved_cluster_set  # default + per-target extensions
    matcher: anchor contains any cluster keyword token (case-insensitive)
    confidence: high if entire anchor is one cluster keyword, medium if anchor contains keyword plus modifiers

  - id: fallback
    pattern_kind: residual
    bucket: other-spam
    confidence: low
```

**Output shape:**

```typescript
interface ClassifiedAnchor {
  ...AnchorRow;
  bucket: "branded" | "naked-url" | "exact-match" | "generic" | "other-spam";
  bucket_confidence: "high" | "medium" | "low";
  bucket_evidence: string;
  cluster_id?: string;     // present only for exact-match bucket
}
```

**Cluster keyword extension shape** (in skill config or per-target manifest):

```yaml
# Default set lives in the subroutine
default_clusters:
  pest-control: [pest control, pest, pests]
  exterminator: [exterminator, extermination, exterminate]
  ...

# Per-target manifest can add (additive merge)
per_target:
  clusters:
    plumbing-pipe: [pipe, piping]
    plumbing-drain: [drain, drainage, clogged drain]
    water-heater: [water heater, hot water tank]
```

**Free-text-stripping library** (`libraries/free-text-stripping/LIBRARY.md`):

```yaml
library_id: libraries/free-text-stripping
purpose: |
  Canonical implementation of the methodology's anchor-stripping algorithm.
  Used by [06] anchor-classification (branded-vs-exact-match disambiguation)
  and by [16] analysis/toxicity-tiering (tier-1-vs-tier-2 disambiguation).
  Single source of truth; no duplicate regex anywhere in the framework.

inputs:
  - anchor_text: string
  - target_site_tokens.domain_tokens: string[]
  - target_site_tokens.brand_tokens: string[]

algorithm_order:        # ORDER IS LOAD-BEARING
  step_1_url_strip:
    - regex: "https?://[^\\s]+|www\\.[^\\s]+"
    - replaces with single space
  step_2_bare_domain_strip:
    - for each token in domain_tokens:
        - regex: "\\b{token}\\.[a-z]{2,}(/[^\\s]*)?\\b"
    - replaces with single space
  step_3_brand_strip:
    - for each token in brand_tokens:
        - regex: "\\b{token}\\b" (case-insensitive)
    - replaces with single space
  step_4_whitespace_collapse:
    - regex: "\\s+"
    - replaces with single space
  step_5_lowercase:
    - normalisation pass

outputs:
  - free_text_residual: string   # what remains after all five passes
  - strip_evidence: string[]     # which passes fired, for audit
```

Order is non-negotiable. Full URLs must be stripped before bare domains (otherwise the bare-domain regex matches the host inside a URL and corrupts the residual). Bare domains must be stripped before brand variants (otherwise a brand token inside a host gets eaten before the URL regex sees it). The library's contract enforces the order; tests assert it.

The library reads `target_site_tokens.domain_tokens` and `target_site_tokens.brand_tokens` from the per-target manifest authored by [04]'s `target-resolution`. An empty tokens block produces a degenerate residual (only URL stripping fires) — but [04] blocks the phase on empty tokens, so this case is unreachable in practice; the library still handles it gracefully for unit tests.

**Subroutine relationship:**

`anchor-classification` runs first against the full `BacklinkPull.anchors` array. Its `branded` and `exact-match` rules invoke `libraries/free-text-stripping/` to compute `free_text_residual`; an empty residual is strong evidence for Branded, a non-empty residual containing cluster keywords is Exact Match. Its output is the input to `anchor-cluster-keywords`, which only operates on anchors where `bucket == "exact-match"`. Other buckets pass through unchanged.

[16]'s `analysis/toxicity-tiering` consumes the SAME `libraries/free-text-stripping/` library — not its own copy. This is the contract that prevents drift: both subroutines call the library, the library is the single source of truth, and a regex change requires changing one place.

# Risks

- **Brand variant gap.** If the manifest does not declare brand variants ("PestPro", "Pest Pro", "Pest Pro Inc."), the Branded bucket undercounts and Exact Match overcounts. Mitigation: `target-resolution` in [04] should optionally accept a brand-variants list; the classifier defaults to a normalised version of the target domain's slug if none provided.

- **Spam heuristic false positives.** A legitimate non-English link on a multilingual site gets flagged spam. Mitigation: the heuristic requires 2+ signals for high confidence, 1 for medium. A single foreign-language signal alone gets medium-confidence Spam, which is then visible to the analyst in the team report; the analyst can override per-run.

- **Cluster keyword overlap.** "Bed bug treatment" matches both `bed-bug` and possibly an extension cluster. Recommend first-match-wins on cluster set, ordered by specificity (longer keyword tokens before shorter).

- **Confidence flag misuse.** A maintainer treats `bucket_confidence: low` as "this should be excluded" rather than "audit me." Mitigation: subroutine documentation explicitly says confidence is for audit, never for filtering downstream. Reports must not show "high confidence only" subsets.

- **Pest-control bias in defaults.** The default cluster set is pest-control. For a non-pest-control target, every default cluster is empty — but the audit log might still show "0 anchors in `bed-bug` cluster" which clutters reports. Mitigation: the reporter ([12]) should suppress empty default clusters when the target's per-target manifest declares its own non-empty cluster set; that's a [12]-side concern, not [06]'s problem.

- **Buffalo Python script regression.** If the new subroutine produces a different bucket distribution than the Buffalo report shows, either the subroutine is wrong or the Buffalo report was wrong. Mitigation: run the subroutine against the Buffalo export as a sanity check; if results diverge significantly, document why and decide which is correct before locking the subroutine.

- **Library drift via copy-paste.** A future implementer copies the regex out of `libraries/free-text-stripping/` into `anchor-classification` "for clarity" or "for performance." Drift becomes inevitable and silent — `anchor-classification` and [16]'s `toxicity-tiering` would then disagree on what's a Branded anchor versus a Tier-1 exact-match anchor. Mitigation: the library is a hard import, not a documentation reference. Both `anchor-classification` and [16]'s `toxicity-tiering` invoke the library; neither re-implements. Code review catches local regex definitions in either subroutine.

- **Empty `target_site_tokens` reaches the classifier.** If [04]'s block-on-empty contract is bypassed, the library produces a residual where only URL stripping fired, and Branded becomes uncomputable. Mitigation: the contract is double-checked — [04]'s `target-resolution` blocks the phase on empty tokens, AND `anchor-classification` reads the tokens block at start and emits a structured failure if it's empty (defence in depth, not silent degradation).

# Simpler Alternative

Hard-code pest-control vocabulary, defer extensibility to a future seed. Rejected because the seed names extension hooks explicitly. Hardcoding here would force every other vertical's audit to fork the subroutine, which violates the "blueprints carry workflows" promise.

A second simpler alternative: drop the confidence flag entirely. Rejected because the team report needs an audit trail for anchors that were close to two buckets; without confidence, the team analyst can't quickly see what to spot-check.

# Checklist

**Reference acquisition**
- [ ] Read `.spec/workspaces/seo/logs/anchor_analysis.py` for existing rule shape.
- [ ] Read Buffalo report's bucket distribution as a sanity check target.
- [ ] Capture brand-variants pattern: how the target's domain becomes a brand-variants set absent explicit input.

**Free-text-stripping library**
- [ ] `libraries/free-text-stripping/LIBRARY.md` — algorithm contract, regex order (URL → bare-domain → brand → whitespace → lowercase), inputs (anchor + `target_site_tokens.domain_tokens` + `target_site_tokens.brand_tokens`), outputs (`free_text_residual` + `strip_evidence`).
- [ ] Library is invoked by `anchor-classification` (this sub-issue) and by [16]'s `analysis/toxicity-tiering`. Neither re-implements the regex; both import the library.
- [ ] Tests assert order: full URL stripped before bare domain before brand variant. Reversing order produces wrong residuals — test catches regression.
- [ ] Tests assert empty-tokens handling: library still produces a residual (only URL stripping fires); classifier handles this case via [04]'s block-on-empty contract.
- [ ] Cross-reference to [16]: [16]'s plan must explicitly bind to this library, not re-define the regex.

**Classification subroutine**
- [ ] `subroutines/analysis/anchor-classification/SUBROUTINE.md` — bucket rules, classification order (Naked URL → Branded → Spam → Generic → Exact Match → Other/Spam), confidence-emission contract.
- [ ] `branded` and `exact-match` rules invoke `libraries/free-text-stripping/`; empty residual → Branded, residual containing cluster keywords → Exact Match.
- [ ] Spam heuristic documented with the four signals.
- [ ] Output shape preserves full AnchorRow plus bucket fields.

**Cluster subroutine**
- [ ] `subroutines/analysis/anchor-cluster-keywords/SUBROUTINE.md` — default keyword set encoded, extension-hook merge semantics documented.
- [ ] Cluster keyword overlap resolved by first-match-wins, ordered by specificity.
- [ ] Output adds `cluster_id` only on Exact Match anchors.

**Registration**
- [ ] Run `meta-update-skill-subroutines` to register both subroutines.

**Verification**
- [ ] Run against `kit/fixtures/canonical-pull/`. Bucket distribution matches seeded composition.
- [ ] Spam is reported separately. No fold into Other.
- [ ] Cluster IDs assigned only to Exact Match anchors.
- [ ] Per-target manifest extension test with a synthetic plumbing-vertical extension; new clusters appear without removing defaults.
- [ ] Brand-variant fallback (no explicit variants in manifest) produces sensible Branded matches against a target slug.
- [ ] Confidence flag emits but is documented as audit-only.
- [ ] Sanity check: run against Buffalo export, compare bucket distribution to Buffalo report. Document any divergence.

**Sign-off prerequisites**
- [ ] Both consultants agree the bucket rules, classification order, spam heuristic, and extension-hook shape.
- [ ] User approves before I-draft.

## Rebuttal Addendum

Pending Codex's independent position.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering. Adopt `libraries/free-text-stripping/` as a shared library inside [06]. The position above is consistent: `anchor-classification` already needs free-text stripping for branded-vs-exact-match disambiguation. Externalising the algorithm into a library (rather than embedding it inside the classifier) is the right shape because [16]'s tiering needs the same algorithm and regex drift between two implementations would be impossible to debug. The library encodes the methodology's regex order: URL → bare-domain → brand, then whitespace collapse and lowercase. Order matters — full URLs stripped before bare domains before brand variants, otherwise the brand regex would chew up half a URL. Inputs come from the per-target manifest's `target_site_tokens` block authored by [04]'s `target-resolution`.
- 2026-04-29: Body propagated per QA audit. Position carries four numbered points (added library-externalisation as #4); Recommended Direction has a full `libraries/free-text-stripping/LIBRARY.md` contract block (algorithm order non-negotiable, inputs/outputs documented) and an updated Subroutine relationship section that names library consumption from both `anchor-classification` and [16]'s `analysis/toxicity-tiering`; Risks added library-drift-via-copy-paste and empty-tokens-reaches-classifier; Checklist gained a Free-text-stripping library workstream with order-assertion and empty-tokens tests, plus cross-reference to [16].
