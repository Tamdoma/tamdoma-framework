# Derivation inputs, merged notes (2026-11-24)

Sources: slots/derivation-inputs-A.md, -B.md, -C.md. Tags name the slots that hold a line.

## Q1 prop kind source
- (a) The existing shape definition, keyed by the section's `shape` (A, B). B's form: the role's existing `component_props` list becomes the typed prop-name-to-kind list, `extractor_projection` is deleted (no production reader, B E1), only ref-bound props need a kind, and the role's `fields` take the walk's names (`content` for `body`, `heading` for `headline`, `items` for `links`), a rename that waits on N3. Cost: block map `--check`, vocabulary-pinning tests and `section-contract.js` load change; reverses "`SECTION_SHAPE_BY_ROLE` stays" (B).
- (d) The composer writes `kind` on each `{ref}` from a closed `PropKind` enum in `section-shape-contract.ts`, validated by Gate 12 (C). Reason: one role carries several item shapes and one component runs in several modes per section (C). Cost: model-facing composition guidance and a stage 2 re-record, and a kind backfill in the Buffalo snapshot (C); 437 stored copies of a role fact, 435 of 437 refs equal the section id (B E5).
- (b) rejected (A, B, C): main's `component-loader` reads 1 of 22 Buffalo components (B E4, C); Props types erase kinds (62 of 85 bound props are `string`, B; `Item` has 15 optional fields, C); no `.astro` files exist at composition or copy review (C).
- (c) rejected (A, B, C): a second definition beside the vocabulary (signpost 3a), and a name-only table cannot tell `items` apart across roles.
- Evidence: 324 of 569 Buffalo bindings, 39 of 53 (role, prop) pairs, are not in the vocabulary (B E2, C). Every section carries `shape` (A).
- Pitfalls: an undeclared ref-bound prop, removed by a halt naming section and prop plus zero unknown pairs on the snapshot (A, B P1); roles that look wrong for their component (testimonials under `list-items`), removed by a probe listing every (role, component) pair (B P2); a missing composer kind, removed by Gate 12 (C).
- Differ: (a) role-keyed (A, B) vs (d) composer-written (C). C's polymorphism case is answered under (a) only if item structure comes from somewhere other than the kind (see Q2).

## Q2 #837 body rule
- Item structure from the writer markdown by the walk's `listItems` rule: a title only when every line has a bold lead, otherwise text items; H3 units give one item each holding heading and body (A, B). `splitTitleDescription`'s `:` and em dash guess is deleted, because a mid-sentence em dash splits a sentence falsely (B; C pitfall 1). Evidence: Buffalo `section-content.ts` `Item = string | ItemRecord`, `listItems` (A, B, C); Buffalo bullets 170 bold lead with body, 168 plain, 0 bold only (B E11).
- Who says a component needs a body: the component's Props required item members, judged by main's existing `propsMisfit` in `candidate-binding.js` on the derived values (B); a section `shape` not in the component's `consumes_shape` (A); the composer's `PropKind`, with body-required and title-only kinds (C).
- The walk's #837 fix is in the component: `_component-map.json` `comp-section-feature-blocks` renders plain list lines as a checklist group, never title-only cards (A, C).
- Pitfalls: the loader cannot read a component so nothing misfits, removed by a done-criterion that `componentPropsFor` reads every bound snapshot component (B P5); a card typed `Item` shows a bodiless card, removed by a probe over Buffalo components (B P6); `check-extracted-entries.js` imports `splitTitleDescription`, removed by the same leaf dropping the import (B P8) or leaving it until removal (C).
- Differ: Props (B) vs `consumes_shape` (A) vs `PropKind` (C).

## Q3 status pages
- Find through writer manifest `units[]` like every page; no scan of `custom-pages/` (B, C). Main maps SECONDARY page-plan rows to `custom-page` units (B E14). Rejected: `route-facts.yaml` as the oracle, because `plan-units.ts` copies it from the page plan and Buffalo's copy is stale (B), against A. C keeps `--route-facts` as a completeness check.
- Planned: a page-plan row reaches the derivation as a unit; a unit with no file halts, for every unit (B). C adds a derivation-time check against `route-facts.yaml`.
- Status identity: one route-to-kind function exported from `generate-status-pages.mjs` (B) vs `kit/nonindexable-archetypes.json` (C); two lists exist today (B, C).
- Shape: the fixed status binding writes `meta`, `hero`, `block`, `home` and `homeHref` (`form-error` links to `/contact`) for `StatusPanel.astro` (B P12, C). `meta` from the meta lookup (B); a fallback to H1 and lead when the lookup lacks it (C).
- Generator: keeps `STATUS_COPY` for `/404` and non-root offer receipts; halts for root `/thank-you` and `/form-error` when derived data is missing (B, C).
- Buffalo has no status unit rows: a named operator step to restore page-plan rows, or the fixture adds them by hand and says so (B P9); add the rows to the snapshot (C). Status units leave the secondary set so two producers do not make one page (B P10).
- Questions: should the IA plan the two routes by script when a form exists (B); does a form-free site pass with zero status routes (C).

## Q4 remaining writers
- The derivation owns every byte of the files it derives; it clears by its own unit file list, never by folder (`_section-map.ts`, `_types.ts`, `_registry.ts` live in family folders) (A, B P15, C).
- `image-prop-wiring` Step 5 website write folds into the derivation from composition, `assignment-manifest.json` and the map entry; the byte check stays after publish (A, B, C).
- `media-asset-integration` Steps 4, 4B, 5 and `team-data-integration` Step 5 page writes are removed, their input read by the derivation if wanted (A, B, C). No blueprint binds `media_manifest_path` or `team_data_path`, and both are no-ops when absent (B E23, E24). Step 6 `team-directory.json` stays (B, C).
- `rewriteDataFiles`: unchanged, because derived data already holds the map's final urls and `publishMedia` refuses a stale map (B E20, E21), so it finds nothing in derived files and keeps rewriting `shared/` (B); deleted, with `shared-data-prepass` resolving the logo from the map it already reads (C); limited to non-derived files (A).
- Satellite adapter: untouched; no blueprint reaches it (B E23) or it stays for satellites (C).
- `rebuild.md`, deploy and handover build committed data with plain `astro build`; no deploy check (B, C). A's build-input staleness function is dropped by A's own reading of the locks.
- Repair and change routes that edit data files (`targeted/missing-fields`, `targeted/apply-site-annotations`, `targeted/apply-change`, `dev-build-emdash` `targeted/apply-change`) are overwritten by the next derivation and must edit the source and derive again (B, the largest gap).
- With zero extraction units, the three extraction blueprint phases collapse into one deterministic phase, removing `advance-phase.ts`'s parallel manifest refusal (C; B F5 in the recheck).
- Template member image `alt` has no reader on main (`by_page` in compositions, no `alt` in `assignment-manifest.json`), probe before handoff (B P14). Image `source` value set differs between `kit/contracts.md` and the validator (B P17).
