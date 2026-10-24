# Territory map C: dilutor-liveness (#313)

Slot C, blind. Destination: audit liveness agrees with the sourcing probe for the same URLs, so live government sources behind 403 or bot challenges are not failed as dead.

## Grounding

- G1 Inspected `audit-core.ts` dilutor block (`DILUTOR_USER_AGENT`, `fetchDilutorOnce`, `dilutorOutcome`, `probeDilutorUrl`, `checkDilutorLiveness`), `probe-source.ts` (full, 46 lines), `build-pools.ts` `citationRejection` plus its `citations.json` mapping, orchestrator section `## Browser Access`, `blepsis-verify.md`, fixture server and dilutor cases in `run-fixtures.ts`, `run-sites.ts` header/CLI surface, `write-network-link-plan` dilutors schema and SKILL lines on `dilutors.json`.
- G2 Probe run 2026-10-21 from this machine, `curl` fake-Chrome UA vs default UA vs `bun probe-source.ts --url` on `https://dos.ny.gov/medspas` and `https://www.cdc.gov/physical-activity-basics/benefits/index.html`: fake Chrome 403 on both, default curl 200 on both, probe-source 200 with real titles on both. Intake reproduced exactly.
- G3 Probe run 2026-10-21, `bun -e` fetch matrix (manual redirects, same code path shape as `fetchDilutorOnce`) over both URLs and four UAs: Bun default 200/200, fake Chrome 403 with `cf-mitigated: challenge` (dos.ny.gov, Cloudflare) and 403 with no cf header (cdc.gov, `server: AkamaiGHost`), `tamdoma-audit/1.0.0` 200 on dos but 403 on cdc, `curl/8.0` 200/200. Repeated 3x on cdc: `tamdoma-audit/1.0.0` 403 every time, `TamdomaAudit/1.0 (+https://example.invalid/audit)` 200 every time, no-UA and explicit `Bun/1.3.0` 200 every time.
- G4 Probe run 2026-10-21, `bun fetch https://httpbin.org/headers`: Bun sends `User-Agent: Bun/1.4.3`, `Accept: */*`. The sourcing probe's identity is the runtime version string, so it changes on Bun upgrades.
- G5 Outside-source search 2026-10-21: fetched Cloudflare challenge docs URLs (HTTP 200, no extractable `cf-mitigated` text via grep) and Bun docs (308). Nothing stronger than G2-G4 came out of it, so bot-scoring internals (TLS fingerprint, IP reputation, header order) below are marked model knowledge.
- G6 Model knowledge: Cloudflare and Akamai bot scoring weighs more than the UA string (TLS/JA3 fingerprint, IP ASN and reputation, header completeness and order, request rate). G3 shows the UA string alone flips the verdict on these two hosts from this IP today. It does not prove the UA string is the only variable on other hosts, IPs, or dates. A 403 to the Bun UA from a datacenter IP would not contradict G3.

## Territory facts

