# Design: pool-parity

## Binding decisions, verbatim

### Capacity check
Verbatim from [capacity-check](../../../../chart/satellite-plan-fit/forks/capacity-check.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/satellite-plan-fit/slots/forks-merged.md) and [B's rebuttal](../../../../chart/satellite-plan-fit/slots/forks-rebuttal-B.md).

1. Option (a) (A,B). One read-only calculation covers the persona cell, the sitemap group draw with config-order exclusions and the per-page dilutor counts. Writes stay in network-plan. A fresh network is certified. An update without its state inputs says so (B).
2. The check reports every independently checkable failure and the first failed dependent draw, with later dependent draws marked blocked. After all page draws succeed it collects every page-level fit shortage. It never invents allocations for a failed site or replays later sites against an undepleted pool (B R2, A adopts).
3. EMPTY and no-write behavior stay (A,B).
4. Leaves: page-draw-preview (no seed), then pool-parity (#282, #285) after dilutor-fit.
5. Rejected: (b) (A,B: a plan run writes state and hides which draw failed), (c) (A,B: totals cannot see per-page and per-group draws).

### Other satellite-plan-fit decisions
Excluded: owned by the sibling leaves replay-cases, page-draw-preview, dilutor-fit, neutral-identities, brand-override, hub-child-links. The persona length cap ([persona-cap](../../../../chart/satellite-plan-fit/forks/persona-cap.md)) is held for the operator and is not part of this leaf.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the pilot snapshot pools (revision fcdfb5ae) and the plumbing fixture with dilutor-fit's recorded eligibility.
- Synthetic, labelled: the shrunk pool and the short eligible set.
- Deterministic scripts, so no live run.
- No auth, secret or browser is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (`runCheck` `:689-717`, `planSites` `:252-283`, citation need `:354`, `--check` dispatch `:781`, candidate validation `:792-808` before writes at `:810`) and its tests.

Literal interfaces: the page-draw-preview function, dilutor-fit's artifact loader, the EMPTY result.

States and their consumers: pass, failures with need and have, blocked, shortages. Consumer: the operator running the check before planning.

Exclusions: the structural `GROUP_MINIMUMS` (`:132`) stay unchanged, allocation rules, the research sequence (dilutor-fit).

Dependencies: page-draw-preview, dilutor-fit.

Open for the plan: the check's report layout.
