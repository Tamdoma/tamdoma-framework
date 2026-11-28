# Implementation report: close-lost-stop

Base (AKROGON_BASE): `e01fc9d3f14f8101930502c1ecd30c6a9b6837e1` (= `origin/main` at fetch, 2026-11-24)
Committed head: `99a0649dd1a3cb1d8cc9a7dba8037a21ebfb2ee1`
Refresh: `git fetch origin main` + `git rebase origin/main` — already up to date; branch is two commits ahead of the main tip, no conflicts, no moved base (prior base = new base `e01fc9d3f1`, prior head = new head `99a0649dd1`).

## Mode note

Config `implement: subagents`, plan wave 1 = U1 + U2 (two units). No delegation ran: the synthesis pass landed the product diff on the leaf branch after the red runs — U1 in `99a0649dd` (recheck-completion + hook-state-tracking) and U2 in `99a0649dd` (subagentstop-skill) with tests in `be56d00af` — so at implement start every unit's owned paths already carried the final diff. A worker wave would have produced zero new code; the pass ran the remaining contract steps (refresh, proofs on the committed head, `akrogon verify`) itself. The wave's disjoint-paths property means the landed diff is identical either way.

## Changed files and reasons

- `.claude/hooks/scripts/recheck-completion.ts` — D1 route split (rejudge only when the worker's latest ledger event is a stop), D2 resume guard inside `legacyTerminalEvidence`, deleted `taskStopWithoutLedgerStop` and the unreachable rejudge refusals, header comment updated.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — D3 `bindAndClaimDispatchAttempt` single `judged_latest_event_index` comparison.
- `.claude/hooks/posttool/subagentstop-skill.ts` — D4 `refreshLease` after `recordAgentStop`.
- `.claude/hooks/tests/lost-receipt-replay.test.ts`, `phase-advance-replays.test.ts`, `effort-evidence-reconcile.test.ts`, `subagent-stop-handler.test.ts` — planned criterion tests (D5 fixture stamps, D6 rewrites), committed first in `be56d00af` with `Test-Change:` trailers.

## Deviations recorded in plan.md `## Implementation notes`

- N1: resume guard reads the ledger by `source.agentId`, not `record.agent_id` (unbound records carry no `agent_id`; first pass let the equal-ms refusal complete).
- N2: the `still running` refusal returns without `terminalShape` so the deferred route's handback-only mapping cannot swallow it (caught by pruned-child-replay's deferred leg).
- N3: `rejudgeLatestWorkerStop` takes the caller-read entry; `agentId` stays `string | undefined` with the existing refusal (TS cannot narrow `dispatch.agent_id` through the alias).
- N4: green-run names.

## Commands run (on committed head `99a0649dd` unless noted)

Criterion proofs — all green; red-first evidence is in `plan.md` `## Red runs` (captures `capture-ls-*` under this folder).

- C1/C2/C3: `bun test --isolate .claude/hooks/tests/lost-receipt-replay.test.ts -t 'lost-stop'` — 8 pass (`check-ls-lrr-green2-*`; ~3 s).
- C1 deferred: `bun test --isolate .claude/hooks/tests/phase-advance-replays.test.ts -t 'lost-stop'` — 1 pass (`check-ls-par-green-*`; <1 s).
- C1 deferred taskstop record: `bun test --isolate .claude/hooks/tests/effort-evidence-reconcile.test.ts -t 'lost-stop'` — 1 pass (`check-ls-eer-green-*`; <1 s).
- C4: `bun test --isolate .claude/hooks/tests/subagent-stop-handler.test.ts -t 'lost-stop c4'` — 1 pass (`check-ls-ssh-green-*`; ~5 s, lock wait).
- Carried coverage: `ls-files-green` (4 touched files, 135 pass), `ls-pruned2` (18 pass; the first run caught N2), `ls-recheck-regress` (324 pass), `ls-stop-regress` (119 pass), `ls-rest-regress` (198 pass) — all post-N1/N2 product edits.
- `hooks:typecheck` — clean (twice; last run after all product edits).
- `akrogon verify` on head `99a0649dd` — run `0ef7073b-b0d7-4899-ad42-31486423c57a`, `cheap` green (`verify leaf 99a0649dd1...: green`, `~/.akrogon/verify-passes/0ef7073b-b0d7-4899-ad42-31486423c57a/`, status 0; wall ~4 min including setup).

