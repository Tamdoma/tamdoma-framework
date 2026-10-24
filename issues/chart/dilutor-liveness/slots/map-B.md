# Territory map B: dilutor liveness

Independent inspection on 2026-10-21. No other slot map was read. Only this return file was written.

## Findings

- **F1: The clients differ at an explicit browser impersonation.** `test-audit-satellite-network/scripts/audit-core.ts` sets `DILUTOR_USER_AGENT` to Chrome/126 and supplies it on every manually followed redirect. `arch-discover-providers/scripts/probe-source.ts` calls Bun fetch without custom headers. Both use 20-second request timeouts. The audit additionally limits redirect hops to five and retries transport failures and final 5xx once. These differences are real. UA causality remains an intake observation, not independently proven here because I did not repeat the forbidden spoofed request.
- **F2: All four sources are currently reachable through sourcing.** I ran `bun .claude/skills/arch-discover-providers/scripts/probe-source.ts --url <URL>` separately for each intake URL on 2026-10-21. Every command exited 0 and returned HTTP 200, with unchanged final URL and these titles:
  - `https://dos.ny.gov/medspas`: `Med Spa Services: What You Need to Know | Department of State`.
  - `https://dos.ny.gov/news/new-york-department-state-issues-warning-consumers-after-investigations-med-spa-service`: `New York Department of State Issues Warning to Consumers after Investigations of Med Spa Service Providers | Department of State`.
  - `https://www.cdc.gov/physical-activity-basics/benefits/index.html`: `Benefits of Physical Activity | Physical Activity Basics | CDC`.
  - `https://www.cdc.gov/physical-activity-basics/guidelines/adults.html`: `Adult Activity: An Overview | Physical Activity Basics | CDC`.
- **F3: A successful probe command is not source acceptance.** `probe-source.ts` emits statuses including 404 and exits 0 whenever fetch completes. `build-pools.ts` `citationRejection` subsequently requires 2xx, a nonempty title, and no configured bot/error title tokens. The audit accepts any 2xx lacking `cf-mitigated: challenge`, without reading the title. Therefore full acceptance parity is broader than removing the UA.
- **F4: Historical artifacts cannot substitute for a current probe.** The observation `probe` has status, final URL, fetched title, and date. `build-pools.ts` emits `citations.json` using URL, fetched title, publisher, source URL, and observation date, omitting the probe object. `arch-plan-satellite-network/scripts/link-allocator.ts` narrows frozen citations to URL/title and writes dilutors with `source: fresh` and `verified_at: now`. That timestamp is allocation time in this path, not evidence of a fresh HTTP request.
- **F5: The failure is on the real build path.** `dev-render-satellite/scripts/run-sites.ts` invokes `renderSites`; `render-sites.ts` invokes `runPerSite` after rendering and recording the build. An audit halt records `AUDIT_FAILED` and stops the site loop. `checkDilutorLiveness` deduplicates URLs within one site, retains citing slugs, and raises `DILUTOR_LIVENESS_UNVERIFIED` for challenges/401/403/429. It already distinguishes blocked from dead, although both block deployment.

## Material forks

### D1: Correct client identity or redesign verification transport?

**Pick:** Remove the audit's fabricated UA and use the same honest Bun identity as sourcing, retaining manual redirects, timeout, retry, classification, and evidence. This removes the identified request mismatch at low implementation cost and directly addresses all four currently reachable examples (F1–F2). Verify with a local server that rejects browser impersonation and accepts the sourcing client's identity, then compare fresh live results from the same runtime/network. Do not claim universal parity from those four hosts.

**Reject:** Rotating Chrome versions, adding browser headers, host allowlists, or changing 403/challenge into success. These preserve impersonation or accept unverifiable content. `.claude/workflow/orchestrator.md`, **Browser Access**, explicitly forbids UA spoofing and requires browser-connector escalation when plain HTTP is blocked.

**Separate cost decision:** Real blocking after honest HTTP requires the approved browser connector, not another HTTP disguise. Automatic browser escalation introduces Chrome/blepsis dependencies, serialized operations, new failure evidence, and fixture changes. The inspected shared connector's **Runtime shape**, **Prerequisites**, and **Response shapes** describe those dependencies and error codes. Choose this larger route only if the destination includes passing genuinely browser-verifiable sources that remain blocked with honest HTTP. Do not present a UA-only patch as satisfying that stronger promise.

### D2: Preserve a liveness check or unify source acceptance?

**Pick:** Keep this repair focused on request identity and preserve existing challenge failures. Explicitly define agreement as the reported client mismatch, not identical acceptance for all HTML. Cost is a small fix and regression coverage. F3 is an existing semantic gap, not evidence that these four real pages need a new title policy.

**Reject:** Calling the sourcing CLI and trusting exit 0, because 404 also exits 0. Reject copying `citationRejection` into the audit as part of this repair because it adds an independent policy copy and changes the established title-free fixture contract. If full acceptance parity is required, extract one shared acceptance function and deliberately update both consumers and fixtures. That larger scope must include empty titles and 200 bot/error pages, rather than quietly claiming parity from HTTP status alone.

### D3: Reprobe now or reuse recorded success?

**Pick:** Keep fresh audit requests and existing evidence fields. This detects sources that disappeared since sourcing and needs no artifact schema migration. Cost is current network latency, already incurred today.

**Reject:** Passing from `verified_at`, recorded title, or an old sourcing 200. F4 shows those fields do not establish present reachability. Adding a persistent cache or cross-site cache introduces expiry and invalidation decisions without fixing client identity.

## Questions and lifetime pitfalls

- **Q1:** Does “agrees” mean resolving the four reported honest-client successes, or automatic browser verification after honest HTTP remains blocked? D1 separates the implementation costs. My pick is the former for the first leaf, with the stronger browser requirement explicitly resolved before calling the whole destination complete.
- **Q2:** Must audit acceptance match `citationRejection`, or only its transport identity? F3 makes this an observable product distinction. My pick is D2's narrow repair, without weakening existing challenge detection.
- **Q3:** Is the expected behavior limited to a common Bun runtime and network? Different egress or later bot-policy changes can produce different responses despite identical headers. Intake itself leaves IP reputation untested. Do not guarantee host-independent equivalence.
- **R1:** Browser integration cannot reuse the HTTP worker pool unchanged. `write-network-link-plan/subroutines/connectors/blepsis-verify.md`, **Procedure**, requires serialization per Chrome instance, one retry only for `websocket_dropped`/`connection_refused`, no retry for `action_failed`, and rejection of network 4xx/5xx. Shared connector availability does not mean a challenged page was verified.
- **R2:** Replacing manual redirects with fetch defaults discards current loop, malformed-location, and hop-limit evidence. Preserve those behaviors for an identity fix.
- **R3:** Fixture success is weaker than the regression. `test/dilutor-liveness-stub.ts` answers non-loopback URLs with generic 200 bodies and cannot detect this identity mismatch. Existing `dilutor-liveness.test.ts` exercises manifest allocation/swaps, deduplication, redirects, challenge and status outcomes, but does not assert honest headers. Add that functional boundary case and run the existing liveness tests. Keep live probes as dated corroboration, not internet-dependent test assertions.

Recommendation: one small identity-fix leaf is supported by inspected code and all four current sourcing probes. Browser escalation and full content-acceptance parity are explicit forks, not proven necessary by the current reproduction.
