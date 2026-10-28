# Design: emdash-test-contracts

## Binding decisions, verbatim

From issues/chart/emdash-base-red/forks/repair-scope.md, Taken (A's pick, autopilot, 2026-10-27).

2. Repair: update each test to the product's current contract, citing the product commit in a `Test-Change:` trailer. Binding parts:
   - Content and import setup pass the existing `inputs/composition-maps` dir to write-profile. Making the flag optional is rejected (widens product for a fixture problem).
   - The media-plan expectation names both gallery images by source with their metadata, not a bare count, written independently of the production helper. Removing gallery-2 is rejected (breaks the crawl-compare swap case).
   - The route-cli fetch stub answers GET `/` with 200 and `text/html`, keeping its 404 default for other paths. Injecting `checkLiveness` is rejected (skips the launch-to-liveness wiring).
   - After setup is repaired, the six files run whole; any newly exposed failure is classified by cause and reported, never suppressed (B Q3/R1).
   - Package scripts keep `--isolate` (022d40cf1).
   Rejected: reverting or relaxing product code (no evidence it is wrong), deleting the tests (they guard live behavior). Consultant: agrees.
3. Split: one leaf. Rejected: three leaves (three proof runs for a few lines each). Consultant: agrees.

Excluded: decision 1 (gate for the conversion directory) is not in this leaf. It is recorded for the operator in the chart's Off route.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, applied here:

- Every change corrects an outdated expectation. Each correction cites its product commit in a `Test-Change:` trailer: 65c9ec983 for the write-profile calls, 7a10e4153 for the media plan, 0af9d2af5 for the launch stub. No test is deleted.
- Proof is the existing tests at their current boundary (CLI subprocesses and the launch fetch stub). No new test file and no proof machinery.
- Fail-before and pass-after: the six files run red on the base and green on the head, through `akrogon run-check` from the repo root with `bun test --isolate ./.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts ./.claude/skills/dev-build-emdash/test/content-update-lock.test.ts ./.claude/skills/dev-build-emdash/test/content-update.test.ts ./.claude/skills/dev-build-emdash/test/import.test.ts ./.claude/skills/dev-build-emdash/test/build-seed.test.ts ./.claude/skills/dev-build-emdash/test/route-cli.test.ts`. The `./` prefix is required, because without it bun treats the args as name filters.
- The red run stops in setup before seed, fill, startup and import, so its 29s is not the green cost. The report records the green wall time.
- The final report records the complete six-file run on the committed leaf head, its exit status, artifact path, and green wall time. This leaf makes no claim that the entire conversion directory passes. (A,B)

## Leaf architecture

Owned surfaces, all under `.claude/skills/dev-build-emdash/test/`:

- `helpers/content-fixture.ts` `setupContentFixture`: its write-profile call. Consumers are content-fix-flow, content-update-lock and content-update.
- `import.test.ts` beforeAll: its write-profile call.
- `build-seed.test.ts`: the happy-path media plan expectation.
- `route-cli.test.ts` `stubLaunchFetch`: a GET `/` route.

Interfaces relied on, unchanged:

- `scripts/write-profile.ts` requires `--composition-maps <dir>` and exits 2 with USAGE without it. Both setups already pass `path.join(projectDir, "inputs", "composition-maps")` to build-seed.
- Fixture `src/data/pages/home.json` declares gallery-1 and gallery-2. The media plan is sorted by source (`scripts/lib/offer-content.ts`). `crawl-compare.test.ts` uses gallery-2 for the image swap case.
- `scripts/launch-core.ts` `runLaunch` calls `deps.checkLiveness ?? checkLiveness` with `config.worker.liveness_routes ?? ["/"]`, then writes liveness into launch.json and runs `persistConfigSyncSmoke`. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `checkLiveness` (imported by `launch-core.ts`) needs status 200 and a `text/html` content type. (A,B)

Open for the plan:

- Whether the launch steps after liveness (`persistConfigSyncSmoke` and anything later) need more stub routes. Run route-cli after the `/` route lands.
- Whether the tests behind the four setup failures pass once setup works. Run all six files completely and classify every newly exposed failure by cause. Additional repairs are limited to stale contracts within the four owned files. Failures requiring edits elsewhere are reported and not suppressed or repaired here. If such a failure prevents proving a done-criterion, end the pass failed under implement-issue rules. (A,B)
- Which seat commits the corrections (plan.synthesis tests or implement's wrong-expectation exception). Each correction has its own commit and trailer.

Exclusions: no product code under `scripts/`, no package.json script change, no gate (chart Off route).
