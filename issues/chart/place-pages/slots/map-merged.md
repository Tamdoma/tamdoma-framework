# Opening map, merged (A, 2026-11-19)

Sources: slots/map-A.md, map-B.md, map-C.md, map-D.md. Tags name the slots whose own map holds the point.

## Root (A,B,C,D)

A place page's identity (office, area, page_role) exists in the page plan and route facts, but `PageBrief` drops it (`_shared/libraries/wireframe/wireframe.ts` `PageBrief`; `assemble-wireframes.ts` `PageView`). Every later stage copies the stem's value or re-derives place in prose. Fix where the value is lost: the page brief carries it, consumers read it.

## Forks and positions

### K1 page identity on the brief (#709, #710)
- Q1 `PageBrief` gains `office`, `area` (when route facts have them) and `page_role`, copied by assembly; `carry-wireframe-briefs.ts` copies them into `inputs.page_brief` (A,B,C,D). Recorded stage 6 briefs regenerate by running assembly; no re-record (README stage 6: "A change to `assemble-wireframes.ts` or the gate alone needs no re-record").
- Q2 How the brief directs local sections to the area's facts:
  - B: on an area page, the `local-area` client_fact ref becomes `facts/local.md` (finding: #710 as written gives every geo page of one office the same `geo-areas.md` list).
  - C: a pointer `facts/local.md#<area>` or a structured `local_area` field.
  - D: one assembly-written required topic in the `local-area` section naming the area, emitted only when route facts hold `area`.
  - A: a writer rule keyed on the field.
  - Merge note: B's form contradicts #710's Done when ("each page's `local-area` source is its own office's `locations/<office>/geo-areas.md`"). D's form keeps #710 literal and reaches the writer through the topic list it already reads. `client_fact` refs resolve by file existence in `verify-section-traceability.ts` `resolve`, so a topic sourced `{client_fact, facts/local.md}` needs no gate change. The writer-side town rule is the #722 leaf's (writer-follows-spec, waiting).
- Q3 Sibling difference in section set or order:
  - Per-page order cannot reach the build: one composition per template family, sections in composition order (`design-create-compositions/subroutines/build/template-composition.md` Step 3.5; `dev-build-astro/scripts/extract-template-family.ts` contentArea order) (B,C).
  - No new set/order machinery; difference comes from own area, own facts, own topics; split stems (`base_stem`) stay the existing way to differ (A,B,D). D adds a pool-stems rule recording why siblings share a shape (model-facing change). B adds "omit a local section when no own facts" (conflicts with AREA_SECTION_MISSING and with `extract-template-family.ts` halting on a missing non-conditional section, C).
  - C: sidecar `page_variants` per route chosen by pool-stems, `joinRoute` uses page section ids, compositions mark varying sections `conditional: true`; order variation still needs build work (flagged by C).
  - Outside source: Google Search Central spam policies, doorway abuse (D fetched 2026-11-19; B, C recalled): unique place value, not reordering, separates a place page from a doorway (B,C,D).
- Q4 Role-targeted operator topics: an optional `roles: [<page_role>]` on `required_topics` entries, assembly filters by the page's route-facts role (B,C,D; A if #714 allows). #714's lock does not forbid a new optional key (wireframe-brief-control/forks/seed-decision-714.md).

### K2 #710 joins and risks (lock O1)
- Q1 `office` unset and ref starts `locations/`: the locked fallback keeps a wrong concrete ref and the gate passes it (stale route facts, R3). Halt naming `plan-units.ts` (B,C,D: finding at Fix bar). C adds: the stem-brief `<office>` resolve passes vacuously on zero offices; report SOURCE_UNRESOLVED.
- Q2 R1 multi-office landing: keep `offices[0]` and add one contract sentence (D); leave office unset there (B,C).
- Q3 R2 `hasRouteFacts`: keep (B,C); key on `area` (D).
- Q4 How write-content learns the office: through the page brief (A,B); stamp office in the IA plan (C; reopens the handed-off identity leaf); route-facts office is the one record and #722 reads through `borrows` (D).
- Q5 #713 spreads a one-office sidecar `resolution_brief` to every page (B). #710's Not in scope lists "a sidecar `resolution_brief` can name one office" (forks/seed-decision-710.md).

### K3 #711 child links (lock O1)
- Q1 The Done when "a check confirms every non-nav page has an inbound link from its parent" is not what nav-closure checks (reachability from `/`, or intent-listed) (A,B,C,D). Reading: the check is the carry script's own proof on fixtures plus nav-closure for orphans (A,C,D); add a `CHILD_UNLINKED` stdout line (B, C optional).
- Q2 Writer-to-build path (C finding): `write-content/kit/contracts.md` and `subroutines/units/custom-page.md` forbid listing child pages; the build parses `child-listing` from table rows only; a childless leaf writing its parent link as prose leaves `items` empty and halts SECTION_FIELD_EMPTY. Fixes: carry tags rows `section: child-links` (C,D) and a childless page's row `rel: parent` (D), anchor = child's stamped `name` (D), table form in the pattern purpose (D) or writer-brief (C), carve-out in the two write-content files (C), `office_type` for the heading rule carried by carry from the landing's `offices[]` (B,D). Dedupe with the existing lock-parent link (C,D).
- Q3 Composition binding of the section to role `child-listing` is a model stage; prove the parse with a hand table through `extract-template-family.ts` (free), record the binding as unproven or re-record compositions (D, B P4).

### K4 #719 area facts
- Q1 Places per unit: a unit with `area` covers `[area]`; Step 5b's "every other area-using unit covers every place of the location it serves" goes (A,B,C,D). Source of the field: page brief (A,B), page plan (C,D). An office page with no area covers its office's places, via `facts/local.md` scope `location` = office (D).
- Q2 Quota: no fixed 1/2 (A,B,C,D); single-place units share their place's pool by the existing round-robin (B,D), no cap (B,D) or a soft cap (C); a place with its own pages gives facts only to them (B); single-place units before multi-place (C); sort units by `unit_id` so request order decides nothing (D).
- Q3 Service fit: research tags `services` on entries (B; C optional); prep model excludes wrong-service ids per unit with reason (A, C as `exclude_ids`); script word match against service slugs (D). D's form is a text match standing in for a model choice (standing-design model-choice line). C's history-last type ranking is a script quality call (same line).
- Q4 Trivia: no script filter; the writer picks among own-place rows (B,D). Negative place facts stay (Buffalo prep-4 Decisions point 2) (B,C,D).
- Q5 Folder rows: none for single-place units (B); once per place across specs (D).
- Q6 Unknown single place exits 1 naming unit and place (D).

### K5 recordings and split
- Stage 6 is formally stale when `plan-units.ts` output or arch-create-wireframe prose changes (fixtures/ia-spine/README.md stage 6 Restart boundary): #710 (plan-units, contracts §Local Area) (B,C), #711 (`section-patterns.md` row). Precedent: page-briefs-take-the-stem-brief design defers that re-record to claims-need-a-record (#712, waiting on a paid grant).
- write-content prep Step 5b is recorded in client-voice-spine `local/recording` S4, S7 and `sab-recording` S2 (`fixtures/client-voice-spine/local/README.md`); a Step 5b prose change makes them stale; recapture is `capture-local.ts --case local --from S4` and `--case sab --from S2`, paid, operator grant.
- Leaves proposed: #710 alone, #709 identity + direction + roles, #711 child links (blocked-by page-plan-carries-identity), #719 allocation (A,B,C,D); B splits #709 roles and #719 research tagging into own leaves; C and D put the geo-service-pages edge on #709/#719 for the `geo_service` area.

## Where slots differ

- Q2 direction form (B ref swap, C pointer, D topic, A writer rule).
- Sibling order machinery (C for, A,B,D against).
- Service fit owner (B research, A/C prep model, D script words).
- R1 (D keep, B,C unset); R2 (D change, B,C keep); office record for write-content (A,B brief, C IA stamp, D route facts).
