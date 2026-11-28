# Plan: close-lost-stop

Synthesis of `brief.md` + `design.md` (locked decisions 1a/2b stand). No env credentials required (`env_names: []`, no `Missing:` lines). No paid stage. No model-choice criterion: every criterion locks a mechanical behavior proven by the repo's own bun tests.

## Read-first

- `.claude/hooks/scripts/recheck-completion.ts` — `legacyTerminalEvidence` (:400-460), `rejudgeLatestWorkerStop` (:290-345), `replayDeferred` (:467-540), `replayForkAttempt` (:550-640), `replayForkCompletion` (:646-695), header :38-50.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `bindAndClaimDispatchAttempt` (:875-935), `recordAgentStop`/`recordAgentStart`/`lifecycleEventPosition`/`noStartAfterStop` (:2010-2060).
- `.claude/hooks/posttool/subagentstop-skill.ts` — `handleSubagentStop` (:50-213); `refreshLease` call at :55-58 moves to directly after `recordAgentStop` (:83-89).
- `.claude/hooks/infrastructure/effort-evidence.ts` — `WorkerTerminal.timestamp` (:508-512) and `inspectWorkerTranscript` (:528-640).
- `.claude/hooks/infrastructure/absent-child-proof.ts` — timestamp parse/bound pattern (:118-128) reused for the resume guard.
- `.claude/hooks/infrastructure/session-lease.ts` — `refreshLease` (:328-360) throttle + lock-wait + skip WARN.
- `.claude/hooks/tests/lost-receipt-replay.test.ts`, `phase-advance-replays.test.ts` (`trailer-c4`, `seedDeferredRecord`, `synthPinnedTranscript`), `effort-evidence-reconcile.test.ts` (`taskstop-start-only`), `subagent-stop-handler.test.ts` (in-process `handleSubagentStop` + `seedForkedRun`), `harness/ledger-harness.ts` (`seedLedgerEntry`, `pushLedgerEvent`, `ledgerEventsForTest`, `readLedgerForTest`).
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `combineDisposition` (:614-619) and `recordOutcomes` (:621-668), read-only (criterion 3 support code, out of leaf ownership).
- `.claude/hooks/AREA.md`, `docs/reference-index.md` — grounding; no doc line describes the old routing, so no doc is affected.

## Decisions

- D1 — Routing predicate: each of `replayForkAttempt`, `replayForkCompletion`, `replayDeferred` routes to `rejudgeLatestWorkerStop` only when the ledger entry exists and its **latest event is a `stop`**; otherwise (no entry, empty `events`, `start` last) the one `legacyTerminalEvidence` rule judges. `replayDeferred`'s `taskStopWithoutLedgerStop` flag is deleted; `rejudgeLatestWorkerStop`'s `no lifecycle evidence` and `no recorded stop` refusals are deleted as unreachable (the `agentId === undefined` guard stays — it types a caller-supplied param).
- D2 — Resume guard, inside `legacyTerminalEvidence`, applied to the accepted terminal on both its returns (handback and final-reply): when the worker's ledger entry holds any `start`, the terminal entry's `timestamp` must parse and every ledger `start` must precede it (equal ms refuses); violation returns `unresolved: worker <id> still running`, the existing text. Timestamp parsed per `absent-child-proof.ts` (`typeof === 'string'`, `Date.parse`, `Number.isFinite`). No `launched_agents` guard — open async Agent launches stay refused by the transcript rule itself.
- D3 — `bindAndClaimDispatchAttempt`: the two ledger branches become one comparison — `lifecycleEventPosition(entry, events.length - 1) !== expected.judged_latest_event_index` rejects `worker <id> ledger advanced past the judged event` (-1 judged = no event). `judged_latest_stop_index` is renamed `judged_latest_event_index`; the caller passes the judged position of the ledger's last event (-1 for none, the stop's position when the latest event is a stop).
- D4 — Hook order: `refreshLease(sessionId, leaseNow())` moves to directly after `recordAgentStop(...)`, before `resolveDispatchByAgent` (so held and suspended stops still refresh, per design 2b). Nothing else in the hook changes.
- D5 — Fixture policy (resolves "Open for the plan"): transcript `timestamp` fields are stamped only where the resume guard can read them — i.e. when the seeded ledger holds a `start`. `trailer-c4`/`ffrWorkerTranscript`/`workerTranscript` no-ledger and no-events cases keep unstamped lines. Stamps are pinned ISO strings computed from a pinned `recordAgentStart(..., at)`, never `Date.now()` arithmetic on the transcript side.
- D6 — Tests the change makes false are rewritten, not deleted outright: `lost-receipt` `stop:'none'` "no recorded stop" case becomes the untimed-terminal `still running` case; `stop:'resumed'` stamps its terminal between the two starts; `effort-evidence-reconcile` `taskstop-start-only` becomes the deferred start-only close proof.

