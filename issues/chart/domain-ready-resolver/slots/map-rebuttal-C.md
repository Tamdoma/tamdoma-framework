# Map rebuttal: domain-ready-resolver (Slot C)

Disagreements, precision fixes, and misattributions on `slots/map-merged.md`:

1. **F4 — deleting `"dns"` from `OfflineCall["kind"]` touches `redeploy-reconcile.test.ts`.**
   `map-merged.md` F4 proposes deleting `offlineResolveNs` and its `dns` call kind, and Mechanism lists test users without naming `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`. That test asserts `calls.filter((call) => call.kind === "dns")` against `OfflineCall` from `test/offline-cloudflare/index.ts`. Removing `"dns"` from the `OfflineCall["kind"]` union requires updating `redeploy-reconcile.test.ts` (or dropping `offlineResolveNs` while keeping the call-kind assertion aligned).

2. **F5 vs D4 — "one attempt per resolver" conflicts with early accept on first match.**
   F5 attributes *"one attempt per resolver"* to A, B, and C, while D4 attributes *"early accept on first match without waiting for the sibling"* to C. On a pass where one resolver matches immediately and the other is slow or hung, early accept can only record the settled attempt(s) in `PropagationRecord.attempts` (`domain-purchase-core.ts`); guaranteeing an attempt row for every resolver on success requires awaiting all resolvers (up to `perRequestCapMs`). These two choices are coupled and should be decided together.

3. **F6 — minor misattribution.**
   F6 says new mode keeping the NS read was *"Not raised by A or C; both assume it."* `map-C.md` (Practitioner question 2, grounded in `adoptExistingZone` in `domain-purchase-core.ts`) explicitly reasoned for keeping it: Cloudflare Registrar zones can read `status: "active"` in `GET /zones` before TLD delegation is publicly visible, so `status === "active"` alone does not prove public delegation.

4. **Pitfalls / D3 — precision on empty `zone.name_servers`.**
   `map-merged.md` summarizes C's pitfall as *"Empty `zone.name_servers` would match an empty answer set."* In `.claude/skills/_shared/libraries/cf-transport/transport.ts`, `queryOne` maps an empty `Answer` to `kind: "no-answer"` rather than `kind: "addresses"` with `[]`. The live guard needed in `adoptExistingZone` is specifically `expected.size > 0` plus filtering empty strings after `normalizeNameserver` (covering malformed `zone.name_servers: []` against an injected `queryDns` stub or blank `Answer[].data: ""`).