- T1 The two probes differ in more than the UA. `probe-source.ts` does one default `fetch` (auto-follow redirects, Bun default UA, 20s timeout), reads the body, extracts `<title>` by regex, and prints status, final URL, title, date. It never rejects anything itself. Rejection lives in `build-pools.ts` `citationRejection`: non-2xx, title containing a bot-check token (`attention required`, `just a moment`, `verify you are human`, `checking your browser`), title containing an error token (`access denied`, `forbidden`, `not found`, `page not found`, `403`, `404`), or empty title.
- T2 The audit probe sends only the fake Chrome UA header, follows redirects by hand (max 5 hops, loop detection), retries once only on timeout, connection failure, or 5xx, detects challenges only from the `cf-mitigated` header (`DILUTOR_CHALLENGE_DETECTION` declares this limit), and never reads the body. Any 2xx is `live`, including a 200 bot-check page served without the cf header. 401/403/429 map to `unverified`, challenge to `challenge`, and both halt `DILUTOR_LIVENESS_UNVERIFIED`. Operationally `unverified` and `dead` differ only in halt code. Neither has a documented next action, a bypass, or an escalation path inside the audit.
- T3 The audit runs per site from `run-sites.ts` during network-build, probing every distinct URL in that site's `04-content/dilutors.json` (concurrency from `dilutor_liveness_concurrency`, default 4). The same government URL cited by 10 sites is probed 10 times per network-build, once per site audit. One non-live URL fails the whole site.
- T4 The sourcing record does not reach the audit. `build-pools.ts` writes `citations.json` with `title` copied from `probe.fetched_title` and `observed_at`, and drops `http_status` and `final_url`. `dilutors.json` entries carry only `url`, `title`, `source`, `verified_at`. So the audit cannot compare against the recorded probe result without a schema change running through build-pools, citations, link allocation, and dilutors, and existing consumer artifacts (apollo-house, pinned at framework 4003e4b6c per intake) would still lack the fields.
- T5 Not every dilutor passed the HTTP sourcing probe. `write-network-link-plan` also verifies fresh candidates through a real browser via `blepsis-verify.md` (navigate, `document.title`, network status; 4xx/5xx fails that candidate), and those land in the same `dilutors.json` with a `source` field the audit ignores. For that population the audit HTTP probe is the first HTTP test they ever face, so "agree with the sourcing probe" covers only pool-sourced dilutors.
- T6 Orchestrator section `## Browser Access` forbids UA-spoofed fetches for framework work, requires honest client identity for plain HTTP, and says blocked plain HTTP escalates to `connectors/browser-automation`. The audit's fake Chrome UA violates the rule as written, and the audit has no escalation. Precedent inside `audit-core.ts`: the contrast check already shells out to the `blepsis` CLI (`extract_text_style_evidence`), and the handoff already supports recorded-evidence inputs (`lighthouse_recorded_output`, `contrast_recorded_output`, `exiftool_recorded_output`).
- T7 The fixture server in `run-fixtures.ts` ignores the UA entirely. Its `/challenge` route returns 200 with `cf-mitigated: challenge` (real Cloudflare returned 403 with the header in G3). No existing fixture can catch a UA regression or distinguish Cloudflare-shaped from Akamai-shaped blocks.
- T8 429 is not retryable in `dilutorRetryable` and `Retry-After` is not read. A rate limit the audit itself induces (T3) is terminal for that run.

## Forks

### F1 Request identity of the audit probe

Options: O1 delete the UA header so Bun's default goes out, exactly matching `probe-source.ts`. O2 give both probes one explicit honest named UA. O3 keep a browser UA and complete the browser header set.

Pick O1. G2 and G3 prove it makes both named URLs agree today, it is honest (the client is Bun), and it unblocks existing consumer artifacts with zero artifact or schema change (T4). Cost: the identity is unbranded and version-shaped (`Bun/1.4.3`, G4), so a Bun upgrade can flip bot verdicts, and hosts that block the Bun UA will now fail audit too. That second cost is partly a feature for pool-sourced URLs, because sourcing would have dropped them earlier and cheaper. It is a real cost for browser-sourced dilutors (T5).

Reject O2. G3 shows a plausible honest string (`tamdoma-audit/1.0.0`) gets 403 from cdc.gov while a different honest syntax gets 200. Bot filters judge UA strings arbitrarily, so inventing a new one re-rolls the dice on every host, and applying it to `probe-source.ts` as agreement requires would invalidate the track record behind existing pools. Reject O3. It violates `## Browser Access` (T6), needs client-hint and header-order maintenance forever, and model knowledge G6 says the TLS fingerprint stays Bun's, so it can still lose.

### F2 One shared probe or two copies

Options: O1 extract one probe core (request plus classification) under `_shared`, used by the `probe-source.ts` CLI and the audit. O2 change only the audit copy.

