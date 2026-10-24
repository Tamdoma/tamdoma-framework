# Implementation report — hosting-inventory

Base: `d73b7ba26` · Implement head at review: `72cb948bf` · B check.repair head: `57b06cb64` · check.fix head: `5dd7812d7` (+ report follow-ups below).

## What was built

- `.claude/skills/_shared/libraries/hosting-ledger/` — `index.ts` (D1 client via `requestCf`, `memoryHostingLedger` on `bun:sqlite`, `networkKeyForOrigin`, `resolveConsumerOrigin`, `importSheet`, `assign`, `release`, `listAccounts`, `assignmentsFor`) and `cli.ts` (`import-sheet`/`release`/`list`; `assign` intentionally not a command).
- `.claude/skills/_shared/libraries/parse-csv.ts` — moved parser; `test-audit-technical-seo/scripts/lib/parse-csv.ts` re-exports it.
- `init.ts` — `runInit(cli, deps?: InitDeps)`; fresh path assigns through the injected ledger (pin resolution → one atomic batch → pool+label merge → hash → ledger with `hosting_network_key`); existing-ledger path untouched.
- `satellite-ledger.ts` + `ledger.schema.json` — optional `hosting_network_key`.
- `teardown-core.ts` + `run-delete-worker.ts` — handoff carries `hosting_network_key`+`cf_account_id`; confirmed delete releases with ref `worker-delete:<acct>/<worker>`; mock contract updated.
- `satellite-network-config.schema.json` — `preferred_name` minLength conditional on `mode != deferred` (the deferred halt must reach init).
- SKILL.md Route-init and runbook pool paragraph rewritten.
- 10 existing test files gained injected `memoryHostingLedger` deps (seeded per config pool) for `runInit` callsites; `init-preload.ts`/`delete-worker-preload.ts` mock the spawned-CLI boundary.

## check.fix repairs (this pass, on top of B's `57b06cb64`)

