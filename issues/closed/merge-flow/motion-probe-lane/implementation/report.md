# Implementation report: motion-probe-lane

Head: `f325a605c` on base `1a9e863f6` (origin/main at handoff; refreshed
mid-pass — see Rebase). Worker worktree `motion-probe-lane-u1` removed.

## Changed files and reasons

- `package.json` (397b2c3ed → rebased f325a605c): `test:motion-probe` removed
  from `framework:verify:rest-a`, added as a direct `framework:verify:core`
  member between `test:audit-satellite-network` and `framework:verify:rest-a`.
  Plan D1; criterion 1/2.
- `.claude/hooks/tests/verify-aliases.test.ts` (20930221e → rebased
  485e6c8c7): `heavyLanes` gained `test:motion-probe`; planned-test update
  from plan.synthesis (U0), committed red-first with `Test-Change:` trailer.

## Criterion 2 measurement (deciding evidence)

Six `TMPDIR=/tmp bun run framework:verify:core` runs in the worker worktree,
same checkout 20930221e, sequential, machine verified quiet by pgrep before
each run. Per-lane times are bun's own `<lane> | Done in Xs` lines
(logs under `implementation/logs/`).

| Run | render-sat | variant-review | cf-workers-deploy | audit-sat-net | motion-probe | rest-a | rest-b | Longest |
|---|---|---|---|---|---|---|---|---|
| before-1 | 100.02 | 67.25 | 227.24 | 57.64 | (in rest-a) | 252.58 | 248.23 | 252.58 |
| before-2 | 84.89 | 54.44 | 222.96 | 40.23 | (in rest-a) | 244.61 | 235.18 | 244.61 |
| before-3 | 89.06 | 55.94 | 224.18 | 41.52 | (in rest-a) | 254.59 | 240.01 | 254.59 |
| after-1 | 88.67 | 55.85 | 223.98 | 41.75 | 51.66 | 209.91 | 237.26 | 237.26 |
| after-2 | 86.50 | 54.76 | 223.23 | 40.27 | 51.86 | 207.43 | 232.84 | 232.84 |
| after-3 | 87.51 | 55.59 | 224.01 | 41.77 | 51.50 | 210.13 | 238.57 | 238.57 |

Median longest lane: before 252.58 s, after 237.26 s → −15.3 s → **keep** (D4).
Pole moved from rest-a to rest-b on the after side; `test:cf-workers-deploy`
(~223 s) is no longer the wall either way.

## Done-criteria → proof

1. Probe runs exactly once per core run beside rest-a:
   `AKROGON_BASE=1a9e863f… bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`
   → 17 pass 0 fail on f325a605c; after-side logs show one
   `test:motion-probe | Done in ~51.7s` lane line per run and zero rest-a
   member lines for it.
2. Kept only when shorter: measured, kept (table above; D4 applied).
3. Same motion proof outcome: `bun run test:motion-probe` exit 0 before and
   after (`logs/probe-before.log`, `logs/probe-after.log`, identical
   "probe records match playwright observations on 4 pages"); lane green in
   all 3 after-side core runs.

## Commands run

- `akrogon run-check --name parity` → 23 pass 0 fail
- `akrogon run-check --name contracts` → `contracts: ok` (pre-existing
  `outputs_written` warns in test-audit-backlink-portfolio)
- `akrogon run-check --name test` → exit 0 (parity + contracts)
- `akrogon run-check --name test_changed` (AKROGON_BASE=1a9e863f…) → exit 0
- `akrogon run-check --name selftest` → 3670 pass 0 fail (340 s; includes
  the updated verify-aliases suite green)
- `akrogon run-check --name cheap` → exit 0
- Worker changed-test (`AKROGON_BASE=349c15739… bun run hooks:parity &&
  bun run contracts:verify`) in u1 → green, reported
- Wall times: 6 core runs ≈ 4.2–4.6 min each under quiet conditions; probe
  runs ≈ 51 s each; selftest 340 s.

## Rebase

