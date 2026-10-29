# Implementation report: verify-lane-balance

Serial-solo run (plan U1). Base `c2d25d82c` (post chain-recorded-audit + two `add issues` commits), head `1520752bf` (one commit, package.json only).

## Result

`bun run framework:verify:cheap` + `bun run framework:verify:core` on this host: **16.0s + 221.1s = 237.1s < 240.6s** and < base 324.8s. Both stages exit 0. Criterion 1 and 2 green; criterion 3 not needed.

## Before / after

Stage walls (bun `Done in` of the stage script):

| stage | base | head |
|---|---|---|
| cheap | 16.0s | 15.9s |
| core | 308.8s | 221.1s |
| total | 324.8s | 237.0s |

Lane sums (per-script `Done in` in same runs):

| lane | base | head |
|---|---|---|
| rest-a | 213.0s | 212.3s (emdash pair alone) |
| rest-b | 250.5s | 209.6s |
| rest-c | 193.8s | 215.0s |
| rest-d | 308.8s | 221.1s |
| core direct max | 107.2s (cf-workers-deploy) | 165.4s (satellite-network) |

## Change

`package.json` only. `test:satellite-network` (160.6s) and `test:version-migration` (111.7s) moved out of the sequential lanes into `framework:verify:core`'s parallel set; `test:emdash-kit`+`test:e2e:emdash-kit` (pinned pair, sequential) alone in rest-a; remaining 122 scripts LPT-split over rest-b/c/d (~187s each on base times) with browser-heavy members late in each lane. Cheap unchanged. No script added, removed, renamed, or run twice: base↔head `Done in` sets identical (136 core + 21 cheap), `verify-aliases` suite 28/28 green.

## Contention check (plan D5)

Moved scripts, base→head `Done in`: satellite-network 160.6→165.4s (+3%), version-migration 111.7→114.0s (+2%) — fine. `test:variant-parity` (stayed in a lane) 53.9→64.1s (+19%, above the 15% flag); it passes and does not set the wall, recorded for the duration-history sensor. General inflation under the new parallel mix is ~5-25% on browser tests; accounted for in the lane numbers above.

## Commands and evidence

- `akrogon run-check --name verify-base-cheap` exit 0 — `implementation/check-verify-base-cheap-1793197065583-914607.log` (first attempt exit 1 pre-install: deps missing, ran setup `bun install --frozen-lockfile --backend=copyfile` under flock, retry green)
- `akrogon run-check --name verify-base-core` exit 0 — `implementation/check-verify-base-core-1793197376156-922708.log`
- `akrogon run-check --name verify-head-cheap` exit 0 — `implementation/check-verify-head-cheap-1793199772334-2793288.log`
- `akrogon run-check --name verify-head-core-r6` exit 0 — `implementation/check-verify-head-core-r6-1793199746271-2592803.log`
- `akrogon run-check --name aliases-r4` exit 0 — `implementation/check-aliases-r4-1793199134032-2430934.log`
- `akrogon verify` on `1520752bf`: `verify leaf 1520752bf8e56add2b151b84834f834e4c9d1147: green`
- Red intermediate runs: `verify-head-core` (cf-deploy flake), `verify-head-core-r2` (variant-parity load flake on v1 arrangement), `verify-head-core-r3/r4` (cf-deploy flake on v2), `verify-head-core-r5` (cf-deploy flake on final arrangement, retried green at r6). `cf-workers-deploy` solo rerun exit 0 — `check-cf-deploy-repro-1793197932398-1589259.log`; known-flaky per `issues/seeds/470-test-cf-workers-deploy-intermittently.md` (capture tests race under parallel verify load).

## Proof-command correction (plan-issue rule)

Plan named `bun run framework:verify` as the criterion-1 command. `akrogon run-check` refuses configured merge_checks commands (`bun run framework:verify` is `merge_checks.verify`). Corrected to the criterion's literal form: `bun run framework:verify:cheap` then `bun run framework:verify:core`, same scripts and runner as the wrapper; the dropped `run-verify-stages.ts` layer only prints `wall_time=` lines and its exit-code gate is reproduced by the stage exits. Equivalence guard: identical script set runs; a deliberate break still exits non-zero through both stages.

## Iteration notes

- v1 (sat-net + variant-parity direct, 4 lanes): variant-parity flaked under the t=0 parallel burst (its fixtures race browser timing); over-budget lanes under load.
- v2 (sat-net + version-migration direct, 4 LPT lanes, browser tests late): emdash pair inflated any lane holding it past 220s.
- v3 (emdash pair dedicated to rest-a): landed. cf-deploy flake appeared 3x across v1-v3 runs and passed at r6; its 3 failures under this leaf's arrangement plus green solo run match seed #470's load-sensitivity. Left as a recorded limitation — the leaf's criterion is the timed green run, which r6 supplies.

## Refresh log

- Session start: branch rebased `9adce2ce5` → `c2d25d82c` (two `add issues` commits; no code). AKROGON_BASE `c2d25d82c`.
- End: `git fetch origin` clean, no new upstream commits.

## Limitations

- Margin to 240.6s is ~3.5s on this host; ambient load swings lane sums ±15%. Rerun trigger: any lane membership or member-duration change.
- cf-deploy capture flake (seed #470) is unchanged by this leaf and can still red a merge run; seed remains the tracking issue.
