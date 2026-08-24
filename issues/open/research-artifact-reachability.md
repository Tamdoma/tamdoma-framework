Archived: imported into satellite-producer-contracts/research-artifact-reachability on 2026-08-24
# Seeded Issue

## User Intent Snapshot

An operator delivering a content-bearing site had every guide page rejected by the end client as generic and interchangeable. Investigation traced the cause past the writers to the prep boundary: the research artifact that supplies domain substance to unit specs was never produced, because the subroutine that produces it is not reachable from the dispatch route the orchestrator used. The operator asked whether this is a genuine defect, whether it is framework-owned or operator-caused, and if framework-owned, for a portable seed report.

## Observed Symptom

- A content-writing prep run dispatched at prep scope generated a full project's worth of unit specs, every one carrying a null research field.
- The prep execution log recorded the cause plainly: the research subroutine was not run because no research path was provided in the handoff, and the null was therefore expected. It was classified `info`, explicitly annotated as "not a defect."
- The same log's depth-field scan reported dozens of `info`-level gaps, all of them the same null field, directly alongside a headline stating zero `warning`-level depth gaps. The run reported `status: complete`.
- Every downstream gate passed: content-quality validation, the deterministic validator, verification phases, and build-time checks.
- A later remediation phase expanded one page to nearly triple its original length. It added topic coverage and no checkable claims, because no facts had entered the pipeline at any point to expand from. Every behavioural assertion on the finished page is a bare comparative with no number, named standard, or stated mechanism behind it.
- The defect reached production and was first detected by the end client.

## Expected Behavior

A page type whose purpose is domain guidance either receives domain research, or the run refuses to continue silently. A whole-project null research state should be unreachable without an explicit, recorded operator decision.

## Violated Intent

- The producing research subroutine declares its own invariant: its output artifact is **always produced, even if research is degraded**. It has a graceful-degradation path for when external research fails. It has no defence against never being invoked. An invariant that holds on only one of two supported routes is not an invariant.
- The consuming prep subroutine declares the research path **optional** and emits a null with the annotation "null if not provided." The producer treats the artifact as mandatory; the consumer treats its absence as unremarkable. Nothing in the framework reconciles the two positions.
- Unit writers are closed-world by contract. Each carries a Forbidden Reads table and an explicit instruction not to read shared files when required data is missing from the spec. A writer handed a null research field cannot detect that research was intended, cannot fetch it, and is contractually forbidden from trying. The only component positioned to notice the gap is the one component forbidden to act on it.

## Why This Is Systemic

- The gap is in the routing table, not in operator input. The research subroutine is placed in the whole-skill flow's early steps, while the prep-scope allowed set contains exactly two members, neither of which is the research subroutine. Prep scope is a documented, supported dispatch route. Taking it makes the producer structurally unreachable.
- The operator could not have supplied the missing input. The research path names a file that only the unreachable subroutine creates. Passing it was impossible, not merely omitted — a chicken-and-egg between two of the framework's own scope definitions.
- The severity floor is framework-owned. "No domain facts available for any content page in the project" is classified at the level that alerts no one, and is presented beneath a summary line asserting an absence of warnings. The reporting shape actively conceals the condition.
- The failure is invisible to every automated gate. Fluent, well-structured, factless prose satisfies word-count floors, section-marker checks, metadata validation, audience-language rules, and quality review. Content depth is a non-blocking advisory framework-wide, so nothing downstream can catch it either.
- The remediation lane cannot recover it. Targeted expansion adds length from the writer's own general knowledge, which produces more prose of the same unfalsifiable kind.

## Broken Systemic Contract

The smallest broken contract: the skill's prep-scope allowed-subroutine set omits the sole producer of the research artifact, while the same skill's whole-skill flow makes that producer mandatory and the producer's own definition declares its output an always-produced invariant. Simultaneously, the prep subroutine accepts the absence of that output as an optional-input miss and emits a silent null at advisory severity. The combined effect: one supported dispatch route deterministically produces fact-free unit specs for every page in a project, reports success, and hands the result to writers contractually unable to notice.

## Scope Of The Problem

- Affects every project whose content-writing prep is dispatched at prep scope rather than through the whole-skill flow. That route is documented and supported, so this is normal usage rather than misuse.
- Impact concentrates on exactly the page types that exist to carry substance — buying guides, comparison pages, resource pages, industry and solution pages. Structural and functional page types are largely unaffected, which is part of why the failure survives review: most of the output looks fine.
- The producer subroutine and its output artifact are both absent from the framework's own lookup index. An agent working from the index cannot discover that the artifact exists, which removes the last informal chance of catching the omission.
- Detection is displaced to the end of the pipeline. Because no gate covers it, the first competent detector is the client reading the delivered page.

