# Territory map: dilutor-connection-retry (slot B)

## Territory summary

The reported defect (`INTAKE.md`, section `## Source: Tamdoma/tamdoma-framework#881`) hits the HTTP liveness probe in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`fetchDilutorOnce`, `dilutorRetryable`, `dilutorOutcome`, `probeDilutorUrl`, `probeDilutorUrls`, `checkDilutorLiveness`) when invoked by the network-build pre-pass in `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`renderSites`) and by the subsequent per-site audit (`runPerSite` → `runPerSiteStrict` → `runNamedCheck`). A second HTTP probe shares the request-header module `.claude/workspaces/seo/satellite-network/lib/probe-request-headers.ts` (`PROBE_REQUEST_HEADERS`): `.claude/skills/arch-discover-providers/scripts/probe-source.ts` (`main`), which currently has zero retry logic.

Four structural defects combine to produce false `DILUTOR_LIVENESS_FAILED` halts on live third-party hosts:

1. **Sub-RTT fixed retry**: `probeDilutorUrl` (`audit-core.ts`) uses `DILUTOR_MAX_ATTEMPTS = 2` and `DILUTOR_RETRY_DELAY_MS = 50` (set without rationale in `issues/closed/satellite-deploy-truth/dilutor-liveness/dilutor-liveness/plan.md`, section `## Decisions` D3). A 50 ms wait is shorter than a single US/transatlantic RTT and guarantees both attempts land inside the same transient reset, WAF burst window, or origin stall.
2. **Transport-error blindness and uncleaned sockets**: `fetchDilutorOnce` (`audit-core.ts`) maps every non-`TimeoutError` exception to an opaque `'connection_failure'`, discarding `error.code` (verified on Bun 1.4.5 loopback: Bun surfaces POSIX codes directly on `error.code` — `ECONNRESET`, `ECONNREFUSED`, `ENOTFOUND` — with `error.name === 'TypeError'` and `error.cause === undefined`). It also never calls `response.body?.cancel()` on any response or redirect hop and leaves Bun's default `connection: keep-alive` pooling enabled across sequential site checks, exposing long-lived `renderSites` processes to Bun's keep-alive idle-close `ECONNRESET` race (`oven-sh/bun#45138`, `#42212`, `#18488`).
3. **Self-inflicted same-host bursts and duplicate probes**: `probeDilutorUrls` (`audit-core.ts`) fans out up to `config.dilutor_liveness_concurrency ?? 4` requests globally with no per-host concurrency cap. Above it, `renderSites` (`render-sites.ts`) loops per target calling `runNamedCheck('check-dilutor-liveness', ...)` with no cross-site URL deduplication (`issues/closed/live-dilutor-repair/liveness-prepass/plan.md`, section `## Decisions` D4), and then `runPerSite` probes every URL a second time during the render loop. On a 10-site Georgia network sharing `*.georgia.gov` URLs (`medicalboard.georgia.gov`, `dph.georgia.gov`), one build can hit the same host up to 20 times in bursts of 4 concurrent connections — actively provoking WAF/origin resets.
4. **Irreversible named remedy on ambiguous transport failure**: `dilutorOutcome` (`audit-core.ts`) turns any exhausted `connection_failure` or `timeout` into `dead` (`DILUTOR_LIVENESS_FAILED`), whose only named remedy in `DILUTOR_LIVENESS_REMEDY` is `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` (`main`), which records a **permanent network-wide withdrawal** (`appendWithdrawal`) that also blocks future attestation (`attest-dilutor.ts`, `DILUTOR_ATTEST_WITHDRAWN`).

---

## Report critique (what `#881` gets wrong or leaves unproven)

