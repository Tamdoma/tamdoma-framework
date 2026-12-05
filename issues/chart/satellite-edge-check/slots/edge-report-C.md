# Fork notes, slot C: edge-report

Chart: `satellite-edge-check` (#855)  
Checkout: main `HEAD 7277b65be1`  
Date: 2026-12-03

---

## Q1. Which runs make the edge report, where is it recorded and how does the operator see it?

### Pick
**(a)** — every satellite site deploy that runs liveness records an `edge_check` value in `deploy_log.json` beside `liveness_check` and `url_smoke`, skipped exactly when `skip_liveness_check` is set or `dry_run` is true; shutdown (`shutdown-core.ts`), pitch (`runPerPitchDeploy`), and hash-identical no-op updates (`maybeHashIdenticalUpdate`, which never run liveness or rewrite `deploy_log.json`) never run it.

Two concrete refinements from the live code:
1. **One shared post-deploy check helper**: Extract the duplicated `checkLiveness` + `checkUrlSmoke` + `checkEdge` sequence across the three site-deploy points in `deploy-core.ts` (`finishLivenessFollowUp`, `finishActivatedDeploy`, and the plain deploy path in `runSingleSiteDeploy`) into one helper rather than stacking a third copy across three branches.
2. **Operator visibility via the real log-facts output**: Neither `run-network.ts`, `run-per-site.ts`, nor `deploy-core.ts` prints to stdout today — all three write the run's human-readable summary through `writeLogFacts(handoff.outputs.log_path, ...)`. Name every site whose `edge_check` did not permanently redirect to `https://<domain>/` in `network-deploy.log` (covering both freshly deployed sites AND sites completed by `reconcilePendingSite`) and in per-site `deploy.log`, while keeping existing `site-X: deployed` / `site-X: already_deployed` line prefixes intact.

**Reason**:
- External edge configuration (`always_use_https`, `www` DNS/Worker) is outside the Worker bundle and can be missing on already-live networks or drift between deploys. Because signpost 6a adds no retrofit command, running on every satellite deploy that runs liveness is the only way existing sites get an edge report on redeploy.
- Storing `edge_check` in `deploy_log.json` as a discriminated union (`{ skipped: true, reason }` | `{ skipped: false, ... }`, mirroring `url_smoke`) gives machine-readable per-site evidence beside `liveness_check` and `url_smoke` (matching `CHART.md` Destination), while surfacing non-redirects in the run's summary log ensures the operator sees the problem without opening each site's JSON file.
- Keeping `edge_check` optional in `deploy-log.schema.json` for `_schema_version: "1.1.0"` (always written by new site deploys, tolerated as absent when reading existing logs) honors signpost 6a without breaking existing networks.

**Cost**:
- Adds two bounded non-blocking HTTP requests plus one DoH lookup (`www.<domain>`) to every non-dry-run satellite deploy (~150–400 ms on healthy/NXDOMAIN hosts; bounded by per-request timeout on failure).
- Touches `contracts.ts`, `deploy-log.schema.json`, `deploy-core.ts`, `post-deploy/index.ts` (`makeDeployLog`), `run-network.ts`, and test doubles (`deploy-core.test.ts`, `offline-cloudflare/index.ts`).

### Rejected options
- **(b) First deploy only (`run.priorState !== "live"`)**: Rejected because (1) edge settings can be missing on already-live networks (such as everis) or drift after initial deploy, so redeploys would stay blind; (2) `finishLivenessFollowUp` in `deploy-core.ts` runs from a saved `DeployLog` before `run.priorState` is computed (and `DeployLog` does not store `prior_state`), forcing extra state persistence just to gate a cheap read-only report (`satellite-live-edge/forks/edge-redirects.md`, correction 2).
- **(c) Recorded only in the network run's summary, no deploy-log field**: Rejected because (1) single-site deploys (`run-per-site.ts`) produce no network run summary; (2) `deploy_log.json` is the canonical per-site receipt read by downstream tooling (`cast-satellite-status-report`), and omitting `edge_check` forces prose scraping and breaks symmetry with `liveness_check` and `url_smoke`; (3) conflicts with `CHART.md` Destination ("records ... beside liveness").

### Evidence
- `better-than-training`, `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (`finishLivenessFollowUp`, `maybeHashIdenticalUpdate`, `finishActivatedDeploy`, `runSingleSiteDeploy`, `reconcilePendingSite`, `runPerPitchDeploy`), inspected 2026-12-03: liveness + url-smoke are duplicated across the three site-deploy paths; `maybeHashIdenticalUpdate` runs only `checkUrlSmoke` and returns `priorLog`; `runPerPitchDeploy` writes `PitchDeployLog`; none of `deploy-core.ts`, `run-per-site.ts`, or `run-network.ts` call `console.log`.
- `better-than-training`, `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` (`runShutdownDeploy`), inspected 2026-12-03: rewrites `deploy_log.json` via `{ ...receipt, ... }` and validates against `deploy-log.schema.json`.
- `better-than-training`, `.claude/skills/dev-cf-pages-deploy/data/deploy-log.schema.json` and `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts`, inspected 2026-12-03: `deploy-log.schema.json` sets `"additionalProperties": false` and `gather-network-state.ts` compiles and validates every site's `09-deploy/deploy_log.json` against it at runtime (including frozen/existing `1.1.0` logs without `edge_check`).
- `better-than-training`, `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` and `.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts`, inspected 2026-12-03: `reconcilePendingSite` returns `"finished" | "reset" | "cleaned"` (dropping the `DeployLog`), after which the site loop logs `already_deployed`; existing tests assert `toContain("site-X: deployed")` and `toContain("site-X: already_deployed")` on `network-deploy.log`.
- `operator`, session-wide instruction 2026-12-03 (`edge-report.md` Carries): "Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality."

### Pitfalls and removals
- **Schema break on legacy `1.1.0` logs**: Adding `edge_check` to `required` for `_schema_version: "1.1.0"` in `deploy-log.schema.json` would fail `gather-network-state.ts` and `shutdown-core.ts` on every existing network and fixture. *Removal*: Declare `edge_check` under `properties` only (optional in schema, always written by new site deploys), and add a test proving an existing `1.1.0` log without `edge_check` still validates.
- **Reconciled sites missing from the network edge report**: `run-network.ts` discards the `DeployLog` produced inside `reconcilePendingSite` and later marks the site `already_deployed`. *Removal*: Have `reconcilePendingSite` return the finished `DeployLog` (or collect its `edge_check` summary) so `run-network.ts` reports non-redirecting edges for reconciled sites as well.
- **Duplicating the validation trio across three deploy branches**: Adding `checkEdge` inline in three places in `deploy-core.ts` stacks code on code and invites drift between `finishLivenessFollowUp`, `finishActivatedDeploy`, and the plain path. *Removal*: Extract one shared post-deploy validation helper in `deploy-core.ts` called by all three paths.
- **Dry-run faking a passing redirect**: `checkLiveness` returns `{ skipped: false, attempts: 0, status_code: 200, title: "dry-run" }` on dry run, whereas `checkUrlSmoke` returns `{ skipped: true, reason: "dry-run" }`. *Removal*: Follow `url_smoke`'s `{ skipped: true, reason: "dry-run" }` shape for `edge_check` so dry runs never fabricate redirect results or make network calls.
- **`finishActivatedDeploy` idempotency guard (`recorded`)**: Including `edge_check` in the `recorded` check could trigger unnecessary re-probing or block crash recovery on pre-existing logs. *Removal*: Leave `recorded` keyed on liveness + url-smoke + version/hash as today; any fresh finish writes `edge_check` atomically in the same `deploy_log.json` write.

### Questions not asked by the fork
1. Should `cast-satellite-status-report/scripts/gather-network-state.ts` (which `run-network.ts` invokes at the end of every network deploy to render `STATUS.html`, and which already reads `deploy_log.json` and populates `SiteState.warnings`) also add a site warning to `STATUS.html` when `deploy.edge_check` records a non-redirect, or stay untouched to keep the leaf inside `dev-cf-pages-deploy`?
2. Because `run-network.ts` and `run-per-site.ts` write their result to `handoff.outputs.log_path` and print nothing to stdout (`SKILL.md` Handoff Requirements return only `DONE\nLog: <path>`), should "the run's printed result" mean the `writeLogFacts` summary text only, or also `console.log` / stderr output when run interactively?

---

## Q2. What does the check request, how is it bounded, and what counts as passing?

### Pick
**(a)** — two requests, `http://<domain>/` and `https://www.<domain>/`, with `redirect: "manual"`, each bounded to one attempt under `liveness_check_timeout_seconds` (default 30 s), passing iff status is `301` or `308` and `Location` resolves to `https://<domain>/`; every other outcome (other status, missing/other `Location`, unresolved host, request/TLS/timeout error) is recorded with structured detail and never thrown.

Four concrete mechanics required by the live code:
1. **Resolve both `A` and `AAAA` (`[1, 28]`) AND fix IPv6 bracketing in `pinnedFetch`**: Querying `[1, 28]` (with `A` ordered before `AAAA`, as `liveness/index.ts` `mergeAddresses` already does) prevents false "unresolved" results on AAAA-only hosts. However, `pinnedFetch` in `.claude/skills/_shared/libraries/cf-transport/transport.ts` currently sets `addressUrl.hostname = address` without bracketing IPv6 literals — under WHATWG URL rules, that is a silent no-op that falls back to unpinned OS DNS lookup (`getaddrinfo`). `pinnedFetch` must bracket IPv6 addresses (`address.includes(":") && !address.startsWith("[") ? `[${address}]` : address`).
2. **Reuse liveness's apex `addresses` for `http://<domain>/`**: Just as `checkUrlSmoke` accepts `addresses` settled by `checkLiveness` in the same deploy call, `http://<domain>/` targets the exact same apex hostname `run.domain`. Reusing `addresses` when non-empty eliminates a redundant apex DoH round while falling back to one bounded DoH round `[1, 28]` when called standalone. `www.<domain>` always gets one bounded DoH round `[1, 28]` capped at `Math.min(5000, timeoutSeconds * 1000)` ms per resolver request.
3. **Run the two probes in parallel, with one shared timeout signal per probe and body cancellation**: Run `http` and `www` concurrently (`Promise.all`), fail over across the host's resolved addresses under one shared `AbortSignal.timeout(timeoutSeconds * 1000)` per probe (so multiple dead addresses never multiply wall time), and `await response.body?.cancel().catch(() => {})` after reading status and `Location` (matching `url-smoke/index.ts`) so non-redirect 200 bodies never leak sockets.
4. **Normalize `Location` via WHATWG URL resolution**: Compare `new URL(location, requestUrl).href === \`https://${domain.toLowerCase()}/\`` inside `try/catch`. This accepts RFC-equivalent forms (`https://example.com` and `https://example.com/`, case-insensitive scheme/host) while rejecting relative `/` on `http://` (resolves to `http://...`), wrong host, non-root path, query string, or non-default port.

**Reason**:
- Directly checks both defects observed in #855 (`http://<domain>/` answering 200 and `https://www.<domain>/` not resolving / not redirecting) using the repository's existing `cf-transport` (`queryDns`, `pinnedFetch`) and liveness config (`RESOLVERS`, `liveness_check_timeout_seconds`) with no new config fields.
- Strictly bounded in time: worst case is one DoH cap (5 s) + one request timeout (30 s) instead of 30+ minutes per site.
- Fixing IPv6 bracketing in `pinnedFetch` removes a latent transport bug before any `[1, 28]` caller triggers it.

**Cost**:
- Small fix + unit test in `_shared/libraries/cf-transport/transport.ts` and `doh-pinned.test.ts`.
- Minor updates to test doubles (`deploy-core.test.ts` `laneFetch` and `offline-cloudflare/index.ts`) so `http:` vs `https:` and redirect `Location` headers can be tested cleanly.
- One-attempt probe without retries can report a false non-redirect on a transient edge 5xx or slow DNS propagation; acceptable because the check is report-only and never blocks a deploy.
- Does not verify path preservation on non-root `www` URLs (deferred to the setter leaf).

### Rejected options
- **(b) Same requests through liveness's settle loop and retry budget**: Rejected because `liveness_settle_timeout_sec` defaults to 1800 s and `liveness_check_attempts * liveness_check_backoff_seconds` defaults to 60 × 30 s = 1800 s (`liveness/index.ts`). Because no framework step sets up `www.<domain>` today (setters off route under 5a(2) and N7), running the settle loop on `www` would stall every satellite deploy for 30 minutes per site (2.5 hours on a 5-site network) waiting for a DNS record that does not exist (`satellite-live-edge/forks/edge-redirects.md` Findings).
- **(c) Also request one emitted non-root path on `www`**: Rejected because (1) #855's reproduction and `CHART.md` Destination cover `http://<domain>/` and `https://www.<domain>/` only; (2) no `www` redirect Worker is deployed by the framework today, so coupling a report-only edge check to `dist/` (`emittedPageUrls`) or a third probe adds complexity for a path-stripping defect that only arises once a redirect Worker exists (already recorded for the off-route setter leaf in `satellite-live-edge/forks/edge-redirects.md`, correction 3).

### Evidence
- `better-than-training`, `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` and `.claude/skills/_shared/libraries/cf-transport/transport.ts`, inspected 2026-12-03: `liveness/index.ts` defines `PAGE_DNS_TYPES = [1]`, `mergeAddresses` already merges type `1` then type `28`, `liveness_settle_timeout_sec` defaults to 1800 s, `liveness_check_attempts` defaults to 60, `liveness_check_backoff_seconds` defaults to 30 s, and `liveness_check_timeout_seconds` defaults to 30 s; `transport.ts` `pinnedFetch` runs `addressUrl.hostname = address`.
- `better-than-training`, local reproduction on HEAD `7277b65be1`, measured 2026-12-03: passing `"::1"` to `pinnedFetch("http://nonexistent.invalid:<port>/", "::1", { redirect: "manual" })` failed with `getaddrinfo ENOTFOUND nonexistent.invalid` because `URL.hostname = "::1"` is a silent no-op; passing `"[::1]"` succeeded with `301 https://site-1.example.test/`.
- `better-than-training`, Cloudflare docs ("Custom Domains" / `AAAA 100::` placeholder; "Always Use HTTPS" `301`), searched 2026-12-03: Cloudflare Workers Custom Domains create an orange-cloud proxied `AAAA 100::` originless placeholder in the zone, for which Cloudflare's authoritative edge serves both proxy `A` and `AAAA` records publicly (explaining why `liveness` with `PAGE_DNS_TYPES = [1]` already passed on all 5 everis sites); Always Use HTTPS answers `301` with `Location: https://...`.
- `better-than-training`, `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (`laneFetch`) and `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` (`offlineFetch`), inspected 2026-12-03: `laneFetch` rewrites pinned IP URLs using hardcoded `https://${host}...` (erasing `http:`) and matches IPv4 only; `offlineFetch` treats any `*.zone.name` (including `www.`) as resolving type 1 and answering 200 regardless of scheme, with no `location`/header support in `OfflineControls.liveness`.
- `better-than-training`, `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts`, inspected 2026-12-03: reuses `input.addresses` from liveness and cancels unread response bodies (`response.body?.cancel()`) in a `try/catch` to avoid socket leaks.

### Pitfalls and removals
- **`pinnedFetch` silent no-op on IPv6 literals**: Unbracketed IPv6 from DoH type 28 silently falls back to OS DNS resolution. *Removal*: Bracket IPv6 literals inside `pinnedFetch` in `cf-transport/transport.ts` and add a local `::1` test in `doh-pinned.test.ts` using a `.invalid` hostname.
- **`deploy-core.test.ts` `laneFetch` erasing `http:`**: `laneFetch` reconstructs `https://${host}...` for pinned IP requests, making `http://<domain>/` indistinguishable from `https://<domain>/`. *Removal*: Preserve `${url.protocol}//${host}...` and match bracketed IPv6 in `laneFetch`.
- **`offline-cloudflare/index.ts` answering 200 to `www.` and ignoring scheme**: Existing offline deploy tests will exercise `checkEdge` automatically and see `www.<domain>` resolve to 200 unless `offline-cloudflare` models scheme/redirect/NXDOMAIN cleanly. *Removal*: Keep `checkEdge` strictly non-blocking so existing offline tests pass with zero unmatched calls, and add minimal optional redirect/edge response controls to `OfflineControls` for edge-check integration tests.
- **Socket leak on non-redirect 200 HTML bodies**: Leaving unread bodies open holds sockets until GC. *Removal*: Always `await response.body?.cancel().catch(() => {})` after reading status and `Location`.
- **Failover multiplying timeout or IPv6 stalling on IPv4-only hosts**: Per-address 30 s timeouts across 4 addresses would wait 120 s. *Removal*: Keep `A` before `AAAA` (`mergeAddresses`), bound each probe (`http` and `www`) with one shared `AbortSignal.timeout(timeoutSeconds * 1000)`, and run the two probes in parallel.
- **Strict literal `Location` comparison rejecting `https://<domain>` or accepting relative `/`**: *Removal*: Parse `new URL(location, requestUrl).href` inside `try/catch` and compare against `https://${domain.toLowerCase()}/`.

### Questions not asked by the fork
1. Should `liveness/index.ts`'s own `PAGE_DNS_TYPES` stay `[1]` (minimal blast radius; Cloudflare proxied apexes always publish `A`), or also widen to `[1, 28]` once `pinnedFetch` brackets IPv6?
2. When `www.<domain>` resolves to an address that fails TLS handshake (e.g. Cloudflare edge without a cert for `www`), should the recorded `edge_check.www` distinguish `kind: "unresolved"` vs `kind: "error"` vs `kind: "status"`, or use a flat schema (`ok`, `url`, `status_code: number | null`, `location: string | null`, `error: string | null`)? A flat object is simpler for `deploy-log.schema.json` and log formatting.

---

## Q3. Does the leaf close #855, or does #855 stay open for the setters?

### Pick
**(a)** — the leaf carries `#855` in `sources`, so landing it closes `#855`, with the close comment stating clearly that the deploy now reports non-redirecting `http://` and `www.` edges (satisfying the second clause of `#855`'s expected behaviour), that Cloudflare setters (`always_use_https` and the `www` `_redirects` Worker) stay off route under N7 ("no test deploys, do your best") and signpost 5a(2), and pointing to `issues/chart/satellite-live-edge/forks/edge-redirects.md` for the recorded setter design.

**Reason**:
- `#855`'s own Expected behavior explicitly accepts this outcome: *"A deployed satellite answers http and www with a permanent redirect to its canonical https apex URL, or the deploy reports that it does not."*
- The operator explicitly declined N7 (`"n7 no test deploys, do your best"`, 2026-12-03), cutting the setters off route with no owner and no scheduled leaf. Under `ownerless-reports/forks/signposts.md` 3a (carried via `signposts.md` 8a), a report kept open with no owner is the exact stock this session removes; and under `ownerless-reports` 2a, the leaf carrying `#855` in `sources` gives the report one completion owner instead of an unsourced orphan leaf.
- From a systems perspective, closing `#855` does not silence the missing setters: once this leaf lands, every real satellite deploy will visibly report any missing `http://` or `www.` redirect in `deploy_log.json` and the deploy summary log until the operator chooses to grant a live test deploy and build the setters.

**Cost**:
- The deferred setter work (`always_use_https` + `www` Worker) is no longer tracked as an open GitHub issue; it lives in `#855`'s close comment and `issues/chart/satellite-live-edge/forks/edge-redirects.md`, requiring a fresh issue when the operator later wants setters built.

### Rejected options
- **(b) The leaf is unsourced; `#855` stays open for the setter work**: Rejected because (1) with N7 declined and 5a(2) active, `#855` has no setter chart, no owner, and no path to close, directly contradicting `ownerless-reports` 3a ("a report kept open with no owner is the stock this session removes"); (2) landing an unsourced leaf breaks GitHub traceability back to `#855` even though the leaf directly implements `#855`'s stated fallback contract.

### Evidence
- `operator`, `issues/chart/satellite-edge-check/INTAKE.md` (`## Expected behavior`, `## Source: operator 2026-12-03 door messages`), inspected 2026-12-03: Expected behavior states *"or the deploy reports that it does not"*; operator answered N7 *"no test deploys, do your best"*.
- `better-than-training`, `issues/chart/ownerless-reports/forks/signposts.md` (2a, 3a, 5a) carried by `issues/chart/satellite-edge-check/forks/signposts.md` (8a), inspected 2026-12-03: 3a rejects keeping a cut report open with no owner; 5a cuts to a locally provable outcome when an operator wait is declined.
- `better-than-training`, `issues/chart/satellite-live-edge/forks/edge-redirects.md` (`## Taken`, 2026-11-24), inspected 2026-12-03: holds the complete recorded off-route setter design and missing-proof list that the close comment can reference verbatim.

### Pitfalls and removals
- **Close comment misread as "setters shipped"**: Someone scanning closed issues might assume satellites now auto-enable `always_use_https` and deploy a `www` Worker. *Removal*: Require the close comment to state in two plain sentences (1) what landed (non-blocking `edge_check` report in `deploy_log.json` and deploy summary) and (2) what did not land (`always_use_https` and `www` Worker remain off route under N7; design preserved at `issues/chart/satellite-live-edge/forks/edge-redirects.md`).

### Questions not asked by the fork
1. Should the leaf's close comment on `#855` explicitly note the trigger for reopening/seeding a setter-only issue (an operator grant for one live custom-domain test deploy with a satellite deploy token)?

---

## Q4. What charting proof does the leaf's outside operation get before handoff?

### Pick
**(a)** — run the framework's own `queryDns` and `pinnedFetch` code (read-only, no Cloudflare API calls) against public hosts demonstrating each real-wire outcome (permanent `301` redirect on `http://` and `https://www.`, non-redirect `200`, wrong-Location `301`, and `NXDOMAIN` unresolved host), paired with a local `::1` loopback probe proving IPv6 pinning, and explicitly record what the probe does not prove.

**Reason**:
- Signpost 4a requires a charting proof for any outside operation a brief names (or cutting the operation under the Take rule), and signpost 5a(2) explicitly permits read-only calls where a proof needs them.
- The outside operation is standard public DoH (`cloudflare-dns.com`, `dns.google`) + pinned no-follow HTTP/HTTPS GETs — it needs no Cloudflare token and no satellite domain to prove the real transport path end to end.
- Running the probe today (2026-12-03) against real public hosts took <1 s and proved four real-wire behaviors directly (including that `pinnedFetch` works on plain `http://` despite passing `tls: { serverName }`, and that `queryDns` with `[1, 28]` settles both `A`-only and dual-stack hosts cleanly), while the paired local `::1` probe immediately caught the `pinnedFetch` IPv6 bracketing bug on HEAD `7277b65be1`.

**Cost**:
- ~1 s of read-only public DoH + HTTP probes at charting time (never added to `bun test` / CI).
- Leaves live post-Wrangler satellite domain behavior (immediately after Workers custom-domain attachment on a real Cloudflare zone) unproven until the next real deploy — explicitly recorded as a gap under signpost 4a and N7.

### Rejected options
- **(b) Park the chart until a real satellite domain is supplied**: Rejected because it contradicts N7 ("no test deploys, do your best"), N8 follow-up ("try doing it without me, pleas"), and signpost 4a ("that later run is not a done condition"), and gains nothing technically over proving standard DoH + no-follow HTTP/TLS against public hosts.
- **(c) A local server only**: Rejected because a local server alone never exercises the real outside operation (live `cloudflare-dns.com` and `dns.google` DoH JSON endpoints + `pinnedFetch` against real public edge IPs with real public TLS certificates and SNI), leaving the outside-operation requirement of signpost 4a unmet when a completely safe, free read-only proof exists. (Local servers remain the right mechanism for the leaf's deterministic red-first automated tests, not a replacement for the charting proof.)

### Evidence
- `better-than-training`, live read-only probe running `.claude/skills/_shared/libraries/cf-transport/transport.ts` (`queryDns` with `RESOLVERS` and `types: [1, 28]` + `pinnedFetch` with `redirect: "manual"`), measured 2026-12-03 on HEAD `7277b65be1`:
  - `http://github.com/`: `A=1 AAAA=0`, `status=301`, `location="https://github.com/"` (317 ms) — permanent redirect on plain `http://`.
  - `https://www.github.com/`: `A=1 AAAA=0`, `status=301`, `location="https://github.com/"` (140 ms) — permanent redirect on `https://www.` with TLS SNI pinning.
  - `http://example.com/`: `A=2 AAAA=2`, `status=200`, `location=null` (132 ms) — non-redirect `200` on `http://` (matches #855 apex symptom).
  - `https://www.example.com/`: `A=2 AAAA=2`, `status=200`, `location=null` (155 ms) — non-redirect `200` on `https://www.`.
  - `http://cloudflare.com/`: `A=2 AAAA=2`, `status=301`, `location="https://www.cloudflare.com/"` (133 ms) — permanent redirect to non-apex Location (must fail the apex-target check).
  - `https://www.deploy-lane-proof.invalid/`: `A=0 AAAA=0`, `nxdomain` on both resolvers for both `1` and `28` (40 ms) — unresolved `www` (matches #855 `www` symptom).
- `better-than-training`, local IPv6 loopback probe running `pinnedFetch` against `http://nonexistent.invalid:<port>/` on `::1`, measured 2026-12-03 on HEAD `7277b65be1`: unbracketed `"::1"` failed with `getaddrinfo ENOTFOUND nonexistent.invalid`; bracketed `"[::1]"` returned `301 https://site-1.example.test/`.
- `better-than-training`, `issues/chart/satellite-edge-check/forks/signposts.md` (4a, 5a(2)) and `issues/chart/satellite-live-edge/forks/edge-redirects.md` (`## Findings`), inspected 2026-12-03: no real satellite domain exists in `#855` or committed fixtures; 4a requires a charting proof for outside operations; 5a(2) permits read-only calls where a proof needs them.

### Pitfalls and removals
- **Public probe leaking into automated tests**: Relying on `github.com` or `example.com` in `bun test` creates network-dependent flaky CI. *Removal*: Record the public probe strictly as charting evidence; keep all automated tests in the leaf 100% local/deterministic (injected `doh`/`pinned` doubles, `offline-cloudflare`, and local loopback server).
- **Public probe only exercising IPv4 (`A`)**: Dual-stack public hosts return `A` first, so probing `a[0]` alone misses IPv6 pinning defects. *Removal*: Keep the local `::1` loopback probe in the proof record and as a unit test in `doh-pinned.test.ts` after fixing IPv6 bracketing in `pinnedFetch`.
- **Overstating what public hosts prove**: Public hosts do not prove live Cloudflare Workers custom-domain timing immediately after `wrangler deploy`, nor Cloudflare's `always_use_https` toggle or a real client zone's `www` Worker. *Removal*: State those exact exclusions explicitly in the charting proof record.

### Questions not asked by the fork
1. Should the charting proof also include one public `308` redirect (or is `301` on the public wire plus `308` in deterministic local unit tests sufficient, given identical HTTP status/Location handling and Cloudflare's `always_use_https` / `_redirects` Worker both emitting `301`)?
