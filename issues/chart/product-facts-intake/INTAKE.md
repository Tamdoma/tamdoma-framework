# Intake: product-facts-intake

## Scope
Product intake and product copy carry the purchase facts buyers need when they apply: units per pack, storage and handling, and which bundle items ship separately.

Grouping approved by operator 2026-10-10 ("1a").

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): no new seed. Scope unchanged.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#205
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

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

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- One-off (A): missing purchase facts at intake, not part of a shared loop.
