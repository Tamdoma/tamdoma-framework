# Map B: domain-ready-resolver (#871)

Written blind by slot B, 2026-11-24. No other seat's map read.

## Position

Move the NS read in `adoptExistingZone` from the OS resolver to the shared public DoH query, ask each resolver separately, and give "no resolver returned an NS set" its own halt code. Delete the OS `resolveNs` path from the transport and its offline twin. One leaf.

A public resolver also caches a negative answer (E5, P1). The resolver move shrinks the miss. The halt code split is what makes the rest honest.

## Evidence

Paths are under `.claude/skills/` unless they start with `issues/`.

- E1 `dev-cf-domain-purchase/libraries/domain-purchase-core.ts` `adoptExistingZone`: after the zones GET and the `active` check it calls `resolveNs(domain)` inside a try. Any throw returns `CF_ZONE_DELEGATION_MISMATCH` "could not be resolved" with `resolver: 'system'` and `resolve_error`. A set difference returns the same code. Success writes `propagation.attempts: [{ resolver: 'system', nameservers, timestamp }]` and `all_resolved: true`.
- E2 Same file, `resolveNsDefault` calls `cloudflareTransport().resolveNs`. `_shared/libraries/cf-transport/transport.ts` `realTransport.resolveNs` is `node:dns/promises` `resolveNs`. This closes the INTAKE's "not inspected" item. On this host `/etc/resolv.conf` names `127.0.0.53` (the systemd-resolved stub), Bun 1.4.5.
- E3 `dev-cf-domain-purchase/scripts/domain-ready.ts` `finishSites`: the local `lookup` calls `adoptExistingZone` for both modes (existing mode, and new mode with log `registered` or `zone_ready`). One NS read per site per run, no poll. A halt is site-scoped and the run ends `NETWORK_INCOMPLETE`. `scripts/purchase-domains.ts` never calls `adoptExistingZone`. Its existing-mode branch only finishes the ledger write for an already adopted log.
- E4 `transport.ts` `queryOne` and `queryDns` already serve any record type: rows are kept where `Answer[].type === type`, `Status 3` is `nxdomain`, another status is `failure`, no rows is `no-answer`. `queryDns` stops at the first positive per type and drops the other resolver's pending request.
- E5 Probe, B, 2026-11-24T15:51Z, free unauthenticated curl GETs. `example.com` type NS: Cloudflare and Google both `Status 0`, `Answer` type 2, `data` with a trailing dot (`hera.ns.cloudflare.com.`), different row order, TTL 78645 on Cloudflare and 21600 on Google. Google's comment reads "Response from 173.245.58.162", so the rows came from the zone's own nameserver. A never-registered `.com` name: both `Status 3` with authority `com` SOA, TTL 900, minimum 900. `www.github.com` type NS: a type 5 CNAME row first, then the target's type 2 rows.
- E6 Run proof, B, same time: `queryDns` from `transport.ts` with `types: [2]`, one call per resolver, returned `{ kind: "addresses", addresses: ["hera.ns.cloudflare.com.", "elliott.ns.cloudflare.com."] }` from both resolvers and `{ kind: "nxdomain" }` for the unregistered name. One call with both resolvers kept 1 outcome. The shared query needs no change to read NS.
- E7 `normalizeNameserver` in the core lowercases and strips trailing dots, and the comparison is by set. The DoH rows of E5 fit it unchanged.
- E8 `dev-cf-pages-deploy/test/offline-cloudflare/index.ts`: `offlineFetch` answers DoH only for type 1 and returns NXDOMAIN for any other type. `offlineResolveNs` answers from `state.zones[].name_servers` and records kind `dns`. `.claude/workflow/scripts/run-satellite-update-replay.ts` builds zones with `OFFLINE_ZONE_NS` and runs adoption through the purchase skill under this seam.
- E9 Readers of the record: `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` reads only `propagation_check.all_resolved === true`. `dev-cf-domain-purchase/data/purchase-log.schema.json` types `attempts` items as free objects. No code reads the `'system'` label (repo grep).
- E10 Readers of the halt code: only the purchase skill's core, `subroutines/phases/per-network.md`, `subroutines/prep/adopt-existing-zone.md`, `subroutines/validation/verify-activation.md` and its two test files (repo grep outside `issues/`).
- E11 Tests on the old path: `dev-cf-domain-purchase/test/run-fixtures.ts` "adoption treats unresolvable nameservers as a delegation mismatch" asserts the merged code. `test/domain-ready.test.ts` C4 injects `resolveNs`. `_shared/libraries/cf-transport/cf-transport.test.ts` asserts the real `resolveNs("nonexistent.invalid")` rejects `ENOTFOUND`, a live OS resolver call in a unit test. `offline-cloudflare/self-test.test.ts` asserts the twin's `resolveNs`. `dev-cf-pages-deploy/test/deploy-core.test.ts` and `shutdown-core.test.ts` register a transport object that carries `resolveNs`.
- E12 `issues/chart/deploy-lane/forks/public-liveness.md` Taken: Q4 kept `resolveNs` for three reasons (not liveness, no report names it, domain-lane owns the next change). Q1 rejected a two-resolver quorum because one lagging resolver restores the stall, and rejected authoritative servers because they need NS names and UDP 53. Q3 deleted `transport.lookup` and its twin when its last caller moved.
- E13 `issues/chart/domain-lane/CHART.md`: no open forks. Off route records that folding the NS check into the purchase command waits on a recorded zones reply. Domain-lane landed `domain-ready.ts` and left the resolver as it was.
- E14 Production `node:dns` use (repo grep): `transport.ts` and `dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts`. The Workers lane keeps its `system` entry by the 2026-09-18 operator decision carried in public-liveness. The purchase skill and the satellite workspace make no DNS call of their own.

