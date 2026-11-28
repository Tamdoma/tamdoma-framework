# Map A: fresh-domain-retry

Checked main 2026-11-28 (HEAD a1eaa34974): both defects are present.

## Evidence (better-than-training, inspected 2026-11-28)

- `liveness/index.ts` `checkLiveness`: any non-200 final response calls `halt("LIVENESS_HTTP_ERROR")` inside the try; the catch rethrows `DeployHalt`, so only thrown fetch errors reach `sleep(backoff)` and the next attempt. Budget defaults: 60 attempts, 30 s backoff, 30 s timeout (`infrastructure.liveness_check_*`, `scripts/libraries/contracts.ts`). After the budget the halt is `LIVENESS_CHECK_FAILED "failed to fetch"`.
- `url-smoke/index.ts` `checkUrlSmoke`: each emitted URL is requested once by a pool of `url_smoke_concurrency` workers; a thrown request or any non-200 goes straight to `failures`, and any failure halts `URL_SMOKE_FAILED`. No retry for 5xx or thrown requests. `DohDeps` already carries an injectable `sleep`.
- Callers: `deploy-core.ts` (single-site, network, finish of pending activation, pitch lane `checkLiveness` only), `shutdown-core.ts` (tombstone). A change inside the two functions reaches every caller; nothing at the caller needs to change.
- `run-network.ts` deploys sites one after another (`for (const configSite of config.sites)`), so a probe's worst case adds up per site.
- `recordDeployFailure` (`post-deploy/index.ts`) keeps `deploying` when `run.pending !== null` and logs `DEPLOY_PENDING_RECONCILIATION`; `reconcilePendingSite` and the deploy-core catch skip the terminal rename in that case (comment "Plan D7 convention"). The rerun the reporter saw reconciled exactly this. SKILL.md `## Invariants` says terminal failures "roll `deploying` back to `domain_ready`" with no pending exception: the doc is stale, the code is intended.
- Tests already inject `pinned`, `fetch`, `sleep`: `test/subroutines/validation/liveness.test.ts`, `test/url-smoke.test.ts`.
- Precedent: `issues/closed/dilutor-connection-retry/spaced-dilutor-retry/brief.md` treated "final 5xx" as retryable and kept 404 and other 4xx as dead.

## Forks

### F1 · Which replies count as a transient failure?

- Pick: any 5xx status and any thrown request (refused, reset, timeout). One exported predicate in `liveness/index.ts` that url-smoke imports (one home per fact). Reason: matches #913's expected list (500, 502, 503, 520-530 are all 5xx) with no hand list to drift, and matches the dilutor precedent. Cost: a real persistent 5xx (a broken Worker) is found only after the budget instead of at once.
- Rejected: a fixed list (500, 502, 503, 520-530): a list to maintain, and 504 or 521 variants fall through. Rejected: also retrying 404: a missing page is a real build defect; no report shows a fresh-domain 404.
- Content-type and title failures on a 200 stay immediate halts (not transient).

### F2 · How does url-smoke retry?

- Pick: rounds. Round 1 requests every URL; URLs that failed transiently form the next round's set; wait `liveness_check_backoff_seconds` between rounds; stop when the set is empty or after `liveness_check_attempts` rounds; then halt `URL_SMOKE_FAILED` naming each remaining failure plus every hard failure. Reuses existing config keys, no new key. Hard failures (redirect, 4xx, foreign canonical) never retry.
- Rejected: per-URL inline retry inside the worker: holds a worker slot during each backoff, and the per-URL budget multiplies by the URL count. Rejected: a new `url_smoke_attempts` key: a new knob without a source for its value. Rejected: re-running liveness before the smoke: liveness passing on `/` does not prove other paths (#920: liveness passed, then `/` answered 500 again).
- Cost: worst case per site with a persistent 5xx becomes about attempts × backoff (default 60 × 30 s = 30 min) for liveness and again for smoke; sites run one after another.

### F3 · What does the final halt say after the budget is spent on 5xx?

- Pick: liveness halts `LIVENESS_HTTP_ERROR` naming the last status (so an operator sees "500", not "failed to fetch"); a budget spent on thrown errors keeps `LIVENESS_CHECK_FAILED`. Smoke keeps `URL_SMOKE_FAILED` and each failure text keeps its last status. No new halt code.

### F4 · SKILL.md `## Invariants` "roll `deploying` back to `domain_ready`"

- Pick: fix the line in the same leaf: post-pending network halts keep `deploying` and `deploy_pending.json` for the next run's reconcile. The code is intended (Plan D7 comment, reconcile path, the reporter's rerun). One home per fact; a doc-only change.
- Rejected: change the code to roll back: would drop the reconcile that the workaround relies on.

### F5 · dev-cf-workers-deploy `checkLiveness` (same in-loop halt, 5 attempts, 15 s)

- Pick: Off route, recorded only. No report shows it failing; it checks workers.dev and its own routes in a different skill. A later report becomes new intake.

### F6 · Proof

- Pick: deterministic tests over injected `pinned`/`fetch`/`sleep`: (1) liveness: 500, 503 then 200 passes with `attempts: 3` (red on base: halts on attempt 1); (2) liveness: persistent 500 halts `LIVENESS_HTTP_ERROR` after the configured attempts; (3) liveness: 404 halts on attempt 1; (4) smoke: a URL answering 500 then 200 passes and the sleep ran between rounds (red on base); (5) smoke: a URL answering 500 every round halts `URL_SMOKE_FAILED` after the configured rounds; (6) smoke: a 404 or redirect halts with no second request for that URL. No live call: no new outside operation; the Cloudflare window is evidence from the reports only.
- Docs `liveness.md` and `url-smoke.md` state the retry rule.

## Pitfalls

- Retrying content defects hides real breakage: removed by F1 keeping 4xx, redirects, canonical and content-type/title immediate.
- Worst-case time: stated cost; existing config keys bound it, consumers can lower them.
- A shared predicate copied in two files drifts: removed by url-smoke importing it from liveness.
- Smoke retries thrown requests but each request already fails over across addresses: fine, a thrown request means every address failed.
- Shutdown and pitch lanes inherit the retry: harmless (same transient class).

## Questions the chart does not ask

None material.
