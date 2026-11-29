# Plan: transient-5xx-retry

Plan synthesis, slot A, 2026-11-28. Source: brief.md + design.md (Taken 1a/2a/3a), fork `issues/chart/fresh-domain-retry/forks/retry-shape.md`. The brief and the design agree; no design-vs-brief conflict to note for review.

Answers to the design's `Open for the plan:` question: **confirmed.** Every 5xx-bearing test input in the leaf's checkout is one of: `redeploy-reconcile.test.ts` "liveness 503 leaves pending" (network-fixture sets `liveness_check_attempts: 2`, `liveness_check_backoff_seconds: 0`, so two 503 rounds cost nothing), `offline-cloudflare/self-test.test.ts` (probes `cloudflareTransport().fetch` directly, never `checkLiveness`), and the two `unexpected host` fallbacks in `deploy-core.test.ts`/`url-smoke.test.ts` (never the target host). `site-fixture.ts` and `shutdownLivenessConfig` leave `liveness_check_attempts` at its default 60 with `liveness_check_backoff_seconds: 0` or unset-but-unused, and no test serves them a lasting 5xx or a thrown smoke request. Grep proof: `status: 50x` appears only at the four sites above. No existing test needs an attempts or sleep injection added.

## Decisions

- **D1 (transient predicate, taken 1a).** `liveness/index.ts` exports `isTransientStatus(status: number): boolean` — exactly `status >= 500 && status <= 599`. `url-smoke/index.ts` imports it. One home per fact (signpost 1a).
- **D2 (liveness retry).** In `checkLiveness`'s attempt loop, after the redirect chain settles on a non-null `response`: when `isTransientStatus(response.status)` and `attempt < attempts`, the attempt awaits `response.body?.cancel()` then `await sleep(backoffSeconds * 1000)` and `continue`s the attempt loop. On the last attempt the flow falls through to the existing `LIVENESS_HTTP_ERROR` halt, unchanged, carrying `status_code`. A 5xx is the attempt's answer inside the hop loop exactly as today — a non-error response ends address failover, so failover stays reserved for thrown requests (no failover decision is added or removed). 4xx, non-HTML 200 and missing title hit their existing halts before the transient branch can run: the transient check sits ahead of them in the code path but cannot trigger, because 4xx is outside 500-599 and a 200 is never transient. A budget spent on thrown requests keeps `LIVENESS_CHECK_FAILED` untouched.
- **D3 (url-smoke rounds, taken 2a).** `checkUrlSmoke` runs up to `liveness_check_attempts` rounds. Each round sweeps the round's URL set at the existing concurrency through the existing `request` funnel (so pinned addressing, failover and `deps.fetch` are untouched). Per URL per round: a response with `isTransientStatus(status)` or a thrown request makes the URL retriable, carrying its last status or error text; anything else failing (redirect, other non-200, foreign canonical) is recorded in `permanent` at once; a 200 passing the self-canonical rule clears the URL. After each round the stop is checked exactly once: another round runs only if `permanent` is empty, the retriable set is non-empty, and fewer than `liveness_check_attempts` rounds have run — preceded by one `await sleep(backoffSeconds * 1000)` between rounds. Otherwise the halt list is built: every permanent failure entry plus every remaining retriable URL as `${url} answered <status>` or `${url} request failed <error>`, one entry per URL, and the existing `URL_SMOKE_FAILED` halt fires with `failures: failures.join("; ")`. Round 1's set is every emitted URL sorted, as today. A URL turning permanent or passing in a later round drops out of the retriable set. `urls_checked` keeps counting distinct emitted URLs; `duration_seconds` covers the whole run.
- **D4 (halt payload shape unchanged).** Failure entry strings keep today's exact formats (`${url} answered ${status}`, `${url} request failed ${message}`, `${url} answered 200 with canonical ${canonical}`) so `deploy-log.schema.json`, `DeployLog["url_smoke"]` and every consumer of the halt context stay byte-identical. The only behavioral change is when entries appear (after rounds) and that a retriable URL never appears twice.
- **D5 (docs).** `liveness.md` gains the transient-retry rule (5xx retries through the backoff budget; 4xx, non-HTML 200, missing title halt at once). `url-smoke.md` gains the rounds rule and states that an early stop on a permanent failure lists 5xx replies that were not retried. The comment above `checkUrlSmoke` states the rounds rule. SKILL.md `## Invariants` bullet 5 becomes: terminal deploy failures write `09-deploy/deploy_error.json`, preserve structured evidence, and roll `deploying` back to the prior state (`domain_ready`, or `live` on a redeploy) unless `09-deploy/deploy_pending.json` owns reconciliation, in which case `deploying` and the holder stay for the next run. Verified live before writing: `deploy-core.ts:561` computes `priorState` as `live` when the ledger shows `live` (redeploy) else `domain_ready`, and `writeDeployPending`/`reconcile` implement the holder exception. No code change for this bullet.
- **D6 (proof surface, interpretation of standing-design).** Every criterion is mechanical with one right answer; no model choice is involved. Tests land in the two existing files `test/subroutines/validation/liveness.test.ts` (injected `pinned`, `doh`, `sleep`) and `test/url-smoke.test.ts` (injected `fetch`, `sleep`), the smallest real boundaries; no server, no network, no new machinery. The serving-emulation and pinned-addresses cases already in those files stay untouched.
- **D7 (waves).** U1 (liveness) and U3 (SKILL.md bullet) share wave 1 — disjoint paths, no shared resource, no dependency. U2 (url-smoke) sits in wave 2 because it imports the predicate U1 exports. Two waves, at most 2 units in wave 1; not serial-solo.

