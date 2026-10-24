# review-A — hosting-inventory

Base: `d73b7ba26` · Reviewed head: `72cb948bf` · Slot: A · Pass: initial review.

## Evidence

- `akrogon verify` on `72cb948bf`: green receipt (`check cheap: 0`, `check-cheap-1792438058844-3550256.log`).
- Offline suites cited from implement-pass run-check logs, all exit 0: `check-full-arch-suite` (arch-plan dir, 174/0), `check-merge-decomm-suite` (17/0), `check-merge-offline` (7/0), `check-merge-purchase2` (32/0), `check-merge-hooktests` (35/0), `check-final-regression` (230/0), `check-final-render` (20/0), `check-u6-delete-worker` (6/0).
- Live D1 evidence (implement pass, run directly since these runs pass credentials via `--env-file`; run-check does not forward env): `bun test ./.claude/skills/_shared/libraries/hosting-ledger/live.test.ts` → 5 pass / 0 fail, `afterAll` deleted each disposable and `GET` returned 404 code 7404 (criterion 9). `check-live-ledger2-1792437819835-3523419.log` records the same file under run-check: all 5 cases `(skip)` — skipped because run-check does not forward `TAMDOMA_LEDGER_*`.
- Criterion 7 executed and observed: `cli.ts import-sheet /home/ivan/Downloads/accounts.csv` → `accounts=19 enabled=19 legacy_assignments=80 networks=8 reported_rows=0`; `cli.ts list` printed 19 accounts with scores and legacy networks.
- `git diff d73b7ba26..HEAD` read file by file; `init.ts`, `hosting-ledger/index.ts`, `run-delete-worker.ts`, `teardown-core.ts`, `satellite-ledger.ts`, both schemas, `cli.ts`, SKILL.md, runbook.md, and every test file inspected.

## Findings

### F1 — `live.test.ts` holds up to 5 disposable D1 databases and exceeds the 3-per-pass grant bound (Fix)

Realistic source: the planned criterion-8 suites command runs the whole `hosting-ledger/` directory in one `bun test` invocation; `live.test.ts` `openDisposable()` (5 call sites) pushes every created database into `disposables[]` dropped only in `afterAll`, so one pass creates 5 databases, up to 5 alive at once. Consequence today: the file cannot be run as planned without exceeding the readiness.yaml grant "at most 3 per pass and one alive at a time" (criteria 1/2/6 share a disposable in the brief's wording; 2a and 3 take separate ones). Hits: grant bound + criterion 8 suites command. Repair: restructure `openDisposable` so at most 3 databases exist per file run and each is dropped before the next is created (share the c1/c2 database; drop-after-use for c2a/c3/c6), keeping `afterAll` only as failure-path cleanup with the 404 read-back.

### F2 — Deliberate breaks never ran and `implementation/report.md` does not exist (Fix)

Realistic source: criterion 8 requires the three deliberate breaks — remove the `CASE WHEN EXISTS` whole-network guard (c2 race red), drop the partial unique index (direct duplicate-pin red), unpinned-before-pinned ordering (c2a red) — "each one red, recorded in report". No break run happened and `implementation/report.md` is absent. Consequence today: the rollback/adoption machinery has no red-proof record; the leaf's report artifact required by the workflow is missing. Hits: criterion 8 (a scenario the criterion names). Repair: run each break with the live `-t` command, record the red output, restore, write `implementation/report.md`.

### F3 — `run-delete-worker.ts` worker DELETE retries cut 5 → 1 (Fix)

Realistic source: a Cloudflare 5xx on `DELETE /accounts/<id>/workers/scripts/<name>` in production teardown. Consequence today: a transient 500 on the worker delete fails the stage where the pre-diff code retried; the change is unrelated to the leaf's contract (the leaf only appended the D1 release after the log write) and narrows the delete's resilience. The change exists so `CF_DELETE_STATUS`-persistent-failure tests finish fast; the test timeout is the right place to pay that cost. Hits: plan D13 diff-scope (release appended after log; delete call untouched in the plan); "fix only what was asked". Repair: restore `retries: 5`; if the failed-delete test then exceeds its timeout, raise the test timeout rather than the production retry budget. Note the release-side `/query` UPDATE correctly stays `retries: 0` per D10.

## Nits

### N1 — SKILL.md misattributes `INIT_HOSTING_ACCOUNT_COLLISION` to "a post-write check after the labeled pool resolves"
The pre-write duplicate-pin halt is correctly described one sentence earlier ("two pins sharing one `account_id` halt `INIT_HOSTING_ACCOUNT_COLLISION` before any write"); the later "retained as a post-write check" line contradicts it for the same code. Concern: operator debugging reads halt semantics wrong. Deferred: both facts appear; no wrong command. Promotion: an operator files a halt-confusion report.

### N2 — `memoryHostingLedger` seed env names derive only from `account_id`
The `MemorySeed` path builds `CF_<first8>_ACCOUNT_ID`/`_API_TOKEN` and cannot express the config-pool's arbitrary env names; the callsite-repair worker had to bypass the seed API with manual INSERTs to keep `cf_hosting_pool` bytes identical. No consequence today (every caller needing pool-named envs already uses manual INSERTs). Promotion: a second caller needs the option — then add `account_id_env`/`api_token_env` to `MemorySeed`.

### N3 — `importSheet` prints `legacy_assignments` as the labelled-row count, including stored/no-op rows
On a reimport that inserts nothing the command still reports 80. The brief's "prints counts" is ambiguous and the observed permanent-DB run printed 80 both ways. Promotion: an operator reads "0 legacy rows inserted" semantics into the counts.

## Grant comparison

- Operations used: D1 create/query/delete on `probe-*-ledger-*` disposables (granted, cleanup verified via 404 code 7404 read-back); `GET /d1/database` list and by-name lookup (granted); permanent `tamdoma-hosting-ledger` schema + import + `list` SELECT once for criterion 7 (granted; tables were `num_tables: 0` before the import).
- Bound exceeded: live test suite created up to 5 disposables in one pass — F1 above; leftover check: none retained (verified by the afterAll 404 assertions; a `GET /d1/database` list on the account shows only `tamdoma-hosting-ledger`).

## AREA.md

No AREA.md files appear in the diff; none removed.

## Verdict

**fix** — F1, F2, F3 are concrete defects (grant-bound violation, missing named-scenario proof, unplanned production behavior change).
