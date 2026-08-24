# Planning Brief

Series: `issues/open/satellite-producer-contracts/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `02-dependent-contracts`
Issue root: `issues/open/satellite-producer-contracts/02-dependent-contracts/06s-weaver-cross-site-convergence/`

## User Intent Snapshot

- Requested change: The satellite content weaver writes each site in isolation with no sibling-site context and deterministic generation, so sites sharing site type and niche and geography produce near-verbatim same-kind pages that the audit's cross-site overlap gate blocks with no producer-side remediation path.
- Outcome sought: Same-kind pages across sibling sites measure containment comparable to the network's distinct-pair distribution, and a repeat weave can reduce an offending page's overlap.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: How determinism and cross-site divergence reconcile, and what the framework asserts about page kinds with no differentiable factual surface.

## Observed Symptom

Two review_or_comparison sites' contact pages measured 0.879 five-gram containment, carrying the identical H2 sequence and sentences differing by one or two words, and re-running the weave cannot diverge from the first run.

## Expected Behavior

A weave run produces a page distinct from already-written siblings of the same kind, a second weave run of an offending page measurably reduces cross-site overlap, and the framework states where a page kind has no differentiable factual surface.

## Scope Of The Leaf

- `.claude/skills/write-satellite-content/SKILL.md` - the weaver's per-site isolation and sibling context. Primary edit surface.
- `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md` - where a cross-site overlap check belongs.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - the existing cross-site overlap gate, read-only context for the threshold.
- `.claude/workspaces/seo/satellite-network/runbook.md` - operator-facing description of the weave phase.

Sibling boundaries:
- `write-satellite-content/SKILL.md` is shared with `client-link-scope` and `page-kind-propagation`; this leaf is serial behind client-link-scope and owns only the sibling-divergence context in that file.
- `audit-core.ts` is shared with `mobile-render-verification` in the other series; this leaf must not change the audit's render path.

## Deliverables

1. Sibling-page divergence context supplied to the weaver, in `.claude/skills/write-satellite-content/SKILL.md`.
2. Per-site page-kind skeleton variation driven from the differentiation seed.
3. A cross-site overlap check in `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md`, reporting before build consumes the content.
4. A stated framework-level decision for page kinds with no differentiable factual surface.
5. An explicit reconciliation of per-site determinism with cross-site divergence.

## Recommended Direction

Give the weaver sibling-page divergence context, vary the page-kind skeleton per site from the differentiation seed, reconcile determinism with divergence explicitly, add a cross-site overlap check to the weave phase, and decide at framework level how the gate treats undifferentiable page kinds.

## Detailed Checklist

### W1 - Give the weaver sibling context
- [ ] Identify what already-written sibling pages of the same kind are available at weave time.
- [ ] Supply them as divergence context without breaking per-site determinism.
- [ ] State the reconciliation explicitly; if the two are incompatible, say so at framework level.

### W2 - Vary the skeleton
- [ ] Drive per-site page-kind skeleton variation from the existing differentiation seed.
- [ ] Confirm the H2 sequence is no longer identical across sibling same-kind pages.

### W3 - Report before build
- [ ] Add a cross-site overlap check to the weave phase's post-weave validation.
- [ ] Ensure a repeat weave of an offending page measurably reduces its overlap.

### W4 - Undifferentiable page kinds
- [ ] Decide at framework level how the gate treats page kinds with no differentiable factual surface.
- [ ] Record the decision where the gate is defined.

### Regression and preservation
- [ ] `cross_site_content_overlap_threshold` is not raised.
- [ ] Contact, about, and index are not exempted without a stated framework-level decision.
- [ ] No business facts invented as differentiation.
- [ ] Per-site determinism is preserved unless the framework explicitly rules it incompatible.

## Acceptance Criteria

Same-kind pages from sites sharing site type and niche and geography measure containment comparable to the network's distinct-pair distribution, re-running the weave measurably reduces an offending page's overlap, the weave phase reports cross-site convergence before build consumes the content, and no page kind is left unsatisfiable by construction without the framework saying so.

## Constraints And Exclusions

Do not raise cross_site_content_overlap_threshold, do not exempt contact or about or index without a stated framework-level decision, do not invent business facts as differentiation, and preserve per-site determinism unless the framework explicitly rules it incompatible.

## Grounding Anchors

- `.claude/skills/write-satellite-content/SKILL.md` - the weaver's isolated per-site generation.
- `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md` - post-weave validation surface.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - the existing cross-site overlap gate.
- `.claude/workspaces/seo/satellite-network/runbook.md` - operator-facing weave phase description.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- 2026-08-24: materialized as leaf `weaver-cross-site-convergence` of series `satellite-producer-contracts` from consolidated seed `issues/open/weaver-cross-site-convergence.md`; grill resolved with strict defaults (smallest_safe_change_bias yes, decline_new_stores yes, park_on_doubt yes).
