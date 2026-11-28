# Map B: fresh-domain-retry

Slot B, blind. Read 2026-11-28 on main (last commit on both probe files: 167ef87542). Paths are under `.claude/skills/dev-cf-pages-deploy/` unless stated.

## Verified ground

- G1. #913 cause holds on main. `checkLiveness` (`subroutines/validation/liveness/index.ts`) halts `LIVENESS_HTTP_ERROR` inside the attempt loop on any non-200, and the catch rethrows every `DeployHalt`. Only thrown fetch errors reach the backoff. Tier: source read.
- G2. #920 cause holds on main. `checkUrlSmoke` (`subroutines/validation/url-smoke/index.ts`) requests each URL once in `worker`. A non-200 or a thrown request goes straight to `failures`. Tier: source read.
- G3. Not fixed on main. No test in `test/subroutines/validation/liveness.test.ts` or `test/url-smoke.test.ts` serves a 5xx then a 200.
- G4. Both checks run from six places: `finishLivenessFollowUp`, `maybeHashIdenticalUpdate` (smoke only), `finishActivatedDeploy`, `runSingleSiteDeploy`, `runPerPitchDeploy` (liveness only) in `scripts/deploy-core.ts`, and `scripts/shutdown-core.ts`. A fix inside the two functions reaches all six. A fix in any caller does not.
- G5. In network mode a halt after `deploy_pending.json` exists leaves the site `deploying` on purpose. `recordDeployFailure` (`subroutines/validation/post-deploy/index.ts`) resets state only when `pending === null`, and its comment says "A pending attempt owns recovery". `runSingleSiteDeploy` skips `renameTerminalDeployDir` when `run.pending !== null`. `test/redeploy-reconcile.test.ts` "liveness 503 leaves pending; a 200 rerun finishes without redeploy" pins it.
- G6. Smoke already borrows a liveness key (`liveness_check_timeout_seconds`), and `UrlSmokeDeps` already carries `sleep` through `DohDeps`.
- G7. Window length is unknown. #913: 200 about 2 minutes later. #920: "a few minutes later" only 5 of 20 failed URLs answered 200. Nobody kept a response body or header, so which Cloudflare component answered 500 is not established. Tier: unverified intake, 2026-11-24 and 2026-11-25.

## Forks

### F1. Where the retry lives

Pick: inside `checkLiveness` and `checkUrlSmoke`. Reason: G4. Cost: two files plus their tests and two doc paragraphs.

Rejected:
- O1b, a fixed wait after domain attach. It slows every deploy and still guesses the window (G7).
- O1c, liveness demands several 200s in a row before the smoke starts. It guesses too, and the smoke-only caller `maybeHashIdenticalUpdate` gets nothing.
- O1d, upload all sites first and check later in `run-network.ts`. Larger change, and per-site, pitch and shutdown callers get nothing.
- O1e, lean on the existing rerun (G5 already recovers). It is the workaround the reports complain about.

### F2. Which replies are retried

Pick: any status >= 500, in both checks. In the smoke also a thrown request, because liveness already retries thrown requests and one rule for both is simpler. State the predicate once, exported from the liveness module that the smoke already imports.

