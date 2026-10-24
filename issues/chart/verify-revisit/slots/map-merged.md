# Merged opening map (A, B, C)

## Time budget
- The "20 minutes" = execution + queue wait. Audit-ledger-seed run: 867 s wait, 387 s execution (A,B,C). Queue line removed today (akrogon 20455420), so wait now comes only from host load.
- Execution: clean 375-387 s; 2026-10-24 median ~495 s, p90 ~745 s under load (B,C). Load inflates spawn-heavy scripts 2-7x (C: factory-update 75 -> 547 s).
- Critical path rest-d 345-496 s (A,B,C). Inside it lighthouse-floor 168 s + variant-parity 48 + hero-first-paint 43 = 72% (B,C). Lighthouse criterion 4 alone 99.7 s (B,C).
- Other poles: meta lane 226 s of which spaced-checkout one test 158 s (B,C); rest-c 235 s (emdash e2e 138 + unit 66) (A,B,C); cf-workers-deploy 194, render 180, hooks:selftest 166 (A,B,C).
- Cheap 28 s, browser-owner 13.8 s of it (A,B,C). Cheap also gates every leaf check.

## Cut candidates (agreed unless marked)
- K-spaced: spaced-checkout 158 s, two full clones + installs + rerun suites. B: shrink to narrow per-reader special-path cases (lint misses aliases). C: cut, keep one tiny consumer. Differ on how much survives.
- K-lighthouse: criterion 4 runs real Lighthouse twice over 5 pages to prove route selection. Prove selection below the runner, keep one real smoke/score/failure case (B,C).
- K-dup: backlink-promotion-map twice (A,B,C); backlink-audit-spine twice (C). Delete one copy; C: extend verify-aliases to assert each script once.
- K-parity: variant-parity-shared-browser duplicates the self-test's injection seam; fold seam into self-test, delete standalone (B,C). C: replace fixed 200 ms waits.
- K-capture: capture-failure-mode cleanup tests (82 s, 51 s) launch the real capture driver to prove root cleanup; replace with minimal lifecycle witness, keep adjacent real evidence test (B,C).
- K-factory: factory-update spawns a fresh bun per fixture file (51 files) (C).
- K-fossils: 164 test files carry leaf "criterion N" proofs that became permanent gate tests; audit by defect class, cheaper survivor (C). B: no whole obsolete suite proven; judge per defect, not by names.
- K-playback: playback-probe 100 s (one test 68 s), motion-probe 52 s, real-time waits; candidate only (C).
- K-meta-meta: sb-lens-meta, sb-cf-domain-meta (C, small).

## Flaky (agreed: fix or fold, never rerun-to-green)
- runParity 5: child exit 11 = parity nonzero, report hidden; fixed 200 ms waits (B,C). Fold per K-parity.
- second prepareRun 4, failed new-entries, phase-capture 3, validate-phase-sequence: whole-checkout archive/install/status before the assertion, default hook timeouts (B,C). Shrink fixtures.
- shallow replay 3: depth-1 clone of 36k files hits 30 s timeout; build a minimal shallow repo, keep one real shallow boundary (B,C).
- stale-axis 2: 5.3 s vs 5 s default; prepare valid evidence once, copy per arm (B). C: cause unproven.
- unnamed 9 / no-name 6: attribution first (C); classify per log (B).

## Structural
- Rebalance lanes from medians after cuts; S1 ceiling 359 -> ~235 s (A,B,C). Keep suite-reshape keep-rule.
- Shrink repeated clones/installs/spawns before tuning workers (A,B,C).
- Keep --isolate where globals mutate (B,C). Keep cheap fail-fast (B,C).
- hooks:selftest shard by recorded file times (C).
- Concurrency cap / total load (C S2) vs no caps (operator stance, browser-cost H4 and today).
- Regrowth guard: lighthouse added 168 s four days after suite-reshape with nothing flagging it; per-script budget (C). B: not raised.
- Trigger change (nightly/main) reopens verify-gate 2a/2c, operator-settled; no owner for main red (B,C).
- Selection/caching at merge foreclosed by verify-speed 1a (B,C).

## Earlier charts
Every earlier chart reshaped or parallelized; none audited test value (C). Balance decayed within days (C). This chart's new license: cut tests.

## Practitioners
Shopify (Bruckmayer 2021; Stergiou 2022), Dropbox 2020, Vocke/Fowler test pyramid 2018, Micco/Google flaky 2016, Fowler non-determinism 2011, SWE at Google ch. 23 (B,C). Agree: measure tail first, remove duplicated high-level proofs when a lower check covers, fix flake causes. Disagree: selection/post-submit accepted at Google/Shopify with graphs and owners; absent here.