## Read-first paths

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` — `checkLiveness` attempt loop, redirect-hop handling, `resolveLivenessAddresses`, halt sites.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` — `checkUrlSmoke` sweep, `emittedPageUrls`, canonical rule, halt payload.
- `.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts` — doh-double helpers, pinned seam, settle fixtures.
- `.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts` — `serveDist`, `makeDist`, `selfCanonicalPage`, fixture dist source.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` — `DeployHalt` shape (`code`, `context`).
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts` — `LivenessCheck`, `UrlSmoke`, config key types (unchanged).
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness.md`, `url-smoke.md` — human contracts to rewrite.
- `.claude/skills/dev-cf-pages-deploy/SKILL.md` `## Invariants` — the terminal-failure bullet.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — "skill contract preserves deploy-mode implementation fields" (pins the literals `` `deploying` ``/`` `domain_ready` ``), 307 smoke halt tests.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts` — attempts: 2 / backoff: 0 fixture config.
- `learnings/LESSONS.md` — consulted; relevant: `bun test` needs `./` prefix (2026-09-13), `Test-Change:` single-line-per-file trailers (2026-10-24), leaf artifacts live in the registered checkout's issues tree not the worktree (2026-09-13), lint test files with biome before the red-first commit (2026-11-28), a changed halt message can break sibling tests the criterion command does not run (2026-11-12 — here the payload formats are deliberately unchanged, D4), try/catch over `.rejects` for thrown-halt assertion on heavy promises (2026-11-21 — these tests are light, but the files' dominant `.then(marker, thrown)` pattern is followed anyway).

## Needed interfaces

- `isTransientStatus(status: number): boolean` — new export from `subroutines/validation/liveness/index.ts`.
- `checkLiveness(input, deps)` / `checkUrlSmoke(input, deps)` — signatures and return types unchanged; `deps.sleep` (already present via `DohDeps`) becomes load-bearing in url-smoke for the between-round wait.
- Test-only fixture changes: `serveDist` in `url-smoke.test.ts` gains per-call overrides (`(call: number) => Override | "throw"`); nothing in product code depends on test helpers.

## Units

### U1 — liveness retry

**Owns:** `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts`, `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness.md`.
**Shared test resources:** none (unit tests use in-process injected seams).
**Depends on:** nothing.

### U2 — url-smoke rounds

**Owns:** `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` (including the comment above `checkUrlSmoke`), `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke.md`.
**Shared test resources:** none (injected seams; fixture dist is read-only).
**Depends on:** U1 (imports `isTransientStatus`).

### U3 — SKILL.md invariant bullet

**Owns:** `.claude/skills/dev-cf-pages-deploy/SKILL.md` `## Invariants` terminal-failure bullet only.
**Shared test resources:** none.
**Depends on:** nothing.

## Waves

- **Wave 1:** U1, U3 (disjoint paths, no shared resource, no dependency).
- **Wave 2:** U2 (its prerequisite — the exported predicate — lands in wave 1).

