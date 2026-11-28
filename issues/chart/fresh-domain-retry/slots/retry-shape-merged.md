# Merged notes: fresh-domain-retry (fork retry-shape)

Sources: map-a.md, map-b.md, map-c.md (blind maps, 2026-11-28, main a1eaa34974). The maps serve as each slot's blind fork notes.

## Agreed ground

- Both defects are live on main; no test serves a 5xx then a 200 (A,B,C).
- Fix inside `checkLiveness` and `checkUrlSmoke`; every caller (per-site, network, liveness follow-up, hash-identical smoke-only path, pitch, shutdown) inherits it with no caller edit (A,B,C).
- Sites in a network deploy run one after another (`run-network.ts` loop) (A).
- The `deploying` state kept after a post-pending halt is intended (`recordDeployFailure` resets only when `pending === null`, to `run.priorState ?? "domain_ready"`; pinned by `redeploy-reconcile.test.ts` "liveness 503 leaves pending") (A,B,C).

## Q1 · Which replies are retried

- 1a: any status 500-599 plus any thrown request, in both checks; one exported predicate in `liveness/index.ts` imported by url-smoke (A,B,C). Cost: a lasting 5xx halts only after the budget.
- 1b: the #913 list 500, 502, 503, 520-530 (rejected by A,B,C: a list to maintain, misses 504 and other 5xx).
- 1c: every non-200 (rejected by A,B,C: 307 and 404 are real defects, #593).
- Unchanged and immediate: 3xx in smoke, 4xx, 200 with wrong content type, missing title or foreign canonical (A,B,C).
- Liveness on the last attempt with a 5xx halts `LIVENESS_HTTP_ERROR` with `status_code`, not `LIVENESS_CHECK_FAILED` (A,B,C).
- A 5xx is the attempt's answer: no failover to the next address on 5xx; failover stays for thrown errors only (C; A,B silent, consistent with their loops).

## Q2 · Smoke retry shape and budget

- Shape, agreed: rounds (waves). Round 1 requests every URL as today; only URLs that answered 5xx or threw are requested again after one wait; each URL's verdict is its last answer; permanent failures recorded at once (A,B,C). Rejected: per-URL retry inside the worker (A,B,C), a shared HTTP retry helper for both loops (B,C).
- Budget, slots differ:
  - 2a: reuse `liveness_check_attempts` rounds and `liveness_check_backoff_seconds` waits (defaults 60 and 30 s); no new key (A,B). Cost: a lasting 5xx in the smoke halts after about 30 min per site.
  - 2b: an exported escalating wait list in url-smoke, e.g. `[2000, 5000, 10000, 20000, 30000, 30000]` ms (about 97 s), each wait capped by the backoff key and the round count capped by the attempts key; no new key (C). Cost: about 2 min worst case; a window longer than the list fails.
- Evidence on window length: #913 a curl about 2 minutes later answered 200; #920 "A few minutes later, `curl` returned 200 on 5 of the 20 failed URLs" (INTAKE.md) — so at "a few minutes" 15 of 20 still failed or were unchecked (A, B G7). Nobody measured the window; no response bodies or `cf-ray` kept (B,C).

## Q3 · SKILL.md `## Invariants` line "roll `deploying` back to `domain_ready`"

- 3a: fix the one bullet to match `recordDeployFailure`: roll back to the prior state (`domain_ready`, or `live` on a redeploy) unless `deploy_pending.json` owns reconciliation, in which case `deploying` and the holder stay; no code change (A,B,C). Keep the literals `deploying` and `domain_ready` that `test/deploy-core.test.ts` asserts on SKILL.md (C).

## Off route, agreed

- `dev-cf-workers-deploy` `checkLiveness`: no report; probes workers.dev at bring-up, dynamic Workers where a 500 can be real (#237); custom-domain readiness there uses `domain-readiness.ts` (A,B,C).
- `url_smoke_concurrency` is typed in `contracts.ts` and documented, but absent from `satellite-network-config.schema.json` `infrastructure` (`additionalProperties: false`), so a network config setting it would be rejected (B,C; A checked: the schema lists `liveness_check_attempts` and not `url_smoke_concurrency`). A separate defect with no report; recorded only.

## Pitfalls and what removes each

- Retrying a real defect: the 5xx-only predicate plus negative cases for 404, 307, non-HTML 200 and foreign canonical with one request and no wait (A,B,C).
- Exhausted 5xx misreported as a fetch failure: last-attempt halt keeps `LIVENESS_HTTP_ERROR` with status (A,B,C).
- Slow tests: tests set attempts and inject `sleep`; fixtures already set backoff 0 (B,C).
- Healthy site fetched more than once: rounds re-request only failed URLs; "fetches every emitted page URL exactly once" stays true (B,C).
- Duplicate or stale failure lines: transient failures are promoted to `failures` only after the last round, with their last status (C).
- Unread 5xx bodies holding sockets: cancel or read the body of a retried response (C).
- Docs drift: `liveness.md`, `url-smoke.md` ("once"), and the code comment above `checkUrlSmoke` reworded in the same leaf (B,C).

## Points where slots differ

- Q2 budget: 2a (A,B) vs 2b (C).
