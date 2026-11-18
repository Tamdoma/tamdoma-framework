# Rebuttal D: verify-load-flakes merged map

Slot D, 2026-11-18, HEAD 3b790a7d9c. Disagreements only. Tiers: T1 = I ran it, T2 = code read at HEAD, T3 = another slot's claim I did not check.

## Misstated evidence

- E1 F3 tags "`akrogon flaky` lists 0 flips for it" with D. My map does not say that. My `akrogon flaky` output (T1, 2026-11-18) has one `(script) hooks:selftest` flip on 2026-11-14 with no case name. Drop the D tag or say "0 named flips".
- E2 R3 tags "65 of 77" with D. My map said 62 of 74. At HEAD the count is 77 scripts, 12 with `--timeout`, so 65 of 77 is right and my number was wrong (T1, grep of `package.json`).
- E3 F2 cascade: accepted. My map said "I see no shared file", which was wrong. `createTempProjectRoot` writes `process.env` and `cleanup()` restores it (`.claude/hooks/tests/harness/temp-project-root.ts:28-45`, T2). I did not reproduce the cascade myself (T3 for the trace).

## Lines wrong at HEAD

- H1 R3 cites `merge-gate/forks/load-flakes.md:30` for Taken 2a. It is line 31 (T1, grep). `:35` is right.
- Rest: none. `site-capture.ts:626`, `:373`, `run-verify-stages.ts:144` and the six op lines check out (T1).

## Picks

- K1 settled: none.
- K1b: I change my pick to all ops, done as one shared step. The same two lines, `openPage` then `setViewport`, sit in `measureOnce` and six more ops (`page-measure.mjs:1346-1348`, `1451`, `1485`, `1543`, `1566`, `1614`, `1631`, T2). Fixing one leaves six copies of a known-bad order, and C reports a nav-group flake today (T3). Shape: one open helper that takes the width and height, sets the viewport on the blank tab, then navigates. `captureAnchor` already does this. Cost: P1 widens to every capture op's recorded output, so the leaf names every changed file.
- K1c: I hold "no". With the viewport set first, my probe shows one fetch of `gallery-640w.png`, complete at the load event, with a 2 s server delay (`/tmp/verify-load-flakes-d/probe-reorder.mjs 2000`, T1, 2026-11-18). There is no second fetch left to wait for. A wait on a live site needs its own bound for a stalled image, which is a new timeout to tune and a new way to fail.
- K1d: record only. It causes no red. It is a false value (`current_src` holds the page path), so it deserves its own seed, with a named consumer of `current_src`.
- K2, K2c: none.
- K2b: neither repair in this leaf, and no prebuilt fixture template. Reason: the cascade needs bun to start the next case while the old one still runs, which happens only after a timeout. In 7a0e9268 the exit 1 followed the 5119 ms timeout in the same describe (T1, the `err` file). So every cascade red sits in a run that is already red, and K2's 30 s floor removes the first red (measured max 5109 ms at load average 280, T1). The cascade costs diagnosis, not landings. K2c pays that cost: the next one prints `UPDATE_BASELINE_MISSING`. The helper has 121 importing files at HEAD (T1, grep, against the merged "20+ callers"). A change there is its own leaf with its own proof. Record it as a seed: process-wide env shared across async cases.
- K3: separate. It saves verify minutes, which is verify-speed scope. The operator asked for flaky tests.
- K4, K5, K6: none.

## Pitfalls and outside the intake

- none.
