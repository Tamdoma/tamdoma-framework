# Review A: transient-5xx-retry

Slot A, check.review, 2026-11-29. Base `864f7b3b9e`, reviewed head `890f8ed02d843b12013ca7692be7b804c1570f21`. Diff: 5 lane commits, 7 files (+315/−36): `liveness/index.ts`, `url-smoke/index.ts`, `liveness.md`, `url-smoke.md`, `SKILL.md` (one bullet), plus the two test files.

## Method

Read brief, design, plan (no implementation notes — none needed), report. Walked the whole diff hunk by hunk, traced each done-criterion into the code and its test, opened the behavior-describing docs (quickref, post-deploy) even where unchanged, and verified the kept proof logs are green on the reviewed head.

## Findings

None. No Fixes, no Nits.

## Verification evidence

- Diff vs decisions: D1 `isTransientStatus` exported once from `liveness/index.ts` (`status >= 500 && status <= 599`), imported by url-smoke — one home per fact, as locked. D2: the transient branch in `checkLiveness` sits after the hop loop and before the status checks, cancels the body, sleeps the configured backoff, continues; the last attempt falls through to the unchanged `LIVENESS_HTTP_ERROR` halt carrying `status_code`; 4xx/non-HTML/title halts unreachable for transient statuses by construction (200 is never transient, 4xx outside the range). Thrown-request budget keeps `LIVENESS_CHECK_FAILED` — the existing catch is untouched, and the pre-existing test proves it green. No failover on 5xx: a non-error response ends the address loop exactly as before; the criterion-1 test's 3-call assertion over two settled addresses catches any regression.
- D3/D4 rounds: round 1 sweeps the sorted emitted set as before; per round a 5xx or throw joins `retrying` with its last status/error text, permanent failures push the same entry strings as base byte-for-byte; the stop is evaluated once per round (`failures.length > 0 || retrying.size === 0 || round >= attempts`) with the sleep strictly between rounds; the halt list is permanent entries in record order plus one entry per remaining retry URL — one per URL, matching the brief's composition (verified against criterion 4e's mixed case: 404 permanent + 500 unretried = exactly 2 entries). Entry formats unchanged, so `deploy-log.schema.json` and consumers are untouched, as designed.
- Criterion 5: the SKILL.md bullet is true of the code — `post-deploy/index.ts` `recordDeployFailure` rolls back to `run.priorState` only when `pending === null` (no `deploy_pending.json`) and the state is `deploying`; with a pending holder the error becomes `DEPLOY_PENDING_RECONCILIATION` and the state stays — exactly what the bullet states. `liveness.md`/`url-smoke.md` match What: the early-stop sentence naming unretried 5xx replies is present in `url-smoke.md`; the `checkUrlSmoke` comment states the rounds rule; literals `` `deploying` ``/`` `domain_ready` `` retained.
- quickref.md:23 checked (unchanged page describing the changed behavior): states terminal requirements ("must answer 200 … else URL_SMOKE_FAILED") which remain true of final outcomes — a URL never reaching 200 still halts; no wrong claim today. `admin-emdash-fleet` health and `dev-cf-workers-deploy` use the workers-deploy liveness (separate implementation), correctly untouched.
- Tests vs criteria: every criterion 1-4 behavior has a failing-capable test at the real boundary (injected `pinned`/`fetch`/`sleep`, no mocks of the unit under test). The red-first evidence is in `check-criteria-red` (4 retry cases red, 6 permanent guards green at base) on the pre-rebase head; main's intermediate commits touched no owned path, so the reproduction stands. The one-expectation correction (`f8bf8b2113`) cites the brief outcome it contradicts (done-criterion 3's "200 with a self-canonical"), keeps the test red on pre-U2 code, and ran green after it (`check-wave2-changed-tests`, `check-smoke-criteria` — both on the corrected file; no stale proof). The correction is exactly the sanctioned worker-mismatch case, and the U2 worker correctly returned a mismatch instead of editing the test.
- Kept proof on the reviewed head: `check-liveness-criteria: 0` (16/16), `check-smoke-criteria: 0` (14/14), `check-cf-pages-suite: 0` (248/248 — includes `liveness 503 leaves pending` green under the new retry, the 307 halt tests, the SKILL.md literal contract), `verify leaf 890f8ed02d…: green` (setup + cheap, 25 lanes).
- No model choice anywhere in the leaf; the model-choice line does not engage. No grants, no paid launches, no live operations — nothing to compare. No AREA.md in the diff. No lessons claimed or removed.
- Adversarial sweep, all clear: mid-round permanent failures still complete the round (matches "stop checked between rounds only"); retrying entries overwrite per round so the last status/error wins; a transient-then-permanent URL lands only in permanent; thrown-request failover inside the address list is unchanged per design; `duration_seconds`/`urls_checked` shapes unchanged; exhaustion with `attempts` 1 degenerates to base behavior; empty-sweep impossible because `URL_SMOKE_EMPTY` precedes the loop and the retry set is non-empty whenever a next round starts.

## Verdict

`ready` — no Fixes, no Nits, no operator actions, no unresolved questions.
