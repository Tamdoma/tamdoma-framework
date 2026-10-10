# Chart: storefront-build-quality

## Destination
Website builds catch what reached production on the Face Med Store: internal links to missing pages, oversized remote CDN images, cards whose photo and title do not navigate, and a phone product page whose price and buy action sit below the first screen.

Route: pending handoff review

## Forks taken
None.

## Open forks
- [Href gate](forks/href-gate.md): Does a dist-wide href gate check every emitted anchor, and at what scope?
- [Remote images](forks/remote-images.md): Remote image pattern rule, or an image size gate?
- [Card link](forks/card-link.md): One link per card?
- [First screen](forks/first-screen.md): Does the first-screen check hard-fail or report, and at which viewport?

## Fog
Outcome checks on built output wait on the shared-contracts outcome-gates fog.

## Off route
- Merge with product-facts-intake: foreclosed by systemic structure 5b.
