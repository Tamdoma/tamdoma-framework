# Merged notes: groups-encoding-notes-1

Skipped batch (one consultant return, no relabelling): B t69w, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-14T18-55-06-642Z_3e77f757-c90d-4051-9569-d1ebf98ddae7.jsonl, collected 2026-12-14T19:04:24Z. Notes: slots/groups-encoding-notes-1-A.md, slots/groups-encoding-notes-1-B.md.

## Q1 storage

- N1 [A,B] (b) start-row marker: one block with optional `items` and optional `groups` repeaters. The `groups` rows carry heading on each group's first row only. Decoding goes by order, never by heading equality. Cost: moving or deleting a start row moves or deletes a boundary.
- N2 [A,B] Rejected: (a) a rename splits a group and equal neighbours merge. (c) drops linked rows on groups-only pages. (d) rejects representable pages. Splitting into blocks shifts positional section IDs (`fill-local.ts:544-552`).
- N3 [B] In-memory trial: the candidate map passed installed `validateBlockFields` (`emdash/src/schema/block-type-contract.ts:185-209`). Pack before `buildPageEntry` and unpack after `blockToSectionProps` recovered mixed lists, two adjacent "More services" groups, exact hrefs and a featured row for `child_listing` and `spring_sale_child_listing`. The pack/unpack were trial expressions only.
- N4 [A,B] Requiredness: drop inherited required. items, groups, heading and content are optional. title and href are required per row.
- N5 [A,B] Pack in `offer-content.ts` before the ordinary repeater projection, so each leaf still passes `checkMetadataBoundary` and `assertMarkdownRoundTrip`.
- N6 [B] Sub-field order title first. The admin collapses a row to its first text/string sub-field (`@emdash-cms/admin/dist/index.js:30450-30459,30495-30510`), so heading-first leaves continuation rows anonymous. The groups label in en/hr says a heading starts a group and blank continues one.
- N7 [B] A leading row with no heading (editorial) raises a specific invalid-listing error, never a silent attach. Matches `pattern-emdash-sections.astro`'s "fail loudly, not render nothing".

## Q2 recognition

- N8 [A] (a) shape convention in `foldFields` keyed on field name `groups`.
- N9 [B] (c) exact role in route context. Keep `foldFields` generic. Unpack when the block type equals `child_listing` on normal routes or `<collectionSlug>_child_listing` on offer routes. The offer collection slug is already in `pattern-emdash-offer-route.astro:41-42` and `pattern-emdash-offer-variant-route.astro:51-52` and is passed through Sections. Cost: one value threaded through two offer templates and Sections.
- N10 [B] Against (a), verified by A: project rows may declare any repeater named `groups` with a `heading` sub-field (`dev-build-emdash/scripts/lib/block-mapping.ts:109-139`), so a shape match would rewrite site-owned data. A bare suffix test would also hit a project type such as `regional_child_listing`.
- N11 [A,B] (b) generated metadata: a new generated file plus sync with registries and later offer additions, all for one nested role.

## Older hubs

- N12 [A] A hub converted before the change keeps its copied adapters.ts and Sections (`write-profile.ts:411-414`). add-offer writes registry and routes only (`add-offer.ts:692-729`). Lean: name it as an exclusion.
- N13 [B] Instead require a compatible runtime before schema writes when the offer carries a grouped listing (`add-offer.ts:609-619`). Never a silent flat render or an automatic overwrite.

## Other

- N14 [A] Open question: does `content-update.ts` `planContentFixes` address grouped rows by static path `groups[i].items[j]`?

## A's leaning

- Q1 (b) with N4-N7.
- Q2 (c) on N10's verified ground.
- Older hubs: exclusion (N12). A's view: an old adapter would hand packed rows with no `items` to the component, which may now crash where today it renders nothing, so N13 has a real failure behind it. A has not yet traced whether add-offer's own verification already stops that.

## Not carried

- N8 [A]: project rows can carry the same shape (N10, `block-mapping.ts:109-139`).
- N11 [A,B]: extra moving parts for one role.

## Positions differ

- Older hubs: N12 vs N13.

## Rebuttal groups-encoding-rebuttal-1 (2026-12-14T19:06:54Z)

Skipped batch: B t69w, same session, collected 2026-12-14T19:06:54Z. Return: slots/groups-encoding-rebuttal-1-B.md.

- N4, B challenges required title/href: neither child-listing collection declares required leaves (`section-shape-contract.ts:366-379`), and the item grammar accepts a title + content row without href (`dev-build-astro/scripts/lib/page-data/item-grammar.ts:103-112,259-268`). A verified the contract lines. Outcome: carried. Every leaf is optional at block level.
- N5, B qualifies: every string leaf gets the metadata check, and only Markdown-marked leaves get round-trip validation (`offer-content.ts:127-135`). Outcome: carried as qualified.
- N12/N13, B withdraws N13: a fresh offer publish runs `previewCompare` against approved static output and stops on `PREVIEW_MISMATCH` before publishing (`add-offer.ts:1007-1010`, A read). Outcome: N12 exclusion carried, and existing preview protection is relied on. Limit: schema/draft writes happen before the preview (`add-offer.ts:617-619`).
- N14, B answers: `content-update.ts` walks stored dot paths (`groups.2.href`), not static paths (`:221-240,553-559`). A mismatched path fails at apply with `EMDASH_ENVELOPE_DRIFT` (`:243-265,767-778`). Outcome: a separate stored-value edit path, off route.
