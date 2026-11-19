# Final-shape check D: satellite-build-blockers

Slot D, 2026-11-18, framework HEAD fbc38bcc00. Line numbers refer to final-check-shapes.md.

## Round 1 · update-draw-replay

Two defects, neither changes the pick.

- F1 Line 13 does not say which ownership regime the record pair runs under. With `pools/topic-ownership.json` present on a live network, `network-plan.ts:1198-1199` passes it, the generator keeps only owned records (`generate-sitemap.ts:596`), and an id cannot have two owners (`topic-ownership.ts:103`). A peer's records are then never in the affected site's pool, so the "same fixtures at head halt" half would not halt for the record pair and the failing case (4a) would be vacuous. Inspection only, medium confidence. Fix: state that the record pair runs with no ownership file at update time, and the local_qa pair runs with it bound (geo scopes have no ownership filter, `generate-sitemap.ts:590-592`). C's `runPlan --preview` repro shows the first is buildable.
- F2 Line 7 leaves one case unstated. A deployed site with no snapshot still redraws under all-peers exclusion, and `checkDrift` runs only when `state.snapshot !== null` (`network-plan.ts:1668-1670`). For that site the #686 shift produces changed pages with no halt, which is worse than the reported halt. This exists at HEAD and the shape does not make it worse. Obligation under 5a: line 11's accepted-property text should name it, or it is recorded off route. Low severity if a real deploy always writes a snapshot; I did not verify that.

Checked and fine: line 13's fit-hash criterion. At HEAD the preview already carries snapshot titles for covered sites before the fit input is built (`site-draws.ts:1185-1197`), so reusing the snapshot pages gives the same titles.

## Round 2 · headed-launch-order

No objection.

## Round 3 · probe-accept-header

No objection. The constant's location is reachable from the skill: `arch-discover-providers/scripts/build-pools.ts` already imports from `.claude/workspaces/seo/satellite-network/lib`.
