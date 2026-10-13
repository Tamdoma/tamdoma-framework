# Brief: test-port-per-check

## What
Each check run that serves pages gets its own free port: serve.mjs and the six Playwright configs with fixed ports derive baseURL and the readiness URL from one port allocated per run, with no `reuseExistingServer` across fixtures.

## Why
Two leaves running the same lane collide on fixed ports: sweep N=2 failed test:motion-probe with "http://127.0.0.1:8177/reveal.html is already used" (test-audit-design-impeccable/test/motion-probe/playwright.config.ts:21,34). Checks now run side by side with no run line.

## Done-criteria
1. Two runs of motion-probe and two runs of formspark, each pair started at the same time in two checkouts, all pass, each serving on its own port. (A,C)
2. Each fixture server binds port 0 and publishes its bound origin to Playwright baseURL and readiness; no port is probed and released before the server starts. An explicitly requested occupied port fails naming the port and never attaches to another run's server. (B)
3. The four Astro configs (mpa-navigation, lead-trigger, action-activation, hero-small-h1) keep no fixed fallback port and fail naming the missing allocated URL. (C)
4. The `test_changed` and `cheap` checks pass.