## Proof sizes and reruns

Every criterion proof is sized minutes and ran end to end in seconds-to-minutes; the report records each run's wall time beside its check log. All proof inputs (routes, guard, bind write, hook order, fixtures) sit inside the leaf diff, so each proof's green covers the committed head.

## Known limitations / unverified criteria

- None blocking. Criterion 3's support code (`unit-outcomes.ts`) is outside leaf ownership by design; `lost-stop c3` passed on it.
- `merge_checks` were not run by this seat — only the land run's `akrogon verify --attempt <id>` runs them.

## Budgets and paid runs

No paid or outside stage; no grant consumed; no env values touched.

## check.fix round 1 — 2026-11-24

B's check.repair handed one item to A (review-B.md `Handed to A`): **B F1** — a converted-ledger `SubagentStart` can publish after the in-mutation position check and before the claim persists, so `bindAndClaimDispatchAttempt` returned `bound-claimed` on a superseded read. B repaired F2/F3/F4/F5 itself (commits `615af939c`, `4fd1049d0`, `a53480490d`; F5 proof-command correction recorded in review-B.md — A adopts the corrected `./.claude/...` invocations below).

### Refresh

`git fetch origin main` + `git rebase origin/main` — already up to date; main tip unchanged (`e01fc9d3f1`). Prior reviewed head `99a0649dd`, repair head after rebase `797ca001c` (no conflict resolution needed).

### Repair commits

- `b51432dc51` test(lost-stop): reproduction, shown red on the buggy variant before the fix — `ls-f1-repro-red3`: `appendLanded:true`, `bound-claimed` where `rejected` is required (real `subagentstart-lifecycle.ts` hook spawned inside the mutation against the converted root). Earlier red `ls-f1-repro-red`/`ls-f1-repro-red2` were harness iterations (frozen `fs` namespace, missing seam on base).
- `797ca001c` fix: post-persist position re-read + narrow revert of this write's claim fields (record snapshot, preserved attempt/notice keys) in `bindAndClaimDispatchAttempt`; `setBindClaimProbe` seam in `hook-state-tracking.ts` exported through `hook-state.ts`.

### Proof

- `ls-f1-green`: all 12 `lost-stop` cases pass on the fix head (0.10s on the F1 case after the probe asserts the append landed).
- `ls-f1-regress`: 215 pass across `lost-receipt-replay`, `phase-advance-replays`, `pruned-child-replay`, `promotion-recheck`, `effort-evidence-reconcile`, `effort-failures` — the routes `bindAndClaimDispatchAttempt` feeds.
- `ls-f1-stop-regress`: 111 pass across `subagent-stop-handler`, `subagent-stop-completion`, `posttool-skill`, `slot-dispatch`.
- `hooks:typecheck` clean.
- `akrogon verify` on head `797ca001c`: run `02801f78-039d-42b1-9cdb-4e302b875f4a`, `cheap` green (`verify leaf 797ca001c…: green`).

## check.fix round 2 — 2026-11-24

B's second verdict handed **F1+F6** as one item (review-B.md `Handed to A`): the publish-then-revert repair still let a stale claim become observable between its persist and rollback — a concurrent SubagentStop judged the stale binding and the revert erased its suspension.

### Refresh

`git fetch origin main` — main tip unchanged (`e01fc9d3f1`), head is a fast-forward line; no rebase needed.

### Repair commits

