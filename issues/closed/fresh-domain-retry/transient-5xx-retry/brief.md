# Brief: transient-5xx-retry

## What

In `.claude/skills/dev-cf-pages-deploy/subroutines/validation/`:

- `liveness/index.ts` exports one predicate: a status 500-599 is transient. In `checkLiveness`, a final response with a transient status and attempts remaining cancels its body and goes to the existing backoff and next attempt instead of halting. On the last attempt the existing `LIVENESS_HTTP_ERROR` halt fires with `status_code`. A budget spent on thrown requests keeps `LIVENESS_CHECK_FAILED`. 4xx, a 200 without `text/html` and a missing title still halt on the attempt they occur. A 5xx does not fail over to another settled address.
- `url-smoke/index.ts` `checkUrlSmoke` runs rounds. Round 1 requests every emitted URL as today. A URL answering a transient status (the predicate above, imported) or throwing joins the next round's set. Any other failure (redirect, other non-200, foreign canonical) is permanent and recorded at once. Between rounds the injected `sleep` waits `liveness_check_backoff_seconds`. The stop is checked between rounds only: no further round runs once the retry set is empty, a permanent failure is recorded, or `liveness_check_attempts` rounds ran. Remaining retry entries then become failures with their last status or error, and the existing `URL_SMOKE_FAILED` halt fires with a failure list holding one entry per failed URL (B). No new config key.
- `liveness.md`, `url-smoke.md` and the comment above `checkUrlSmoke` state these rules; `url-smoke.md` says an early stop on a permanent failure lists 5xx replies that were not retried.
- `.claude/skills/dev-cf-pages-deploy/SKILL.md` `## Invariants`: the terminal-failure bullet says failures roll `deploying` back to the prior state (`domain_ready`, or `live` on a redeploy) unless `09-deploy/deploy_pending.json` owns reconciliation, in which case `deploying` and the holder stay for the next run. No code change for this bullet.

Observable outcome: a first network deploy onto just-attached domains rides out their short 5xx window, while every URL still has to end on a direct 200 with a self-canonical and real defects still halt at once.

## Why

Tamdoma/tamdoma-framework#913: `checkLiveness` halts `LIVENESS_HTTP_ERROR` on the first HTTP 500 from a freshly attached domain despite a 60-attempt budget, because the halt inside the loop is rethrown past the backoff; 2 of 10 sites halted `NETWORK_INCOMPLETE` and passed on a rerun minutes later. The same report notes SKILL.md says failures roll `deploying` back while network mode keeps it on purpose for reconcile.

Tamdoma/tamdoma-framework#920: after liveness passed, `checkUrlSmoke` requested each URL once and halted `URL_SMOKE_FAILED` on transient 500s on 4 of 10 sites; a rerun passed all four, and all 253 URLs answered 200 afterwards.

## Done-criteria

1. `checkLiveness` on a domain whose pinned requests answer 500, then 503, then 200 `text/html` with a title passes with `attempts: 3` and two backoff waits of `liveness_check_backoff_seconds`. On the base commit the same case halts `LIVENESS_HTTP_ERROR` on attempt 1 (red first). Proof: own test at the `checkLiveness` boundary with injected `pinned` and `sleep`.
2. `checkLiveness` on a domain answering 500 on every attempt halts `LIVENESS_HTTP_ERROR` with `status_code` 500 after exactly `liveness_check_attempts` attempts; a 404 halts `LIVENESS_HTTP_ERROR` on attempt 1 with no wait; a 200 without `text/html` halts `LIVENESS_HTTP_ERROR` on attempt 1 with no wait. Proof: own test, same seams.
3. `checkUrlSmoke` on a dist whose URLs partly answer 500, and one throws, in round 1 and all answer 200 with a self-canonical in round 2 passes; each URL that answered 200 in round 1 is requested exactly once, and one wait of `liveness_check_backoff_seconds` ran between the rounds. On the base commit the same case halts `URL_SMOKE_FAILED` (red first). Proof: own test at the `checkUrlSmoke` boundary with injected `pinned` or `fetch` and `sleep`.
4. `checkUrlSmoke` with one URL answering 500 in every round halts `URL_SMOKE_FAILED` after exactly `liveness_check_attempts` rounds, its failure list holding one entry for that URL, with status 500 (B). A dist with one URL answering 404 halts after round 1 with no wait and no second request for any URL; the same holds for a 307 and for a 200 whose canonical is another URL. When round 1 holds both a 404 and a 500, no second round runs and the failure list holds one entry for each. Proof: own test, same seams.
5. `liveness.md`, `url-smoke.md`, the comment above `checkUrlSmoke` and the SKILL.md `## Invariants` terminal-failure bullet state the rules in What, and SKILL.md still contains the literals `` `deploying` `` and `` `domain_ready` `` (B,C). Proof: the reviewing seat reads the four texts against What.
