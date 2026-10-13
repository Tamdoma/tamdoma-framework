# Browser cost, merged (browser-{A,B,C}.md)

## Agreed
- "Thousands" = launches x ~10-33 processes per browser tree (main, zygotes, gpu, utility, one renderer per page), as churn over time plus concurrency across runs. C live: one tree 33 procs, ~4.3 GiB RSS; 1,475 unique Chrome pids in 5 min; 1,051 at once under 4 sweep runs, slice memory.current 56 GB (A,B,C).
- Biggest churn: test:cf-workers-deploy launches a fresh browser per captureSite (unchanged-output.ts:750), twice per fixture across 29 compare fixtures (deploy-core.test.ts:7404-7411): at least 60 launches (29 compare fixtures x2 plus url-equality x2), dozens more possible (A,B,C; B static lower bound 58).
- Biggest concurrency: render-satellite site-nav starts 10 browsers at once, one per site (site-nav-e2e-run.ts:556-563) (B,C). variant-review up to 4 at once, 19 launches (B,C). variant-parity 13 launches (B).
- Fix 1: one shared browser per lane/file, fresh context per case/route (context close is already the isolation, unchanged-output.ts:752-759). Keep a real launch-failure and isolation case (A,B,C).
- Pixels only where pixels are asserted: trace/screenshots on every pass (site-nav :654/:687, emdash-kit --trace=on package.json:25, measureOnce PNG) move to retain-on-failure or off where only DOM is checked (B,C).
- Cap browsers per lane: site-nav 10 -> small pool; variant-review concurrency as an input; emdash-kit explicit workers (B,C).
- Keep real integration per distinct behavior; deploy fixtures exercising fetch/redirects/service workers need rendering, globalThis.fetch mutation blocks naive case parallelism (B,C).

## Found (C)
- page-measure launches the desktop /usr/lib/chromium, which loads 3 desktop extensions (copy-url, yt-dlp, whatsapp-slim) into every test profile; --disable-gpu still ends in software rendering. Fix: bundled headless shell or --disable-extensions plus a clean flag set; one real-Chrome smoke lane for codecs.
- Renderer CPU (layout, JS, paint) dominates sampled CPU, not the gpu-process. B: the SwiftShader flag alone does not prove GPU work dominates.

## Found (A, sweep N=2 2026-10-13)
- 2 runs at once: makespan 946 s (solo 731-825 s); peak slice 45.3 GB; no memory events. One run failed: test:motion-probe "http://127.0.0.1:8177/reveal.html is already used" (fixed port collision between concurrent runs), not a test bug in code under change.

## Differ
- Order after shared browser: B deploy rework, review, render pool, parity, traces. C shared browser, headless shell/no extensions, pixels only where asserted, browser caps. Both ranked; no measured savings yet.
