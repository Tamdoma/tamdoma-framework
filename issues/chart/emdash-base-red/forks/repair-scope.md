# Repair scope

## Question

1. Does this chart also gate the emdash conversion directory so the same drift cannot land unseen?
2. How are the six failing tests repaired?
3. One leaf or one per cause?

### Carries

- Operator words and intake: INTAKE.md (operator 2026-10-27).
- Opening map: slots/map-merged.md, rebuttal slots/map-rebuttal-B.md (both points adopted into the merged map).

## Findings

- The opening map was the blind exchange for these questions: B's map (slots/map-B.md) was written blind and covers all three. B has since read the merged map, so a second blind fork exchange is not possible without a restart and would repeat it.
- Q1 (A,B): no framework:verify lane and no akrogon `checks` entry reaches `.claude/skills/dev-build-emdash/test/` (`package.json` framework:verify lanes; `akrogon config` checks = framework:verify:cheap only, merge_checks = `akrogon verify --attempt`). Full directory 1488s isolated (bun-test-isolation direct/report.md). Core lane gates merges, a `checks` entry gates every leaf, a six-file list covers only these regressions (B rebuttal 2). Green runtime of the six files is unmeasured; the red run stopped before seed, fill, startup and import (B rebuttal 1).
- Q2 (A,B): causes and product commits per slots/map-merged.md Evidence. better-than-training: inspected code on 022d40cf1.
  - `write-profile.ts` requires `--composition-maps` (65c9ec983). `test/helpers/content-fixture.ts` `setupContentFixture` and `test/import.test.ts` beforeAll omit it while their build-seed calls pass the maps dir.
  - fixture `src/data/pages/home.json` declares gallery-1 and gallery-2 (7a10e4153). gallery-2 backs the swap case in `crawl-compare.test.ts`. `build-seed.test.ts` happy path expects one media image.
  - `launch-core.ts` `runLaunch` probes liveness on `/` after import (0af9d2af5). `deploy-core.ts` `checkLiveness` needs 200 and text/html. `route-cli.test.ts` `stubLaunchFetch` returns 404 by default.
- Q3 (A,B): one leaf, one proof run.

## Taken

A's pick (autopilot, 2026-10-27): `1a 2a 3a`.

1. Gate: not in this chart. Recorded only for the operator (CHART.md Off route and `## Autopilot` recorded only). Reason: the repair hands off without it, autopilot keeps work the chart does not need as recorded only, and adding a 1488s run to every merge or every leaf is a cost the operator should choose with a measured green runtime. Rejected: core lane, akrogon `checks` entry, six-file list, separate dependent gate leaf. Consultant dissent: B recommended a separate dependent gate leaf with an explicit boundary decision (map-B Q1/Q2).
2. Repair: update each test to the product's current contract, citing the product commit in a `Test-Change:` trailer. Binding parts:
   - Content and import setup pass the existing `inputs/composition-maps` dir to write-profile. Making the flag optional is rejected (widens product for a fixture problem).
   - The media-plan expectation names both gallery images by source with their metadata, not a bare count, written independently of the production helper. Removing gallery-2 is rejected (breaks the crawl-compare swap case).
   - The route-cli fetch stub answers GET `/` with 200 and `text/html`, keeping its 404 default for other paths. Injecting `checkLiveness` is rejected (skips the launch-to-liveness wiring).
   - After setup is repaired, the six files run whole; any newly exposed failure is classified by cause and reported, never suppressed (B Q3/R1).
   - Package scripts keep `--isolate` (022d40cf1).
   Rejected: reverting or relaxing product code (no evidence it is wrong), deleting the tests (they guard live behavior). Consultant: agrees.
3. Split: one leaf. Rejected: three leaves (three proof runs for a few lines each). Consultant: agrees.

Operator correction 2026-10-27 (after handoff), confirming decision 1: "Yeah, even emdash, that doesn't make sense to run on every merge. Just fix these tests and don't do anything." No gate is charted.
