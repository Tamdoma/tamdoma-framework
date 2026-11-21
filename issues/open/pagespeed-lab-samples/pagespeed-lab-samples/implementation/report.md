# Implementation report: pagespeed-lab-samples

Slot A, implement pass, 2026-11-21. Base `53807cd9a09d8dfa094ec80faa4c3263d68189fc` (refreshed from `0f6a52c0…` mid-pass); committed head `765e7f2a1b`.

## What landed

- `28e9a438` criterion tests committed before product code (planned red recorded in plan.md).
- `c5f61fdc` worker U1 (worktree `…-u1`, detached commit `ad387a70` cherry-picked): `shared.ts` gains `LAB_METRIC_IDS`, `LabSampleAttempt`/`LabSampleSlot`/`PagespeedSamplesFile`, `parsePagespeedSamplesFile`, `representativeSample`, `spreadOfSamples`; private require helpers take a `ValidationErrorFactory` so both parsers share them.
- `0eb2926` worker U3 (worktree `…-u3`, commit `6eefab1e` cherry-picked): README documents the up-to-5-samples behavior, the sidecar, and the duplicate budget.
- `9f613430` A-implemented `collect.ts`: `labPass` rounds across slots, attempt recording with `counted` flags, duplicate budget (2 extras measured-only after the page_error fix below), sidecar-first persist, quota-mark projection, `doneThisRun` for unrecorded results, `processed` off open sidecar slots, sidecar-driven eligibility with `RETRIED_STATUSES` fallback.
- `5ed28891` planned-test expectation corrections (see Fixes).
- `765e7f2a` lint repairs (see Fixes).

## Decisions kept

D1–D10 implemented as planned. One refinement worth naming: a quota mark or `api_error` result ends a slot's part in the current run (`doneThisRun`) — api_error keeps today's write-and-move-on handling, and without this an erroring API loops forever. This is an implementation-only constraint; recorded here rather than as a plan change (no locked decision affected).

## Fixes

- F1 planned-test corrections (`5ed28891`): T2 count expected 5 calls where criterion 2's 2-extra budget correctly closes at 4; T3 expected in-run continuation after api_error where criterion 3 keeps today's end-of-participation handling; T4's quota was placed after untouched slots could not stay untouched (any later slot is called in earlier rounds) — redesigned so quota fires at a middle slot in round 1. All three are expectation corrections to my own planned tests, committed with `Test-Change` trailer citing the criteria.
- F2 product bug found by T3: uncounted `page_error` attempts spent the duplicate budget (slot closed at 2 attempts). Fixed by counting extras over uncounted *measured* attempts only. Part of the feat commit's final state; the red was observed in run `check-u2-tests2-…`.
- F3 lint (`765e7f2a`): `verify` found 3 error-level diagnostics in leaf files (2× `noAssignInExpressions`, 1× `useIterableCallbackReturn`); fixed, `Test-Change` trailer on the test line. First `akrogon verify --known-red` judged `fail` with a green base — correct, the errors were in the leaf's own diff; not a base red, nothing filed.

## Proof

- Criterion proof: `akrogon run-check --name criteria-final2 -- bun test --isolate ./integrations/tests/pagespeed.test.ts` → exit 0, 36 pass / 0 fail on `765e7f2a1b`, log `check-criteria-final2-1795277549296-553071.log`. All 7 done-criteria proven by the six `lab sampling` cases plus the two updated quota/resume cases, mapped in plan.md.
- `akrogon verify` on `765e7f2a1b` → green (cheap receipt; `verify leaf 765e7f2a1b…: green`).
- Worker runs: `check u1-shared: 1` (baseline reds only), `check u1-typecheck: 0`. U3: prose only.
- Iteration logs: `check-u2-tests…`, `check-u2-tests2…`, `check-u2-tests3…`, `check-u2-tests4…` (the fail-before history for F2/T2–T4 corrections), `check-u2-tests5…` first all-green.

## Known limitations and unverified criteria

- Live PSI repeat-call caching and real-world spread stay unproven by design (stated in the design); no live call was made.
- `pagespeed-samples.json` is lab-only; a deleted `pagespeed.json` rebuilds lab slots and refetches field slots (field results live only in `pagespeed.json` — unchanged contract).
- No unverified done-criteria.

## Environment and grants

No credentials consumed (`env_names: []`); the suite injects a sentinel key. No paid or live operations, no grants drawn.

## Wave summary

Wave 1 delegated (U1 shared.ts + U3 README, two workers, both returned clean commits and complete reports); wave 2 (U2 collect.ts) implemented by A after U1 landed. Worker worktrees removed.

## 2026-11-21 check.repair (A)

B repaired the three product findings in check.repair (F1 duplicates given their own budget, F2 quota stop restores a displaced measured projection, F3 sidecar commits before the in-memory projection) and handed A the three missing proof cases. Repair head `e7c4a10e5995d73353b3f3299ca1afff7ea8a297` is test-only:

- `e7c4a10e59` — the median case uses a non-monotonic LCP order so the representative is not the middle call and the per-metric spread is recomputed from counted attempts (criterion 1); a new case closes url1 mobile at its attempt bound while url1 desktop's quota marks the open slots, then asserts zero calls for the closed slot on rerun (criterion 4); a new case blocks the `pagespeed.json` write behind a committed sidecar rename and asserts the stale projection is corrected on rerun with no re-calls for the closed slot (criterion 5). `Test-Change` trailer cites review fixes F3–F5 and the criteria.
- Deliberate-break evidence: removing the sort in `representativeSample` fails the median case (`check break-f4-nosort`, `check-break-f4-nosort-1795278238386-944594.log`); treating closed slots as eligible fails the rerun call counts (`check break-f5-open`); dropping the sidecar rebuild fails the recovered projection (`check break-f3-norebuild`, `check-break-f3-norebuild-*.log`).
- `akrogon run-check --name checkfix-criteria-final -- bun test --isolate ./integrations/tests/pagespeed.test.ts` → 41 pass / 0 fail on `e7c4a10e59` (`check-checkfix-criteria-final-1795278286508-967551.log`).
- `akrogon verify` on `e7c4a10e59` → green.

No product files changed in this pass; grants unchanged.

## 2026-11-21 check.repair round 2 (A)

B's re-review reopened F4 on the per-metric gap: the C1 case checked non-LCP spread keys only, so mapping every range to the LCP values still passed. Repair head `05d7bf322e9a94fccdb1d5b84fe6751766922375`:

- `05d7bf32` — `measuredCall` scales `total-blocking-time`, `first-contentful-paint`, `speed-index`, and `cumulative-layout-shift` from the variant's LCP so spreads differ per metric; the C1 case now asserts each `LAB_METRIC_IDS` spread as min/max over the counted attempts' own values and compares the full lab slot against the median-LCP attempt. `Test-Change` trailer cites F4 re-review and criterion 1.
- Deliberate-break evidence: spreading LCP values over every metric in `spreadOfSamples` fails the per-metric assertion (`check break-f4-wrongspread`, `check-break-f4-wrongspread-*.log`).
- `akrogon run-check --name checkfix-r2-final -- bun test --isolate ./integrations/tests/pagespeed.test.ts` → 41 pass / 0 fail on `05d7bf32` (`check-checkfix-r2-final-1795278552317-1023308.log`).
- `akrogon verify` on `05d7bf32` → green.

No product files changed; grants unchanged.
