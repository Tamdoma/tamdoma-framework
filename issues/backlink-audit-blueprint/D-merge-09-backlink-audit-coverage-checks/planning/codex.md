# Position

Proceed with this sub-issue, but tighten the planning contract before approval. The requested shape is right: one analysis subroutine should turn exact-match service clusters into service-page coverage observations, and one validation subroutine should prove that `patent-surge-detection` actually ran on temporal `first_seen` data. The plan should not advance until the source contracts are explicit enough that implementation can verify them without inventing behavior.

The largest planning gap is the assumed technical SEO service-page inventory. The current technical SEO consumer contract documents a promoted pack with `findings.json` and `remediation-plan.md`; it does not guarantee a dedicated `service-page-inventory.json` or equivalent structured service-page list. That does not invalidate the intended source ordering, but it means `technical-seo-audit` must be treated as an optional URL evidence source rather than a guaranteed inventory provider. The coverage subroutine should use the technical SEO deliverable only when it can extract a concrete URL inventory with enough page signals to match service tokens. If that shape is absent, it should move to the already-approved sitemap fallback.

The second planning gap is the temporal sanity dependency on [08]. The [08] `PatentFinding` shape currently describes `evidence.metrics` as `Record<string, number>`, but this issue requires date fields and an array: `window_start`, `window_end`, and `daily_counts`. The contract back-edit to [08] therefore is not only "emit a trace finding when no surge is detected"; it must also widen or specialize the surge detector metrics shape so those temporal fields are legal and required for `detector_id == "patent-surge-detection"`.

The third gap is observability of "coverage unavailable." The current `CoverageFinding` shape has no field for `source_used`, `coverage_status`, or an unavailable reason, even though the plan says to emit an info finding when neither source can support coverage analysis. That unavailable state should be structured, not hidden inside `recommendation_seed`.

# Recommended Direction

Keep the two-subroutine design and approve it with these contract refinements:

1. Add `analysis/service-page-coverage` under `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md`.
2. Add `validation/temporal-distribution-sanity` under `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/temporal-distribution-sanity.md`.
3. Register both in `.claude/skills/test-audit-backlink-portfolio/SKILL.md` through the existing `meta-update-skill-subroutines` path.
4. Define the technical SEO source as "usable only when the promoted technical SEO pack exposes a concrete URL inventory or equivalent URL-scoped page evidence." If not usable, use sitemap fallback. Do not change `technical-seo-audit` in this sub-issue.
5. Extend `CoverageFinding` with structured source and status fields:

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

6. Emit structured coverage observations for every exact-match cluster so later diff work can compare coverage state over time. The renderer should only turn `zero` and `one` states into recommendation prose.
7. Keep the severity rule from the plan, but bind it to `coverage_status`: zero coverage with more than 10 anchors is high, one coverage with more than 10 anchors is medium, lower-volume zero or one coverage is low, covered is info, unavailable is info.
8. Back-edit [08]'s surge detector contract so every `patent-surge-detection` finding, including the clean-baseline trace, carries a required temporal metrics object:

```typescript
interface SurgeTemporalMetrics {
  window_start: string;
  window_end: string;
  daily_counts: number[];
  input_row_count: number;
  first_seen_row_count: number;
}
```

9. Make the sanity validator fail when the surge trace is missing, when the temporal metrics are missing, when `daily_counts` is empty, or when `first_seen_row_count > 0` and `daily_counts` proves no `first_seen` values were counted. This catches skipped or miswired surge execution without falsely treating a genuinely empty input set as proof of a skipped detector.

# Risks

- The technical SEO pack may not contain enough structured page inventory data to support service-page matching. The implementation plan must require a direct read of the current promoted pack shape before coding the primary source path.
- If [08]'s metrics contract is not adjusted, `temporal-distribution-sanity` will either depend on illegal fields or force ad hoc metric parsing later.
- If only zero and one coverage findings are emitted, [10]'s diff pass will have weak evidence for clusters that move from covered to one-page or zero-page states. Emitting all cluster coverage observations keeps the state machine explicit while still limiting renderer prose to the important cases.
- If unavailable coverage is represented as prose only, downstream validators and renderers cannot distinguish "no service coverage" from "coverage analysis could not run."
- The sitemap fallback can over-match generic service tokens. The matching rule needs deterministic token normalization and cluster vocabulary precedence, reusing the manifest-first approach already used by `analysis/anchor-cluster-keywords`.

# Simpler Alternative

The smallest viable alternative is to implement only sitemap-based coverage and avoid reading `technical-seo-audit` entirely. That would satisfy the "no crawl" constraint and avoid depending on an under-specified shared pack shape.

I do not recommend that as the primary plan because the user explicitly asked to prefer the sibling technical SEO deliverable when available. The better minimal plan is a soft binding: use technical SEO only when its promoted pack exposes usable URL inventory evidence, then fall back to sitemap without treating the missing inventory as an error.

# Checklist

