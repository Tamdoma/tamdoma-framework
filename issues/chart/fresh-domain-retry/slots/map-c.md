# Slot C Map: fresh-domain-retry

Repo HEAD inspected: `a1eaa34974` (`main`, 2026-11-28). Small chart covering `#913` (`checkLiveness`) and `#920` (`checkUrlSmoke`) in `dev-cf-pages-deploy`.

## Grounded root cause on `main`

1. **`checkLiveness`** (`.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts:140-218`): already loops `1..attempts` (default `60`) with `backoffSeconds` (default `30`), but `if (response.status !== 200) halt("LIVENESS_HTTP_ERROR", ...)` (`lines 201-203`) throws `DeployHalt`, and `catch` immediately rethrows every `DeployHalt` (`line 213`). Only thrown transport errors ever reach the backoff/retry path (`line 214`); any transient HTTP `5xx` from a freshly attached Cloudflare custom domain halts on attempt 1.
2. **`checkUrlSmoke`** (`.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts:124-186`): requests each emitted URL once at `url_smoke_concurrency` (default `8`, `lines 155-181`). Address failover inside `request` (`lines 142-151`) catches only thrown transport errors, and any `response.status !== 200` (`line 168`) or thrown error (`line 163`) appends straight to `failures` and halts `URL_SMOKE_FAILED`. Even after liveness gets one `200` on `/`, subsequent requests across URLs — and even `/` again — still hit transient `500`s during the short post-attachment window (`#920`, 4/10 sites).

Because `deploy-core.ts` (per-site, network, reconcile, liveness follow-up, hash-identical shortcut, pitch) and `shutdown-core.ts` all route through these two subroutines, fixing them once at the validation layer covers every deploy path with no caller changes.

---

## Material forks

### Fork 1: Which failure classes are retryable?

- **Pick:** Retry HTTP `5xx` (`status >= 500 && status < 600`) and thrown transport/timeout errors in both `checkLiveness` and `checkUrlSmoke`. Fail fast on attempt 1 for `3xx` (non-followed/smoke redirects), `4xx`, and `200` content/header/title/canonical failures.
- **Reason & cost:** `500..599` covers standard server/gateway errors (`500`, `502`, `503`, `504`) and Cloudflare's edge/origin codes (`520`-`530`) in one predicate, matching existing repo precedents (`requestCf` in `.claude/skills/_shared/libraries/cf-transport/index.ts:116` and `dilutorRetryable` in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1200-1202`). Preserves immediate failure on permanent artifact/config regressions (`307` trailing-slash redirect, `404` missing page, non-HTML, missing `<title>`, foreign canonical). Cost: a genuinely broken Worker returning persistent `500` spends the retry budget before halting instead of failing on attempt 1 (acceptable for static-asset Workers where persistent `500`s are Cloudflare-side incidents, whereas transient `500`s hit 20–40% of fresh-domain deploys).
- **Rejected options:**
  - *Retry all non-200 statuses*: turns deterministic bugs (`307` from missing `html_handling: "drop-trailing-slash"`, `404` broken link) into multi-minute stalls (up to 30 min in liveness) and violates the smoke's fast-fail contract (`test/url-smoke.test.ts:120-133, 175-229`).
  - *Narrow allowlist (`500, 502, 503, 520-530`)*: extra branching with no safety win over `500 <= status < 600`; `504` and other `5xx` edge codes are equally transient on static assets.
  - *Retry `5xx` only in `checkUrlSmoke`, not transport errors*: a concurrent 8-way burst against a freshly attached domain can also hit a transient TLS/socket reset; retrying thrown transport errors alongside `5xx` inside the same wave loop adds zero extra structure and matches `spaced-dilutor-retry`.
- **Evidence:**
  - Tier 1 (code, 2026-11-28): `liveness/index.ts:201-215`, `url-smoke/index.ts:160-179`, `cf-transport/index.ts:116`, `audit-core.ts:1200-1202`, `test/url-smoke.test.ts:120-152, 175-229`, `test/subroutines/validation/liveness.test.ts:72-76`.
  - Tier 2 (unverified intake, 2026-11-24/25): `INTAKE.md` `#913` (2/10 sites hit `500` in liveness), `#920` (4/10 sites hit `500` in smoke).
  - Tier 3 (outside standard): RFC 9110 §15.6 (`5xx` Server Error) and Cloudflare `520`-`530` edge/origin error range.

### Fork 2: Where does the retry live?

