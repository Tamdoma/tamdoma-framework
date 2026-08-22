# Seeded Issue

## User Intent Snapshot

An orchestrator dispatched a long-deferred verification pass whose whole purpose was five named checks, written out at length in `handoff.objective`. The handoff also named two subroutine targets, chosen to look like the closest catalog fit. The operator expected the five checks to run. None of them did. The worker returned a confident verdict shaped like a completed verification, and only a manual audit of the returned findings revealed that the pass the operator had been waiting several sessions for had never executed.

## Observed Symptom

When `handoff.subroutines` is non-empty, the skill executes exactly those targets and nothing else. Work declared in `handoff.objective` but not covered by any selected target is silently dropped: not run, not warned about, not mentioned in the returned verdict, and not recorded as a gap in the execution log. The returned result is indistinguishable in shape from a run that did execute the objective — same DONE, same log path, same PASS/FAIL vocabulary.

Nothing in the dispatch path reconciles the two fields. Handoff schema validation passes an objective/subroutine pair that cannot both be satisfied. The pre-spawn enforcement layer validates the invoke contract, publishes libraries, and opens the declared-output window without comparing declared intent against selected execution surface. The worker cannot raise the mismatch either, because subroutines are contractually forbidden from inspecting `handoff.subroutines` to alter their own behavior.

## Expected Behavior

A handoff whose objective declares work outside its selected subroutine targets should not silently under-execute. At minimum one of:

- the dispatch path refuses or warns when the objective declares obligations no selected target can discharge;
- the skill, on completing its mandated targets, reports the objective residue it did not execute, so the returned verdict is honest about its own coverage;
- the contract defines `objective` as non-authoritative whenever targets are present, and requires the orchestrator to strip it to a scoping note — making the divergence unrepresentable rather than merely undetected.

What must not survive is the current state: a verdict that reads as complete while an arbitrary amount of declared work was never attempted.

## Violated Intent

Verification exists to convert uncertainty into a trustworthy verdict. The value of a gate is entirely in the reader's ability to treat its output as evidence. A gate that can return PASS or FAIL while silently skipping most of what it was asked to check does not merely fail to add information — it actively destroys information, because it replaces honest uncertainty with false confidence. The operator stops looking precisely because a verdict arrived.

The failure is worse for deferred work. This pass had been deliberately held across several sessions so that it would validate a final state once. That deferral was a deliberate quality decision, and it was silently spent on a run that checked none of the deferred concerns.

## Why This Is Systemic

The gap is structural, not a one-off authoring slip, and it is reachable from every dispatch in the framework:

- The shape contract makes selected targets *mandatory and exclusive*: when `handoff.subroutines` is non-empty the skill "must not substitute, reorder, skip, or fall back to the whole-skill path." Correct obedience is therefore the mechanism of the loss.
- The same contract requires an actionable `objective` only in the *omitted-targets* case. When targets are present, `objective` has no defined status at all — it is neither authoritative, or validated, or required to be consistent with the targets. An undefined field that workers still read as instructions is a contract hole.
- Subroutines are explicitly forbidden from inspecting `handoff.subroutines` to switch behavior, so the layer best positioned to notice the mismatch is barred from acting on it.
- Handoff schema validation is structural and does not model the relationship between the two fields.

Any orchestrator that names targets defensively — a natural instinct, since naming a target feels more precise than omitting one — converts a rich objective into a narrow execution silently. The more carefully the objective is written, the more work is lost.

## Broken Systemic Contract

The handoff contract's implicit promise: "a handoff describes the work to be done, and a returned DONE means that work was attempted." The framework honors the first clause for `subroutines` and abandons it for `objective`, while returning a completion signal that does not distinguish the two. Declared intent and executed scope are allowed to diverge without bound, and no layer owns the reconciliation.

## Scope Of The Problem

- Every skill dispatch that supplies both a non-empty `subroutines` array and a substantive `objective` — the common shape for targeted work.
- Verification and audit skills most acutely, because their entire product is a trustworthy verdict and their under-execution is invisible in the output.
- The handoff schema validator, the pre-spawn enforcement layer, the shape contract's dispatch-semantics section, and the skill-side local-planning instruction block.
- Downstream state: verdicts recorded into workspace state and resume artifacts as green carry the same false confidence forward across context boundaries, where the original handoff is no longer in view.

## Recommended Direction

Define `objective`'s status in the targets-present case explicitly, then enforce that definition. The lowest-cost honest option is coverage reporting rather than refusal: require a skill completing mandated targets to emit a short coverage statement naming what the objective asked for that its targets do not cover, and require that statement to appear in the execution log and the returned summary. This preserves the "controller chose, skill obeys" principle while removing the silence.

Pair it with an authoring-time signal: have handoff validation flag the high-risk shape — a long objective enumerating discrete checks alongside a short subroutine list — as a warning rather than a hard error, since the mismatch is a heuristic judgment and false refusals would be worse than the current failure.

Consider additionally making the orchestrator-side default explicit in the invoke contract: when the objective enumerates work, prefer omitting `subroutines` and letting the skill local-plan against it, reserving explicit targets for cases where the controller genuinely intends to constrain execution.

## Acceptance Criteria

- A handoff whose objective declares checks outside its selected targets produces a visible coverage gap in both the execution log and the returned summary.
- A verdict returned from a partially covering run cannot be mistaken for a full-coverage verdict by a reader who does not have the original handoff.
- Mandated exact ordered execution of named targets is unchanged when the objective and targets agree (regression-locked).
- The shape contract states the status of `objective` when targets are present, and the skill-side instruction block matches that statement.
- Subroutines remain forbidden from inspecting `handoff.subroutines`; the reconciliation lives in the dispatching or reporting layer, not the leaf.

## Constraints And Exclusions

- Do not weaken the mandatory-exact-execution rule for explicitly selected targets.
- Do not require the orchestrator to know a skill's full catalog before dispatching; the omitted-targets path must remain usable.
- The specific verification pass that exposed this, and its re-dispatch under a corrected handoff shape, are local remediation and out of scope.
- Detector-design and evidence-availability defects found by the same re-dispatched pass are tracked in their own issues, not here.

## Sanitized Evidence Summary

A deferred verification was dispatched with an objective enumerating five distinct checks plus two named subroutine targets that covered none of them. The worker executed the two targets exactly as the shape contract requires, returned a FAIL verdict derived entirely from one of those targets, and made no statement about the five unexecuted checks. The verdict's findings were subsequently adjudicated as false positives, meaning the run produced no true information at all while presenting as a completed gate. Re-dispatch with `subroutines` omitted and the same objective caused all five checks to execute and surfaced a real, previously unknown defect — confirming the objective was actionable all along and the loss was purely a dispatch-shape artifact.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/workflow/skill-shape-contract.md
- .claude/workflow/orchestrator/invoke-contract.md
- .claude/hooks/validation/validate-handoff-schema.ts
- .claude/hooks/pretool/pretool-agent.ts

## Doc/Code Tensions

- `skill-shape-contract.md` requires `handoff.objective` to be actionable only when targets are omitted, and states the objective is what the skill plans from in that case. It says nothing about the objective's status when targets are present, yet workers demonstrably read the objective as instruction in both cases. Production practice has outrun the documented contract (diverged).
- `invoke-contract.md` describes writing the handoff as a single act of expressing intent, with `objective` and `subroutines` presented as independent fields, giving no signal that populating the latter silently narrows the former (diverged).