- `7ed7b21c59` test(lost-stop): the F1/F6 regression — a real SubagentStart spawned inside the claim mutation (publishes after the judged read) and a real SubagentStop run at the claim's first visible instant (`claimVisibleProbe`). Shown red on the publish-then-revert head: `rejected` with the suspension erased (`ls-f6-repro-red2`; the seam-bootstrap run `ls-f6-repro-red` precedes it).
- `c5af17a344` fix: a ledger append lock (`withLedgerAppendLock`, `agent-ledger.ts`) held by `bindAndClaimDispatchAttempt` across the judged read and the state persist, and taken by every file-mode `withLedgerWrite` append. No fact lands between read and persist, the published claim is never stale, and no revert exists to erase observer evidence. Lock order: append lock before state lock; recorders still never touch the state lock (the criterion-2 and B-F2 contracts, verified by `ls-f6-ledger-regress2`). The earlier state-lock variant failed those three contract cases (`ls-f6-ledger-regress`) and was superseded before commit; the product commit carries the append-lock approach only.

### Proof

- `ls-f6-green2`: all 12 `lost-stop` cases on the fix head; the race case sees `claimSeen` bound+claimed, `bound-claimed`, retained `suspended_stop`, ledger `[start,start,stop]`.
- `ls-f6-regress`: 215 pass across the recheck-touching files.
- `ls-f6-ledger-regress2`: 209 pass across the converted-ledger suite including the held-state-lock recorder and cleanup-while-locked contracts.
- `hooks:typecheck` clean.
- `akrogon verify` on head `c5af17a3`: `verify leaf c5af17a34497b4f6394b657c42db0b0d2d413566: green` (`implementation/check-cheap-1795559211046-3682447.log`).

## check.fix round 3 — 2026-11-24

B's third verdict handed **F7+F8** (review-B.md `Handed to A`): the file-based append lock stranded recorders when its owner exited inside the callback (30s timeout > the 8s SubagentStop deadline), and its stale reaper's stat→unlink could delete a live replacement, re-opening the two-owner window F1 needs closed.

### Refresh

`git fetch origin main` — main tip unchanged (`e01fc9d3f1`); head is a fast-forward line.

### Repair commits

- `c8127ecb5` test(agent-ledger): the F7 process regression — fixture `append-lock-holder.ts` exits inside the locked callback, then a real `recorder-once` stop in another session must publish inside the 8s hook deadline. Shown red on the file-lock head (`ls-f7-repro-red2`: `ETIMEDOUT` at 8s, event missing). F8 needs no two-contender case: kernel release removes reaping entirely, and the retained F6 contention case still proves ordering.
- `fac3416cc` fix: `withLedgerAppendLock` becomes `flock(2)` via `bun:ffi` (`LOCK_EX|LOCK_NB` try-lock, same 30s timeout, unlock + close). Kernel cleanup releases on owner exit or kill; no stale file exists to reap.

### Proof

- `ls-f7-green`: the F7 case passes in ~33ms on the fix head; all of `agent-ledger.test.ts` + `agent-ledger-repair.test.ts` + `lost-receipt-replay.test.ts` pass (63).
- `ls-f7-ledger-regress`: 362 pass across the converted-ledger and recheck suites, including criterion-2 held-state-lock recorders, concurrent writers, cleanup-while-locked, and the F6 claim race.
- `hooks:typecheck` clean.
- `akrogon verify` on head `fac3416c`: `verify leaf fac3416ccbcd34e14a872fc8f0dbc167e3c09d9d: green` (`implementation/check-cheap-1795560468164-4152265.log`).

## check.fix round 4 — 2026-11-24

B's fourth verdict handed **F1/F7 live contention** and **F9** (review-B.md `Handed to A`): a claimant holding the append lock while waiting on the state lock blocked a real SubagentStart past its 3 s deadline, then claimed a superseded read; and the unconditional `libc.so.6` open breaks the Darwin hook path.

### Refresh

`git fetch origin main` + `git rebase origin/main` — main had advanced; rebase clean (no conflicts), new head `a9003a9d` on tip `1d019a39`.

### Repair commits

