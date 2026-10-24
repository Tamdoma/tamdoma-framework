# Review A: handback-offer-evidence

- Base: `da7b10fd55d7bda680e2c254bc726812ae964cf3` (rebased head)
- Reviewed head: `ff266ff57` (4 leaf commits + 2 citation/trailer commits)
- Debate: `no` — direct synthesis from brief/design; no positions/rebuttal files expected.

## Judgment against plan D1–D11 and criteria 1–7

- Resolver (D1): `resolveHandbackOffer` in `effort-evidence.ts` parses its own lines strictly — any non-object or unparseable line returns `unknown` immediately (no reuse of `readTranscriptEntries`, which skips bad lines; the sibling leaf edits that helper, so no collision). Signals match the design lock: `deferred_tools_delta` `addedNames` containing `SubagentHandback`, offer/enforce `isMeta` reminders, worker `SubagentHandback` tool_use; countermand `isMeta` reminder withdraws; latest own signal wins. Signal-shaped entries with `sessionId`/`agentId` not naming this worker → `unknown` (attribution failure), matching criterion 4's "neither owes nor withdraws".
- Rule input (D2/D3): `AgentStopInput` drops `permission_mode`, carries `offer` + `last_assistant_message`; `offer-unknown` condition kind added; `AgentLifecycleEvent` freezes `offer`/`message`. A ledger handback short-circuits the obligation regardless of offer state — consistent with the locked rule (the handback arrived).
- Stop handler (D4): resolves once; only `unknown` + present path waits via `waitForForkComplete` and re-resolves. A resolved terminal stop no longer waits — per design Q8 and absorbed by the unverified/deferred evidence paths.
- Frozen evidence (D5/D6): `posttool-skill.ts` correctly untouched; `replaySuspended` consumes `latestStop.event.offer ?? resolveHandbackOffer(...)`; `judgedStop` message feeds `terminalEvidence`/`effortEvidence.lastAssistantMessage` in all three replay legs; `conditionReason` names the offer reason and `offer-unknown` detail.
- Docs: `AREA.md` ledger bullet names the new input; all paths it references exist (live listing run).
- Design exclusions honored: no `advance-phase.ts`, no `legacyTerminalEvidence` changes; `SuspendedStop`/`PendingSkillStop` keep `permission_mode` as retained (non-input) fields only.

## Test adequacy

Every criterion has a failing-first test committed before product code (`d929b09d1`), shown red on base: fork-terminal 7 fails (`check-skill-fork-terminal-tests-1792447620695-1542321.log`), replays 4 fails (`check-skill-phase-advance-replay-tests-1792447660912-1574139.log`). Proofs rerun green on the rebased head (`check-skill-fork-terminal-tests-1792449237550-2711004.log`, `check-skill-phase-advance-replay-tests-1792449245250-2730300.log`). `akrogon verify` green on `0157d888c`; `hooks:selftest` 4378/4378 green pre-rebase and no source changed in the merge. No test mocks the unit under test; the per-signal/attribution variants mutate copies of the real p11 recording — the smallest real boundary for the rule.

## Blast radius verified beyond the plan

`checkpoint-skip`, `foundation-split-acceptance`, `session-lease-replay`, `subagent-stop-completion` needed fixture alignment (ledger handback for transcripts showing delivered handbacks; readable empty transcripts where the contract is `transcript-unreadable`). Each keeps its original assertion contract.

## Findings

- N1 (Nit): `permissionMode` is still extracted and stored on `SuspendedStop`/`PendingSkillStop` as retained evidence even though nothing reads it as a rule input — dead-data carryover, deliberate for record compatibility; promote to a Fix only if a reader is found to re-judge it.
- N2 (Nit): `resolveHandbackOffer`'s `detail` strings are free text embedded in `offer-unknown` reasons; assert-level wording is pinned by tests today, so drift fails loudly — deferred.

## Verdict

**ready**
