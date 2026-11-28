# Rebuttal B: fresh-domain-retry, fork retry-shape

Disagreement only. Paths are under `.claude/skills/dev-cf-pages-deploy/`.

## D1. Q2 budget: I keep 2a, against 2b

- Fact: 2b's list totals about 97 s. The only measured point in the intake is #913's curl "about 2 minutes later" answering 200, and #920's "a few minutes later" check found 200 on only 5 of 20 failed URLs (INTAKE.md, both sources). No evidence shows the window ends inside 97 s.
- Fact: 2b uses three controls for one wait (the list, a cap from `liveness_check_backoff_seconds`, a round cap from `liveness_check_attempts`). 2a uses the two keys `checkLiveness` already reads (`subroutines/validation/liveness/index.ts`, `checkLiveness`), so both checks wait the same way.
- Consequence if 2b is built: a window longer than 97 s ends `URL_SMOKE_FAILED` and `NETWORK_INCOMPLETE`, which is the reported defect again, and the fix cannot be told apart from no fix without a live run.
- What 2b gets right: a short window clears in 2 s under 2b and in 30 s under 2a. I accept that cost. It is paid only on a deploy that hit a 5xx.
- What 2a costs: about 30 minutes to halt on a 5xx that never clears. That case needs a static-assets site that passed liveness with a 200 and then serves 5xx for good. Network mode recovers it on rerun (`subroutines/validation/post-deploy/index.ts`, `recordDeployFailure`).

## D2. Pitfall "unread 5xx bodies holding sockets" needs no code in the smoke

- Fact: `checkUrlSmoke` `worker` already runs `const body = await response.text()` before it checks the status (`subroutines/validation/url-smoke/index.ts`). Every reply, 5xx included, is drained today.
- Consequence if built as written: an added cancel or read in the smoke is dead code. The pitfall applies only to `checkLiveness`, where a retried 5xx reply is not read. One `await response.body?.cancel()` before the throw covers it, at most 59 replies per site.

## Everything else

No disagreement.
