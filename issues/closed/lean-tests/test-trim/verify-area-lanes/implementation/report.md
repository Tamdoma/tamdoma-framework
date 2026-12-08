# verify-area-lanes — implementation report

Mode: `implement: inline` (config) — serial-solo A run, no workers, no worker
worktrees. Base: `237c75664767c729c8d41adf7ba850a295dcb7ae` (after the F6
check.fix refresh). Committed head: `6df0f9f6ca51d3231c8eb3dbb9f1abcdd9552299`
on branch `verify-area-lanes` — the F6 repair (satellite light root back to
main's worker count) on top of the F4 repair, rebased over the two mid-pass
main advances. Reviewed pre-repair head was
`8a27737790cb146426244b3c61b25c8bef9b6b2f` on base `2f647d651c`; check.fix
rebase replayed the implement commits as `e5afe6ec0d` + `3cb9f765f4` and the
F1 repair lands as `b53328a41e`.

## check.fix after the second red merge — F6 repair

Merge-exit metadata: red, run `23e6ea35-2600-419c-b84f-ed40344e378d`,
rejected top `99ef7a789daed408807dbb385158032d42c04afe`, merge base
`6f89ef285546c28b75016fefb41aa4e246d1f5d1`, base verdict
`52460439-3d42-468b-825f-a0a00d228668` green (verify exit 0, 12121 tests).

Recorded failing output: the rejected land run log
`implementation/check-verify-1796588661411-2955596.log` (exit 1) shows
`test:satellite-network` opening with `bun test v1.4.5 (a7733435c) 4x
PARALLEL` (line 1083) — the leaf's wrong `--parallel=4` — and the repeated
reds: both `v2 close order` cases hitting the unchanged 5000 ms limit
(5027.10 ms, 5022.33 ms) and `site nav routes` child exit null at the
unchanged 12 s bound (12044.31 ms). The green base log
`implementation/check-verify-1796589538026-2351584.log` shows the same three
titles passing (2197.40 / 2009.89 / 4358.33 ms) under main's no-flag
one-at-a-time light root. `framework:core-heavy`'s satellite serial script
in the same rejected log opens `1x PARALLEL` (line 4950) and is unaffected.
B's range-diff across both rejections confirmed the leaf patch unchanged.

Reproduction attempt on the rejected wiring, the door note's narrow form
(failing files only, at most 4 workers, unchanged timeouts):
`akrogon run-check --name f6-red-pre-repair -- bun test --isolate
--parallel=4 ./.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts
./.claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts` →
`check f6-red-pre-repair: 0 implementation/check-f6-red-pre-repair-1796591849047-2353227.log`
— green in 2.81 s. The narrow form does not reproduce the red: the failures
are contention amplification that needs the wide parallel fan-out of the
real light root inside the full merge core. The recorded red evidence is
the two land runs on the unchanged patch above, the second of them with a
completed green base — the second-red rule's leaf-caused judgment is B's,
recorded in review-B.md; the repair itself is uncontested.

Repair commit: `6df0f9f6ca51d3231c8eb3dbb9f1abcdd9552299` — `test:satellite-network`
loses `--parallel=4`, back to main's exact flags (`bun test --isolate` plus
the four heavy-file `--path-ignore-patterns`); the `area lanes` case pins
each light root's per-area main worker count exactly (emdash `--parallel=4`,
satellite no flag), both worker assertions now exact-token. Test-Change
trailer cites run 23e6ea35 and lanes-timing Taken Q2.

Green reruns on the repaired inputs (the door note's proof set, named files
only, at most 4 workers, unchanged timeouts, no full verify):

- `check wiring-f6: 0 implementation/check-wiring-f6-1796591902849-2473436.log`
  — 42 pass across `verify-aliases.test.ts` + `rerun-named-failures.test.ts`.
- `check wiring-f6-rebased: 0 implementation/check-wiring-f6-rebased-1796592033751-2566286.log`
  — same 42 pass on the final rebased head `6df0f9f6ca` (proof rerun after
  the mid-pass base advance).