- **Pick:** Both `checkLiveness` and `checkUrlSmoke`, sharing one small exported predicate (`isTransientHttpStatus(status: number): boolean` in `liveness/index.ts`, imported by `url-smoke/index.ts` which already imports `resolveLivenessAddresses` and `DohDeps` from `../liveness` at line 6). Keep each subroutine's own loop shape.
- **Reason & cost:** One home per fact (what counts as a transient HTTP status), zero new files, zero caller changes, minimal LOC (~5 lines in `liveness/index.ts`, ~20 lines in `url-smoke/index.ts`). Cost: two distinct retry loops remain because the two probes have fundamentally different control flows (manual cross-host redirect chain for 1 URL vs no-redirect concurrent sweep over N URLs).
- **Rejected options:**
  - *Fix liveness only (e.g., require N consecutive `200`s on `/` to "warm up" the domain)*: misses `maybeHashIdenticalUpdate` (`deploy-core.ts:453`, which calls `checkUrlSmoke` without `checkLiveness`), fails to protect against single-route/multi-PoP `500`s like `site-4` in `#920` (where `/` and 24 routes passed and 1 deep URL returned `500`), and adds unconditional latency to every healthy deploy.
  - *Extract a generic HTTP-retry wrapper shared by both*: over-abstracts two tiny loops with incompatible semantics (redirect hop state + `<title>` parsing vs multi-URL concurrency + wave retry), adding lines instead of cutting them.
- **Evidence:**
  - Tier 1 (code, 2026-11-28): `url-smoke/index.ts:6`, `deploy-core.ts:397-398, 453, 489-492, 606-609, 800`, `shutdown-core.ts:222-223`.
  - Tier 2 (intake, 2026-11-25): `INTAKE.md` `#920` (`site-4` failed 1 deep URL after liveness passed).

### Fork 3: `checkUrlSmoke` retry topology, budget, and config surface

