# Map rebuttal B: domain-ready-resolver

Against `slots/map-merged.md`. Disagreements and missing lines only.

## Disagree

- B1 (D3, empty `name_servers` guard): not needed under the F2 rule. `queryOne` in `_shared/libraries/cf-transport/transport.ts` returns `no-answer` when zero rows match, so an `addresses` outcome always holds at least one name. An empty zone set can never equal a returned set. The case ends in the mismatch or the new code with no extra guard, as long as only `addresses` outcomes are compared.
- B2 (D4, early accept): wait for both resolvers. `queryOne` already ends each request at `perRequestCapMs` through `AbortSignal.timeout`, so a hung sibling costs at most the cap (5 s). Early accept leaves the sibling's attempt out of the record, so F5's "one attempt per resolver" would depend on arrival order. That is the same defect F2 rejects in the racing call.
- B3 (D2, static guard): no extension. Deleting `CloudflareTransport.resolveNs` makes any transport call to it a type error under `bun run hooks:typecheck`. A guard would catch only a new direct `node:dns` import in one skill, which is a new check where the producer already prevents the miss (4a).
- B4 (D1, resolver list): keep the list a caller value in the purchase core. `issues/chart/deploy-lane/forks/public-liveness.md` Taken Q3 and its first Correction (query shape) fixed the rule: the shared query takes the resolver list from the caller, and pages and Workers each keep their own. A shared default in `cf-transport` reopens that answer.

## Missing from my map

- B5 (map-B P4, R1): the cause of the negative entry in #871 is not settled. A lookup before purchase and a first lookup made before the registry published the name fit the same report. In the second case the domain-ready run creates the public negative entry itself, so the first run still fails after the DoH move. The merged Pitfalls line covers the reporting. It does not say the run can be the cause. The consumer's logs for the network are not on this host (checkout at a June commit).
- B6 (map-B P3): stale positive in existing mode. After a nameserver change at an outside registrar a resolver keeps the old set for its TTL (probe 2026-11-24: 78645 s left on Cloudflare, 21600 s cap on Google). A mismatch halt can be true as seen for hours, so its message should print each resolver's set and say a recent change needs a later rerun.
- B7 (map-B F6): the reason F6 is a fork at all is missing. If a Cloudflare Registrar domain must use Cloudflare nameservers (outside fact, not verified), a new-mode domain cannot have a real mismatch and the read there measures only public visibility. The pick stays "one rule for both modes".

## Wording

- B8 (Re-decision line): "every recorded reason is gone" overstates. "Not liveness" is still true. It stopped being a reason because the same failure reached this lane (map-B Direct answers).
