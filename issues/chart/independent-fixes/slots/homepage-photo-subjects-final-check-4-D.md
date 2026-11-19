# Final check 4 D: homepage-photo-subjects (#715)

Basis: live code read 2026-11-19. Only [c4] items checked.

- D1 "Home entries equal" is not asset identity unless the comparison hashes the asset bytes, and [c4] does not say that. The generation path writes every generated photo to the fixed name `06-images/pages/<slug>/generated.jpg` (`.claude/skills/dev-render-satellite/scripts/photo-generate.ts` header), so regenerating a homepage photo replaces the bytes under an unchanged `photos.json` home entry. An entry-level equality check against the snapshot tree's `photos.json` would call that site's home photos approved when the deployed photo is a different picture. The identity the codebase already uses for this is `asset_href`, a hash of the asset bytes (`photoKeyInputs`, `satellite-review-records.ts`). The routing fact must state byte identity per home entry (current asset file vs the same path in the snapshot `tree/`, for example by comparing `asset_href`), not entry equality.
