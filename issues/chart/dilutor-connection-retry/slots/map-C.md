# Map C: dilutor-connection-retry

## Verification

The report reproduces against main by reading the code, no live calls:

- `audit-core.ts` `DILUTOR_MAX_ATTEMPTS = 2`, `DILUTOR_RETRY_DELAY_MS = 50`; `probeDilutorUrl` sleeps 50 ms between attempts, so both attempts land inside any outage longer than 50 ms. Confirmed.
- `fetchDilutorOnce` maps every fetch error that is not `TimeoutError` to `connection_failure` and discards the error object entirely. Confirmed. On this machine the errors carry errno codes: a refused connection throws `TypeError` with `code: ECONNREFUSED`, a mid-connection reset `code: ECONNRESET` (verified 2026-11-25 with `net.Server` loopback cases). The evidence is available and currently thrown away.
- `dilutorOutcome` sends every non-response kind, including `connection_failure` and `timeout`, to `dead`. Confirmed.
- `DILUTOR_LIVENESS_REMEDY` names only `predeploy-dilutor-swap.ts` for a dead row, and that script's withdrawal is permanent network-wide (`predeploy-dilutor-swap.ts` header, runbook.md line 47). Confirmed. A false dead invites a destructive repair of a working source.
- Frequency claim matches the shape: two probes per URL per build (pre-pass plus per-site audit, `render-sites.ts` pre-pass loop and `runPerSiteStrict`), so the exposure per build is twice what one probe would be.

## Where the report is wrong or thin

