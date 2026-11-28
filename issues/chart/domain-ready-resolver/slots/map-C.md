# Territory map: domain-ready-resolver (Slot C)

## Summary

`dev-cf-domain-purchase` still verifies zone delegation through a single OS stub-resolver call (`cloudflareTransport().resolveNs` -> `node:dns/promises` `resolveNs`), wired via `resolveNsDefault` in `domain-purchase-core.ts` and `finishSites` in `scripts/domain-ready.ts`. When the workstation's local resolver holds an RFC 2308 negative cache entry (`ENOTFOUND`) from before purchase or from an earlier run before TLD propagation, `adoptExistingZone` catches the lookup error and halts the site with `CF_ZONE_DELEGATION_MISMATCH`—even while public DNS already returns the Cloudflare nameservers.

This is **one cohesive leaf**. All three reasons behind the earlier `deploy-lane` Q4 rejection have been overturned by new evidence and subsequent changes (re-decided under 3a). Removing `resolveNs` from `CloudflareTransport` and moving `adoptExistingZone` onto `_shared/libraries/cf-transport` `queryDns` (RR type `2` / NS over Cloudflare + Google DoH), splitting unobtainable NS lookups from real nameserver mismatches, and updating the `offline-cloudflare` DoH seam to answer `type=2` from `state.zones` closes the last gating OS-resolver path in the framework.

---

## Grounding: inspected surfaces and uninspected gaps

