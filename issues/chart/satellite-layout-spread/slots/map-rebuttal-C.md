# Rebuttal C: satellite-layout-spread opening map

Disagreements only. All live source read 2026-10-21.

## D6: I hold the shared signature check against B's drop-the-fail

B's option removes the only enforcement of a producer goal that stays in the text: the placement lane is still told to vary placements so the network does not repeat one site's mix. Deleting the reviewer fail makes that instruction undefined and unenforced, and identical (page kind, placement) templating on every site then passes. That deletion is an operator call on detection value, not a slot decision. The defect in #340 is the definition and the dead end, not the existence of a check: a photo finding produces no repair entry, so the check belongs at the gate, computed by one function the verify script also calls. [live: .claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md, Placement agent instructions; .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts `mergeReviewFindings`]

## D5: ordering dependency, not a merge-time rebase

A rebase fixes text conflicts. It does not fix two leaves that froze on the same base: each picks the same next version number and generates a different bundle, closure and expectations file under one `renderers/<v>/` folder, and the freeze script refuses to overwrite an existing freeze. The second leaf to land must renumber and re-freeze, with expectations re-recorded. That is sequenced rework, so `variant-pool` basing after `satellite-viewport-fit` merges is a real dependency either way. Cheaper to state it than to pay it at merge. [live: .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts `main`, RENDERER_VERSION_FROZEN halt]

## D4: the 5x3 candidate contradicts the bullet's own rule

Merged D4 says grow both pools above 15, then lists 5x3 as a candidate. 5x3 is exactly 15, which leaves zero slack: any recorded pair repeated by a review pin makes the network loud-halt or unsatisfiable instead of spreadable (merged R4). Keep "above 15" (4x4 or more) or drop the headroom claim. Do not carry both into a leaf brief. [live: .claude/skills/dev-render-satellite/test/package-pool-size.test.ts; merged map D4, R4]

## Split: M11 is assigned to no leaf

Merged M11 records that a gate rerun whose placements file omits a site erases that site's placements, but no fork, remover or leaf in the split owns it. Under the merged D3 path the recovery route for #326 is exactly such a rerun, so the erasure sits on the recovery path. The `network-assignment-prepass` leaf needs one criterion: a `done` rerun that omits a site holding a non-empty `photos.json` halts or carries its entries, and never silently writes empty entries over them. [live: .claude/skills/dev-render-satellite/scripts/photo-gate.ts `runPhotoGate`, entries default]

## None on the rest

None on D3 as scoped in the merge: gate migration limited to unbuilt sites aligns the file with what `resolveRendererVersion` already resolves for them, so migrate-in-pre-pass beats my hash-refresh mode, and my separate hash leaf dissolves into `network-assignment-prepass`. None on M1 to M10, D1, D2, or R1 to R8. [live: .claude/skills/dev-render-satellite/scripts/render-sites.ts `resolveRendererVersion`]