## Interfaces

- `bindAndClaimDispatchAttempt(windowKey, { ..., judged_latest_event_index })` — field rename; callers: `recheck-completion.ts:613`, test helper `judged()` in `lost-receipt-replay.test.ts:1176`.
- `legacyTerminalEvidence` keeps its signature; reads `readLedgerEntry(state, sessionId, agentId)` internally for the guard.
- Command/output contract unchanged: `completed` / `unresolved: <reason>` / `refused: <reason>`; `worker <id> still running` text reused.

## Units and waves

| Unit | Owns | Lands first | Shared test resource |
|------|------|-------------|----------------------|
| U1 replay close | `.claude/hooks/scripts/recheck-completion.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, tests `lost-receipt-replay.test.ts`, `phase-advance-replays.test.ts`, `effort-evidence-reconcile.test.ts` | none | none |
| U2 hook order | `.claude/hooks/posttool/subagentstop-skill.ts`, test `subagent-stop-handler.test.ts` | none | none |

Wave 1: U1 + U2 together (disjoint owned paths, no shared fixture, no dependency).

Docs: no agent or human doc line changes — `invoke-contract.md` and `AREA.md` describe routes and the ledger at a level unchanged by this leaf; the `recheck-completion.ts` header comment is code.

## Criteria → proof

Proof runner: `bun test --isolate <file>` from the repo root (the configured runner; `bunfig.toml` preload sandboxes `.spec/`). Each criterion's red was observed via `akrogon run-check` before implementation.

### Criterion 1 — start-only/event-less ledger closes through all routes

- Boundary: `recheck-completion.ts` spawned CLI + `advance-phase.ts`, real ledger seeds.
- Cases: unbound `[start]` + handback transcript → `completed` + unit outcome + `units -> done`; claimed `[start]` + handback → `completed`; unbound `[start]` + never-offered final-reply + `hook_cancelled` trailer → `completed`; `events:[]` + handback → `completed` (no timestamp required); deferred `[start]` record + handback → `completed` (deferred route stays handback-only; a final-reply deferred case refuses — traced, existing handback-only branch unchanged).
- Before: `[start]`-only refuses `no recorded stop` / `no lifecycle evidence`. After: `completed`, `completion_outcome: passed`, unit `complete`, phase advances.
- Failure caught: a worker whose lost hook left only its `start` blocking the phase forever (#865).
- Tests: `lost-stop c1*` in `lost-receipt-replay.test.ts`, `phase-advance-replays.test.ts`; `lost-stop` in `effort-evidence-reconcile.test.ts`.
- Command: `bun test --isolate .claude/hooks/tests/lost-receipt-replay.test.ts -t 'lost-stop'`; `bun test --isolate .claude/hooks/tests/phase-advance-replays.test.ts -t 'lost-stop'`; `bun test --isolate .claude/hooks/tests/effort-evidence-reconcile.test.ts -t 'lost-stop'`.
- Size: minutes (spawned hooks). Rerun: on any diff to the three replay routes or their tests.

### Criterion 2 — each refusal stands, nothing claimed

- Boundary: same CLI + `bindAndClaimDispatchAttempt` direct call.
- Cases: `[start]`+tool-call ending; `[start]`+open launch; `[start]` terminal stamp **equal ms** to start; `[start,stop,start]` last start after terminal; unstamped terminal on `[start]`; `pushLedgerEvent` between judged read and write → `rejected` `ledger advanced past the judged event` (and the no-append positive: `[start]` judged=0 → `bound-claimed`). Record assertions: `claimed_at`/`completed_at`/`completion_outcome` undefined; unbound record keeps `agent_id` undefined.
- Failure caught: replay closing a worker that resumed, mis-stamped, or raced — the reason the resume guard exists.
- Tests: `lost-stop c2*` in `lost-receipt-replay.test.ts`. Command: same file command above. Size: minutes. Rerun: on any diff to the guard or the write.

### Criterion 3 — second attempt passed, closing first keeps units complete and closes the phase

- Boundary: `unitStatus` (unit-outcomes store, real evaluator) + `advance-phase.ts` exit.
- Case: manifest `[u1,u2]`; attempt2 `completePassedBatch(['u1','u2'])` passed live; attempt1 = start-only lost receipt on `u2`, closed by recheck after attempt2 passed.
- Before/after: `unitStatus(u2)` stays `complete` (`combineDisposition` keeps a unit complete across attempts — read-only support code); `advance` prints `units -> done`.
- Failure caught: a second attempt's record clobbering the first's unit outcomes.
- Test: `lost-stop c3` in `lost-receipt-replay.test.ts`. Size: minutes. Rerun: any diff touching outcome recording paths (out of leaf ownership — a red here ends the leaf `failed` naming `unit-outcomes.ts`, per design).

### Criterion 4 — ledger stop precedes the lease-refresh skip warning

- Boundary: `handleSubagentStop` in-process (the hook's own test file), foreign-pid `session-lease.json.lock` + owner lease past the refresh throttle.
- Observation: `console.error` intercepted for `Skipped lease refresh: lock acquisition timed out` recording its emission `warnAt`; `ledgerEventsForTest` reads the recorded stop's `at`; assert `stop.at <= warnAt`. No sleep or elapsed bound stands in for the order — the comparison is between two recorded facts.
- Before: warn emits ~5 s before `recordAgentStop` runs (`stop.at > warnAt`). After: stop recorded first.
- Failure caught: the hook burning its 8 s budget on the lease lock before the stop lands — the incident's producer-side half.
- Test: `lost-stop c4` in `subagent-stop-handler.test.ts`.
- Command: `bun test --isolate .claude/hooks/tests/subagent-stop-handler.test.ts -t 'lost-stop c4'`. Size: ~7 s (5 s lock wait). Rerun: any diff to `handleSubagentStop` order.

## Conditions traced per decision

- D1 can break "each route judges by the one legacy rule" → C1 cases across all three routes (fork-attempt unbound, fork-completion claimed, deferred) show it. Traced: `replayKind` unchanged; `kind` routing untouched.
- D2 can break "refuse when a start sits at/after terminal" and "accept when every start precedes" → C2 equal-ms/`[start,stop,start]`/untimed cases red; C1 stamped cases prove acceptance. It can also break "refusals that happen before terminal pick" (tool-call, open launch, offered-without-handback, unreadable offer) — those branch before the guard and are covered by existing FFR `expectRefused` cases plus the new `[start]` tool-call/launch pair.
- D3 can break "append between judged read and write refuses" and "identical read binds" → C2 bind pair covers both arms (append rejects; same position binds), including the `-1` legacy-mark removal (an unstoppable `start` no longer refuses when the judged position already names it).
- D4 can break "stop before warning" → C4 order assertion; traced: `recordAgentStop` is a synchronous in-process write returning only after the ledger fact is published, `refreshLease` is the only `acquireLeaseLock` caller in this hook, so the warn can only postdate the stop under D4's order. `noop` (missing session/agent) never refreshes — unchanged intent, refresh now sits inside the same early validation window.
- D5/D6 (test-only): fixture stamps pinned, so no calendar-time drift; `trailer-c4` stays green because no `start` exists in its ledger.

## Existing coverage carried

`pruned-child-replay.test.ts` (all routes with `[start,stop]` ledgers — rejudge path unchanged), `phase-advance-replays` suspended/terminal/`still running` cases, `lost-receipt` C2/C2-B-F2 refusal battery, `stop-rejudge-ledger-order.test.ts`, `fork-terminal-stop.test.ts`. `hooks:typecheck` proves the renamed field and deleted code compile site-wide.

## Red runs (recorded beside each criterion before product code)

All fail on the #865 refusal (`unresolved: no recorded stop` or `ledger advanced` where the renamed field lands) except c4, which fails because the stop fact file's publish mtime lands ~1 ms after the lock-held refresh's skip warning — the observable order defect this leaf removes.

- `akrogon run-check --name ls-lrr-red` — `bun test --isolate ./.claude/hooks/tests/lost-receipt-replay.test.ts -t 'lost-stop'` — 8 fail: four c1 close assertions and the c3 close hit `no recorded stop`; the c2 equal-ms and tool-call/open-launch arms hit `no recorded stop` instead of `still running`/the transcript rule; the c2 bind pair hits `ledger advanced past the judged stop` on the no-append arm (renamed field). Captures under the leaf's `implementation/` folder.
- `akrogon run-check --name ls-par-red` — `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts -t 'lost-stop'` — 1 fail (`no recorded stop` on the deferred start-only record).
- `akrogon run-check --name ls-eer-red` — `bun test --isolate ./.claude/hooks/tests/effort-evidence-reconcile.test.ts -t 'lost-stop'` — 1 fail (`no recorded stop` on the stamped start-only handback).
- `akrogon run-check --name ls-ssh-red2` — `bun test --isolate ./.claude/hooks/tests/subagent-stop-handler.test.ts -t 'lost-stop c4'` — 1 fail (`stop fact mtime 1795556605646.945 > warnAt 1795556605646`; the stop published after the warning it must precede). Supersedes `ls-ssh-red`, whose `stop.at`-based assertion passed by construction — `at` stamps at `recordAgentStop` entry, not at write completion.

## Implementation notes

N1. `legacyTerminalEvidence`'s resume guard reads the ledger by `source.agentId`, not `record.agent_id` — a never-bound record resolves its worker through the transcript source, so `ledgerEntry(state, record)` would return null and the guard would silently skip (this happened on the first pass: the equal-ms refusal completed instead of refusing).

N2. The resume refusal returns `{ unresolved }` without `terminalShape`. `terminalShape` marks transcript-shape refusals the deferred route rewrites to its handback-only line; 'still running' is a terminality refusal that must print verbatim on every route — pruned-child-replay's deferred leg proved the mapping would swallow it.

N3. `rejudgeLatestWorkerStop` takes the already-read `AgentLifecycleEntry` (callers read it for the route split) and keeps `agentId: string | undefined` with the `no bound worker agent` refusal — `dispatch.agent_id` cannot be narrowed to `string` through the route's alias check.

N4. Green runs after the product diff: `ls-lrr-green2` (8 pass), `ls-par-green`, `ls-eer-green`, `ls-ssh-green` (1 pass each), `ls-files-green` (135 pass on the four touched files), `ls-pruned2` (18 pass), `ls-recheck-regress` (324 pass), `ls-stop-regress` (119 pass), `ls-rest-regress` (198 pass), `ls-verify-cheap` (exit 0).

2026-11-24. Criterion 1 in brief.md requires the claimed #533 final-reply trailer case as well as the claimed handback case, and unit outcomes plus phase close for an event-less ledger. Criterion 2 names an open async Agent launch in the start-only replay proof.