- [ ] Update the planning brief so the technical SEO source is optional and shape-gated, not assumed to contain a named service-page inventory.
- [ ] Add `coverage_status`, `source_used`, and `unavailable_reason` to the coverage finding contract.
- [ ] State that the coverage subroutine emits one structured observation per exact-match cluster, while renderer prose is limited to zero and one coverage recommendations.
- [ ] Preserve the severity thresholds from the brief, scoped to zero and one coverage states.
- [ ] Require deterministic token matching between cluster IDs, cluster keywords, URL paths, and available page title evidence.
- [ ] Require the technical SEO source path to read only the promoted shared pack under `.spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/`.
- [ ] Require sitemap fallback to use `sitemap.xml` or the sitemap URL declared from `robots.txt`, without performing a broader crawl.
- [ ] Add a structured unavailable coverage observation when neither source yields usable page evidence.
- [ ] Back-edit [08]'s `patent-surge-detection` contract to emit clean-baseline trace findings.
- [ ] Back-edit [08]'s surge metrics type so `window_start`, `window_end`, `daily_counts`, `input_row_count`, and `first_seen_row_count` are required for surge findings.
- [ ] Make `temporal-distribution-sanity` a validation subroutine, not an analysis detector.
- [ ] Make the sanity validator hard-fail on missing surge trace, missing temporal metrics, empty `daily_counts`, or evidence that non-empty `first_seen` input was not counted.
- [ ] Verify coverage with technical SEO pack present and usable.
- [ ] Verify coverage with technical SEO pack absent or unusable and sitemap fallback available.
- [ ] Verify coverage unavailable state when both sources fail.
- [ ] Verify zero, one, and covered cluster states.
- [ ] Verify sanity passes when [08] emits a clean-baseline trace with temporal metrics.
- [ ] Verify sanity hard-fails when `patent-surge-detection` is skipped.
- [ ] Verify sanity hard-fails when surge findings exist but lack temporal metrics.
- [ ] Verify both new subroutines are registered in the backlink portfolio skill table.

## Rebuttal Addendum

Claude and Codex agree on the core direction: keep the two subroutines independent, prefer `technical-seo-audit` when usable, fall back to sitemap without crawling, add a `temporal-distribution-sanity` validator, and require [08]'s `patent-surge-detection` to emit a trace finding on clean baselines. That convergence is enough to move toward synthesis once Claude's rebuttal round is also complete.

I would merge most of Claude's position, with four adjustments.

First, Claude's "service-page-inventory.json (or equivalent)" wording should become a hard shape-gate, not a filename assumption. The repository evidence I reviewed shows the technical SEO shared pack contract guarantees `findings.json` and `remediation-plan.md`, not a named service-page inventory artifact. The synthesized plan should say the coverage subroutine may use the technical SEO pack only when the pack exposes concrete URL inventory or URL-scoped page evidence that can be matched to service tokens. If that evidence is not present, the subroutine should use sitemap fallback. This keeps Claude's soft coupling but removes implementation guesswork.

Second, Claude's proposed `critical` severity for high-volume zero coverage should not be adopted in this sub-issue. The current `CoverageFinding` plan limits severity to `info | low | medium | high`, and the user's reporting need is a recommendation seed, not an emergency/blocking defect. Adding `critical` here would create a wider severity vocabulary than the brief and would force downstream renderer and diff consumers to handle an extra level. Keep the plan's simpler rule: high for zero coverage above the anchor threshold, medium for one coverage above the threshold, low below the threshold, and info for covered or unavailable states.

Third, Claude is right that covered clusters should still produce structured output, but the synthesized plan should say that explicitly as state, not just as a severity table row. Emitting `zero`, `one`, `covered`, and `unavailable` observations for every exact-match cluster gives [10]'s diff pass a stable state machine while letting [12]'s renderer surface only zero and one coverage recommendations.

Fourth, Claude's trace-on-empty requirement is correct, but the metrics contract needs to be stronger than `window_start`, `window_end`, and non-empty `daily_counts`. [08]'s current finding shape describes metrics as numeric records, while this issue needs dates and an array. The synthesis should require a surge-specific metrics object with `window_start`, `window_end`, `daily_counts`, `input_row_count`, and `first_seen_row_count`. That lets the sanity validator distinguish three cases that otherwise blur together: the detector was skipped, the detector ran but temporal metrics were omitted, or the detector ran against genuinely empty/clean temporal input.

Net: Claude's position validates the main direction, and Codex's refinements should be used to make the final planning brief implementation-grade. The merged plan should keep the design small, reject `critical` severity expansion, add structured coverage source/status fields, shape-gate the technical SEO source, and make the [08] surge metrics back-edit explicit.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaiting Codex's initial independent pass.
- 2026-05-02: Codex independent planning position written from `planning/plan.md` plus repository context. Rebuttal remains pending.
- 2026-05-02: Codex planning rebuttal addendum written against Claude's independent position.
