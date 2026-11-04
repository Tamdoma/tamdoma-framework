# Plan: lost-receipt-replay

`recheck-completion.ts` learns to close an admitted forked dispatch whose PostToolUse:Skill receipt write was lost: recover the worker id from the caller transcript's forked receipt, prove the worker terminal through the shared latest-stop judge, bind and claim the exact attempt in one checked write, then complete through `completeDispatchResult`. New tests live in `.claude/hooks/tests/lost-receipt-replay.test.ts`, a new sibling of `pruned-child-replay.test.ts` driving `recheck-completion.ts` as a subprocess with a phase-advance-replays-style seeded harness. No doc surfaces change; no env values are required (`akrogon status`: `env_names: []`, no `Missing:` lines).

## Read-first list

- `learnings/LESSONS.md` — trailer rule (2026-10-24: one `Test-Change:` path per line); 2026-09-18 forked-receipt shape (`status:"forked"` + `agentId`, no `background` needed).
- `learnings/history/2026-10-24-test-change-trailer-single-line.md` — the trailer evidence for the commit.
- `issues/open/lost-completion-replay/lost-receipt-replay/design.md` — locked decisions and corrections.
- `.claude/hooks/scripts/recheck-completion.ts` — the file this leaf owns.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `bindDispatchAgentInState` (bind helper receipt-one-write delivered, lines ~750-855), `claimDispatch` (new export sits beside it), `pruneSkillDispatches`/`pruneAgentLifecycle` (prune must run after the bind), `hasToolResultFor`/`parseTranscriptLine` (private receipt-matching helpers to reuse), `recordTranscriptPath`/`callingTranscriptPath` (caller transcript resolution), `isNeverForked`, `pendingSkillStopKey`.
- `.claude/hooks/infrastructure/transcript-position.ts` — `readTranscriptTail`, `stampAdmissionPosition` semantics (stamp lands past the tool_use line, before the tool_result).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch`, `PendingSkillStop`, `SuspendedStop`, `mutateHookStateStrict`.
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatchResult` requires `claimed_at` on the in-memory record under `recheck: true`; `evaluateAttempt` writes the unit-outcomes row when `handoff.inputs.manifest_path` is set.
- `.claude/hooks/posttool/posttool-skill.ts` — `persistForkedSkillReceipt` call sites; `pending_skill_stops` is drained only here; recheck reads, never drains.
- `.claude/hooks/posttool/subagentstop-skill.ts` — `holdPendingStop` fields a lost receipt leaves (`stop_event_index`, `background_tasks`, `effort_level`, `agent_transcript_path`).
- `.claude/hooks/tests/phase-advance-replays.test.ts` — harness to mirror (`seedSuspendedRecord`, `synthPinnedTranscript`, `forkPromptEntry`, `writeFactsLog`, `writeManifest`, real hook spawns `pretool`/`forkedReceipt`/`stopAgent`).
- `.claude/hooks/tests/pruned-child-replay.test.ts` — alternate harness shape; `recheck-completion` subprocess driver.
- `.claude/hooks/tests/fixtures/context-acceptance/combined-parent.jsonl` — recorded host tool_result/receipt line shape (line 21): top-level `sessionId`, `message.content[]` `tool_result` block with `tool_use_id`, `toolUseResult.status: 'forked'` + `agentId`.
- `.claude/workflow/scripts/advance-phase.ts` `checkManifestRule` — consumer of `completed_at` + `unit-outcomes.json`.
- `.claude/hooks/tests/harness/paged-prompt.ts` — `forkPromptEntry` fingerprint builder.

## Interfaces