Pick O1 if the leaf can carry cross-skill test changes, O2 as the minimum unblock. Drift between two independent probes is the root cause class here (#184 added the audit probe separately), and `audit-core.ts` already imports across skills and from `_shared/libraries`, so the coupling pattern exists. Cost of O1: redirect and retry semantics must unify, which changes `probe-source.ts` behavior on deep chains and loops and forces re-running `arch-discover-providers` tests and fixtures. Cost of O2: the next editor can reintroduce exactly this bug, and only a fixture (F6) stands in the way.

### F3 Acceptance semantics: status only, or also title

Options: O1 audit stays status-and-cf-header only. O2 audit reads the body, extracts the title the same way, and applies the same bot-check and error-page rejection as `citationRejection`. O3 audit compares the fetched title against the `title` recorded in `dilutors.json` and fails on mismatch.

Pick O2, with fetched title recorded in the evidence rows. Agreement with sourcing is the destination, and sourcing acceptance is status plus title (T1). Without O2, switching to the Bun UA leaves a 200 soft-block page with no cf header passing the audit while sourcing would reject it, which is the #310 defect in audit form. Cost: the audit now downloads bodies (needs a size cap so a large PDF or binary cannot blow the 20s budget), and it inherits the crude token list, including the `403` substring token that false-positives on legitimate titles such as a page about 403(b) plans. That false positive already exists at sourcing, so O2 spreads an existing known-bad rule rather than inventing one. Door should note it, not silently bless it.

Reject O1 for the reason above. Reject O3 as a gate: legitimate title edits, A/B variants, and entity-decoding differences between the regex title (pooled) and `document.title` (browser-sourced, T5) would fail live pages. Title comparison is good evidence, bad verdict.

Open edge inside O2: non-HTML dilutors. A PDF returns 200 with no `<title>`, which is `empty-title` rejection at sourcing, so pooled dilutors are never PDFs. Browser-sourced ones could be. Empty title in the audit should map to `unverified`, not `dead`, until the door answers Q1.

### F4 What `unverified` and `challenge` do after the fix

Options: O1 keep both blocking with no exit. O2 downgrade 403/429/challenge to pass or warn. O3 keep blocking in the script, but let the unverified subset be cleared by browser verification following `## Browser Access` escalation. O4 trust the recorded sourcing result within an age limit.

Pick O3, or O1 if the door scopes this leaf to F1-F3 only and accepts that `UNVERIFIED` stays terminal for the residual set (hosts that also block the Bun UA, and browser-sourced dilutors per T5). The residual set is guaranteed non-empty over the work's lifetime (G6), so O1 alone leaves the next network one host-rule change away from the same total block with the same re-weave workaround.

Inside O3, sub-fork: SA the audit script drives `blepsis` tab operations itself (navigate, eval, network, serialized per Chrome, per `blepsis-verify.md`), or SB an agent runs `blepsis-verify` outside the script and the audit consumes a recorded evidence file, following the existing `lighthouse_recorded_output` pattern (T6). Pick SB. It keeps the audit deterministic and fixture-testable, and stateful tab lifecycle inside a per-site render loop is slow and flaky. Cost of SB: recorded evidence is a bypass-shaped surface. It must bind URL, final URL, fetched title, and timestamp, apply only to URLs the HTTP probe just marked `unverified` or `challenge` (never `dead`), and expire fast. A stale or hand-written file otherwise reopens the dead-link hole. Cost of SA: Chrome availability becomes a hard audit dependency in every consumer environment, runtime grows per blocked URL, and fixtures need a fake `blepsis` or recorded mode anyway, which lands back at SB's machinery.

Reject O2. A blanket pass on 403 also passes genuinely forbidden, auth-walled, and geo-blocked targets that are dead for the satellite's readers, and it deletes the deployment value #184 added. Reject O4. The probe fields needed for it do not survive into `citations.json` or `dilutors.json` (T4), it does not unblock already-built networks, and any age window re-admits pages that died between sourcing and deploy, which is the exact failure the audit exists to catch.

### F5 Redirect policy

Pick: keep the audit's manual following with loop and hop-limit evidence, and accept that a chain longer than 5 hops passes sourcing (auto-follow) and fails audit by design. Reject switching the audit to auto-follow for symmetry: a redirect loop becomes an opaque fetch error and the evidence rows lose the chain. If F2 O1 is taken, the shared core should carry the manual policy and `probe-source.ts` gains loop reporting through its existing output shape (status of the last hop), accepting the fixture churn noted there.

### F6 Fixture shape

Pick: make the fixture server branch on the received UA. A route that returns 403 plus `cf-mitigated: challenge` to a Chrome-like UA and 200 with a real title otherwise turns this bug into a regression test, and an Akamai-shaped route (403, no cf header) covers T2's blind spot. Strongest cheap assertion: an echo route recording the UA seen from the audit probe and from `probe-source.ts`, asserting they are identical. That locks agreement directly instead of locking one string. If F3 O2 is taken, add a 200 route whose title is a bot-check token and assert it is not `live`. Cost: the existing challenge/4xx fixture case (which expects `DILUTOR_LIVENESS_UNVERIFIED` naming each URL) needs rework if F4 changes outcomes, and its `/challenge` route should return 403 to match G3.

## Pitfalls over the work's lifetime

- R1 Bun upgrades change the default UA (G4). Both probes move together, so agreement holds, but a previously passing network can start failing at re-audit with no framework diff to blame. Evidence rows should record the UA actually sent so a flip is diagnosable.
- R2 The inverse population exists: hosts that 403 unknown or Bun UAs but serve a Chrome UA. Pool-sourced URLs cannot be in it (sourcing already filtered them), browser-sourced ones can (T5). Removing the fake UA may break sites whose dilutors came through `blepsis-verify`. F4 O3 is the only option that covers both populations.
- R3 Self-inflicted blocking: per-site re-probing (T3) plus no 429 retry (T8) means a 10-site build hammers the same government hosts 10 times and can trip the limit it then reports as `unverified`. A network-level probe-once cache inside one `run-sites` invocation would remove this, but it changes per-site evidence ownership, so it is its own fork for later, not this leaf.
- R4 IP and geography variance (G6): results from the operator machine may not reproduce from a datacenter or another country. Consent walls and geo redirects can also return 200 with a different title, which F3 O2 partially catches and status-only never does.
- R5 Challenge detection stays Cloudflare-only (T2). Akamai 403s report as `unverified`, so evidence will keep understating "bot-blocked" as "unknown". Any future vendor-header additions repeat this per CDN.
- R6 Consumer pin: fixing framework source does nothing for apollo-house until the framework release is updated there. F1 O1 is the only pick that then unblocks without touching their frozen artifacts.

## Questions for the door

- Q1 Do dilutor URLs ever point at PDFs or other non-HTML resources in real networks (decides the empty-title mapping in F3)?
- Q2 In the apollo-house network, what `source` values do the failing `dilutors.json` entries carry: pool-sourced, browser-fresh, or mixed (sizes R2)?
- Q3 Is `blepsis` guaranteed present wherever the per-site audit runs in consumer repos (the contrast check already requires it, T6), and if F4 SB is taken, what evidence freshness window is acceptable?
- Q4 Is a recorded-evidence input for liveness compatible with the skill's stated "without bypass flags or soft-failure modes" position in `test-audit-satellite-network/SKILL.md`, or does the door want `UNVERIFIED` to stay terminal and accept re-sourcing as the only exit?

## Bottom line

Delete the fake Chrome UA so the audit sends exactly what `probe-source.ts` sends (F1 O1, proven live today in G2-G3), mirror the title-based rejection so agreement covers acceptance and not only the request (F3 O2), and lock both with a UA-branching fixture (F6). That unblocks the named network with no artifact changes. The one decision that outlives this bug is F4: `unverified` currently blocks with no exit, and some host will block the Bun UA too, so either give the unverified subset a browser-verification exit (F4 O3 via recorded evidence) or accept in writing that the next such host stops network-build again.
