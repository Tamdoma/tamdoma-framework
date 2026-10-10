# Intake: product-facts-intake

## Scope
Product intake and product copy carry the purchase facts buyers need when they apply: units per pack, storage and handling, and which bundle items ship separately.

Grouping approved by operator 2026-10-10 ("1a").

## Provenance
- GitHub: Tamdoma/tamdoma-framework#205
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."

## Source: Tamdoma/tamdoma-framework#205
# Ecommerce info-gathering and content phases do not collect basic product facts (units per pack, storage, bundle shipping split)

Source: Tamdoma/tamdoma-framework#205
URL: https://github.com/Tamdoma/tamdoma-framework/issues/205

Unverified intake.

## Observation
Three Face Med Store fixes on 2026-10-07/08 added product facts that buyers and the client expected but the pages lacked:
- units per box on four needle listings ("Sold per box" with no count; client asked for it) — commit 30a63b5a1
- the storage temperature range printed on the EL Exosomes box — commit 49a09fc4b
- which bundle items ship separately and when — commit dfcaedef2
The ecommerce-website blueprint's info-gathering and product-page content steps do not list these as facts to collect per product.

## Location
`ecommerce-website` blueprint info-gathering and content-writing phases (`write-content` product pages).

## Reproduction
1. Run the content phases for a store with packs, temperature-sensitive goods or bundles.
2. Product copy ships without pack count, storage range or shipping split unless someone notices.
Frequency: recurring on this store.

## Expected behavior
Product intake should ask for quantity per unit/pack, storage and handling, and shipping/fulfilment differences for bundle components, and product copy should state them.

## Urgency
Medium. Missing facts cause buyer questions and client correction rounds. Workaround: client-reported fixes after launch.

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).
