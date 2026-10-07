# Public media copy

## Question
Q1: Copy only composition-referenced assets into one canonical public location, or keep a full media mirror plus component-selected copies?

### Carries
- mockup-delivery/forks/video.md Taken: videos are a typed group (never images[]) from pool media/web/videos/ with posters and WebVTT companions, carried through the same bundle-to-build adapter.
- L06 hero/slot fields.
- mockup-delivery/forks/bundle.md Taken: optimized pool at media/web/photos/ with photo-map.json; site build carries the reviewed mockup derivative via a bundle-to-build adapter, never re-resolving to the current pool; logos copied unchanged.

## Findings
- B C18-Q1 recommends one reference-driven location; full mirror keeps unused large originals and conflicting URLs. Source media never deleted.
- Round 11 exchange (2026-10-06): A view slots/media-copy-A.md, B blind round slots/media-copy-B.md, merged slots/media-copy-merged.md (B rebuttal F1-F5 applied), rebuttal slots/media-copy-rebuttal-B.md.

## Taken
Operator 2026-10-06: "1a | 2a - but this all goes into src/public right? | 3a | 4a"

Reason (operator): ship only what pages use, from one folder, with photos picked early and copied once.

Clarification of the operator question: Astro's static folder is `<site root>/public/` (sibling of `src/`, e.g. `website/public/`), copied byte-for-byte into dist. `src/assets/` is Astro's processed-image path, which re-encodes; it is not used, because reviewed derivatives must ship as the same bytes (bundle Taken). Offers keep `public/offers/<slug>/`.

- One publisher (1a, 4a) in data-extraction-finalize, after component and extraction work, before page assembly. It copies the resolved reference set once: all composed and template-instantiated pages, video groups (video, poster, captions, linked alternative), CSS/script references, chrome and SEO assets. Same bytes get one destination. It replaces the full mirror in media-asset-preparation, auto resolution and supplied-manifest prep (media-asset-integration.md:108-113) and composition wiring (image-prop-wiring.md:84-89). Manifest-wins and needs_photography writes (media-asset-integration.md:226-241) never override reviewed assignments. Reuse checks hash and revision, not existence. It owns its destinations and replaces only its previous set after validation.
- Known carried dependencies get planned destinations before component conversion (assetUrl(), component-build.md:128). Components never copy binaries. Gate 1 (fidelity-gate.md:54-60) allows only URL changes proven by the adapter map.
- Layout (2a): `public/media/{photos,brand,videos/<use-and-revision>}/`, offers `public/offers/<slug>/media/`. Names from verified identities. One declared favicon URL. /images/ assumptions migrate together (resolve-assets.md:52-57,222-225). Returns a source-identity-to-URL map used by props, chrome, SEO, CSS and JS.
- Assignment (3a): every declared image slot is resolved before the composition audit. Mockup pages keep reviewed assignments. Pages without mockups pick from the optimized pool with map revision recorded. Templates bind to an assignment manifest per real page, section and slot, with no single sample photo reused across entities. Suggestions never satisfy a slot. The audit fails singular and plural gaps per slot, with per-finding triage. Compose batch create and repair reads gain the assignment handoff (design-compose-batch SKILL.md:21-57). Singular `image` normalizes to plural `images` before extraction. Every instantiated slot is rechecked before assembly; absent requiresImage, optional galleries, empty pool or late base-variant selection never hide a gap.
- #161: video comes from the typed video lane; raw uploads are never scanned or copied.
- Stopsol leftovers need an explicit migration inventory, never a blind delete. Satellite out of scope. #174 stays with verifier-boundaries.
- Done-criteria: two pages share one image; CSS background reachable; unreferenced large original absent; pool rerun leaves reviewed bytes unchanged; conflicting basenames; logo variants; caption and offer URLs; singular suggestion-only, empty plural, one missing card of four, template entity without assignment, empty pool with required hero all fail.

Foreclosed: optimized-pool mirror (1b); split images/video roots (2b); build-time assignment (3b); copy at development prep (4b); src/assets processing for reviewed media.
