# dilutor-rebalance — implementation report

Serial-solo pass (every wave holds one unit; no workers). Slot A, pi/devin.

## Base and head

- Rebased onto `origin/main` `841baa1b55` at pass start (prior base `bd4c9e2d40`, prior head `21859d3ba`).
- Committed head `04e2e657c8`.
- `akrogon verify`: **green** on `04e2e657c8` (17s; receipt in `issues/verify-runs.jsonl`).

## Changed files

- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` (new): shared opener — `loadSwapContext` (config, ledger, eligibility with `assertFitCurrent`, sitemaps, deployed/never-deployed split, `savedDilutors`, projected tally seeded from `projectedDilutorTally`) and `recordSwapIdeas` (the single `updateNetworkLedger` write; `ideasFor` callback runs inside the locked mutate so halts leave bytes unchanged).
- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` (new): `<network_id>` CLI. Measures carriers from saved `dilutors.json`; over-cap URLs in first-seen order; keepers via `dilutorKeepers`; per never-deployed non-keeper: skip pairs holding a pending `dilutor_refresh`, candidates eligible on every citing page (dilutors.json rows), unlinked in the page bodies, and `maySiteTakeUrl`-takeable; `admitDilutorUrls` after each site's lists (K7); halts `REBALANCE_FIT_PAGE_MISSING`, `REBALANCE_NO_CANDIDATES`, `REBALANCE_SAME_CANDIDATES`; receipt prints `not_covered` = deployed carriers of target URLs.
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`: load/write halves replaced by `dilutor-opener`; candidate filter gains `maySiteTakeUrl`; same-run `admitDilutorUrls` per citing site (K7).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`: overlap measure after the per-site loop's `applyDilutorResolutions` — carriers from every configured site's `dilutors.json` (absent = carries nothing), non-keepers via `dilutorKeepers`, `DILUTOR_SITE_OVERLAP` halt only when `sites.length > 0 && buckets.size === 0` and a never-deployed non-keeper lacks a pending idea (rejected arm adds the widen-fit remedy); `dilutor_overlap:` Summary lines on every path.
- `.claude/workspaces/seo/satellite-network/runbook.md`: `rebalance_dilutors` entry beside `predeploy_dilutor_swap`.
- Test fixtures corrected under the one-correction exception (each in a `Test-Change:` commit): criterion-3 stale-fit fixture now uses a schema-valid mismatched hash (the literal `'stale'` tripped `ELIGIBILITY_INVALID` before `assertFitCurrent`); criterion-7 fixture carries the dilutor in the prep brief, a real client body link, and `/topics` `/about` sitemap roots.

## Proofs (all green on the committed head)

- `akrogon run-check --name impl-rebalance2 -- bun test --isolate …/test/rebalance-dilutors.test.ts` — 8 pass (criteria 1–4 incl. same-site and deployed arms). Log: `check-impl-rebalance2-*.log`.
- `akrogon run-check --name impl-predeploy -- bun test --isolate …/test/predeploy-dilutor-swap.test.ts` — 6 pass (criterion 5 covered). Log: `check-impl-predeploy-*.log`.
- `akrogon run-check --name impl-verify-overlap5 -- bun test --isolate …/test/verify-network.test.ts -t 'dilutor overlap'` — 5 pass (criteria 6–7). Log: `check-impl-verify-overlap5-*.log`.
- `akrogon run-check --name cheap` (install + `akrogon guard own-modules` + `bun run framework:verify:cheap`) — exit 0, ~2.5 min wall. Log: `check-cheap-*-996604.log`.
- `bun run hooks:typecheck` — clean at head.

## Deliberate-break reds (each reverted after capture)

- `impl-break-predeploy-takeable`: removed `maySiteTakeUrl` from predeploy → criterion-5 test red (exit 1).
- `impl-break-rebalance-takeable`: removed `maySiteTakeUrl` from rebalance → criterion-2 test red (exit 1).
- `impl-break-overlap-halt`: disabled the `DILUTOR_SITE_OVERLAP` throw → criterion-6 clean-run test red (exit 1).

## check.fix (round 1)

Review: `review-A.md` (fix: F1, F2) and `review-B.md` (fix: F1, F2 handed to A).

**F1 — repaired by B in check.repair** (commits `c32abcce88` reproduction + `265b1cfe90` fix on the rebased branch): `not_covered` now derives from carriers of every measured over-cap URL, not `targets`; deployed-only over-cap URLs list their carriers.

**F2 — repaired here**: added one criterion-1 citing-page case to `rebalance-dilutors.test.ts` (existing helpers + `runMain`, missing-case exception). The non-keeper carries U on two citing pages: NEW_C is eligible on both but linked on page-a (not-linked leg), NEW_B is eligible only on page-a (every-citing-page leg); only NEW_A lists. Both legs shown red by deliberate breaks (`fix-c1-break-linked`, `fix-c1-break-every`, exit 1 each, product reverted after); green run `fix-c1-arm-green` exit 0.

- Before: reviewed head `04e2e657c8` (pre-repair). After: `13416167e0` on rebased base `ab2010ba3c` (prior base `841baa1b55`, prior head `c8dd72a7d` — clean rebase onto `origin/main`, 5 new main commits, no conflicts; my test commit replayed as `13416167e0`).
- Rerun on the rebased head: `fix-planned-proofs` — all three planned test files, 99 pass 0 fail (log `check-fix-planned-proofs-*.log`); `akrogon verify` green on `13416167e0`.
- Repair commits this pass: `c8dd72a7d` → `13416167e0` (test only, `Test-Change:` trailer).

## Limitations / unverified

- K4 standing limitation kept: a non-keeper whose cycle entry exists but isn't `open` lands in `not_covered`; verify keeps halting for the uncovered pair (leaf-review F3, accepted at design).
- Criterion 7's choice file is hand-written per the locked design (the choice-file format is owned by update-units, not this leaf).
- No red tests remain; no criterion unverified.
