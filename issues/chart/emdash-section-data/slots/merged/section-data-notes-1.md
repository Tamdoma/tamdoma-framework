# Merged notes: section-data-notes-1

Skipped batch (one consultant return, no relabelling): B t6dy, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-emdash-section-data--/2026-12-15T10-22-36-114Z_c558d95f-4e17-49ef-9884-f43b9996ecec.jsonl, merged 2026-12-15T10:30:53Z. Notes: slots/section-data-notes-1-A.md, slots/section-data-notes-1-B.md. Skill paths are under .claude/skills/.

## Q1 identity and missing data

- M1 [A N1, B D1] One resolver used by hero and blocks: non-empty binding.consumer_id, else consumer, else the single content_source or content_mapping (a one-item list counts). Never a retry of a weaker key. Cost: repeats extraction's precedence.
- M2 [A N1] When a section names no source at all, the role is the key, as today.
- M3 [A N4, B R1] undefined data on a section marked conditional is skipped. Undefined on any other section, and any present value that is not an object, stops with file, page, role and key. Cost: an old page that silently lost a section now stops.
- M4 [A N5, ran] M1 to M3 over every kept dev-build-emdash fixture with page data and six pages of two real client sites: no miss, no duplicate key. [A N6] One real client site has 5 sections whose consumer id differs from the mapping. Most older compositions carry no binding.
- M5 [A N3 against B D1a] An unlabelled slice (no binding, no consumer, emitted key source--slug) stops under M3 instead of being joined by heading.

## Q2 edits

- M6 [A N7, B D2] The block _key is the resolved key. Both fill loops map a live block to {key: _key, section_id: _key} through one exported function that a unit test can call. collectSectionIds, ordinals, index pairing and the _type fallback go. The map format stays.
- M7 [A N9, B E2a, both ran] EmDash refuses a duplicate key and keeps keys across a reversed update. No duplicate check is added.

## Q3 writer lists

- M8 [A N10, B D3] The text-only carve-out goes (TEXT_ONLY_ROLES, ROLE_LEAF_DROPS, dropsLeaf). Both roles get an items repeater.
- M9 [A N11, ran] A collection spec that names its required leaves requires only those, so a related link needs href alone. Scratch run on 3ba1df6bcf: only the two roles change in block-map.json. Red tests: the two block-map goldens and the label catalog. Green: adapters, offer-content, block-mapping, section-field-roles, scan-section-shape-alignment, fidelity-role-source.
- M10 [A N12, B D3] The grid gains title and href, declared in the section shape contract, beside county and links. All optional.
- M11 [A N13, ran] links stays declared as a string, so a nested links array is refused by EmDash with its path. This covers county with links, and a mixed title, href, links row.

## Q4 dataSource

- M12 [A N15, B D4a] dataSource is told apart before any data lookup and never reads page sections. related-page-routes is loaded into items. Every other projection stops by name.
- M13 [B D4a, Q4x, A read] The dataset file is related-page-routes--<slug of the consuming route>.json, with the slug from pageRouteSlug (dev-build-astro/scripts/lib/navigation/index.js), because page-assembly.md imports the file "for the consuming route" and one template serves many routes. A missing file stops. The declared variant is not used to pick the file.
- M14 [A read] The file sits in src/data/shared/, or in src/offers/<slug>/data/ for an offer (shared-data-prepass.md, offer_slug).
- M15 [A N15, B D4] Framing: the composition's props and literal binding values go beside items, and the row's declared fields are kept.
- M16 [A N16, B D4a, both ran] One related-links row holds title, content, href, label, id, slug and isFeatured. The kit sub-field type gains boolean. Values survive storage and props, false included. New en and hr labels for id, slug and isFeatured.
- M17 [A N17] convert-fit reports an unsupported projection before any write, through the same decision function. add-offer reaches it through buildOfferEntry.

## Q5 leaves

- M18 [A N20] Two leaves: section-identity (M1 to M7, with every dataSource section stopping by name), then section-lists (M8 to M17), blocked by the first because related-page-routes replaces that stop.
- M19 [A N21, B P1 to P3] Steps in the kept offer-content, block-map and adapters tests with distinct values and reversed data order.

## A's leaning

M1 to M19 as written.

## Not carried

- B D1a, join of unlabelled slices by heading: compositions carry binding.consumer_id on every section by contract, dev-build-astro check-extracted-entries.js reports an unbound active section, and M3 stops the rest. B names the stop as acceptable.
- B D1a, stop even when the unlabelled slice is conditional: needs all three of no binding, a sliced source and conditional, which no current producer writes.
- B D1, no role-only fallback: today's seed has it, and M3 makes a wrong guess stop.
- B D3 and R3, a pre-mapper refusal of unrepresentable rows for these two roles: M11 gets the refusal from EmDash with no new code.
- B Q3x, stop when a grid carries a nested cta object: a top-level field the row does not declare is dropped for every role today, not only these two, and the rendered link makes compare fail the route (compare.ts).
- B Q1x, stop on two heroes: a second hero is a composition defect, not a lookup defect.
- B D4a, exact row-shape check at load: the prepass builds these rows by script contract, verify-composition-coverage.js checkCanonicalDataset checks presence and non-empty, and EmDash refuses a row without href.
- B D4, refusing a conflicting composition-supplied items: checkDataSourceOwnedProps already refuses it before the static build passes, and M12 writes the dataset last.
- B D5, three leaves: the canonical part is one function and one row use. A third leaf adds a full review and merge cycle for it.
- A N2 and N8, N14, N18, N19 stay rejected for their stated reasons.

## Points where positions differ

M2, M3 with M5, M11, M13 (declared variant), M18.

## Rebuttal: section-data-rebuttal-1, 2026-12-15T10:35:18Z

Skipped batch, seat B: t6dy, session c558d95f-4e17-49ef-9884-f43b9996ecec (slots/section-data-rebuttal-1-B.md).

- R1 against M2: carried. The role fallback goes. A section that names no consumer, source or mapping is skipped when conditional and stops otherwise. A ran it over every kept fixture: none relies on the role alone.
- R2 against M3 and M5: carried, smaller. When a conditional section's bare key is missing but the page holds a key that starts with that source plus "--", the source was not absent, so it stops. No heading match is needed to know that.
- R3, R4 and R5 against M10, M11 and the not-carried list: the failures are carried, the three remedies are replaced by one. M20: after mapping a section, every href value in its static data must be present in the mapped fields, counted with repeats, else it stops naming the section and the lost links. It covers the towns prop, the cities list, the mixed row and the cta object, and any later shape, with no list of roles. Keys ending in href, any case, non-empty string values.
- M20 evidence, A ran on 2026-12-15: over the kept dev-build-emdash fixtures and every passing extraction fixture it reports nothing. On two real client sites it reports two losses, a second button (secondaryCtaHref) and a listing's footer button (footerCtaHref), both dropped silently today. Zero false stops seen.
- R6 against M12 and M17: carried. The supported pair is role related-links with projection related-page-routes.
- R7 against M13: the fact is carried (pageRouteSlug is not exported, A read), the remedy is not. Exporting the existing function is one word, and a rewritten join is a second copy of the rule that names the file.
- R8 against the not-carried list: carried. The loader checks the file it opens: a non-empty array of rows with string id, slug, label and href and an optional boolean isFeatured.

## Final check: section-data-final-check-1, 2026-12-15

Skipped batch, seat B: t6dy, same session (slots/section-data-final-check-1-B.md). One finding, carried: the R2 stop looks only at "source--" keys that no other section of the page resolves to. M20 and the other corrections drew no objection.
