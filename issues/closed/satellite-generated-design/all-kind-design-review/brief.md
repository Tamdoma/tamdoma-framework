# Brief: all-kind-design-review

## What

Rendered review compares every shared page kind, the desktop chrome, the phone menu open, the logo and the favicon across all sites of a network, and sends each named look-alike site to one design repair. Profile and slot proposals, profile measurements and `REVIEW_PROFILE_BOUND` leave review. A repair invalidates every capture and peer pair that involves the repaired site.

Consumes from renderer-package-cutover: the 1.12.0 fixture network builds with every page kind and package chrome. Consumes from site-design-producer: the cycle-bound repair object and allowance that a look-alike verdict writes into.

## Why

Review today captures homepages and chrome only, and its repair re-picks profiles and slots. The look-alike ground already exists in judgment (`rendered-satellite-review.md:94`), but inner pages and the open menu are never compared, and a named look-alike cannot be fixed by design, so sites whose slot variants render alike stay alike (#403). (B)

## Done-criteria

1. Review captures every page kind each site uses plus desktop chrome and the phone menu open, and the variety findings name the page kind and state (desktop chrome, phone menu-open) of each pair. A network passes only when every kind and state shared by two or more sites is judged. (B)
2. A hand-written variety verdict naming the planted same-look pair routes it as a look-alike, and one naming a differing pair passes it. Whether the real reviewer catches a real look-alike stays unproven until the operator's live run, and the leaf's completion record says so. (B,C)
3. A look-alike verdict routes the named site to the design repair of `site-design-producer`, never to a profile or slot change, and a second look-alike verdict in the same design cycle blocks the site to the operator.
4. After a repair or any change to a declared package file, every capture and peer pair involving that site is stale and is reviewed again before the network passes, because acceptance records the package hash. (B,C)
5. Review, capture and build-record code reads `profiles.json`, `modules.json`, `header-measurements.json`, `variant-assignment.json` or `chrome-plan.json` only for pinned pooled sites, and `apply-review-repair.ts` and `REVIEW_PROFILE_BOUND` no longer exist. (B,C)
6. Review instructions carry the fail ground for visible headings that print template part names, and a hand-written finding on that ground names the page and heading and routes to design repair. (B)
7. The spine registers `chain-network-variety-review` (model, fixture) with a hand-written review output over the fixture network, labelled hand-written.
