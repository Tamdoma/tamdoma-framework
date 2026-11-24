# image-source merged notes (A, B, C)

Sources: image-source-A.md, image-source-B.md, image-source-C.md, all 2026-11-23. Tags name the slots that wrote the line.

## Q1 client photos into page images (#838)

Makers: batch composition skips media and keeps a suggestion only (`page-composition.md` inputs table, Step 3, Step 5; `template-composition.md` variant default), and `design-compose-batch` gets no photo map field (A,B,C). `image-slot-assignment.ts assign` fills empty slots with the first unclaimed photo in `source_path` order (A,B,C). `verify-local-business-coverage.ts` limits the gallery to four trades (A,B,C). The slot audit sees declared slots only, so a `base` variant section is invisible (B,C). Late sensor: operator item 6 and the manual Buffalo round (A,B,C).

Pool pick verdict: a script standing in for the model's fit choice (A,B,C). Buffalo's `assignment-manifest.json` has 283 slots, all `reviewed`, zero pool picks (B,C).

Options:
- O1 (A,B,C) The composer chooses every image. The page planner writes the photo map path (and photo notes path, C) on every unit, `design-compose-batch` reads it, the "skipped in batch" clauses are deleted, and the composer writes reviewed `media_path` (custom) or `by_page` (template) using map `width`/`height` so small photos stay out of wide heroes (B,C). `assign` keeps only reviewed fills with byte hashes; the pick branch, `eligible` and `claimed` are deleted. `missing-slots.md` repair chooses from the same photo inputs instead of copying a manifest pick (B,C).
- O2 (C) `check` also prints non-blocking evidence: unclaimed non-logo map entries with size, and `imageEligible` sections rendered as `base`, on a separate flag so `check` stdout stays `SlotGap[]`.
- Four-trade list: delete the `Set` (A,B,C). Gallery for any PLB/SAB site (A,B,C). Service-area grid: also any trade (A,C) or keep its trade row, since Buffalo ships no grid and the verified state would halt (B X4).
- `shared_identity`: unchanged for pool picks (A); delete in both domains with `IMAGE_SLOT_SHARED_IDENTITY`, since it polices only the deleted pick (B, medium confidence on wired domain); open question (C).
- Rejected (A,B,C): keep the pick; a script flagging "generated used while a client photo matches" (keyword or folder proxy); sort client folders first; add pest control to the list. (B) a model-judged audit row as a second judge; a count gate on unused photos.

Evidence: HEAD `image-slot-assignment.ts` assign pick block, `page-composition.md`, `template-composition.md`, `design-compose-batch/SKILL.md`, `page-planner.md` unit shape, `missing-slots.md`, `verify-local-business-coverage.ts`, `photo-intake-optimizer.ts` entry shape (A,B,C); Buffalo photo-map 93 entries with 54 under `generated/` (A,B), QA report rows 37 and 59-63 (B,C).

Pitfalls: no record of what a photo shows or where it came from; two skills read `media/photos/README.md` "Best For" but no step writes it, and Buffalo used `media/photo-notes.md` (B R1); origin field asked by A, B (R3) and C. Gallery feed `mediaSource.manifest_path` has no writer, Buffalo fed it with `images[]` (B R5). A site with no client photos and a required gallery (A, C: use the existing `allows_absent_when`). Deleting the pick before the composer has photo inputs leaves every template slot missing (B R4: one leaf). Recorded fixtures: `recordings/audit` and `/repair` need paid re-capture (B; C names `repair` only), `composition-spine` page-planner and dispatch recordings go stale in content (B), hand fixture `plb-cleaning-negative-industry` flips (B,C).

Leaves: one leaf for O1 (A,B,C); trade list in the same leaf (A,C) or its own (B).

## Q2 one approved image across a family (#839)

Makers: no code maker at HEAD; reviewed `by_page` is exempt from `shared_identity` (A,B,C). Stale prose `FILENAME_CONFLICT` in `media-asset-integration.md` Step 3B and `whole-skill-default.md` 2B (A,B,C), plus `media-manifest.md` and `content-extraction.md` lines that read as a ban (B). The composer rule limits `by_page` to "when the writer pages name per-member images" (A,B).

Options:
- O3 (A,B) No new form. `by_page` naming one path for every member is the family image, as Buffalo verified (265 fills, 0 gaps). Drop the `by_page` condition in `template-composition.md` and delete the prose bans.
- O4 (C) Add `shared_by_family {media_path, alt}` with optional `by_page` overrides, one home for a family image, `assign`/`check`/`extract-template-family.ts` read it; scalar `media_path` stays inert.
- Rejected (A,B,C): scalar `media_path` fans out (reverses "C3 no sample fan-out", commit 89e0990946). (A,B) `shared_by_family`: a second form for what `by_page` says, not the verified fix, many consumers (B X6 list). (C) `by_page` only: 16-28 copies per template and breaks when `pages[]` changes.

Pitfalls: recordings may read the edited dev-build prose (B R7, charting grep). Nothing checks a wired member's `src` equals its own manifest image (B R8, K5). Generic alt across members (C).

Leaves: one small leaf, no dependency (A,B,C).

## Points where slots differ

1. D1 family image: `by_page` only (A,B) vs `shared_by_family` (C).
2. D2 service-area grid: any trade (A,C) vs keep trade row (B).
3. D3 `shared_identity`: keep (A) vs delete both domains (B) vs open (C).
4. D4 unused-pool evidence printed by `check` (C) vs none (A,B).
5. D5 one home for photo content and origin: intake writes an origin per map entry (A,C) vs decide between README and photo-notes record (B K1).
6. D6 gallery feed: `mediaSource` (no writer) vs verified `images[]` (B K2).
7. D7 trade-list leaf: with O1 (A,C) vs own leaf (B).
