# Plan: crashed-child-stop

Slot A synthesis, plan.synthesis, 2026-11-18. Source: `brief.md`, `design.md` (binding decisions verbatim, K1 + corrections), standing design at `/home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md`. Criteria 1, 2 and 4 are reproduced defects (red before, green after); 3 and 5 are kept protections (green before and after). All proofs run at the hook boundary: real hook-state fixtures and real transcript files, handler calls or spawned hook processes. No env vars, no paid runs.

## Decisions

- **D1 — shared proof module.** `proveAbsentChildTerminal` moves verbatim (body, comment, signature) from `.claude/hooks/scripts/recheck-completion.ts` to a new `.claude/hooks/infrastructure/absent-child-proof.ts`. It keeps its `AbsentChildJudgment` return type (imported from `hook-state-tracking`) and its imports of `deriveSiblingAgentTranscriptPath`, `resolveHandbackOffer`, `inspectWorkerTranscript`, `isHandbackResult`, `TranscriptEntry`, `AgentLifecycleEvent` from their current homes — `hook-state-tracking` and `effort-evidence` — imported directly, not through the `hook-state.ts` barrel, to avoid the cycle the barrel would close. recheck deletes its own copy, imports the function, and keeps its closure `(childId, childEvents) => proveAbsentChildTerminal(childId, dispatch.session_id, parentTranscript, latestStop.at, childEvents, tasks)` exactly as today.
- **D2 — one re-judge entry point, proof never held.** The absent-child judge runs inside `evaluateAgentStopBefore` (existing `childJudge` parameter), invoked freshly at each consumer point; nothing stores a proof across the receipt race. The proof holds only for the instant it is judged, so a child launched after the worker stop and before the receipt is naturally re-seen as live ledger state at drain time (criterion 4). Both call sites go through one exported helper in `absent-child-proof.ts`:

  `rejudgeSuspendedWorkerStop(state, sessionId, agentId, stop: { offer, background_tasks, at }): AgentStopVerdict`

  which calls `evaluateAgentStopBefore(state, sessionId, agentId, { offer, background_tasks }, stop.at, (childId, childEvents) => proveAbsentChildTerminal(childId, sessionId, workerTranscriptPath, stop.at, childEvents, stop.background_tasks))`. The helper takes `workerTranscriptPath` as an additional parameter. It re-judges the whole rule; the judge entry only fires for children the ledger cannot prove terminal (existing behavior).