- `905432b675` tests: the live-contention regression — real `lock-holder` on the state lock, real `claim-attempt` claimant process, real `subagentstart-lifecycle.ts` with a 4 s allowance. Shown red on the file-lock-across-wait head (`ls-f1live-repro-red`: the hook `ETIMEDOUT` at 4 s while the claimant waited, exactly B's live-owner repro). Plus the F9 platform-loader case. Red-run iterations before the clean repro: the killed lock holder's stale lock file crashed the claimant (test now removes it), and the probe lock file needed its directory created.
- `a9003a9dcd` fix: `mutateHookStateStrict` gains a `hold` wrapper covering fn-through-persist inside the state lock; `bindAndClaimDispatchAttempt` passes `withLedgerAppendLock` as it. A claimant waiting on the state lock now holds no other lock, so the start publishes, the claimant reads the superseded position, and refuses — record unbound and unclaimed. Lock order is now state-then-append within the claim, and the append lock never wraps a state mutation, so no cycle. F9: `appendLockLibraryName()` selects `libSystem.B.dylib` on Darwin.

### Proof

- `ls-f1f9-green2`: live-resume case green (start publishes during the wait, claimant `status=rejected` + `ledger advanced`, record untouched) and F9 loader case green; 65 pass across the three suites.
- `ls-f1f9-regress`: 362 pass across the converted-ledger and recheck suites.
- `hooks:typecheck` clean.
- `akrogon verify` on head `a9003a9d`: `verify leaf a9003a9dcdc8507399dc0dc58ceb09ff22ca2036: green`.

## check.fix round 5 — 2026-11-24

B check.review round 4 verdict: fix (F10 — the round-4 lock order pairs
against the backup recovery write: a claimant holds hook state then
waits on the append lock, while a recorder's cleanup turn holds the
append lock and its recovery read escalated into a state write — the
reverse order, a live lock cycle; the timed-out write downgraded the
sweep's protection read to empty state and the pinned ledger was
swept away, criterion 2).

### Refresh

F10 is not stale: the escalation is the `writeHookState` call inside
`readHookState`'s backup branch, re-publishing the primary on recovery
— a write hidden inside every bypass-cache read.

### Repair commits

- `13f5b1e0e9` test(lost-stop): backup recovery during cleanup never
  cycles the locks. A real SubagentStop recorder sweeps while its
  in-sweep read of a corrupted primary (valid backup) is gated, and a
  real claim attempt holds the state lock across that read. On the
  cyclic head the recorder's recovery write escalates into the state
  lock, spins its full timeout while the claimant waits on the append
  lock, and the claimant finishes 5066ms after release; the assertion
  requires under 4500ms and the pinned ledger's survival. Two preload
  fixtures gate the processes: the claimant stalls inside the state
  lock at its first primary read; the recorder stalls inside the append
  lock at its first primary read and logs every state-lock attempt so
  the claimant is released only once the escalation is observed —
  the reverse-order wait is sequenced, never raced. Red on the prior
  head (`ls-f10-repro-red2`: claimant elapsed 5068ms, fail); green on
  the repaired head in 267ms.
- `1d25d93c…` close-lost-stop: reads never escalate into the state
  lock. `readHookState` no longer persists a backup recovery; the
  backup read stands on its own and the next ordinary write
  re-publishes the primary. No reader can ever wait on the state lock,
  so the cycle's recorder side cannot exist regardless of which lock
  order the claim uses.

### Proof

- check ls-f10-repro-red2: 1 — red run recorded on the cyclic head
  before the fix; the failure is the full five-second write-lock
  timeout the claimant outlasts while the append wait starves.
- check ls-f10-green: 0 — the regression passing on the repaired head
  in 267ms, both processes exiting cleanly and the pinned ledger
  surviving with only its start.
- check ls-f10-regress: 0 — agent-ledger, lost-receipt-replay,
  subagent-stop-handler, crash-safety, and hook-state-core suites all
  passing on the final head; no test pins the eager recovery write.
- verify leaf: green on the final head (`akrogon verify`).
