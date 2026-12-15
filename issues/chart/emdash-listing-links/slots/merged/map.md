# Merged map: emdash-listing-links (#1064)

Skipped batch (one consultant return, no relabelling): B t69w, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-14T18-55-06-642Z_3e77f757-c90d-4051-9569-d1ebf98ddae7.jsonl, collected 2026-12-14T18:59:56Z. Points tagged with seat letters. Notes: slots/map-A.md, slots/map-B.md.

## Points

- P1 [A,B] Cause 1: `generate-emdash-block-map.ts:125-131,147-160` carve-out lifts child-listing item leaves to top-level fields and drops `*href`. `offer-content.ts:152-175` `mapRowFields` reads only top-level names, so titles, content and hrefs are skipped. Only heading/intro/outro reach the block.
- P2 [B] Cause 2 (A verified): `build-seed.ts:455-457` (routed templates) and `:474-476` (data-dir templates) pass the whole doc as `dataSections`, while extraction writes `sections[<id>]` (`extract-template-family-fixtures/pass-groups/expected/src/data/locations/harrison.json:5-6`). Custom pages unwrap `doc.sections` (`:420`). So every section on a sections-form template page yields no block. Older root-form files exist (`dev-build-emdash/test/fixture-root-routes/src/data/services/ants.json`). `fill-local.ts:247-270` `collectSectionIds` already picks `sections` when it is a record, else the root. The same trigger reaches it (a child-listing section on a location template), and the outcome needs it, so it is in scope.
- P3 [A,B] Cause 3: `collectionItems` `:139-142` flattens the nested spec's definitions, never its data. Only child-listing uses `nested` (`section-shape-contract.ts:373-378`).
- P4 [B] Required `items` forces every flat leaf required (generator `:122-123`). The contract allows groups-only and pill rows without content (`derive.ts:1131`). Both lists must be optional, with `content` optional per row.
- P5 [A,B] No refill: nothing on the EmDash path rebuilds lists from menus, collections or code (`build-seed.ts` seeds navigation separately, `adapters.ts` `blockToSectionProps` = `foldFields`, `pattern-emdash-sections.astro` passes block props only). The header claim `:27-32` has no code.
- P6 [A,B] EmDash 1.0.1: block fields have no json type and repeater sub-fields cannot be repeaters (`emdash/src/schema/block-types.ts:3`, `types.ts:187`). Groups need a one-level encoding.
- P7 groups encoding. Options: (a) [A] heading repeated on every row of a flat `groups` repeater, adapter regroups consecutive equal headings; (b) [B] heading only on each group's first row (start marker), adapter starts a group at each non-empty heading, which keeps equal adjacent headings apart; (c) [A] drop groups with a stated loss; (d) [A] loud stop when `groups` is bound. B: (a) invites inconsistent renames and merges equal neighbours, (c) undoes #936 item 2, no ground for (d). Splitting into several blocks shifts positional section IDs (`fill-local.ts:544-552`) [B].
- P8 role scope. Options: (a) [A] delete the whole carve-out; (b) [A,B] child-listing only; (c) [A] child-listing + related-links. B: related-links and service-area-grid lose their arrays the same way but have separate link/county contracts, so keep them off route.
- P9 [B] Offer-prefixed block slugs share the mapping (`build-seed.ts:493-502`, `add-offer.ts:263-279`, `offer-content.ts:177-180`). Unpacking keyed by bare slug misses them.
- P10 [A,B] Compare (`compare.ts:544-548,752-763`, `crawl-compare.ts:370,528-530`) fails on href/text mismatches for compared pages. The loss stops conversion there and is not shipped silently. The cause is still upstream.
- P11 [A,B] Proof: in-memory section selection → schema → entry → adapter for flat, grouped, mixed and offer-prefixed blocks. Update the `block-map.test.ts` golden and en/hr labels. Extend kept tests (`offer-content.test.ts`, `adapters.test.ts`), not the suites deleted in 84284c642a.
- P12 [A] href as EmDash `string` (relative paths). The featured split rides on optional `content` (no new field).
- P13 [B] fog: older hubs adding offers may lack the new adapter (`add-offer.ts:692-729`).
- P14 [A] fog/off route: already-converted sites keep stored block types. No framework block-type migration exists.

## A's leaning

- P1-P3 at their causes: child-listing gets real `items` and `groups` repeaters, and template paths select the section container by fill-local's rule.
- P7 (b): start-row marker.
- P8 (b): child-listing only. The related-links and service-area-grid loss is an observed defect with its own change, so it gets filed as a different mechanism (Drain).

## Not carried

- P7 (a) [A]: B's ground holds. A repeated heading lets editors rename one row and split a group, and equal neighbours merge.
- P7 (c) [A]: undoes #936 item 2 on EmDash while a buildable encoding exists.
- P7 (d) [A]: a stop with a buildable fix is a guard stacked on a loss (signpost 2a).
- P8 (a),(c) [A]: service-area-grid needs its own nested links encoding and IA-ownership choice, which this outcome does not need.

## Forks

- groups-encoding: P7 plus how the copied adapter knows which repeater to unpack without the map at runtime (P9).
- role-scope: P8.

## Positions differ

- P7 (a) vs (b). P8 (a) vs (b).

## Rebuttal map-rebuttal (2026-12-14T19:01:02Z)

Skipped batch: B t69w, same session as above, collected 2026-12-14T19:01:02Z. Return: slots/map-rebuttal-B.md.

- P8, B defends (b) and corrects the filing ground: all three roles share the lift/drop branch and the top-level lookup, so the other two are not a different loss mechanism. They separate because a child-listing section never selects their rows (`offer-content.ts:244-252`). A separate report should split proven array omission from unverified visible loss per surface. Outcome: carried. A files one report on related-links and service-area-grid as work this outcome does not need (Drain), worded as B asks. P8 (c) is not ruled out by the county argument. It stays not carried on the outcome-not-needed ground.
- P10, B narrows it to "a compared route fails if the rendered links or text differ". In-memory runs prove missing seed data only. Outcome: carried as narrowed.