## Forks

- F1 Source of the NS read. Evidence settles: yes.
  - O1 (pick) Public DoH through the shared `queryDns`, Cloudflare and Google, type 2, no OS fallback. No key (signposts Needs). Proven E5, E6.
  - O2 Keep the OS resolver and wait or retry. A wait raise is never a fix (2a), and the stub cache stays in the path.
  - O3 Authoritative TLD servers. Needs a raw DNS client over port 53. Rejected for the same reason as public-liveness 1c.
  - O4 Cloudflare Registrar API read of the recorded nameservers. New mode only, an authenticated read (the earlier Cloudflare read need was declined), and no recorded reply exists.
  - O5 RDAP registry read. A per-TLD endpoint table and a new parse boundary, nothing proven.
- F2 Verdict over the resolver answers. Evidence settles: yes (E4, E6, E12).
  - O1 (pick) One `queryDns` call per resolver. Pass when any resolver returns exactly the zone's set. Otherwise `CF_ZONE_DELEGATION_MISMATCH` when any resolver returned a different set. Otherwise the new code of F3.
  - O2 One racing call with both resolvers. The first positive decides and the other answer is dropped, so a stale set on one resolver halts a domain the other resolver sees correctly, depending on arrival order.
  - O3 Both must match. One resolver holding a negative answer restores #871.
- F3 Halt codes. Evidence settles: the split yes, the name no.
  - O1 (pick) One new code for "no resolver returned an NS set" (NXDOMAIN, no answer or resolver failure), for example `CF_ZONE_DELEGATION_UNVERIFIED`. Its context names each resolver's outcome and its next step is "rerun later". `CF_ZONE_DELEGATION_MISMATCH` keeps only a returned set that differs, with the next step "fix the nameservers at the registrar".
  - O2 Separate codes for NXDOMAIN and for resolver failure. The operator step is the same, so the second code buys nothing.
  - O3 One code with a better message. The report's complaint is the code name, and a caller that branches on the code still cannot tell the two apart.
- F4 Seam and dead surface. Evidence settles: yes (E8, E11, E12 Q3).
  - O1 (pick) `adoptExistingZone` and `RunDomainReadyOptions` take a DoH dependency typed as `queryDns`, defaulting to `cloudflareTransport().queryDns`, as pages liveness does. Delete `ResolveNs`, `resolveNsDefault`, `CloudflareTransport.resolveNs`, the `node:dns` import in `transport.ts`, `offlineResolveNs` and the `dns` call kind. `offlineFetch` answers type 2 from `state.zones[].name_servers`.
  - O2 Keep the `ResolveNs` shape and swap only the default body. A `string[]` or a throw cannot carry per-resolver outcomes, so F2 and F3 cannot be written. `transport.resolveNs` stays as an OS path with no production caller for the next lane to pick up.
- F5 The propagation record. Evidence settles: yes (E9).
  - Pick: `attempts` holds one entry per resolver (resolver URL, outcome, nameservers, timestamp). `all_resolved` stays the pass flag preflight reads. No schema change, no rename, no migration (old logs with `'system'` stay valid and unread).
- F6 Keep the NS read in new mode. Evidence settles: no, door judgment.
  - Outside fact, not verified here: a Cloudflare Registrar domain must use Cloudflare nameservers. If so, a new-mode domain cannot have a real mismatch and the read there measures only public visibility.
  - O1 (pick) Keep one rule for both modes. `propagation_check` stays an observed fact.
  - O2 Skip the read in new mode. It adds a mode branch and either writes `all_resolved: true` with nothing observed or changes pages preflight. That is wider than #871.
- F7 Timing. Evidence settles: yes (2a). One round per run, a per-request cap passed by the caller, no poll, no settle loop. `verify-activation.md` keeps "rerun the command later".

## Practitioner questions