1. **Pre-pass halt cost is overstated**: `INTAKE.md` (`## Urgency`) claims *"Each false halt costs a full build attempt (about 15 minutes for 10 sites)"*. In `renderSites` (`render-sites.ts`), the liveness pre-pass runs before `renderSiteRecorded`, Lighthouse, and any disk/ledger write (other than one `recordPrepassFailure` entry). A **pre-pass** false halt costs tens of seconds plus operator turnaround, not 15 minutes. The 15-minute loss *would* occur if the same transient `connection_failure` hits during a late site's **per-site audit** (`runPerSite` in the render loop), which the report does not mention.
2. **Root cause is asserted without socket-error evidence**: `INTAKE.md` (`## Observation`, `## Suspected cause`) calls the failure a *"brief reset on a live site"*, yet notes *"Not shown: the actual socket error, because the probe discards it."* Because `fetchDilutorOnce` discards `error.code`, r1 and r4 cannot distinguish server-side TCP RST (`ECONNRESET`), Bun stale keep-alive socket reuse, transient DNS (`EAI_AGAIN`/`ENOTFOUND`), TLS handshake drop, or `ECONNREFUSED`. In r4, `curl -L` took 5.4 s right after — consistent with a slow origin/WAF resetting bursty or reused connections rather than a pure random network outage.
3. **Caller attribution is slightly off**: `INTAKE.md` (`## Location`) points to `dev-render-satellite/scripts/run-sites.ts`; `run-sites.ts` (`main`) is only the CLI wrapper. The pre-pass loop lives in `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`renderSites`).
4. **Second probe site omitted**: `INTAKE.md` does not mention `.claude/skills/arch-discover-providers/scripts/probe-source.ts` (`main`), which shares `PROBE_REQUEST_HEADERS` and runs zero retries — on a transient transport error it prints `PROBE_TRANSPORT_FAILED` and causes `search-pools-citations.md` to silently drop a valid citation candidate.

---

## Material forks

### Fork 1 — Bounded retry policy and test-time injection (`audit-core.ts`)

**Question**: How should `probeDilutorUrl` and `dilutorRetryable` retry transient outside failures without turning dead URLs into multi-minute stalls or making tests slow/flaky (locks 5a, 6a)?

- **Option 1a (Recommended)**: **3 total attempts (1 initial + 2 retries) with exponential backoff and floor-preserving jitter, matched to transient failure kinds, with test-injectable retry delay.**
  - Schedule: base delay `DILUTOR_RETRY_DELAY_MS = 1000` (attempt 2 waits ~`[500, 1000]` ms, attempt 3 waits ~`[1000, 2000]` ms using equal jitter `delay/2 + random(0, delay/2)` — or deterministic ceiling when injected in tests; honor capped `Retry-After` on 503 if ≤ 5 s). Total retry sleep ≤ 3 s.
  - Failure-kind split: retry `connection_failure` (transient socket/TLS/DNS errors; skip retry only for clearly permanent malformed/config errors, or retry all transport errors except `redirect_*`) and `5xx` up to 3 attempts; keep `timeout` at 2 attempts (a 20 s timeout already spans a multi-second hiccup; 3 × 20 s = 60 s per blackholed URL is excessive) — or keep uniform 3 attempts only if a per-URL wall-clock cap bounds timeouts.
  - Testability: add `dilutorRetryDelayMs?: number` to `AuditProbeOptions` (`audit-core.ts`) and export `DILUTOR_MAX_ATTEMPTS` and `DILUTOR_RETRY_DELAY_MS`, matching the existing `DILUTOR_TIMEOUT_MS` / `dilutorTimeoutMs` pattern (`audit-core.ts`, `dilutor-liveness.test.ts` `'check-dilutor-liveness keeps its real probe default bound'`). Existing fixtures inject a tiny delay (e.g. 1–10 ms) so tests stay fast and deterministic while asserting the real exported defaults.
  - *Cost*: Updates existing `attempts === 2` assertions in `dilutor-liveness.test.ts` (`'a host that always answers 500 reads dead after 2 attempts'`), `run-fixtures.ts` (`'dilutor liveness 404 and persistent 5xx halt dead with reasons'`, `'dilutor liveness connection failure retries once then halts dead'`, and if timeouts go to 3, `'dilutor liveness timeout retries once then halts dead'`), and wording in `subroutines/validation/check-dilutor-liveness.md` (currently says "one retry").
- **Option 1b**: **Keep `DILUTOR_MAX_ATTEMPTS = 2` and only increase fixed `DILUTOR_RETRY_DELAY_MS` (e.g. to 1500–2000 ms).**
  - *Reason*: Preserves every `attempts === 2` test and `probe-html-accept` criterion 2 verbatim.
  - *Cost*: A single retry still fails whenever a transient WAF cooldown or origin pause lasts 3–5 s (note r4 `curl -L` took 5.4 s), and a fixed delay synchronizes retries across concurrent workers.
- **Option 1c**: **Larger retry budget (4–5 attempts, exponential 1 s / 2 s / 4 s / 8 s = 15 s sleep, matching `lychee`'s `max_retries = 3`).**
  - *Reason*: Survives 10–15 s upstream blips.
  - *Cost*: Multiplies worst-case wait on genuinely dead/hanging URLs (up to 80–100 s per URL), slows pre-pass failure feedback on real outages, and edges close to lock 5a by masking persistently flapping sources.

### Fork 2 — Transport hygiene and socket-error visibility (`fetchDilutorOnce`)

**Question**: Should `fetchDilutorOnce` also eliminate its own socket/keep-alive hazards and surface the underlying transport error code, or leave `fetchDilutorOnce` untouched?

- **Option 2a (Recommended)**: **Cancel every response body, disable stale keep-alive reuse, and record the underlying error code.**
  - Always `await response.body?.cancel().catch(() => {})` before returning or following a redirect hop so Bun releases sockets immediately instead of leaking half-read streams (`oven-sh/bun#18488`).
  - Pass `keepalive: false` to `fetch()` (or force fresh connections on retry). **Critical constraint discovered empirically on Bun 1.4.5 loopback**: default `fetch()` sends `connection: keep-alive`, whereas `keepalive: false` omits the `connection` header. Because `.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts` (`'probe-source.ts and the audit dilutor check send identical header sets, neither browser-styled'`) asserts `expect(auditHeaders).toEqual(probeHeaders)` on the first attempt, `keepalive: false` must either be set in **both** `audit-core.ts` and `probe-source.ts` (via Fork 5's shared layer) or applied only on retry attempts (attempt > 1). Applying it in both via the shared layer is cleaner and eliminates the keep-alive race on attempt 1 too (`probe-source.ts` is a one-shot CLI, so keep-alive gives it nothing).
  - Extract `const code = (error as { code?: string; cause?: { code?: string } }).code ?? (error as { cause?: { code?: string } }).cause?.code` and record it in the evidence row (e.g. `reason: code ? \`connection_failure:${code}\` : 'connection_failure'` or an optional `error_code` field while keeping `reason: 'connection_failure'` so existing `row.reason === 'connection_failure'` assertions in `run-fixtures.ts` remain clean — formatting `connection_failure(ECONNRESET)` in the halt text).
  - *Cost*: Minor plumbing in `fetchDilutorOnce` and `DilutorEvidenceRow` (plus `probe-source.ts` if `keepalive: false` is shared); slightly more TCP/TLS handshakes when probing multiple paths on the same host (negligible for ~10–30 URLs and strictly safer against stale-socket resets).
- **Option 2b**: **Cancel response bodies and surface the error code, but keep default `connection: keep-alive` pooling.**
  - *Reason*: Zero header change; reuses TLS sessions for multi-URL same-host probes.
  - *Cost*: Leaves Bun's idle-close `ECONNRESET` race (`oven-sh/bun#45138`) active across a 15-minute `renderSites` run.
- **Option 2c**: **Leave `fetchDilutorOnce` unchanged; rely only on Fork 1 retries.**
  - *Reason*: Minimal diff.
  - *Cost*: Next time a host fails after retries, logs still show opaque `connection_failure` with no way to distinguish DNS failure, TLS error, refused port, or WAF TCP RST; uncancelled bodies continue holding sockets open.

### Fork 3 — Redundant probing and same-host concurrency (`probeDilutorUrls` and `render-sites.ts`)

**Question**: How far should we cut redundant external HTTP requests and same-host bursts (lock 3a and operator words: *"reducing the redundancy by removing redundant code"*)?

- **Option 3a (Recommended)**: **Enforce per-host concurrency = 1 inside `probeDilutorUrls` AND deduplicate URLs across targets within the `renderSites` pre-pass (keeping the per-site audit probe intact).**
  - Inside `probeDilutorUrls` (`audit-core.ts`): keep global concurrency `config.dilutor_liveness_concurrency ?? 4` across distinct hostnames, but serialize requests sharing the same `new URL(url).hostname` (a ~10-line per-host grouping in the worker loop; no new config knob). Directly prevents 4 parallel hits on `medicalboard.georgia.gov` / `dph.georgia.gov`.
  - In `renderSites` (`render-sites.ts`): pass a single-prepass in-memory `probeCache?: Map<string, Promise<DilutorEvidenceRow>>` (or `Map<string, DilutorEvidenceRow>`) through `AuditProbeOptions` to each target's `runNamedCheck('check-dilutor-liveness', handoff, { probeCache })` call. `checkDilutorLiveness` remains the single owner of manifest loading, attestations, outcome classification, and halt precedence (preserving `liveness-prepass` design C2: no second rows-returning export), while a 10-site network sharing URLs sends each distinct URL once in the pre-pass instead of up to 10 times.
  - *Cost*: Adds one optional in-memory field to `AuditProbeOptions`; keeps the per-site audit re-probing (so `dilutor-liveness-prepass.test.ts`'s `expect(hitsFor("/live")).toBe(2)` stays green and `liveness-prepass` design Q6 stands). Leaves a residual risk that a transient failure on site-9 during `runPerSite` can still halt late — now mitigated by Fork 1 + Fork 2 + per-host serialization.
- **Option 3b (Stronger lock-3a redundancy cut)**: **Per-host concurrency = 1 AND share the same single-run `probeCache` from the pre-pass into `runPerSite` during that `renderSites` invocation.**
  - *Reason*: Eliminates the entire duplicate second wave of HTTP requests inside one `renderSites` run (cutting external probes by 50% further) and makes it impossible for a site that passed pre-pass liveness minutes earlier to halt mid-build on a transient reset after 12 minutes of rendering. Standalone `runPerSite` / `check-dilutor-liveness.ts` passes no cache and still probes live.
  - *Cost*: Explicitly revises `liveness-prepass` design Q6 (*"the per-site audit still runs its own liveness check... Cost accepted: a second probe of every URL on every build"*) and requires updating `dilutor-liveness-prepass.test.ts` (`hitsFor("/challenge")` and `hitsFor("/live")` become `1` instead of `2`). Note: if a site's `dilutors.json` cannot mutate mid-`renderSites` (it does not), the audit still records full per-URL evidence rows in `deploy-readiness.json` from that same build's live observation.
- **Option 3c**: **Per-host concurrency = 1 inside `probeDilutorUrls` only; leave `render-sites.ts` untouched.**
  - *Reason*: Zero changes to `render-sites.ts` or `AuditProbeOptions` caching.
  - *Cost*: A 10-site network sharing a URL still sends 10 identical requests in the pre-pass and 10 more in per-site audits (20 hits to one gov host per build), preserving the exact request amplification that triggers rate limits and resets.

### Fork 4 — Shared probe layer under Lock 4a (`audit-core.ts` vs `probe-source.ts`)

**Question**: Should the transport hygiene and bounded transient retry live in one shared helper alongside `probe-request-headers.ts` (used by both `audit-core.ts` and `probe-source.ts`), or only inside `audit-core.ts`?

- **Option 4a (Recommended)**: **Extract one small shared probe-fetch module in `.claude/workspaces/seo/satellite-network/lib/` (extending or superseding `probe-request-headers.ts`) that owns headers, `keepalive: false`, timeout, error-code extraction, and bounded transient retry, imported by both `audit-core.ts` and `probe-source.ts`.**
  - *Reason*: Directly satisfies lock 4a (*"fix a recurring defect once, at the shared layer that owns the invariant"*) and lock 3a. This is the **third** time the two dilutor probes diverged or needed the same HTTP fix (`#313` UA identity, `#695` Accept header, now `#881` transient connection retry). Keeping `fetch` options and retry in one helper also structurally guarantees `dilutor-probe-identity.test.ts` header equality (including `keepalive: false`) instead of relying on two files staying in sync.
  - *Cost*: Touches `arch-discover-providers/scripts/probe-source.ts` and requires verifying `arch-discover-providers/test/probe-source.test.ts` (and ensuring `probe-source.ts` still reads the body for `<title>` while `audit-core.ts` cancels the body and follows redirects manually for hop/loop evidence).
- **Option 4b**: **Keep retry and socket cleanup strictly inside `audit-core.ts` (`fetchDilutorOnce`, `probeDilutorUrl`).**
  - *Reason*: Narrower diff; zero changes to `arch-discover-providers`.
  - *Cost*: Leaves `probe-source.ts` failing with `PROBE_TRANSPORT_FAILED` on the first `ECONNRESET` during sourcing (silently dropping valid gov citations), and forces `audit-core.ts` to avoid `keepalive: false` on attempt 1 so `dilutor-probe-identity.test.ts` does not break.

### Fork 5 — Outcome and remedy for persistent `connection_failure` / `timeout` (`dilutorOutcome`, `DILUTOR_LIVENESS_REMEDY`)

**Question**: If a URL still fails with `connection_failure` or `timeout` after all bounded retries, does it remain `dead` (`DILUTOR_LIVENESS_FAILED`), and how should the halt message guide remediation?

- **Option 5a (Recommended)**: **Keep persistent `connection_failure` and `timeout` as `dead` (`DILUTOR_LIVENESS_FAILED`), but include the socket error detail and qualify the remedy text so operators/agents check transient reachability before running irreversible `predeploy-dilutor-swap.ts`.**
  - *Reason*: Preserves the locked `dilutor-liveness` design (`issues/closed/satellite-deploy-truth/dilutor-liveness/dilutor-liveness/brief.md`, `## Done-criteria` 4) and `attested-dilutor-sources` invariant (`issues/closed/attested-dilutor-sources/attested-dilutor-sources/brief.md`, `## What`: *"never covers a dead URL"*). A URL that cannot complete a TCP/TLS/HTTP exchange across 3 spaced attempts over several seconds is not proven blocked by a bot wall — it may genuinely be down or defunct. Sharpening the halt text (naming e.g. `connection_failure:ECONNRESET` and noting that `predeploy-dilutor-swap.ts` withdraws permanently, so confirm a transport error is not a temporary outage before swapping) prevents hasty permanent withdrawals without weakening the gate.
  - *Cost*: If a gov host suffers a multi-minute outage or silently RSTs Bun's TLS fingerprint consistently (not just transiently), the operator still cannot attest it without a swap.
- **Option 5b**: **Classify persistent `ECONNRESET` / `timeout` as `unverified` (`DILUTOR_LIVENESS_UNVERIFIED`), leaving `ENOTFOUND` / `ECONNREFUSED` / 404 / 410 / 5xx as `dead`.**
  - *Reason*: Lets operators attest a live host whose firewall drops connections by TLS/JA3 fingerprint rather than returning 403/429.
  - *Cost*: Weakens the liveness gate — a dead host behind a blackholed IP (timeout) or broken load balancer (RST) can be attested live for `audit_evidence_ttl_days`; overturns `dilutor-liveness` criterion 4 and `run-fixtures.ts` (`'dilutor liveness connection failure...'`, `'dilutor liveness timeout...'`).
- **Option 5c**: **Keep `dead` and keep `DILUTOR_LIVENESS_REMEDY` unchanged.**
  - *Reason*: Zero doc/string churn.
  - *Cost*: On any real 10-second upstream hiccup that outlasts retries, the halt still instructs an autopilot agent to permanently withdraw a working authority source.

### Fork 6 — Adjacent transient status (`429 Too Many Requests`)

**Question**: Should `429` gain a bounded retry (respecting capped `Retry-After`) or stay non-retried `unverified`?

- **Option 6a (Recommended)**: **Leave `429` non-retried (`unverified`).**
  - *Reason*: `429` is out of `#881`'s scope, already routes to non-destructive `DILUTOR_LIVENESS_UNVERIFIED` (not permanent swap), is locked by `run-fixtures.ts` (`'dilutor liveness challenge and 4xx halt unverified naming each url'`), and per-host serialization + pre-pass dedup (Fork 3) already removes the main self-inflicted trigger for `429`.
  - *Cost*: A single transient `429` still halts `UNVERIFIED`.
- **Option 6b**: **Retry `429` once if `Retry-After` is absent or ≤ 5 s, then classify `unverified`.**
  - *Cost*: Expands scope beyond `#881`, adds `Retry-After` date/delta parsing, and risks slowing down genuinely rate-limited endpoints.

---

## Practitioner questions (running third-party HTTP liveness checks at scale)

1. **Are you causing the resets yourself?** Before adding retries, ask: how many concurrent requests hit the same hostname/CDN edge, how many times is the same URL re-probed in one run, and are idle keep-alive sockets being reused across multi-second gaps? (`lychee` separates global `max_concurrency` from `host_concurrency` specifically because concurrent probes to one domain trigger firewall `Connection reset by peer` — `https://lychee.cli.rs/`, read 2026-11-25.)
2. **What exact failure happened on the wire?** Never collapse `ECONNRESET`, `ECONNREFUSED`, `ENOTFOUND`, `ETIMEDOUT`, and `ERR_TLS_*` into one string. `curl` deliberately separates `ECONNREFUSED` (off by default unless `--retry-connrefused`) from mid-transfer transient errors (`https://curl.se/docs/manpage.html`, read 2026-11-25).
3. **Is the retry delay longer than the fault duration, and is it jittered?** Marc Brooker (*Timeouts, retries, and backoff with jitter*, Amazon Builders' Library, `https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/`, read 2026-11-25) and the Google SRE Book (*Handling Overload*, `https://sre.google/sre-book/handling-overload/`; *Addressing Cascading Failures*, `https://sre.google/sre-book/addressing-cascading-failures/`, read 2026-11-25) warn that fixed short retries synchronize workers and keep struggling servers wedged.
   - *Where practitioners disagree*: Brooker advocates **full jitter** `[0, base * 2^k]` for large distributed fleets to maximize spread; Daniel Stenberg (`curl`) uses deterministic `1s, 2s, 4s...` without jitter for single-client CLI transfers. For a low-concurrency CLI (`concurrency = 4`), **equal jitter** `[base/2, base]` reconciles both: it breaks synchronization without ever drawing a 5 ms sleep that recreates the `#881` bug.
4. **Is the request safe to retry?** RFC 9110 §9.2.2 (`https://datatracker.ietf.org/doc/html/rfc9110`, read 2026-11-25) defines `GET` as safe and idempotent — retrying a failed `GET` has no unintended server state mutation. (And RFC 9110 §10.2.3 defines `Retry-After` for `503`/`3xx`.)
5. **What is the worst-case wall-clock bound per dead URL and per redirect chain?** `fetchDilutorOnce` (`audit-core.ts`) creates `AbortSignal.timeout(timeoutMs)` *inside* the redirect loop, so 5 slow hops × 20 s = 100 s per attempt, and 3 timeout attempts = 60–300 s for one blackholed URL. Google SRE (*Addressing Cascading Failures*) emphasizes propagating a single deadline rather than multiplying timeouts across retries/hops.
6. **Are you cleaning up aborted/ignored response streams?** In Bun (`https://github.com/oven-sh/bun/issues/45138`, `#42212`, `#18488`, read 2026-11-25), unread `response.body` streams and reused keep-alive sockets against short-timeout load balancers (common on Akamai/Cloudflare/gov proxies) produce intermittent `ECONNRESET` errors even on healthy servers.
7. **Could the failure be TLS/ALPN or WAF fingerprinting rather than a brief glitch?** If spaced retries still fail on `*.georgia.gov` while `curl -L` succeeds, the captured `error.code` (Fork 2) will immediately show whether Bun's BoringSSL/HTTP client is getting deterministic RSTs (pointing to a fingerprinting or HTTP/2 issue, not a timing issue — `#881`'s own falsification test: *"Would disprove: repeated failures of the same URL with longer spacing between attempts"*).

---

## Lifetime pitfalls (what each option breaks or invites later)

| Choice | Immediate break / constraint | Long-term risk invited |
|---|---|---|
| **Only raising delay/attempts (1b/1c + 2c + 3c)** | Existing `attempts === 2` tests in `dilutor-liveness.test.ts` and `run-fixtures.ts` fail if attempts > 2; tests become slow (seconds per case) unless retry delay is injected via `AuditProbeOptions`. | Leaves Bun keep-alive races, uncancelled bodies, opaque `connection_failure`, and 20x duplicate same-host bursts intact — so the next slow gov host or WAF will trigger another "bump retries again" ticket (violating lock 5a). |
| **Adding `keepalive: false` only in `audit-core.ts` (2a without 4a)** | Immediately breaks `dilutor-probe-identity.test.ts` (`expect(auditHeaders).toEqual(probeHeaders)`) because Bun 1.4.5 omits `connection: keep-alive` when `keepalive: false`. | Silent header drift between `probe-source.ts` and `audit-core.ts` (repeating `#313` and `#695`). |
| **Full jitter `[0, delay]` instead of floor-bounded jitter (1a variant)** | Makes retry tests non-deterministic unless clock/delay is injected. | Can draw ~10 ms sleep in production, landing inside the same transient reset window and causing rare irreproducible build flakes. |
| **Sharing `probeCache` into `runPerSite` (3b)** | Breaks `dilutor-liveness-prepass.test.ts` (`hitsFor("/live") === 2` and `hitsFor("/challenge") === 2`) and overturns `liveness-prepass` Q6. | If someone later writes a disk cache or passes a stale cache across distinct commands, dead URLs could slip through. (Safe *only* if strictly in-memory inside one `renderSites` call, never persisted.) |
| **Retrying 20 s timeouts 3+ times without per-attempt/hop deadline (1c)** | `run-fixtures.ts` `/hang` case stays fast via `dilutorTimeoutMs: 250`, masking the production latency regression! | In production, a single blackholed URL stalls the pre-pass for 60+ s (or up to 300 s across 5 slow hops), making operators think `run-sites.ts` hung. |
| **Reclassifying `connection_failure`/`timeout` as `unverified` (5b)** | Breaks `dilutor-liveness` criterion 4 and `run-fixtures.ts` dead-reason tests. | Invites agents/operators to attest genuinely dead or blackholed URLs as live instead of swapping them, eroding the deploy gate's truth guarantee. |
| **Not testing real TCP reset (`ECONNRESET`) at the loopback boundary** | `run-fixtures.ts` currently only tests `ECONNREFUSED` (closed port) and `/hang` (timeout), never a mid-connection `ECONNRESET` that recovers on attempt 2 or 3. | A regression in error-code extraction or reset recovery would ship undetected. Deterministic proof (lock 6a): a `node:net` loopback server that calls `socket.destroy()` on the first N connections and forwards/serves HTTP 200 on attempt N+1. |

---

## Fork order and recommendations

Take forks in this order so each decision constrains the next cleanly:

1. **Fork 4 (Shared layer boundary) → 4a**: Put the low-level HTTP probe helper (headers, `keepalive: false`, body-cancel option, error-code extraction, bounded transient retry) in `.claude/workspaces/seo/satellite-network/lib/` so `audit-core.ts` and `probe-source.ts` share one transport contract. *Reason*: Lock 4a + structurally preserves `dilutor-probe-identity.test.ts` header parity. *Cost*: Small update to `probe-source.ts` and its test.
2. **Fork 2 (Transport hygiene + error visibility) → 2a**: Cancel `response.body` on every hop/response, set `keepalive: false` in the shared helper, and preserve `error.code` in evidence/halt text. *Reason*: Fixes the probe's own socket-leak and keep-alive race causes (lock 3a) and ends blindness on future transport halts. *Cost*: Minor evidence-row/formatting update.
3. **Fork 1 (Retry policy + test injection) → 1a**: 3 attempts (1 + 2 retries) with equal-jitter exponential backoff (`1000 ms` base → `[500, 1000] ms`, `[1000, 2000] ms`; keep `timeout` at 2 attempts or cap total wait) on transient failures, with `dilutorRetryDelayMs?: number` on `AuditProbeOptions` and exported default constants asserted in `dilutor-liveness.test.ts`. *Reason*: Matches real-world third-party transient reset windows (Brooker, Stenberg, `lychee`) while keeping tests fast and deterministic (locks 5a, 6a). *Cost*: Update 3–4 existing `attempts === 2` test expectations and `check-dilutor-liveness.md` wording.
4. **Fork 3 (Same-host bursts + duplicate probes) → 3a (or 3b if operator/A wants the fuller lock-3a cut)**:
   - Minimum recommended (**3a**): per-host concurrency = 1 in `probeDilutorUrls` + single-prepass URL dedup via `probeCache` in `renderSites` (preserves `liveness-prepass` Q6 and its 2-hit tests while cutting pre-pass duplicate hits up to 10x and eliminating same-host bursts).
   - Alternative worth explicit decision (**3b**): share that same in-memory `probeCache` from pre-pass into `runPerSite` during one `renderSites` call, eliminating the second full probe wave and mid-build transient halts altogether (revises `liveness-prepass` Q6 and updates two hit-count assertions in `dilutor-liveness-prepass.test.ts`).
5. **Fork 5 (Outcome & remedy) → 5a**: Keep persistent `connection_failure`/`timeout` as `dead` (`DILUTOR_LIVENESS_FAILED`), surface the error code in the halt line, and clarify in `DILUTOR_LIVENESS_REMEDY` (or transport-failure wording) that `predeploy-dilutor-swap.ts` withdraws permanently so check transient reachability first. *Reason*: Preserves deploy-gate strictness without baiting unnecessary permanent withdrawals. *Cost*: One wording adjustment + doc test check.
6. **Fork 6 (`429`) → 6a**: Leave `429` unchanged (`unverified`, no retry). *Reason*: Out of scope for `#881`, already non-destructive, and mitigated upstream by Fork 3. *Cost*: None.