- New export in `.claude/hooks/infrastructure/hook-state-tracking.ts` beside `claimDispatch`, re-exported via `hook-state.ts`:

  ```ts
  bindAndClaimDispatchAttempt(windowKey: string, expected: {
    session_id: string; opened_at: number; tool_use_id: string | undefined;
    agent_id: string;        // worker recovered from the forked receipt, or the judged bound agent
    task_id?: string;        // from the receipt when the record has none
    judged_latest_stop_index?: number; // ledger stop index the replay judged
    observed_claimed_at?: number;      // claim state seen at the judged read
    observed_completed_at?: number;
  }, now?: number): { status: 'bound-claimed'; record: SkillDispatch } | { status: 'rejected'; reason: string }
  ```

  One `mutateHookStateStrict`: find `state.skill_dispatches[windowKey]`; reject when the record is missing, `session_id`/`opened_at`/`tool_use_id` differ from `expected` (exact-attempt check), `claimed_at`/`completed_at` changed since the judged read (a concurrent completer's claim/completion stands — add nothing), `record.agent_id` is set and differs from `expected.agent_id` (another agent bound), or a ledger start followed the judged latest stop (worker restarted after the judged read). Rejections return the reason; the caller prints `refused:` for ledger/identity races and `unresolved:` for terminal-only conditions.
  On accept: when `record.agent_id === undefined`, run `bindDispatchAgentInState` inside the same mutation so the bind follows the one bind rule receipt-one-write delivers; write `task_id` when the receipt supplies it, `forked: true`, `claimed_at = now`. Then `pruneSkillDispatches(state, now)` — after the bind, so the worker's ledger entry is rooted by `record.agent_id` before retention runs. Never touches `pending_skill_stops`.
- New local helper in `recheck-completion.ts` (reuses private `hasToolResultFor` pattern via a small exported matcher in hook-state-tracking, or a local `parseTranscriptLine` clone — plan decision D5): `recoverForkedReceipt(record)` resolves `recordTranscriptPath`, reads `readTranscriptTail(path, admission_position?.byte ?? 0)` (whole file when no stamp or stamp dead), returns `{ agentId, taskId? }` or a typed refusal reason.

## Decisions

- **D1 — One fork route for unclaimed records.** `replaySuspended` is replaced by `replayForkAttempt`: eligibility gate (`eligibility(match, workspacePhase())`) runs before any claim on this route; records already claimed or completed at read time keep `replayForkCompletion`/`replayDeferred` routes (deferred precedence unchanged; claimed + killed routes unchanged). The never-bound record and the suspended record are the same route: recover-or-keep identity, `rejudgeLatestWorkerStop` under the lease read, then `bindAndClaimDispatchAttempt`, then `completeDispatchResult`.
- **D2 — Identity recovery.** Never-bound unclaimed records require recovery (a missing transcript, `tool_use_id`, matching `tool_result`, or forked receipt each refuses). Bound-unclaimed records run an opportunistic cross-check: when the record also has a `tool_use_id` and resolvable transcript and a matching receipt exists naming a different `agentId`, the route refuses `another agent (<bound id>) is bound to this attempt; the receipt names <receipt id>` — a receipt is authoritative for the attempt's worker, so a disagreeing bound agent is corruption, not evidence. When no receipt can be found the bound agent stands and the suspended replay path proceeds unchanged (bound records admitted pre-receipt or with lost transcripts keep today's behavior). Claimed and killed records keep their current routes.
- **D3 — Terminal judge.** `rejudgeLatestWorkerStop` gains an explicit `agentId` parameter (never-bound records have no `record.agent_id` yet) and, for a latest stop stored `suspended`, picks its background-task snapshot from `dispatch.suspended_stop?.background_tasks` else the still-held `pending_skill_stops[session:agent]` entry, read never drained. When the entry's `launched_shells` is non-empty and neither snapshot exists it refuses `unresolved: latest suspended stop for agent <id> lacks its task snapshot; <N> launched shell(s) unjudged`, never judging an empty list. Ledger start-without-stop and start-after-latest-stop stay `no recorded stop` / `still running`. No ledger entry → `legacyTerminalEvidence` as today.
- **D4 — `workerTranscript` chain per correction D1:** `suspended_stop.agent_transcript_path` → held `pending_skill_stops` entry's `agent_transcript_path` → `latestEvidenceRecord.transcript_path` → derived from the caller transcript: `deriveAgentTranscriptPath(recordTranscriptPath(record), session_id, agentId)` when the caller lane is the main session (no `caller_agent_id` and path not under `subagents/`), else `deriveSiblingAgentTranscriptPath`. `hookEffortLevel` and `lastAssistantMessage` come from the held stop when no suspended stop carries them.
- **D5 — Receipt reader reuses existing helpers.** Export `parseTranscriptLine` and `hasToolResultFor` from `hook-state-tracking.ts` (they already back `denialHits`; the new reader consumes them rather than cloning the matcher) plus `readTranscriptTail` from `transcript-position.ts`. A new `recoverForkedReceipt(record)` in `recheck-completion.ts` resolves `recordTranscriptPath(record, {})`, reads the tail from `admission_position.byte` when a stamp exists and `positionHolds`, else offset 0 (a dead stamp never hides the receipt: the tool_result line only ever lands after the stamped tool_use line — `stampAdmissionPosition` skips tool_result-only lines). Entry must carry `sessionId === record.session_id`, a `tool_result` content block with `tool_use_id === record.tool_use_id`, and `toolUseResult` with `status === 'forked'` and non-empty `agentId`. Refusals: `no tool_use_id on record`; `no caller transcript on record` (no `transcript_path`/`caller_transcript_path`); `caller transcript unreadable: <path>` (tail null); `no tool_result for tool_use_id <id> in caller transcript` (call has not returned); `tool_result for <id> belongs to session <s>, not <record session>`; `tool_result for <id> is not a forked receipt` (missing/-fork `toolUseResult` or empty `agentId`).
- **D6 — `--step` selection.** `candidatesForStep` returns records naming the step with `completion_outcome !== 'passed'`; empty → records with `completion_outcome === 'passed'` (so `completion already passed` and the unknown-step print stand). Several unfinished → one `candidate:` selector each, act on none. Selector path: `resolveSelector` unchanged (exact attempt check), then main routes by the new kind split.
- **D7 — Record mirror.** After `bindAndClaimDispatchAttempt` succeeds, the in-memory `dispatch` gets `agent_id`, `task_id`, `forked: true`, `claimed_at` mirrored from `bind.record` before `completeDispatchResult(dispatch, { recheck: true, ... })` runs — the completer checks `claimed_at` on that snapshot.
- **D8 — Refusal surface.** Identity, ledger and race failures print `refused: <reason>`; terminal-judge failures print `unresolved: <reason>` (criterion 2 lists refusals; existing routes use `unresolved` for the stop judge, kept for consistency — each test asserts the exact printed line).
- **D9 — `stillWaiting`/`reportVerified` unchanged.** A completed replay sets `completed_at`; `stillWaiting` already counts `completed_at === undefined || failure_evidence !== undefined` records. `matchPhaseFinished` unchanged. `advance-phase` reads `completed_at` + `unit-outcomes.json` — both written by the existing completer (`evaluateAttempt` runs inside `completeDispatchResult` for `inputs.manifest_path` handoffs).
- **D10 — `logExists` pre-check stays with `replayForkCompletion`** (killed/completion replay evidence rule). The merged route lets the completer's own NO_LOG class handle a missing log — a never-bound record whose worker never wrote a log completes `blocked`, same as a suspended replay today.
- **D11 — `task_id` and `expected_pin` kept as supplied** (correction B F8): the mutation writes `task_id` only when the receipt carries it and never requires it; `expected_pin` stands from admission untouched.
- **D12 — Pending stop never drained.** `pending_skill_stops` is read for the snapshot/effort chain only; `posttool-skill.ts` remains the sole drainer. The mutation and route never delete entries.

