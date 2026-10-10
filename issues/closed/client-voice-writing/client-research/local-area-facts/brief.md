# Brief: local-area-facts

## What
This applies to local website builds (LBW) only. The research skill from voc-research-step gets a `local` route, and the LBW `info-gathering-research` phase sets `route: local`.

Its handoff lists both paths in `outputs.business_paths[]` from business-output-authority, while the default route lists only `voc/research.md`. (B)

The local route:
- Gathers customer words first, as `default` does.
- Then gathers outside facts about each place, batched per place and never per page, one pass per site. Places come from the folder before IA: SAB `service_areas`, PLB each `locations/<city>/geo-areas.md`.
- Saves the facts to `/.spec/shared/business/facts/local.md`, reused across projects. Each entry has an id, statement, verbatim excerpt with context, URL, retrieval date, subject, place and time qualifications, `place`, and `type` (history, landmark, neighbourhood, community, geography, market).

Prep (extract-unit-specs) spreads different entries across sibling pages:
- It fills one `inputs.area_facts[]` block on any unit whose real sections use area facts (service, location, homepage, contact).
- It stores the allocation and reuses it in the selected rewrites from selected-page-rewrite, so a rewrite never takes an entry an untouched sibling holds.
- A page with no entry left uses the folder's own area text.

location-page reads `area_facts[]` in place of `location_details.neighborhoods/landmarks`. The review step from copy-review-step checks local numbers, dates and names against the page's assigned entries.

## Why
#189: per-page fact research cost 31 minutes and 11 agents for one pool, and pages repeated the same area facts. Batching per place and assigning in prep makes repeats impossible and research cheap.

## Done-criteria
1. LBW's research phase runs `route: local`. NBW, ECOM and landing run `default` and write no facts file. The declared-output window names exactly the paths each route writes: VOC only for default, VOC and facts for local.
2. A real local run on the website fixture (five places) writes `facts/local.md` with a few solid entries per place, all fields filled, and calls, time and tokens logged. A place with no usable entry goes to the operator. A second run with unchanged places reuses the file.
3. A fact that conflicts with an owner record is not written, and goes to the operator with both values and sources. The research never edits the owner's files. A failed facts pass keeps usable VOC and never overwrites a good earlier facts file.
4. Prep run on the fixture gives sibling pages of one place different entries, spread across types. A unit with no area section gets none. `area_facts[].place` is unflagged at extract-unit-specs.md:194, so prep never halts with CANONICAL_SOURCE_VIOLATION on it. Step 2.6c is not reused.
5. A selected rewrite of one page keeps every untouched sibling's entries, and reports when the entries are used up.
6. location-page.md reads `area_facts[]` and no longer holds "Emphasizes geographical entity vectors" (:58).
7. The review step receives each page's assigned entries. On the fixture, a planted wrong local date is fixed or removed, and an address or price is checked against its business record, never an area entry.
8. Spine stages 2 (local route) and 3 (`area_facts` allocation) are recorded from one real run at claude-opus-5-5/medium (research) and claude-sonnet-5-5/high (prep), with each child's model and effort proven from its transcript, (C) and replayed in `bun run hooks:selftest`. The stage joins the blocking spine and its diagnostic stand-in is deleted. (B)
