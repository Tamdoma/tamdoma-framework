# Design: transient-5xx-retry

## Binding decisions, verbatim

### Retry shape (/home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/forks/retry-shape.md, `## Taken`)

A's picks under full autopilot (operator words 2026-11-28 "Full Autopilot Mode."), not operator words: 1a, 2a, 3a.

- 1a: a status 500-599 or a thrown request is transient in both checks, stated once as a predicate exported from `liveness/index.ts` and imported by url-smoke. Redirects (smoke), 4xx, a 200 with wrong content type, missing title or foreign canonical stay immediate failures. A 5xx is the attempt's answer: no failover to another settled address on a 5xx; failover stays for thrown requests. In `checkLiveness` a transient status with attempts remaining cancels the response body and goes to the existing backoff; on the last attempt the existing `LIVENESS_HTTP_ERROR` halt fires with `status_code`; a budget spent on thrown requests keeps `LIVENESS_CHECK_FAILED`. Signpost: one home per fact, fix once at the layer that owns the invariant. Rejected 1b: a list to keep, misses 504 and other 5xx. Rejected retrying every non-200: 307 and 404 are real defects (#593).
- 2a: url-smoke runs rounds. Round 1 requests every emitted URL as today. A URL answering a transient status or throwing joins the next round's set; any other failure is permanent and recorded at once. Between rounds the injected `sleep` waits `liveness_check_backoff_seconds`. The stop is checked between rounds only: no further round runs once the retry set is empty, a permanent failure is recorded, or `liveness_check_attempts` rounds ran; remaining retry entries are then failures with their last status or error and the existing `URL_SMOKE_FAILED` halt names every failure once. No new config key. Signpost: a bounded retry matched to a transient outside failure kind is not a limit raise; operator words "reducing complexity". Rejected 2b: three controls for one wait, and a 97 s cap would fail the #920 window. Rejected per-URL retry inside the worker: worst case grows with URL count. Rejected a shared retry helper for both loops: the loops differ (redirect hops vs concurrent sweep).
- 3a: the SKILL.md `## Invariants` terminal-failure bullet says failures roll `deploying` back to the prior state (`domain_ready`, or `live` on a redeploy) unless `09-deploy/deploy_pending.json` owns reconciliation, in which case `deploying` and the holder stay for the next run; the literals `` `deploying` `` and `` `domain_ready` `` stay (asserted by `test/deploy-core.test.ts` "skill contract preserves deploy-mode implementation fields"). No code change. Rejected 3b: removes the reconcile the reporters' reruns relied on.
- Docs: `liveness.md`, `url-smoke.md` and the comment above `checkUrlSmoke` state the retry rule; `url-smoke.md` says an early stop on a permanent failure lists 5xx replies that were not retried (B final check I2).

Costs accepted: a 5xx that never clears halts after about attempts × backoff (defaults 60 × 30 s, about 30 min) in liveness, and again in the smoke when it starts after liveness passed; a host that hangs every smoke request for good costs the request timeout per address per URL in each round (B final check), made unlikely by the liveness pass just before. Network mode still recovers either case on rerun.

Binding avoidance mechanisms: negative cases for 404, 307, non-HTML 200 and foreign canonical prove one request and no wait; a healthy site keeps one request per URL; retry entries become failures only after the last round.

```text
2a
round 1: all URLs ──► 200 ok / 404 stop / 5xx ─┐
         wait backoff ◄────────────────────────┘
round n: only the 5xx URLs ──► until none left,
         a permanent failure exists, or attempts used
```

Standing consultant dissent: none.

### Session signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/forks/signposts.md, verbatim copy of the session original, `## Taken`), the parts that bind this leaf (C)

A's picks under full autopilot, not operator words.

