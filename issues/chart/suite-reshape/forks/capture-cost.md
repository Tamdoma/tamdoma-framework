# Fork: capture-cost

## Question

How do the storefront-evidence captures get cheaper while every assertion and verdict stays the same?

1. Share one read-only capture output per distinct argument set, and does the scroll-0 comparison reuse the shared default output as its first run?
2. Keep the 1440 width in these real-Chrome tests, or capture 360 only there?
3. Fix the per-op browser-process spawn in page-measure inside this chart, or chart it separately?

## Findings

- better-than-training · merge verify logs L1-L3 (B), verify-runs.jsonl 137 green rows (C), pool-parity log (A), read 2026-10-19 · storefront-evidence.test.ts takes 359 s of meta-content-coverage's 420 s, 8 real captures at about 45 s, 7 with identical default arguments plus 1 `--no-card-measure`.
- better-than-training · storefront-evidence.test.ts:57-58, 250-256; site-capture.ts:28, 711-736 (C, read 2026-10-19) · each run captures 7 routes × widths 360 and 1440; no assertion in the file reads a 1440 output.
- better-than-training · A's measurement, 2026-10-19, idle host · one real capture run: 46.7 s wall, 556 `blepsis` process spawns summing 45.4 s, per-op floor about 40-65 ms; page work reported by the capture (`core_ms + evidence_ms`) about 21 s. Spawn site page-measure.mjs:312-336. No timeout or retry sleep fired.
- practitioner · Fowler, "Eradicating Non-Determinism in Tests" 2011-04-14 (B); Meszaros, xUnit Test Patterns "Shared Fixture" 2007 (C); Playwright fixtures and auth docs (B,C) · reusing an expensive fixture is safe when it is immutable and no test writes to it; mutation and shared failure are the costs.
- better-than-training · storefront-evidence.test.ts:238-265 (B rebuttal B3) · the scroll-0 test compares a default and a no-card capture by PNG hash and evidence equality; it asserts nothing about the two runs being private to the test. Reusing the shared default as run A keeps two independently executed captures. Stub determinism is checked separately (site-capture.test.ts:89-102).
- Savings by branch (C rebuttal D1, B rebuttal B3): shared default reused by scroll-0 removes 6 captures, about 270 s, suite about 463 s; scroll-0 keeping a fresh run A removes 5, about 225 s, suite about 508 s.
- better-than-training · site-capture.ts:733-759 and run-site-capture.ts:149-157 (B rebuttal B2) · the capture loops both widths before CLI success, and an exception exits non-zero, so a 1440-only crash today fails every capture-status assertion in the file.
- Correction to A's sizing (C rebuttal D4): the 556 spawn times contain the page work, so fixed overhead is about 22-25 s of the 46.7 s (556 calls × about 40-45 ms floor), not 30 s. After sharing (1a) only 2 real captures remain in this file, so a spawn fix saves about 50 s here.
- Failure path (B rebuttal B6): equal test and assertion counts do not prove the same defect still turns the same tests red; a broken shared capture must be exercised.

## Taken

Operator 2026-10-19: "1a | 2a | 3b |" (answered the plain-language rewrite of round 1 after "elid").

- 1a: storefront-evidence takes one default capture and one `--no-card-measure` capture; every real-capture test reads those two read-only outputs; the scroll-0 comparison uses the shared default as its run A. 8 real captures become 2. Estimate: suite about 12.2 → 7.7 min.
- 2a: both widths (360 and 1440) stay in these real-Chrome tests.
- 3b: the per-op browser-helper spawn (page-measure.mjs `bc()`, 556 spawns per capture run) is fixed inside this chart. Superseded by lanes 3a (2026-10-19): the fix moved to chart [capture-session](../../capture-session/forks/spawn-cost.md).

Binding avoidance mechanisms (1a): tests read the shared output and never write into it; one deliberate break of the shared capture shows every test that fails today still fails, with its stderr (B); the same tests and assertion counts run (68 tests, 343 expects in meta-content-coverage) (C).
