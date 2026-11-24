# Final-shape check 3, slot C (page-data-by-script, derivation-inputs pick round 3, 2026-11-24)

## [C1]
- **Ref-bound collection joining grammar text + C8 image fields (`client-gallery.photos`):** Holds.
- **`field_roles` parity + `emdash-kit/block-map.test.ts` in owed list:** Holds (also covers `block-map.test.ts`'s `expect(map).toHaveLength(13)` if `[C2]` adds a new role).

## [C2]
- **Lone link `[Title](href)` -> `{title, href}`:** Holds.
- **Item sub-field names per role + `NARRATIVE_FIELD_PATHS_BY_ROLE`:** Holds.
- **Halt when a role declaring item sub-fields gets a line matching no form:** Breaks on Buffalo's working tree. `homepage.md` (`trust-signals`) and `services.md` (`trust-signals`) are bound under `shape: "list-items"` (`comp-section-trust-signals`) and contain 6 plain-sentence bullets with no bold lead, no link, and no `Label: value` colon (e.g. `A state-certified, licensed and insured pest control operator.`), while `homepage.md` (`trust-signals`) also mixes a colon bullet (`As seen on TV: ...`) in the same section. Because `list-items` declares `items[].title` and `items[].description`, halting on unmatched lines fails on Buffalo's own `trust-signals` sections unless plain text items remain valid on `Item[]` roles (or `trust-signals` moves to a sub-field-less role and accepts mixed lines as text).
- **Moving conflicting sections to a fitting or new vocabulary role:** Holds.

## [C5]
- **Plain JS module + keeping `generated` skip for `/404`:** Holds (must be CJS `.js` so CJS `check-extracted-entries.js`, ESM `generate-status-pages.mjs`, and Bun `family-membership.ts` all load it cleanly).
- **`check-extracted-entries.js` status check + `coverage.md` Step 4 `status` scope:** Holds.

## [C6]
- **`write-content` `custom-page.md` "Status pages" requires a second section:** Breaks on framework main `cd021adb3d`. `write-content/subroutines/units/custom-page.md` (`Status pages`) does **not** require a second `<!-- section: ... -->` block (it specifies 40–80 words, H1 + outcome lines, optional office phones when `inputs.offices` is present, and an onward link). A writer following `Status pages` verbatim can emit a single-section status page (especially when `inputs.offices` is absent or `[]`), which `[C6]`'s one-section halt would reject unless `custom-page.md` (`Status pages`) is updated in the same leaf to mandate two sections.

## [C9]
- **Optional source inputs + build entry only on page-data targets:** Holds.
- **Listing `.spec/` source paths in `affected_files` and `touched_files`:** Breaks on framework main `cd021adb3d`:
  - `dev-cf-workers-deploy/SKILL.md` (`review_deploy`) and `dev-cf-workers-deploy/scripts/deploy-core.ts` stage only project-relative `affected_files` under `project_root` (`output_path`) and refuse path escapes; listing `.spec/` writer/composition paths outside `output_path` in `affected_files` fails `review_deploy`.
  - `dev-build-astro/subroutines/targeted/apply-site-annotations.md` (`Step 2: Map Route And Source Owner`, `Step 5: Atomic Manifest Append Last`, `Scripted rounds`) requires `touched_files` and `edit_evidence.paths` to stay strictly project-relative under `output_path` ("Files outside the Astro root ... are outside the round and are never listed in `paths`"). `affected_files` and `touched_files` must stay scoped to the rewritten derived files under `output_path` (which carry the shipped change), with `.spec/` source paths recorded separately if needed.
