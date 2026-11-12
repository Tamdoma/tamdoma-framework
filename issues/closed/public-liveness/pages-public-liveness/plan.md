# Plan: pages-public-liveness

Slot A plan.synthesis, 2026-11-12. Brief and design are binding; no conflict found between them. Baselines recorded this pass (all green):

- `check baseline-criteria: 0` — 63 tests (redeploy-reconcile, url-smoke, liveness, shutdown-core, cf-transport, network-deploy), log `implementation/check-baseline-criteria-1794503972404-1363577.log`
- `check baseline-deploy-core: 0` — 80 tests (deploy-core, offline self-test), log `implementation/check-baseline-deploy-core-1794503981104-1369434.log`

## Read-first list

- `.claude/skills/_shared/libraries/cf-transport/transport.ts` — transport object + offline seam key (`Symbol.for('tamdoma.cloudflare.transport')`)
- `.claude/skills/_shared/libraries/cf-transport/index.ts`, `cf-transport.test.ts` — export surface, transport test conventions
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` + `liveness.md` — settle loop, check loop, `LivenessDeps`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` + `url-smoke.md` — emitted-URL walk, manual redirects
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — every `checkLiveness`/`checkUrlSmoke` callsite (lines ~397, 449, 485-488, 599-603, 772)
- `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` — shutdown redeploy callsites (lines ~222-223)
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` + `self-test.test.ts` — seam: PRELOAD source, `controls.liveness`, `calls.jsonl`
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/{site,network}-fixture.ts` — fixture fetch patches, `liveness_settle_timeout_sec: 5`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` (`fetchDohAddresses`, ~line 79) — DoH parse shape to reuse, not its scheduling
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (~lines 335-395) — `runOpenssl` + `tlsFixture` CA/cert generation pattern
- `issues/chart/deploy-lane/fixtures/` — 8 recorded real DoH bodies + `CAPTURED` (readiness input; copy unchanged)
- `learnings/LESSONS.md` — applied: `bun test` needs `./` prefix; leaf artifacts in registered checkout's issues tree; `Test-Change:` trailers are single-line; DNS answer `data` does not establish record `type` (2026-10-02 lesson — select addresses by `type` only); leaf worktree needs `bun install` (done)

## Decisions

- **D1 — DoH query is a transport member `queryDns`.** Signature `(hostname: string, resolvers: string[], types: number[], perRequestCapMs: number, signal?: AbortSignal) -> Promise<DohQueryResult>` where `DohQueryResult = { positive: Map<type, string[]>; outcomes: { resolver: string; type: number; outcome: { kind: "addresses", addresses } | { kind: "nxdomain" } | { kind: "no-answer" } | { kind: "failure", error } }[] }`. One request per (resolver, type) pair, `accept: application/dns-json`, cap `AbortSignal.timeout(perRequestCapMs)` joined with the caller `signal`. Per type, `positive` holds the first resolver's non-empty address list (resolvers in caller order, first settled positive wins); a positive for one type never ends pending types. `Status 3` is `nxdomain`, `Status 0` without matching-type answers is `no-answer`, `Status` other values / non-JSON / HTTP error / network throw are `failure` with the error string. Parse reads only `Status`, `Answer[].type`, `Answer[].data` (parse shape reused from `domain-readiness.ts` `fetchDohAddresses`; its await-all scheduling is not reused — 2026-10-02 lesson: select by `type`, never by `data`). Resolves, never throws: a hung or rejecting fetch lands in `outcomes` as `failure`. One-resolver calls are ordinary.
- **D2 — Pinned fetch is a transport member `pinnedFetch`.** `(hostnameUrl: string | URL, address: string, init?: RequestInit) -> Promise<Response>`: clones the URL, sets `hostname = address` (path/query/port untouched), sends `Host: <hostname>` (header wins over any caller `Host`), merges `init.tls` with `serverName` forced to the hostname (a caller `ca` still applies; no flag disables verification). The address-URL exists only inside the real member.
- **D3 — DoH goes through `transport.fetch`; injected `deps.fetch` stays a hostname fetcher.** `checkLiveness`/`checkUrlSmoke` resolve `fetcher = deps.fetch ?? transport.fetch`; the DoH call uses `fetcher` and the page GET uses `deps.fetch ? fetcher : transport.pinnedFetch`. An injected `deps.fetch` therefore sees hostname URLs only (design seam decision, verbatim). New `deps.doh`/`deps.pinned` allow overriding each member alone; `deps.lookup` is deleted.
- **D4 — Settle helper exported from `liveness/index.ts`.** `settleAddresses(domain, config, deps) -> Promise<string[]>` runs the DoH poll loop: pages resolvers `https://cloudflare-dns.com/dns-query`, `https://dns.google/resolve`, type `[1]`, per-request cap `min(5 s, time left)`; every poll asks both again. On deadline it halts `LIVENESS_SETTLE_TIMEOUT` naming each resolver's last error (`NXDOMAIN`, `no answer`, or the failure string; never-finished = `no answer before deadline`). No OS-resolver fallback anywhere.
- **D5 — `checkLiveness` returns `{ livenessCheck, addresses }`.** `livenessCheck` keeps the `DeployLog["liveness_check"]` shape untouched (`data/deploy-log.schema.json` unchanged); `addresses` (`string[]`) travels beside it. Skipped/dry-run results return `addresses: []`. One liveness attempt is a bounded round over every resolved address in resolve order (failover across addresses inside one attempt, so `liveness_check_attempts: 1` can pass on a later address). Manual redirect follow, limit 20 hops (Bun's built-in limit is 126 measured at Bun 1.4.4; 20 is conservative and a bounded gate — the gate's observable verdict and its halt surface are unchanged, noted for review). Each hop's host is resolved once via `queryDns` under the attempt's timeout signal, then pinned; a failed hop resolve fails that address's round.
- **D6 — `checkUrlSmoke` gains `addresses?: string[]`.** Provided addresses (from liveness in the same call) pin every request — zero new resolves, each request tries the addresses in order. No addresses → the smoke runs `settleAddresses` once (one settle for the whole run; `maybeHashIdenticalUpdate` failure surfaces as `LIVENESS_SETTLE_TIMEOUT`, never `URL_SMOKE_FAILED`). `redirect: "manual"` kept.
- **D7 — Offline seam: DoH answered in `offlineFetch`, new members registered.** `offlineFetch` handles `cloudflare-dns.com`/`dns.google` (and any `doh` URL) before the world-hostname check: `name` matching `isWorldHostname` answers `Status 0` + type-1 `203.0.113.10`, else `Status 3` + SOA; `controls.doh[name]` (new optional `OfflineControls` field) overrides. The registered transport gains `queryDns` (issues the real DoH GETs through `offlineFetch`, so `calls.jsonl` records them) and `pinnedFetch` (delegates to `offlineFetch`, which reads the `Host` header when the URL hostname is a dotted-quad). `lookup`/`offlineLookup` are deleted; the `dns` call kind disappears.
- **D8 — `transport.lookup` and `node:dns` `lookup` are deleted.** `transport.ts` imports only `resolveNs` from `node:dns/promises`; `CloudflareTransport` drops `lookup`. All `mock.module("node:dns/promises")` blocks become a `lookup` tripwire that throws plus `resolveNs`, or are removed where nothing resolves NS in-process.
- **D9 — Fixtures copied unchanged.** The 8 JSON bodies + `CAPTURED` from `issues/chart/deploy-lane/fixtures/` land verbatim at `.claude/skills/_shared/libraries/cf-transport/test-fixtures/doh/` (byte-identical copy, `cmp` verified at commit). Hand-written negatives (timeout, HTTP 500, non-JSON, SERVFAIL `Status 2`) are test inputs, not fixtures.
- **D10 — Docs.** `liveness.md` drops "system resolver" for "public DoH resolvers"; `url-smoke.md` gains one line on pinned requests to liveness's addresses. No other doc changes.

