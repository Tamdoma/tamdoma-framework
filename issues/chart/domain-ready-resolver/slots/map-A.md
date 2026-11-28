# Map A: domain-ready-resolver

Written blind (before reading map-B.md or map-C.md), 2026-11-24.

## Mechanism (inspected)

- `adoptExistingZone` (`.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`) lists zones, requires `status === "active"`, then calls `resolveNs(domain)`; default `resolveNsDefault` = `cloudflareTransport().resolveNs`, which is `node:dns/promises` `resolveNs` (OS stub resolver, `cf-transport/transport.ts` `realTransport`). A thrown lookup becomes `CF_ZONE_DELEGATION_MISMATCH` with `resolver: 'system'`; a returned set that differs becomes the same code. One halt code covers "could not ask" and "asked, wrong answer".
- Callers: `domain-ready.ts` `finishSites` `lookup` (domain-ready command) and the existing-mode adoption path (`adopt-existing-zone.md`). Both go through `adoptExistingZone`, so one fix covers both.
- The shared DoH query decided by deploy-lane (`public-liveness.md` Taken Q1-Q3) is live: `cf-transport` `queryDns` takes caller resolvers, record types and a per-request cap; `CloudflareTransport.queryDns` has an offline twin in `dev-cf-pages-deploy/test/offline-cloudflare/index.ts`. It filters `Answer[]` by `type` and string `data`, so NS (type 2) works unchanged (probe below). It races resolvers and cuts the others off after the first positive per type.
- `CloudflareTransport.resolveNs` has one production caller (`resolveNsDefault`). Its other users are test stubs (`deploy-core.test.ts`, `shutdown-core.test.ts`, `cf-transport.test.ts`, offline twin `offlineResolveNs` and `self-test.test.ts`).
- `purchase-log.schema.json` `propagation_check.attempts` items are free objects, so a resolver URL in place of `system` needs no schema or migration (8a). `dev-cf-pages-deploy` preflight reads only `propagation_check.all_resolved`.
- Halt code documented in `per-network.md`, `verify-activation.md` (one `system` attempt, no polling, rerun later) and `adopt-existing-zone.md`.

## Free probe (A, 2026-11-24T15:49:53Z, bun 1.4.5, no identity)

`queryDns` called once per resolver, type 2, cap 5000 ms, real `fetch` (scratch script, deleted after):
- `cloudflare.com` at `https://cloudflare-dns.com/dns-query` and `https://dns.google/resolve`: both `addresses` with five `nsN.cloudflare.com.` names (trailing dot, order differs per resolver).
- `zz-no-such-name-4k7q2.com` at both: `nxdomain`.
- `com` SOA at Cloudflare DoH: minimum and TTL 900, so a negative answer for a `.com` name is cached up to 15 minutes by any resolver that was asked (RFC 2308 section 5).
Limits: no freshly registered domain; does not show a public resolver holding a negative cache.

## Forks

F1 Where the NS answer comes from (evidence mostly settles it).
- a (A) Public DoH, Cloudflare and Google, through `queryDns`, each resolver queried on its own call; no OS resolver and no fallback. Delete `CloudflareTransport.resolveNs`, its offline twin and the tests that only cover it (5a). Removes the class: no local cache is on the path.
- b OS resolver first, DoH on failure. A fallback; and the OS cache can also hold a stale positive (old registrar NS on an existing-mode domain), which a failure trigger never sees.
- c Ask the TLD servers directly (UDP 53). Rejected in deploy-lane 1c (needs TLD NS names and port 53); not reopened by this report.
Later risk of a: public resolvers can also hold the negative answer for up to the TLD negative TTL, if someone asked them before the purchase. Less likely (no local pre-lookup reaches them), and F3 names it correctly when it happens.

F2 The verdict over the answers.
- a (A) Pass when any resolver returns exactly the zone's NS set (normalized, order ignored). Mismatch only when at least one resolver returned a set and none equals it. Otherwise (every resolver nxdomain, no-answer or failure) unverified. A matching answer cannot come from a stale cache of a nonexistent state, so "any" is safe. Needs one `queryDns` call per resolver, because the race keeps only the first positive and would drop a matching second answer.
- b Both must agree. One lagging resolver restores the halt (same reason deploy-lane rejected 1b).
- c First positive wins (plain race). A stale set from the faster resolver halts mismatch while the other already matches.

F3 One halt code or two.
- a (A) Split: `CF_ZONE_DELEGATION_MISMATCH` keeps "answered with different nameservers"; a new code (name for the plan, e.g. `CF_ZONE_DELEGATION_UNVERIFIED`) means no resolver answered with a set, carrying each resolver's outcome. Both keep log and state unchanged and "rerun later"; no polling or wait added (2a: a wait raise is never a fix). The report says the code points at the wrong problem.
- b One code, better message and per-resolver detail. Keeps every consumer list unchanged but keeps the misleading name.

F4 Re-deciding deploy-lane Q4 under 3a. Its reasons were "not liveness, no report names it, domain-lane owns the next change". #871 names it, and domain-lane was handed off 2026-11-12 with no open leaf touching `domain-purchase-core.ts` (grep of `issues/open` 2026-11-24). Every reason is gone; the check moves. Evidence settles this.

F5 Propagation record: attempts per resolver with URL, outcome kind and nameservers; `all_resolved` true only on pass. Evidence settles it (schema is free-form).

## Split

One leaf in framework (`dev-cf-domain-purchase` plus deleting `resolveNs` from `cf-transport`), no blocked-by. One outcome, one function.

## Outside operations to prove

- DoH JSON GET type 2 at `https://cloudflare-dns.com/dns-query` and `https://dns.google/resolve` (done above, free).
- Cloudflare zones list GET is unchanged by the leaf; no new proof needed.

## Pitfalls

- Trailing dots and case in NS names: existing `normalizeNameserver` covers both; reuse it.
- The race in `queryDns`: per-resolver calls avoid it without changing the shared function.
- Offline seam: tests inject the DoH seam, never real network; the offline twin of `queryDns` already exists.
- Halt code lists live in three docs and the union type; one home is the union, docs name it.
- A test that asserts "ENOTFOUND halts as mismatch" (`run-fixtures.ts`) is a false expectation after the split and is deleted with its reason.
