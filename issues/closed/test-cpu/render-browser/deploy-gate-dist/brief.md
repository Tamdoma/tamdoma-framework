# Brief: deploy-gate-dist

## What
The cf-workers deploy gate-wiring cases read the built dist files instead of capturing the live and candidate fixture sites in a browser for every route.

`deploy-core.test.ts:7431-7445` runs one gate-wiring case per `compare` fixture (29 entries). Each captures its live and candidate sites with `captureSite` from `dev-cf-workers-deploy/scripts/libraries/unchanged-output` (`deploy-core.test.ts:28`), which drives Chromium even for a `distDir` (`unchanged-output.ts:737-769`). Identical inputs are already captured once (`:7371-7379`). Each case takes about 5.3 s, mostly `networkidle` waits per width and route (`unchanged-output.ts:677`), not CPU.

## Why
`test:cf-workers-deploy` is the longest core lane, which sets the floor on verify wall time: 188 s wall on an idle host, of which gate wiring is 113.5 s (junit, 2026-10-14). The gate-wiring cases test the gate's join and verdict, not browser capture.

## Done-criteria
1. Each gate-wiring case still turns red when its gate is unwired or wired to the wrong input, shown by one deliberate break per gate kind, reverted after.
2. One real browser capture proves the URL capture of a served dist equals the browser-free dist reading the gate-wiring cases now use. The current `:7452` case compares two browser captures and does not prove this.
3. `test:cf-workers-deploy` finishes in at most 90 s wall (baseline 188 s).
