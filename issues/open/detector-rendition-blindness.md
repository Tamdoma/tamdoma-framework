# Seeded Issue

## User Intent Snapshot

A remediation round fixed a defect class across a large page set and verified the fix with a purpose-built detector. To guard against a detector that trivially reports success, the round validated the detector against the pre-change state and confirmed it reproduced the original defect count exactly. It then reported zero remaining occurrences, and an independent scan agreed. Several rounds later, a differently-constructed check found the same defect class still present on a large fraction of the same pages. The operator expected a verified fix to be fixed.

## Observed Symptom

The remediated data is rendered into output more than once, through two different presentations. The fix reached one presentation; the other kept emitting the defect. The verifying detector was written against the shape of the presentation that had been fixed, and that shape assumption made it structurally incapable of matching the defect in the other presentation — not merely likely to miss it, but unable to match it by construction.

The detector-validation step did not catch this, and could not have. Validating a detector against the known-positive baseline confirms it recognizes the defect *in the form the baseline contains*. When the baseline is drawn from the same presentation the detector was built for, the validation is circular: it proves the detector sees what it was shaped to see. Both the reported figure and the independent cross-check inherited the same shape assumption, so agreement between them added confidence without adding coverage.

The result is a verified-and-recorded zero that was true of one rendition and false of the deliverable as a whole, carried forward into project state as a green verdict.

## Expected Behavior

A verification claiming a defect class is eliminated should establish that claim over the delivered artifact, not over the subset of it matching the detector's structural assumptions. Where a check's validity depends on a structural assumption — the shape, nesting, or containment in which a defect can appear — that assumption should be stated as part of the verdict, so a reader can see what the zero is a zero *of*.

Detector self-validation should be recognized as evidence of sensitivity, not of coverage, and should not on its own license a claim of elimination.

## Violated Intent

Verification converts a claim into evidence. The specific value of a zero is its universality: it asserts that no instance survives anywhere. A zero that silently means "no instance survives in the places I looked, where where-I-looked is defined by the defect I was built from" is a categorically weaker claim wearing the stronger claim's notation.

The detector-validation ritual makes this worse rather than better, because it manufactures justified confidence. The round did more diligence than usual — built a detector, validated it against a known-positive, cross-checked with a second scan — and every one of those steps increased confidence while leaving the blind spot untouched. Diligence that cannot fail is indistinguishable from diligence that did not happen, and it discourages later re-examination precisely because the record shows the question was already investigated carefully.

Downstream, the false zero was recorded into workspace state as verified. Subsequent rounds treated the class as closed and built on that assumption, so the cost of the blind spot was not one missed defect but several rounds of accumulated work resting on it.

## Why This Is Systemic

The pattern is general to any verification of a fix, and nothing in the framework counteracts it:

- Ad-hoc detectors are written after the defect is understood, so they inherit the defect's observed shape as an implicit specification. This is the normal, and otherwise sensible, way such checks get built.
- Validating a detector against the pre-change baseline is the framework's best available anti-tautology practice, and it is blind to exactly this failure, because the baseline shares the shape assumption.
- Independent cross-checks are typically written from the same understanding of the defect, so they correlate rather than triangulate, while presenting as corroboration.
- Nothing requires a verification to state the structural assumption its result is conditioned on, so the assumption is not visible to reviewers and does not travel with the verdict into state.
- A single logical fact rendered through multiple presentations is a routine architecture, which means the precondition for this failure is ordinary rather than exotic.

## Broken Systemic Contract

The verification-evidence contract: "a reported zero means the defect class is absent from the deliverable." The framework permits a zero scoped to a detector's structural assumptions to be recorded in the same notation, with the same authority, and carried into state as green, with no channel for the scope qualifier that would make the claim honest.

## Scope Of The Problem

- Every verification of a remediation where the check is authored from the observed defect.
- Every deliverable in which one logical source is rendered through multiple presentations, where a fix can reach one and not another.
- The detector-validation practice itself, which currently confers more confidence than it earns.
- Workspace state and resume artifacts, which record such verdicts as green without their scope qualifiers, so the qualifier is unavailable to any later reader.
- Multi-round remediation work generally, since later rounds build on the closed-class assumption and multiply the cost of a false zero.

## Recommended Direction

Require verifications that claim elimination to state their coverage basis: what surface was searched, in what representation, and what structural assumption the result is conditioned on. Carry that qualifier with the verdict wherever it is recorded, so a green result cannot be read later as broader than it was.

Strengthen the anti-tautology practice from sensitivity to coverage. Detector validation against a known-positive should remain, but should be paired with a coverage argument: enumerate the places the defect class could appear — the renditions, containers, and representations the source data reaches — and show the check addresses each, or state which it does not. Where a defect is defined over a relationship between elements, require the containment scope to be stated explicitly, since the scope choice is usually the load-bearing assumption and is usually implicit.

Prefer verifying over the final delivered artifact rather than over intermediate sources, and where multiple renditions of one source exist, treat "which renditions were checked" as a required part of the verdict rather than an implementation detail.

## Acceptance Criteria

- A verification claiming elimination records the coverage basis and structural assumption its result depends on.
- That qualifier travels with the verdict into workspace state and resume artifacts.
- Detector validation against a known-positive is documented as evidence of sensitivity only, and does not by itself support an elimination claim.
- Where one source renders through multiple presentations, a verdict states which were checked.
- Verifications whose coverage genuinely is complete are unaffected in outcome and gain only the explicit qualifier (regression-locked).

## Constraints And Exclusions

- Do not mandate a specific detector implementation or a fixed enumeration of rendition types; the requirement is that the assumption be stated, not that it take one form.
- Do not remove detector-vs-baseline validation; it is useful and should remain, correctly scoped.
- Fixing the specific defect that exposed this, and re-verifying the affected pages, is local remediation and out of scope.
- The separate defect whereby a dispatched objective can go unexecuted is tracked in its own issue, though it delayed discovery here.

## Sanitized Evidence Summary

A remediation round corrected a link-labelling defect across a large page set and verified it with a detector requiring the colliding elements to share one containing leaf. It validated that detector against the pre-change build, confirming it reproduced the original defect count exactly, then reported zero remaining occurrences; a second independent scan over the built output agreed. The underlying data renders twice per page — once as a list of standalone links and once as prose. The fix and both checks addressed the prose rendition. In the list rendition each link is its own leaf, so the leaf-containment assumption made the collision unmatchable by construction. A later check scoped to the containing element found the defect present on a large fraction of the same pages, and it was confirmed directly in the delivered output. The intervening rounds had proceeded treating the class as closed and verified.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/docs/validation.md
- .claude/workflow/orchestrator/verification.md
- .claude/workflow/skill-shape-contract.md

## Doc/Code Tensions

- The verification runbook directs the orchestrator to run verification gates and advance state on pass, with no requirement that a verdict carry the scope or structural assumption it was established under; state consequently records unqualified green verdicts for scope-qualified results (diverged).
- Detector-versus-baseline validation is treated in practice as sufficient grounds for an elimination claim, while it establishes only that the check is sensitive to the defect in the form the baseline contains; no documented surface states that limit (diverged).