Brief/design conflict note: brief criterion 2 says "no claim or completion" additions are refusals; suspended-replay precedent prints `unresolved` for stop-judge failures. D8 keeps each existing print shape; the record-level invariant (nothing added) is what's tested.

## Wave checklist

### Wave 1 — U1: lost-receipt replay (only unit)

| Path | Role |
|---|---|
| `.claude/hooks/tests/lost-receipt-replay.test.ts` | New criterion tests (criteria 1 + 2); commits before product code with `Test-Change:` trailer per path. |
| `.claude/hooks/scripts/recheck-completion.ts` | `candidatesForStep`, `eligibility` claim guard, `recoverForkedReceipt`, merged `replayForkAttempt` (replaces `replaySuspended`), `rejudgeLatestWorkerStop` agent param + held-stop snapshot + missing-snapshot refusal, `workerTranscript` chain, `main` route split + refusal removal. |
| `.claude/hooks/infrastructure/hook-state-tracking.ts` | `bindAndClaimDispatchAttempt` export beside `claimDispatch`; `parseTranscriptLine`/`hasToolResultFor` become exported (D5). |
| `.claude/hooks/infrastructure/hook-state.ts` | Re-export lines (new mutation + two helpers). |

Owned-path check: U1 touches all four files; every other possible unit would share `recheck-completion.ts` and `hook-state-tracking.ts`, so there is no second unit. **Serial-solo run: one wave, one unit — A implements the plan itself under implement-issue's serial rule.**

