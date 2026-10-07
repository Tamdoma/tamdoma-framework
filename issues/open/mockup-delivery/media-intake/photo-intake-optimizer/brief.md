# Brief: photo-intake-optimizer

## What
An automatic step inside `info-gathering`, before its checkpoint approval, in the four blueprints with that phase (local-business-website, national-brand-website, ecommerce-website, advertising-landing-page). One optimizer script converts the eligible photo pool with sharp (added to package.json) to WebP quality 80, EXIF orientation first, max 1920 px wide after orientation, never enlarged, alphaQuality 100, sRGB, metadata stripped. Originals in `.spec/shared/business/media/photos/` stay untouched. The managed tree `.spec/shared/business/media/web/photos/` holds exactly the current eligible set plus logos copied byte-for-byte, and `.spec/shared/business/media/web/photo-map.json` records each source path and hash, recipe version, output path and hash, oriented dimensions and bytes. Downstream `media_path` points at the managed tree, and README mappings and filename references resolve through the map. Approval refuses without a current complete result. business-write-gate.ts gets a narrow write entry for the output tree and map only. HEIC, animated images and multipage TIFF are not converted and hold approval through triage.

It consumes residue-triage's per-problem triage and operator answer: each unsupported upload is a triage problem whose answer (fix by exporting, or proceed without it) releases the hold. It produces the managed photo tree and map consumed by video-intake-optimizer (photo recipe for posters), mockup-asset-bundle and image-slot-assignment.

## Why
In the Stopsol build behind the mockup-delivery reports, client photos around 10 MB each exceed the Lens per-file limit and get resized ad hoc at mockup time. The operator ruled that photos are shrunk automatically at intake, not in the mockup phase.

## Done-criteria
1. Running the optimizer on a pool with an EXIF-rotated JPEG, a 4000 px PNG with transparency, a CMYK JPEG, a 16-bit TIFF, a WebP and an AVIF writes one WebP per source in the same subfolders: upright, at most 1920 px wide, never wider than its source, alpha kept, sRGB, no metadata. Each map entry holds the recorded fields with hashes matching the files, and every original is byte-identical after the run.
2. `team.jpg` and `team.png` in one folder get distinct output names, identical on a rerun.
3. After deleting or renaming a source and rerunning, the managed tree holds exactly the current eligible set and the map lists the same set. A run killed midway leaves the previous completed revision in place, and approval refuses the unfinished one.
4. info-gathering approval in each of the four blueprints refuses with a message naming the missing, stale (membership, source hash or recipe version) or failed result, and passes on a current result or an explicit no-photo result for an empty applicable intake.
5. A pool with a HEIC, an animated GIF and a multipage TIFF leaves those originals untouched and unconverted, lists each with its path and the action "export as JPEG" in the triage report, and holds approval until the operator answers fix or proceed without it. A pool of only such files never counts as an empty-intake success.
6. Files under `media/photos/logos/` appear in the managed tree byte-identical to their sources and in the map with matching hashes.
7. business-write-gate allows the optimizer's writes to the managed tree and map and refuses its writes anywhere else. Proven by `bun run hooks:selftest`.
8. A README "Best For" mapping naming an original filename resolves to that photo's derivative through the map, and a mockup or component consumer reading `media_path` lists only managed-tree files.
9. Spine (A,B): this leaf adds the photo intake stage, run real on fixture images, to the media spine in `bun run hooks:selftest`, creating the spine test if no stage owner merged before it.
