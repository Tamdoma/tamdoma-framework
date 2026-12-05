# Rebuttal, slot C: edge-report

Disagreements only against `edge-report-merged.md` and A's proposed final shape (HEAD `7277b65be1`, 2026-12-03).

## Q1

1. **`maybeHashIdenticalUpdate` returns `priorLog` through `runSingleSiteDeploy`, leaking stale `edge_check` into `run-network.ts` (merged notes line 12 vs. `run-network.ts`)**:
   - **Disagreement**: Line 12 states that `maybeHashIdenticalUpdate` prints nothing so an old result is never shown as fresh, and A's proposed final shape adopts every agreed line in Q1 without specifying how `run-network.ts` tells a fresh deploy apart from a hash-identical shortcut.
   - **Evidence**: `better-than-training`, `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (`maybeHashIdenticalUpdate`, `runSingleSiteDeploy`) and `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` (`runNetworkDeploy`), inspected 2026-12-03. `runSingleSiteDeploy` returns `Promise<DeployLog>`; on the hash-identical shortcut it returns `priorLog` unchanged (carrying the previous deploy's `edge_check`), and `run-network.ts` pushes `{ site_id, status: "deployed", reason: null }` identically to a real deploy.
   - **Consequence if built as written**: If `run-network.ts` reads `edge_check` off the `DeployLog` returned by `runSingleSiteDeploy`, a hash-identical update whose `priorLog` recorded a non-redirecting edge will print that stale `edge_check` in `network-deploy.log` as if it had just run. Fix: return whether `edge_check` ran in this call (or check a fresh-run indicator such as a freshly written log / dedicated result field from `runSingleSiteDeploy` and `reconcilePendingSite`) so `run-network.ts` reports only `edge_check` values produced in the current run.

2. **Schema refresh cost line names a generator that does not own `deploy-log.schema.json` (merged notes line 6)**:
   - **Disagreement**: Line 6 lists "generated schema refresh" as part of Q1's cost.
   - **Evidence**: `better-than-training`, `.claude/skills/dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts`, inspected 2026-12-03. `generate-schemas.ts` only updates `deploy-error.schema.json`'s `error_code.enum` from `HALT_CODES`; `deploy-log.schema.json` is hand-maintained.
   - **Consequence if built as written**: Minor — a plan step invoking `generate-schemas.ts` for `deploy-log.schema.json` would be a no-op; `deploy-log.schema.json` must be edited directly.

## Q2

1. **`settleAddresses` (line 19) discards the resolver detail required by the `unresolved` record shape (line 25)**:
   - **Disagreement**: Line 19 specifies resolving `www.<domain>` through `settleAddresses`, while line 25 requires `unresolved` to record resolver detail.
   - **Evidence**: `better-than-training`, `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` (`settleAddresses`, `queryAddresses`), inspected 2026-12-03. `settleAddresses` calls the unexported `queryAddresses` and returns `Promise<string[]>` (`mergeAddresses(query.result)`), dropping `query.detail` (`cloudflare-dns.com type 1: NXDOMAIN; ...`).
   - **Consequence if built as written**: Calling `settleAddresses` returns only `[]`, so the `unresolved` branch cannot populate resolver detail (collapsing `NXDOMAIN`, `NOANSWER`, and dual-resolver timeout/error into an empty array) unless it duplicates the DoH call. Fix: export `queryAddresses` (or a `{ addresses, detail }` helper) from `liveness/index.ts` and call that for `www.<domain>`.

2. **`deploy-core.test.ts` `laneFetch` rewrites pinned `http://` requests to `https://` (missing from A's proposed final shape)**:
   - **Disagreement**: A's proposed final shape names only the injected-seam (`doh`, `pinned`) unit cases and legacy-log validation, omitting the test-double fix needed in `deploy-core.test.ts`.
   - **Evidence**: `better-than-training`, `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (`laneFetch`), inspected 2026-12-03. For pinned dotted-quad requests, `laneFetch` reconstructs `new URL(\`https://${host}${url.pathname}${url.search}\`)`, hardcoding `https://` and discarding `url.protocol`.
   - **Consequence if built as written**: Any `runSingleSiteDeploy` integration test in `deploy-core.test.ts` exercising `edge_check` cannot distinguish `http://<domain>/` from `https://<domain>/`; the `http://` probe hits the `https://` stub and falsely observes the apex HTTPS 200 response. Fix: preserve `${url.protocol}//${host}${url.pathname}${url.search}` in `laneFetch`.

## Q3

none

## Q4

none