Test files are committed by the planner on the leaf branch before any product code and are owned by no worker unit.

## Criterion proofs

### C1 (done-criterion 1) — liveness rides out a 500, 503, then 200

- **Mechanical behavior:** a transient final response with attempts remaining goes to backoff and the next attempt instead of halting; the pass carries `attempts: 3`; exactly two waits of `liveness_check_backoff_seconds` run.
- **Observation:** `liveness.test.ts` "liveness retries a transient 5xx through backoff until success": injected `pinned` answers 500, 503, then 200 with title, two settled addresses; asserts result `attempts === 3`, waits `[7000, 7000]` with `liveness_check_backoff_seconds: 7` (configured, so reading the key is proven, not the default coincidence), exactly 3 pinned calls total. Product failure it catches: the #913 halt-on-first-500 rethrow. Before: `LIVENESS_HTTP_ERROR` halt on attempt 1.
- **Command:** `akrogon run-check --name liveness-criteria -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts`.
- **Size:** seconds. Rerun trigger: `liveness/index.ts` or the test file changes.
- **Condition trace:** "two backoff waits, not three" — the waits array must hold exactly two entries: a wait after the final success or a missing wait between attempts both violate the exact-length plus exact-value assertion; red at planning because today zero waits run (halt on attempt 1). "no failover on 5xx" — two settled addresses, exactly 3 pinned calls: a failover would produce 4+ calls or a `no settled address` outcome; red at planning for the same reason. Both conditions' violations are today's behavior; no temporary edit exists on code that has no transient branch yet.

### C2 (done-criterion 2) — lasting 500 halts after exactly N attempts; 404 and non-HTML halt at once

- **Mechanical behavior:** a 500 on every attempt exhausts `liveness_check_attempts` and the last attempt fires `LIVENESS_HTTP_ERROR` with `status_code` 500; a 404 and a 200 without `text/html` are permanent and halt attempt 1 with no wait.
- **Observation:** three cases in `liveness.test.ts`: (a) always-500 with attempts 3, backoff 7 — `DeployHalt` `code === "LIVENESS_HTTP_ERROR"`, `context.status_code === 500`, `pinnedCalls` exactly 3, waits exactly `[7000, 7000]`; (b) always-404 — same halt, exactly 1 call, zero waits; (c) 200 `application/json` — same halt, exactly 1 call, zero waits. Product failure it catches: retry leaking into permanent statuses, or the exhaustion halt firing early/late or with the wrong code (`LIVENESS_CHECK_FAILED`).
- **Command:** same as C1.
- **Size:** seconds. Rerun trigger: `liveness/index.ts`.
- **Condition trace:** "exactly `liveness_check_attempts` attempts" — the calls-length assertion in (a): a retry loop running one short or one long violates it; red at planning (today exactly 1 call). "404 halts with no wait" — (b) asserts one call and zero waits; **kept-green at base** — today's behavior is already correct, no violation exists to stage; the case is the guard that the retry branch does not swallow permanent statuses. Same for (c). "last-attempt 5xx carries `status_code`" — asserted through `context.status_code`, not message text; red at planning only through the retry being absent (the halt itself exists today). "thrown-request budget keeps `LIVENESS_CHECK_FAILED`" — existing test "liveness honors configured attempts across addresses" already proves it and stays unchanged; no new case.

### C3 (done-criterion 3) — smoke retries transient URLs into round 2 and passes

- **Mechanical behavior:** round 1 requests every emitted URL; a transient 500 answer and a thrown request join round 2's set; one wait of `liveness_check_backoff_seconds` runs between rounds; URLs answered 200 in round 1 are never requested again; the run passes.
- **Observation:** `url-smoke.test.ts` "the smoke retries transient 5xx and thrown requests in a later round": two self-canonical pages host-500 (500 on call 1) and throws (throw on call 1), all other URLs pass round 1. Asserts pass result, both target URLs requested exactly twice, every other emitted URL exactly once (counted from `seen`), waits `[7000]` with backoff 7, attempts cap set to 3. Product failure it catches: the #920 one-shot `URL_SMOKE_FAILED` on transient 500s. Before: halt in round 1.
- **Command:** `akrogon run-check --name smoke-criteria -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts`.
- **Size:** seconds. Rerun trigger: `url-smoke/index.ts` or the test file changes.
- **Condition trace:** "200-in-round-1 URLs are requested exactly once" — per-URL count assertion over every route, not a total: a re-request of one healthy URL violates its individual count; red at planning because round 1 never completes (halt). "one wait between rounds" — exact waits array; zero waits (missing backoff) or two (a wait after the final round) both violate it; red at planning (no rounds exist today). "thrown joins the retry set" — the throws URL's count-2 assertion; red at planning (today it records a failure immediately).