- P1 Does a public resolver negative-cache too? Yes. E5 shows `.com` NXDOMAIN with SOA minimum 900, so a resolver node may hold it up to 15 minutes (RFC 2308 section 5). A domain-ready run that asks before the registry publishes the name creates that entry itself. Other TLDs carry other minimums (not probed).
- P2 Which NS set does a recursive resolver return? The child zone's apex set, fetched through the parent's delegation (E5, Google's source address). A positive answer therefore proves the parent delegates to servers that answer for this zone. A domain delegated to another Cloudflare account's zone returns that account's pair and reads as a mismatch, which is correct.
- P3 Stale positive after an NS change at an outside registrar (existing mode). Resolvers hold the old set for its TTL: about 22 hours left on Cloudflare and a 6 hour cap on Google in E5. The mismatch halt is true as seen. F2 O1 passes as soon as one resolver sees the new set.
- P4 What caused the negative entry in #871? Not settled. The report says a lookup before purchase. A first lookup made before the registry published the name fits the same facts, and site-10 was the failing site of 10. The consumer checkout on this host is at a June commit and holds no files for network `essex-union-rahway-nj-2026-11`, so the registration and run times were not read.
- P5 Who looked the name up locally? No framework production code does (E14). Any process on the host can fill the stub cache. The framework cannot prevent the entry. It can stop reading through it.
- P6 Does `active` zone status already prove delegation? Not inspected. Whether Cloudflare marks a registrar-made zone active before the delegation is publicly visible is an outside fact.
- P7 Non-apex or CNAME names. `queryOne` filters by type and not by owner name, so a CNAME'd name reports its target's NS rows (E5). Zone names are apexes and cannot be CNAMEs. Record only.
- P8 Resolver list. Public-liveness Q3 made the list a caller argument. Pages owns `RESOLVERS` in `validation/liveness/index.ts` and Workers owns its three. The leaf states the purchase lane's two URLs once in the core.

## Pitfalls over the work's lifetime

- R1 Self-made negative cache (P1). Reruns inside the TLD's negative TTL stay unverified on the resolvers that were asked. The fix is the honest code, not a poll.
- R2 Hosts that block the two DoH endpoints halt unverified with each resolver's error. There is no OS fallback. The pages lane already depends on the same endpoints.
- R3 Leaving `transport.resolveNs` in place invites a fourth copy of this bug after #19, #608 and #871.
- R4 The twin and production must change in one leaf. A twin that still answers type 2 with NXDOMAIN halts every offline replay adoption (E8).
- R5 Passing both resolvers to one `queryDns` call makes the verdict depend on arrival order (E4, E6).
- R6 A stale positive can also pass a domain that has moved away. This exists today and the `active` check is the other guard. Not widened here.
- R7 The halt list is repeated in three docs (E10). The leaf edits each. Cutting the repeats is outside #871.
- R8 The transport test's `ENOTFOUND` assertion calls the live OS resolver (E11). It goes with the member it tests.

## Direct answers

- Producer (4a): the producer is `adoptExistingZone`. Two rules make the miss: the OS resolver as the NS source, and the catch that names every lookup failure a mismatch. Remove both (F1 O1, F3 O1, F4 O1). No new check is added. The producer cannot prevent a negative answer cached at a public resolver (P1). That residue is reported under the new code.
- One halt code for both: no. The operator steps differ: rerun later, or fix the nameservers.
- Q4 under 3a: the earlier answer is reversed to 4b. "No report names it" is now false (#871). "Domain-lane owns the next change" is spent: domain-lane is closed with no open forks and left the resolver (E13). "Not liveness" is true and no longer a reason, because the same failure reached this lane. The shared DoH query that Q3 built is the home.
- One leaf: yes. One producer function, its two callers' wiring, the transport member and its twin, three docs, and the tests of E11. Splitting the transport deletion from the consumer change leaves the twin and production disagreeing (R4).

## Outside operations a leaf would call

- X1 `GET https://cloudflare-dns.com/dns-query?name=<domain>&type=2` with `accept: application/dns-json`. Free, unauthenticated. Proven E5 (curl) and E6 (through `queryDns`).
- X2 `GET https://dns.google/resolve?name=<domain>&type=2`. Free, unauthenticated. Proven E5 and E6.
- X3 `GET https://api.cloudflare.com/client/v4/zones?account.id=<id>&name=<domain>` with the account token. Existing call, unchanged.

Not proven: a recorded NS reply as a test fixture. The deploy-lane fixtures under `issues/chart/deploy-lane/fixtures/` hold type A and AAAA only. The door can capture `example.com` type NS and an unregistered name from both resolvers (N1: no client domain).

## Not inspected

- The consumer's purchase logs and domain-ready logs for the reported network (not on this host).
- systemd-resolved's negative cache cap.
- Cloudflare Registrar's nameserver rule and zone activation timing (F6, P6).
- SOA minimums of TLDs other than `.com`.
- The body of `run-satellite-update-replay.ts` beyond its zone setup and purchase skill reference.