- **Pick:** **Wave-level retry** inside `checkUrlSmoke`: run the existing concurrent worker pool over `pendingUrls`; URLs with permanent failures (`3xx`, `4xx`, bad canonical) record immediately into `failures`, while URLs with retryable failures (`5xx` or transport error) collect into the next wave. Sleep once between waves using an exported escalating wait list — e.g. `URL_SMOKE_RETRY_WAITS_MS = [2000, 5000, 10000, 20000, 30000, 30000]` (~97 s total, or `[5000, 10000, 15000, 30000, 30000, 30000]` = 120 s) — **without adding any new `NetworkConfig` keys**. Cap each wave wait by `Math.min(waitMs, backoffSeconds * 1000)` (`backoffSeconds = config.infrastructure.liveness_check_backoff_seconds ?? 30`) and cap wave retries by `Math.min(waits.length, Math.max(0, attempts - 1))` (`attempts = config.infrastructure.liveness_check_attempts ?? 60`). Reuse the `sleep` dependency already inherited on `UrlSmokeDeps` via `DohDeps` (`liveness/index.ts:40`, `url-smoke/index.ts:18`).
- **Reason & cost:**
  - *Bounded worst-case time*: even if all 25 URLs return a persistent `500`, total wait is **1×** the schedule (~97–120 s), NOT `ceil(N / concurrency) × schedule` (6–8 min under per-URL retry) or `60 × 30 s` (30+ min if liveness's full budget were reused).
  - *Covers observed propagation window*: `#913`/`#920` cleared within ~2 minutes; fast early waits (`2s`, `5s`, `10s`) recover quick flickers promptly while later `30s` waits span a ~1.5–2 min tail.
  - *Zero-sleep integration tests for free*: `test/_helpers/site-fixture.ts:140` and `network-fixture.ts:325` already set `liveness_check_backoff_seconds: 0` (and `liveness_check_attempts: 2`). Capping waits with `Math.min(waitMs, backoffSeconds * 1000)` keeps full-pipeline tests fast with zero test-only branches or env flags.
  - *Zero config/schema churn*: `satellite-network-config.schema.json:443` has `additionalProperties: false` on `infrastructure`, so adding new config keys would force schema, example, contract, and quickref edits across two skills for knobs operators do not need.
  - *Clean healthy path*: when wave 0 has zero retryable URLs, zero sleeps run and every emitted URL is fetched exactly once (`test/url-smoke.test.ts:98-107` unchanged).
  - Cost: if a site has 1 permanent `307` and 1 transient `500`, the wave still waits to resolve the transient `500` before halting so the failure report stays accurate (never falsely blaming a transient `500` alongside a real `307`).
- **Rejected options:**
  - *Per-URL retry inside each worker*: multiplies worst-case wall time by `ceil(urls / concurrency)` when a site is persistently `500`ing, and keeps hammering the domain from 8 overlapping workers while queued URLs wait behind stuck workers.
  - *Reuse `liveness_check_attempts` (60) × `liveness_check_backoff_seconds` (30 s) in `url-smoke`*: up to 30 minutes per wave (or hours per-URL) on a real `500`; far too long after liveness has already passed.
  - *Tiny fixed waits like `spaced-dilutor-retry` (`[1000, 2000]` = 3 s)*: dilutor retries target single TCP resets (`#881`), whereas fresh Cloudflare custom-domain `500`s last tens of seconds to ~2 minutes (`#913`, `#920`); a 3 s budget would still fail `site-2` (`#920`, all 13 URLs answering `500`).
  - *Add new `url_smoke_retry_*` config keys to `NetworkConfig`*: violates "lean towards reducing complexity" and requires updating `satellite-network-config.schema.json` (`additionalProperties: false`), `contracts.ts`, examples, and docs for speculative tunability.
- **Evidence:**
  - Tier 1 (code, 2026-11-28): `url-smoke/index.ts:18, 130-131, 153-185`, `liveness/index.ts:37-41, 152-154`, `satellite-network-config.schema.json:441-587`, `test/_helpers/site-fixture.ts:139-140`, `test/_helpers/network-fixture.ts:324-326`, `issues/closed/dilutor-connection-retry/spaced-dilutor-retry/brief.md`.
  - Tier 2 (intake, 2026-11-25): `INTAKE.md` `#913` (~2 min window), `#920` ("a few minutes later", 253 URLs / 10 sites ≈ 25 URLs/site).

### Fork 4: Address failover on `5xx` inside one attempt vs backoff across attempts

- **Pick:** Keep per-address failover (`liveness/index.ts:163-180`, `url-smoke/index.ts:143-149`) for thrown transport errors only; treat an HTTP `5xx` as the attempt's answer and wait backoff before the next attempt/wave.
- **Reason & cost:** A Cloudflare custom domain's settled `A` records are Anycast IPs landing on the same local edge PoP. Immediately probing IP 2 milliseconds after IP 1 returns `500` doubles traffic without letting propagation advance, complicates redirect-hop failover in `checkLiveness`, and creates ambiguous error precedence if IP 1 returns `500` and IP 2 throws `ECONNREFUSED`. Cost: if one Anycast IP ever converged slightly earlier than another, recovery waits one backoff step (`30s` in liveness, `2s` first wave in smoke).
- **Rejected options:**
  - *Fail over to next settled address on `5xx` within the same attempt*: extra state tracking in both address loops and ambiguous terminal error when one address answers `500` and another refuses connection, for negligible edge benefit.
- **Evidence:**
  - Tier 1 (code, 2026-11-28): `liveness/index.ts:163-180`, `url-smoke/index.ts:142-151`, `test/subroutines/validation/liveness.test.ts:165-180`.

### Fork 5: Terminal halt code when `checkLiveness` exhausts attempts on `5xx`

- **Pick:** Only sleep-and-continue when `isTransientHttpStatus(response.status) && attempt < attempts`. On the final attempt (`attempt === attempts`), fall straight through to the existing `halt("LIVENESS_HTTP_ERROR", ..., { status_code: response.status })`.
- **Reason & cost:** Preserves accurate halt classification (`LIVENESS_HTTP_ERROR` with `status_code` in `09-deploy/deploy_error.json`) instead of misreporting a persistent HTTP `500` as transport `LIVENESS_CHECK_FAILED` (line 217). Also preserves `livenessCheck.attempts` counting the real number of tries on eventual `200`. Zero extra state variables or error classes. Cost: none.
- **Rejected options:**
  - *Throw a plain `Error` on `5xx` to reuse the `catch` block*: loop exit hits `halt("LIVENESS_CHECK_FAILED")` on line 217, discarding `status_code` and misclassifying HTTP `500` as a network failure.
- **Evidence:**
  - Tier 1 (code, 2026-11-28): `liveness/index.ts:201-217`, `scripts/libraries/halt-codes.ts:26-27`, `scripts/deploy-core.ts:338-349`.

---

## Explicit scope decisions

### 1. `SKILL.md ## Invariants` (`deploying` rollback wording) vs code — **Fix the doc line here; do not change code**

- **What code does:** In `subroutines/validation/post-deploy/index.ts:217-240` (`recordDeployFailure`), once `09-deploy/deploy_pending.json` exists (network mode), a halt intentionally leaves the site in `deploying` and keeps `deploy_pending.json` (recording `DEPLOY_PENDING_RECONCILIATION` in the ledger and the specific halt code in `deploy_error.json`) so the next network run reconciles without re-uploading (`deploy-core.ts:628, 695-786`). Without `deploy_pending.json` (per-site mode), it rolls `deploying` back to `run.priorState ?? "domain_ready"` (which can be `live` on a redeploy). This behavior is explicitly tested in `test/deploy-core.test.ts:1519-1522, 1594-1596` and `test/redeploy-reconcile.test.ts:1084-1085`, and it is what made the `#913` and `#920` reruns recover cleanly without re-uploading.
- **What `SKILL.md` says:** Line 187 already documents network-mode `deploy_pending.json` reconciliation, but line 207 (`## Invariants`) still states: *"Terminal deploy failures write `09-deploy/deploy_error.json`, preserve structured evidence, and roll `deploying` back to `domain_ready`."* That stale bullet directly caused the confusion noted in `#913`.
- **Decision:** Update the single bullet in `.claude/skills/dev-cf-pages-deploy/SKILL.md` (`## Invariants`, line 207) so it matches `recordDeployFailure` (roll `deploying` back to prior state — `domain_ready` or `live` — unless `09-deploy/deploy_pending.json` owns reconciliation, in which case `deploying` and the pending holder stay in place). Keep both `` `deploying` `` and `` `domain_ready` `` literals in `SKILL.md` because `test/deploy-core.test.ts:509-510` asserts them.

### 2. `dev-cf-workers-deploy` sibling `checkLiveness` — **Exclude from scope**

- **Grounded findings:** `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1146-1191` has the same `DeployHalt`-rethrow loop shape, **but**:
  1. **Different target & mechanism:** Its only production caller (`deploy-core.ts:3362`, `bring_up`) probes `workers.dev`, never freshly attached custom domains. Custom-domain readiness in `dev-cf-workers-deploy` (`go_live`, `"validation/custom-domain-liveness"`, `deploy-core.ts:1573-1603`) uses `scripts/libraries/domain-readiness.ts`, not `checkLiveness`.
  2. **No report & different failure semantics:** Zero issues report transient `5xx` on `workers.dev` bring-up. Unlike satellite static-asset Workers, `dev-cf-workers-deploy` deploys dynamic Worker runtimes (EmDash, upload/review workers) where a `500` on `workers.dev` often indicates a real runtime/config defect (e.g. closed `#237`).
  3. **Unnecessary churn:** Its `LivenessOptions` (`lines 1139-1144`) has no `sleep` seam and hardcodes `Bun.sleep(15000)` (`line 1176`), so touching it would require widening its API and auditing its 7,100-line test file (`test/deploy-core.test.ts:2634-2678, 3571, 7104`) for an unreported defect.
- **Decision:** Leave `dev-cf-workers-deploy` untouched; if `workers.dev` bring-up ever exhibits transient `5xx`s, seed it separately with field evidence.

---

## Pitfalls over the work's lifetime

| Pitfall | How it bites later | What removes it |
|---|---|---|
| **Exhausted `5xx` in `checkLiveness` misreported as `LIVENESS_CHECK_FAILED`** | Throwing a plain `Error` on `5xx` drops `status_code` and misleads operators into debugging DNS/TLS instead of origin/edge `500`. | Sleep/continue only when `isTransientHttpStatus(response.status) && attempt < attempts`; let final attempt hit `halt("LIVENESS_HTTP_ERROR", ..., { status_code })`. Test explicitly. |
| **Multi-minute hang in full-pipeline tests or persistent-`500` smokes** | Hardcoding real sleeps in `checkUrlSmoke` ignores `liveness_check_backoff_seconds: 0` in `site-fixture.ts` / `network-fixture.ts`; per-URL retries scale with URL count. | Wave-level retry with `URL_SMOKE_RETRY_WAITS_MS` capped by `Math.min(waitMs, backoffSeconds * 1000)` and `Math.min(waits.length, Math.max(0, attempts - 1))`. |
| **Retrying `307`/`404`/bad-canonical hides or slows real regressions** | Broadening retry to `status !== 200` stalls `drop-trailing-slash` (`307`) and broken-link (`404`) catches for minutes. | Strict `500 <= status < 600` predicate; negative tests asserting 1 attempt and 0 sleeps for `404`, `307`, non-HTML `200`, and wrong canonical. |
| **Unconsumed `Response` bodies leak sockets across retries** | Skipping `response.text()` on `5xx` without cancelling `response.body` leaves keep-alive connections open across 8 concurrent workers. | Call `await response.body?.cancel().catch(() => {})` on retried `5xx` in `checkLiveness` and on non-200 in `checkUrlSmoke` (avoiding `response.text()` on non-200 too). |
| **Duplicate failure lines in `URL_SMOKE_FAILED` across waves** | Pushing transient failures to `failures` before retries finish reports URLs that later recovered or duplicates exhausted URLs. | Separate `permanentFailures` from per-wave `retryable` list; promote remaining `retryable` entries to `failures` only after the final wave, with their last status/error. |
| **Subroutine docs drift from code** | `liveness.md:84` and `url-smoke.md:86-89` still claim single-shot smoke fetch and omit `5xx` retry; `SKILL.md:207` contradicts `recordDeployFailure`. | Update `liveness.md`, `url-smoke.md`, and `SKILL.md` (`## Invariants`) in the same leaf; run `deploy-core.test.ts` (including line 497 `SKILL.md` contract test). |

---

## Questions the chart does not ask

1. **Pre-existing schema gap for `url_smoke_concurrency`:** `url_smoke_concurrency` is read in `url-smoke/index.ts:131` and typed in `contracts.ts:24`, but is **absent** from `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:441-587`, which sets `additionalProperties: false` on `infrastructure`. Any network config setting `url_smoke_concurrency` today would fail `assertValidSatelliteConfig` in `run-network.ts:46`. Out of scope here unless we want to avoid a latent trap; note it so nobody adds more unvalidated keys to `NetworkConfig` without updating the schema.
2. **Exact Cloudflare side of the `500`s is unobserved:** Neither `#913` nor `#920` captured response bodies or `cf-ray` headers. The ~97–120 s smoke wave budget + 30 min liveness budget covers the observed ~2-minute propagation window; if a future fresh-domain outage exceeds 2 minutes after a lucky liveness `200`, `deploy_pending.json` reconciliation still recovers cleanly on rerun without re-uploading.
3. **All callers covered automatically:** `pitch` mode (`deploy-core.ts:800`, `pitchNetworkConfig`), `shutdown` mode (`shutdown-core.ts:222-223`, `shutdownLivenessConfig`), `finishLivenessFollowUp` (`deploy-core.ts:397-398`), and `maybeHashIdenticalUpdate` (`deploy-core.ts:453`, no-liveness smoke path) all inherit the fix through default config fallbacks with zero caller edits.

---

## Minimal deterministic proof surface (no live Cloudflare calls)

- **`test/subroutines/validation/liveness.test.ts`:**
  1. Transient `500` / `503` / `522` followed by `200` HTML succeeds on attempt N (`livenessCheck.attempts === N`, `sleep` called `N - 1` times with `backoffSeconds * 1000`).
  2. Persistent `500` through all `liveness_check_attempts` halts `LIVENESS_HTTP_ERROR` with `status_code: 500` (not `LIVENESS_CHECK_FAILED`) after exact attempt count.
  3. Non-5xx (`404`, non-HTML `200`, missing `<title>`) halts `LIVENESS_HTTP_ERROR` on attempt 1 with `0` sleeps.
- **`test/url-smoke.test.ts`:**
  1. Subset of emitted URLs returning transient `500` (and one throwing a transport error) in wave 0 then `200` in wave 1 passes; healthy URLs from wave 0 are NOT re-fetched in wave 1; `sleep` receives the exported wait schedule.
  2. Persistent `500` across all waves halts `URL_SMOKE_FAILED` once per failing URL with its last status, after `URL_SMOKE_RETRY_WAITS_MS.length + 1` waves (capped by `liveness_check_attempts` / `liveness_check_backoff_seconds`).
  3. `307` redirect, `404`, and bad self-canonical still halt `URL_SMOKE_FAILED` after 1 request and `0` sleeps.
  4. Default exported wait list is asserted directly, and `liveness_check_backoff_seconds: 0` yields `0` ms sleeps.
- **`test/deploy-core.test.ts`:** existing suite (including `SKILL.md` invariant check at lines 497-511 and pending-state tests) passes green.
