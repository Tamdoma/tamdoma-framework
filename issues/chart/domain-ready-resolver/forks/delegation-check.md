# Delegation check reads public DNS

## Question

Q1. Where does `adoptExistingZone`'s nameserver check get its answer?
- a Cloudflare and Google DNS over HTTPS through the shared `cf-transport` `queryDns`, type 2, no OS fallback; the purchase lane's two-resolver list stated once in its core and passed by the caller.
- b Keep the OS resolver and retry or wait.

Q2. How are the resolver answers turned into a verdict?
- a One `queryDns` call per resolver, both awaited (each capped at 5000 ms); pass when any resolver returns exactly the zone's set; mismatch when some resolver returned a set and none matches; otherwise the new code; every resolver's attempt recorded.
- b One racing call with both resolvers.
- c Both resolvers must match.

Q3. Do "could not check" and "wrong nameservers" share one halt code?
- a Two codes: `CF_ZONE_DELEGATION_MISMATCH` only for an answered, different set (message prints each resolver's set and says a recent change needs a later rerun); new `CF_ZONE_DELEGATION_UNVERIFIED` when no resolver returned a set, naming each resolver's outcome. Both keep log and state unchanged and say rerun later.
- b One code, better message.
- c Three codes (NXDOMAIN and resolver failure apart).

Q4. What is removed and how do tests reach the check?
- a `queryDns`-typed dependency on `adoptExistingZone` and `RunDomainReadyOptions`; delete `ResolveNs`, `resolveNsDefault`, `CloudflareTransport.resolveNs`, the `node:dns` import in `transport.ts`, `offlineResolveNs` and its `dns` call kind, and tests covering only those; `offlineFetch` answers type 2 from its zones; both modes keep the check; no new static guard.
- b Keep `ResolveNs` and swap the default body.

### Carries

- Signposts (forks/signposts.md Taken): 2a carried (one home per fact; a wait raise is never a fix; new walks only), 3a (re-decide an earlier rejection on new evidence), 4a (fix at the producer).
- Earlier rejection: issues/chart/deploy-lane/forks/public-liveness.md Taken Q4 (`adoptExistingZone` keeps `resolveNs`: "not liveness, no report names it, and domain-lane owns that function's next change"). Same fork Q3 and its query-shape correction: the shared DoH query takes resolver list, record types and per-request cap from the caller.
- Closed #19 operator decision (issues/closed/go-live-domain-probe/chart/forks/resolution-path.md): the Workers lane keeps its local resolver diagnostic; not touched here.

## Findings

Merged notes: slots/map-merged.md (from slots/map-{A,B,C}.md, written blind); rebuttals slots/map-rebuttal-{B,C}.md.

- better-than-training, code at HEAD 5351fc6f3f read 2026-11-24: `adoptExistingZone` (`dev-cf-domain-purchase/libraries/domain-purchase-core.ts`) reads NS through `resolveNsDefault` = `cloudflareTransport().resolveNs` = `node:dns/promises` `resolveNs`; a throw and a different set both halt `CF_ZONE_DELEGATION_MISMATCH` (A,B,C). `domain-ready.ts` `finishSites` `lookup` is the only caller, for both modes, one read per site per run (A,B,C). `queryDns` reads type 2 unchanged and keeps only the first positive per type (A,B,C). `offlineFetch` answers DoH only for type 1 (B,C); `redeploy-reconcile.test.ts` asserts on the `dns` call kind (C rebuttal 1). `purchase-log.schema.json` `attempts` items are free objects; pages preflight reads only `all_resolved` (A,B,C). `NETWORK_INCOMPLETE` prints only `site_id: code` (C).
- better-than-training, RFC 2308 section 5 and probe: `.com` SOA minimum 900 s, so any resolver that was asked caches NXDOMAIN up to 15 minutes (A,B,C). The first domain-ready run can itself create that public entry (B rebuttal B5); the new code reports it, no wait is added.
- Stale positive after an outside nameserver change can last hours (B probe: 78645 s on Cloudflare, 21600 s cap on Google); mismatch is then true as seen, so its message prints each set (B rebuttal B6).
- Re-decision of deploy-lane Q4 under 3a: "no report names it" is false now (#871); "domain-lane owns the next change" is spent (domain-lane Handed off 2026-11-12, no open leaf touches `domain-purchase-core.ts`, grep 2026-11-24); "not liveness" stays true but stopped being a reason once the same failure reached this lane (B rebuttal B8). Reversed to "move".
- Differences resolved by A: resolver list home (C: shared export) vs caller value (A,B; deploy-lane Q3); early accept (C) vs wait for both (A,B: the cap bounds the wait, and early accept makes the record depend on arrival order, C rebuttal 2 agrees they are coupled); static guard extension (C) vs none (A,B: deleting the member makes any call a type error); empty `name_servers` guard (C) vs none (B: `queryOne` returns `no-answer` for zero rows, so an `addresses` set is never empty and cannot equal an empty zone set).
- New mode keeps the read (B F6, C practitioner 2): `status: "active"` alone does not prove public delegation.

## Charting proofs

- Observation 1 (free). Command: scratch script calling `queryDns({ hostname, resolvers: [r], types: [2], perRequestCapMs: 5000, fetcher: fetch })` once per resolver, from `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/cf-transport/transport.ts`; plus `curl -H 'accept: application/dns-json' 'https://cloudflare-dns.com/dns-query?name=com&type=SOA'` and the Google NS query for an unregistered name. Inputs: `cloudflare.com`, `zz-no-such-name-4k7q2.com`. Identity: none (unauthenticated). Version: bun 1.4.5, framework HEAD 5351fc6f3f. Date: 2026-11-24T15:49:53Z. Result: both resolvers returned `addresses` with five `nsN.cloudflare.com.` names (trailing dot, different order); both returned `nxdomain` for the unregistered name; `com` SOA minimum 900. Cleanup: scratch script deleted; no write. Limits: no freshly registered domain; does not show a public resolver holding a negative cache; does not capture committed fixtures.
- Observation 2 (free, B, map-B E5/E6, 2026-11-24T15:51Z): `example.com` NS through `queryDns` per resolver returned the two `*.ns.cloudflare.com.` names at both; an unregistered `.com` returned `nxdomain`; one call with both resolvers kept one outcome. Identity none. Limits as above.
- Observation 3 (free, local key part). Command: `bun run test:cf-domain-purchase`; `bun test --isolate` over `cf-transport.test.ts`, `doh-pinned.test.ts`, `offline-cloudflare/self-test.test.ts`, `redeploy-reconcile.test.ts`. Identity: door seat A, no credential. Version: framework 5351fc6f3f, bun 1.4.5. Date: 2026-11-24. Result: fixtures exit 0; unit 89 pass 0 fail; transport and seam 67 pass 0 fail. Cleanup: none needed. Limits: current OS-resolver behavior only.

## Taken

A's pick under full autopilot, 2026-11-24: 1a 2a 3a 4a.

- Q1 1a. Cloudflare (`https://cloudflare-dns.com/dns-query`) and Google (`https://dns.google/resolve`) DoH JSON, type 2, through `queryDns`; no OS fallback; the list is a constant in the purchase core passed by the caller. Decided by 4a (remove the rule that makes the miss) and 3a (deploy-lane Q4 reasons are gone). Rejected 1b: a wait is never a fix (2a) and the local cache stays in the path; TLD servers over UDP 53 (deploy-lane 1c); the zone's own nameservers (answer regardless of delegation, C); Registrar API or RDAP (B: new authenticated or per-TLD boundary). Standing dissent: C would export a shared resolver list from `cf-transport`.
- Q2 2a. One call per resolver, both awaited, each capped at 5000 ms; pass when any resolver returns exactly the zone's set (compared with `normalizeNameserver`, as sets); mismatch when at least one resolver returned a set and none equals it; otherwise unverified. Every resolver's attempt is recorded. Decided by 2a (no waits beyond the per-request cap) and the race defect. Rejected 2b: arrival order decides; 2c: one lagging resolver restores #871. Standing dissent: C proposed early accept on first match (withdrawn as coupled to the record in rebuttal 2).
- Q3 3a. `CF_ZONE_DELEGATION_MISMATCH` only for an answered, different set; its message names each resolver's set and says a recent nameserver change needs a later rerun. New `CF_ZONE_DELEGATION_UNVERIFIED` when no resolver returned a set, its context naming each resolver's outcome (`nxdomain`, `no-answer` or the failure error). Both halt the site with log and state unchanged; rerun later; no poll. Rejected 3b: the operator sees only the code name first; 3c: same operator step, needs a tie-breaker on mixed outcomes.
- Q4 4a. `adoptExistingZone` and `RunDomainReadyOptions` take a `CloudflareTransport["queryDns"]`-typed dependency defaulting to `cloudflareTransport().queryDns`; delete `ResolveNs`, `resolveNsDefault`, `CloudflareTransport.resolveNs`, the `node:dns/promises` import in `transport.ts`, `offlineResolveNs` and the `dns` call kind (updating `redeploy-reconcile.test.ts`), and tests covering only those (the live `ENOTFOUND` case in `cf-transport.test.ts`, `self-test.test.ts`'s `resolveNs` probe, the `resolveNs` member in `deploy-core.test.ts` and `shutdown-core.test.ts` stubs, `run-fixtures.ts` "unresolvable nameservers as a delegation mismatch"). `offlineFetch` answers type 2 from `state.zones[].name_servers`. `propagation_check.attempts` holds one entry per resolver (resolver URL, outcome kind, nameservers when present, timestamp); `all_resolved` true only on pass; no schema change. Both modes keep the check. No new static guard (removal is the fix, 4a). Rejected 4b: a list or throw cannot carry per-resolver outcomes. Standing dissent: C would extend the existing static guard and add an empty `name_servers` guard.
- Bound source: 5000 ms per-request cap is the pages lane's settle poll cap (`dev-cf-pages-deploy/subroutines/validation/liveness/index.ts`); it is a process bound, not a fix.

Correction, A, 2026-11-24, after the focused final check (slots/final-check-{B,C}.md); binding where it changes the answer above:

- Q4 test edits (B K1, C 1-2): tests that cover the removed path among other things are trimmed in place, not deleted. `cf-transport.test.ts` "transport falls back to the current global fetch and node:dns without a preload" loses only its `resolveNs` line and is retitled; "transport returns the registered preload transport verbatim" loses the `resolveNs` member and assertion. `offline-cloudflare/self-test.test.ts` loses the `transport.resolveNs("example.test")` probes and their stdout expectations in "preload answers api, liveness, doh and pinned; unmatched requests are recorded and fail" and "argv --preload loads the offline transport from a path with space, #, % and +", and its `call.kind === "dns"` assertion goes with the call kind. Only `run-fixtures.ts` "adoption treats unresolvable nameservers as a delegation mismatch" is deleted whole (false expectation).
- Q2/Q4 record scope (B K2): `propagation_check.attempts` (one entry per resolver) is written only on pass, as today; on a halt the log stays unchanged and each resolver's outcome lives in the halt's message and context.
- Q4 offline twin (B K3): `offlineFetch` answers type 2 only for an exact `state.zones[].name` match, with that zone's `name_servers` plus trailing dots, and honors `controls.doh[name]` (NXDOMAIN) so the unverified case can be produced offline. This adds a twin mechanism; its check is the leaf review (slots/leaf-review-{B,C}.md).
