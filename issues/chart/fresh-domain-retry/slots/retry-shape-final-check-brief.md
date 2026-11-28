# Final-shape check brief: fresh-domain-retry, fork retry-shape, A's pick 1a 2a 3a (slots B and C)

Reading rule: read process text by named section for the step you answer, locating the section first, batching independent reads with bounded output, and reading content you already hold at most once per session; unread sections, changed content and content lost to compaction stay readable, and the full source stays allowed when it is the subject of the work. Reads name sections, never line ranges, for process text.

Context you already hold: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/slots/retry-shape-merged.md`.

## Proposed final shape (corrections from the rebuttals marked [new])

1. `liveness/index.ts` exports one predicate: a status 500-599 is transient. `checkLiveness`: a final response with a transient status and attempts remaining is not a halt; [new, B D2] its body is cancelled, then the existing backoff and next attempt run. On the last attempt the existing `LIVENESS_HTTP_ERROR` halt fires with `status_code`. A budget spent on thrown errors keeps `LIVENESS_CHECK_FAILED`. 4xx, non-HTML and missing title halt on the attempt they occur, as today. No failover to another address on a 5xx.
2. `checkUrlSmoke`: rounds. Round 1 requests every emitted URL as today. A URL answering a transient status or throwing joins the next round's set; any other failure is permanent and recorded at once. Between rounds wait `liveness_check_backoff_seconds * 1000` through the injected `sleep`. [new, C] Rounds stop when the retry set is empty, a permanent failure is recorded, or `liveness_check_attempts` rounds ran; remaining retry entries are then promoted to failures with their last status or error, and the existing `URL_SMOKE_FAILED` halt fires. No new config key. The smoke already reads every body (B D2), so no body change there.
3. SKILL.md `## Invariants`: the terminal-failure bullet says failures roll `deploying` back to the prior state (`domain_ready`, or `live` on a redeploy) unless `09-deploy/deploy_pending.json` owns reconciliation, in which case `deploying` and the holder stay for the next run; the literals `deploying` and `domain_ready` stay. No code change.
4. `liveness.md`, `url-smoke.md` and the comment above `checkUrlSmoke` state the retry rule.

## Task

One focused check: does any marked correction conflict with the rest, break a caller, or leave a case with two right answers? Answer "no issue" or name each issue with evidence and consequence. Nothing else.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/slots/retry-shape-final-check-<your slot letter lowercase>.md`, then run `hc send t1xr "done <your slot letter>: <your return path>"`.
