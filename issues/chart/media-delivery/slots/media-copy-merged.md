# media-copy merged round (A + B)

Sources: slots/media-copy-A.md, slots/media-copy-B.md. HEAD 09f8b8047.

Evidence (A,B): full mirror media-asset-preparation.md:67-117 with count-equality check and image-only HALT (:142-149). resolve-assets copies before matching (resolve-assets.md:61-83) (B). Second public/images/photos/ copy is Stopsol behavior, not a HEAD mechanism (A,B). Singular `image` passes the audit (composition-slot-audit.md:64-70); page and template composition emit suggestions by design (page-composition.md:108-118, template-composition.md:93-115); extraction keeps only plural assignments (content-extraction.md:202-206) (B). Astro copies public/ as-is (docs.astro.build images guide) (B).

## Q1 · Ship only used media, or the whole pool?
- 1a (recommended, A,B) One publisher copies the resolved reference set: all composed and template-instantiated pages, video companions (poster, captions, alternative), CSS/script references, chrome and SEO assets. Same bytes get one destination. Inner-page slots match against the optimized pool without mirroring it. Cost: replace copy-before-match and count checks with assignment and reference-set checks; components must declare their dependencies.
- 1b (A,B) Mirror the optimized pool plus reviewed bundle copies. Cost: unused files ship, two namespaces.

## Q2 · Public folder layout
- 2a (recommended, B; A agrees on one root) `public/media/` with photos/, brand/, videos/<use-and-revision>/ (video, poster, captions); offers under public/offers/<slug>/media/. Names from verified identities so equal basenames never collide. One declared favicon URL. Cost: migrate /images/ assumptions together (resolve-assets.md:52-57,222-225).
- 2b (B) Keep public/images/{photos,brand}/ plus public/video/<use-and-revision>/. Cost: less migration, video companions and posters need placement rules.

## Q3 · When does every image slot get a real photo?
- 3a (recommended, A,B) Before the composition audit. Mockup pages keep their reviewed assignments; pages without mockups pick from the optimized pool with map revision recorded; templates bind to an assignment manifest per real page, section and slot. Suggestions never satisfy a slot. Audit fails singular and plural gaps per slot; triage per finding. Cost: new assignment handoff into compose batch and repair reads (design-compose-batch SKILL.md:21-57) (B).
- 3b (B) Build finalize assigns inner-page photos; the audit checks an explicit deferred binding. Cost: missing photos found later.

## Q4 · When does the copy happen?
- 4a (recommended, B; A silent) In data-extraction-finalize, after component and extraction work, before page assembly. Components emit URLs via the destination map and never copy binaries. Cost: no public files during component build.
- 4b (B) In development prep, before components. Requires 3a. Cost: prep route change; benefit only matters for early previews.

Pitfalls (A,B): reviewed derivatives never replaced by current pool; publisher owns its destinations and replaces only its previous set; Stopsol leftovers need an explicit migration inventory; #161: video comes from the typed lane, raw uploads never scanned or copied; satellite out of scope; #174 stays with verifier-boundaries.

## Rebuttal applied (B F1-F5)
- Both Q3 options normalize a supported singular `image` into canonical plural `images` before extraction (contracts.md:77-79, content-extraction.md:202-206) (F1).
- Both Q3 options keep every declared slot as an obligation and check every instantiated page/section/slot before assembly; absent `requiresImage`, optional galleries, empty pool and late base-variant selection never hide a gap (image-prop-wiring.md:58-114, image-prop-wiring.js:68-78, resolve-assets.md:185-193, media-asset-integration.md:83-90). Under 3b the audit records assignment as pending, not complete (F2).
- The publisher replaces, not joins, existing provisioning: auto resolution, supplied-manifest prep and composition wiring all consume the same selected publication (media-asset-integration.md:108-113, image-prop-wiring.md:84-89). Manifest-wins and needs_photography writes (media-asset-integration.md:226-241) cannot override reviewed assignments (F3).
- 4a: known carried dependencies get planned destinations before component conversion (assetUrl(), component-build.md:128); finalize verifies and publishes; Gate 1 (fidelity-gate.md:54-60) allows only URL changes proven by the adapter map (F4).
- 1b is a scope change to the intake destination ("exactly referenced media into one public location"), with deployed size growing with the unused pool (F5).
