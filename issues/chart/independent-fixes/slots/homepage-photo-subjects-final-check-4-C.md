# Final check 4 C: homepage-photo-subjects (#715) (2026-11-19)

1. **Trap in `[c4]` Routing fact (`"06-images/photos.json (asset identity)"`):**
   - `photo-gate.md:42` always saves generated photos to the fixed filename `06-images/pages/<slug>/generated.jpg`, and `06-images/photos.json` stores `{ file, page, placement, target }` without a photo-byte hash. Comparing only `photos.json` entries treats a regenerated `generated.jpg` with new image bytes as unchanged ("approved") and fails to halt on a newly converged deployed site.
   - Pin explicitly: asset identity compares the `sha256` of `06-images/pages/<slug>/<file>` bytes (same hash `hashedAssetHref` computes at `.claude/skills/_shared/libraries/satellite-review-records.ts:502`) between the live site tree and the snapshot `tree_root` (`deployed-snapshot.ts:116-122` copies both `06-images/photos.json` and `06-images/pages/**`), with home entries identified via `03-ia/sitemap.json` (`page_kind === "home"`).
