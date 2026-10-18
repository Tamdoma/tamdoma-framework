# Design: page-draw-preview

## Binding decisions, verbatim

### Capacity check
Verbatim from [capacity-check](../../../../chart/satellite-plan-fit/forks/capacity-check.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/satellite-plan-fit/slots/forks-merged.md) and [B's rebuttal](../../../../chart/satellite-plan-fit/slots/forks-rebuttal-B.md).

1. Option (a) (A,B). One read-only calculation covers the persona cell, the sitemap group draw with config-order exclusions and the per-page dilutor counts. Writes stay in network-plan. A fresh network is certified. An update without its state inputs says so (B).
2. The check reports every independently checkable failure and the first failed dependent draw, with later dependent draws marked blocked. After all page draws succeed it collects every page-level fit shortage. It never invents allocations for a failed site or replays later sites against an undepleted pool (B R2, A adopts).
3. EMPTY and no-write behavior stay (A,B).
4. Leaves: page-draw-preview (no seed), then pool-parity (#282, #285) after dilutor-fit.
5. Rejected: (b) (A,B: a plan run writes state and hides which draw failed), (c) (A,B: totals cannot see per-page and per-group draws).

### Replan
Verbatim from [replan](../../../../chart/satellite-plan-fit/forks/replan.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/satellite-plan-fit/slots/forks-merged.md).

1. Option (a) (B, A agrees). Frozen personas, identities and allocations stay. An operator replans by the existing path.
2. Rejected: (b) (A,B: silent rewrites of published sites).

### Other satellite-plan-fit decisions
Excluded: owned by the sibling leaves replay-cases, dilutor-fit, pool-parity, neutral-identities, brand-override, hub-child-links. The persona length cap ([persona-cap](../../../../chart/satellite-plan-fit/forks/persona-cap.md)) is held for the operator and is not part of this leaf.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the plumbing fixture network and the pilot snapshot pools (`.claude/workflow/scripts/fixtures/pilot-trials/snapshot/manifest.json`, revision fcdfb5ae, real research outputs).
- Synthetic, labelled: the shrunk pool for criterion 3.
- Deterministic scripts, so no live run.
- No auth, secret or browser is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (draw sites `:862-905`), the persona cell draw, `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` group draw (`:403-404`, `requiredPoolCounts` at `:508`), the per-page count in `link-allocator.ts:190`, one new read-only module and its test.

Literal interfaces: `PAGE_RECORD_GROUP_CAPACITY`, the seed scheme `${configHash}|${site_id}` (`build-pools.ts:252-283`), the loaders `sitemap-contract.ts:19`, `persona-contract.ts:10`, `link-plan-contract.ts:12`.

States and their consumers: per-site draws, failure or blocked, and uncertified. Consumers: network-plan, dilutor-fit and pool-parity.

Exclusions: eligibility (dilutor-fit), the check itself (pool-parity), writes.

Dependencies: none.

Open for the plan: the module's home so network-plan and build-pools import it without a cross-skill relative path.
