# image-source Rebuttal — Slot C

Disagreements, concessions, and evidence-backed corrections on D1–D7 (verified against HEAD and Buffalo on 2026-11-23):

## D1 — Family image: keep `shared_by_family` (reject `by_page`-only)
A/B reject `shared_by_family` as "many consumers" and "a second form". Both claims fail code inspection:
- **Signpost 1a violation under `by_page`-only:** Buffalo `templates/home.json` (`pages=16`) repeats 3 paths 16 times each (48 entries), and `service-location-bed-bugs.json` repeats 2 paths 17 times each (34 entries) — 265 duplicated lines across 9 templates. Any `pages[]` addition breaks as `missing` unless duplicated into `by_page`; swapping one family hero requires editing 16–28 copies.
- **Only 2 runtime code consumers:** HEAD `family-membership.ts`, `site-media-publisher.ts:557-595`, and `image-prop-wiring.js` need **zero** changes because `assign` emits the same `pool_revision: 'reviewed'` manifest slots. Only `image-slot-assignment.ts` (`compositionDecls`/`assignImageSlots`) and `extract-template-family.ts:555-575` (3 lines for `alt`) read template `images[]`, plus Gate 3/4/`composition-slot-audit` path-safety rules.
- **Matches the seed & keeps C3 intact:** `INTAKE.md` `#839` and Handoff Notes S4 explicitly ask for a `shared_by_family` form. `{ slot, shared_by_family: { media_path, alt }, by_page?: {...} }` preserves C3 (bare scalar `media_path` stays inert), supports Buffalo's office-override-plus-shared-towns pattern (`location.json`), and gives a family image one home.

## D2 — Service-area grid: concede B's X4
Verified on Buffalo `_component-map.json`: Buffalo ships `comp-section-service-area-map` (`consumes_shape: ['related-links', 'child-listing']`), **not** `comp-section-service-area-grid`, while it **does** ship `comp-section-client-gallery`. Removing the 4-trade filter from the `comp-section-client-gallery` row only (keeping `comp-section-service-area-grid` scoped or unforced where a map component serves geo links) avoids halting Buffalo's verified component library.

## D3 — `shared_identity`: endorse B's deletion + close B's wired-domain gap (R8/K5)
Once O1 deletes blind pool picking in `image-slot-assignment.ts:381-389`, every valid slot carries `pool_revision: 'reviewed'`, making `fills` permanently empty in both `checkComposition` (`:430`) and `checkWired` (`:555-568`). Keeping `sharedIdentityGaps()` (`:469-483`) and `IMAGE_SLOT_SHARED_IDENTITY` (`image-prop-wiring.js:190-191`) is dead code; delete both plus the dead `dev-build-astro/test/image-prop-wiring/slot-recheck-shared-identity` fixture (Signpost 5a). Replace wired `shared_identity` with the real missing check (B R8/K5): verify each wired `src` matches the `site-media-map.json` published URL of that page's own manifest `source_identity` (one deterministic answer from two named files).

## D4 — Unused-pool evidence: keep O2 (`check --evidence`)
Without O2, `composition-slot-audit` still exits 0 on an all-`base` composition tree while client photos sit unused — reproducing Buffalo's initial walk (130/134 pages on `variant: 'base'`, 0 declared slots, `.temp/fixes15-merged.md:11`). Emitting factual, non-blocking inventory via a separate flag (unclaimed non-logo `photo-map.json` entries with `width x height`, plus `imageEligible: true` sections rendered as `base`) uses zero keyword/count/share proxies and mirrors Gate 12's `EVIDENCE unbound-unit` (`check-candidate-bindings.js:727-729`), surfacing #838 before `dev-build-astro`.

## D5 — Photo origin: write `origin` in `photo-intake-optimizer.ts`
`photo-intake-optimizer.ts:287-294` already walks `media/photos/` subdirectories (`company/`, `services/`, `generated/`, `stock/`, `logos/`). Adding deterministic `origin: 'client' | 'generated' | 'stock'` on `PhotoEntry` (derived from subdirectory, defaulting `'client'` outside `generated/`/`stock/`) gives compositions and O2 one canonical home (1a) instead of guessing between unwritten `media/photos/README.md` and Buffalo's narrative `media/photo-notes.md` (which `page-planner.md` can still pass when present).

## D6 — Gallery feed: endorse B K2 (`images[]`, retire dead `mediaSource`)
Verified on Buffalo `custom/about-us.json:166-188` vs `design-create-components/libraries/canonical-sections/client-gallery.md:59-62`: Buffalo fed `comp-section-client-gallery` via standard `images[]` (`photo-1..4`), flowing cleanly through `image-slot-assignment.ts` and `site-media-publisher.ts`, whereas `mediaSource.manifest_path` (`client-gallery/manifest.json`) has no writer in the framework. Canonicalize `images[]` and delete `mediaSource` from `client-gallery.md` (1a, 3a).

## Recorded fixture correction (merge line 20)
`media-intake-spine.test.ts:232-250` Stage 3a `audit` runs **only** `image-slot-assignment.ts check` (never `assign`) on `recordings/audit/inputs/compositions` and expects `['suggestion_only', 'empty_plural', 'missing']`. Deleting `assign`'s pool pick does not break `recordings/audit` (keep `check` stdout strictly `SlotGap[]`, O2 on `--evidence`); only `recordings/repair` (whose recorded `inputs/assignment-manifest.json` carries a blind pool pick) becomes behaviorally stale and needs 1 paid `by: standing` re-record leaf.
