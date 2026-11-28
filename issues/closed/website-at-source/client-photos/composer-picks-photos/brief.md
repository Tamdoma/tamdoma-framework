# Brief: composer-picks-photos

## What

The compositions page planner writes the photo map path, and the photo notes path (`media/photos/README.md`) when that file exists, on every unit; `design-compose-batch` `batch.reads.create` and `batch.reads.repair` list them. The "skipped in batch" clauses in `page-composition.md` and `template-composition.md` are deleted: the composer writes reviewed `media_path` (custom) or `by_page` (template) from map `output_path` values, and may name one path for every family member (the `by_page` line in `template-composition.md` drops "when the writer pages name per-member images", moved here from family-image-prose, B F1), using map `width`/`height` so small photos stay out of wide heroes, and records the choice in the section rationale. `image-slot-assignment.ts assign` keeps only reviewed fills with byte hashes: the pool-pick branch, `eligible` and `claimed` are deleted; `sharedIdentityGaps`, the `shared_identity` gap code in both domains and `IMAGE_SLOT_SHARED_IDENTITY` are deleted. The slot audit attaches the same two paths to `missing_slots` repair units, and `missing-slots.md` repair chooses from them instead of copying a manifest pick.

## Why

#838: client photos went unused and pages shipped generated scenes or no image. Batch composition never saw the pool, and a script then filled empty slots with the first photo in path order, a choice with no named source. Buffalo's verified state has 283 slots, all reviewed, zero pool picks.

## Done-criteria

These are the door's criteria: seed decision #838 has no `Done when:` clause.

1. `assign` over compositions with an unfilled slot writes no fill for it, and `check` reports it as `missing`; reviewed fills are recorded with their byte hashes as before. Proof: own test, failing before the change (today the slot gets a pool pick).
2. A batch composition unit and a `missing_slots` repair unit both carry the photo map and photo notes paths, the batch worker's declared reads include them, and the worker's read of both passes the business-read guard. Proof: own tests on the planner unit shape, the batch read declaration and the guard. (B,C)