## Recommended Direction

1. **Make the producer reachable from prep scope.** Add the research subroutine to the prep-scope allowed set, ordered before spec extraction, so the documented prep route produces the artifact its own consumer expects. This is the minimal fix and resolves the chicken-and-egg directly.
2. **Refuse the blanket-null state.** Prep should halt when the research field would be null for *all* research-consuming page types in a run, with a stable failure code and a named waiver input for the case where a research-free run is genuinely wanted. Per-page nulls remain tolerable; a whole-project null is a categorically different condition and should be treated as one.
3. **Raise the severity floor.** Blanket-null research should be classified at warning level or above, so it cannot appear underneath a zero-warnings headline.
4. **Reconcile the invariant with the routing table.** Either the producer drops its always-produced language, or the framework guarantees it on every route that reaches spec generation. The current text documents a guarantee the routing table does not provide.
5. **Index the producer and its artifact** so they are discoverable through the framework's configured lookup surface.

Whether the refusal belongs at prep, at unit-writer input validation, or at both is a consult-time decision; this report stops before that planning.

## Acceptance Criteria

- Dispatching content-writing prep at prep scope produces the research artifact and a non-null research field on research-consuming specs, with no additional operator input.
- A run that would emit null research across all research-consuming page types fails deterministically, naming the missing artifact and its producing subroutine, unless an explicit waiver input is present.
- The waiver path is recorded in the execution log at warning severity or above, so a deliberately research-free run is visible in review rather than buried.
- Projects with legitimately per-page-null research are unaffected; only the blanket-null condition changes behaviour.
- The producer's always-produced invariant is either enforced on every route that reaches spec generation, or removed from its text.
- The producer subroutine and its output artifact appear in the framework's configured lookup index.

## Constraints And Exclusions

- Local remediation in the reporting project — rewriting the affected guide pages against supplied domain facts — is excluded from this issue's scope. This issue is mixed; only the systemic half is seeded here.
- No change to the closed-world unit-writer contract. Writers should remain forbidden from reading shared files. The fix belongs upstream, at the boundary responsible for filling the spec.
- No general quality or tone rewrite of the content-writing skill. The issue is research-artifact reachability and silent-null acceptance, nothing wider.
- Not a defect in the targeted-change remediation lane. It behaved correctly; it simply cannot manufacture facts that never entered the pipeline.
- Not a defect in the content-quality gate. Content depth is a declared non-blocking advisory; changing that is a separate decision this issue does not make.

## Sanitized Evidence Summary

During a content-writing run, prep was dispatched at prep scope. The route's allowed-subroutine set does not include the sole producer of the domain-research artifact, so the artifact was never created and every generated unit spec received a null research field. The prep log recorded the outcome at advisory severity, beneath a summary asserting no warnings, and the run completed successfully. All downstream verification passed. The guide and comparison pages shipped with correct structure and no checkable domain claims, and were rejected by the end client after delivery as generic and interchangeable.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/docs/reference-index.md`
- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-content/subroutines/research/page-section-intelligence.md`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/write-content/subroutines/units/buying-guide.md`

## Doc/Code Tensions

- The producing subroutine states its output artifact is "always produced, even if research is degraded." The prep-scope allowed-subroutine set in the parent skill makes that false on a supported route. Resolved term recorded: the invariant is **route-conditional**, not global, and no document says so.
- The prep subroutine describes its research-path input as optional, phrasing that reads as "the caller may choose not to supply research." On the prep-scope route the caller has no mechanism to supply it. Resolved term recorded: the input is not optional-by-choice but **unreachable-by-routing**.
- The framework's configured lookup index carries entries for the parent skill, its contracts file, and its prep subroutine, but has zero entries for the research subroutine or its output artifact. Resolved term recorded: the research artifact is **unindexed**, so index-driven discovery cannot surface it. Divergence, not confirmation.
- The index describes the prep subroutine as reporting depth fields as DATA GAPS, which matches the live log vocabulary. Confirmed, no divergence.
- Related precedent, not duplicate: an existing seed reports a different defect at the same prep-to-writer boundary, concerning verbatim forwarding of internal-register material into writer briefs. Both are contract gaps at that boundary that degrade silently and are first caught by the end client. Worth consulting together if the boundary is opened for revision.

Grounding: `issues/config.yaml` (read), `.claude/docs/reference-index.md` (read, partial: consulted write-content, test-content-quality, and shared-constants rows only; remaining rows not relevant to this issue), `.claude/skills/write-content/SKILL.md` (confirmed), `.claude/skills/write-content/subroutines/research/page-section-intelligence.md` (confirmed), `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (confirmed), `.claude/skills/write-content/subroutines/units/buying-guide.md` (confirmed)