Rejected:
- O2b, the list from #913 (500, 502, 503, 520-530). More text, and it invites a config key later. No 5xx from a static-assets Worker is a verdict about the dist.
- O2c, retry every non-200. A 404 or a 3xx is a real defect (#593 was a 307). They must keep failing on the first reply.

Unchanged: a 200 with wrong content type, missing title or foreign canonical halts at once.

### F3. Liveness loop shape

Pick: one line. When the status is >= 500 and attempts remain, throw a plain `Error` so the existing catch and backoff handle it. On the last attempt the existing `LIVENESS_HTTP_ERROR` halt fires with the status. Cost: about 1 line. No new halt code, and the 503 test in G5 stays green (fixture: 2 attempts, 0 backoff).

Rejected: O3b, retry and then fall through to the final `LIVENESS_CHECK_FAILED "failed to fetch"`. It drops the status code from the halt.

### F4. Smoke loop shape

Pick: rounds. Round 1 requests every URL as today. URLs that answered 5xx or threw are requested again after one backoff, and only those. Stop when none remain or the attempt budget is spent. The verdict for each URL is its last answer. Cost: about 10 lines around the existing worker pool.

Rejected:
- O4b, per-URL retry inside `worker`. On a truly broken site every URL spends the full budget, so the worst case grows with URL count. Rounds cap it at one budget per site, which matches a host-wide window.
- O4c, a retry helper shared with liveness. Liveness probes one URL with redirect hops inside an attempt. Merging the two loops is a refactor with breakage risk and no report behind it.

### F5. Budget

Pick: reuse `liveness_check_attempts` and `liveness_check_backoff_seconds` for the smoke rounds (defaults 60 and 30 s). No new config key, no schema change (G6 is the precedent). Reason: G7, a short budget like the dilutor's 1 s and 2 s would not cover a window of minutes.

Rejected:
- O5b, a new `url_smoke_*` key or constant. Adds config for a window nobody measured.
- O5c, one wall-clock deadline shared across liveness and smoke. More state passed between the two for no observed need.

Cost of the pick: a site that answers 5xx forever now takes about 30 minutes to halt in liveness, and 30 more in the smoke if the 5xx starts later. Today it halts in seconds. This is the main trade in the chart. Liveness already costs this much for connection failures.

### F6. Evidence in the deploy log

Pick: no schema change. Liveness already records `attempts`. Smoke `duration_seconds` shows a retried run. The final halt text already names each URL and status.

Rejected: O6b, a `rounds` field on `url_smoke`. It needs a `deploy-log.schema.json` change and touches saved-receipt reuse in `finishActivatedDeploy`.

## The two asked verdicts

- V1. SKILL.md `## Invariants`, "roll `deploying` back to `domain_ready`": the wording is the defect, the code is intended (G5). The rollback target is also `run.priorState ?? "domain_ready"`, not always `domain_ready`. Fix it here as one corrected sentence, because #913 reports it and the leaf already edits this skill's docs. Do not change code.
- V2. Workers-deploy sibling (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `checkLiveness`): out of scope. No report names it. Its budget is 5 attempts at 15 s, and closed #237 shows a 500 there can be a real app state (EmDash before content import), so a blanket 5xx retry is a different decision. Seed it if a report arrives.

## Pitfalls

- P1. A retry hides an intermittent real 5xx on one route. Removed by: static assets have no per-route code, and the last answer must still be 200 with a self-canonical.
- P2. Slow tests. Any test that serves a lasting 5xx or a hanging request now runs the full budget. `shutdownLivenessConfig` and `test/_helpers/site-fixture.ts` set no attempts, so the default 60 applies. Removed by: tests set attempts and inject `sleep`, as `network-fixture.ts` does (2 attempts, 0 backoff).
- P3. Docs drift. `url-smoke.md` says "Fetch each ... once", the code comment above `checkUrlSmoke` says "requests each once", and `liveness.md` says nothing about status. Removed by: reword all three in the same leaf.
- P4. The test "the smoke fetches every emitted page URL exactly once" must stay true on a healthy site. Removed by: rounds re-request only failed URLs.
- P5. The proof must hold the defect at the real boundary. Removed by: a local HTTP server (as `url-smoke.test.ts` already uses) answering 500 then 200, red on the base commit, plus a lasting 500 that still halts with the status, and a 404 that halts on round 1 with no sleep.
- P6. The window cause stays unknown (G7), so a longer Cloudflare window would pass silently until it exceeds 30 minutes. Removed by: nothing in this leaf. `attempts` and `duration_seconds` in the log are the only signal.

## Questions the chart does not ask

- Q1. Is a 30-minute halt for a lasting 5xx acceptable (F5), given network mode recovers on rerun anyway (G5)? My pick says yes.
- Q2. Should the smoke retry thrown requests as well as 5xx (F2)? My pick says yes. It widens #920 slightly.
- Q3. Side finding, not this chart: `url_smoke_concurrency` is typed in `scripts/libraries/contracts.ts` and named in `kit/quickref.md` and `url-smoke.md`, but `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` `infrastructure` has `additionalProperties: false` and does not list it. Whether a config that sets it is rejected depends on where that schema is enforced, which I did not trace.

## Read and skipped

Read: the brief, the three named INTAKE sections, signposts `## Taken` and `## Needs`, both probe sources, both subroutine docs, SKILL.md `## Invariants`, `recordDeployFailure`, the deploy-core call sites and `reconcilePendingSite`, shutdown call site, test titles in both test files, the 503 reconcile test, the closed dilutor brief, the sibling `checkLiveness`, the config schema keys.

Skipped: `run-network.ts` body (site ordering and concurrency not verified), `.claude/workflow/orchestrator.md`, full test bodies, `cf-transport`.
