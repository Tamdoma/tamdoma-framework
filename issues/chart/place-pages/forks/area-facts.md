# Area facts per place page (#719)

## Question

1. Which places does each area-using unit cover?
2. How many research rows does a unit get?
3. Who decides that an entry belongs to one service?
4. Folder rows and trivia?

### Carries

Lock forks/seed-decision-719.md ("Place pages are clearly different and about their own area, using that area's own facts, none shared with siblings"). Lock #709. Signposts 2a, 3a, 7a.

## Findings

Merged notes slots/map-merged.md K4; rebuttals.
- (A,B,C,D) `allocate-area-facts.ts` `wanted = perPlace ? covered.length : 2`; scoring ignores the unit's service; Step 5b point 2 gives "every other area-using unit" every office place.
- (D) Buffalo `facts/local.md`: 260 entries over 28 places, scope `location` per office (buffalo-ny 17, sanborn-ny 6, niagara-falls-ny 5); about 9 per place.
- (D rebuttal) Reserving a place for its own pages, or serving single-place units first, drains landings' one-per-place rows; the existing round-robin gives every unit a row per round.
- (B,C) Research `services` tags make old facts files stale and need research recaptures; (C, merge) D's word match misses "Lyme" for ticks and stands in for a model choice (standing-design model-choice line); (B) per-unit exclusions vary per prep; (D) prep enumeration can omit an id.
- (B) Buffalo folder text is a provenance note; (C, D) a place with no entries (`NO_AREA_FACTS`) keeps its folder row for its own page; `area-facts-allocation.test.ts` covers folder rows.
- Buffalo prep-4 Decisions point 2: the operator restored negative facts prep dropped (B, C, D).
- Recordings: client-voice-spine `local/recording` S4, S7 and `sab-recording` S2 record Step 5b (`.claude/hooks/tests/fixtures/client-voice-spine/local/README.md`).

## Taken

A's picks under full autopilot, 2026-11-19, not operator words.

1. Step 5b point 2 keys on named fields: a PLB location page covers every row of its own `geo-areas.md` (unchanged); a unit whose page brief has `area` covers that area; a unit whose page brief has `office` and no `area` covers its office's city, named as the office's location record writes it; an SAB service-area page covers its service area, and other SAB area-using units cover every `service_areas` area (unchanged). "The location it serves" is deleted.
2. The allocator drops the fixed quota: a single-place unit keeps drawing from its place by the existing one-at-a-time round-robin until no eligible entry is left; a multi-place unit takes one per place (today's `location-page` rule, now for every multi-place unit). Units are processed in `unit_id` order. A single-place unit whose place is not a `facts/local.md` scope place exits 1 naming the unit and place.
3. The prep model, per area-using place, names in the request each entry that is about one of the business's services (`service_entries: {<entry id>: <service>}`), recorded verbatim in the Step 7 AREA FACTS block; the allocator gives such an entry only to a unit holding that service or to a unit with no single service (geo page, landing). Reason: which fact fits which service is a model's choice (standing-design); decided once per entry before dealing; no `facts/local.md` format change. Rejected 3b research tags (B dissent kept: research knows the source, and U6 would reuse it), 3c word match (D dissent kept).
4. A place's folder row goes to at most one unit across requested and held specs; units without it get fewer rows and the existing EXHAUSTED line (C, D; B dissent kept). No script trivia or sentiment filter; negative facts stay; the writer chooses among own rows.

Correction 2026-11-19 after the final-shape check (A's under autopilot; slots/final-check-{B,C,D}.md):
- 1 (B, C, D): a unit whose page brief has `office` and no `area` covers every `facts/local.md` scope place whose `location` is that office (multi-place, one row per place). Reason: an office slug is not a place name, and the office city is a scope place only when `geo-areas.md` lists it (`write-research-voc/libraries/local-facts.md` Method 1), so the city branch needed a join no record holds.
- 2 (C, B): the exit 1 on an unknown single place is dropped; the existing `UNRESEARCHED <place>` report stays (Step 5b: prep never researches). Within each round-robin round, single-place units draw before multi-place units, so a town's only entry goes to its own page while a hub still gets one row per place in round 1 wherever a place holds more entries than it has own pages (C, D).
- 3 (B, C, D): the allocation request names each unit's `services` keys, read from the page brief (forks/page-identity.md correction 1). An entry in `service_entries` goes only to a unit whose `services` holds that key or is empty (C). The allocator exits 1 on a `service_entries` id absent from `facts/local.md` or a key held by no requested unit.
- 4 (B): `EXHAUSTED <unit> <place>` is printed for each covered place from which a unit holds no row, research or folder, and Step 7's AREA FACTS block copies it. With no quota this is the only shortfall signal.

Correction 2026-11-19 after the second check (A's under autopilot; slots/final-check-2-{B,C,D}.md). These narrow or revert earlier corrections and add no mechanism:
- 1 (C, B): reverted for office-level units. A unit whose page brief has `office`, no `area`, and is not the landing keeps today's rule: two rows from its office's scope places (scope `location` is the office). The landing keeps one row per place. Reason: one row per place for about 12 office service pages wanted about 200 rows from about 160 entries on Buffalo and drained the town pools, which reproduces #719.
- 3 (B, C, D): a `service_entries` key must be a service key in some page brief of the project (the allocator reads every page brief, as it already reads every spec for held ids), not of a requested unit. Reason: Rewrite Mode requests only selected units, and the exit fired on correct input.
- 4 (B, C): the existing `EXHAUSTED` lines stay as they are (folder fallback). One line is added in the same form: `EXHAUSTED <unit> <place>` for a single-place unit that ends with no research row. Reason: a line per hub place would bury the town pages #719 reported, and narrowing to "no row at all" hid zero-research places.

Correction 2026-11-19 after the leaf review (A's under autopilot; place-pages/slots/leaf-review-{B,C,D}.md):
- The allocator takes the wireframes folder as a third argument and reads page briefs by the spec `route`. The request drops per-unit `services` (B, C, D: there was no input channel). A landing is `page_role: gbp_landing_page` (B, D). SAB rules apply first (B). The service key in `service_entries` comes from the page briefs (C, D). A wrong-service row in the recaptured S4 specs fails the read (B).
