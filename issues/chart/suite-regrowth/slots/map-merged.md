# Merged map: suite-regrowth

Sources: slots/map-A.md, slots/map-B.md, slots/map-C.md (2026-11-21). Tags name the slots that wrote each line.

## Causes, seconds now (was early Nov)

- M1 The wall is the slowest core lane, rest-b ~750 s, and inside it `test:factory-update` ~535 (was ~95) (A,B,C). One fixture, `project-wrangler.fixtures.ts`, takes 488 of 553 s solo; the other 59 files take 64 together (B, measured solo). The fixture pins `OLD_BASE = 5234db46` (2026-09-19, line 33) as genesis; `readShippedTuples` (`run-factory-update.ts`) runs one `git ls-tree -r -z` per first-parent commit back to it: 8,519 commits today, ~56 ms each, ~12 s more per day (B; A confirmed the pin, the count and the per-commit ls-tree loop). The same fixture runs several full `bun install`s (~13 s solo) (B), which C rated as the main cost (C, inferred, not timed).
- M2 The slow scripts after factory-update, each a single script near or over 5 min: audit-satellite-network ~380 (two serial halves joined by `&&`: run-fixtures ~160 plus 11 shared-library test files ~220 chained on 11-13 by `204fa70b68`) (B,C); rest-a ~475 (emdash-kit ~310: `local-dev-deadline.test.ts` ~160 for 2 tests from `c89c9c2dc5`, including a 46 s sleep after the process check already passed; `test:emdash-routes` ~90 added 11-14) (A,B,C); rest-c ~445 (many members grew) (B,C); rest-d ~390 (sb-hero-first-paint 54 to 130-210, ~30 sequential Chromium children in `hero-first-paint/run.js`) (B,C); satellite-network ~330 (39 files serial, `chain-capture-private-browser.test.ts` ~132) (B,C); cf-workers-deploy ~290 (`deploy-core.test.ts:8674` one test ~128 s in 7 of 7 logs while its twin takes 0.3 s; one 30 s settle hang) (B,C).
- M3 Total lane work in core roughly doubled (~1,730-2,070 lane-s to ~3,920) (B,C). Perfect packing over 17 lanes gives ~230 s, so moving scripts between lanes alone cannot reach 5 min; cutting real work is needed (B,C). Per-minute PC pressure did not rise (cpu ~3% of attempt time 11-05 and 11-21) (B).
- M4 The 11-08 rise hit every lane at once and went back, so it was host load (A). Lane times move ~30-40% with outside load (A,B).
- M5 akrogon's slow alarm fired on 11-12 for the project-wrangler leaf, closed as `recovered` 21 min later, and the 20-run median then absorbed each step (`akrogon/src/verify.ts` decideSlow) (B,C; A saw the following baseline).
- M6 `TAMDOMA_VERIFY_JOBS` exists in run-verify-stages.ts and is unset for merge runs; it caps top-level lanes and does not flatten nested lists (B,C).

## Red runs

- M7 ~40% of merge line time is red runs, and each red costs a full suite because every script runs to the end (settled, merge-speed forks/red-stop.md) (B,C). A shorter suite cuts red cost by the same share (B,C).
- M8 `verify-aliases.test.ts` (33 tests, ~0.5 s) runs in `hooks:selftest` in core; it failed 11-16 merge runs in about a week, each after a full ~12 min wait, while `cheap` (~22 s) passes them (B,C).
- M9 The top flaky tests are the slow real-wait tests (capture-review `satellite record keeps the prior fixture` 10.6 s solo, 120 s timeout hit under load; private browser boundary; startLocalEmDash) (B,C). Main-red streaks and retry policy belong to merge-lanes (A,B,C).

## Points where slots differ

- D1 factory-update fix: B puts the cause on the history walk and offers fixture-only (near genesis), updater (read only wanted paths), or both; C puts it on installs and serial fixtures and recommends a parallel fixture runner plus fewer installs. B's solo measurement outranks C's inference; parallel fixtures would not shorten a 488 s single file.
- D2 Guard: C recommends per-script timeout ceilings at 3x plus a slowest-scripts summary in framework; B says only akrogon sees every merge, and the guard belongs to merge-lanes as a need; A notes a time guard under load becomes a flaky red.
- D3 Done measure: C writes fixed second caps (<=120 s, <=5.0 min total); B uses per-script `Done in` medians over 5 merge logs; A notes the shapes audit refuses a guessed wall-second cap and allows "less than a baseline measured on the same host, before and after recorded" or the structural work removed.
