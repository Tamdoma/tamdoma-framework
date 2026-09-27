# Brief 4: hook check first, parallel and gate returns

## 1. Goal

Make the hook refuse stale work before any side effect. Plan D4 (check first inside `withProgression`, slot plus strict time), D5 part (consume `opened_at`), D6 part (`parallelizable` plus `repairs_with` never advance from the hook).

## 2. Numbered acceptance criteria

1. The check passes only when the matched phase index is a member of the current slot and `opened_at > phase_entered_at`; equal tick refused; active blueprint state without finite `phase_entered_at` stops with the brief-2 message.
2. On check failure exactly one INFO line names the dispatched phase, the current phase, and both times, and nothing else happens: no checkpoint gate, no cohort mark, no advance, no Git signal.
3. Check runs before checkpoint arming, cohort marking, parallel return, and Git signals, all inside `withProgression`; Git signals emit after return and only for a validated transition.
4. `parallelizable: true` or `repairs_with` set returns before `finalizeBlueprintProgression` exactly as `waitForParallelWorkers` does today; checkpoint phases set the gate with no advance; cohort members record and advance the slot only when every member is recorded.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/posttool/posttool-core.ts` (resolve near :300, checkpoint near :325, cohort near :353, parallel near :369, finalize near :379, process near :398)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`withProgression` plus advance from brief-2)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/posttool/skill-completion.ts` (`SkillCompletionInput.opened_at` from brief-3)
- Copy pattern: current `waitForParallelWorkers` early-return shape for the `repairs_with` return.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `posttool-core.ts` only: reorder `processBlueprintProgression` to resolve, then enter `withProgression` where the check runs first; thread `opened_at` from the progression context (extend `ProgressionContext` with `opened_at: number | null`); keep `getMatchedPhaseIndex` unchanged; add the `repairs_with` early return beside the parallel one; move `emitBlueprintGitSignals` to after the `withProgression` return on validated transitions only.
- Check inputs: `matchedIdx` from existing resolution, current slot from `computePhaseSlots` plus `getSlotForPhaseIndex`, `snapshot.phaseEnteredAt`, `ctx.opened_at`.
- Refusal INFO: name dispatched phase, current phase, `opened_at`, `phase_entered_at`.

## 5. Do-not, reasons and exceptions

- Do not change `completeDispatch`, bind, registry, checkpoint internals, CLIs, guard, or resolver; other units own them. Exception: revised brief.
- Do not call `setCheckpointGate`, `initCohortTracker`, or `recordCohortPhaseCompletion` from inside `withProgression`; use the inline writes brief-2 provides. Exception: none.
- Do not weaken the strict `>` to `>=`; equal ticks are the restart bug. Exception: none.
- Do not run the full suite; section 7 only. Exception: none.
- Reasons restated: split ownership, single-callback lock order, and the equal-tick restart case are locked; the full suite belongs to B. Exceptions restated: revised brief authorizes change; otherwise return a mismatch.

## 6. Ordered steps

1. `posttool-core.ts` context plus check-first reorder (criteria 1-3): extend the context, move the check first inside `withProgression`, add a fail-first stale-completion test (p0 completion while at p1 changes nothing), show red then green.
2. Category returns plus Git placement (criteria 3-4): add the `repairs_with` return, keep checkpoint and cohort behavior, move Git signals after return.
3. Run section 7, paste output.
- Advisory size: about 1 file and under 8 turns.

## 7. Commands

Run from `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance` only:

```sh
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, stale-completion red/green evidence is pasted, and section 7 output is pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
