# Brief: handback-offer-evidence

## What

The terminal-stop rule requires a worker's handback only when the worker's transcript shows Claude Code offered SubagentHandback, instead of whenever the stop's permission mode is `auto`. The stop handler, the held-stop drain and the replay share that one resolution, and an unreadable transcript keeps the stop suspended.

## Why

Tamdoma/tamdoma-framework#305: Claude Code 2.1.303 does not offer SubagentHandback to every auto-mode fork. Workers it never offered the tool to finish on plain text, and `evaluateAgentStopBefore` marks every such stop `missing-handback`, so the phase never advances and `recheck-completion.ts` cannot pass.

## Done-criteria

1. A stop whose worker transcript is the committed p11 fork recording (`.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-p11-fork.jsonl`, no host offer evidence, unchanged) and that passes the shell, child, later-start and arrival tests is terminal at the stop handler, the held-stop drain and `recheck-completion.ts`, with the stop's `permission_mode` set to `auto` (synthetic stop field) and to `default` alike; on the base commit the `auto` case is suspended with `missing-handback`.
2. For the committed p6, p10 and p12 fork recordings in `.claude/hooks/tests/fixtures/fork-terminal-stop/`, a stop judged with offer evidence in effect and no successful handback recorded before it is suspended with a reason saying the worker was offered SubagentHandback and has not handed back; a stop is terminal only when the handback and the shell, child, later-start and arrival tests all pass, so p12 stays suspended at the fork's stop after its handback while its child is resumed and completes only at the later qualifying worker stop (A,B).
3. Each offer signal alone makes the handback owed: the reminder entry, a `deferred_tools_delta` adding SubagentHandback, a `[handback-send-enforce]` entry, a SubagentHandback tool_use by the worker (hand-written variants of p11, labelled synthetic). A later countermand entry after a reminder makes it not owed.
4. Offer text inside an assistant entry or a user entry without `isMeta: true` does not count as offer evidence, and offer or countermand entries carrying another sessionId or agentId neither make a handback owed nor withdraw the selected worker's offer (A,B).
5. Offer or countermand evidence written after a held stop does not make that earlier stop terminal (A,B).
6. A missing transcript, a transcript with an unparseable line, or one failing attribution leaves the stop suspended, and the replay reports unresolved naming the unreadable handback evidence.
7. A ledger record whose worker was not offered a handback replays through `recheck-completion.ts` in each ledger branch that completes or re-verifies it (`replaySuspended`, `replayDeferred`, `replayForkCompletion`): effort rebuilds from the judged stop's final assistant message, and a HALT or failed final report is still refused (A,B).