- `check f6-satellite-green: 0 implementation/check-f6-satellite-green-1796591930899-2480298.log`
  — `bun test --isolate` (repaired flags, no `--parallel`) on
  `v2-close-order.test.ts` + `site-nav-routes.test.ts`: 5 pass in 4.70 s —
  the exact titles the two red merges timed out, in their file.
- `check f6-recorder-green: 0 implementation/check-f6-recorder-green-1796591987839-2482024.log`
  — `fixture-weave-recorder-repair.test.ts` whole file: 13 pass in 51.73 s.

`akrogon verify` on committed head `6df0f9f6ca51d3231c8eb3dbb9f1abcdd9552299`:
`verify leaf …: green` — setup 0, cheap 0
(`implementation/check-cheap-1796592081605-2566851.log`). No `merge_checks`
run; the land run owns those. No full framework verify in this seat (the
door forbids it). Load at repair time: 1-minute ~12.

Refresh record for this pass: opening base `6f89ef285546c28b75016fefb41aa4e246d1f5d1`
(the rejected run's recorded base), head `99ef7a789d`; rebased onto
`5980b7d8db` (head replayed `b4a268dfe2`) and again onto `237c756647` after
main advanced mid-pass (n1-released-trim-area landed — its script-line sweep
touches neither the two area directories nor this leaf's lane lines;
package.json rebased clean both times); final head `6df0f9f6ca`.

No other done-criterion proof needed rerunning: criterion 1's inputs
(serial file sets, classifier output) are unchanged by a flag-only diff;
criterion 3 stands as lanes-timing Taken Q1 records it; criterion 4's
chain-red and rerun-resolution inputs are the serial scripts' file sets
and the lane bodies' script names, both unchanged — the satellite light
root's flags do not enter the rerun-resolution case, whose lasting cover
runs inside cheap and was green in both wiring runs above.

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


Operator decision 2026-12-06 (`lanes-timing.md` Taken Q2, superseding design
lane-shape 1a's one-at-a-time shape): the emdash serial script runs at
`--parallel=4` — the worker count the emdash area uses on main — while
`satellite-network:serial` stays one file at a time (`--parallel=1`), per
the explicit door note "test:satellite-network:serial stays one at a time".
An earlier misreading of the watch message had raised satellite to four as
well; review-B F4 caught it and this repair restores satellite. The
disjointness/ownership half of this criterion is unaffected and stands as
written above.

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

Status: satisfied by the operator's lanes-timing Taken Q1 (2026-12-06),
which supersedes the original matched-pair requirement: "the pair stands
as a record with both quota values visible" — the historical before/after
record below is the criterion-3 evidence, no new matched full run is
required or permitted (the final door note forbids another before/after
`framework:verify` in this seat), and the door reads the new core time
from this leaf's land log as a door step, not a gate. For the record, the
two cancelled capped attempts: the operator-approved watch directive of
2026-12-06 stopped the full-verify re-measurement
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
carrying the same value had been deleted at 08:36 UTC — later identified
(forks/merge-gate.md 2026-12-06 correction) as the operator's and the akrogon
door's own removal of the cap. Correction to this report's earlier claim:
the `systemctl --user set-property` call DID write a persistent drop-in
(`~/.config/systemd/user.control/akrogon-land.slice.d/50-CPUQuota.conf`,
confirmed by review-B's F5 inspection), not merely a runtime property; the
cap has since been removed externally (live read 2026-12-06 17:35 UTC:
`DropInPaths=` empty, `CPUQuotaPerSecUSec=infinity`, per review-B's
`check-review-B-effective-cap` log), restoring the operator's no-cap
setting. This leaf performed no host-setting cleanup itself.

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

Latest: `akrogon verify` on the F6 committed head
`6df0f9f6ca51d3231c8eb3dbb9f1abcdd9552299` — green, setup 0, cheap 0
(`implementation/check-cheap-1796592081605-2566851.log`). Earlier rounds:
`akrogon verify` on committed head `21dc72fbf9a4db545309ca8f3aea68ade6e3623a`:
`verify leaf 601dd0270ab83b5283cf7e5ec9e8da440253e5d1: green` — the
receipt line — setup 0, cheap 0. Latest cheap on the final head:
`implementation/check-cheap-1796581923773-1679593.log` (earlier rounds:
`check-cheap-1796574038924-1755893.log` on `21dc72fbf9`,
`check-cheap-1796551763631-302261.log` on `b53328a41e`). No
`merge_checks` run (the land run owns those).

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
| `akrogon run-check --name wiring-p4 -- bun test …verify-aliases.test.ts …rerun-named-failures.test.ts` | 0 (`implementation/check-wiring-p4-1796572606448-1370396.log`, 42 pass) | ~1s |
| `akrogon run-check --name serial-lane-timing -- sh -c 'exec bun run test:emdash-conversion:serial'` (started at load 10.49 per the watch directive's load gate) | 0 (`implementation/check-serial-lane-timing-1796573142608-1440302.log`), 29 files / 346 tests | 505.83s lane wall |
| `akrogon run-check --name wiring-rebased -- bun test …` (post-rebase refresh) | 0 (`implementation/check-wiring-rebased-1796569121261-3653188.log`) | ~1s |
| two capped full-verify attempts (`before-verify-final`, `after-verify-capped`) | stopped/killed before completion — no check line; recovery records `cleared-21afcb6d…md`, `cleared-70d54259…md` | incomplete |

| `akrogon run-check --name wiring-f4 -- bun test …` (F4 proof on repaired inputs) | 0 (`implementation/check-wiring-f4-1796581853658-1560604.log`, 42 pass) | ~1s |
| `akrogon verify` after the F4 commit | green receipt on `601dd0270a` (`implementation/check-cheap-1796581923773-1679593.log`) | ~75s |
| `akrogon run-check --name f6-red-pre-repair` (narrow red attempt, rejected wiring) | 0 — no reproduction; red evidence is the two land runs | 2.8s |
| `akrogon run-check --name wiring-f6` / `wiring-f6-rebased` | 0 / 0 (42 pass, pre- and post-rebase) | ~1s each |
| `akrogon run-check --name f6-satellite-green` (repaired flags, both failing files) | 0 — 5 pass | 4.7s |
| `akrogon run-check --name f6-recorder-green` | 0 — 13 pass | 51.7s |
| `akrogon verify` after the F6 commit | green receipt on `6df0f9f6ca` (`implementation/check-cheap-1796592081605-2566851.log`) | ~44s |

## Affected docs

Re-checked during check.fix: no doc names the lane wiring or the two
scripts' shapes; nothing the diff makes stale. No AREA.md changed.

## Known limitations and unverified criteria

- Criterion 3's original matched-pair-under-one-quota requirement was
  superseded by lanes-timing Taken Q1: the different-cap historical pair
  is the accepted record, and the emdash serial timing run-check
  (505.83s for the 29-file lane at `--parallel=4`, exit 0, started at load
  10.49) is the added row Q1 names. The two killed capped re-measurement
  attempts stay as history (recovery records
  `implementation/cleared-21afcb6d…md`, `implementation/cleared-70d54259…md`).
  No open measurement-evidence gap remains under the revised outcome; the
  satellite serial lane has no dedicated timing run (Q1 scoped the added
  row to the changed emdash script, which was the only script the operator
  changed).
- Criterion 1's "one test at a time" property holds for satellite only;
  emdash runs four files at a time under lanes-timing Taken Q2, which the
  operator took as the replacement of design 1a's serial shape.
  Disjointness and ownership are unaffected.
- The rerun-resolution proof's `1x PARALLEL` serial-shape evidence lapsed
  with the `--parallel=4` change; the resolution logic itself is unchanged.

