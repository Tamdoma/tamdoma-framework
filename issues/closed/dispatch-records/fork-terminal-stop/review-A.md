# Review A — fork-terminal-stop

- Base: `916a0e59b` (AKROGON_BASE)
- Reviewed head: `7d046d48f`
- Range: 4 commits — `ec712a9ac` (red tests), `58b91038b` (implementation), `790930640` (docs), `7d046d48f` (empty citation commit)

## Verification evidence

- `akrogon verify` — green, receipt `a4549ecb-b8d1-4f77-97ba-dae4464657de` reused (identical tree at `7d046d48f`); receipt log `implementation/check-cheap-1792268380400-3050680.log`.
- `akrogon run-check --name 'forkstop-plan-tests' -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts` — 12/12 pass (`implementation/check-forkstop-plan-tests-1792267582599-1048727.log`), all nine criteria of the plan's table.
- `bun test --isolate` on the ten touched test files — 149/149 pass.
- Full selftest receipt — 3809 pass, 1 fail (`implementation/check-hooks-selftest-1792268242885-2533254.log`): `bun-runtime-pin` asserts `Bun.revision` starts with `620b50f6a`; this host runs `c6da4a4d30` (Bun 1.4.3). The check verifies the local runtime build, not leaf code — no touched file can influence it. Not retried: a runtime pin cannot pass on a different runtime; recorded as a known-red environment failure for the merge gate, not a defect.
- `bun run hooks:typecheck` — clean at head.
- AREA.md named paths — the added bullet names `hook-state-tracking.ts` and `evaluateAgentStop`, both present (live listing, this worktree). No other reviewed doc names the changed behavior, so no dead pointer; `orchestrator.md` does not enumerate posttool hooks and needs none.

## Test-Change trailers

Ten trailers on `7d046d48f`, one per touched old test file plus `fork-terminal-stop.test.ts`. Each cites the same realistic source: the design's new completeness criterion (handback tail or last-message equality) replacing the `stop_reason` proxy. The `fork-terminal-stop.test.ts` correction (unbound child/grandchild stops are `held`, not `suspended`) matches the handler contract as implemented and as the recorded p12 sequence requires — a ledger verdict lands regardless of dispatch binding. Judged sound.

## Judgment

The diff implements D1–D12 as written: one evaluator consumed by handler and drain, ledger fed by the three receipts and SubagentStart, suspended evidence on the record, arrival-equality completeness, handback report as terminal evidence. The recorded p6/p10/p11/p12 sequences replay correctly including the `background_tasks` self-id quirk (row 2 lists the worker itself) — the self-id is an agent, not a `launched_shells` id, so the shell rule is unaffected.

### Fix

- **F1 — supersede guard compares the wrong timestamp.** `hook-state-tracking.ts:925` `noStartAfterStop` searches for a `start` event with `event.at > at`, and `posttool-skill.ts:163` passes `held.received_at` — the `holdPendingStop` write time, not the recorded stop's `at`. A `SubagentStart` landing between `recordAgentStop`'s append and the hold write (different mutation, real-time gap) records `start.at <= received_at` and is missed; the same miss occurs when stop and resume share the millisecond. The drain then completes on a stop the worker already resumed past — the record closes while the worker's resumed turn is still running, i.e. exactly the class this leaf removes (design item 1.1.3/D6 name the invariant "no `start` event after that stop"; implemented as a timestamp comparison against a different event's write time). Realistic source: the host resuming a worker immediately after a stop (observed pattern: p12 row 23 resume precedes row 24 stop) while the Skill receipt trails it on the caller lane. Consequence today: early completion under a superseded held stop; resumed work is not waited for. Criterion 5's "held terminal stop completes" is not broken — the superseded-stop leg of D6 is. Repair: keep the stop's `at` (or the entry's event index) on `PendingSkillStop` and have `noStartAfterStop` test events written after that stop event, not `at > received_at`; a position check after the stop entry is the airtight form since write order under the lock is the designed ordering (R1).

### Nits

- **N1 — `'terminal'` in `StopOutcome` is never returned.** `subagentstop-skill.ts:59` exports `| 'terminal'` but every path returns `'held' | 'completed' | 'noop' | 'suspended'`. Reproduction: read the four return sites. Deferred: dead union member, no behavior; removing it needs no judgment call beyond style. Promoted by any caller that begins expecting `'terminal'`.
- **N2 — `lastEntryClosesRun` attributes by `agentId` only.** `effort-evidence.ts` filters `(type assistant|user) && agentId === agentId`; the design's phrase is "last attributed entry (matching `agentId` + `sessionId`)". A transcript file is per worker, so a cross-session entry sharing `agentId` has no realistic source in recorded runs; a foreign-session entry would sit last and is judged on its own shape, which for a foreign session's handback tail would wrongly close the run. Promoted by a fixture showing a second session's entries inside one worker transcript.
- **N3 — `git stash` shared object store.** Mid-implementation a sibling leaf's stash was popped here by accident; both sides recovered. Deferred: process incident, not a defect in this diff; noted so merge review knows the branch had churn.

## Verdict

**fix** — F1 is a reachable concurrency defect in the plan's own stated invariant (D6 replay-order guard), small repair, reproduction belongs in the held-stop drain tests.
