# Seeded Issue

## User Intent Snapshot

A client using the Lens review tool reported that comments they left were marked "resolved" but the described website changes had never actually been made. Investigation traced this to the Lens closure/resolve workflow accepting an agent's self-asserted claim of an applied edit as proof of closure, with no check that the edit is present in the site source. The operator wants the closure path to require substantiated proof — that the claimed edit actually landed — before an annotation can be resolved, so a silently-skipped edit can never ship to a client as "resolved."

## Observed Symptom

Multiple annotations were transitioned to `status: resolved` in Lens, each carrying a manifest entry with `disposition: applied_content` and a prose `applied_text` describing the change, while the corresponding change was absent from the rendered site. The failures clustered where a "site-wide" edit was applied to the primary page-data set but silently missed a whole class of live pages that were never in the edit's scope, and also appeared as edits attributed to the wrong target page and a route consolidation performed without its accompanying redirect. The common thread: the resolve succeeded on the strength of the manifest's own description, and nothing surfaced the divergence until the client manually spot-checked the live pages.

## Expected Behavior

A resolve should be authorized only when the annotation's claimed edit is verified to exist in the actual project source. Concretely, closure authorization should be able to fail — and block the resolve — when the manifest asserts an applied change that is not physically present (old content still there / new content absent / the declared touched files unchanged). Self-described application without a substance check should not be sufficient to move an annotation to resolved.

## Violated Intent

"Resolved" is a claim to the client that their requested change is done. The closure contract is supposed to be the guardrail that makes that claim trustworthy. Today the guardrail verifies only that the paperwork is well-formed — that a resolved annotation has a matching manifest entry with an applied disposition and a non-empty description — and never verifies that the described change is real. The promise implied by "resolved" (the edit exists in the deliverable) is therefore unbacked by any enforcement.

## Why This Is Systemic

The gap is in the shared closure-authorization contract of the Lens integration, not in any one project's content. It is exercised on every resolve, for every annotation, on every project, regardless of operator. Any edit pass that misses a file, targets the wrong surface, or omits a companion change will still authorize resolve and report success, because the authorization logic has no channel through which the source state can contradict the manifest's self-report. The observed project is one instance of a defect that reproduces structurally wherever the workflow is used.

## Broken Systemic Contract

The closure-authorization step treats the applied-annotations manifest as self-proving. Authorization checks that the annotation id appears in the latest round with an "applied" disposition and that the disposition's required descriptive field is a non-empty string, then authorizes the resolve. The companion audit that cross-references Lens-resolved annotations against the manifest only confirms a matching applied entry exists; it likewise never inspects the deliverable source. The integrity field that looks like a content fingerprint is never recomputed or compared against the annotation target or the edit, so it carries no verification weight. The result is a closure contract whose "proof" is a restatement of the claim being proven — shape is enforced, substance is not.

## Scope Of The Problem

In scope: the closure-authorization and closure-audit contract of the Lens integration — the logic that decides whether an annotation may be marked resolved, and the audit that reports closure integrity. The systemic fix is the introduction of a deterministic substance check into that authorization path (and/or a mandatory pre-resolve verification gate), plus a defined, verifiable meaning for the manifest's integrity field. For a built-site review round the deliverable the client evaluates is the served review surface, not only the source files, so the substance check must confirm the specific annotation's edit is present on the served page for that annotation — the existing per-round served check is real but coarse (it verifies only the root page's title/description/first-H1 meta-slice at round open, not each annotation's edit on its own page).

Out of scope: the one-off content corrections on the project that exposed the defect (a stale price left on a location page, a missing route redirect, mis-targeted copy). Those are local remediation, already handled separately, and must not be dragged into the systemic issue.

## Recommended Direction

Add a deterministic edit-landed verification to the closure path, gating the resolve, without attempting any subjective quality judgement:

- Before authorizing a resolve for an applied disposition, verify the claim against the deliverable source — e.g. re-resolve the annotation's anchored target and assert the pre-edit content is absent and/or the declared post-edit content is present, or, as a weaker floor, assert that the declared touched files actually changed relative to the round's base snapshot and that a content-anchored assertion for the entry passes.
- Give the manifest integrity field a single defined, recomputable meaning (a real content hash over a defined input) and check it during authorization, so it stops being decorative and starts backing the claim.
- Make the closure-audit command report substance divergence (resolved-with-applied-entry-but-edit-not-present) as a distinct, actionable category, not only the presence/absence of a matching manifest entry.
- Keep the check purely factual: it confirms the described change physically landed; it does not evaluate whether the change is good, sufficient, or well-written.

## Acceptance Criteria

- A resolve for an applied disposition fails (and does not transition the annotation) when the claimed edit is not present in the deliverable source.
- A resolve for an applied disposition succeeds when the claimed edit is present.
- The closure-audit command can distinguish "resolved and substantiated in source" from "resolved but the edit is not present in source."
- The manifest integrity field has a defined, recomputable meaning and is checked during authorization.
- The substance check makes no subjective quality assessment; it only confirms the edit landed.
- Existing shape checks (id present in latest round, applied disposition, required descriptive field) remain enforced.

## Constraints And Exclusions

- Verification-only: no subjective or quality judgement of the edit's content.
- Systemic only: excludes the specific project's content remediation (price left on a location page, missing redirect, mis-targeted copy), which is local cleanup already handled.
- Distinct from the three previously seeded `dev-lens-connector` contract defects (doctor field comparison, self-log write gate, shipped-fixture validation) recorded at `issues/open/unsatisfiable-skill-contracts.md`; this issue is the closure substance-verification gap, not those.
- Must preserve the existing well-formedness guarantees of the applied-annotations manifest and the resolve/audit command surface.

## Sanitized Evidence Summary

During Lens closure, annotations were transitioned to resolved on the strength of a self-described "applied" manifest entry while the described change was absent from the rendered deliverable. The authorization step verified only that the manifest entry was well-formed and carried an applied disposition; the closure audit verified only that a matching applied entry existed; neither inspected the deliverable source, and the manifest's integrity field was never recomputed or compared. A "site-wide" edit that silently skipped an entire class of live pages therefore authorized resolve and reported success, and the divergence surfaced only through manual client spot-checking.

## Grounding Anchors

- integrations/lens/closure-proof.ts
- integrations/lens/commands/resolve.ts
- integrations/lens/commands/verify-closures.ts
- issues/config.yaml

## Doc/Code Tensions

None observed. The defect is an absent verification in the live closure path, not a documented contract the code fails to honor; the configured grounding docs do not claim a substance check exists.