Mid-pass refresh picked up sibling leaf playback-to-core (main gained
`test:playback-probe` as a core lane, `349c15739` → `1a9e863f6`).
Conflicts in verify-aliases.test.ts (heavyLanes union + title) and
package.json (core line ordering) resolved keeping both true sides:
heavyLanes holds both probes; core order keeps playback-probe trailing.
The measurement ran on the old base (7 lanes after); the merged core is 8
lanes. Comparison stays valid — the move's mechanism (rest-a shrinks by
motion-probe's ~52 s; probe runs beside other lanes) is unchanged by an
additional peer lane — but the medians are recorded against base
349c15739, noted here for review.

## Worker notes / incidents

- First worker (sa-1) was cancelled: its inherited TMPDIR
  (`~/.akrogon/scratch/...`) is too long for Chrome's singleton socket, so
  `verify-motion-coverage.js --self-test` hung mid-run; its two
  wrapper-killed core runs were invalid and discarded. sa-2 relaunched on
  the retained worktree with `TMPDIR=/tmp` prefixed on every run.
- One `parallel-selftest` bun test from another seat co-ran briefly; it is
  not a `framework:verify:core` process so exclusivity held.
- Old log dir `/tmp/mpcore-u1-mjY0Qf` retains sa-1's killed logs as
  evidence; decision used only `/tmp/mpcore-u1.BcJojl`.

## Known limitations / unverified criteria

- Median comparison was measured on base 349c15739 (pre-playback lane);
  see Rebase. No criteria unverified.
- `merge_checks.verify` not run here — reserved for merge per workflow.

## check.fix — 2026-10-11 (B's F1 repair)

B's F1: the keep decision lacked timing on the reviewed 8-lane schedule.
Repaired by re-measuring on head f325a605c (worker u2): `test:playback-probe`
present as a direct member on both sides, only `test:motion-probe`
membership varied (before = inside rest-a, after = direct member).
Logs: `implementation/logs-r2/`.

| Lane | B1 | B2 | B3 | A1 | A2 | A3 |
|---|---|---|---|---|---|---|
| test:render-satellite | 93.76 | 105.87 | 107.32 | 99.44 | 102.01 | 114.70 |
| test:variant-review | 59.95 | 67.01 | 68.39 | 61.88 | 66.46 | 76.63 |
| test:cf-workers-deploy | 227.40 | 230.27 | 234.81 | 228.57 | 230.14 | 234.16 |
| test:audit-satellite-network | 46.67 | 54.30 | 55.84 | 49.35 | 53.88 | 64.07 |
| test:motion-probe | (in rest-a) | (in rest-a) | (in rest-a) | 54.53 | 57.62 | 61.24 |
| framework:verify:rest-a | 320.95 | 265.18 | 286.39 | 233.70 | 227.79 | 244.74 |
| framework:verify:rest-b | 262.11 | 259.04 | 274.06 | 255.90 | 253.28 | 270.74 |
| test:playback-probe | 39.05 | 38.83 | 39.67 | 45.81 | 46.74 | 48.88 |

Longest/run: before 320.95 / 265.18 / 286.39, after 255.90 / 253.28 /
270.74. Medians: 286.39 → 255.90 (−30.49 s) → **keep**; HEAD f325a605c
already carries the move, so no new commit (revert path would have
restored package.json + heavyLanes in one commit).

- Probe: `bun run test:motion-probe` exit 0 before and after
  (logs-r2/probe-*.log).
- Invalid runs discarded and rerun per plan note: `core-before-2.invalid-1`
  (playback-probe cdp_timeout), `core-after-1.invalid-1` (playback-probe
  pause flake) — sibling-lane flakes, no `Done` lines, never counted.
- Gate waits: ~20 min total while other seats' verify runs finished;
  pgrep exclusivity held for all 6 valid runs.
- Post-repair proof on unchanged head f325a605c: verify-aliases 17 pass
  0 fail (TMPDIR=/tmp/akr-1000/6855/e79e0c52); `akrogon run-check`
  parity 23/23, contracts ok, cheap exit 0; test/test_changed/selftest
  green earlier this head — evidence reused.
- Nit for review: `test:playback-probe` lane flaked twice under parallel
  load (cdp_timeout once, pause-persistence once) — sibling leaf's lane,
  noted, not repaired here.

Plan note added: `## Implementation notes` 2026-10-11 — F1 scope
(8-lane schedule, only motion-probe varies) and TMPDIR/exclusivity run
rules now in plan.md.

Base and head after repair: base 1a9e863f6, head f325a605c (unchanged).
