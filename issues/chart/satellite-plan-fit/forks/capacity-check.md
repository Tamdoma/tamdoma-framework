# Capacity check

## Question
Q-capacity (#282, #285): `build-pools --check` passes pools that network-plan then refuses. What makes the check fail exactly when the planner's draws would fail?
- (a) Extract the planner's pool-dependent draws into one read-only calculation that network-plan and the check both call.
- (b) Run a full network-plan in the check.
- (c) Raise the check's copied totals.

## Findings
The check validates schema and totals through a copied model (`build-pools.ts:257`, `:338`) with citation need 0 (`:354`). The planner draws per page and per group (`link-allocator.ts:190`, `generate-sitemap.ts:404`) and passes earlier sites' exclusions forward (`network-plan.ts:901`, `:905`) (A,B). A capacity failure throws with no selection (`generate-sitemap.ts:403`), so later sites have no real preceding state (B R2).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. Option (a) (A,B). One read-only calculation covers the persona cell, the sitemap group draw with config-order exclusions and the per-page dilutor counts. Writes stay in network-plan. A fresh network is certified. An update without its state inputs says so (B).
2. The check reports every independently checkable failure and the first failed dependent draw, with later dependent draws marked blocked. After all page draws succeed it collects every page-level fit shortage. It never invents allocations for a failed site or replays later sites against an undepleted pool (B R2, A adopts).
3. EMPTY and no-write behavior stay (A,B).
4. Leaves: page-draw-preview (no seed), then pool-parity (#282, #285) after dilutor-fit.
5. Rejected: (b) (A,B: a plan run writes state and hides which draw failed), (c) (A,B: totals cannot see per-page and per-group draws).