- W1 (factual error, suspected cause): "the pre-pass probes with concurrency 4 while the build starts." The pre-pass loops sites serially and completes before any build write (`render-sites.ts` `for (const siteId of targets)` before the assignment and render loop). Nothing overlaps the build. Concurrency 4 applies only across distinct URLs inside one site's probe, and one host sees at most its own cited URLs, not 4. The resets are the host's (or its WAF's), not self-inflicted load.
- W2 (wrong inference): the filing compares the probe to "a plain `curl -L`." The probe deliberately does not send curl's identity: `probe-request-headers.ts` sends only an `accept` header and keeps Bun's default `User-Agent: Bun/x` (liveness-agreement lock, `issues/chart/dilutor-liveness/forks/liveness-agreement.md` Taken Q1, which probes showed Chrome-UAs get challenged on .gov hosts). Curl succeeding is weak evidence of anything except that the host recovered or answers selectively. This also closes the "change the UA" option before it is raised: locked, for cause.
- W3 (unstated): the report never separates "the host briefly reset connections" from "the WAF intermittently resets our probe's fingerprint." Both are consistent with the evidence. They have different fixes, and the fork structure below handles both because the fix for each is partly the other one's mitigation.
- Correct and important: plan D3 (issues/closed/satellite-deploy-truth/dilutor-liveness/dilutor-liveness/plan.md) states "Up to 2 attempts per URL ... 50 ms between attempts" with no reason and no source. The 50 ms is arbitrary, and the intake's own evidence (curl recovering in seconds) shows it cannot span the failure kind it retries.

## Load-bearing facts

- K1. The same failure kind was classified `unverified` in one place and `dead` in another from the start: 401/403/429 are `unverified` because "a 403 does not show the page is live" (design verbatim, dilutor-liveness leaf) — yet a connection failure, which shows even less (no HTTP exchange happened at all), reads `dead`. The taxonomy contradicts its own epistemics. `dead` is the one outcome that is never attestable and routes to permanent withdrawal.
- K2. Asymmetry of cost. A false dead halts all 10 sites before any render and invites a permanent network-wide withdrawal plus re-weaving of citing pages (liveness-agreement rebuttal C D1/D2: about 65 pages in one intake). A false live costs a dead link on a live site, later repaired through the normal dilutor-update machinery (update cycles, `dilutor_refresh` ideas). The gate's errors are not symmetric; the taxonomy should err toward unverified, which is the human-checkable lane.
- K3. The attestation lane already exists, is TTL-bound (14 days default) and is exactly the non-destructive remedy for "the probe cannot verify what a human can" (attested-dilutor-sources leaf, design item 4). Reclassifying transport failures into `unverified` requires no new outcome value, no schema change, no new script.
- K4. Prior locks that bind: no browser UA spoofing (orchestrator Browser Access, carried in liveness-agreement); unverified/challenge stay terminal halts (Q4); retry bounded to "one retry before a halt" was the 2026-10-18 wording — "one retry" is a count, not a spacing, so spacing is undecided territory, free to decide.
- K5. Probe redundancy: every URL is probed twice per build (pre-pass, then per-site audit; pre-pass test criterion 3 asserts `hitsFor("/live") === 2`). Doubling probes doubles both false-halt exposure and bot-signature traffic to hosts that may rate-limit.
- K6. Test infrastructure precedent: `AuditProbeOptions.dilutorTimeoutMs` is already an injectable probe bound used by fixtures (satellite-test-waits), and `runNamedCheck` accepts `opts` as its third parameter — but `render-sites.ts` passes no `opts` in the pre-pass call, so injected timing currently cannot reach pre-pass tests.
- K7. Socket-level verification on this machine (2026-11-25): a `net.Server` that destroys accepted sockets reproduces `ECONNRESET` deterministically, and a server that drops the first two connections then answers the third yields `attempt 3: 200` — a deterministic, loopback, real-boundary fixture for "brief reset then recovery" exists and costs milliseconds.

## Outside sources (read 2026-11-25)

- S1. AWS Builders' Library, "Timeouts, retries, and backoff with jitter" (https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/, HTTP 200 read 2026-11-25): retries belong with exponential backoff and jitter; read-only APIs are typically idempotent and safe to retry; HTTP server errors (5xx) may succeed on retry, client errors won't. Worth hearing: Marc Brooker's group writes from operating the largest retry-heavy control planes in the industry. Where it diverges from our case: it writes for service owners with many clients retrying simultaneously — jitter exists to decorrelate thundering herds. This system is one client probing third-party hosts serially per site; there is no herd, so jitter is unnecessary machinery. Token-bucket retry limiting is likewise for fleets, not one probe.
- S2. curl manpage (https://curl.se/docs/manpage.html, HTTP 200 read 2026-11-25): `--retry` waits 1 second before the first retry and doubles each time; transient means timeout, 408, 429, 500, 502, 503, 504, 522, 524. Notably curl does not retry connection-refused without `--retry-connrefused` — curl's conservative default treats conn-refused as likely-permanent (wrong port). Where it diverges: these URLs were proven live at sourcing, so a connection failure is known-transient in a way curl cannot assume; the intake evidence (recovery in seconds) supports retrying it here. The 1 s starting delay is the empirical floor that matters: curl's authors picked the smallest spacing that outlives typical transient failures.
- S3. RFC 9110 section 15.6/10.2 (https://www.rfc-editor.org/rfc/rfc9110.html, HTTP 200 read 2026-11-25): `Retry-After` exists for 429 and 503. 429 is already unverified-not-retried, correct; no current case reads Retry-After. Marginal value here; noted for completeness, not recommended as machinery.
- S4. The strongest empirical evidence is in the intake itself: same machine, seconds later, 200 in 1.7 s and 5.4 s. The recovery window of the observed failure kind is seconds. Any retry spacing under ~1 s is decoration.

## Practitioner questions

Questions someone who has run HTTP liveness checks against third-party hosts at scale would ask before touching constants:

- Q1. What is the recovery-time distribution of the failure kind being retried? Spacing must match it; 50 ms matches no real outage and merely re-rolls network noise.
- Q2. Is the request safe to retry? GET with no side effects: yes, always (S1). This question is settled; the interesting ones are below.
- Q3. Does the taxonomy distinguish "content verified gone" from "nothing was observed"? Only 404/410 and redirect defects verify gone. A TCP reset is an absence of evidence classified as evidence of absence — the core defect.
- Q4. What will the operator actually do when this halts? The remedy text is the real interface. Today the only dead remedy is permanent withdrawal, so every classification error is compounding, not just expensive.
- Q5. What does a retry cost when the host is genuinely down? `attempts × timeout × sites`, serially, at build start. With 20 s timeouts and 3 attempts a hung host costs ~60 s per URL before the halt it was going to cause anyway. Bounded and acceptable, but it caps how generous attempts can be.
- Q6. Where else does the same probe fire in one build? (K5.) Probing twice doubles both exposure and fingerprint traffic.
- Q7. Whose network is it? Single vantage point: a reset can be the host, the host's WAF, the path, or the local egress. A single-vantage probe can never say which, which is the deep reason transport failure can never honestly read `dead`.
- Q8. How do you prove the timing deterministically without a flaky wall-clock test? (fork F6 — the fixture exists, K7.)
- Q9. Will retrying make the WAF problem worse? Rapid-fire retries look more bot-like, not less. Spaced, few retries are below any sane rate threshold; 2 requests in 100 ms from one client is a fingerprint accelerant.
- Q10. What happens on the next flaky host after this fix — will the evidence say why? Today the socket error is discarded, so every future incident starts from zero evidence.

## Forks

### F1 — What transport failure means: the taxonomy fix (take first)

(a, recommended) After retries exhaust, classify `connection_failure` and `timeout` as `unverified`, not `dead`. `dead` keeps only what verifies death: final 404/410, other non-2xx statuses, persistent 5xx, redirect loop, hop limit, invalid location. No new outcome value; the attestation lane (K3) absorbs these rows unchanged. Remedy text and the two docs (subroutine `check-dilutor-liveness.md`, runbook.md line 49, kit `quickref.md`) are reworded so the operator hears: open the page; if it loads, attest; if it is gone, swap.
Reason: this is the earliest point that makes the false state impossible (signpost 3a). It is also the taxonomy's own logic applied consistently (K1) and matches the cost asymmetry (K2). A genuinely dead host (expired domain, permanent outage) still halts — as unverified — and the operator's eyes, which the attestation contract already requires, make the final call; if the page is gone the operator runs the same swap they would have run anyway. Cost: one extra human step for genuinely dead hosts, and `DILUTOR_LIVENESS_FAILED` becomes rare enough that its remedy text needs to stay accurate in docs. Risk owned: an attest-happy operator could attest a dead page — mitigated by the written contract ("after you open the page yourself and see it live", runbook.md line 49) and by the TTL expiring every row.
(b) Keep `dead`, rely on retry spacing (F2) plus manual rerun. Cost: the persistent-fingerprint case (W3) still false-deads and still invites permanent withdrawal of working sources; the 2-of-5-builds failure mode returns in a milder form forever. The remedy mismatch (Q4) survives.
(c) Extend attestation to cover dead rows. Rejected by the attested-dilutor-sources design for cause ("a made-up path on the host answers the same challenge" class of problem: dead must stay never-covered or the gate means nothing). Do not reopen.

### F2 — Retry spacing and count

(a, recommended) Bounded retry with exponential spacing starting at ~1 s: 3 attempts, delays of order 1 s then 2 s, as module constants beside `DILUTOR_MAX_ATTEMPTS`, injectable through `AuditProbeOptions` mirroring `dilutorTimeoutMs` (K6). No jitter (S1's reason for jitter does not apply to one client). Reason: signpost 5a explicitly licenses a bounded retry matched to a transient outside failure kind; the observed recovery window is seconds (S4); 1 s starting delay is curl's empirical floor (S2). Cost: a genuinely failing URL costs ~3 s extra per build; a hung URL up to ~63 s worst case once, before a halt that was coming anyway. Happy path unchanged: zero.
(b) Delete the retry entirely — single attempt, let F1's reclassification plus attestation carry transients. Purest removal reading of 3a. Cost: every brief blip still halts the whole build and costs an operator round (open page, attest, rerun) — the report's expected behavior ("a connection failure that clears within seconds does not halt the build") is not met. Rejected on the report's own terms.
(c) Keep the count, raise the delay to something still sub-second (250–500 ms). Rejected: still inside the observed failure window (S4); it is a wait raise in the sense 5a forbids, tuning a number that cannot do the job.

### F3 — Which kinds retry

(a, recommended) Keep all three current kinds (timeout, connection_failure, final 5xx) under one uniform policy. Simplest rule, matches curl's transient set minus 4xx (S2). The timeout retry is expensive when it fails (Q5) but cheap to keep and uniform.
(b) Stop retrying timeouts: a host that hung for 20 s rarely recovers in 2 s, and the retry costs another 20 s. Defensible; the cost asymmetry is real. Slightly less simple; either is defensible, I marginally prefer (a) for uniformity and because hang-then-recover does occur with WAF tarpits.
(c) Honor `Retry-After` on 503. Rejected: new parsing machinery for a header government hosts sending connection resets do not send; YAGNI (S3).

### F4 — Evidence: capture the socket error

(a, recommended) Record the final attempt's error code/message (e.g. `ECONNRESET`) on the evidence row, falling back to `error.name` when no `code` exists. Cost: one optional field; exact-row equality assertions in `dilutor-liveness.test.ts` and `run-fixtures.ts` cases get one more key. Reason: Q10 — the intake itself lists "the actual socket error, because the probe discards it" as missing evidence; classification tuning over the work's lifetime needs errno distributions (resets vs refused vs DNS vs TLS point at different causes). This is diagnostic evidence, not a check.
(b) Leave reason-only. Saves the field; guarantees the next incident is as opaque as this one.

### F5 — The double probe (K5)

(a, recommended) Keep both probes; do not couple them. The audit is the evidence owner and can run standalone; feeding pre-pass rows into the audit would couple render orchestration into the audit's evidence chain and pass stale-by-minutes observations as fresh ones. With F1 and F2 landed, the exposure doubling stops mattering because transient resets stop halting.
(b) Have the per-site audit reuse pre-pass evidence within one build. Halves exposure and hostile-fingerprint traffic. Cost: cross-skill coupling, a staleness contract, and a new input the audit must trust — machinery that violates one-home-per-fact for evidence the audit owns. Rejected.
(c) Delete the pre-pass. Rejected: it exists for cause — liveness-prepass brief cites #624, batch discovery of every blocked URL in one halt instead of one repair-and-rerun round per site. The report does not dispute that value.

### F6 — Proof of the recovery window, deterministically (signpost 6a)

(a, recommended) Loopback `net.Server` fixture that destroys sockets for the first N connections then answers 200 (verified working, K7): the retry-recovers case asserts live after N+1 attempts with real resets at the real fetch boundary. Injected retry delays (F2a) keep the suite fast; timing itself is bounded by a generous elapsed assertion (orders of magnitude, same pattern as the existing `/hang` case, `run-fixtures.ts` timeout case), never an exact wall-clock equality. The injected bound must reach the pre-pass path too — `render-sites.ts` currently passes no `opts` (K6), so the pre-pass test cannot exercise retry timing without a small thread-through. No live outside host, no flake shape.
(b) Wall-clock assertions against real delays only. Flaky by construction on a loaded CI host; violates the operator's "No flaky tests."
(c) Fixture proves recovery but nothing proves spacing. Then a typo of 50 ms for 1000 ms passes the suite and the defect silently returns — the exact regression this leaf exists to prevent.

### F7 — Frames rejected before they start

- Demoting liveness from a hard gate to a warning: contradicts the skill's no-soft-failure contract (liveness-agreement carries, SKILL.md) and reopens the settled gate question. Not a fork.
- Configurable retry counts/delays: configuration surface with no operator who knows the answer better than the evidence; constants tuned by evidence, like `DILUTOR_TIMEOUT_MS`. Not a fork.
- UA or header changes: locked for cause (W2). Not a fork.
- Jitter: S1's thundering-herd reason does not apply to one client. Not a fork.
- Content validation of 200s (soft-block detection): rejected in liveness-agreement Q3, standing dissent noted, unrelated to this defect. Out of scope.

## Recommended shape, assembled

F1a + F2a + F3a + F4a + F5a + F6a. Take F1 first — it is the removal-shaped fix at the earliest point and rewrites the meaning of the failure rather than armoring against it; F2 lands with it because reclassification alone still halts the build on the 2-of-5 transient case, and the report's expected behavior requires the retry to span the outage. Total new machinery: two constants, one injectable option, one evidence field, one net.Server fixture. Total removed: nothing removed from code, but the destructive-remedy mismatch and the 50 ms pseudo-retry are gone in effect. The interaction to watch in review: with F1a landed, `DILUTOR_LIVENESS_FAILED` shrinks to verified-death cases, so the remedy string inside `DILUTOR_LIVENESS_REMEDY` and both docs must be reworded in the same leaf or the operator-facing contract contradicts itself.

## Pitfalls over the work's lifetime

- P1. Attestation is operator-trusted, not probed. If transport failures reclassify to unverified, the volume of attestation-eligible rows grows; the human gate ("open the page yourself") is the only control, and it is documented, not enforced. A sloppy operator attests dead pages; the TTL bounds the damage to 14 days per row. Accepted consciously — the alternative is the current false-dead rate.
- P2. A persistently probe-hostile host (the W3 fingerprint case) costs re-attestation every TTL window. That is correct signal — the probe genuinely cannot see that page — but if one network accumulates several such hosts the operator burden becomes the next report. Watch for it; do not pre-solve it (browser path stays rejected).
- P3. Retry traffic against rate-limiting hosts: spaced retries of at most 3 requests over ~3 s are below any sane threshold, but if a host 429s, the probe correctly does not retry (429 is unverified, not retryable). Keep it that way — retrying 429 would feed the loop.
- P4. Worst-case serial cost: a network with several hung hosts pays `attempts × timeout` per URL serially per site at build start. Bounded, rare, and self-limiting because the build then halts; do not add a global deadline "optimization" unless it bites.
- P5. Test-shape churn: exact-row equality assertions mean every evidence-field addition breaks tests mechanically. Fine — but the leaf should update assertions rather than loosen them into shapelessness.
- P6. The injected-options thread-through into the pre-pass (K6) is the one place this leaf touches `render-sites.ts`; keep it to the opts parameter. Anything more re-opens the F5 coupling question.
- P7. Do not let the fix drift into "retry until live" sentiment: the bound is the feature. 5a's clarification licenses exactly this bounded shape and no more.
