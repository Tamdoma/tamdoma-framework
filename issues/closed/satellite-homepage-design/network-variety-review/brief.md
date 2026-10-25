# Brief: network-variety-review

## What

Add one network unit to the satellite rendered review. When any site has a saved design, the unit compares the desktop (1440) and phone (360) home screenshots of every network homepage together, including unchanged and legacy peers. It names each pair that reads as the same design, with reasons tied to composition, type, colour and imagery. (A,B)

- `network-review-verify` turns a named pair into a repair request for one of its sites, using the design route's one-repair bound.
- On a pass, it writes the acceptance record into each designed site's manifest against the design hash from `design-render-path`. (A,B)
- The review report states what the existing DOM and design-system checks measure.

Consumes:
- from `homepage-design-route`: the `network-homepage-design` phase, its repair entry and the revision bound;
- from `design-render-path`: the renderer, the design hash and the designed-homepage profile check.

## Why

No current check measures how a page looks. The DOM check compares tag sequences and the design-system check hashes token inputs, so sites can pass while looking alike. The operator wants every homepage to look different.

## Done-criteria

1. When any site has a saved design, review prep adds one `homepage-variety` unit to `network-rendered-review` with current 1440 and 360 home captures for every network homepage. (A,B)
   - Missing or stale peer captures are captured, or prep fails naming the peer.
   - A partial rebuild and a repair re-review keep the complete peer set.
2. The unit's instructions and the verify step share one finding schema: pairs with reasons per composition, type, colour and imagery.
3. Given unit findings naming a pair, `network-review-verify` writes one repair request naming one site of the pair whose revision still has its repair allowance, with the reviewer's reasons. When neither site has an allowance, it writes the blocked report.
4. When `network-review-verify` passes, each designed site's manifest records `acceptance` with the design hash, the review record path and the reviewed build identity. (A,B)
   - The accepted build stays fresh.
   - A later change to any render input makes the acceptance stale.
5. The rendered-review report states that the DOM-structure and design-system checks keep their thresholds and do not measure appearance.
