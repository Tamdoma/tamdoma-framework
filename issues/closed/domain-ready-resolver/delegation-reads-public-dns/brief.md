# Brief: delegation-reads-public-dns

## What

`adoptExistingZone` in `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` checks a zone's delegation by asking Cloudflare (`https://cloudflare-dns.com/dns-query`) and Google (`https://dns.google/resolve`) for the domain's NS records over DNS-over-HTTPS through the shared `cf-transport` `queryDns`, one call per resolver, instead of the OS resolver. It passes when either resolver returns exactly the zone's nameservers. It halts `CF_ZONE_DELEGATION_MISMATCH` only when a resolver answered with a different set and neither matched, and halts the new `CF_ZONE_DELEGATION_UNVERIFIED` when no resolver returned a set. The OS path (`ResolveNs`, `resolveNsDefault`, `CloudflareTransport.resolveNs`, the `node:dns/promises` import in `transport.ts`, the offline `offlineResolveNs` and its `dns` call kind) is deleted, and the offline DoH twin answers NS queries from its zones. The domain-ready command and existing-zone adoption both use the new check.

## Why

#871: after a purchase, domain-ready halted a correctly delegated domain as `CF_ZONE_DELEGATION_MISMATCH` because the host's local resolver still held a negative answer from before the purchase, while public DNS already showed the zone's nameservers. The one halt code covered both "could not ask" and "asked, wrong answer", so the operator was pointed at the wrong problem after the money was spent.

## Done-criteria

1. With an injected DoH query where one resolver returns NXDOMAIN and the other returns exactly the zone's nameservers (trailing dots, any order or case), `adoptExistingZone` passes and its `propagation_check.attempts` holds one entry per resolver naming the resolver URL and its outcome. Proof: own test in the purchase skill's suite, replaying recorded DoH NS reply bodies (one resolver's NXDOMAIN body, the other's matching body) through the real `queryDns`. (A,B)
2. With every resolver returning NXDOMAIN, no answer, or a failure, `adoptExistingZone` halts `CF_ZONE_DELEGATION_UNVERIFIED`, its context naming each resolver's outcome, and the domain-ready command leaves that site's purchase log and ledger state unchanged and reports the code in `NETWORK_INCOMPLETE`. Proof: own test with hand-built edge inputs for the no-answer and failure outcomes, with a deliberate break (mapping the case back to the mismatch code) turning it red.
3. With at least one resolver returning a nameserver set that differs from the zone's and none matching, `adoptExistingZone` halts `CF_ZONE_DELEGATION_MISMATCH`, its message naming each resolver's returned set and saying a recent nameserver change needs a later rerun. Proof: own test with a hand-built edge input.
4. When the faster resolver returns a different set and the slower one returns the matching set, the check passes. Proof: own test with a hand-built edge input whose resolvers settle in that order.
5. The OS resolver path is gone from production: `CloudflareTransport` has no `resolveNs` member and every production caller compiles without it. Proof: `cheap` (its typecheck steps) passes with the member deleted. (A,B,C)
6. A `domain-ready.ts` run with no injected DoH dependency, under the offline seam (`installOfflineCloudflare`), reaches `domain_ready` for an existing-mode domain whose zone is in the seam's `state.zones`, and halts that site `CF_ZONE_DELEGATION_UNVERIFIED` when `controls.doh[<domain>]` is set; this reaches the production default wiring (resolver list, type 2, 5000 ms cap, `cloudflareTransport().fetch`). Proof: own test in the purchase skill's suite. (A,B,C)
