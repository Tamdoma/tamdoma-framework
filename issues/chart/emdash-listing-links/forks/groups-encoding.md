# Groups encoding

## Question

Q1. How does a child-listing block carry headed groups through EmDash, which forbids nested repeaters and json block fields (`emdash/src/schema/block-types.ts:3`, `types.ts:187`)?

- (a) Flat `groups` repeater, heading repeated on every row. The adapter regroups consecutive equal headings.
- (b) Flat `groups` repeater, heading only on each group's first row (start marker). The adapter starts a new group at each non-empty heading.
- (c) Drop groups with a stated loss.
- (d) Loud stop in conversion when `groups` is bound.

Q2. How does the runtime adapter (`dev-build-astro/kit/emdash/adapters.ts`, copied into consumer projects, generic `foldFields`) know which repeater to unpack, offer-prefixed block slugs included?

- (a) A fixed field-shape convention in `foldFields`.
- (b) Generated metadata next to the block registry, derived from the contract's `nested` spec.
- (c) Role-keyed unpack in the adapter.

### Carries

- Signposts 2a, 4a. Role scope: child-listing only (forks/role-scope.md).
- Map: slots/merged/map.md P3, P4, P6, P7, P9, P13.

## Findings

- Batch groups-encoding-notes-1 and its rebuttal: slots/merged/groups-encoding-notes-1.md (skipped batch, seat letters).
- Q1: both seats picked (b) independently (N1). B's in-memory trial recovered mixed lists, adjacent equal headings, exact hrefs and a featured row, bare and offer-prefixed (N3).
- Q2: A proposed (a). B's verified ground: project rows may declare any repeater named `groups` with `heading` (`dev-build-emdash/scripts/lib/block-mapping.ts:109-139`), so a shape match would rewrite site-owned data (N10). A dropped (a).
- Requiredness: every leaf is optional (rebuttal N4, `section-shape-contract.ts:366-379`).
- Older hubs: existing `previewCompare` stops a broken offer preview before publish (`add-offer.ts:1007-1010`). No new gate.
- Dissent: none standing.

## Charting proofs

- 2026-12-14, free, local. Command: `bun /tmp/claude-1000/s/369168946289/scratchpad/proof-child-listing.ts`. Inputs: a candidate child-listing row {heading, intro, items repeater [title, content, href], outro, groups repeater [title, content, href, heading]}, all optional, through the real `mapSectionsToSchema` (`dev-build-emdash/scripts/lib/block-mapping.ts`) for `pages` (group null) and offer collection `spring-sale`, then installed EmDash `validateBlockFields` (`node_modules/emdash/src/schema/block-type-contract.ts:196`). Identity: none (in-process). Version: emdash 1.0.1, framework main c42e7ae519. Result: `child_listing` and `spring_sale_child_listing` valid, fields heading:text, intro:text, items:repeater, outro:text, groups:repeater. Cleanup: scratch script deleted after the chart. Limits: does not prove a live EmDash instance's block-type registration, stored-version comparison or admin rendering. It proves only the field-definition contract the installed package validates.

## Taken

A's picks under Full autopilot, 2026-12-14, not operator words: Q1 (b), Q2 (c).

Q1 (b), decided by evidence and signpost 2a. The child-listing row gets optional `items` and optional `groups` repeaters (both with sub-fields title, content, href, all optional). `groups` adds `heading` placed after the leaves, so the admin collapses rows to their title. The generator's existing `collectionItems` already emits those leaves. The child-listing entries leave `TEXT_ONLY_ROLES` and `ROLE_LEAF_DROPS`, and inherited required flags are dropped for this role's leaves. Conversion packs `groups[].items[]` into `groups` rows with the heading on each group's first row only, before the ordinary repeater projection, so the existing checks run per leaf (metadata on every string, Markdown round trip only on Markdown leaves). The en/hr `groups` label says a heading starts a group and blank continues one. Rejected: (a) a rename splits a group and equal neighbours merge. (c) undoes #936 item 2 on EmDash. (d) a guard on a fixable loss.

Q2 (c), decided by evidence (N10). The adapter keeps `foldFields` generic and unpacks `groups` rows only for block type `child_listing`, or exactly `<collectionSlug>_child_listing` where the offer routes pass their collection slug through Sections. Decoding goes by order. A leading row with no heading throws a specific invalid-listing error (the Sections fail-loudly rule). Rejected: (a) rewrites a project repeater of the same shape. (b) a generated file and registry sync for one role.

Older hubs keep their copied runtime. That is an exclusion, and `previewCompare` stops a broken offer preview.