Shared test resources: none beyond the seeded temp-root harness (no live fixtures, accounts, or test sites). Prerequisite: `receipt-one-write` landed (bind helper `bindDispatchAgentInState` exported at HEAD).

### Doc surface

No agent or human doc changes: the changed scripts are hook internals whose behavior is documented by the code and tests; `recheck-completion.ts`'s own header comment is updated in place for the new route.

## Done-criterion proofs

Every proof runs in the new test file (subprocess driver, phase-advance-replays style): TEMP_ROOT with `.spec` state, real `pretool` admission for the never-bound record (full `session_id`/`tool_use_id`/`transcript_path`/`admission_position`), a host-format caller transcript (tool_use line admitted, then the recorded `tool_result` receipt line appended — shape of `combined-parent.jsonl` line 21), `recordAgentStart`/`recordHandback`/the real `stopAgent` hook for ledger + `pending_skill_stops` seeding, `writeFactsLog` for the unit-outcomes row.

### Criterion 1 — never-bound forked batch completes through recheck, phase closes

- **Test:** `criterion 1: a never-bound forked record completes on --step and exact selector, and advance-phase closes the phase`. Seed blueprint phase `b1` (test-adv-par `units`): batch A admitted → facts log → real forked receipt → real stop (passed, `completion_outcome: passed`). Batch B admitted with `transcript_path` pointing at a caller transcript holding its `tool_use` line; then the host-format receipt line is appended (tool_result + `toolUseResult.status:'forked'` + `agentId` + `sessionId`); worker's `SubagentStart`, handback receipt (`recordHandback`) and real `stopAgent` run (its `resolveDispatchByAgent` finds no bound record → `holdPendingStop`, ledger holds a terminal stop). Run `recheck-completion --step b1 --session/--window/--opened_at` (exact leg) and, on a reseeded twin, `recheck-completion --step b1` alone (step leg). Assert: exit 0 `completed`; record carries `agent_id`, `task_id` when supplied, `claimed_at`, `completion_outcome: 'passed'`; `unit-outcomes.json` row for b1's units exists with `complete` status; `advance-phase --from b1 --manifest <m>` prints `b1 -> review`.
- **Proof command:** `bun test --isolate ./.claude/hooks/tests/lost-receipt-replay.test.ts -t "criterion 1"` — red on main: `refused: ... has no claim and no blocking verdict` for the selector; `--step` alone prints `completion already passed` (batch A is the only candidate).
- **Condition checks (decisions × criteria):** D6's "never return a passed sibling ahead of an unfinished one" is proved red by the `--step` leg asserting selection of B (main returns A → wrong record completed/assertion fails). D1's "eligibility before claim" — no additional case: the claim happens inside the mutation which rejects `claimed_at !== observed`; a passed-at-read record is unreachable on this route (D6 filters it). Size: minutes. Rerun trigger: any change to `recheck-completion.ts`, `hook-state-tracking.ts`, `subagentstop-skill.ts`, `advance-phase.ts`.

### Criterion 2 — refusals add nothing

One test per refusal, all asserting: exit 1, `recheck-completion: <refused|unresolved>: <reason>` naming the check, record unchanged (`agent_id`/`claimed_at`/`completed_at` absent, or prior claim intact), `pending_skill_stops` entry unchanged, no `unit-outcomes` row added.