## Interfaces needed

- `CloudflareTransport.queryDns` / `transport.pinnedFetch` (D1, D2) + `DohQueryResult` type, exported from `cf-transport/index.ts`.
- `checkLiveness(input, deps) -> Promise<{ livenessCheck: DeployLog["liveness_check"]; addresses: string[] }>`; `LivenessDeps = { fetch?; doh?; pinned?; sleep? }`.
- `checkUrlSmoke(input, deps)` with `input.addresses?: string[]`; `UrlSmokeDeps = { fetch?; doh?; pinned? }`.
- `settleAddresses(domain, config, deps) -> Promise<string[]>` exported from `liveness/index.ts`.
- Leaf `shared-dns-query` consumes `queryDns` (per-type result, single-resolver, own cap) — the Map-based per-type result serves it without change.

## Waves

Every unit depends on its predecessor (U1 ships the interfaces, U2 needs them, U3 needs U2's `settleAddresses`, U4 needs U2+U3, U5 reads final code) — serial-solo run: A implements the plan itself.

- **U1** — `transport.ts`, `index.ts`, `cf-transport.test.ts` (+ new `doh-pinned.test.ts` if it stays clean), `test-fixtures/doh/*`, `test/offline-cloudflare/index.ts`, `offline-cloudflare/self-test.test.ts`. Owns: `_shared/libraries/cf-transport/**`, `test/offline-cloudflare/**`. First: none.
- **U2** — `liveness/index.ts`, `liveness.test.ts`. Owns: `subroutines/validation/liveness/`. After U1.
- **U3** — `url-smoke/index.ts`, `url-smoke.test.ts`. Owns: `subroutines/validation/url-smoke/`. After U2 (`settleAddresses`).
- **U4** — `deploy-core.ts`, `shutdown-core.ts`, `deploy-core.test.ts`, `shutdown-core.test.ts`, `network-deploy.test.ts`, `redeploy-reconcile.test.ts`, `network-fixture.ts`. Owns: `scripts/deploy-core.ts`, `scripts/shutdown-core.ts`, those test files. After U3.
- **U5** — `liveness.md`, `url-smoke.md`. Owns: those docs. After U4.

## Criteria proofs

Each criterion: boundary, before/after, failure caught, command. All commands run from the worktree root through `akrogon run-check`.

### Criterion 1 — deploy lanes pass with OS resolver and hostname fetch dead; no OS-resolver call

- Boundary: full `runPerSiteDeploy`/`runPerPitchDeploy`/`runSingleSiteDeploy`(network)/`runShutdownDeploy`/`runNetworkDeploy` with a `lookup` tripwire that throws if reached and DoH answered by the fake/offline fetch.
- Before: liveness polls `dns.lookup` (OS stub) — a thrown `lookup` halts the deploy. After: deploys pass with `lookup` unreachable and `Host:`-keyed fetches; zero `lookup` invocations and zero unmatched calls.
- Catches: report #608 — the OS negative cache stalls deploys 30 min while public DNS already answers.
- Proof: `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts` — new case per lane: `lookupImpl` is a throwing counter (asserted 0 calls); the fake fetch throws for a direct site-hostname URL and serves `Host:`-keyed pinned GETs. Network lane asserts zero `kind === "dns"` calls and zero unmatched in `calls.jsonl`. Size: seconds. Rerun: `bun test` of the same files after any change to liveness, smoke or the seam.
- Condition cases: D3 (injected fetch never sees address URLs — asserted via recorded fetch inputs), D7 (seam DoH must not go unmatched — `unmatched` assertion), D8 (`lookup` tripwire count 0). Red shown at planning: members/functions missing → `queryDns is not a function` / TypeError red.

### Criterion 2 — settle semantics

- Boundary: `checkLiveness`/`settleAddresses` with `deps.fetch`/`deps.doh` fakes driving Cloudflare and Google DoH URLs independently; `deps.sleep` instant.
- Before: one `lookup` call decides all-or-nothing. After: one hung/failing resolver does not block the other; NXDOMAIN keeps polling; dual-failure at deadline halts naming both errors; CNAME yields only its A address; multi-type results stay per-type; single-resolver calls return that resolver's result.
- Catches: a lagging public resolver restoring the stall (rejected design answer 1b).
- Proof: `bun test ./.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts` — cases: hung cloudflare + instant google resolves in one poll (poll count 1); NXDOMAIN both → resolves on poll 2 when a resolver turns positive; both fail until `liveness_settle_timeout_sec: 0`-ish deadline → `LIVENESS_SETTLE_TIMEOUT` message contains cloudflare's and google's error strings; `www.github.com` fixture → only `140.82.121.3`, type 5 entries dropped; `{types:[1,28]}` with A hung and AAAA answered → AAAA result arrives (per-type independence); single-resolver failure returns its error. Size: seconds. Rerun: after changes to `queryDns` or the settle loop.
- Condition cases: per-request cap (hung resolver bounded by cap — measured: cap passed to query and abort fires), per-type independence (case above), "first positive never waits" (poll count assertion), deadline message completeness (string assertion). Traced reason no case needed for "positive A never cuts AAAA": the assertion itself binds the separate types' results to independent outcomes. Red shown at planning: `settleAddresses`/`queryDns` missing → TypeError; the deadline-name assertion would also read red against the old code's single `lookup` error message.

### Criterion 3 — pinned fetch at the real boundary

- Boundary: real `transport.pinnedFetch` (unregistered transport in-process) → `Bun.serve`/node `https` TLS server on `127.0.0.1` with an openssl test CA (`runOpenssl`/`tlsFixture` pattern from workers-deploy tests).
- Before: no pinned fetch exists. After: serves the page at the resolved address with the hostname certificate; cert/SNI mismatch fails; caller `ca` reaches the socket; URL port preserved; verification never disabled.
- Catches: silently connecting to an edge address serving another tenant's certificate.
- Proof: `bun test ./.claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts` (or `cf-transport.test.ts` section) — (a) SAN `site-1.example.test`, `pinnedFetch("https://site-1.example.test:<port>/", "127.0.0.1", { tls: { ca } })` → 200, server sees `Host: site-1.example.test` and SNI `site-1.example.test`; (b) SAN `other.test` → rejects `ERR_TLS_CERT_ALTNAME_INVALID`; (c) correct SAN without caller `ca` → rejects (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`), proving the caller `ca` was applied and verification is on; (d) non-default URL port lands on the bound port. Size: seconds. Rerun: after transport changes.
- Condition cases: "keeps the URL's port" (a,d), "applies caller ca" (a,c), "never disables verification" (b,c — a `rejectUnauthorized: false` path would green b and c), "hostname certificate" (a,b). Red at planning: `pinnedFetch` missing → TypeError; negative-control red verified by pointing (a) at a raw IP URL without the member (detector exercise).

### Criterion 4 — bounded address round + redirect re-resolve

- Boundary: `checkLiveness` with `deps.doh` returning `[dead-address, serving-127.0.0.1]`, real `pinnedFetch`, local TLS server.
- Before: one GET attempt at whatever `dns.lookup` ordered first; `liveness_check_attempts: 1` fails if the first address is down. After: the round covers all addresses; the serving one wins within one attempt. Redirect hops re-resolve and re-pin.
- Catches: an edge address that answers TCP but not this hostname's TLS.
- Proof: `bun test ./.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts` — `liveness_check_attempts: 1`, addresses `[127.0.0.2` (unbound → refused), `127.0.0.1` (TLS server)`]` → pass. Redirect: `deps.doh` answers per-host; a fake pinned fetch (or `deps.pinned`) records each call — server 301s to `https://hop.example.test/x`, assert a `queryDns` call for `hop.example.test` and a pinned call for it. URL smoke redirect treatment unchanged (covered by its existing manual-redirect test plus C1 lane runs). Size: seconds. Rerun: after liveness/transport changes.
- Condition cases: "bounded round does not fail on first address" (the failover case), "each hop resolved once" (count `queryDns` calls for hop host = 1), "attempts still bound" (all-addresses-dead + `liveness_check_attempts: 1` → `LIVENESS_CHECK_FAILED` not a hang). Red at planning: no address-round exists → `LIVENESS_CHECK_FAILED`/`deps.doh is not a function` red; the all-dead bound case's red shows the missing round returns `LIVENESS_CHECK_FAILED` only accidentally, so the assertion is the pass *with* failover evidence (assert the GET reached the second address — a server-hit counter).

### Criterion 5 — smoke resolve reuse, hash-identical path, schema closed

- Boundary: `checkUrlSmoke` with `addresses` (resolve never runs), and `maybeHashIdenticalUpdate` through `runSingleSiteDeploy` in a network fixture whose DoH answers NXDOMAIN.
- Before: smoke always resolves through the OS fetch layer per request. After: `addresses` short-circuit resolution; the no-liveness path settles via DoH and a settle failure is `LIVENESS_SETTLE_TIMEOUT`; `deploy_log.json` bytes carry no new field.
- Catches: URL smoke failing the moment the settle fix lands (the moved stall the brief names).
- Proof: `bun test ./.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` — smoke with `addresses` + `deps.doh` tripwire (must be 0 calls); `openCycle: "same"` hash-identical fixture with `controls.doh` NXDOMAIN + `liveness_settle_timeout_sec` small → run halts `LIVENESS_SETTLE_TIMEOUT`, never `URL_SMOKE_FAILED`; deploy-log schema test unchanged and the written log still validates (`writeJsonAtomic` schema check is the observation — existing assertion stands). Size: seconds. Rerun: after smoke/liveness/deploy-core changes.
- Condition cases: "at most once per run" (`deps.doh` call count = 0 with addresses, = 1 settle without), "never URL_SMOKE_FAILED on resolve failure" (the hash-identical case asserts the halt code), "schema closed" (existing schema validation + no schema-file edit in the diff — a `git status` observation, not a test). Red at planning: `addresses` input ignored → smoke hits the injected `deps.doh` tripwire or the NXDOMAIN settle path halts instead of `URL_SMOKE_FAILED`/`LIVENESS_SETTLE_TIMEOUT` as asserted.

### Criterion 6 — `lookup` gone

- Boundary: source scan over `.claude/skills/dev-cf-pages-deploy/` + `.claude/skills/_shared/libraries/cf-transport/` production files.
- Before: `transport.ts` imports `lookup`; offline preload registers `lookup`. After: no production `lookup` member or `node:dns` `lookup` import; `resolveNs` stays.
- Catches: a leftover OS-resolver path silently re-seating the stall.
- Proof: `bun test ./.claude/skills/_shared/libraries/cf-transport/cf-transport.test.ts ./.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts` — a source-scan test asserts no `lookup` import/member in production surfaces (with a positive-control assertion that the matcher finds a planted `lookup` string), and seam tests exercise `queryDns`/`pinnedFetch` where `lookup` probes stood. Size: seconds. Rerun: after transport/seam changes.
- Condition cases: "no production code imports lookup" (scan). Red at planning: current code contains `lookup` → scan test red; positive control proves the matcher is exercised (2026-10-28 lesson: negative source detectors need a live matcher).

## Red evidence (test commit b193d03d36, pre-product-code)

- `check red-transport: 1` — 9 fail: all 8 doh-pinned cases (`queryDns`/`pinnedFetch` not a function) plus the criterion-6 scan naming `transport.ts`'s `lookup`. Log `implementation/check-red-transport-1794504793703-1417547.log`.
- `check red-liveness: 1` — module load red: `Export named 'settleAddresses' not found`. Log `implementation/check-red-liveness-1794504796089-1417677.log`.
- `check red-url-smoke: 1` — 3 fail: `addresses` ignored (doh tripwire/ENOTFOUND instead of pinned), settle-once not implemented, NXDOMAIN resolve surfaces `URL_SMOKE_FAILED` (`getaddrinfo ENOTFOUND smoke.test`) instead of `LIVENESS_SETTLE_TIMEOUT`. Log `implementation/check-red-url-smoke-1794504796321-1417746.log`.
- `check red-deploy-lanes: 1` — 4 fail: per-site halts `LIVENESS_SETTLE_TIMEOUT` on the dead `lookup` (the #608 stall), pitch/deploy `lookupCalls` assertion red (`lookup` called), hash-identical finishes with no resolve instead of the settle halt, shutdown `lookupCalls` red. Log `implementation/check-red-deploy-lanes-1794504802647-1417838.log`.
- `check red-network-seam: 1` — 3 fail: spawned hash-identical NXDOMAIN passes instead of halting `LIVENESS_SETTLE_TIMEOUT` (no `dns-query` call recorded), both self-test probes red on `transport.queryDns is not a function`. Log `implementation/check-red-network-seam-1794504820060-1418533.log`.

Condition-case notes: the C2 per-type-independence and per-request-cap cases show red only as missing-member TypeErrors — a count over green cases could never prove either condition, so the red here is the absent mechanism itself; the traced reason a violation can't hide is that each assertion binds the per-(resolver,type) outcome to an independently faked reply (hang vs fixture vs SERVFAIL), and a shared first-positive return would leave the asserted outcome absent, not wrong. The C3 negative cases (cert mismatch, no caller ca) can't pass vacuously: they require the connect to fail with a real TLS handshake, which a no-op member cannot produce. The C6 scan's positive control proves the matcher fires.

## Implementation notes (2026-11-12)

- N1: `settleAddresses(host, config, deps) -> Promise<string[]>` is the single settle round the committed liveness test pins; the polling loop with the settle deadline lives in `resolveLivenessAddresses(host, config, deps) -> Promise<string[]>` and halts `LIVENESS_SETTLE_TIMEOUT` itself. Refines the plan's contract line (which named the polling shape), not a locked decision.
- N2: `checkLiveness` keeps its existing signature `(input: LivenessInput, deps) -> Promise<{ livenessCheck: DeployLog["liveness_check"]; addresses: string[] }>` — the committed tests assert the site-object input, `skipped`/`title` shape and thrown `LIVENESS_*` halts, so the return adds `addresses` beside the log value per design's address-channel line.
- N3: `PAGE_DNS_TYPES = [1]`: the design locks IPv4-only, so AAAA settles are unrepresentable; `mergeAddresses` still reads type 28 defensively because `DohQueryResult` is the shared interface.
- N4: redirect hops resolve through the single-round `settleAddresses` (no polling); a hop with no address fails the attempt, over the limit halts `LIVENESS_CHECK_FAILED` (nearest existing code — the halt-code list has no redirect code).
- N5: pinned fetch is called with `redirect: "manual"`; response processing (`status`, content-type, `<title>`) sits outside the pinned try so an HTTP verdict never reads as a transport failure.
- N6: the offline seam's `doh` control maps a name to `"nxdomain"`; absent entries on world hostnames answer one fixed A record, so the shared `queryDns` runs verbatim against `offlineFetch`.

## Open-for-the-plan answers (from design)

- Seam: DoH hosts answered inside `offlineFetch` (D7) — keeps hostname-keyed `controls.liveness` and records DoH in `calls.jsonl`; `queryDns`/`pinnedFetch` seam members delegate so the transport surface is exercised.
- Redirect hop limit: 20 (D5) — manual follow must be bounded; Bun's own measured limit is 126 at 1.4.4, so 20 is stricter but still generous for a liveness gate; noted as a deliberate bound, not a gate change.
- `contracts.ts`: untouched — the settle result type carrying addresses lives in `liveness/index.ts`, beside the `DeployLog` value it produces.

## Notes for review

- Brief says "with `redirect: manual`" only for URL smoke; liveness follows redirects per design Q2 — the manual-follow code keeps that gate's behavior (resolve+pin each hop, 200/html/title verdict unchanged).
- `LIVENESS_SETTLE_TIMEOUT` at a zero-second deadline with no completed query reports `no answer before deadline` per resolver.
- No `Missing:` env lines (`akrogon status` shows none); `grants`, `produces`, `pass_env` untouched — no paid or live operation in this leaf. No lesson written: nothing novel failed during planning (Bun redirect-limit measurement is recorded above as a decision input, not a defect).
