# Brief: lighthouse-floor-gate

## What

A new blocking `lighthouse-floor` gate in `.claude/skills/dev-build-astro/verification-gates.json` serves the built dist locally, runs Lighthouse 12.8.2 (pinned in the framework `package.json`) with the Playwright Chromium on the home page and up to 4 other pages, and fails the build when any measured page scores below 85 for performance on the default mobile preset. A failure names the page, its score, its LCP and every render-blocking URL. The `local-business-website` blueprint runs it through its existing dev-build-astro `page-assembly-finalize` phase.

## Why

Tamdoma/tamdoma-framework#377: a site built with `local-business-website` passed every gate and launched with mobile scores of 60-70 and LCP of 6-10 s, caused by a render-blocking Adobe Fonts stylesheet, an external site CSS file, a 1 MB PNG texture (#375) and early analytics scripts. No gate measures speed. `first-paint` checks visibility only and aborts every non-local request (`verification-gates.json:150-164`).

## Done-criteria

1. On a built dist whose home page loads a large render-blocking local stylesheet and a heavy raster background, the `lighthouse-floor` gate exits non-zero and prints the page path, its performance score, its LCP in ms and each render-blocking URL Lighthouse reports.
2. On a small built dist, the gate exits zero.
3. When Lighthouse produces no report for a page, the gate exits non-zero with Lighthouse's exit code and stderr, never a pass.
4. On a dist with more than 5 HTML pages, the gate measures the home page plus exactly 4 others, and the same pages on every run over the same dist.
5. Every gate run prints the Lighthouse version (12.8.2, from the framework install, not PATH), the Chrome version and the throttling method.
6. The registry lists `lighthouse-floor` as blocking on the `default`, `build-verify` and `page-assembly-finalize` routes, so the gate runner (`.claude/hooks/posttool/skill-completion.ts`) runs it wherever `first-paint` runs.
