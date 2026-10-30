# Brief: gate-runs-outside-hooks

## What

No hook executes a skill's declared verification gates; the worker runs one resumable gate-runner command as its last step, completion in every hook path consumes attempt-bound gate results, and missing results stay unrun and name the command.

## Why

#488: forked dev-build-astro completion ran 18 blocking gates (740 s of declared timeouts) inside the 8 s SubagentStop hook; the browser gates were killed with no run record and the phase could not close without a manual replay. Inline completions run the same gates inside the 8 s fail-closed admission hook (`pretool-skill.ts` reconcilePendingInline → `completeDispatch` → `runVerificationGates`).

## Done-criteria

1. A completion through PostToolUse, SubagentStop, TaskStop, PostToolUseFailure or inline reconcile at admission executes no gate script (red-first: base runs gates on each path).
2. (B,C) The gate-runner command, given a handoff path, resolves the live dispatch record (or, for recordless and direct-mode completions, the retained selector) and the enabled blocking gates applicable to its resolved route and phase, executes applicable gates lacking a current attempt-bound result, records each finished result with its outcome and session, window_key and opened_at, and refuses a missing or already-claimed live record.
3. A runner killed mid-suite and rerun runs only the gates still missing.
4. (B) Completion judges a complete current result set for the dispatch's applicable enabled blocking gates with the same verdicts as today; each required result that is missing or stale becomes unrun, the completion notice names a command executable for the attempt's current state (the runner before completion claims it, the validated recheck-completion or effort-evidence recovery command after claim or record loss), and phase close refuses until the required evidence exists.
5. A run recorded for another attempt of the same skill and phase is not consumed.
6. Retiring earlier findings and clearing unknown problems for a gate happens when completion consumes its own attempt's runs, not when the runner writes them.
7. Recordless or claimed inline recovery consumes retained gate evidence or names an executable outside-hook recovery path built from its retained inputs.
8. `recheck-completion.ts` and `effort-evidence-reconcile.ts` still execute missing gates themselves, outside the lease lock.
9. (B,C) A direct-mode completion (no dispatch record, no phase) records missing gates unrun with its retained selector, does not advance any phase, and the runner accepts that selector, using the skill name as the step.
