# Intake: satellite-current

## Scope
A live satellite network keeps working after the blueprint: the drip cadence runs from inputs the framework produces and proposes real ideas.

Grouping approved by operator 2026-10-10 ("1a"), split from `satellite-maintenance` by systems round 5a 2026-10-10.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#188
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."

## Source: Tamdoma/tamdoma-framework#188
# write-satellite-publish-cadence cannot run on a real satellite network, and without canned fixtures it emits placeholder ideas

Source: Tamdoma/tamdoma-framework#188
URL: https://github.com/Tamdoma/tamdoma-framework/issues/188

Unverified intake.

## Observation
`/admin-satellite-publish-cadence` stopped before running the cadence engine on a satellite network whose ten sites are all `live`. Code reading on release 44612466 shows three separate problems. Upstream main has the same code for each: the config filename read at main line 773, and the template drafts at main lines 660, 687 and 715.

1. **Config filename does not match the blueprint.** `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:587` reads `<network-root>/network-config.json`. The satellite-network blueprint and its examples name the file `satellite-network-config.json`. A dry run (`run-drip-cadence.ts --network-root <network> --dry-run`) halts:
   `MISSING_INPUT: network config: .../hoboken-nj-aesthetics-2026-q3/network-config.json`
2. **Nothing produces the engine's required inputs.** The network config's `drip_cadence` block points at four files, and the engine also needs one page inventory per site. No skill in the release writes any of them, and none existed after the 18 blueprint phases:
   - `approved-authority-pool.json`
   - `approved-dilutor-pool.json`
   - `banned-outbound-domains.json` (must be non-empty)
   - `site-domains.json`
   - `<site>/09-maintenance/page-inventory.json` (needs `last_synced_at` and at least 2 pages)

   The only references found in the repo are the example configs and the test fixture generator (`scripts/regenerate-fixture.ts`).
3. **Without canned output, the ideas are fixed templates.** `llmIdeate` reads `canned-llm-output/<promptHash>.json` next to the network root. When that file is absent, it uses `liveDrafts` with `model_used: "local-deterministic"`. Those drafts are hard-coded strings:
   - new articles: `"${page.title} seasonal guide"`
   - refreshes: `"Add a current maintenance note to ${page.title}."`
   - dilutor refreshes: `replace_url` falls back to `https://old-dilutor.example/resource`, and every site gets the same first three pool candidates.

   No model is called anywhere on the live path.

## Location
- Skills: `write-satellite-publish-cadence`, `scripts/run-drip-cadence.ts`, called through `admin-satellite-publish-cadence`.
- Blueprint: satellite-network, phase `network-status-and-drip` and post-blueprint maintenance.
- Release: 44612466; upstream main matches on all three points.
- Project: hoboken-nj-aesthetics-2026-q3, observed 2026-10-06.

## Reproduction
1. Finish the satellite-network blueprint so at least one site is `live`.
2. Run `/admin-satellite-publish-cadence`, or run `bun .claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts --network-root <network ledger dir> --dry-run`.
3. The run halts `MISSING_INPUT` on `network-config.json`. If the inputs are supplied by hand, the suggestions it writes are the templated strings above.

## Expected behavior
- The engine reads the blueprint's config file name.
- Some phase or skill produces the pools, the banned-domain and site-domain lists, and the page inventories, or the operator gets a documented way to create them.
- New-article, refresh and dilutor ideas come from real ideation rather than placeholder strings.

## Urgency
The maintenance (drip) cadence cannot run on any live satellite network. Hand-supplying inputs only produces placeholder suggestions. There is no in-framework workaround.

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).
