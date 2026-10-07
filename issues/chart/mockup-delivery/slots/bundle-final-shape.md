# bundle: proposed final shape (A)

Operator 2026-10-06 verbatim: "1a | 2a | 3 -  These need to be shrunk automatically by a process. Turn to webp, max reduce to acceptable quality level (whatever the standard is), reduce to max 1920px width if bigger. In fact, this needs to be done as a subphase of the info gathering phase, not in this phase. |"

B1 (1a) Self-contained mockup delivery folder with source-to-delivery provenance map, per merged round and B rebuttal.
B2 (2a) Mockup prep stages the declared photo pool before parallel builds; workers write delivery paths and never write binaries.
B3 Photo optimization moves upstream. A new system-actor phase `info-gathering-media` runs right after `info-gathering` (checkpoint) in the four blueprints that have it (local-business-website, national-brand-website, ecommerce-website, advertising-landing-page). Precedent for system phases: project-init, seo-audit-call (actor: system).
  - One script converts every raster photo under `.spec/shared/business/media/photos/` (jpg, jpeg, png, tiff, webp) to WebP at quality 80 (sharp's documented default, node_modules/sharp/lib/index.d.ts:1421), downscaled to max width 1920 px only when wider (never upscaled), EXIF orientation applied, alpha kept.
  - Originals move to `.spec/shared/business/media/originals/photos/` untouched; optimized `.webp` files take their place in `media/photos/`, so every consumer keeps reading `media/photos/`. A recorded map (original path/hash, recipe, output path/hash, dimensions, bytes) lives beside them.
  - Idempotent: reruns process only originals whose hash is not in the map; the operator adds photos and reruns.
  - Out of scope: brand assets (logos, SVG), video (video fork), animated images. sharp added to package.json.
B4 Mockups therefore receive already-optimized photos; no mockup-time resize. The Lens per-file size check stays as a mechanical check before review and reports any oversize file as a hard break with its path and size.
B5 The optimized WebP is the approved photo through mockup, review, Lens, components, compositions and site build. media-delivery copies these files and never re-substitutes originals.

Questions for the check:
- Does replacing files in media/photos/ in place (originals moved aside) break any consumer at HEAD that names specific photo filenames or extensions (README "Best For" mappings, media manifests, satellite, page-planner inventory, dev-build-astro image wiring)? Cite.
- Is a new system phase the right "subphase" shape vs extending info-gathering's validation step, given phase/close mechanics (advance-phase, checkpoint approval)? Cite.
- Any pitfall: rerun after mockups exist (bytes change under a reviewed mockup), PNG with transparency, CMYK/16-bit inputs, HEIC from phones.
