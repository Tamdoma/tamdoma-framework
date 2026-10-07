# bundle: revised final shape after B check (A)

All of B F1-F10 (slots/bundle-final-check-B.md) accepted. Revisions:

B3' Optimization runs as an automatic step inside `info-gathering`, before its checkpoint approval (B F4). Approval refuses unless a current, complete optimization result exists for the media pool, or an explicit no-photo result. The optimizer is one script with a narrowly authorized write entry in business-write-gate.ts for its output folder and map only (B F5).
  - Originals stay untouched in `.spec/shared/business/media/photos/` (no archive move, no in-place rename). Optimized files go to a separate managed folder `.spec/shared/business/media/web/photos/` with the same subdirectories; downstream `media_path` points there. Generated files are never read as originals (B F6).
  - Output names are deterministic and unique per source path (collision `team.jpg` + `team.png` gets distinct names); the map (source path/hash, recipe version, output path/hash, oriented dimensions, bytes) lives at `.spec/shared/business/media/web/photo-map.json`, outside the copied photo tree if the copier is pointed at web/photos (B F2). README "Best For" mappings and other filename references resolve through the map (B F1).
  - Current = source hash + recipe version + verified output hash present; stale or missing outputs reconvert; outputs and map publish as one completed revision, failed work cannot satisfy approval (B F6).
  - Recipe (B F9): apply EXIF orientation, then cap width at 1920 px measured after orientation, never upscale; WebP quality 80 (sharp default), alpha kept at alphaQuality 100, sRGB output, metadata stripped. Leaf tests verify representative photos incl. transparency and CMYK.
  - Inputs (B F10): jpg, jpeg, png, tif, tiff, webp, avif. HEIC, animated images and multipage TIFF are reported with path and the needed action (export as JPEG), originals untouched, and excluded from the usable pool. Logos (`media/photos/logos/`) and brand assets are excluded explicitly (B F2).
B4' Mockup prep (blueprint and Direct mode) checks for a current optimization result and routes back to the optimizer if missing; no mockup-time resizing (B F8). Lens per-file size stays a mechanical check before review.
B5' The mockup bundle copies optimized bytes; a later pool rerun never changes a bundle. Site build carries the exact reviewed derivative through a bundle-to-build adapter keyed by derivative path/hash, never re-resolving to the current pool file (B F7). Satellite keeps its own photo contract (1600 px longest side) and is out of scope (B F3).

Check: any remaining disagreement or missing mechanism in this revision only.