**Inspected (whole code files and named sections):**
- `issues/chart/domain-ready-resolver/INTAKE.md` (report #871), `issues/chart/domain-ready-resolver/forks/signposts.md` (`## Question`, `## Taken`, `## Needs`)
- `issues/chart/deploy-lane/forks/public-liveness.md` (`## Question`, `## Taken`), `issues/chart/satellite-ops-fixes/forks/domain-ready.md` (`## Question`, `## Taken`), `issues/closed/go-live-domain-probe/chart/forks/resolution-path.md` (`## Question`, `## Taken`)
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (`HALT_CODES`, `PropagationRecord`, `resolveNsDefault`, `adoptExistingZone`, `buildAdoptionPurchaseLog`, `validateTerminalPurchaseLog`)
- `.claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts` (`runDomainReady`, `finishSites`), `scripts/purchase-domains.ts` (`runPurchase`), `scripts/check-domains.ts`, `libraries/early-check.ts`
- `.claude/skills/dev-cf-domain-purchase/data/purchase-log.schema.json`, `data/purchase-index.schema.json`, `SKILL.md`, `kit/quickref.md`, `subroutines/validation/verify-activation.md`, `subroutines/prep/adopt-existing-zone.md`, `subroutines/phases/per-network.md`
- `.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts`, `test/run-fixtures.ts`, `test/fixtures/recorded/zones-active.json`
- `.claude/skills/_shared/libraries/cf-transport/transport.ts` (`queryOne`, `queryDns`, `realTransport`, `cloudflareTransport`), `index.ts`, `cf-transport.test.ts`, `doh-pinned.test.ts`, `test-fixtures/doh/*.json`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` (`RESOLVERS`, `queryAddresses`, `resolveLivenessAddresses`), `subroutines/validation/preflight/index.ts`, `test/offline-cloudflare/index.ts` (`offlineFetch`, `offlineResolveNs`, `PRELOAD`), `test/offline-cloudflare/self-test.test.ts`, `test/deploy-core.test.ts` (top mock), `test/shutdown-core.test.ts` (top mock)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` (`createPublicAddressResolver`), `.claude/skills/dev-build-emdash/scripts/verify-go-live.ts` (`resolveGoLiveAddress`)
- `.claude/workflow/scripts/run-satellite-update-replay.ts` (`offlineControls`, `offlineWorld`, `purchaseExistingDomains`)

**Not inspected:**
- Live DoH JSON replies for `type=2` (NS) from `cloudflare-dns.com` and `dns.google` (existing recorded fixtures in `_shared/libraries/cf-transport/test-fixtures/doh/` cover only `type=1` A and `type=28` AAAA).
- Upstream domain-naming/research skills or consumer-repo logs from `essex-union-podiatry` (so the exact pre-purchase actor that warmed site-10's local negative cache is inferred from #871, not traced in consumer logs).

---

## Re-deciding `deploy-lane` Q4 under Signpost 3a

In `issues/chart/deploy-lane/forks/public-liveness.md` (2026-11-12), Q4 rejected moving `adoptExistingZone`'s `resolveNs` onto the shared DoH resolver for three recorded reasons: *"not liveness, no report names it, and domain-lane owns that function's next change"* (`## Taken`: *"outside this chart's destination and no report names it"*).

Testing each reason under Signpost 3a (re-decide against the earlier recorded reason; the new report is new evidence):
1. **"No report names it"** — **Overturned by #871.** Production network `essex-union-rahway-nj-2026-11` hit this exact failure on site-10: local `ENOTFOUND` cached before purchase halted `domain-ready.ts` with `CF_ZONE_DELEGATION_MISMATCH` while public DNS already returned the zone's nameservers.
2. **"Not liveness / outside that chart's destination"** — **No longer applies.** This chart (`domain-ready-resolver`) is scoped directly to `dev-cf-domain-purchase` and `_shared/libraries/cf-transport`.
3. **"domain-lane owns that function's next change"** — **Superseded.** `domain-lane` and `satellite-ops-fixes` (`domain-ready.md`) have already shipped `purchase-domains.ts` and `domain-ready.ts`. Moreover, `domain-ready.ts` now routes **every newly purchased domain** (not only existing-mode adoptions) through `adoptExistingZone` immediately after registration—precisely when local negative caches are hottest—widening the failure surface well beyond what existed on 2026-11-12.

**Result:** All three premises of the Q4 rejection are gone. **Settled by evidence alone** under 3a + 4a: Q4 flips to moving `adoptExistingZone` onto the shared public DoH resolver and deleting the OS `resolveNs` path.

---

## Fixing at the producer (Signpost 4a)

Two potential producers exist:

1. **The resolver path inside the framework (controllable producer):** `transport.ts` imports `resolveNs` from `node:dns/promises` and exposes `CloudflareTransport.resolveNs`, which `domain-purchase-core.ts` (`resolveNsDefault`) wires into `adoptExistingZone`. Removing `resolveNs` from `CloudflareTransport` (and `offlineResolveNs` from `offline-cloudflare/index.ts`), deleting the `node:dns/promises` import from `transport.ts`, and extending the static guard in `cf-transport.test.ts` (`"no production source resolves hostnames through node:dns lookup"`) to cover `dev-cf-domain-purchase` and ban `node:dns` / `resolveNs` eliminates the option that produces the miss.
   - Repo-wide grep for `node:dns` across `.claude/skills/` confirms only one other production file imports `node:dns/promises`: `dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` (`resolve4`, `resolve6`), which is an intentionally non-gating local-resolver diagnostic (`local: true`) per operator decision in closed #19 (`issues/closed/go-live-domain-probe/chart/forks/resolution-path.md`). Removing `transport.resolveNs` eliminates the **last gating OS-resolver call** in the framework.
2. **Whatever pre-populated the local negative cache (uncontrollable producer):** Neither `early-check.ts`/`check-domains.ts` nor `purchase-domains.ts` resolves candidate domains via DNS (they call `api.cloudflare.com` only). A negative entry in the workstation stub resolver can come from an operator browser tab, research tooling, or—critically—**an earlier `domain-ready.ts` run itself** executed seconds after registration before TLD delegation propagated. Because the workstation resolver is shared with external actors and prior runs, the framework cannot prevent local negative caches from forming; removing OS resolution from `domain-ready.ts` is the true producer fix.

---

## Material forks

### Fork 1 — Resolver set and transport deletion *(settled by evidence + 3a/4a)*
- **1a (Recommended):** Use Cloudflare (`https://cloudflare-dns.com/dns-query`) + Google (`https://dns.google/resolve`) DoH JSON (`type=2` NS) through `_shared/libraries/cf-transport` `queryDns`; delete `CloudflareTransport.resolveNs`, `node:dns/promises` in `transport.ts`, and `offlineResolveNs` in `offline-cloudflare/index.ts`; no OS fallback. Export one shared default resolver list from `cf-transport` (or reuse the same pair as `dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` `RESOLVERS`) so `dev-cf-pages-deploy` and `dev-cf-domain-purchase` do not drift (2a/1a).
- **1b:** Cloudflare DoH only (as in `dev-build-emdash/scripts/verify-go-live.ts`).
  - *Breaks/invites:* If the workstation's local resolver forwards to `1.1.1.1`, pre-purchase lookups can warm the same nearby `1.1.1.1` anycast PoP with an RFC 2308 negative cache, reproducing #871 against DoH; also creates a single-provider outage point.
- **1c:** 2-of-3 quorum including Quad9 (`dns.quad9.net:5053`, as in `dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts`).
  - *Breaks/invites:* Reintroduces stalls whenever one public resolver holds a negative cache or lags on a fresh TLD delegation; port `5053` is commonly blocked on corporate/restricted networks (`deploy-lane` Q1 already rejected both quorum and Quad9 for the pages lane).
- **1d:** Query the zone's `name_servers` directly, or walk TLD NS over UDP 53.
  - *Breaks/invites:* Querying Cloudflare's own `name_servers` is **semantically invalid**—Cloudflare's authoritative servers return NS records for a zone even when the parent TLD does not delegate to Cloudflare, turning the check into a no-op. Walking root -> TLD over UDP 53 breaks on port-53-blocked networks, duplicates recursive DNS logic, and breaks the HTTP-only `offline-cloudflare` seam.

### Fork 2 — Multi-resolver verdict rule: plain `queryDns` first-positive race vs match-aware / per-resolver evaluation
*(Genuine design fork; evidence narrows strongly toward 2a over 2b.)*

Look closely at `queryDns` in `transport.ts`: it races all resolvers and stops on the **first** `outcome.kind === "addresses"`, dropping the remaining resolver(s).
- **2a (Recommended — match-aware race or per-resolver `queryDns` calls):** Call `queryDns` per resolver (`resolvers: [r]`, `types: [2]`) in parallel (the same pattern `domain-readiness.ts` `createPublicAddressResolver` already uses) and accept as soon as **any** resolver returns an NS set equal to `zone.name_servers` (after `normalizeNameserver`), without waiting for a hung sibling; if neither matches, wait for both to settle (bounded by `perRequestCapMs`) so all resolver outcomes are known.
  - *Handles both:* (i) fresh-purchase negative cache on one resolver (NXDOMAIN doesn't stop the other), AND (ii) `existing`-mode NS migration where Resolver A still serves a cached *old* registrar NS RRset faster than Resolver B serves the new Cloudflare NS RRset.
  - *Preserves `queryDns` verbatim:* Zero behavioral change to `transport.ts` `queryDns`, so `liveness/index.ts`, `domain-readiness.ts`, and `verify-go-live.ts` are untouched.
- **2b — Single `queryDns({ resolvers: [CF, GOOGLE], types: [2] })` call:**
  - *Simpler:* Zero extra race code in `domain-purchase-core.ts`, and still solves #871 (because `nxdomain` is not positive, so `queryDns` waits for the other resolver).
  - *Breaks/invites later:* On `existing`-mode adoption right after an NS cutover (or re-registered expired domains), a fast cached *old* NS answer from one resolver wins `queryDns`'s first-positive race and drops the converged resolver's answer, falsely halting `CF_ZONE_DELEGATION_MISMATCH`. Also drops the second resolver's outcome when the first returns an answer.
- **2c — Require 2-of-2 resolvers to match:**
  - *Breaks/invites:* One public resolver holding an RFC 2308 negative cache or timing out blocks a correctly delegated domain—restoring the stall class.

### Fork 3 — Should a lookup failure and a real mismatch share one halt code?
*(Material fork; #871 and `domain-ready.ts` summary formatting point directly to splitting.)*

`domain-ready.ts` builds the top-level `NETWORK_INCOMPLETE` message from `${outcome.site_id}: ${outcome.code}` only (`finishSites`), omitting `message` and `context`. Today, `adoptExistingZone` emits `CF_ZONE_DELEGATION_MISMATCH` for both an exception from `resolveNs` and a non-matching NS set, which #871 specifically calls out (*"the code name points at the wrong problem"*).

- **3a (Recommended — 2 codes: real mismatch vs unverifiable/lookup failure):**
  - Keep `CF_ZONE_DELEGATION_MISMATCH` **exclusively** when at least one public resolver returned a non-empty NS RRset and no resolver's NS set matched `zone.name_servers` (real wrong delegation; waiting alone may not fix it).
  - Add one new halt code in `HALT_CODES` (e.g. `CF_ZONE_NS_LOOKUP_FAILED` or `CF_ZONE_DELEGATION_UNVERIFIABLE`) when **no** resolver returned an NS RRset (every resolver returned `nxdomain`, `no-answer`, or `failure`), recording every resolver's exact outcome (`nxdomain` / `no-answer` / failure error) in `context` and `message`.
  - *Blast radius (verified by grep):* No file outside `dev-cf-domain-purchase` references `CF_ZONE_DELEGATION_MISMATCH`, and no JSON schema enumerates `domain-purchase-core.ts` `HALT_CODES`. Changes stay within `domain-purchase-core.ts`, `per-network.md`, `adopt-existing-zone.md`, `verify-activation.md`, `run-fixtures.ts`, and `domain-ready.test.ts`.
  - *Why 2 codes over 3:* Mixed outcomes across two resolvers (e.g. Cloudflare `nxdomain` + Google `timeout`) require an arbitrary tie-breaker under 3 codes, and DNS `SERVFAIL` (`Status: 2`) is genuinely ambiguous between resolver failure and lame delegation/broken DNSSEC. Two codes give clean semantics with zero ambiguity while keeping `nxdomain` vs `no-answer` vs `failure` explicit per resolver in `context`.
- **3b — 3 codes:** Split `CF_ZONE_DELEGATION_MISMATCH` (wrong NS), `CF_ZONE_NS_NOT_FOUND` (clean `nxdomain`/`no-answer` — propagation pending), and `CF_ZONE_NS_LOOKUP_FAILED` (transport/HTTP/SERVFAIL blackout).
  - *Tradeoff:* Clearer machine distinction between "wait for propagation" and "DoH unreachable", at the cost of a precedence rule on mixed (`nxdomain` + `failure`) outcomes and an extra halt code to document and test.
- **3c — Keep 1 code (`CF_ZONE_DELEGATION_MISMATCH`):**
  - *Breaks/invites:* Leaves `NETWORK_INCOMPLETE` top-level summaries reporting `CF_ZONE_DELEGATION_MISMATCH` during DoH outages or post-purchase NXDOMAIN propagation lag, directly failing #871's complaint about misdiagnosis.

### Fork 4 — Dependency seam on `adoptExistingZone` / `RunDomainReadyOptions` and `PropagationRecord` truthfulness
*(Evidence favors 4a; 4b invites blind spots in tests.)*

- **4a (Recommended):** Replace `resolveNs?: ResolveNs` on `adoptExistingZone` and `RunDomainReadyOptions` with a DoH query dependency (`queryDns` / `doh?: CloudflareTransport["queryDns"]`, defaulting to `cloudflareTransport().queryDns`, with `fetcher` for DoH defaulting to `cloudflareTransport().fetch`—kept separate from the Cloudflare API `fetcher` so existing API-only stubs like `zonesStub` don't break or conflate API tokens with DoH). Record the actual answering DoH resolver URL(s) in `PropagationRecord.attempts` (replacing the hardcoded `resolver: 'system'`) while keeping `min_ttl_seconds: null` and `max_ttl_seconds: null` (unchanged `DohQueryResult` and `purchase-log.schema.json`).
  - *Why:* `adoptExistingZone` gets typed `DohOutcome`s directly (no throw-to-string loss of `nxdomain` vs `no-answer` vs `failure`), `propagation_check.attempts` stops falsely recording `'system'`, and `domain-ready.test.ts` / `run-fixtures.ts` exercise the actual DoH parsing and classification path against recorded real NS replies.
- **4b — Keep `resolveNs: (domain: string) => Promise<string[]>` signature and swap only `resolveNsDefault`:**
  - *Breaks/invites:* Either `resolveNsDefault` throws untyped errors (losing per-resolver `nxdomain` vs `failure` context and forcing `attempts[].resolver` to lie or hardcode a generic string), or it needs custom error classes just to smuggle `DohResolverOutcome[]` back out through `catch`. Worse, `domain-ready.test.ts` continues bypassing the DoH boundary completely.

### Fork 5 — Per-request DoH cap and single-check discipline *(settled by evidence + prior lock)*
- Keep **one check per site per run, no polling** (`issues/chart/satellite-ops-fixes/forks/domain-ready.md` Q3 = 3a; carried signpost 2a/5a: never fix by raising waits/polls).
- Pass a bounded `perRequestCapMs` (e.g. `5000` ms, matching `liveness/index.ts` `SETTLE_POLL_SECONDS`, rather than `30000` ms) so a hung DoH endpoint cannot stall a 10-site network while `domain-ready.ts` holds `purchase-domains.lock`.

### Fork 6 — Leaf split *(settled by evidence)*
- **One leaf.** `adoptExistingZone` (`resolveNsDefault`) is the sole production caller of `CloudflareTransport.resolveNs` across `.claude/`. Switching `adoptExistingZone` to DoH **must** ship together with the `offline-cloudflare/index.ts` `type=2` update (otherwise `run-satellite-update-replay.ts` fails immediately), and deleting `CloudflareTransport.resolveNs` + extending `cf-transport.test.ts`'s static guard in the same leaf satisfies 4a atomically without touching the same 4 files twice.

---

## Practitioner questions (DNS, registrars, RFC 2308, public resolvers)

1. **What if the public resolvers themselves negatively cache a freshly purchased domain (RFC 2308)?**
   - For `.com` (Verisign), the TLD SOA `MINIMUM` is 900s (15m); other TLDs vary from 300s to 3600s+. If `domain-ready.ts` runs immediately after `purchase-domains.ts` before the TLD zone publishes the delegation, *both* `1.1.1.1` and `8.8.8.8` can cache `NXDOMAIN`. Public DoH eliminates workstation stub-cache poisoning (#871) and any single-provider cache skew, but cannot magic away an unpropagated TLD or dual-provider negative cache—which is why separating the halt code and surfacing per-resolver `NXDOMAIN` is essential so the operator knows to wait and rerun.
2. **Why does Cloudflare `GET /zones` show `status: "active"` while DNS still fails?**
   - For Cloudflare Registrar registrations, Cloudflare creates/activates the zone on its own infrastructure while TLD registry publication or recursive negative caches are still settling (or the local stub already cached `ENOTFOUND` before purchase). Checking `zone.status === 'active'` alone is not proof that public delegation is visible, so keeping the public NS check remains valuable—provided it queries public DNS, not the local stub.
3. **Why not query `zone.name_servers` directly to bypass all caches?**
   - Because Cloudflare's assigned authoritative nameservers (`*.ns.cloudflare.com`) answer `NS` for the zone regardless of whether the parent TLD actually points to them. That would falsely pass an undelegated or hijacked `existing`-mode domain.
4. **How do real Cloudflare and Google DoH JSON replies format `type=2` (NS)?**
   - Both accept `?name=<domain>&type=2` with `Accept: application/dns-json` and return FQDN strings with trailing dots in `Answer[].data` (`"pat.ns.cloudflare.com."`), whereas Cloudflare's `GET /zones` `name_servers` omits trailing dots. `normalizeNameserver` in `domain-purchase-core.ts` already lowercases and strips trailing dots, and `queryOne` already filters `answer.type === 2 && typeof answer.data === "string"` (ignoring RRSIGs or other RR types). Still, this must be proved with live captured fixtures before handoff.
5. **What about `SERVFAIL` (`Status: 2`), `NOANSWER` (`Status: 0`, empty `Answer`), and empty `zone.name_servers`?**
   - `SERVFAIL` happens on both resolver errors and DNSSEC/lame-delegation breakage (`queryOne` maps it to `kind: "failure"` with the status code). `NOANSWER` happens on subdomains or empty non-terminals (`queryOne` maps it to `kind: "no-answer"`). Neither should be misreported as `CF_ZONE_DELEGATION_MISMATCH`. Also guard `expected.size > 0` in `adoptExistingZone`: today `expected.size === actual.size` would treat two empty sets as a match if a malformed zone reply ever had `name_servers: []`.
6. **What about `existing`-mode domains transitioning nameservers?**
   - Old registrar NS TTLs are frequently 24–48 hours. One public resolver may serve the old NS set while the other already serves Cloudflare's NS set; Fork 2a avoids false `CF_ZONE_DELEGATION_MISMATCH` during that window.
7. **Could a restricted host block one or both DoH endpoints?**
   - Dual providers on standard HTTPS/443 (`cloudflare-dns.com` and `dns.google`) survive single-provider blocks or outages. If both are blocked, failing with a distinct lookup-failure halt code naming both resolver errors is far better than silently falling back to the OS resolver (which would reintroduce #871 whenever DoH blips).

---

## Lifetime pitfalls (what each choice breaks or invites later)

- **Silent breakage of `run-satellite-update-replay.ts` via `offline-cloudflare/index.ts`:** `offlineFetch` currently returns positive DoH answers **only** when `queryType === 1` and returns `Status: 3` (NXDOMAIN) for every other type. Moving `adoptExistingZone` to DoH `type=2` without teaching `offlineFetch` to answer `queryType === 2` from `state.zones[].name_servers` (with trailing dots, honoring `controls.doh` overrides) will break the offline satellite replay's `purchaseExistingDomains` phase.
- **Stale `node:dns/promises` mocks and incomplete static guard:**
  - `dev-cf-pages-deploy/test/deploy-core.test.ts` and `test/shutdown-core.test.ts` both mock `node:dns/promises` with a `resolveNs` stub because `transport.ts` imported it. Check and clean up those mocks once `transport.ts` drops `node:dns/promises`.
  - `cf-transport.test.ts`'s static guard currently scans only `cf-transport` and `dev-cf-pages-deploy` for `lookup`. Leaving `dev-cf-domain-purchase` and `resolveNs` outside that guard invites regressions back to `node:dns`.
  - `offline-cloudflare/self-test.test.ts` directly probes `transport.resolveNs("example.test")`; it must be updated to probe DoH `type=2` via `transport.queryDns` (and `redeploy-reconcile.test.ts` asserts zero `kind: "dns"` calls, which remains true).
- **Redundant/contradictory tests (2a/5a):** `dev-cf-domain-purchase/test/run-fixtures.ts` currently asserts `'adoption treats unresolvable nameservers as a delegation mismatch'` and checks an explicit `HALT_CODES` list; `domain-ready.test.ts` injects a mock `resolveNs` that never exercises DoH. Both must be updated (and obsolete OS-resolver assertions deleted) so tests prove the new DoH and halt-code criteria directly.
- **Dishonest `propagation_check` audit trail:** Leaving `resolver: 'system'` in `adoptExistingZone` after migrating to DoH writes false operational evidence into `purchase_log.json`. `purchase-log.schema.json` allows open objects in `propagation_check.attempts[]`, and `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` only checks `propagation_check?.all_resolved === true`, so recording real DoH resolver URL(s) breaks no downstream consumer.
- **Drift in `DohOutcome` field naming:** `transport.ts` names `DohOutcome`'s payload `addresses: string[]`. Renaming it to `records` would churn `liveness/index.ts`, `domain-readiness.ts`, `verify-go-live.ts`, and their tests for zero functional gain; keeping `addresses` avoids cross-skill churn.
- **Over-reaching into `dev-cf-workers-deploy`:** `domain-readiness.ts` intentionally uses `node:dns/promises` (`resolve4`/`resolve6`) as a separate non-gating local diagnostic (`local: true`, operator decision in #19). Do not touch it in this leaf.

---

## Outside operations a leaf calls (for door proof before handoff)

| Operation | Auth / Spend | Status | What the door needs to prove / capture |
|---|---|---|---|
| `GET https://cloudflare-dns.com/dns-query?name=<domain>&type=2` (`Accept: application/dns-json`) | None / $0 | **New for this repo** (only `type=1` and `type=28` captured in `cf-transport/test-fixtures/doh/`) | Live capture of positive apex NS (`Status: 0`, `Answer[].type === 2`, trailing dots), NXDOMAIN (`Status: 3`, e.g. `.invalid`), and optionally non-delegated subdomain NOANSWER (`Status: 0`, empty `Answer`) for recorded parse-boundary fixtures. |
| `GET https://dns.google/resolve?name=<domain>&type=2` (`Accept: application/dns-json`) | None / $0 | **New for this repo** (only `type=1` captured in `cf-transport/test-fixtures/doh/`, previously curled without `Accept` header) | Same live captures (positive apex NS, NXDOMAIN, optional NOANSWER) **with** `-H 'accept: application/dns-json'` matching `queryOne` verbatim. |
| `GET https://api.cloudflare.com/client/v4/zones?account.id=<id>&name=<domain>` | Bearer token (read-only) / $0 | **Already proved & recorded** (`dev-cf-domain-purchase/test/fixtures/recorded/zones-active.json`, 2026-11-20) | Unchanged by this leaf; no new Cloudflare API proof or key needed (`signposts.md` `## Needs`). |
| *(Removed)* OS stub `node:dns/promises` `resolveNs` | None / $0 | **Deleted** | Proven absent in production sources by `cf-transport.test.ts` static guard and offline seam tests. |
