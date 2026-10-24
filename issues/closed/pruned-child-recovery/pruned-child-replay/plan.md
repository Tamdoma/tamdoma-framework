# Plan: pruned-child-replay

One shared re-judge of the worker's latest recorded stop, fed by an optional absent-child transcript judge, replaces `ledgerRefusal` on all three replay routes in `recheck-completion.ts`. Live SubagentStop passes no judge and is byte-identical in behavior (C2e lock).

## Decisions

- D1 (Q1, locked 1a): a pruned child counts terminal only from its own transcript at `deriveAgentTranscriptPath(workerTranscriptPath, sessionId, childId)`, judged by `proveAbsentChildTerminal` in `.claude/hooks/scripts/recheck-completion.ts`: every non-empty line parses as an object; `resolveHandbackOffer(childPath, childId, sessionId)` is not `unknown`; `inspectWorkerTranscript` reports no open launches and a non-null `handbackMessage` (which already requires the last attributed entry to be the final call's successful handback result); that last attributed entry carries a parseable ISO `timestamp` strictly before the worker stop event's `at`. Untimed metadata records (`api-request-blob`, `api-request-shape`) never refuse; every other timestamp is not read. Any failure returns a `child-not-terminal` condition whose `detail` names the child and the specific reason; a retained entry is never judged by transcript (locked Q1/C2e).
- D2 (Q2, locked 2a): `evaluateAgentStopBefore(state, sessionId, agentId, stop, beforeAt, absentChildJudge?)` gains one optional parameter typed `(childAgentId: string) => { proof: RecoveredChildProof } | { reason: string }`. In the child loop it is consulted only when `state.agent_lifecycle[lifecycleKey(sessionId, child)]` is `undefined`; a `{ proof }` result is collected on `verdict.recovered_children`, a `{ reason }` pushes `child-not-terminal` with `detail = reason`. `AgentStopVerdict` gains `recovered_children?: RecoveredChildProof[]`; `RecoveredChildProof = { agent_id, transcript_path, transcript_sha256, handback_timestamp }` lives in `hook-state-core.ts` beside `StopCondition`. Live callers (`evaluateAgentStop`, `recordAgentStop`, drain) pass nothing.
- D3 (Q2 placement, locked correction): one helper `rejudgeLatestWorkerStop(state, dispatch)` in `recheck-completion.ts` holds the shared re-judge: bound `agent_id` required, worker lifecycle entry required, latest stop event + `noStartAfterStop`, offer = `stopEvent.offer ?? resolveHandbackOffer(workerTranscript, agentId, sessionId)`, `background_tasks` from `dispatch.suspended_stop`, `evaluateAgentStopBefore(..., latestStop.at, transcriptJudge)` where the judge closes over the derived child-transcript base path, session id and stop `at`. Returns `{ terminal: { evidence, lastMessage, entry, recovered } } | { refused: <already 'unresolved: ...' string> }`. `ledgerRefusal` and `judgedStop` are deleted; `replayDeferred`, `replayForkCompletion` and `replaySuspended` all route through it (deferred/fork keep the `ledger === null` → `legacyTerminalEvidence` branch untouched).
- D4 (Open question, terminal evidence): all three routes use one expression — `entry.handback?.message ?? latestStop.message ?? dispatch.suspended_stop?.last_assistant_message` — the suspended route's current `evidence` expression applied unchanged. Deferred keeps appending that message to its `toolOutput` `'Log: ...'` string; fork passes it as `terminalEvidence`; suspended is unchanged.
- D5 (Q3, locked 3a): `CompleteDispatchContext` gains `recovered_children?: RecoveredChildProof[]`; `EffortEvidenceRecord` gains the same optional field; `recordEffortEvidence` assigns `record.recovered_children = ctx.recovered_children` when defined, before `appendEvidence`. The replay sets it only when the re-judge reached a terminal verdict via the transcript judge, so a failed child proof never produces the field and a proven record may survive a later completion failure under the existing write order. No `agent_lifecycle` entry or event is created or rewritten by the recovery, and the worker's recorded stop keeps `suspended`.
- D6 (Open question, record readers): every reader of `effort-evidence.jsonl` — `latestEvidenceRecord` (recheck-completion.ts), `readEvidenceRecords` (effort-evidence-reconcile.ts), `readEvidenceRecords` helpers in tests — `JSON.parse`s each line and reads named fields; no schema validation runs on the file, so one extra optional key is accepted. `rebuildRecord`/`metaFromRecord` in effort-evidence-reconcile.ts do not carry the field forward into superseding records; accepted as designed (the proven record stands; reconcile only targets open deferred/pending ids).
- D7 (reason surface): `conditionReason` keeps every existing branch; for `child-not-terminal` it returns `condition.detail` (the generic detail already equals today's `background child <id> not yet terminal`, and judge details carry the case-specific reason each criterion-2 case needs).
- D8 (refusal wording): the judge emits case-specific `detail` for each criterion-2 case; the two transcript-ending failures (`transcript ends without a successful handback`, `an attributed entry follows the handback result`) share one check (`handbackMessage === null`) and one wording, since `inspectWorkerTranscript` intentionally collapses them — both name the child, which is what the criterion locks.

## Read-first

- `.claude/hooks/scripts/recheck-completion.ts` — `ledgerRefusal`, `replayDeferred`, `replayForkCompletion`, `replaySuspended`, `legacyTerminalEvidence`, `conditionReason`, `judgedStop`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `evaluateAgentStopBefore` (child loop ~line 1315), `deriveAgentTranscriptPath` (~line 58), `noStartAfterStop`, `recordSuspendedStop`, `pruneAgentLifecycle` (delete-only).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch.suspended_stop`, `SuspendedStop`, `AgentLifecycleEntry/Event`, `AgentStopVerdict` usage via `RecordedStop`, `DeferredProgression`.
- `.claude/hooks/infrastructure/effort-evidence.ts` — `inspectWorkerTranscript`, `resolveHandbackOffer`, `readTranscriptEntries` (skips bad lines — the proof parses strictly itself and does not change this), `EffortEvidenceRecord`, `TranscriptEntry` (no `timestamp` declared — read it as unknown on the last attributed entry only).
- `.claude/hooks/posttool/skill-completion.ts` — `CompleteDispatchContext`, `recordEffortEvidence`, `completeDispatchResult` (`ctx.recheck` claim rule, `effortEvidence` rebuild).
- `.claude/hooks/tests/fork-terminal-stop.test.ts` — temp-root/seed/RECHECK-spawn patterns to mirror; `fixtures/fork-terminal-stop/transcript-p6-child.jsonl` (successful handback tail), `transcript-p12-child.jsonl` (refused tail), untimed `api-request-blob`/`api-request` lines.
- `.claude/hooks/tests/lifecycle-prune.test.ts` — the locked C2e exclusion test.
- `learnings/LESSONS.md` — env-pin/module-cache lessons (2026-09-13 bun test `./` prefix; 2026-09-26 `--isolate` authoritative signal; 2026-10-15 `afterAll` cleanup; 2026-10-05 leaf worktree needs `bun install`).

## Interfaces

```ts
// hook-state-core.ts
export interface RecoveredChildProof {
  agent_id: string;
  transcript_path: string;
  transcript_sha256: string;
  handback_timestamp: string;
}

// hook-state-core.ts — on AgentStopVerdict? (verdict type is declared in
// hook-state-tracking.ts; the proof type goes in core beside StopCondition)
// AgentStopVerdict gains: recovered_children?: RecoveredChildProof[];

// hook-state-tracking.ts
export type AbsentChildJudgment =
  | { proof: RecoveredChildProof }
  | { reason: string };
evaluateAgentStopBefore(state, sessionId, agentId, stop, beforeAt, absentChildJudge?: (childAgentId: string) => AbsentChildJudgment)

// skill-completion.ts — CompleteDispatchContext
recovered_children?: RecoveredChildProof[];

// effort-evidence.ts — EffortEvidenceRecord
recovered_children?: RecoveredChildProof[];

// recheck-completion.ts
proveAbsentChildTerminal(childAgentId, sessionId, parentTranscriptPath, workerStopAt): AbsentChildJudgment
rejudgeLatestWorkerStop(state, dispatch): { terminal: {...} } | { refused: string }
```

Judge detail strings (each names the child id): `child <id> transcript missing or unreadable: <path>`; `child <id> transcript has an unparseable line`; `child <id> offer evidence unknown (<detail>)`; `child <id> transcript has open launches: <labels>`; `child <id> transcript does not end on a successful handback`; `child <id> handback result has no parseable timestamp`; `child <id> handback stamped at or after the worker stop`; `child <id> transcript path cannot be derived (no worker transcript on record)`.

## Waves

Serial-solo: every wave holds one unit (each unit depends on the previous), so implement-issue's rule has A implement alone, no workers.

- W1 U1 — `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`. `RecoveredChildProof`; `AgentStopVerdict.recovered_children`; optional `absentChildJudge` on `evaluateAgentStopBefore` (no caller passes one → C2e stays green). Lands first: U2 and U3 consume the types.
- W2 U2 — `.claude/hooks/infrastructure/effort-evidence.ts`, `.claude/hooks/posttool/skill-completion.ts`. `EffortEvidenceRecord.recovered_children`; `CompleteDispatchContext.recovered_children`; `recordEffortEvidence` attach. Compiles alone (optional field, no new caller). Depends on U1.
- W3 U3 — `.claude/hooks/scripts/recheck-completion.ts`. `proveAbsentChildTerminal`, `rejudgeLatestWorkerStop`, `conditionReason` detail change, the three route rewires, `ledgerRefusal`/`judgedStop` removal, one header-comment line naming transcript proof. Depends on U1+U2.

Shared test resource: none across units. The committed criterion tests in `.claude/hooks/tests/pruned-child-replay.test.ts` verify all units but are owned by no unit (already landed at plan time).

## Criterion proofs

| C | Observation / boundary | Before → after | Failure it catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 | New file `.claude/hooks/tests/pruned-child-replay.test.ts`, spawned `bun recheck-completion.ts --step --session --window --opened_at` against a seeded temp `.spec` (exit code + stdout; `skill_dispatches.completed_at`) — real script boundary, in-process state seeding only | replay exit 1 `unresolved: worker ... suspended`/`child-not-terminal` → exit 0 `completed` on all three routes (deferred / fork-completion / suspended) with a child transcript ending on a stamped successful handback plus untimed `api-request-blob` lines | Stored-outcome refusal or absent-child verdict still consulted on the re-judge path; child transcript not proven | `akrogon run-check --name pcr-criteria -- bun test --isolate ./.claude/hooks/tests/pruned-child-replay.test.ts` | seconds | any change under the owned surfaces |
| 2 | Same file: 7 seeded variants × the suspended route (plus a deferred and fork spot case), each rerun of the same recheck command | generic `unresolved` → `unresolved` naming the child with the case-specific reason | A proof hole silently accepted (each variant is a consequential negative) | same as C1 | seconds | same |
| 3 | Same file: retained non-terminal child + pruned second child with a passing transcript | base names both children `not yet terminal` → refusal names only the retained child | Transcript proof consulted for a child that has a ledger entry | same as C1 | seconds | same |
| 4 | Same file: worker-side seeds — start after stop, running shell, unmet handback, unknown offer | generic `latest recorded stop is suspended` → `still running` / `still running (shell id)` / `has not handed back` / `unreadable` | The re-judge dropping existing refusals | same as C1 | seconds | same |
| 5 | Same file: snapshot `agent_lifecycle` before/after, re-read worker stop outcome, parse latest `effort-evidence.jsonl` line | no `recovered_children` field, child entry absent → child entry still absent, worker stop still `suspended`, record carries `recovered_children[]` with agent id, transcript path, sha256 of file bytes, accepted handback timestamp; a proof-failed replay writes no such field | Recovery writing ledger entries/events or rewriting the stop; provenance lost on file change | same as C1 | seconds | same |
| 6 | Existing `C2e: a missing child still reads child-not-terminal (locked exclusion)` | green at base → green after (regression witness, not new coverage) | Live SubagentStop gaining transcript I/O or consulting the judge | `akrogon run-check --name pcr-c6 -- bun test --isolate ./.claude/hooks/tests/lifecycle-prune.test.ts` | seconds | any change under `hook-state-tracking.ts` |

Deliberate-break witness: accepting a handback stamped at-or-after the worker stop is itself criterion 2's stamped-at-stop variant — the test asserts refusal, so the break turns it red.

## Red evidence at plan.synthesis

`check pcr-criteria: 1 implementation/check-pcr-criteria-1792758778357-1670479.log` — 5/5 tests fail, all on the stored-outcome/absent-child refusal: `recheck-completion: unresolved: background child aChildPruned01 not yet terminal` (C1, C2, C5), `... aChildPruned02 not yet terminal; ... aChildPruned01 not yet terminal` (C3), `unresolved: worker aWorkerPruned01 latest recorded stop is suspended` (C4). Each named the intended refusal, confirming the seeded state reaches the pre-#361 refusal path.

`check pcr-c6: 0 implementation/check-pcr-c6-1792758783150-1670819.log` — 7/7 pass including the locked C2e exclusion (green witness at base, required green after).

Doc impact: no skill, agent, AREA or guide doc is affected. Only two code-adjacent comments change: the `recheck-completion.ts` header paragraph and the `evaluateAgentStopBefore` comment (each one sentence naming transcript proof).

## Environment

No credentials. `env: []`, `env_names: []` — nothing to check against `akrogon status`.
