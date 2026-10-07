# Mockup asset bundle

## Question
Q1: Does a mockup ship as a self-contained bundle with its photos inside, or do review and Lens serve external media roots?

### Carries
- L01.

## Findings
- A F6.2 and B C03-Q1 both recommend a self-contained bundle (photos under assets/photos/, drop the media_path resolution rule); risk: relative URL rewriting, size limit, changed bytes invalidate review evidence.
- Round 6 exchange (2026-10-06): A view slots/bundle-A.md, B blind round slots/bundle-B.md, merged slots/bundle-merged.md (B rebuttal 1-2 applied), rebuttal slots/bundle-rebuttal-B.md.
- Q1 1a self-contained delivery folder with source-to-delivery provenance map (A,B). Q2 2a prep stages the photo pool before builds (A,B). Q3 held: 3a copy unchanged and stop on oversize (B) vs 3b prep makes a recorded smaller derivative that becomes the approved image through the site build (A). Lens per-file limit 10 MiB (lens mockups.ts:17); Stopsol originals ~10 MB.

## Taken
Operator 2026-10-06: "1a | 2a | 3 -  These need to be shrunk automatically by a process. Turn to webp, max reduce to acceptable quality level (whatever the standard is), reduce to max 1920px width if bigger. In fact, this needs to be done as a subphase of the info gathering phase, not in this phase. |"

Reason (operator): photo shrinking is automatic and belongs to intake, not to mockups.

Final shape: slots/bundle-final-shape.md, revised as slots/bundle-final-shape-r2.md after B checks slots/bundle-final-check-B.md (F1-F10) and slots/bundle-final-check-r2-B.md (F11-F13), all accepted as binding.

- Q1-1a: each mockup delivery folder is self-contained (photos under its own assets/, prefix-safe relative URLs), with a source-to-delivery provenance map. Review, refine and publish use the delivery copy. Both assemblers, the inline page flow and SKILL.md:206 drop the "src resolves under media_path" rule.
- Q2-2a: mockup prep stages the declared photo pool before parallel builds (blueprint and Direct mode); workers write delivery paths and never write binaries.
- Q3 photo optimization in intake: an automatic step inside `info-gathering` before its checkpoint approval, in the four blueprints with that phase. Approval refuses without a current complete optimization result. One optimizer script with a narrow write entry in business-write-gate.ts (output tree and map only).
  - Originals stay untouched in media/photos/. Managed output tree `.spec/shared/business/media/web/photos/` holds exactly the current eligible set (retired derivatives removed) plus logos copied byte-for-byte; downstream media_path points there. Map at media/web/photo-map.json (source path/hash, recipe version, output path/hash, oriented dimensions, bytes). Deterministic unique output names per source path. README mappings and filename references resolve through the map. Generated files are never read as originals.
  - Current = exact source membership + source hash + recipe version + verified output hash. Outputs and map publish as one completed revision; failed work never satisfies approval.
  - Recipe: EXIF orientation first; cap width 1920 px after orientation, never upscale; WebP quality 80 (sharp default, index.d.ts:1421), alphaQuality 100, sRGB, metadata stripped. sharp added to package.json. Leaf tests cover transparency, CMYK and 16-bit inputs.
  - Inputs jpg, jpeg, png, tif, tiff, webp, avif. HEIC, animated images and multipage TIFF are not converted. Unsupported uploads hold approval and go through accepted-residue triage: the orchestrator names each file and the fix (export as JPEG), the operator answers fix or proceed without it. A pool of only unsupported files is never an empty-intake success.
- Mockups receive optimized bytes; no mockup-time resizing. The Lens per-file size check stays a mechanical pre-review check.
- A later pool rerun never changes an existing mockup bundle. The site build carries the reviewed derivative through a bundle-to-build adapter keyed by derivative path/hash, never re-resolving to the current pool file. Satellite keeps its own photo contract and is out of scope.

Foreclosed: outside media root with mount maps (1b); post-build path rewriting (2b); stop-and-ask for oversize photos (3a); mockup-time resizing; in-place replacement of originals.
