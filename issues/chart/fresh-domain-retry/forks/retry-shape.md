# Retry shape for fresh-domain 5xx

## Question

1. Which replies do liveness and url-smoke retry instead of halting at once? (1a any 5xx plus thrown requests, one shared predicate; 1b the #913 list 500, 502, 503, 520-530)
2. How does url-smoke retry, and with what budget? (2a rounds over only the transient URLs, reusing `liveness_check_attempts` and `liveness_check_backoff_seconds`; 2b an exported escalating wait list of about 97 s)
3. Is SKILL.md `## Invariants` "roll `deploying` back to `domain_ready`" fixed here? (3a correct the one bullet, no code change; 3b change the code to roll back)

### Carries

- Signposts: `forks/signposts.md` `## Taken` (1a, 5a, 6a carried values: one home per fact; fix once at the layer that owns the invariant; deterministic proof at the real boundary; a bounded retry matched to a transient outside failure kind is not a limit raise; check main first).
- Operator words for the handed list (INTAKE.md switch-on): "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."
- No seed decision locks this chart.

## Findings

Blind maps `slots/map-a.md`, `slots/map-b.md`, `slots/map-c.md`; merged `slots/retry-shape-merged.md`; rebuttals `slots/retry-shape-rebuttal-b.md`, `slots/retry-shape-rebuttal-c.md`; final-shape checks `slots/retry-shape-final-check-b.md` (two clarifications), `slots/retry-shape-final-check-c.md` (no issue).

- better-than-training, `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` `checkLiveness`, read 2026-11-28 at a1eaa34974: a non-200 final response halts `LIVENESS_HTTP_ERROR` inside the attempt loop and the catch rethrows `DeployHalt`, so only thrown requests reach the backoff (A,B,C). Main not fixed.
- better-than-training, `url-smoke/index.ts` `checkUrlSmoke`, same date: each URL requested once; a non-200 or thrown request goes straight to `failures` (A,B,C). The worker already reads every body with `response.text()` (B).
- better-than-training, callers in `scripts/deploy-core.ts` (`finishLivenessFollowUp`, `maybeHashIdenticalUpdate`, `finishActivatedDeploy`, `runSingleSiteDeploy`, `runPerPitchDeploy`) and `scripts/shutdown-core.ts`: a fix inside the two functions reaches all; `run-network.ts` deploys sites one after another (A,B,C).
- better-than-training, `subroutines/validation/post-deploy/index.ts` `recordDeployFailure` and `test/redeploy-reconcile.test.ts` "liveness 503 leaves pending": a post-pending halt keeps `deploying` on purpose; reset goes to `run.priorState ?? "domain_ready"` (A,B,C).
- better-than-training, `issues/closed/dilutor-connection-retry/spaced-dilutor-retry/brief.md`: precedent retried a final 5xx and kept 404 as dead; `_shared/libraries/cf-transport` `requestCf` and `test-audit-satellite-network` `dilutorRetryable` also use the 5xx range (C).
- unverified intake (#913 2026-11-25, #920 2026-11-25): window unmeasured; #913 a curl about 2 minutes later answered 200; #920 "A few minutes later, `curl` returned 200 on 5 of the 20 failed URLs". No body or `cf-ray` kept (B,C).
- outside standard: RFC 9110 §15.6 defines 5xx as server error (C).
- Baseline observation 2026-11-28: `akrogon run-check --holder <chart>/direct --name baseline-probe-tests -- bun test ./.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts ./.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` at a1eaa34974: exit 0, 59 pass, log `direct/check-baseline-probe-tests-1795891172093-258171.log`. Limits: proves the existing injection seams (`pinned`, `fetch`, `sleep`) and the pending-state test run green on main; proves nothing about the new retry.
- Baseline rerun 2026-11-28 after leaf review (B D1, C 1): `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/direct --name baseline-probe-tests-2 -- bun test` over liveness, url-smoke, redeploy-reconcile and deploy-core test files at a1eaa34974: exit 0, 143 pass, log `direct/check-baseline-probe-tests-2-1795891764613-591429.log`. Limits: adds the deploy-core suite (SKILL.md literal contract, 307 smoke halts); proves nothing about the new retry.
- Disagreement resolved: C proposed 2b in its map and dropped it in its rebuttal on the #920 window evidence.

## Taken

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
