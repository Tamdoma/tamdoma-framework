# Batch-writer dispatch contract — slot B answer

## Answer

Yes, it relates directly. The `subroutines: [batch/batch-writer]` declaration on `content-writing-execution` and the authored-dispatch test conflict only on the Agent lane, and the Skill-lane rebuild removes both halves of the conflict. The rebuild is a seed, not committed work, so the fix cannot wait for it — but the fix should be shaped so the rebuild deletes it rather than fights it.

## Evidence

**The conflict is Agent-lane machinery.**

- `validate-parallel-execution.ts:377` requires `batch_id`, `manifest_path`, `batch_assignments_path` on any `batch/*` subroutine dispatch; `:449-455` blocks with `batch-inputs-missing` when they are absent.
- Those inputs are prep outputs, not dispatch-time facts: `write-content/subroutines/prep/extract-unit-specs.md:773-775` writes `_batch-assignments.yaml`; `batch/batch-writer.md:55` says the three keys are "identity only, not read" by the worker.
- The mirror rules that forced the declaration live in `validate-handoff-schema.ts:245` (`phase-subroutines-not-carried`) and `:249` (`handoff-subroutines-without-phase-controller`). L18 in `issues/history/learnings-2026-09-08/2026-09-08-session-learnings.md` records that live dispatch failed the second rule without the declaration.

**The rebuild deletes this exact machinery.**

- `issues/open/rebuild-on-skill-lane.md:56` (A5): "Delete `batch/*` subroutines and `_shared/subroutines/batch/batch-writer-base.md`; the batch skill's Task section is the contract." The declaration the test chokes on is slated for deletion.
- `issues/open/rebuild-on-skill-lane.md:62` (A8): every `parallelizable: true` phase splits into prep / execution (batch skill) / finalize. The batch inputs the hook demands are produced by the prep phase and carried in `inputs.units[]` (`:39`), never declared on the phase.
- `issues/open/forked-skill-worker-with-injected-libraries.md:78-79` (nuisances 4-5): on the Skill lane the blueprint phase had to *drop* its subroutine list and change `skill: write-content` to `skill: write-batch` — the opposite of what 485c6835e did. `:170` notes `phase-subroutines-not-carried` and the handoff-schema subroutine checks "have no job" once the orchestrator names nothing.
- `issues/open/rebuild-on-skill-lane.md:279` (F19): "Batch skills and manual phases have no catalog and are unaffected; their conditional `!` lines load per-unit subroutines on data conditions." Under the rebuild's own route rules, a batch phase legitimately declares no route — which is exactly the exemption the authored-dispatch test needs.
- `issues/open/rebuild-on-skill-lane.md:292-294` (F20) records the same defect class already observed live: the `mockups` phase route was "not dispatchable as shipped" because batch subroutine inputs (`batch_assignments_path`, `manifest_path`) are produced by prep, so a route listing them "is rejected at dispatch by the required-path-exists rule." The test failure is the static-test twin of that live observation.
- `issues/open/rebuild-on-skill-lane.md:290` (D11) proposes dropping `handoff.subroutines` entirely, which would retire both mirror rules and the declaration.

## How to shape the decision

Frame it as: **what does the authored-dispatch test do about batch-route phases on the Agent lane, given the rebuild removes the concept?**

- **O1 — Exempt batch-route phases from the authored-dispatch test** (recommended). The test's premise — an authored phase dispatches with empty inputs — is false by construction for `batch/*` routes, whose inputs are prep outputs. The rebuild confirms this is the intended end state (batch phases declare no route; per-unit selection moves to conditional `!` injection). Exemption is a test-only change, keeps the blueprint declaration that live dispatch needs today, and leaves nothing for the rebuild to unwind.
- **O2 — Fixture the batch inputs in the test.** Makes the test green while entrenching the Agent-lane contract the rebuild deletes: it asserts a dispatch shape (batch inputs authored at phase-declaration time) that cannot occur live, since the paths do not exist before prep runs.
- **O3 — Revert the declaration.** Re-breaks live dispatch (L18) and contradicts the rebuild direction only superficially — the rebuild removes the declaration *and* the rule requiring it together; removing one without the other is the broken middle state.
- **O4 — Defer to the rebuild.** The rebuild is a seed with no scheduled leaf; selftest stays red and cannot become blocking. Not viable for this chart's goal.

Carry into the chart: when the rebuild lands, this decision's mechanism (the exemption) becomes dead code along with the declaration — worth one line in the decision file so the rebuild leaf knows to delete both.
