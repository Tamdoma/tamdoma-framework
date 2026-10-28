# Opening map: A

## Evidence

- Six tests fail on main code (b64d897ba, `.claude` = 022d40cf1), 35 pass in the same six files (intake Agent findings).
- All six are tests that missed a product change. Product code is not wrong in any of them on the evidence so far:
  - write-profile now requires `--composition-maps` (65c9ec983, 2026-10-16). `helpers/content-fixture.ts` `setupContentFixture` and `import.test.ts` beforeAll call write-profile without it. 4 failures.
  - shared fixture gained `gallery-2.jpg` (7a10e4153, 2026-10-18). `build-seed.test.ts` happy path still expects one media image. 1 failure.
  - `runLaunch` gained post-import liveness on `/` (0af9d2af5, 2026-10-18). `route-cli.test.ts` `stubLaunchFetch` returns 404 for `/`. 1 failure.
- Cost of the full emdash directory: 1488s wall isolated, 55 files. Slowest files by summed test time: add-offer 154s, crawl-compare 137s, spine 127s, first-boot 114s, fill-local 86s.
- `test:emdash-conversion` and its subsets are reached by no verify lane and no akrogon `checks` (bun-test-isolation map-B D3; `package.json` framework:verify:core and rest lanes). No lesson or doc records why. `test:emdash-kit` is in rest-a.

## Forks

1. Repair shape for the six.
   - Update each stale test to the product's current contract, citing the product commit (Test-Change source). Recommended: each product change was deliberate and shipped with its own proof.
   - Change product code back: no evidence any of the three product changes is wrong. Rejected.
   - Delete the six tests: they guard live behavior (content fix flow, import, media plan, launch evidence). Rejected.
2. Leaf split.
   - One leaf for all six: one owner, one suite run to prove, small diff. Recommended.
   - Three leaves by cause: parallel, but three full-suite proof runs on one machine for a few lines each.
3. Recurrence: should a gate run the emdash directory?
   - Add `test:emdash-conversion` as a framework:verify core lane: stops this class (three leaves in three days broke it unseen). Cost: core is about 1240s now; a 1488s parallel lane makes core at least that long and adds CPU load to the other lanes (akrogon#118 shared-load timeouts).
   - Gate only the subset of files a change touches (changed-reads style): smaller cost, but needs selection machinery that does not exist for this directory.
   - Leave ungated, fix only: cheapest now, and the same drift returns with the next emdash leaf.
   - This is a second outcome (gate membership) beside the repair. It may be its own leaf or its own chart.

## Practitioner questions

- Does the route-cli launch test pass once `/` answers 200 text/html, or does the next new step (config-sync smoke in 0af9d2af5) also need a stub? Run the file after the first repair.
- Is the second image in the media plan the intended `gallery-2.jpg` with its alt text, so the expectation names it rather than only counting?
- Do other emdash files pass only by luck of order now that isolation is on? The isolated run says no: 49 of 55 files fully green.

## Pitfalls

- Copying expectations from current output without reading the product commit would bless a real bug. Each changed expectation cites its product commit and the brief line.
- Proving the leaf by the whole 25-minute directory when the six files run in about 1 minute. Prove with the six files; the full directory only if the gate fork adds it.
- Gating the directory in core without measuring the verify wall time before and after.

## Fog

- Whether the gate fork belongs to this chart or is its own destination.
