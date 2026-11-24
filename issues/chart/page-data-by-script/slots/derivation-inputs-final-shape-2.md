# Derivation inputs, proposed final shape round 2 (2026-11-24)

Round: derivation-inputs pick, after final checks B and C. Only changed corrections are listed; [C4] and [C6] stand as in slots/derivation-inputs-final-shape.md with the additions below. New or changed text is marked [R2].

## [C1] kind from the vocabulary
- [R2] Image props are not literals for C1. They come from the C8 image fold (B1).
- [R2] The role's `fields` and typed prop list take the names the snapshot binds per role, set from a census of the snapshot, not a blanket rename. Names a role already uses elsewhere stay (`section-intro.body`, `cta.body` where bound). Done-criterion stays zero unknown (role, prop) pairs.
- [R2] Owed in the same leaf: `adapters.test.ts` (`component_props` as a list), `section-field-roles.test.ts` (`related-links` paths), `generate-emdash-block-map.ts` `SHORT_LEAVES` and `required_fields`, `label-expectations.ts`, emdash-kit seed fixtures, block map `--check` output.
- [R2] Probe before handoff: `location-sanborn` binds `items` and `groups` to one ref (B3); decide which units feed which prop before the leaf is written.

## [C2] item grammar
- [R2] One item grammar in the derivation, with the item sub-field names declared per role in the vocabulary's existing sub-field paths (`items[].question`, `items[].answer` ...). A line or H3 unit fills declared sub-fields only by an explicit form; a line that matches no declared form becomes a text item. No fallback writes `{title: <line>}`. The form list (bold lead, leading link with trailing text, `Label: value` rows, H3 units, question pairs, quotes, office rows) is fixed from a census of the snapshot's committed item shapes and their writer lines before the leaf is written (B4, C2 colon bullets).
- [R2] `splitTitleDescription` is deleted with `extract-template-family.ts`'s import, in the leaf that rewrites that script; `check-extracted-entries.js` keeps it until the landing lane leaves agent extraction (B5, C2).

## [C3] withdrawn
- [R2] No body check in the derivation. #837's defect is removed at its producer: the grammar cannot write a title-only sentence item, and the walk's components render a text item as text (canonical by seed-837). `propsMisfit` and the loader stay as they are. B8's phase order question and the 1-of-22 loader cost leave this chart. Probe before handoff, owned by the switch leaf: every walk component that renders a title and body per item renders a text item as text.

## [C5] status identity
- [R2] The route-to-kind function lives in a small shared module with no side effects, imported by `generate-status-pages.mjs`, the derivation and `family-membership.ts`. It covers `thank-you` and `form-error` only; a `/404` unit keeps today's handling, so `family-resolver.test.ts`'s markerless-404 case stays.
- [R2] `family-membership.ts check` returns status units in a `status` bucket, checked for `UNIT_NO_ARTIFACT` like the others and read by `finalize/coverage.md` Step 4.

## [C6] additions
- [R2] `page-assembly-finalize.md` Step 8 panel text names `homeHref` (B12). A status page with no second section halts naming the page, since the walk's panel requires `block` (B13).

## [C7] withdrawn
- [R2] `generate-status-pages.mjs` is unchanged: it keeps seeding `STATUS_COPY` when no derived data exists. Taken Q5 halts only a planned route with no writer page, which C4 already does through `units[]`. An unplanned route keeps today's default, so no late halt is added for form sites with no planned rows, and offer-only runs keep their receipts (B15, C7). The STATUS_COPY narrowing in the build entry draft is deleted. Follow-up outside this chart: nothing plans `/thank-you` and `/form-error` by script (Buffalo's page plan has neither; only the IA prose and the stale `route-facts.yaml` name them).

## [C8] additions
- [R2] `image-prop-wiring` Step 5 write is removed for the website lane only; offer data and the satellite adapter keep it (B16). `offer-scoping/run-fixtures.ts` assertion on `media-asset-integration.md` is updated in the same leaf (C).

## [C9] scoped
- [R2] `targeted/apply-change.md` and `targeted/apply-site-annotations.md` gain the writer and composition source inputs; a page-data target is edited at its writer page or composition and the round ends through the build entry; the site review evidence rule admits those source paths (B17, C). `targeted/missing-fields` is deleted for the website lane and kept for landing (B18). `dev-build-emdash` `targeted/apply-change` is left as is in this chart (its truth is `src/data` before import); recorded follow-up.
