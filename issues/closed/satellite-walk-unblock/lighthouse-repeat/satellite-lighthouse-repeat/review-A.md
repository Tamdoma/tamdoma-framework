# Review A: satellite-lighthouse-repeat

Base: 96998448691a551a577187c5fa1bb36202e498c9. Reviewed head: 4f6f32e783acc6ad13284fcf586595f841b508c8. Diff: 4 files, +253/-32 (audit-core.ts, run-fixtures.ts, quickref.md, check-lighthouse.md), matching plan ownership exactly.

## Judged against plan/design/brief

- D1: `missedLighthouseFloors`/`lighthouseRunMeetsFloors` is the single floor rule; rerun loop and verdict both call it, noindex exemption inside. No second rule, no shared library (locked correction).
- D2: per-page `while` runs once unconditionally, then only while the last run fails and `runs.length < 3` — cap and retry-only-when-failing are both correct; `scores` = first passing run else last; `runs` in order; `user_agent` taken from the same index as `scores`. Invocation, warning, and `LIGHTHOUSE_RUN_FAILED` parse guard moved verbatim into `lighthousePageRun` before `runs.push` — an unparseable run halts and records nothing (criterion 6).
- D5/criterion 7: verdict judges `page.runs ?? [page.scores]`; scores-only recordings keep the byte-identical `path:key` message. `runs` pages get `path#N:key` per run. A page fails only when no run passes.
- Criterion 3: combining categories across runs is unreachable — each run's scores object is judged independently.
- Criterion 5: passing first run exits the while after one call (argv==1 asserted).
- Design exclusions honored: `verify-lighthouse-floor.js` untouched, invocation unchanged, no new outside operation, no new artifact on a passing audit.
- Consumers verified: `collectLighthouseEvidence` now emits `runs`; `chain-evidence` readers accept its absence (committed evidence has none and replays green inside `framework:verify:cheap`); `assertLighthouseChromium` reads `pages[].user_agent`, still emitted.
- Existing recorded-format expectations preserved: `LIGHTHOUSE_FLOOR_FAILED` (recorded 70) and the noindex recorded cases still assert `path:key` — green.

## Docs

- quickref `LIGHTHOUSE_FLOOR_FAILED` row and `subroutines/validation/check-lighthouse.md` steps/halts updated and accurate. `SKILL.md` row and `check-lighthouse.ts` header still accurate. No AREA.md in the diff. No documented behavior left stale.

## Verification evidence

- Criterion proofs C1-C7: `check lh-repeat-all: 0 implementation/check-lh-repeat-all-1793516570730-1119981.log` on head — all six `lighthouse repeat:` cases PASS.
- Lighthouse regression filter: `check lh-regression: 0 implementation/check-lh-regression-1793516481565-1063620.log` — every lighthouse-matched case PASS.
- Full planned regression `bun run test:audit-satellite-network` (named in plan.md Regression checks, not run in the implement pass): reviewer ran it — `check audit-suite: 0 implementation/check-audit-suite-1793516872581-1344263.log`, 145 fixture cases + 87 bun tests, 0 failures. Evidence gap resolved.
- `akrogon verify` receipt on head: green (includes `framework:verify:cheap` + `test:satellite-fixture-network` recorded replay).
- `Test-Change:` trailers present on all three test commits, one line each, with source+reason after the path.
- Base red evidence recorded in plan.md for all criteria, including the two temporary-break reds (exemption drop, duplicated run), both reverted.

## Findings

- Nit N1: a recorded output carrying `runs: []` fails `LIGHTHOUSE_FLOOR_FAILED` naming no runs (`some()` vacuous false, legacy arm skipped by `runs === undefined` check). Deferred: every producer path emits ≥1 run, all recorded inputs are trusted equally (a bogus `scores` already misjudges), and no realistic source writes an empty array today. Promotion: a captured `lighthouse.json` with empty `runs` or a producer that could emit one.

## Verdict

ready — all seven done-criteria proven on head, docs current, verify green, no Fixes and no blocking Nits.