| Case | Seed | Reason asserted | Red today? |
|---|---|---|---|
| C2a no tool_use_id / no transcript | seeded record (no admission fields) | `no tool_use_id on record` / `no caller transcript on record` | main refuses `no claim and no blocking verdict` — reason mismatch, red |
| C2b no tool_result | real admission, transcript holds tool_use only | `no tool_result for tool_use_id <id>` | red (reason mismatch) |
| C2c wrong session | receipt line carries `sessionId` of another session | `belongs to session` | red |
| C2d non-fork result | `toolUseResult.status: 'completed'` | `not a forked receipt` | red |
| C2e start, no stop | `recordAgentStart` only | `no recorded stop` | red |
| C2f start after latest stop | stop then `recordAgentStart` | `still running` | red |
| C2g suspended stop, launched shells, no snapshot | ledger: `launched_shells:['shell-1']`, suspended stop, held stop without `background_tasks`, no `suspended_stop` | `lacks its task snapshot` | **also red on bound variant:** seed bound+unclaimed+suspended_stop+shells+no-snapshot — main's `replaySuspended` completes it today (`background_tasks` undefined → shell loop skips → terminal → claimed + completed). Temp-edit proof recorded below. |
| C2h another agent bound | record `agent_id: 'agent-other'` (unclaimed, no suspended_stop), caller transcript receipt names `worker-b`, ledger terminal for `agent-other` | `another agent` bound vs the receipt's worker | red (main: bound+unclaimed non-suspended → `no claim and no blocking verdict`; the fix's cross-check produces the named refusal) |
| C2i concurrent/second completer | run recheck twice: first completes; second on completed record | `completion already passed`; plus one concurrent pair run for the mid-flight race — loser refuses, winner's `passed` stands, no double unit-outcomes row | red on first leg (never completes on main) |
| C2k competing completer after the judged read (added check.fix for B-F2) | judged-read snapshot, then `claimDispatch` (never-bound record) or `claimDispatch`+`finalizeDispatch` (bound record) land before the write | mutation rejects `claimed or completed`; winner's claim/completion/agent and the held stop stand; CLI then refuses (`completion still running`/`completion already passed`); no unit-outcomes row | red when the `claimed_at`/`completed_at` equality check is broken (`244ca727ad` head: never-bound case red on backstop reason mismatch, bound case red on `bound-claimed` overwrite) |

