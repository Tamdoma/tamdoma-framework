# Signposts return, slot B

## 1. Missed angles

- M1. What keeps the loop closed: how does a test file get into verify? Draft 1 picks reach but not mechanism, and the mechanism is the cause. `package.json` holds seven emdash scripts that hand-list subsets of one directory (`test:emdash-launch`, `-routes`, `-offer-join`, `-content-fixes`, `-upgrade`, `test:static-parity` are all inside `test:emdash-conversion`). The file list is a second copy of the directory, so every new test file starts unreached.
  - M1a one script per skill test directory, in a lane, and the subset scripts deleted (recommended: removes copies, adds no code)
  - M1b keep hand lists and add a guard test that fails on any unreached test file (new code guarding a copy)
  - M1c add the missing scripts to a lane and nothing else (drift returns, as after `emdash-base-red`).
  - Steers: chart 1 lane work, where charts 2 and 3 put their new tests, whether 1b is ever needed.
- M2. Verify cost limit. `spine.test.ts` runs with a 300 s timeout and the directory launches browsers. Slow verify gets skipped, which reopens the same loop.
  - M2a new suites go in `framework:verify:core` only, never `cheap`, and A measures runtime before placing them (recommended)
  - M2b no limit
  - M2c slow suites stay out of verify and run on demand.
  - Steers: chart 1 lane choice, the proof command of every later leaf.
- M3. Silent pass or loud halt when input misses the contract. Four reports share this: #944 drops gallery images and seeds anyway, #946 skips validation when the mapped field is absent, #952 writes `status: complete` and `ok: true` for a crawl that reached nothing, #949 is the loud case working as designed.
  - M3a success is derived from the result, and an unmapped or absent required field halts with a typed error at the boundary (recommended)
  - M3b tolerate and warn.
  - Steers: #944, #946, #952 fix shape, and which side of #949 changes (the closed schema stays, the resolver stops injecting).
- M4. Check at the outcome or grow the preflight list. #952 asks for a new doctor step. #788 already added one for the same class.
  - M4a fix the outcome check (pull fails when no URL responded) and add no doctor step unless the outcome check cannot see the failure (recommended)
  - M4b add a preflight step per discovered prerequisite.
  - Steers: #952, and the same choice in #950 (script finds its log path itself vs. doc repeats a flag) and #946.
- M5. Reach into consumers. All four non-emdash reports come from consumer repos with synced copies, and #951 shipped a flawed live site. #944 reading 2 would mean converted sites already lost images.
  - M5a framework only: consumers get fixes through factory-update, and any damaged consumer data found is filed as a new seed (recommended, consistent with 5a)
  - M5b charts include consumer repair.
  - Steers: done criteria of all three charts.
- M6. Fixture truth, a gap in draft 2. Draft 2 covers expectation arrays. Input fixtures (`fixture/src/data/pages/home.json`) cannot be derived from the kit, because they stand for real client data.
  - M6a input fixtures follow the producer's shape (what dev-build-astro writes), checked once against the producer's schema (recommended)
  - M6b reshape fixtures by hand to match the kit.
  - Steers: #941, #944, #946.

## 2. Picks on the draft

1. 1a, restated through M1a. 1b falls out for free for any directory converted to M1a, with no guard built.
2. 2a, with M6a added. Evidence must come first for #944 and #941: both may be product regressions, and 2a's exception clause decides them, not the default.
3. 3a. Extend it from duplicate data to duplicate paths: #951 reuses the existing `cycle` field (republish advances it) and adds no new repair path or mode.
4. 4a. Remove as a signpost: it steers order only and changes no pick.
5. 5a. Add that read-only reads of local consumer checkouts are allowed, since #944 needs real client data shapes.
6. 6a.

## 3. Facts checked in A's findings

- Confirmed: no `framework:verify` lane reaches `test:emdash-conversion` or `test:emdash-launch`. Walked from `package.json` `framework:verify`, 202 scripts.
- Confirmed: 55 of 59 emdash test files are unreached. The four reached are `static-parity.test.ts` (`framework:verify:rest-c`) and `route-buckets`, `served-rest-routes`, `add-offer-sitemap` (`test:emdash-routes` in `rest-d`).
- Differs: my walk finds 93 unreached of 922, not about 117. Split: dev-build-emdash 55, `.claude/workflow/scripts` 22, `.claude/skills/_shared` 14, dev-cf-pages-deploy 1, dev-cf-workers-deploy 1. Same rough method (path-prefix match), so treat both as estimates. The repo-wide gap outside emdash is about 38 files in four places, which makes 1b small.
- Also unreached and not named by A: `test:emdash-content-fixes`, `test:emdash-upgrade`, `test:emdash-offer-join`, `test:e2e:emdash-conversion`, `test:csp-spine`, three `test:satellite-ledger-*` scripts, `test:sanctions-register`, `test:satellite-update-replay-fixtures`.
- #949 scope: only one schema under `.claude/skills/*/data/*.schema.json` uses `unevaluatedProperties` (the deploy handoff schema), so the collision is confined to that skill. Not checked: schemas stored outside `data/`.
- #950 confirmed: `design-satellite-homepage/SKILL.md` step 4 omits `--network`, and `DESIGN_LOG_PATH` is set only by two test files.
- Not run: the red suites themselves, and the emdash directory runtime (needed for M2).
