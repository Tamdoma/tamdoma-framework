# Browser cost, slot A (written before reading B, C)
- 13 non-node_modules files launch Chromium (grep chromium.launch/launchPersistentContext/puppeteer.launch, 2026-10-13).
- Top lane test:cf-workers-deploy: every "gate wiring" fixture case (deploy-core.test.ts:7404-7417) calls captureFixtureSite (live) and captureSite (candidate); captureSite launches a fresh Chromium each call (unchanged-output.ts:749-750) and opens a new context per route (:752-759). 16 captureSite call sites in deploy-core.test.ts. So browser launches per run = 2 x compare fixtures + other call sites, each with per-route contexts: launch churn, not test logic.
- Live Chrome flags include --enable-unsafe-swiftshader (software GPU rendering on CPU); headless shell renders and composites on CPU.
- Hypothesis: "thousands" is churn over a run (launch + zygote + renderer + GPU + utility per launch, per route), not concurrent count (59 live during N=2 sweep sample).
- Candidate fixes: one shared browser per test file (pass browser into captureSite), compare most fixture cases on captured HTML/DOM data recorded once, keep 1-2 real live-vs-dist integration cases; disable GPU/swiftshader where pixels are not compared.