- **D3 — live stop path.** In `handleSubagentStop` (`subagentstop-skill.ts`), after `resolveDispatchByAgent` finds the dispatch and `recorded.outcome === 'suspended'`, re-judge only when every recorded condition is `child-not-terminal` (the "handback and shell obligations met" gate from the design — any `missing-handback`, `offer-unknown` or `shell-running` condition means the worker's own obligations are unmet, so no transcript reads run). Stop inputs for the re-judge: `offer` from the fresh `resolveHandbackOffer` result already in scope (the stop event's frozen snapshot is the same resolution), `background_tasks` from the stop payload, `at` = `recorded.at`, `workerTranscriptPath` = `agentTranscriptPath`. If the re-judge is terminal: complete the dispatch through `completeDispatch` passing `recovered_children` from the verdict (same `terminalEvidence`/`effortEvidence` shape the existing terminal path passes). If still suspended: `recordSuspendedStop` with the re-judged conditions (they carry the proof's refusal reasons, better than the ledger's generic line), then the notice rule (D5). Return values: 'completed' or 'suspended' as before.
- **D4 — receipt drain path.** In `posttool-skill.ts`'s `held` branch: when `held.rule_outcome === 'suspended'` and `stillLatest`, and `held.conditions` are all `child-not-terminal`, re-judge before `recordSuspendedStop`. Re-judge inputs are read off the ledger stop event the held stop indexes (`held.stop_event_index` → `entry.events[index]` gives the frozen `at` and `offer`), plus `held.background_tasks` and `held.agent_transcript_path`. If the re-judge is terminal: `completeDispatch` with `recovered_children` and `evidenceSource: 'early-stop'` as the existing terminal drain does. If still suspended: `recordSuspendedStop` with the re-judged conditions, then the notice rule (D5). When `!stillLatest` the existing 'held stop superseded' condition path is untouched (no judge, no notice — the worker resumed, live work). `holdPendingStop` and `PendingSkillStop` need no new field: `conditions`, `stop_event_index`, `agent_transcript_path`, `background_tasks` already ride the held record; `at`/`offer` come from the ledger event.
- **D5 — notice rule, one writer, dedup key.** A suspended stop queues a notice only when (a) the re-judged verdict is suspended and every condition is `child-not-terminal`, and (b) no suppressor: no condition `id` appears in the stop's `background_tasks` snapshot `id`s (a listed child is live work, correction B/D), and no condition `detail` names an unresolved Agent launch — matched on the `open launches:` line containing `Agent child` (the label `inspectWorkerTranscript` writes; `Bash background task` launches are exactly what the snapshot resolution exists to close, so they keep their notice). The queue writer is a new `queueSuspensionNotice(windowKey, line, key)` in `hook-state-tracking.ts` that under `mutateHookStateStrict` sets `dispatch.notice_pending = true` and `dispatch.notice_line = line` without touching `completed_at` (the existing completion publisher sets `completed_at` inside `finalizeDispatch`, so it is not reused — correction B/C), records `dispatch.suspension_notice_key = key`, and no-ops when `suspension_notice_key === key` already or `completed_at` is set. **Dedup key (answers "the key the dedup rule uses for same conditions")**: `JSON.stringify` of the re-judged `conditions` array in launch/ledger order — the ordered triples `[kind, id ?? '', detail]`. One field on `SkillDispatch`: `suspension_notice_key?: string` in `hook-state-core.ts`. The notice line names the skill, each condition's child and detail, and the attempt's `replayCommand(dispatch)`, e.g. `Skill <skill> suspended on background children: child <id> <reason>[; child ...]. Replay: <command>`. Queued on the live dispatch record (never the retired map — the record is open), so `takeCompletionNotices` and `takePendingNoticeForLog` both see it through `completionNoticeRecords`.
- **D6 — userprompt drain order.** `handleTaskNotification(prompt, controls)` gains the session id (already threaded into `dispatchPrompt`). Before it reports the batch line it drains the session's pending notices: order is `takePendingNoticeForLog` first (its 'drained'/'pending'/'none' verdict on the notification's log path is unchanged), then `takeCompletionNotices(sessionId)` to collect anything else pending — the suspension notice has a `log_path` on its record only when the dispatch carries one, and is drained regardless of the notification's log match. Output: pending log-matched lines (or the generic batch line) followed by the session lines; a 'drained' verdict with no session lines still suppresses (3b semantics). Every session line is emitted once, before or beside the batch report it precedes — never swallowed by the notification's own batch line.
- **D7 — ledger events stay suspended.** `recordAgentStop`/`evaluateAgentStop` keep their ledger-only behavior (no judge parameter added to `recordAgentStop`; C's correction bound in design: no transcript reads inside the ledger lock, `recovered_children` provenance preserved). The ledger event recorded at stop time stays `suspended` even when the judge rescues the completion — consistent with recheck's existing behavior (criterion 5 test: "the recorded worker stop still reads suspended"). `evaluateAgentStop`'s no-judge default and lifecycle-prune's C2e exclusion are unchanged.
- **D8 — no second copy of the proof.** recheck's `proveAbsentChildTerminal` function and its doc comment are deleted; recheck imports it. A plan test asserts structurally that the function is defined exactly once across `.claude/hooks/` sources and that recheck resolves it to the infrastructure module.
- **D9 — docs.** `.claude/hooks/AREA.md` ledger line gains one clause naming the shared absent-child proof module. `.claude/workflow/orchestrator/invoke-contract.md`'s notice paragraph (line ~120) gains one clause naming the suspended-stop notice. No other doc names this surface.

## Answers to "Open for the plan"

- **Where stop-before-receipt holds the proof:** nowhere — it is never stored. The judge re-runs at receipt drain against the ledger stop event's frozen `at`/`offer` and the current child ledger state (D2, D4). This is what makes criterion 4 mechanical rather than a stored-invalidation problem.
- **Dedup key for "same conditions":** serialized ordered `[kind, id ?? '', detail]` triples of the re-judged conditions, stored on the dispatch record as `suspension_notice_key` (D5).

## Read-first paths

- `.claude/hooks/scripts/recheck-completion.ts` — `proveAbsentChildTerminal` (~line 313), `rejudgeLatestWorkerStop`, all call sites.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `evaluateAgentStopBefore`/`evaluateAgentStopOnMap` (~1877), `recordAgentStop` (~1970), `evaluateAgentStop` (~1943), `holdPendingStop`/`drainPendingStop`/`persistForkedSkillReceipt` (~2027–2160), `replayCommand` (~1949), `recordSuspendedStop` (~2019), `takeCompletionNotices`/`completionNoticeRecords`/`preserveCompletionNotice`/`finalizeDispatch` (~937–1010).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch` (`notice_pending`, `suspended_stop`, ~505–514), `PendingSkillStop` (~557), `SuspendedStop`, `StopCondition`, `RecoveredChildProof` (~535), `AgentLifecycleEvent` (`offer` freeze).
- `.claude/hooks/infrastructure/effort-evidence.ts` — `inspectWorkerTranscript`/`OpenLaunch` (`Agent child`/`Bash background task` labels ~562–568), `resolveHandbackOffer`, `isHandbackResult`.
- `.claude/hooks/posttool/subagentstop-skill.ts` — the suspended branch to re-judge in.
- `.claude/hooks/posttool/posttool-skill.ts` — `persistForkedSkillReceipt`/`held` drain (~150–190).
- `.claude/hooks/userprompt/userprompt-controls.ts` — `handleTaskNotification`, `takePendingNoticeForLog`, `drainCompletionNotices`, `dispatchPrompt`.
- `.claude/hooks/posttool/skill-completion.ts` — `CompleteDispatchContext.recovered_children` (~139), `completeDispatch`/`completeDispatchResult`, evidence write (~734).
- Tests: `tests/subagent-stop-handler.test.ts` (in-process `handleSubagentStop`, seeding), `tests/subagent-stop-completion.test.ts` (spawned hooks: `runPosttoolReceipt`, `runUserprompt`, 3a/3b notice cases), `tests/pruned-child-replay.test.ts` (`childTranscriptLines` variant builders, `seedLedgerEntry`/`ledger-harness`, ledger-mode convert), `tests/lifecycle-prune.test.ts` (C2e exclusion), `tests/userprompt-controls.test.ts`, `tests/harness/ledger-harness.ts`, `tests/harness/paged-prompt.ts`.
- `learnings/LESSONS.md` — reviewed; the ledger/seeding lessons (2026-10-10 env-pin, 2026-09-13 `./` prefix on `bun test`, 2026-10-17 stop-event order) inform fixture style only; none is applied or retired by this leaf.

## Interfaces

- `proveAbsentChildTerminal(childAgentId, sessionId, workerTranscriptPath: string | null, workerStopAt: number, childEvents: AgentLifecycleEvent[], workerStopTasks) → AbsentChildJudgment` — moved unchanged to `infrastructure/absent-child-proof.ts`.
- `rejudgeSuspendedWorkerStop(state, sessionId, agentId, stop: { offer?: AgentStopInput['offer']; background_tasks?; at: number }, workerTranscriptPath: string | null) → AgentStopVerdict` — new in `absent-child-proof.ts`.
- `queueSuspensionNotice(windowKey: string, line: string, key: string) → void` — new in `hook-state-tracking.ts`, re-exported through `hook-state.ts`.
- `SkillDispatch.suspension_notice_key?: string` — new field, `hook-state-core.ts`; `PendingSkillStop` unchanged.
- `handleTaskNotification(prompt, controls, sessionId)` — signature gains `sessionId`; `dispatchPrompt` passes `result.data.sessionId`.

## Condition trace (decisions vs done-criterion conditions)

- **C1 (child proven ends → complete, both orders, record carries proof):** D3/D4 gate the judge behind all-`child-not-terminal` recorded conditions, so the judge runs exactly once the handback/shell obligations pass; `recovered_children` flows through `ctx` → `recordEffortEvidence` → `record.recovered_children` (existing plumbing, line ~734). Violation class: a re-judge that skips `evaluateAgentStopBefore`'s own condition set could complete on stale handback/shell state — the helper always runs the whole rule, and the tests assert `missing-handback`/`shell-running` never reach the judge.
- **C2 (unproven child → suspended, one notice naming child/condition/replay, no duplicate, open dispatch, later stop completes):** D5's writer is the only emit point for this notice class; the key field makes the second identical stop a no-op; the writer never sets `completed_at`; a later terminal re-judge runs `completeDispatch` whose `finalizeDispatch` overwrites `notice_pending`/`notice_line` with the completion line (the suspended notice is superseded, per "a later stop that completes still publishes its completion"). Risk: `finalizeDispatch` also writes `suspension_notice_key`? No — the field is only read by the writer; a completed record never re-queues because `completed_at` blocks it.
- **C3 (own obligations unmet or live child → no notice):** D3/D4's all-`child-not-terminal` gate keeps `missing-handback`, `offer-unknown`, `shell-running` conditions off the judge and off the notice. D5's suppressors cover the snapshot-listed child and the Agent-launch refusal. The superseded-held-stop (`!stillLatest`) path produces a `child-not-terminal` condition through the existing fallback — suppressed because the drain never reaches the notice rule for it? No: the fallback feeds `recordSuspendedStop` directly, before/without the notice call (explicit in D4). Each of the four sub-conditions gets a dedicated case.
- **C4 (child launched after stop, before receipt → old proof void):** D2's no-storage rule plus `evaluateAgentStopBefore`'s `launched_agents` loop, which judges every recorded launch — the post-stop child is in `launched_agents` at drain time, its transcript either cannot prove an ending before the stop `at` or its recorded start postdates any earlier ending ("transcript ending predates a recorded start") — refusal, suspension stands, no completion, no proof written.
- **C5 (recheck keeps results, no second copy):** D1's verbatim move keeps the proof's semantics; the existing `pruned-child-replay` suite (21 cases over all three replay routes plus the refusal matrix) is the standing proof; a structural test pins the single definition.

## File/criterion checklist

Legend: P = product, T = tests. All tests in one new file `.claude/hooks/tests/crashed-child-stop.test.ts` (fixture builders copied from `pruned-child-replay`/`subagent-stop-handler`; spawned hooks where the assertion is a wire boundary, in-process where it is state).

### Wave 1 (independent)

- **U1 — shared proof module.**
  - P: new `.claude/hooks/infrastructure/absent-child-proof.ts` (moved `proveAbsentChildTerminal` + `rejudgeSuspendedWorkerStop`); `.claude/hooks/scripts/recheck-completion.ts` (delete copy, import).
  - Owns: those two files.
  - Criteria: 5.
  - Prereqs: none.

- **U2 — notice queue writer + dedup field + drain order.**
  - P: `.claude/hooks/infrastructure/hook-state-core.ts` (`SkillDispatch.suspension_notice_key`), `.claude/hooks/infrastructure/hook-state-tracking.ts` (`queueSuspensionNotice`), `.claude/hooks/infrastructure/hook-state.ts` (re-export), `.claude/hooks/userprompt/userprompt-controls.ts` (D6 drain order, `handleTaskNotification` session).
  - Owns: those four files.
  - Criteria: part of 2 (delivery surface).
  - Prereqs: none (the writer stands alone; callers land in wave 2).

### Wave 2 (needs wave 1's module and writer)

- **U3 — live stop path.**
  - P: `.claude/hooks/posttool/subagentstop-skill.ts` (D3 re-judge + notice call).
  - Owns: that file.
  - Criteria: 1 (order A), 2 (queue), 3 (suppressors live side), 5 indirectly.
  - Prereqs: U1, U2.

- **U4 — receipt drain path.**
  - P: `.claude/hooks/posttool/posttool-skill.ts` (D4 held-drain re-judge + notice call).
  - Owns: that file.
  - Criteria: 1 (order B), 2 (receipt-order queue), 3 (suppressors receipt side), 4.
  - Prereqs: U1, U2.

- **U5 — docs.**
  - P: `.claude/hooks/AREA.md`, `.claude/workflow/orchestrator/invoke-contract.md` one-line clauses each.
  - Prereqs: none (may land any wave; placed last so wording matches landed behavior).

Waves: `{U1, U2}` then `{U3, U4}` then `{U5}` or folded into U3/U4's wave by the implementer if trivial — U5 has no prerequisite and disjoint paths, so `{U5}` joins wave 2 making it `{U3, U4, U5}` (3 per wave max respected).

## Tests (committed before product code, red at plan)

New file `.claude/hooks/tests/crashed-child-stop.test.ts`. Fixture approach: in-process ledger/state seeding (`seedLedgerEntry`, `recordAgentLaunch`, `recordAgentStart`, `recordHandback`, `bindDispatchAgent` under `withLeaseAdmission`/`withLeaseOwner` — copied helpers from `subagent-stop-handler.test.ts`); spawned `posttool-skill.ts` and `userprompt-controls.ts` where the receipt wire and stdout are the assertion. Worker transcript lives at `<TEMP_ROOT>/<SESSION>/subagents/agent-<WORKER>.jsonl` so child transcripts are true siblings (the real Claude Code layout `pruned-child` pins). `childTranscriptLines` variant builder copied and reduced to the kinds used: `ok`, `ended`, `missing`, `no-end-turn`, `ended-launch-agent`, `offered-no-handback`.

- **T1 (criterion 1, stop-then-receipt... wait — receipt-then-stop order):** bind first (`runPosttoolReceipt` spawn or in-process bind), ledger `launched_agents=[CHILD]`, child transcript `ended` (harness-ended, stamp before stop), worker handback on ledger, `handleSubagentStop` → outcome `completed`, dispatch `completed_at` set, `suspended_stop` undefined, evidence record carries `recovered_children` with `agent_id=CHILD`, `terminal='failed-terminal'`, `transcript_path` the sibling path. **Red now:** outcome `suspended`, no evidence record.
- **T2 (criterion 1, stop-then-receipt order):** `handleSubagentStop` before bind → `held`; then spawned `runPosttoolReceipt` binds → dispatch `completed_at` set, evidence record carries `recovered_children`, `source='early-stop'`. **Red now:** receipt leaves dispatch uncompleted (`recordSuspendedStop` only).
- **T3a (criterion 2, notice content + open dispatch):** bound dispatch, child `no-end-turn` (no terminal entry) → `handleSubagentStop` → `suspended`; dispatch has `notice_pending=true`, `completed_at` undefined, `suspended_stop` written; notice line contains CHILD, the refusal detail, and the record's `replayCommand` string (`bun .claude/hooks/scripts/recheck-completion.ts --step <skill> --session <s> --window <k> --opened_at <ms>`). **Red now:** `notice_pending` absent.
- **T3b (criterion 2, dedup + later completion):** continue T3a: `takeCompletionNotices(session)` drains once → second `handleSubagentStop` under unchanged conditions → no new `notice_pending`; then child transcript gets a qualifying `ended` ending appended... no — the ending must stamp before the worker stop `at`; simpler: rewrite the child transcript file to `ended` before the second stop, then a third `handleSubagentStop` → `completed`, `notice_line` becomes the completion line (or `notice_pending` completion semantics per `finalizeDispatch`), `recovered_children` present. Assert: after drain, second stop writes nothing; third stop completes and publishes.
- **T4 (criterion 2, task-notification drain order):** suspended stop with pending notice (from T3a-style setup in the spawned path), then spawned `runUserprompt('<task-notification>...Log: <log>...')` → stdout contains the suspension notice line. Repeat with a notification carrying no log match → notice still emitted. **Red now:** notice never emitted (or batch line only).
- **T5 (criterion 3, four suppressors):** (a) `withHandback:false` → suspended, no `notice_pending`, no `recovered_children`; (b) `launched_shells=[sh]` + `background_tasks:[{id:sh,status:'running'}]` → suspended, no `notice_pending`; (c) child id in `background_tasks` ids → suspended, no `notice_pending`, no `recovered_children` (the listing gates the judge itself, not just the notice — a listed child is live work that cannot complete); (d) child transcript `ended-launch-agent` (open Agent launch) → suspended, no `notice_pending`. All green before and after (kept protection — they pass on `AKROGON_BASE` already, written to pin that the new emit point cannot leak).
- **T6 (criterion 4):** held suspended stop (child `ended` proven shape), then `recordAgentLaunch(SESSION, WORKER, CHILD2)` before receipt, then spawned receipt → dispatch `completed_at` undefined, no `recovered_children` on any evidence record, and the retained `suspended_stop.conditions` names CHILD2 — that last assertion distinguishes a drain that re-judged the post-stop launch from one that never re-judged at all (both stay uncompleted at base). **Red now:** the retained snapshot still names only the first child.
- **T7 (criterion 5):** structural — `.claude/hooks/` `.ts` sources contain exactly one `export function proveAbsentChildTerminal` (or `function proveAbsentChildTerminal`) and it lives in `infrastructure/absent-child-proof.ts`; `recheck-completion.ts` contains no function definition of that name and imports it. Green after U1; **red now** (zero definitions after move = red before move, and stays green after — this is a kept-protection shape: the test asserts exactly-one, red today only because the module doesn't exist; it is the pin that no second copy survives). Plus the existing suite as regression (below).
- **Regression run:** `pruned-child-replay.test.ts` (all cases), `subagent-stop-handler.test.ts`, `subagent-stop-completion.test.ts`, `lifecycle-prune.test.ts`, `lost-receipt-replay.test.ts`, `userprompt-controls.test.ts` must stay green — criterion 5's "keeps its current results on its existing cases" and criterion 3's C2e.

## Proof commands per done-criterion

All run through `akrogon run-check --name <label> -- <cmd>` from the worktree root (`bun test` needs `./` prefix and `--isolate`; per-lesson, a bare path without `./` runs zero tests green).

| Criterion | Command | Proves |
|---|---|---|
| 1, 2, 3, 4 | `akrogon run-check --name crashed-child-stop -- bun test --isolate ./.claude/hooks/tests/crashed-child-stop.test.ts` | New cases red before the leaf, green after (T5/T7 kept-protection cases green throughout). Real boundary: handler calls and spawned hooks against real state + transcripts. Seconds. Rerun trigger: any diff in the leaf's owned files. |
| 5 | `akrogon run-check --name pruned-child-replay -- bun test --isolate ./.claude/hooks/tests/pruned-child-replay.test.ts` | Recheck's existing cases unchanged, shared proof consumed. ~2–4 min (spawned recheck per case). Rerun: after the move lands. |
| 3 (C2e) + regressions | `akrogon run-check --name lifecycle-regressions -- bun test --isolate ./.claude/hooks/tests/lifecycle-prune.test.ts ./.claude/hooks/tests/lost-receipt-replay.test.ts ./.claude/hooks/tests/subagent-stop-handler.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/userprompt-controls.test.ts` | Live callers still ledger-only; notice dedup (3a/3b) and held-drain (2c) unchanged. Minutes. Rerun: after any hook-state-tracking/userprompt change. |
| typecheck | `akrogon run-check --name hooks-typecheck -- bun run hooks:typecheck` | New module + signature changes compile. Seconds. |
| known-red fallback | `akrogon verify --known-red` | Only if a planned check is red with no cause in the leaf diff. |

No `merge_checks` additions; `cheap` is the merge cover and stays as configured.

## Red-run evidence (recorded during this pass)

`akrogon run-check --name crashed-child-stop-plan-red -- bun test --isolate ./.claude/hooks/tests/crashed-child-stop.test.ts` (log `check crashed-child-stop-plan-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/crashed-child-stop/crashed-child-stop/implementation/check-crashed-child-stop-plan-red-1795027756483-3539286.log`): **1 pass, 8 fail** at `AKROGON_BASE` 82c1f45eb9.

- `c1-receipt-first`: `Expected: "completed" / Received: "suspended"` — live stop never consults the child transcript.
- `c1-stop-first`: `drain completes the dispatch / Received: undefined` — receipt drain records `suspended_stop` without completing.
- `c2-notice`: `one notice queued / Expected: true / Received: undefined` — no `notice_pending` exists at base.
- `c2-dedup`: `first notice queued / Expected: not ""` — no `notice_line`.
- `c2-notification`: `notice queued / Expected: not ""` — upstream queue missing.
- `c2-receipt-order`: `receipt order queues the notice / Received: undefined` — receipt order likewise silent.
- `c3-protections`: **passes at base** (kept protection: every suppressor already suspends silently — green before, must stay green).
- `c4-voided-proof`: `the suspended record names the post-stop launch / Received: false` — the retained snapshot names only the first child; the drain never re-judges.
- `c5-single-proof`: `exactly one definition, in infrastructure / Received: scripts/recheck-completion.ts` — the proof lives only in the script today.

## Notes

- Notice wording: the line names the child, the judge's condition detail, and the replay command; exact sentence shape is the implementer's, the tests assert the three components, not phrasing.
- `evaluateAgentStopBefore` judges `launched_agents` regardless of when the launch was recorded — criterion 4 relies on this and criterion 3's snapshot suppression handles the listed-task case; no time-filtering of `launched_agents` is added anywhere.
- The `suspension_notice_key` survives on the record after completion harmlessly (no reader); if review prefers, `finalizeDispatch` may clear it — not required for any criterion, left to implementer.
