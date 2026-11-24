# Final-shape check 2, slot C (page-data-by-script, derivation-inputs pick round 2, 2026-11-24)

## [C1]
- **Image props from C8 fold only:** Breaks on Buffalo's working tree. `custom/about-us.json` (`shape: "client-gallery"`, `comp-section-client-gallery`) binds `photos` as a ref-bound prop (`{ "ref": ["client-gallery#on-the-road", ...] }`), whose `GalleryPhoto` items (`SectionClientGallery.astro`) combine writer-markdown H3 `heading`/`caption` with C8 image metadata (`src`, `alt`, `width`, `height`, `candidates`). Treating image props strictly as non-ref C8 folds either halts on `client-gallery.photos` as an unknown ref-bound prop or drops its writer-derived `heading`/`caption`.
- **Snapshot-census names per role:** Breaks on Buffalo's working tree in combination with `[C2]`. `custom/locations.json` and `custom/contact.json` bind `list-items.items` to `comp-section-office-directory` (`Office[]`: `{ name, address, phone, phoneHref, hours, rating }`), while `comp-section-local-pests`, `comp-section-location-details`, and `comp-section-trust-signals` bind `list-items.items` to `Item[]`. One `list-items` role cannot carry one unambiguous `items` kind/sub-field list for both `Office[]` and `Item[]` (and adding `Office` sub-fields to `list-items.fields` leaks office-only fields into `generate-emdash-block-map.ts`'s `list-items` repeater).
- **Owed list in the same leaf:** Breaks one omitted test on framework main `cd021adb3d`: `.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts` (`EXPECTED_MAP`, `buildBlockMap()` equality, and per-role assertions on `body-prose.body`, `related-links` `["label"]`, `hero.pageFields`) fails on any vocabulary field change and must be added to the owed list (alongside `field_roles` parity enforced by `section-contract.js` `fieldRolesForEntry`).
- **`location-sanborn` probe:** Holds.

## [C2]
- **Item grammar keyed by role sub-field paths:** Breaks on Buffalo's working tree on the `list-items` collision above (`Office[]` vs `Item[]` under the same role `list-items`); resolving it requires either giving `office-directory` its own role or matching sub-fields by form rather than solely by role.
- **Deleting `splitTitleDescription` while `check-extracted-entries.js` keeps it:** Breaks on framework main `cd021adb3d`. `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` imports `splitTitleDescription` from `./lib/composition/section-contract.js` and calls it on list units. Deleting `splitTitleDescription` from `section-contract.js` while `check-extracted-entries.js` still calls it throws `TypeError: splitTitleDescription is not a function` on landing-lane checks and `composition-spine.test.ts` unless the helper is inlined into `check-extracted-entries.js` (or kept exported until landing leaves agent extraction).

## [C3]
- **Withdrawn (no body check in derivation; component probe):** Holds.

## [C5]
- **Shared side-effect-free route-to-kind module (`thank-you` and `form-error` only):** Holds.
- **`family-membership.ts check` `status` bucket:** Holds.

## [C6]
- **`page-assembly-finalize.md` Step 8 `homeHref` + halt on missing second section:** Holds.

## [C7]
- **Withdrawn (`generate-status-pages.mjs` unchanged):** Holds.

## [C8]
- **`image-prop-wiring` Step 5 website-only removal + `offer-scoping/run-fixtures.ts` update:** Holds.

## [C9]
- **`targeted/apply-change.md` & `targeted/apply-site-annotations.md` source inputs + website `targeted/missing-fields` removal:** Breaks on framework main `cd021adb3d` unless the new source inputs are **optional** (required only when the target is derived page data):
  - Making writer/composition inputs required breaks bounded non-data callers that pass only `output_path` and `project_name` (and `annotations_path`): `.claude/workspaces/website/blueprints/technical-seo-fix.md`, `dev-build-astro/SKILL.md` (`Dispatch and Local Planning`), `.claude/workspaces/website/blueprints/local-business-website.md` (`Fix loop`), and `.claude/hooks/tests/validate-handoff-schema.test.ts` (pins required inputs of `targeted/apply-change`, `targeted/apply-site-annotations`, and `targeted/missing-fields`).
  - `.claude/hooks/tests/analytics-config-contracts.test.ts` asserts the targeted route resolves to `['targeted/apply-change']` so bounded edits never reach derivation; routing `apply-change` through the build entry must be gated to page-data targets only.
  - `.claude/hooks/tests/gate-repairs-adapter.test.ts` asserts `## Subroutine: targeted/missing-fields` is injected; verify the website-lane deletion does not break that test's fixture route.
