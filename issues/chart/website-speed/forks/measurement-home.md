# Measurement home

## Question

Q1. Does the speed measurement run as a dev-build-astro verification gate on the built dist with the local Lighthouse runner moved to `_shared`, or as a blueprint validation phase against a preview deploy?

## Findings

- The local runner exists at `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1681-1700` and needs no API key. (A,B)
- `first-paint` stays a separate check (`verification-gates.json:150-164` aborts external requests). (A,B)
- The shared `validation/page-speed.md` uses browser timing against a preview deploy, and only the advertising-landing-page blueprint uses it. (A)
- The `lighthouse` CLI is not installed in the framework repo (`package.json`). A need or a dependency decision follows. (A)
- Lighthouse varies between runs. Keep run context and never retry until green (pitfall R8). (A,B)
- The satellite audit runs the `lighthouse` CLI from PATH with `<pageUrl> --output=json --quiet --chrome-flags=--headless --disable-crash-reporter` (`test-audit-satellite-network/scripts/audit-core.ts:1677-1704`, spawn in `audit-io.ts:97-113`), serves `dist` through `_shared/libraries/static-http.mjs:26-86` (`audit-core.ts:1665-1675`), halts unless the CLI major is 11 or 12 (`audit-core.ts:383`), and defaults to a performance floor of 85 (`satellite-network-config.schema.json:849`). Its tests stub `lighthouse` on PATH (`test/run-fixtures.ts:1372-1389`). (A, better-than-training, Explore return checked at the cited lines 2026-10-23)
- `lighthouse` is absent from `package.json`, `bun.lock` and PATH on this host. Playwright Chromium is installed (`~/.cache/ms-playwright/chromium-1248`) and `first-paint` launches it through `@playwright/test` (`dev-build-astro/scripts/verify-first-paint.js:305-328`). (A)
- The registry has 17 blocking gates with fields `id, routes, blocking, script, args, description, timeout_ms` (`dev-build-astro/verification-gates.json`); `first-paint` runs on routes `default`, `build-verify`, `page-assembly-finalize` (`:150-165`). The gate runner is `.claude/hooks/posttool/skill-completion.ts` (spawnSync per gate, non-zero exit fails the gate). `local-business-website.md` runs dev-build-astro route `page-assembly-finalize` in its development-page-assembly-finalize phase. (A)
- npm: `lighthouse` 13.5.0 released 2026-09-18, 12.8.2 released 2025-08-28 (`npm view lighthouse time`, 2026-10-23). (better-than-training)
- Lighthouse score bands: 90-100 good, 50-89 needs improvement, 0-49 poor; mobile simulated throttling is the default preset. (model-knowledge, consistent with the proof below; no practitioner search run because the question is where this repo runs its own check)

### Proof P1: local Lighthouse CLI run

- command: in a throwaway scratch project, `bun add lighthouse@12.8.2`; a Bun static server on 127.0.0.1:47391 served one HTML page that links `https://use.typekit.net/wgt2nie.css`; `CHROME_PATH=~/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome ./node_modules/.bin/lighthouse http://127.0.0.1:47391/ --output=json --output-path=<scratch>/report.json --quiet --only-categories=performance --chrome-flags="--headless=new --no-sandbox"`
- identity: local user ivan on this host, no account or credential
- version: lighthouse 12.8.2, HeadlessChrome 156 (Playwright chromium-1248)
- date: 2026-10-23
- result: exit 0 in 10.8 s; `configSettings.throttlingMethod` simulate, `formFactor` mobile; performance 0.92; LCP 2,722 ms; `render-blocking-resources` listed `https://use.typekit.net/wgt2nie.css` and `https://p.typekit.net/p.css?...`; no run warnings
- cleanup: server killed, scratch project deleted (`rm -rf <scratch>/lh-proof`), nothing installed outside it
- limits: one page, one run; does not prove run-to-run variance, scores on a real client dist, behavior without network, or that the framework install resolves the same binary from a gate spawned by `skill-completion.ts`

## Taken

A's pick (autopilot, 2026-10-23): a dev-build-astro verification gate on the built dist.

Reason: the built dist is the last point every website blueprint already passes through, the registry and its runner already block a failing build, and a local run needs no API key or deploy. A blueprint phase against a preview deploy would add a phase, a deploy dependency and a browser-timing method that measures less than Lighthouse.

Rejected: a validation phase against a preview deploy (needs a deploy before the check and covers only blueprints that add the phase); moving the satellite runner to `_shared` in this work (it would change the satellite audit's PATH binary resolution and its PATH-stub tests; see Off route).

Binding decisions:

- D1. One new blocking gate `lighthouse-floor` in `dev-build-astro/verification-gates.json`, on the same routes as `first-paint` (`default`, `build-verify`, `page-assembly-finalize`). `first-paint` is unchanged.
- D2. `lighthouse` is pinned at exactly `12.8.2` in the framework `package.json` and `bun.lock`, and the gate runs it from the framework install, never from PATH. 12.8.2 stays inside the satellite audit's 11-12 guard if `node_modules/.bin` ever lands on PATH.
- D3. Chrome is the Playwright Chromium the `first-paint` gate uses, passed to Lighthouse as its Chrome path.
- D4. The dist is served by `_shared/libraries/static-http.mjs`. Third-party requests are allowed, so fonts and tags count.
- D5. Lighthouse runs the default mobile preset with simulated throttling, performance category only. Floor: performance score 85, the satellite default.
- D6. Pages: the home page plus up to 4 other HTML pages chosen deterministically from the sorted dist paths. Site-wide causes (CSS, fonts, tags, chrome images) show on every page.
- D7. One run per page and no retries. A failing page prints its path, score, LCP in ms and every `render-blocking-resources` URL; every run prints the Lighthouse version, Chrome version and throttling method.
- D8. A Lighthouse run that does not produce a report fails the gate with its exit code and stderr, never a pass.

Consultant dissent: none (single slot; B dropped 2026-10-23).
