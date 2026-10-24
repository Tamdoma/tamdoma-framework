# Implementation report: handback-offer-evidence

Serial-solo run (plan waves hold one unit each): A implemented the plan itself; no worker sub-briefs.

## Changed files and reasons

- `.claude/hooks/infrastructure/effort-evidence.ts` — new exported `resolveHandbackOffer(transcriptPath, agentId, sessionId)` → `{state: offered|not-offered|unknown, detail}`. Strict own line parsing (any unparseable line → `unknown`; does not reuse `readTranscriptEntries`, which skips bad lines and the sibling leaf edits). Signals: `isMeta` user reminder `Your final report is delivered through SubagentHandback`, `attachment` `deferred_tools_delta` with `SubagentHandback` in `addedNames`, `isMeta` user `[handback-send-enforce]`, worker `SubagentHandback` tool_use; countermand `isMeta` reminder `SubagentHandback is not available in this run` withdraws. Signal-shaped entries whose `sessionId`/`agentId` do not name this worker resolve `unknown` (attribution failure), never `not-offered`. `TranscriptEntry` gains `attachment`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `StopConditionKind` gains `'offer-unknown'`; `AgentLifecycleEvent` gains frozen `offer` and `message` fields.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `AgentStopInput` carries `offer` + `last_assistant_message` instead of `permission_mode`; `evaluateAgentStopBefore` owes the handback only when the latest offer state is `offered` with no ledger handback, and pushes `offer-unknown` when the resolution is absent or `unknown`; `recordAgentStop` freezes the resolution and message on the stop event.
- `.claude/hooks/posttool/subagentstop-skill.ts` — resolves the offer once per stop; only `unknown` with a present path waits on `waitForForkComplete` and re-resolves; the resolution rides the judged stop.
- `.claude/hooks/scripts/recheck-completion.ts` — `replaySuspended` uses `latestStop.event.offer ?? resolveHandbackOffer(stop.agent_transcript_path, …)`; `judgedStop` helper; judged stop `message` feeds `terminalEvidence`/`effortEvidence.lastAssistantMessage` in `replaySuspended`, `replayDeferred`, `replayForkCompletion`; `conditionReason` names the offer reason and `offer-unknown` detail.
- `.claude/hooks/AREA.md` — ledger bullet gains the offer-evidence clause (the only doc naming the rule's inputs).
- `.claude/hooks/tests/fork-terminal-stop.test.ts` — recorded transcripts replace synthetic worker transcripts; replayed session ids are the real recorded ids; new criterion tests (per-signal, countermand, attribution, held-stop frozen evidence, unreadable transcript, p11 default/auto).
- `.claude/hooks/tests/phase-advance-replays.test.ts` — `synthPinnedTranscript` gains `ending` variants; seeded stops carry `offer`/`message` on ledger events; new replay legs (frozen-snapshot, re-resolution, unreadable-evidence, not-offered fork-completion/deferred rebuild); `defaultStopEvidence` emits a not-offered transcript ending on the stop message.
- `.claude/hooks/tests/subagent-stop-handler.test.ts`, `subagent-stop-completion.test.ts`, `checkpoint-skip.test.ts`, `foundation-split-acceptance.test.ts`, `session-lease-replay.test.ts` — fixtures aligned with the rule: each stop whose transcript shows a delivered `SubagentHandback` records the ledger handback first (`recordHandback` / spawned lifecycle receipt); transcript-unreadable delivery legs use readable empty transcripts (absent paths now suspend on `offer-unknown`, contract asserted in the new tests).

## Refresh record

- Base at pass start: `c71f316ec`; head before refresh: `25634d3ef` (4 leaf commits: `d507904c5` tests, `4808c2e93` product, `65150c0b3` AREA doc, `25634d3ef` Test-Change trailer commit).
- Fetched `origin`, rebased onto `origin/main` `da7b10fd5` clean (no conflicts; main had touched `effort-evidence.ts` and `phase-advance-replays.test.ts`). New `AKROGON_BASE`: `da7b10fd55d7bda680e2c254bc726812ae964cf3`; new head `0157d888c`. Criterion proofs rerun on the new head below.

## Proof results (run on committed head `0157d888c`, base `da7b10fd5`)

| # | Criterion | Command | Result | Log |
|---|---|---|---|---|
| 1 | p11 recording terminal everywhere, `auto` and `default` | `bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts` + `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts` | green: p11 default and auto legs stop 7 `completed`; drain leg completes on receipt; recheck snapshot leg `completed`; re-resolution leg claimed/completed with no handback text | `check-skill-fork-terminal-tests-1792449237550-2711004.log`, `check-skill-phase-advance-replay-tests-1792449245250-2730300.log` |
| 2 | offered, no handback → suspended naming the offer; p12 completes at the later stop | `bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts` + seeded recheck leg | green: `missing-handback` detail names `offered SubagentHandback and has not handed back`; p12 stop 21 `suspended`, stop 24 `completed` | same fork-terminal log |
| 3 | each offer signal alone; countermand withdraws | `bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts` | green: reminder/delta/enforce/tool_use variants suspend `missing-handback`; reminder+countermand completes | same log |
| 4 | non-meta offer text ignored; foreign attribution neither owes nor withdraws | same file | green: assistant/plain-user text → `completed`; foreign sessionId/agentId → suspended `offer-unknown`, never `missing-handback` | same log |
| 5 | post-hold evidence never terminalizes the held stop | same file | green: countermand appended post-hold leaves `completed_at` unset, `suspended_stop` carries `missing-handback` | same log |
| 6 | missing/unparseable/unattributable transcript → suspended; replay reports unresolved naming evidence | both files | green: handler suspends `offer-unknown`; recheck prints `unresolved: handback offer evidence unreadable (<detail>)` for all four variants | both logs |
| 7 | not-offered records replay in `replaySuspended`/`replayDeferred`/`replayForkCompletion`; judged stop message feeds effort and HALT | `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts` | green: seeded records complete/verify with `lastAssistantMessage` from the judged stop; HALT/`status: failed` legs refused | phase-advance log |

Red runs recorded at planning head: `check-skill-fork-terminal-tests-1792447620695-1542321.log` (7 fails on base), `check-skill-phase-advance-replay-tests-1792447660912-1574139.log` (4 fails on base), `check-skill-subagent-stop-tests-1792447629494-1557515.log` (initial effort-d red, retargeted in the same commit).

## Checks

- `akrogon verify` on committed head `0157d888c`: **green** (`verify leaf 0157d888cee72d308884e4acd8d7627993ec11d5: green`), `check-cheap-1792449281853-2742284.log`.
- `hooks:selftest` (4378 tests): green on pre-rebase head `check-hooks-selftest-1792448495001-2222016.log`; rebase introduced no source changes and the criterion proofs reran green on the new head.
- `hooks:typecheck`, `hooks:typecheck:state-fixtures`, `hooks:parity`, `contracts:verify`: green.
- Wall time: `hooks:selftest` ~71s; `fork-terminal-stop.test.ts` ~16s; `phase-advance-replays.test.ts` ~6s; `akrogon verify` (cheap) ~11 min.

## Blast radius found during implementation

Wider than mapped at synthesis: four more test files (`checkpoint-skip`, `foundation-split-acceptance`, `session-lease-replay`, `subagent-stop-completion`) replayed stops whose fixtures showed a delivered handback with no ledger receipt, or carried no transcript path. Aligned as described above; every file keeps its original contract assertion (verified evidence, early-stop source, checkpoint gate arming, etc.).

## check.fix — 2026-10-20 (F1 handed from B's review)

- Prior reviewed base `da7b10fd5`, prior reviewed head `ff266ff57`. Handed-off base `19818e28b` (main moved again; clean rebase), handed-off head `bf63db029`.
- F1 repaired: `f7a4dcdca` commits the test first (suspended-contract variants unparseable/missing/absent/foreign + ledger handback on the replay unreadable test), shown red on the unfixed product (`check-fix-F1-red-handler-*.log`, `check-fix-F1-red-replays-*.log`); `bf63db029` requires a known offer resolution independently of the ledger handback — a delivered handback no longer terminalizes unreadable offer evidence (criterion 6). Necessary nuance: an entry already holding a terminal stop without a later SubagentStart does not re-judge (preserves the duplicated-stop no-op contract).
- Proofs after repair on `bf63db029`: `check-fix-F1-post-rebase-1792450243539-3399495.log` (handler file 27 pass), `check-fix-F1-green-replays-*.log` (37 pass), `check-fix-F1-fork-terminal-*.log` (19 pass), `check-hooks-selftest-1792450218244-3287519.log` (4385 pass), `verify leaf bf63db0292fd66a23591b75dae3754b50191bcb4: green` (`check-cheap-1792450277339-3427493.log`).

## Known limitations

- Standing design limitation kept (B X1 dissent accepted at design): an offered run whose every offer signal was lost before the read completes `not-offered`; bounded by four independent host signals and the unparseable-line `unknown` rule.
- Committed probe recordings predate paged-context delivery fingerprints, so recording-backed completions finalize `blocked` on `context-delivery`; tests assert the rule-observable state (terminal vs suspended, conditions, frozen offer) rather than `passed`.
- Offer resolution retries `unknown` evidence with a present path after `waitForForkComplete`; a bound terminal stop also waits for its closing transcript entry before completion, as plan D4 requires.

## Slot B check.repair — 2026-10-20

Repair base/final head: `ff266ff57c0dd620fcc8c99f7663bcdc0e675810` → `60ca346293f200e0f6928132e8c15f777347a9f0`; repository base remains `da7b10fd55d7bda680e2c254bc726812ae964cf3`. No refresh or rebase.

F2 repaired in two commits: `99d13a9e2` adds one handler-boundary reproduction, shown red before the repair; `60ca34629` restores the existing terminal-path arrival wait (originally `d7c4356cc`, amended only to add the frozen-file citation the phase command required). The synthetic transcript is well formed and not offered, but its closing assistant entry arrives from a child process after 300ms. Before the fix the stop records unverified evidence; afterward the same stop records verified evidence without deferred progression. Unknown-resolution retry and suspended-stop behavior are unchanged. Existing fixture warnings about absent deliverable directories do not affect this arrival/evidence assertion.

Evidence (all logs under `implementation/`, read back with `akrogon log`):

- `check repair-B-F2-red: 1 check-repair-B-F2-red-1792449499326-2910217.log`: expected verified, received unverified on the unrepaired product code.
- `check repair-B-F2-green: 0 check-repair-B-F2-green-1792449511319-2912598.log`: same reproduction passes after the repair.
- `check repair-B-fork-terminal: 0 check-repair-B-fork-terminal-1792449539162-2914133.log`: planned command `bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts`, 19 pass.
- `check repair-B-phase-replays: 0 check-repair-B-phase-replays-1792449528471-2914139.log`: planned command `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts`, 37 pass.
- `check repair-B-stop-handler: 0 check-repair-B-stop-handler-1792449534428-2914131.log`: entire changed handler test file, 24 pass.

Required `akrogon verify` on committed head `d7c4356cc62eff4aecb75b29bf205d71f47c55ab`: green. Completed leaf receipt `3e070ace-7802-4512-bd4a-9f5f8bcfd849` records setup 0 and cheap exit 0, with `check-cheap-1792449573630-2930939.log`. Read back the check log and confirmed the completed receipt via `check repair-B-verify-result: 0 check-repair-B-verify-result-1792449635592-3027393.log`. No merge_checks run.

On final head `60ca34629`, `akrogon verify` exited 0 and printed `reuse receipt 3e070ace-7802-4512-bd4a-9f5f8bcfd849 tree=6f4c1366ee7a816546f8e2bf86a909d388912035`. The amendment changes only the commit message, so all proof inputs and the verified tree are identical.

F1 remains open and is handed to A: removing the ledger-handback bypass of unknown offer evidence also requires correcting the existing corrupt-transcript test's completion/release expectations. The check.repair skill assigns test-expectation corrections to A. Existing green tests do not prove criterion 6 for unreadable evidence with a ledger handback present.
