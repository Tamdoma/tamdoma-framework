# Intake: emdash-base-red

## Scope

Destination: framework (Tamdoma/tamdoma-framework). Six tests in `bun run test:emdash-conversion` fail on main (022d40cf1 and b64d897ba) without any leaf change. Proposed grouping is decided at the opening map.

## Provenance

- Operator: 2026-10-27, chart-framework pane wA:pMT, after the bun-test-isolation landing report.

## Source: operator 2026-10-27

actually look at those, and create the chart yourself on autopilot. Use slot b as consultant which is already active in this herdr tab.

"Those" refers to the door's report just before, quoted verbatim:

> **One thing left for you to decide.** The stuck test group used to run forever. Now it finishes in about 25 minutes and shows 6 tests that were already broken before my change. The hang hid them:
> - 4 tests leave out a setting that is now required.
> - 1 test expects 1 image and gets 2.
> - 1 test gets a "page not found" from a fake server.

## Agent findings

Reproduced 2026-10-27 on main code (root checkout b64d897ba, `.claude` identical to 022d40cf1): `bun test --isolate` over the six files gives 35 pass, 6 fail. Earlier logs: `issues/chart/bun-test-isolation/direct/` (packed).

1. Four failures, one cause (content-fix-flow, content-update-lock, content-update via `test/helpers/content-fixture.ts` `setupContentFixture`, and `test/import.test.ts` beforeAll): the `write-profile.ts` call omits `--composition-maps`. Commit 65c9ec983 (2026-10-16, emdash-convert-fit) made it required (`write-profile.ts` USAGE check, exit 2). Both files already pass `--composition-maps` to their later build-seed call; only the write-profile call lacks it. Commit 86c2df233 (2026-10-18) repaired other missing-map call sites, and commit 7a10e4153's message names it "pre-existing break since the Oct 16 fit check plus missing --composition-maps" (corrected per map-B F6).
2. `build-seed.test.ts` "happy path builds setup and fill seeds": expects `media-plan.json` to hold 1 image, gets 2. Commit 7a10e4153 (2026-10-18, image-delivery) added `gallery-2.jpg` to the shared fixture home page and updated e2e and crawl-compare, not build-seed.test.ts.
3. `route-cli.test.ts` "route-cli launch writes launch.json on stubbed success": halts `LIVENESS_HTTP_ERROR` 404 for `/`. Commit 0af9d2af5 (2026-10-18, fresh-bringup) added a post-import liveness check to `runLaunch` (`launch-core.ts`, `deps.checkLiveness ?? checkLiveness`). The test's `stubLaunchFetch` answers only `/_emdash/...` paths and returns 404 for `/`.

Common condition: `test:emdash-conversion` (and its subset scripts test:emdash-launch, test:emdash-upgrade, test:emdash-offer-join, test:emdash-content-fixes) is not reached from `framework:verify` or the akrogon `checks`, so leaves changing emdash product code never ran these files in a gate. The shared-process leak (fixed in #446) also kept the full directory from finishing.

Seeds checked: #438, #441, #442 match only on the word composition-maps; different defects. Recorded only.
