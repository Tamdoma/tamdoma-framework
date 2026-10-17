# Chart: storefront-build-quality

## Destination
Website builds catch what reached production on the Face Med Store: internal links to missing pages, oversized remote CDN images, cards whose photo and title do not navigate, and a phone product page whose price and buy action sit below the first screen.

Route: lifecycle (debate no), operator 2026-10-16 handoff review "1a"

## Forks taken
- [Href gate](forks/href-gate.md): one deterministic check after the build reads every link in every built page and blocks a same-site target proven missing; server-route pattern targets are listed as not proven, grouped per pattern, never silently passed or auto-blocked; it replaces nav-closure's dead-link part, which keeps its orphan-page part (operator 2026-10-16, "1a | 2a | 3a")
- [First screen](forks/first-screen.md): the existing finished-site review captures price and action positions on its 360x800 phone shot of every page and its agent judges whether price and a way to buy are on the first screen; a confirmed defect goes back for repair before deploy; sticky buy bars and choose-options steps count, the consent banner is never hidden (operator 2026-10-16, "1a | 2a |")
- [Remote images](forks/remote-images.md): the image pattern sizes remote images through the CDN's own URL transformation (Shopify only) and gives local images width candidates too; the finished-site capture measures every image and its agent sends confirmed oversizing back for repair; no blocking static gate (operator 2026-10-16, "1a | 2a |")
- [Card link](forks/card-link.md): a card with one destination has one link that its photo and title reach, taught as a stretched title link, with a whole-card anchor and separate Add to Cart or wishlist controls as valid variations; the finished-site capture hit-tests one card of each kind and its agent judges dead taps, sent back for repair before deploy; no new build gate (operator 2026-10-16, "1a |")

## Open forks
None.

## Fog
None. The wait on the shared-contracts outcome-gates fog cleared 2026-10-16: shared-contracts left no shared mechanism and gave each instance to its bug chart, this one included ([shared-contracts CHART](../shared-contracts/CHART.md) Off route). Each blocking check this chart adds names the defect it prevents and one valid variation it accepts ([agent-latitude check retirement](../agent-latitude/forks/check-retirement.md) Taken 1.3).

## Off route
- Merge with product-facts-intake: foreclosed by systemic structure 5b.

Handed off 2026-10-16
