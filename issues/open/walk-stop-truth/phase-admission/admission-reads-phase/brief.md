# Brief: admission-reads-phase

## What

Delete `currentPhaseDoneLogPath`, its "Next slot allowed: DONE log exists for current phase" branch and `hasDoneLog` from `.claude/hooks/validation/validate-phase-sequence.ts`. Admission reads only the saved phase in `state.md`, which only completion advances. The refusal names the open phase, and adds its recheck command only when an open record exists for it: a dispatch record of that phase with `completed_at` unset or `completion_outcome` other than `passed`. `recheck-completion.ts` `eligibility` says "phase <x> is not current (<y>)" for a phase mismatch instead of "completion already passed". The pre-entry refusal (`opened_at > phase_entered_at`) stays.

## Why

#859: a DONE log on disk admits the next slot while completion has not advanced the phase, so the next dispatch runs, `checkedProgression` refuses it, and the recheck says the completion already passed, which is false. Two facts for one position produce a wasted paid run and a misleading message. One fact removes both.

## Done-criteria

1. A next-slot dispatch is refused while the saved phase has not advanced, even with a DONE log for the current phase on disk; same-slot, backward and recorded-skip dispatches are admitted as before. Proof: own tests, the refusal failing before the change.
2. The refusal names the open phase, and names its recheck command only when an open record exists for it. Proof: own tests, one with and one without an open record.
3. A `recheck-completion.ts` call for a phase that is not current prints "phase <x> is not current (<y>)". Proof: own test.
4. The deleted branch's allow tests are removed with their reason, and no file names `currentPhaseDoneLogPath` or `hasDoneLog`. Proof: grep.
