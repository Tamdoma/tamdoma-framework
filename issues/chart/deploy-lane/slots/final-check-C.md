# Final-shape check: deploy-lane, slot C

## reconcile-forward

- FC1 Q3 predecessor read placement: it must sit inside the same gate as the pending write (`networkMode && !dryRun && priorState === "live"` in `deploy-core.ts` `runSingleSiteDeploy`), because `previous_version_id` is only consumed from that record; an unconditional attempt-start read adds a `deployments status` call to the per-site route, whose fixture wrangler (`test/_helpers/site-fixture.ts`) answers by argv pattern and has no such expectation. Inside the gate it is safe, including dry run (`wrangler-runner.ts` `createWranglerRunner` returns "{}" without spawning, so `readActiveDeployment` returns null and no pending is written).
- R1, R2, reset naming: none. R2 also covers the `republishMissingSnapshot` path because it only runs inside the `already_deployed` branch R2 gates (`run-network.ts` `runNetworkDeploy`); shutdown's `checkLiveness` use is a normal redeploy-verify and is unaffected by this fork.

## public-liveness

- FC2 Leaf 2 conflicts with Q1's IPv4-only shared query: `domain-readiness.ts` `createPublicAddressResolver` queries types 1 and 28, and `dev-cf-workers-deploy` `contracts.ts` `CustomDomainReadiness` requires `resolvers[].aaaa: string[]` in its recorded evidence. A shared query that only selects `type === 1` silently empties that evidence in leaf 2, changing the Workers lane's reporting that leaf 2 promises to keep. The shared query needs a record-type parameter from leaf 1; pages passes 1.
- FC3 The per-request bound is only defined against the settle deadline (Q1), but Q2 re-resolves outside settle: every redirect hop in the liveness GET and, depending on where pinning is wired, every URL-smoke request (`url-smoke/index.ts` `checkUrlSmoke` calls the fetcher once per URL at concurrency 8). Those calls have only the fetch `AbortSignal.timeout` today (`liveness/index.ts` `checkLiveness`), which does not bound a separate DoH request unless the same signal is threaded through, and per-URL resolution would multiply DoH queries by the URL count. Final shape needs: resolution hoisted once per host per check, and the caller's timeout signal passed into the shared query.
- First-positive return, DoH-failure apart from NXDOMAIN, caller-passed list, leaf order: none.