B repaired B/F1 (import idempotence `fe83d2000`), A/F3 (DELETE retries `6219b5ece`), A/F1+B/F2 (fixture lifecycle `57b06cb64`), with reproduction commits `d1a0c2caa` + `9373b70e4`, all inside the grant (3 disposables, one alive at a time — see B's entry for the created IDs).

A's repairs for `Handed to A`:

- **B/F3 → commit `5dd7812d7`** — `delete-worker-preload.ts` persists assignments to `LEDGER_STATE` after every mutating `/query` and appends each SQL to `LEDGER_CALLS`; `delete-worker-hosting.test.ts` asserts `released_at`/`release_ref` after the confirmed delete, the committed release before the post-500 rerun, no UPDATE attempted on crash-before-log, failed delete and missing-key. Deliberate break (release block deleted): `check fix-teardown-break: 1` — 3 fails naming missing release state, proving the assertions bite. Restored green: `check fix-teardown-green: 0` — 7 pass.
- **B/F5 → plan.md Implementation notes** — corrected criterion-3 filter to `-t "bound parameters"`, rejected command and Bun `matched 0 tests` error recorded there; green run `check fix-c3-corrected: 0` (1 pass, the c3 case).
- **A/F2 + B/F4 remainder** — deliberate breaks and criterion-7 record below; this file is the missing report.

## Deliberate breaks (criterion 8)

All run on the head before `5dd7812d7`'s parent (product `index.ts` `57b06cb64`), each creating one disposable, cleaned by `afterAll`.

- (a) whole-network `CASE WHEN EXISTS` guard removed → `check fix-break-guard2: 1` — `oneNetworkRows` assertion red (race leaves two rows; log `check-fix-break-guard2-*.log`). An earlier literal `guard=''` variant produced a syntax error (`check-fix-break-guard-*.log`), superseded by the construct-correct break.
- (b) `assignments_fresh_unique` partial index dropped → `check fix-break-index: 1` — `duplicateError` stayed `null`; the direct duplicate-pin INSERT no longer errors (log `check-fix-break-index-*.log`).
- (c) unpinned statements before pinned → `check fix-break-order: 1` — pin-last case red with `INIT_HOSTING_POOL_EXHAUSTED ... UNIQUE constraint failed: assignments.network_key, assignments.account_id` — unpinned took KA first and the batch rolled back (log `check-fix-break-order-*.log`).
- Restore → `check fix-break-restore: 0` — 5 pass / 0 fail on the file.

## Done-criteria → evidence

1. **Import fixture (c1)** — `check repair-b-suites: 0` (B's green run on `57b06cb64`, live file 5/5 inside the suite); also `check fix-break-restore: 0`. Counts 5/4/6/4/1, K5 disabled, reimport no-op (B/F1 now byte-stable).
2. **Assign (c2)** — same live runs: pin order, retry adopt, changed-pin/different-sites halts, race leaves one network, exhaustion + disabled-pin + partial-index halts.
2a. **Pin-last ordering** — same runs (`pin-last` case pass); deliberate break (c) proves the ordering load-bearing.
3. **Bound parameters** — `check fix-c3-corrected: 0` on `5dd7812d7` head lineage; total >100, per-statement ≤100.
4. **init offline** — `check review-b-c4-init: 0` (31 pass); `check full-arch-suite: 0` (174 pass).
5. **Producer→reader** — inside c4 run (`producer to reader` case pass).
6. **Release + teardown** — release live case in the suite runs; teardown `check fix-teardown-green: 0` (7 pass, now asserting release state across processes).
7. **Live import (permanent DB, one write)** — ran during implement: `cli.ts import-sheet /home/ivan/Downloads/accounts.csv` → `accounts=19 enabled=19 legacy_assignments=80 networks=8 reported_rows=0` (observed output; the permanent DB was `num_tables: 0` before). Read-back evidence, authorized SELECTs: `check fix-c7-list: 0` (19 accounts, scores, legacy networks) and `check fix-c7-counts: 0` (`accounts=19 enabled=19`; 8 `legacy/*` keys × 10 rows = 80 assignments). Not repeated, per the grant's once-per-pass bound.
8. **Suites + breaks** — `check repair-b-suites: 0` (B, verbatim planned command, on `57b06cb64`: network-plan 174, fixture-network, decommission 18, purchase, deploy 157, ledger 13 = 5 live + 8 offline). A-side checks after `5dd7812d7`: `check fix-teardown-green: 0`, `check fix-break-restore: 0`, `check fix-c3-corrected: 0`. Deliberate breaks above.
9. **Cleanup** — every live run's `afterAll` DELETEs + GET 404/7404 + list-by-name absence; B's table records the three IDs (`48ee95d1…`, `e083cc7a…`, `247d9c1d…`); A's break runs reused the same mechanism (see each kept log's `ledger-fixture-created/absent` lines).

## Process notes

- `akrogon run-check` does not forward `TAMDOMA_LEDGER_*`; live proofs run through `run-check -- sh -c 'bun --env-file=<fw>/.env test …'` so the kept log carries the real run. Two early implement logs (`check-live-ledger`, `check-live-ledger2`) show `(skip)` for the same reason — superseded by the `--env-file` runs above.
- Refresh: `git fetch origin` — `origin/main` still `d73b7ba26`; no rebase needed. Prior reviewed head `72cb948bf`; handed-off head `5dd7812d7` + later commits.
- `akrogon verify` on the final head: green receipt below.

## Known limitations / unverified criteria

- `live.test.ts` disposables are per-file-scoped, not per-run: parallel `bun test` invocations of the same file would race on `probe-*-ledger-*` names — mitigated by the random suffix and sequential grant use.
- `importSheet` still reports labelled-row counts on a no-op reimport (N3 in review-A) — behavior, not a defect.
- Deploy's `pickHostingAccount` / purchase's `assignedHostingAccounts` unchanged (D14); covered by the c5 test.
