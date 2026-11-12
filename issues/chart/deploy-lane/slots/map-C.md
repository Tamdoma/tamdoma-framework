# Territory map: deploy-lane, slot C

## 1. Verified at HEAD

#588, all claims true:
- `reconcilePendingSite` `activated()` (`dev-cf-pages-deploy/scripts/deploy-core.ts:709-722`) halts `DEPLOY_RECONCILE_DIST_CHANGED` when current dist or build-record hash differs from the pending attempt. The halt clears nothing: pending file stays, ledger stays `deploying`, and each rerun appends another failed `09-deploy` / `DEPLOY_PENDING_RECONCILIATION` entry (`recordReconcileHalt`).
- `resetPendingAttempt` (line 659) is reached only for: no active deployment, active version is the predecessor, or first publication with no recorded version id (the #562 fix, commit `1a59be7c35`). No operator reset command exists. `kit/quickref.md:73` lists the code with no remedy.
- Refinement: `run-network.ts:173` captures the halt per site and continues, ending `NETWORK_INCOMPLETE`. Other sites proceed. The affected sites still have no way forward on any rerun.
- The test `redeploy-reconcile.test.ts:264` ("dist change while pending halts DEPLOY_RECONCILE_DIST_CHANGED") encodes the defect as expected behavior. Under signpost 3a it changes with the fix.
- `finishActivatedDeploy` cannot adopt a changed dist: URL smoke reads the current `run.distPath`, but the deploy log and snapshot stamp `pending.attempted_*_hash`. Adopting would smoke new URLs against the old live Worker and record false evidence.
- The operator workaround in the report is exactly `resetPendingAttempt` semantics, and it worked in production (all 10 sites live after). That is the strongest evidence for the fix shape.

#608, claims true and wider than reported:
- Liveness settle calls `transport.lookup` (`subroutines/validation/liveness/index.ts:31`), which is `dnsLookup` from `node:dns/promises` (`_shared/libraries/cf-transport/transport.ts:22`), the OS resolver. `liveness.md:84` even documents "resolve through the system resolver".
- Wider 1: the fetch after settle, and every URL-smoke fetch, use `transport.fetch` (global fetch), which also resolves through the OS. Fixing only the settle lookup moves the stall into the fetch loops (liveness: 60 attempts with 30 s backoff).
- Wider 2: `transport.resolveNs` (same OS path) feeds `adoptExistingZone` in the purchase lane (`dev-cf-domain-purchase/libraries/domain-purchase-core.ts:238,778`), which halts `CF_ZONE_DELEGATION_MISMATCH` on resolve failure. The purchase lane does not re-check through DoH in code; the DoH re-checks in the intake were manual.
- Wider 3: two more DoH copies already exist beyond the #19 sibling. `dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` (`fetchDohAddresses`, Cloudflare + Google + Quad9, TLS-probes each candidate IP with SNI, pinned `https.request` route probe) and `dev-build-emdash/scripts/verify-go-live.ts` (Cloudflare DoH + `curl --resolve`). Neither is shared.
- This machine, 2026-11-12: `/etc/resolv.conf` is the systemd stub `127.0.0.53` (`resolvectl status`, upstream 1.1.1.1 DoT). So `dns.resolve*` (c-ares) also hits the stub cache. Switching `lookup` to `resolve` does not escape the negative cache. Only a public-resolver query that bypasses the stub (DoH) does.
- Recorded free replies, 2026-11-12: Cloudflare DoH and Google DoH both return A records for `elkgrovefootnotes.com` but different Cloudflare anycast IPs (`188.114.97.8` vs `.97.12`); an unregistered name returns `Status:3` with an SOA authority section. Consequence: never require cross-resolver IP equality; require one working address.

Consumer artifacts: searched `/home/ivan/Work/personal/MDConsultingNY/` and `/home/ivan/Work` for `deploy_pending.json` / `deploy_error.json` from the two origin networks; none found on this machine. Proofs below rely on in-repo recordings instead.

## 2. Mechanisms

M1 (#588): `deploy_pending.json` is a write-ahead log, but reconcile treats "activated, then inputs changed" as a conflict instead of a superseded attempt. The only exits are finish (needs the attempted dist, which a rebuild overwrites in the single mutable `07-build/dist/`) or reset (gated on not-activated). A rebuild, the normal response to a halt, destroys the only state finish can accept, so outside state (Worker live with old content) and inside state (ledger `deploying`, no log) diverge permanently.

M2 (#608): liveness asks the one resolver the workflow itself poisons. Purchase and probes on this machine look the name up before its records exist, the stub caches NXDOMAIN for the SOA negative TTL, and deploy minutes later polls that cache and fetches through it. Fresh-domain deploys are the normal case in this lane, so the stall is built into the purchase-then-deploy order, not an edge case.

## 3. Material forks

F1. Activated attempt + changed dist: what happens?
- O1 Adopt and finish. Breaks evidence (section 1), and converges only on a later run. Rejected.
- O2 Supersede in the normal run: reset the pending attempt and let the same run deploy the current dist as a fresh attempt. `run-network.ts` re-reads the ledger after reconcile, and `domain_ready` / `live` are deployable states, so no new entry point is needed. Old content stays live until the redeploy minutes later; it has been live since activation, so no new exposure. Proven by the operator workaround. Pick O2.
- O3 Operator reset command. Adds a second path to the same state change and needs the operator to know it exists. Rejected as the primary path.

F2. Where does a fresh live-redeploy attempt get `previous_version_id`? Today from `priorLog._deployment_id`. After a supersede (F1-O2), the prior log names the predecessor, not the superseded active version, so a second pre-activation halt reconciles to `DEPLOY_RECONCILE_UNRELATED_VERSION` and the no-exit class returns. Pick: read it from live outside state (`readActiveDeployment`, already in the reconcile toolkit) when starting a live redeploy. Live outside state wins (7a), and it also fixes any stale-log drift. Cost: one `deployments status` call per live redeploy; the offline replay stub already answers that argv.

F3. Scope of auto-recovery: only `DIST_CHANGED`, or also `DEPLOY_RECONCILE_UNRESOLVED` and `DEPLOY_RECONCILE_UNRELATED_VERSION` (both halt forever today, the #562 family)? Keeping those halts protects a manual deploy made outside the skill. But any normal run overwrites the Worker anyway, and the pending record proves the skill owns `worker_name`. Pick: reset and redeploy for all three, recording the displaced version id in the phase-log entry for audit. This removes three halts, so it is a change to what blocks and needs an N4 operator row. If the operator says no, F3 falls back to DIST_CHANGED only and the other two keep needing a remedy in quickref.

F4. Which public source decides DNS? Authoritative nameservers are freshest, but the intake's purchase run shows resolvers disagreeing for 15 minutes during delegation, and authoritative answers do not prove what the public sees. `dns.resolve` with explicit public servers bypasses the stub but is UDP and still leaves fetching unpinned. Pick: DoH JSON to Cloudflare, Google and Quad9 (the domain-readiness set), decided by "at least one resolver returns an address that passes a TLS probe for the hostname". System resolver stays only as a recorded diagnostic, never deciding (domain-readiness already models this with `local: true` excluded from its working count).

F5. Fetch path after settle: leave global fetch (broken per M2), pin connections to the DoH-verified address with SNI and Host preserved (the `https.request` pattern in `domain-readiness.ts`), or spawn `curl --resolve` per URL (emdash pattern; heavy for URL smoke at concurrency 8). Pick: one shared pinned-fetch helper. URL smoke fetches with redirects off, so same-host pinning suffices there; liveness follows redirects, so the helper must re-resolve per hop like `createRouteProbe` does.

F6. Where the shared part lives: new `_shared/libraries/public-dns/` (DoH address and NS resolution + pinned fetch), or inside `cf-transport`, or move `domain-readiness.ts` wholesale (it is a full readiness classifier for a different job; rejected). Pick: the small shared module; `domain-readiness.ts` and `verify-go-live.ts` consume it and drop their DoH copies, the purchase lane's `resolveNs` default and liveness move onto it. `transport.lookup` then has no production caller and is deleted from the transport and the offline seam (F7 in section 7).

## 4. Practitioner questions and pitfalls

- Public resolver lag vs authoritative: during delegation, public resolvers disagree (intake, purchase run). The any-one-working rule (F4) covers it. The settle timeout stays a config value (default 1800 s); polling DoH every 5 s is up to 360 queries per resolver per site, so poll resolvers round-robin or back off, and record per-resolver errors like `domain-readiness.ts` does.
- DoH outage: three independent providers, errors are data not halts unless all fail. A DoH failure must not fall back to the OS resolver silently; that reintroduces M2. Fail loud with the per-resolver errors in the halt context.
- Anycast: resolvers legitimately return different Cloudflare IPs (recorded above). Pin to one TLS-verified address; do not compare sets.
- IPv6: `getent` returns AAAA first for the origin domain. Domain-readiness queries A and AAAA but probes only IPv4 candidates. Keep that; a v4-pinned probe proves liveness even if local v6 routing is broken.
- Fresh custom-domain TLS: the certificate may lag DNS. A pinned fetch fails TLS where OS fetch would too; existing liveness retries cover the wait. Do not weaken TLS verification to pass.
- Negative TTL size: RFC 2308 sets negative cache TTL from the SOA MINIMUM; observed stalls of 15 to 30 minutes match. systemd-resolved maintains the cache and `resolvectl flush-caches` clears it (man page, this machine), which is why the workaround worked.
- Split-horizon: satellite custom domains are public Cloudflare zones, so public DNS is the correct source. The Tailscale search domain in `resolv.conf` does not apply.
- Idempotent re-activation: a fresh attempt uploads a new version (live path) or runs `wrangler deploy` over the existing Worker (first-publication path). Both overwrite safely; no adoption of an unproven version is needed.
- Ledger consistency: supersede must append exactly one failed `09-deploy` entry for the dead attempt (`resetPendingAttempt` already does this) and must not leave a deploy log or snapshot claiming the superseded version. `deploying -> domain_ready` and `deploying -> live` are both legal transitions (`satellite-network/lib/site-state.ts:25`); reset returns to `pending.prior_state` as today.

Sources (tier, path/URL, read 2026-11-12): official, Node DNS docs, "`dns.lookup()` uses the operating system facilities to perform name resolution", https://nodejs.org/api/dns.html. Official, RFC 2308 negative caching and SOA MINIMUM, https://www.rfc-editor.org/rfc/rfc2308.txt. Official, Cloudflare Wrangler `deployments status` and `versions view`, https://developers.cloudflare.com/workers/wrangler/commands/workers/. Machine, `resolvectl status` and `/etc/resolv.conf` stub; `man systemd-resolved.service` cache and flush. Recorded live replies, DoH GETs above. In-repo, `test/_helpers/wrangler-replay.ts` and `test/offline-cloudflare/index.ts` header: wrangler 4.54.0 recordings replayed offline.

## 5. Proposed split

L1 Shared public-DNS part: `_shared/libraries/public-dns/` with DoH A/AAAA/NS resolution across the three providers and a pinned HTTPS fetch (SNI/Host preserved, per-hop re-resolve). `domain-readiness.ts` and `verify-go-live.ts` consume it and delete their copies. Checkable alone against recorded DoH replies. No dependencies.
L2 Deploy and purchase lanes decide from public DNS: liveness settle + liveness fetch + URL smoke on L1; purchase `adoptExistingZone` NS check on L1; `transport.lookup` deleted. Checkable: a test where OS lookup fails forever but the DoH fixture resolves and the pinned fetch returns the page. Depends on L1.
L3 Reconcile supersede: F1-O2 + F2 (+ F3 if the operator approves), flip the `redeploy-reconcile.test.ts:264` expectation to "reset, redeployed live with the new dist in the same run, pending gone", remove or re-document the halt codes in `halt-codes.ts`, `data/deploy-error.schema.json` and `kit/quickref.md`. Independent of L1/L2; can run in parallel.

## 6. Outside operations and smallest proofs

- `wrangler deployments status --json` and `versions view --json`: already recorded (wrangler 4.54.0 replay fixtures drive all 25 redeploy-reconcile tests offline). L3, including the F2 status call, is provable with no token. N7 (a live Workers test target) is not needed; recommend A close that row for this chart.
- DoH GETs (Cloudflare, Google, Quad9): free and unauthenticated. Smallest proof: today's recorded replies (A-record answer and `Status:3` NXDOMAIN with SOA) kept as fixtures at the parse boundary, plus one free live re-read at leaf time. Commit fixtures under a non-client name or anonymize per N6.
- Pinned HTTPS GET to a live satellite domain: one free GET `/` to a DoH-returned IP expecting 200 and a title. Already covered by the session's free-reads note.
- No Cloudflare API token call, no purchase, no paid call in any leaf.

## 7. Redundant parts that can go

- `fetchDohAddresses` in `domain-readiness.ts` and the DoH block in `dev-build-emdash/scripts/verify-go-live.ts`, replaced by L1.
- `transport.lookup` and its offline-seam branch (sole production caller is liveness).
- `DEPLOY_RECONCILE_DIST_CHANGED` halt, its schema enum entry, quickref line and defect-encoding test (with F3 approved, also `DEPLOY_RECONCILE_UNRESOLVED` and `DEPLOY_RECONCILE_UNRELATED_VERSION` as halts; the codes survive at most as phase-log reasons).
- The `resolvectl flush-caches` workaround and the "system resolver" sentence in `liveness.md:84`.
- Considered and kept: the two-phase settle-then-fetch shape. Settle timeout and fetch attempts are separate config policies; merging the loops saves little and blurs which policy fired.

Most important: L3 needs no new mechanism, only permission to use the reset that already exists and already worked in production; L2 is not done until the fetches, not just the settle lookup, stop using the OS resolver.
