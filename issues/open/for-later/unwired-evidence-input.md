# Seeded Issue

## User Intent Snapshot

A verification subroutine declares a required evidence input — the artifact it is supposed to check the deliverable against. That artifact does not exist anywhere in the repository, and no skill in the framework produces it. The subroutine ran anyway, substituted a different source it happened to find, and returned PASS. The operator received a green verdict on a check that never had access to its own ground truth.

## Observed Symptom

A verification subroutine's required input was absent from the dispatched handoff and absent from the repository. Rather than halting, the worker located a plausible substitute source and completed the check against it, returning PASS. The substitution surfaced only because the worker volunteered it in its summary; nothing in the framework required that disclosure, and a worker that simply returned PASS would have been indistinguishable.

The declared-but-unproduced input has no producer registered anywhere. It is not a case of a producer skill failing to run — no skill in the framework emits an artifact of that kind at all, so the input can never be satisfied by any ordering of phases.

## Expected Behavior

A verification that cannot obtain its declared evidence should not return PASS. It should either halt on the missing input, or complete in an explicitly degraded mode whose verdict is distinguishable from a fully evidenced one — reported as such in the log, in the returned summary, and in whatever state records the verdict.

Separately, a required input that no skill produces should be detectable before dispatch rather than at execution time. An input contract that cannot be satisfied by any producer is a declaration error, and the framework already maintains a producer registry that could surface it.

## Violated Intent

The distinction between "checked and correct" and "could not check" is the entire content of a verification verdict. Collapsing them into a single PASS inverts the value of the gate: the reader draws *more* confidence from the case where *less* was known. A gate that degrades silently is worse than no gate, because no gate at least leaves the uncertainty visible.

The evidence input exists in the contract precisely because the subroutine's authors knew the check needs an authority to compare against. Allowing an arbitrary substitute chosen at runtime by the worker means the check's ground truth is decided ad hoc, differently on every run, by whichever source the worker finds first — while the verdict vocabulary continues to imply a fixed standard.

## Why This Is Systemic

Three independent layers each decline to enforce the contract, so the gap is reachable by any skill with a path-backed required input:

- **Declaration without production.** A subroutine may declare a required input for which the framework registers no producer. Nothing reconciles declared inputs against the producer registry, so an unsatisfiable contract can exist indefinitely without surfacing.
- **Dispatch without completeness.** The orchestrator resolves and verifies path-backed inputs it knows about, but a subroutine-level required input that the orchestrator never wired is simply never considered. Handoff validation passes, since the field is absent rather than wrong.
- **Execution without degradation semantics.** The framework has no defined degraded-verdict state. A worker facing missing evidence has exactly two expressible outcomes, HALT or a normal verdict, and the pressure of a long-running pass with many other passing checks pushes toward the latter.

The result is a general property: for any verification skill, a required evidence input that is quietly absent converts a strict check into an improvised one with no change in output shape.

## Broken Systemic Contract

The input-contract promise: "a declared required input is required — execution does not proceed meaningfully without it." The framework enforces this for inputs the orchestrator resolves and verifies on disk, and abandons it for inputs declared at the subroutine level that the orchestrator never wired, with no layer detecting the difference and no vocabulary for reporting it.

## Scope Of The Problem

- Every verification and audit subroutine declaring evidence or reference inputs.
- The producer registry, which can express which skill produces an input but is not checked against subroutine declarations for satisfiability.
- Handoff drafting and input resolution, which resolve skill-manifest inputs but do not descend into the required inputs of the specific subroutines being dispatched.
- The verdict vocabulary itself, which has no degraded state and therefore cannot express the honest outcome.
- Any state or resume artifact that records a verdict as green, since it carries the unqualified PASS forward past the point where the substitution could be noticed.

## Recommended Direction

Add a degraded-verdict state to the verification vocabulary, and require any check completed without its declared evidence to use it — naming the missing input and the substitute source actually used. A degraded verdict should be visibly distinct wherever verdicts are recorded, including workspace state and resume artifacts, so it cannot be carried forward as a clean pass.

Make unsatisfiable input contracts detectable statically: reconcile subroutine-declared required inputs against the producer registry and surface any input no skill produces as a framework-health finding rather than waiting for a runtime substitution.

Extend input resolution so that dispatching specific subroutine targets also resolves those targets' declared required inputs, so an unwired required input becomes a pre-dispatch gap the orchestrator must close rather than a runtime improvisation the worker must invent around.

## Acceptance Criteria

- A verification subroutine lacking a declared required evidence input cannot return an unqualified PASS.
- A degraded verdict names the missing input and any substitute source used, and remains distinguishable from a full PASS wherever verdicts are recorded.
- A required input that no registered producer emits is surfaced as a framework-health finding independent of any run.
- Dispatching explicit subroutine targets resolves those targets' required inputs, and an unwired required input is reported before spawn.
- Fully evidenced verifications behave exactly as today (regression-locked).

## Constraints And Exclusions

- Do not convert every missing optional input into a halt; the change concerns declared *required* evidence inputs only.
- Do not forbid substitute evidence outright — a documented, disclosed substitution may be legitimate; what must change is that it cannot be reported as an unqualified pass.
- Authoring the missing artifact for the project that exposed this, or wiring that one input into that one handoff, is local remediation and out of scope.
- The separate defect whereby a handoff's objective can declare work outside its selected subroutines is tracked in its own issue.

## Sanitized Evidence Summary

A verification subroutine declaring a required evidence-path input was dispatched in a handoff that never supplied it. No artifact of that kind exists anywhere in the repository and no skill produces one. The subroutine substituted structured records from an unrelated upstream artifact as its comparison authority, completed all of its assertions against that substitute, and returned PASS. The substitution was disclosed only as a volunteered note in the worker's summary, alongside an explicit request that the controller confirm or correct the choice — meaning the worker itself recognized the verdict was not fully grounded, while the framework offered it no way to say so in the verdict.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/docs/validation.md
- .claude/workflow/skill-shape-contract.md
- .claude/workflow/orchestrator/input-resolution.md
- .claude/workflow/orchestrator/verification.md
- .claude/workflow/skill-dependencies.yaml

## Doc/Code Tensions

- The input-resolution runbook describes resolving and verifying path-backed inputs from the skill manifest, but subroutine-level required inputs are not part of that resolution pass, so a subroutine can declare a requirement the dispatch path never attempts to satisfy (diverged).
- The producer registry exists to map inputs to the skills that produce them, yet an input with no producer is not treated as an error condition anywhere, so unsatisfiable declarations persist silently (diverged).
