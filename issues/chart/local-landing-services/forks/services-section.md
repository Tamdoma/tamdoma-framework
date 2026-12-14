# Section id and featured/plain shape

## Question

Which section id, which pages must hold it, and how a featured row differs from a plain one in rows, copy, check and component. Options: a) reuse services-grid; b) new id; c) child-links.

## Findings

Findings: slots/merged/open-forks-notes-1.md (notes A, B; rebuttal open-forks-rebuttal-1). Standing dissent: none. Evidence: section-patterns.md:17,63,76; dev-build-astro/scripts/lib/page-data/derive.ts:98 parses `[x](y): desc`; section-shape-contract.ts child-listing groups/items. Pitfalls: child-listing requires items, so a groups-only binding must pass the existing required-fields fixtures; "More services" is the one copy string, named in section-patterns.md; the decision's card icon has no data source.

## Taken

A's pick, 2026-12-14: a. `services-grid`; gate `SERVICES_SECTION_MISSING` on local-route stems holding a `gbp_landing_page` or `home` page; carry writes one `section: services-grid` row per service route with `group` and `featured: true`; copy `[name](href)` plain, `[name](href): one line` featured; `services-links` checks same hrefs, same order, a line exactly on featured rows; `comp-section-services-directory` binds `child-listing`, an item with `content` is a card, and the component picks each card's icon from the design system's icon set (no data field). Decided by evidence (the id and its item form already exist) and removing over adding. Rejected: b one more pattern and build mapping; c operator-only table form.

Correction 2026-12-14 (A, leaf-review-1 F19): no icon set exists in the framework (search of skills for an icon library found none). The card icon is one inline service icon defined in the canonical section, the same on every featured card; no icon data field is added. Rejected: a per-service icon field (the decision names no source for it).
