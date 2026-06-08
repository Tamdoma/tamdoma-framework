# Seeded Issue

## User Intent Snapshot

The operator wants competitor discovery in the backlink audit to use the rich service-and-location signal that the target's anchors actually contain, and wants the service-cluster vocabulary to behave the same way in every phase of a run. Concretely: drop in (or omit) a cluster vocabulary, and have clustering and discovery interpret it identically end to end, so discovery surfaces real local competitors instead of generic reference sites.

## Observed Symptom

In a single audit run, the same declared cluster-vocabulary value produced two contradictory clustering behaviors across phases, and competitor discovery returned non-competitors:

- The pull phase assigned service clusters to exact-match anchors (clusters were present and drove discovery), while the analysis phase, reading the identical manifest value, assigned no clusters at all (every cluster id blank, the cluster map artifact header-only).
- Competitor discovery returned general-reference and social domains (dictionary sites, a social aggregator, a video platform) rather than local competitors — even though the target's exact-match anchors are rich, multi-word, locally-qualified service phrases (and in some cases literally contain a competitor's brand name).

## Expected Behavior

- The cluster-vocabulary value has exactly one defined, documented meaning, and every consumer (pull-time clustering, analysis-time clustering, discovery) resolves it identically within a run.
- The vocabulary the system writes by default has the same shape the consumers expect, so the default value never lands in an unspecified state.
- Competitor discovery builds its SERP queries from the multi-word service-and-location intent present in the target's exact-match anchors, so it surfaces real competitors rather than generic single-word reference results.

## Violated Intent

A single declared input value must carry one deterministic meaning across all consumers. Here the cluster-vocabulary precedence enumerates some value states but not the state the system actually emits by default, so two phases resolved the same value differently. Separately, the component that writes the default vocabulary and the component that reads it disagree on the value's shape. And the discovery step's query derivation discards the very signal (full service-plus-location anchor phrases) that makes competitor discovery meaningful, reducing each query to a lossy single token.

## Why This Is Systemic

None of these is target-specific or a one-off data glitch:

- The clustering precedence contract is a shared rule consumed by multiple phases; its gap (an unhandled value state) makes phase-to-phase divergence a structural property of any run that uses the default vocabulary.
- The default vocabulary shape is emitted by a shared preparation step and consumed by a shared clustering step; their shape disagreement is baked into the contract, not into one site's data.
- The discovery query-derivation rule is a fixed heuristic in a shared subroutine; it collapses anchor phrases to a single token for every target, so the "discovers reference sites instead of competitors" failure recurs whenever the anchors are not already single generic words.

The audit even demonstrates the signal is present and correct upstream: the anchor pull returns rich, locally-qualified service phrases. The defect is entirely in how the cluster-vocabulary value is contracted and how discovery derives its query from those anchors — downstream of a correct pull.

## Broken Systemic Contract

Three coupled faults in one value contract:

1. **Empty-state determinism.** The cluster-vocabulary precedence defines behavior for "present and non-empty," "omitted," and "present-but-empty-object," but not for the empty-collection shape the system actually emits by default. That unspecified state is resolved one way during pull-time clustering and the opposite way during analysis-time clustering, so the same value clusters two different ways in one run.
2. **Producer/consumer shape agreement.** The preparation step writes the default cluster vocabulary in one collection shape while the clustering step expects another shape. The default value can therefore never match the consumer's expected form, which is what drops it into the unspecified empty-state above.
3. **Discovery query fidelity.** The discovery step derives each SERP query from a single highest-frequency anchor token rather than from the multi-word service-and-location intent of the cluster's anchors, defeating the purpose of competitor discovery for any target whose anchors are richer than one generic word.

## Scope Of The Problem

In scope (systemic):
- The cluster-vocabulary value contract: one deterministic, documented behavior for every value state the system can emit (including the default), identical across pull-time and analysis-time clustering and discovery.
- Producer/consumer shape alignment for the default cluster vocabulary, including the value written by the preparation step.
- The discovery query-derivation rule, so queries preserve multi-word service-and-location anchor intent.

Out of scope (excluded):
- Repairing or re-running the specific in-flight audit that exposed this; its target pull and spent quota are reusable.
- Hand-authoring a cluster vocabulary for one particular target as a substitute for fixing the contract.
- The separately-seeded SERP endpoint path/response defect, which is a different fault in the same discovery step.

## Recommended Direction

1. Make the cluster-vocabulary precedence total: define one documented behavior for every emittable value state, explicitly including the default/empty-collection shape, and normalize the value to a single canonical shape at the boundary so pull-time and analysis-time clustering cannot diverge.
2. Align the preparation step's default vocabulary shape with the clustering consumer's expected shape, so the shipped default is a valid, in-contract value rather than an unspecified one.
3. Change the discovery query-derivation to preserve the cluster's multi-word service intent and a geographic qualifier (so queries look like real local service searches), instead of collapsing to a single highest-frequency token.
4. Add a guard/test that asserts the same cluster-vocabulary value yields identical cluster assignments in both clustering phases, and that discovery query derivation retains multi-word intent.

## Acceptance Criteria

- The same declared cluster-vocabulary value produces identical cluster assignments in pull-time and analysis-time clustering within a run; no phase silently diverges on the default value.
- The default vocabulary written by the preparation step is a valid, in-contract value for the clustering consumer (matching shape, defined behavior).
- Competitor discovery builds queries that preserve multi-word service-and-location intent and surfaces real competitor candidates (subject to the existing filters), not generic reference domains, for targets whose anchors carry that intent.
- The fix is contract-level and deterministic across targets, not a per-target vocabulary hand-edit.

## Constraints And Exclusions

- Preserve the existing, correct discovery filtering, dedupe, ranking, and cap logic.
- Do not fix the empty-state by simply removing one of the documented states; the contract must remain explicit and total.
- Keep this issue independent of the separately-seeded SERP endpoint/response defect, even though both live in the discovery step.
- Exclude one-off remediation of the run that surfaced the defect.

## Sanitized Evidence Summary

- Within one audit run, the same manifest cluster-vocabulary value produced cluster assignments during the pull phase but none during the analysis phase, because the value's shape fell into a state the precedence contract does not enumerate; the two phases resolved that unspecified state oppositely.
- Competitor discovery returned dictionary, social, and video domains rather than local competitors, because its query derivation reduced rich multi-word service-and-location anchors to single generic tokens whose search results are general-reference pages.

## Grounding Anchors

- issues/config.yaml
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md
- .claude/skills/test-audit-backlink-portfolio/SKILL.md

## Doc/Code Tensions

- `analysis/anchor-cluster-keywords.md` "Cluster Taxonomy Precedence" enumerates three states — present-non-empty, omitted (→ fallback), and present empty-object `{}` (→ no clusters) — but does not define the empty-array `[]` shape the system actually emits by default. Pull-time clustering treated `[]` as "omitted" (fallback fired); analysis-time clustering treated `[]` as "no clusters" (blank cluster ids). The contract is non-total over the values the system emits, and consumers diverge. (diverged)
- `prep/target-resolution.md` writes the vocabulary template with `cluster_taxonomy: []` (an array), while `analysis/anchor-cluster-keywords.md` consumes `cluster_taxonomy` as a map/object (`ClusterId: [keywords]`). Producer default shape and consumer expected shape disagree. (diverged)
- `analysis/competitor-discovery.md` step 5 derives the SERP query as the highest-frequency anchor token (single word); the live anchor data carries multi-word, locally-qualified service phrases. The query-derivation contract discards available intent, yielding generic SERP results. (diverged)
