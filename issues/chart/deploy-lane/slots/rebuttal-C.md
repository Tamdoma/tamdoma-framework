# Rebuttal: deploy-lane, slot C

## reconcile-forward

- Q1b's reason ("reset can enter the wrong first-publication path", B): the reset to `domain_ready` followed by one flat `wrangler deploy` over the existing Worker is the current tested #562 path, not a wrong path, so it does not justify a second write-ahead path beside reset (in-repo test, `redeploy-reconcile.test.ts` "Unrecorded first publication (#562)… Reset, then exactly one fresh flat deploy over the existing Worker", read 2026-11-12).
- Pitfall "hash-identical shortcut… Removed by a done-criterion" (merged): a criterion states the outcome, it does not remove the mechanism; Q3a does not touch it either, because the skip at `run-network.ts:199-201` (`live` + no open cycle + `lastCompletedDeployHash === distHash` → `already_deployed`) runs before any new attempt exists, so the leaf must bypass that shortcut for a site reset from pending in the same run (in-repo code, `scripts/run-network.ts`, read 2026-11-12).
- Misattributed tag: Verified "`redeploy-reconcile.test.ts`… came from one design line with no stated reason (B,C,D)": my lines support only that the test encodes the dead end, not its origin (own record, `slots/map-C.md` §1, 2026-11-12).

## public-liveness

- Q1a / Q3 "the existing list" keeping Quad9 as a third JSON resolver: Quad9 does not answer the JSON API at all from here, so the sibling's 3-resolver list is really 2, and the shared list should be Cloudflare + Google unless wire-format DoH is added; `https://dns.quad9.net:5053/dns-query` timed out at 12 s and `:443/dns-query` returned "DoH unable to decode BASE64-URL" to a JSON-style `name`/`type` query (recorded live reply, free unauthenticated curl, 2026-11-12), consistent with A P1 and D.
- Missing pitfall on the IPv6 point: Q1a accepts "an A or AAAA address", but the only pinned-connect proof (A P2, Bun 1.4.4) covers an IPv4 literal and names AAAA connects as unproven, so a leaf may not claim AAAA pinning without one recorded IPv6-literal pinned fetch; scoping the pin to the first TLS-verified A loses nothing for Cloudflare-proxied custom domains, which publish A answers (tier: A's charting proof limit plus recorded DoH A replies for the origin domain, `forks/public-liveness.md` §Findings P1/P2, read 2026-11-12).
- Q3 split description "(C L1 then L2)" as "pages first then readiness merge": my L1 put the shared part plus the readiness and emdash de-duplication first, pages and purchase second; the order matters because L1 is checkable against recorded replies with no lane change (own record, `slots/map-C.md` §5, 2026-11-12).
