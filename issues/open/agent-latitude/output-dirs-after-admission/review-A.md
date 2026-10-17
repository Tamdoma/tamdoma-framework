# Review A: output-dirs-after-admission

Base: 4eb9edec683936980a17d0847b046959c891e41b. Reviewed head: 29eed185638b0bea7a68effab3835100328048f4.
Debate: no. Positions and rebuttals are absent, as expected.

## Evidence
- Criteria 1 to 5: `bun test ./.claude/hooks/tests/pretool-skill.test.ts` exits 0 on 29eed1856, 44 pass (implementation/check-criteria-1792159244809-1666076.log).
- Deliberate break of D4 turns criterion 3 red (implementation/check-red-break-abandon-1792159226685-1663392.log).
- Window and slot regression exits 0 (implementation/check-window-slot-1792159241885-1664766.log).
- checks.cheap through `akrogon verify` is green on 29eed1856 (implementation/check-cheap-1792159273612-1667566.log).
- No rerun was needed. The diff has not changed since these runs.

## Diff against plan
- D1: creation sits after `openDeclaredOutputAuthority` and before `storeExpectedPin`, inside the `try`. Nothing else moved. Matches.
- D3: a mkdir error throws with the target and the OS message. The catch prints it and refuses. Matches.
- D4/D5: `windowKey` is set only after the window opens, and the catch abandons the window and the `skill_dispatches` record. A replaced earlier record was already archived by `preserveAttemptRecord` inside `openDeclaredOutputWindow`, so abandoning the new record loses no history.
- The old guard was `if (invocation.handoff)`. The new one is inside `if (invocation.handoffPath && invocation.handoff)`. `normalize.ts:70-74` sets `handoff` only when `handoffPath` is set, so no path that used to get directories is dropped.
- D8 outside-repo skip is unchanged. D9 comment is updated.
- Test-Change 84fab8097: the retry reuses the failed session. The cited real output shows a session-lease refusal, and the lease is kept unchanged by admission 1.2. The source holds.
- No AREA.md is in the diff.

## Fix
- F1. `.claude/workflow/orchestrator/invoke-contract.md:127` still says `pretool-skill` "creates the declared output directories, and opens the handoff's path-scoped declared-output window". That is the old order. Source: `orchestrator.md:9` sends readers to this page ("See invoke-contract.md") as the contract. Consequence today: the contract page contradicts both the code (`pretool-skill.ts:363-383`) and `orchestrator.md:9`, so an agent reading the contract learns that directories exist before the window and before admission ends. Gap: the plan checklist says no doc other than `orchestrator.md` is affected, and implement requires every doc the diff makes stale to be updated. Repair: swap the two clauses to match `orchestrator.md:9`.

## Nit
- N1. If `releaseSlotDispatch` throws inside the catch, `abandonDeclaredOutputWindow` does not run, and the hook exits without the fail-closed message. This order existed before for the slot release alone. It is deferred because no realistic source of a release failure after a successful claim in the same lock domain was traced. A real state-lock timeout reproduced on that path would promote it.

## Verdict
fix (F1)