- 1a carried values: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures and recorded output, live runs only where a fixture cannot hold the defect; new walks and builds only, no migration of live state; a bounded retry matched to a transient outside failure kind is not a limit raise.
- 4a: framework fixes reach new builds and walks; repairing a consumer's live state is consumer work.
- 5a: done-criteria run over recorded responses or local fakes; no live change.
- 6a: every fork checks main first (checked: both defects present at a1eaa34974).
- Excluded here: 2b, 3a, 7a, 8a, 9a (session split, report triage, recorded prompts, consumer checkouts, chart order) do not touch this leaf.

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: every done-criterion is mechanical with one right answer, so no model choice is involved. The cheapest sufficient test is a unit test at the `checkLiveness` and `checkUrlSmoke` boundaries with the existing injected `pinned`, `fetch` and `sleep` seams (a local HTTP server as `url-smoke.test.ts` already uses is also allowed); no browser, no live Cloudflare call, no new machinery. Criteria 1 and 3 are bug fixes and show red on the base first. Tests set `liveness_check_attempts` and inject `sleep` so a lasting-5xx case runs in milliseconds. A test reads waits through the injected `sleep`, never wall time. Existing tests that assert the old one-shot behavior are deleted or rewritten only where they encode the old halt-on-5xx expectation, with the reason in the report.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` (`checkLiveness`, the new exported predicate)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` (`checkUrlSmoke`, its comment)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness.md`, `url-smoke.md`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md` `## Invariants` terminal-failure bullet only
- `.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts`, `.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts`

Literal interfaces: `checkLiveness(input, deps)` and `checkUrlSmoke(input, deps)` keep their signatures and return types; `DeployLog` `liveness_check` and `url_smoke` shapes and `deploy-log.schema.json` stay unchanged; halt codes stay `LIVENESS_HTTP_ERROR`, `LIVENESS_CHECK_FAILED`, `URL_SMOKE_FAILED`, `URL_SMOKE_EMPTY`, `LIVENESS_SETTLE_TIMEOUT`. Config keys read: `infrastructure.liveness_check_attempts` (default 60), `liveness_check_backoff_seconds` (default 30), `liveness_check_timeout_seconds`, `url_smoke_concurrency`; none added.

State and preconditions the change alters, and their consumers:
- Halt timing: a 5xx no longer halts at once. Consumers: `scripts/deploy-core.ts` `finishLivenessFollowUp`, `maybeHashIdenticalUpdate` (smoke only, without addresses), `finishActivatedDeploy`, `runSingleSiteDeploy`, `runPerPitchDeploy` (liveness only), and `scripts/shutdown-core.ts` (with `shutdownLivenessConfig`). None branches on halt timing; each catches `DeployHalt` and records it. Decision: no caller changes.
- `test/redeploy-reconcile.test.ts` "liveness 503 leaves pending; a 200 rerun finishes without redeploy" serves a 503 on every request (`test/offline-cloudflare/index.ts` liveness answer) under `network-fixture.ts` (2 attempts, 0 backoff): both attempts get 503, then `LIVENESS_HTTP_ERROR` fires and the pending holder stays. Decision: the test stays as written and green (B).
- `test/_helpers/site-fixture.ts` and `shutdownLivenessConfig` set no `liveness_check_attempts`, so default 60 applies. B found no existing test serving a lasting 5xx or a throwing smoke request; the halting smoke tests in `test/deploy-core.test.ts` and `test/redeploy-reconcile.test.ts` use a 307 or a missing canonical, which stay permanent (B). Open for the plan: confirm that list; any such test found sets attempts or injects `sleep` so none waits for real.
- Body handling: liveness cancels the body of a retried 5xx; the smoke already reads every body with `response.text()`. The cancel is hygiene with no done-criterion: the reviewing seat reads that line, and no test is added for it (B).

Exclusions with owners:
- `.claude/skills/dev-cf-workers-deploy` `checkLiveness`: not touched (chart Off route).
- `satellite-network-config.schema.json` missing `url_smoke_concurrency`: not touched (chart Off route, recorded only).
- `run-network.ts`, `recordDeployFailure`, `reconcilePendingSite`: unchanged; the pending-state behavior they implement is what the SKILL.md bullet documents.
- Consumer live sites and ledgers: not migrated (signpost 4a).

Dependencies: none.
