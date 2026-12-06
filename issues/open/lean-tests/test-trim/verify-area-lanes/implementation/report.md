# verify-area-lanes — implementation report

Mode: `implement: inline` (config) — serial-solo A run, no workers, no worker
worktrees. Base: `240260609f97891a18c4186cded4bbf854351bbc` (after the
check.fix refresh). Committed head: `21dc72fbf9a4db545309ca8f3aea68ade6e3623a`
on branch `verify-area-lanes` (adds the operator-directed `--parallel=4`
serial change on top of F1's `b53328a41e`). Reviewed pre-repair head was
`8a27737790cb146426244b3c61b25c8bef9b6b2f` on base `2f647d651c`; check.fix
rebase replayed the implement commits as `e5afe6ec0d` + `3cb9f765f4` and the
F1 repair lands as `b53328a41e`.

## Refresh record

- Opening refresh (implement): prior base
  `b295fd21d1944cce2eeb8497f4a7904c4e890a52`, prior head `4c6d7ee19b` —
  rebased onto `origin/main` `2f647d651c` cleanly, no conflicts; planning
  commit replayed as `858038f640`. New base `2f647d651c`.
- Post-implementation refresh: `origin/main` unchanged at `2f647d651c`, no
  rebase needed.
- check.fix refresh: `origin/main` advanced to
  `240260609f97891a18c4186cded4bbf854351bbc` (site-build-trim-area landed).
  Rebased cleanly, no conflicts; the two implement commits replayed as
  `e5afe6ec0d` (test wiring) and `3cb9f765f4` (lane split). New base
  `240260609f` (`akrogon config` re-read, AKROGON_BASE matches). Between
  `2f647d651c` and `240260609f` (8 files): `package.json` dropped the
  `test:sb-link-style` script line and six `dev-build-astro/test` files
  plus one `test-verify` file changed — none inside this leaf's two area
  directories, so the split areas' file sets are unchanged; the rebase
  merge of `package.json` was clean.
- Post-repair refresh: `origin/main` unchanged at `240260609f`, no rebase
  needed.

## Changed files and reasons

- `package.json` (commit `3cb9f765f4`, replayed implement wiring):
  `test:emdash-conversion` and `test:satellite-network` are the light area
  roots — same directory run, ignoring exactly the serial file set by
  `--path-ignore-patterns=`; `test:emdash-conversion:serial` and
  `test:satellite-network:serial` name their literal `./` file paths and
  run `--parallel=1`; `framework:core-heavy`
  (`bun run --sequential --no-exit-on-error test:emdash-conversion:serial
  test:satellite-network:serial`) is a direct member of
  `framework:verify:core` beside both light roots;
  `framework:core-lane-b` loses `test:satellite-network` and keeps its
  other three members unchanged. Every other core member unchanged.
- `package.json` (commit `b53328a41e`, F1 repair): the emdash serial set
  grows from 25 to 29 files — `served-page-proof.test.ts`,
  `unit/capture.test.ts`, `unit/compare.test.ts`, `unit/emdash-api.test.ts`
  move into the serial script and the light root's ignore list, aligned
  (script equality verified).
- `.claude/hooks/tests/verify-aliases.test.ts` (commit `3cb9f765f4` as part
  of the implement wiring, Test-Change trailer): one wrong expectation
  corrected — the planned "exactly one `--sequential` member inside
  framework:verify:core" assertion contradicted brief criterion 2's lock
  that the other existing core members stay as they are. The pin is now the
  chain's exact body plus its direct core membership. B accepted this
  correction in review-B.md.
- `plan.md` `## Implementation notes`: the correction records, the
  implementation-only constraints, the F1 repair record and the criterion-3
  baseline re-anchor; the frozen classification output in the plan's
  classification section updated to the post-F1 lists.

## Classifier rule and output (criterion 1)

The rule is plan D2 as corrected under F1: the usage-aware static
classifier `implementation/classify-heavy.ts` decides which files start a
browser, a server or a build. F1 repair (review-B.md): the serving-server
exemptions are removed — every `Bun.serve(` and every `createServer`+`listen(`
is a server-start on any port, ephemeral included; only the pure port probe
(listen on literal 0 plus `.close()` in the same function body) stays light.
Rationale recorded in plan.md implementation notes: brief criterion 1 and
design flaky 1a name no ephemeral-port carve-out, and port-0 servers serve
real HTTP fixture traffic.

Reproduction before repair (`classify-output-before-f1.json`, kept): the
four real-server files classified `light` with zero hits — verified live on
the check.fix head before editing (summary 29 heavy / 69 light). After
repair (`classify-output.json`, regenerated): exactly those four files flip
to heavy, each with `server-start: Bun.serve` hits at their serving lines;
no other verdict changed, no errors; 33 heavy of 98 (29 emdash, 4
satellite).

## Criterion proofs

### Criterion 1 — file lists equal before/after; serial one file at a time

Refreshed harvest on the F1 wiring, before source now the baseline merge
log on the same base tree (see criterion 3):

- Before (baseline merge log, tree of `240260609f`): emdash 58 headers +
  exactly one zero-test file (`e2e.spec.ts`, no bun-executed cases — total
  59 matches `Ran … across 59 files`); satellite 39 headers (39 total).
- After (`check-after-verify-f1`): emdash light 30 + serial 29 = 59,
  disjoint; satellite light 35 + serial 4 = 39, disjoint.
- `BEFORE(+zero) == AFTER` exact set equality for both areas; the after
  unions also equal the static tree enumeration of bun's discovery
  patterns.
- Serial one file at a time: `check-chain-red-f1` log scanned
  programmatically — strictly sequential file opening (zero interleave
  violations), files open in the script's literal order; both serial bodies
  carry `--parallel=1`.

Lasting cover: the ownership and shape cases in
`.claude/hooks/tests/verify-aliases.test.ts` — green in
`check wiring-f1: 0 implementation/check-wiring-f1-1796542906466-2551923.log`
(42 pass on the F1 wiring), in `check-cheap` and inside the after-run.


Operator override 2026-12-06: the "run one test at a time" property of the
serial scripts no longer holds. The operator-approved watch directive
ordered both serial scripts changed to `--parallel=4` (commit 21dc72fbf9,
applied verbatim); this contradicts design lane-shape 1a's locked serial
shape. The disjointness/ownership half of this criterion is unaffected and
stands as written above. The tension is recorded in plan.md implementation
notes for the operator/review to settle.

### Criterion 2 — wiring shape

- `check wiring-f1: 0 implementation/check-wiring-f1-1796542906466-2551923.log`,
  42 pass on head `b53328a41e`'s wiring state: one bun test invocation per
  test-owning body, `--parallel=1` on serial scripts, directory paths
  `[dir]` on light roots, ignore-set exactly equal to the serial-file set
  for both areas (29/4), chain body exact, both light roots direct core
  members, no serial script a direct core member, `framework:core-heavy` a
  direct core member, lane-b reduced to its three other members.
  `hooks:selftest` untouched. Red-before evidence at planning:
  `implementation/check-criteria-red-1796533699534-3151720.log`; break
  proof of the never-red ownership case:
  `implementation/check-criteria-break-proof-1796533715474-3171391.log`.

### Criterion 3 — before/after timing record, same host and base

Status: partial by operator directive. The full before/after `framework:verify`
pair was cancelled by the operator-approved watch directive of 2026-12-06
("stop the val-before/val-after full verify runs and do not start another
framework:verify"). Two capped full-verify attempts were made and both died
before printing a `check:` line — the first stopped by the watch itself at
machine load >130, the second orphaned when the harness aborted A's command
block; recovery/discovery records per lifecycle rules:
`implementation/cleared-21afcb6d-c3d8-4dda-b265-44e36140e55d.md` and
`implementation/cleared-70d54259-4cde-4fd9-a063-784e879b2be2.md`. The slice
cap used for them: `systemctl --user set-property akrogon-land.slice
CPUQuota=1600%` applied 2026-12-06T14:46Z as a runtime property (confirmed
`CPUQuotaPerSecUSec=16s`); the original operator drop-in `cpu-half.conf`
carrying the same value had been deleted at 08:36 UTC by an untraced cause —
`~/.akrogon/current` unchanged since November, no journal entries. No
persistent host file was written by this leaf.

What the leaf does hold as timing evidence:

1. The new serial-lane timing the directive asked for, run through
   `akrogon run-check` with the machine otherwise quiet (1-minute load 10.49
   at start, recorded beside the numbers):
   `check serial-lane-timing: 0 implementation/check-serial-lane-timing-1796573142608-1440302.log`
   — `bun run test:emdash-conversion:serial` at the operator-directed
   `--parallel=4`: **505.83s for 29 files / 346 tests, exit 0** (started
   15:57:10Z at load 10.49, ended 16:05:42Z). Comparison point inside the
   same leaf's history: at `--parallel=1` the same file set took 2703.13s
   embedded in a contended full-verify run and ~1712s measured alone in the
   F1 retry — neither directly comparable (different machine state), but the
   four-at-a-time form is roughly three to five times faster per unit of
   lane work.
2. The pre-F3 uncapped full-verify pair, kept as history: before-run
   harvest `implementation/before-file-times.json`; after run
   `implementation/after-file-times.json`,
   `implementation/after-verify-summary.md`,
   `implementation/check-after-verify-f1-1796549673104-895839.log` (core
   wall 2926.7s exit 1 at load 78-114, machine uncapped — not a fair
   measurement).
3. The last green capped full-verify merge baseline that existed on this
   host: `site-build-trim-area` merge run
   `a5a675f1-93f2-440b-bb9d-7467e015c27a` (sha 240260609f, same host, capped
   at CPUQuota 1600% per that run's merge receipt): cheap 39.5s exit 0,
   core 746.8s exit 0; `test:emdash-conversion` 746.78s/59 files,
   `test:satellite-network` 506.60s/39 files inside lane-b. It matched a
   base that no longer exists (main moved twice more); it stays as context,
   not as the before measurement.

The command surfaces per proof plan D5 are unchanged: end to end
`bun run framework:verify`; per lane `bun run <script>`. The ad-hoc
measurement command itself ran through `akrogon run-check`, the configured
merge_checks argv never ran for measurement. The 6-minute core target is
named without promise.

### Criterion 4 — deliberate-failure exits and rerun resolution

Refreshed on the F1 wiring (the serial scripts' file inputs changed, so
the implement-era evidence was rerun in full). Deliberate failures
(temporary, never committed, reverted in the same pass): appended failing
tests in `static-parity.test.ts` and `chain-recorded-audit.test.ts` (serial
members), staged new `lane-red-probe.test.ts` in each area test directory
(light scope).

- `check light-emdash-red-f1: 1 implementation/check-light-emdash-red-f1-1796543035011-2597391.log`
  — light root exit 1, probe red, 31 files ran.
- `check light-satellite-red-f1: 1 implementation/check-light-satellite-red-f1-1796543117993-2614071.log`
  — light root exit 1, probe red, 36 files ran.
- `check chain-red-f1: 1 implementation/check-chain-red-f1-1796545273747-2628318.log`
  — one `bun run framework:core-heavy` invocation:
  `test:emdash-conversion:serial` printed `Exited with code 1` (probe red,
  347 tests across 29 files), the chain continued into
  `test:satellite-network:serial` (`--no-exit-on-error` demonstrated),
  which printed `Exited with code 1` (probe red, 25 tests across 4 files),
  and the chain itself exited 1.
- `check rerun-resolution-f1: 1 implementation/check-rerun-resolution-f1-1796546677789-3988234.log`
  — `AKROGON_RERUN_NAMES` holding the four probe titles, the real
  `framework:rerun` printed and ran exactly `rerun: bun run
  test:emdash-conversion -t`, `rerun: bun run
  test:emdash-conversion:serial -t`, `rerun: bun run
  test:satellite-network -t`, `rerun: bun run
  test:satellite-network:serial -t` (each `Ran 1 test across 31/29/36/4
  files`), never `framework:core-heavy`, and every rerun exited non-zero
  on its failing probe. Lasting cover: the edited fixture case in
  `rerun-named-failures.test.ts` (green in `check wiring-f1` and
  `check-cheap`).

All probe edits reverted after the runs; worktree confirmed clean before
the after-verify measurement.

## Red checks with no cause in the leaf's diff — retries and judgments

The after-verify-f1 run (the criterion-3 measurement, in core contention)
ended red in three members; each was retried by its narrowest reproducing
command on the same committed head through `akrogon run-check`:

1. `test:satellite-network` — same two `v2 close order` timeouts as the
   implement-era run. Retry `bun run test:satellite-network`:
   `check light-satellite-retry-f1: 0 implementation/check-light-satellite-retry-f1-1796549850599-3526118.log`
   (green, 84.49 s). Judgment: `inconsistent`, contention-sensitive; the
   same titles also failed in the implement-era before run on the
   unmodified tree. No cause in the leaf's diff — the leaf only re-lanes
   these unchanged files.
2. `framework:verify:rest-b` — two failures outside the leaf's surfaces
   (`test:provider-discovery` criterion-4 case, `test:satellite-content`
   editorial-direction case). Retries of both scripts green:
   `check restb-retry: 0 implementation/check-restb-retry-1796549885258-3554118.log`,
   `check satcontent-retry: 0 implementation/check-satcontent-retry-1796549923350-3562446.log`.
   Judgment: `inconsistent`; the leaf touches nothing in rest-b.
3. `framework:core-heavy` — `spine runs four stages …` timed out at its
   600 s budget (seven of its spine stages completed, then a stall inside
   the remaining browser work) with one dangling process. This file is in
   the serial lane by the leaf's own classification, so the judgment
   matters. Retry of the narrowest reproducer, the full serial script
   dedicated: `check serial-retry-f1: 0 implementation/check-serial-retry-f1-1796551651642-3572666.log`
   — green, all 346 tests across 29 files in 1712.33 s (the spine case
   itself passing inside). Judgment: `inconsistent` — the serial pass
   completes green with 25+ minutes to spare within the same per-test
   budget when not competing with 17 parallel core members and sibling
   leaves; the measurement-run failure is contention amplification of a
   long browser test, not a serialization defect (nothing about
   `--parallel=1` execution order deadlocks it, as the green retry of the
   identical serial pass demonstrates).

Per the lifecycle rule, green retries are not filed as base reds. All
retry logs are kept beside this report.

## Checks receipt

`akrogon verify` on committed head `21dc72fbf9a4db545309ca8f3aea68ade6e3623a`:
`verify leaf …: green` — setup 0, cheap 0
(`implementation/check-setup-1796551716896-302261.log`,
`implementation/check-cheap-1796551763631-302261.log`). No `merge_checks`
run (the land run owns those).

## Commands run and wall times (check.fix pass)

| command | result | wall |
|---|---|---|
| classifier before-repair rerun | reproduction: four real-server files light, 0 hits | ~15 s |
| classifier after-repair rerun | exactly those four flip heavy; 33/98 heavy | ~15 s |
| `akrogon run-check --name wiring-f1` | exit 0, 42 pass | 0.8 s |
| `akrogon run-check --name light-emdash-green-f1` | exit 0, 30 files | 36.0 s |
| `akrogon run-check --name light-emdash-red-f1` / `light-satellite-red-f1` | exit 1 (probe red) | 34.1 s / 82.8 s |
| `akrogon run-check --name chain-red-f1` | exit 1 (both serials red, chain red, second ran) | ~2147 s (~36 min) |
| `akrogon run-check --name rerun-resolution-f1` | exit 1, four correct `-t` resolutions | ~6 s |
| `akrogon run-check --name after-verify-f1` (`framework:verify` in slice) | exit 1 (contention reds, all retried green) | ~5800 s (~97 min) |
| `akrogon run-check --name light-satellite-retry-f1` | exit 0 — inconsistent | 84.5 s |
| `akrogon run-check --name restb-retry` / `satcontent-retry` | exit 0 / exit 0 — inconsistent | 31.0 s / 37.8 s |
| `akrogon run-check --name serial-retry-f1` | exit 0 — spine timeout inconsistent | 1712.3 s (~29 min) |
| `akrogon verify` | green receipt | ~75 s |

## Affected docs

Re-checked during check.fix: no doc names the lane wiring or the two
scripts' shapes; nothing the diff makes stale. No AREA.md changed.

## Known limitations and unverified criteria

- Criterion 3 remains unverified under the required V1 quota on head
  `b53328a41e` (F3). F1 and F2 are resolved. Known limitations:
  1. The quota cap differed between the before (1600%) and after
     (uncapped) measurement runs because the slice drop-in was deleted
     between them; times are recorded as observed with the quota values
     for both runs. This is an environment anomaly the operator may want
     to look at; the leaf does not restore host configuration.
  2. Both measurement runs ran under sibling-leaf CPU contention; the
     serial chain's wall time is dominated by `--parallel=1` over the
     heavy files and inflates further under contention (dedicated serial
     retry of the identical pass: 1712 s vs 2703 s in core).
  3. Contention-sensitive flakes (`v2 close order` timeouts, the spine
     600 s budget) still occur inside the measurement environment; all
     retried green and are recorded as `inconsistent`, not hidden.
  4. `e2e.spec.ts` sits in the serial script by the accepted
     module-level-token rule edge (plan D2).
  5. The four newly-serial unit files are individually fast; their serial
     placement costs little and satisfies the locked lane rule.
