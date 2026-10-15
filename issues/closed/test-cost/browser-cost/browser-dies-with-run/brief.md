# Brief: browser-dies-with-run

## What
A browser a test starts ends when its test process ends for any reason, including SIGKILL: page-measure's launchIsolatedBrowser and every other direct Chromium spawn in test code tie the browser's life to the launching process.

## Why
page-measure spawns Chromium with a debugging port (page-measure.mjs:309) and closes it only in a `finally` (closeBrowser :392). A killed or timed-out runner leaves every browser it opened running: 57 browsers (935 processes, ~6 cores, ~19 GB) were found orphaned at once on 2026-10-13, and 12-28 reappeared within 20 minutes (forks/browser-cost.md amendment).

## Done-criteria
1. After SIGKILL of the direct browser owner, or of the top-level check runner while its lane child stays alive, every browser that run started and all their descendants are gone within 10 s, and a browser of an unrelated concurrent run survives. (A,B)
2. Criterion 1 holds for a page-measure launch, one representative Playwright `chromium.launch` lane and one Playwright-test lane; any path that leaves a browser joins this leaf's owned launch paths. (C)
3. The same holds after SIGTERM and after a normal exit that skipped closeBrowser.
4. A test run that ends normally leaves no browser process and no runtime directory behind.
5. The `test_changed` and `cheap` checks pass.
