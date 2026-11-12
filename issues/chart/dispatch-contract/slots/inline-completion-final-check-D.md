# Final-shape check, fork inline-completion, option f, slot D

Read 2026-11-12 at HEAD d8314d882d. All evidence is tier better-than-training (code read today). Paths are under `.claude/`.

## 1. Can recheck-completion take an inline kind
Yes, with four corrections. `completeDispatchResult` itself does not need a worker, a pin or a tool output: a null pin gives `guarded = false` and stays eligible (`hooks/posttool/skill-completion.ts:715-739`), and the log path comes from the handoff.
- C1 The inline kind must call `completeDispatchResult` without `recheck: true` on the first run. With `recheck: true` an unclaimed record returns null (`skill-completion.ts:198-203`).
- C2 The inline kind must be chosen before the unclaimed branch. Today every unclaimed record goes to `replayForkAttempt`, which needs worker terminal proof (`hooks/scripts/recheck-completion.ts:912-917`).
- C3 The inline kind must also own the killed replay. If Return runs before the log lands, the record is finalized "killed run". The next run gets `kind === 'killed'` and goes to `replayForkCompletion` (`recheck-completion.ts:919-921`), the fork route.
- C4 With no tool output, `evidence` is undefined and `matchHaltSignal` never runs (`skill-completion.ts:209-210`, `:335`). An inline skill's HALT or failed status is judged only from log facts. Say so in the leaf, or pass the Return text to the command.

## 2. Record and window open from launch to the command
- C5 "posttool does nothing" is too wide. Keep `stampDispatchForked(window_key, false)` (`hooks/posttool/posttool-skill.ts:228-231`). `isNeverForked` needs that stamp (`hooks/infrastructure/hook-state-tracking.ts:1409-1413`), and `workflow/scripts/advance-phase.ts:432` and `:509` and `workflow/scripts/stop-excluded-worker.ts:486` read it. Without it the open inline record looks like a worker that may still be running.
- C6 The open record widens the #580 hold. `stampOverlapRoots` stamps every dispatch admitted while another record is uncompleted (`hook-state-tracking.ts:384-396`). Today the inline record completes at launch, so it never overlaps. Under f it stays open through operator asks, so any dispatch with intersecting roots admitted meanwhile is held. Remover: a probe that neither skill's routes dispatch another skill mid-run, plus the hold-exit work from this chart's #580 fork.
- C7 One-hour limits. The window expires at `now + 3_600_000` for every dispatch (`hook-state-tracking.ts:86`, `:278`). A direct-mode record that is not completed is pruned at `opened_at + 1h` (`:498-507`). Blueprint records of the current phase are exempt. `recheck-completion.ts` `candidatesForStep` reads only `state.skill_dispatches` (`:172-184`), so a direct-mode inline run longer than one hour finds no record at Return. dev-build-emdash's operator asks make that likely. Remover: a done-criterion for a run over one hour in both modes.
- Pretool reconcile, checkpoint arming, lease and slot release, operator prompt hook: none. The checkpoint gate arms from the completion, which the command runs.

## 3. Does advance-phase refuse with the recheck command
- C8 No, not in the main case. For a phase that is neither checkpoint nor parallel, the check for zero completed records comes first and prints only "this phase advances from its completion" (`advance-phase.ts:860-866`). The unfinished-record refusal with `recordReplayHint` comes after it (`:867-870`), so it is reached only when another record of the phase already completed. Remover: swap the two checks, or pitfall (1) fails its own done-criterion.
- C9 6 of the 9 phases are checkpoint phases. `advance-phase.ts:839-841` refuses them with "advances on the operator approval path" and no recheck command. I did not read what checkpoint approve prints when no gate is armed. The leaf must show that message names the recheck command too.

## 4. Anything else
- C10 Pitfall (2) wording. A second run refuses only after a pass ("completion already passed", `recheck-completion.ts:787-791`). After a blocked first run the second run judges again, which is the wanted behavior for a fixed log.
- My standing dissent (fork the two skills): withdrawn. dev-build-emdash's mid-run operator asks answer it.

## Verdict
Accept f with named corrections C1, C2, C3, C5 and C8 as required parts, and C6, C7 and C9 as done-criteria.