### C4 (done-criterion 4) — lasting 500 halts after N rounds; permanent failures stop round 1 with no retry

- **Mechanical behavior:** a URL answering 500 in every round exhausts the rounds and halts `URL_SMOKE_FAILED` with one entry holding status 500; a 404, a 307 and a foreign canonical each halt after round 1 with no wait and no second request for any URL; a round holding both a 404 and a 500 runs no second round and lists one entry per URL.
- **Observation:** five cases in `url-smoke.test.ts`: (a) always-500, attempts 3, backoff 7 — halt, exactly 3 requests for that URL, waits `[7000, 7000]`, `context.failures` split on `; ` holds exactly one entry containing the path and "500"; (b) 404, (c) 307, (d) doctored foreign-canonical 200 — each asserts halt, exactly 1 request for every emitted URL, zero waits; (e) mixed 404+500 — halt, both URLs count 1, zero waits, failures list has exactly two entries, one per URL. Product failure it catches: a retry swallowing real defects (the rejection the design cites: #593's 307/404 must stay immediate), or rounds stopping early/late.
- **Command:** same as C3.
- **Size:** seconds. Rerun trigger: `url-smoke/index.ts`.
- **Condition trace:** "exactly `liveness_check_attempts` rounds" — (a)'s count-3 assertion; red at planning (today 1 request). "permanent failure runs no further round" — (b)-(d) assert zero waits and global count 1: any retry of any URL violates one of the two assertions; **kept-green at base** — today's behavior is already correct, the cases guard the new loop against retrying permanent failures or waiting. "mixed round stops the retry" — (e); **kept-green at base** (today both entries record in round 1 directly); its real target is the new early-stop composition, unreachable on base code, so its red is impossible at planning — recorded here as traced per the rule. "failure list holds one entry per failed URL" — exact-length assertions in (a) and (e); red in (a) (today's entry exists but the round count and waits fail first), kept-green in (e).

### C5 (done-criterion 5) — the four texts state the rules

- **Mechanical behavior:** none — a documentation criterion. Proof per the brief: the reviewing seat reads `liveness.md`, `url-smoke.md`, the comment above `checkUrlSmoke` and the SKILL.md bullet against What. Not new proof machinery: the review read is the named proof.
- **Supporting mechanical signal:** the literals `` `deploying` `` and `` `domain_ready` `` stay pinned by the existing test "skill contract preserves deploy-mode implementation fields" in `deploy-core.test.ts`, which `test:cf-pages-deploy` runs; no new test is added for prose.
- **Command:** none of its own; the supporting signal rides `check cf-pages-suite` (below).
- **Size:** seconds (the read); unknown for review timing. Rerun trigger: any of the four texts changes.

### Kept-green suite proof (not a criterion)

- **Observation:** every existing test in the leaf's own suite stays green under the new behavior, including "liveness 503 leaves pending", the 307 smoke halt tests in `deploy-core.test.ts` and the SKILL.md literal contract.
- **Command:** `akrogon run-check --name cf-pages-suite -- bun run test:cf-pages-deploy`.
- **Size:** minutes. Rerun trigger: any owned surface changes. Run at implement end; the brief names no whole-suite criterion, so this is verification, not an added done-criterion.

## Planned tests to write before implementation

In `.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts` (extends the existing file):

1. `liveness retries a transient 5xx through backoff until success` — C1.
2. `a lasting 500 halts LIVENESS_HTTP_ERROR with status_code after exactly the configured attempts` — C2(a).
3. `a 404 halts LIVENESS_HTTP_ERROR on attempt 1 with no backoff` — C2(b).
4. `a non-html 200 halts LIVENESS_HTTP_ERROR on attempt 1 with no backoff` — C2(c).

In `.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts` (extends the existing file; `serveDist` overrides gain a per-call function form):

5. `the smoke retries transient 5xx and thrown requests in a later round` — C3.
6. `a url answering 500 in every round halts after exactly the configured rounds` — C4(a).
7. `a 404 halts the smoke after round 1 with no retry` — C4(b).
8. `a redirect halts the smoke after round 1 with no retry` — C4(c).
9. `a foreign canonical halts the smoke after round 1 with no retry` — C4(d).
10. `a round holding both a permanent failure and a transient answer runs no second round` — C4(e).

Red before implementation: C1, C2(a), C3, C4(a) fail because no retry exists; C2(b), C2(c), C4(b)-(e) are kept-green guards of permanent-failure behavior and pass at base by design (recorded per condition trace above).

## Doc checklist

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness.md` — rewrite: transient 5xx retry through the backoff budget; permanent failures halt at once (D5).
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke.md` — rewrite: rounds rule plus the early-stop sentence naming unretried 5xx entries (D5).
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` — comment above `checkUrlSmoke` restates the rounds rule (D5).
- `.claude/skills/dev-cf-pages-deploy/SKILL.md` — `## Invariants` terminal-failure bullet rewritten per D5; literals `` `deploying` `` and `` `domain_ready` `` retained.
- `.claude/skills/dev-cf-pages-deploy/kit/quickref.md` — checked: line 23 states terminal requirements ("must answer 200 ... else URL_SMOKE_FAILED") which stay true of final outcomes; no wording change.
- `.claude/skills/admin-emdash-fleet/subroutines/phases/health.md` — checked: its `checkLiveness` is dev-cf-workers-deploy's, untouched by this leaf.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — checked: separate liveness implementation, untouched (chart Off route).
- `.claude/skills/AREA.md` — checked: no liveness or url-smoke behavioral claim; unchanged.
- `docs/` — checked: `reference-index.md` names no retry or halt-timing behavior; unchanged.

## Environment / blockers

`akrogon status transient-5xx-retry`: `env_names: []`, `grants: []`, no `Missing:` lines. The design names no credential; every proof is a local `bun test` run of the repo's own suites. No paid, live or network operation anywhere.

## Run log

- `check baseline-criteria: 0` — `implementation/check-baseline-criteria-1795905412110-2743559.log`. Kept-green control: the 20 existing tests across both files pass on the clean base before the test additions.

## Red-run log

Tests committed on the leaf branch before product code: `f41b806254`.

- `check criteria-red: 1` — `implementation/check-criteria-red-1795905421009-2744720.log`. 26 pass, 4 fail, exactly the planned split:
  - C1 `liveness retries a transient 5xx through backoff until success` — red: `LIVENESS_HTTP_ERROR` halts on attempt 1 (the verbatim #913 defect).
  - C2(a) `a lasting 500 halts LIVENESS_HTTP_ERROR with status_code after exactly the configured attempts` — red: 1 pinned call, not 3 (retry absent).
  - C3 `the smoke retries transient 5xx and thrown requests in a later round` — red: `URL_SMOKE_FAILED` in round 1 carrying both transient entries immediately (the verbatim #920 defect).
  - C4(a) `a url answering 500 in every round halts after exactly the configured rounds` — red: 1 request, not 3.
  - Kept-green at base as planned: C2(b) 404, C2(c) non-HTML 200, C4(b) 404, C4(c) 307, C4(d) foreign canonical, C4(e) mixed 404+500 — the permanent-failure guards whose correct behavior already exists.
- Deliberate breaks: every new assertion asserts post-change state over pre-change code, so no reachably-violating temporary edit exists to stage before the test commit; each condition's red is current behavior, and the kept-green guards' violations are unreachable on base code (recorded per criterion under Condition trace). The C4(e) mixed case additionally proves its early-stop composition only after the loop exists — its base green is the permanent-failure half, recorded as traced in C4.
- Lint control before the commit: `bunx biome lint` on both touched test files — no errors; the reported infos and one warning are pre-existing style notes on untouched lines (`node:` import protocol at the file's original imports, an unused parameter at liveness.test.ts:168 in an existing test).

## Implementation notes

(none yet)

- 2026-11-29: Record request counts at each injected backoff boundary in the existing liveness and smoke proofs, as required by the brief’s retry rule and C1/C3. Verify that the tests reject an unawaited backoff.
