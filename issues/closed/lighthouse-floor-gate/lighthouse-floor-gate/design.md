# Design: lighthouse-floor-gate

## Binding decisions, verbatim

From `issues/chart/website-speed/forks/measurement-home.md`, A's pick under autopilot (2026-10-23): a dev-build-astro verification gate on the built dist.

Reason: the built dist is the last point every website blueprint already passes through, the registry and its runner already block a failing build, and a local run needs no API key or deploy. A blueprint phase against a preview deploy would add a phase, a deploy dependency and a browser-timing method that measures less than Lighthouse.

Foreclosed: a validation phase against a preview deploy (needs a deploy before the check and covers only blueprints that add the phase); moving the satellite runner to `_shared` in this work (it would change the satellite audit's PATH binary resolution and its PATH-stub tests).

- D1. One new blocking gate `lighthouse-floor` in `dev-build-astro/verification-gates.json`, on the same routes as `first-paint` (`default`, `build-verify`, `page-assembly-finalize`). `first-paint` is unchanged.
- D2. `lighthouse` is pinned at exactly `12.8.2` in the framework `package.json` and `bun.lock`, and the gate runs it from the framework install, never from PATH. 12.8.2 stays inside the satellite audit's 11-12 guard if `node_modules/.bin` ever lands on PATH.
- D3. Chrome is the Playwright Chromium the `first-paint` gate uses, passed to Lighthouse as its Chrome path.
- D4. The dist is served by `_shared/libraries/static-http.mjs`. Third-party requests are allowed, so fonts and tags count.
- D5. Lighthouse runs the default mobile preset with simulated throttling, performance category only. Floor: performance score 85, the satellite default.
- D6. Pages: the home page plus up to 4 other HTML pages chosen deterministically from the sorted dist paths. Site-wide causes (CSS, fonts, tags, chrome images) show on every page.
- D7. One run per page and no retries. A failing page prints its path, score, LCP in ms and every `render-blocking-resources` URL; every run prints the Lighthouse version, Chrome version and throttling method.
- D8. A Lighthouse run that does not produce a report fails the gate with its exit code and stderr, never a pass.

Exclusions: brand image encoding (leaf `brand-raster-webp`) and PageSpeed ranking in the SEO audit (leaf `pagespeed-rank-preflight`) do not belong here. The satellite audit's own Lighthouse runner and its PATH lookup stay unchanged. How analytics tags load is not changed; the gate reports their cost.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf: Lighthouse's score can only be proven by running Lighthouse, so criteria 1, 2, 4 and 5 run the real gate script with the real pinned Lighthouse and Playwright Chromium on dist folders generated in the test's temporary directory (images generated with the installed `sharp`), inside the existing dev-build-astro `bun:test` suite. The fixtures are local-only so the result does not depend on outside network; criterion 1's fixture is built so its score sits far below 85 (the chart's proof scored a near-empty page at 92 with one third-party stylesheet), and criterion 2's far above it, so run-to-run variance cannot flip either. Criterion 3 uses a real failing invocation (for example an unreachable page or a missing Chrome path), not a stub. Criterion 6 reads the registry file and asserts the routes, not a copied list of gates. No model stage is involved. Each real Lighthouse run took about 11 s in the chart's proof.

## Leaf architecture

Owned surfaces:

- `package.json` and `bun.lock`: add `lighthouse` at exactly `12.8.2`.
- A new gate script under `.claude/skills/dev-build-astro/scripts/`, in the same module form and argument convention as `verify-first-paint.js` (`--dist-root` via `scripts/lib/dist-dir.js`). It resolves the Lighthouse binary from the framework's own `node_modules` and the Chromium path from `@playwright/test`'s `chromium.executablePath()`, serves the dist with `_shared/libraries/static-http.mjs`, runs Lighthouse once per selected page with `--output=json --only-categories=performance` and headless Chrome flags, and reads `categories.performance.score`, `audits['largest-contentful-paint'].numericValue`, `audits['render-blocking-resources'].details.items[].url`, `lighthouseVersion`, `environment.hostUserAgent` and `configSettings.throttlingMethod`.
- `.claude/skills/dev-build-astro/verification-gates.json`: the `lighthouse-floor` entry with `blocking: true`, the three routes, `timeout_ms` sized for 5 pages at about 11 s each with margin (300000), and a description naming the floor.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`: the checklist line and failure-recovery row for the gate, pointing at `libraries/performance-checklist.md` for fixes.

State the change alters and its consumers:

- The gate registry: read by `.claude/hooks/posttool/skill-completion.ts`, which spawns each gate whose routes match and blocks on non-zero exit; a new entry needs no runner change. Open for the plan: confirm the runner's environment gives the gate access to the framework install's `node_modules` and the Playwright browser cache in consumer workspaces, as `first-paint` already relies on `@playwright/test`.
- `package.json` dependencies: every consumer install of the framework gets `lighthouse`; the satellite audit keeps calling `lighthouse` from PATH and its 11-12 major guard (`test-audit-satellite-network/scripts/audit-core.ts:383`) accepts 12.8.2 if PATH ever resolves the framework's copy.
- Build blueprints using dev-build-astro (`local-business-website`, `ecommerce-website` and others) gain a blocking check on those routes. Open for the plan: whether `ecommerce-website.md`'s gate-to-phase table (about `:1475-1507`) lists gates by name and needs the new row.

Open for the plan: the home page and sorted-path selection when the dist has a base path or offer prefix.