- **Proof command:** `bun test --isolate ./.claude/hooks/tests/lost-receipt-replay.test.ts -t "criterion 2"` — red on main as tabulated; each case asserts "adds nothing" state, so vacuous passes are impossible.
- **Condition checks:** D2's bound-vs-unbound split (C2h), D3's snapshot rule (C2g — the only genuinely new refusal; its bound-seeded variant is today's real hole, shown below), D5's three transcript checks (C2a-d), D1/claim-race (C2i). C2g temp-edit proof (recorded): seed bound+unclaimed+suspended_stop+launched shells, no `background_tasks` on the suspended stop → `runRecheck` on main exits 0 `completed` with the shell never judged — violation demonstrated on live code before the fix; discarded, no edit kept. Size: minutes. Rerun trigger: any change to the route, mutation, ledger judge, or pending-stop handling.

### Criterion 3 — existing replay outcomes hold

- **Proof command:** `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/pruned-child-replay.test.ts ./.claude/hooks/tests/promotion-recheck.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts` — existing files, unchanged expectations (`completion already passed`, multi-candidate selectors, suspended/pruned-child/deferred/killed/claimed-fork outcomes, concurrent-recheck single completion).
- **Condition checks:** D6's candidate swap must keep `replay: --step alone with several attempts acts on none` green; D8's print shapes (`unresolved` for stop judge) keep existing reason assertions green.
- **Cheap check:** `bun run framework:verify:cheap` (the configured `checks.cheap` wrapper: `akrogon run-check --name cheap` → `flock` + `bun install` + `akrogon guard own-modules` + `bun run framework:verify:cheap`, includes `hooks:typecheck`). Size: tens of minutes. Rerun trigger: every commit.

## Verification sequence (per plan, executed in implement phase)

1. `bun test --isolate ./.claude/hooks/tests/lost-receipt-replay.test.ts` (all new tests green after the product commit).
2. `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/pruned-child-replay.test.ts ./.claude/hooks/tests/promotion-recheck.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts` (criterion 3).
3. `akrogon run-check --name cheap` … `bun run framework:verify:cheap` (configured cheap check; criterion-level proof machinery is `bun test --isolate`, which exists at AKROGON_BASE).

## Implementation notes

2026-11-02: B-F1 repair refuses expired exact attempts before bind or prune, as required by design Q1.4 (exact attempt and admission pin preserved). This applies to never-bound and already-bound unclaimed records.

2026-11-02:
- `eligibility` reads `dispatch.claimed_at as number` on the still-running branch; for an unclaimed record that is `Date.now() - undefined` = NaN, so the merge-route gate must not let the NaN comparison decide. The fix splits eligibility: unclaimed records are `eligible` without the claim-age read; claimed, unfinished records keep the 5-minute window.
- `bindAndClaimDispatchAttempt`'s "no worker start after the judged stop" check re-derives the latest stop inside the mutation (fresh `findLastIndex` over the ledger events in the strict read) and refuses when the fresh latest stop index differs from `judged_latest_stop_index` or a `start` event follows it; this subsumes a literal index comparison without trusting event identity.
- The C2i "another agent" cross-check in D2 runs receipt recovery on bound-unclaimed records only when `tool_use_id` and a resolvable caller transcript exist; a bound suspended record without either (existing tests) skips the check and keeps its judged agent.
- `pending_skill_stops` lookup key is `pendingSkillStopKey(record.session_id, agentId)` — the worker agent, never the session alone.
- The recheck header comment gains one paragraph for the merged route; no separate doc.

## Risks

- R1: `eligibility` currently reads `dispatch.claimed_at as number` on unclaimed records (NaN comparison → eligible). The route gate must short-circuit on `claimed_at === undefined` before that read, or it silently relies on NaN semantics. D1 covers: apply the gate only at the merged-route entry and keep the `claimed_at` arithmetic on the claimed branch.
- R2: a dead `admission_position` (device/inode drift) falls back to offset 0 — the receipt is only ever appended after the stamped line, so a full read is the honest bound; `positionHolds` false must not refuse. Covered by D5.
- R3: `bindDispatchAgentInState` blueprint branch rejects `claimed` — unreachable on the never-bound path by construction but reachable when the bound-unclaimed record raced a claim; the mutation's own pre-check catches it first and names the race; a helper-level `rejected` is mapped to `refused:` with its reason.
- R4: A bound record whose `suspended_stop` carries `agent_transcript_path` keeps today's behavior; the held-stop leg of `workerTranscript` only fires for unbound records (a bound record's stop was recorded on the record, not held) — asserted by construction in D4, no test cost.

## Red-record log

Recorded 2026-11-02, `akrogon run-check --name lrr-red` → check log `implementation/check-lrr-red-1793651284701-200141.log` (12 fail / 0 pass, every failure the intended red):

- Criterion 1 selector leg: `recheck-completion: refused: record .spec/orchestrator/handoffs/h-lrr-2-units.json has no claim and no blocking verdict`.
- Criterion 1 `--step` leg: `recheck-completion: refused: completion already passed (step 'units')` — the passed sibling picked ahead of the unfinished never-bound batch.
- Criterion 2 transcript refusals (no tool_use_id / no caller transcript / no tool_result / wrong session / non-fork): each refused `has no claim and no blocking verdict`, reason mismatch with the asserted line.
- Criterion 2 ledger refusals (start-no-stop, start-after-stop, suspended+shells+no-snapshot, another-agent-bound): each refused `has no claim and no blocking verdict`.
- Criterion 2 second-completer: first recheck refused `has no claim`, never completed.
- C2g condition proof (`akrogon run-check --name lrr-cond-c2g` → `check-lrr-cond-c2g-1793651341203-201900.log`): a bound, unclaimed record with `suspended_stop` carrying no `background_tasks` and `launched_shells: ['shell-cond-1']` on the ledger was claimed and completed by `replaySuspended` — `COND-RECORD claimed=true completed=true outcome=blocked` (blocked later on EFFORT_UNVERIFIED). The shell was never judged: the empty-task-list path is live code today. Temporary scratch test discarded after the run.
