# Final-shape check, slot B: edge-report

Checked edge-report-final-shape.md, 2026-12-03, main 7277b65be1. Evidence is tier better-than-training, inspected 2026-12-03, in `.claude/skills/dev-cf-pages-deploy/`.

## Defect X1. The test-double line names one double. Proof 4 runs on a second one that cannot tell http from https either.

Line: "[corr C Q2.2] Test doubles: `deploy-core.test.ts` `laneFetch` keeps the request's protocol".

Evidence:
- The network reply text (`site-X: deployed`) and the hash-identical path are tested in `test/network-deploy.test.ts` and `test/redeploy-reconcile.test.ts`. They run on the offline world in `test/offline-cloudflare/index.ts`, not on `laneFetch`.
- That world's registered `pinnedFetch` calls `offlineFetch(hostnameUrl, init)`. `offlineFetch` answers a world hostname from `controls.liveness[url.hostname]`, or a default 200 HTML page. The key is the hostname only.
- `isWorldHostname` accepts the zone name and every subdomain, so `www.<domain>` resolves and answers 200 by default.

Consequence if built as written:
- Proof 4's "none for a passing site" cannot be set up at network level. Making `http://<domain>/` answer 301 through `controls.liveness[<domain>]` also makes the https liveness GET answer 301 to itself, and liveness fails.
- With the default world, every site in the existing network tests reads as "200, no redirect" on both probes. The existing `toContain("site-X: deployed")` assertions still pass, so nothing flags it.

Fix within the shape: the test-double line also names the offline world, which gains a per-protocol (or per-URL) answer for a world hostname.

## Other [corr] lines

none. Checked and confirmed: `data/deploy-log.schema.json` is hand-maintained (`scripts/libraries/generate-schemas.ts` writes only `deploy-error.schema.json`), and `laneFetch` rewrites every pinned request to `https://`.
