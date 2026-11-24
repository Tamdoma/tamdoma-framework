# Forks merged (A, B, C), thin-and-geo-templates, 2026-11-22

Sources: map-A.md, map-B.md, map-C.md. Tags name the seats that wrote the line. A's checks after reading: `propsSource`/`canonical_section_props` appear in no file under `.claude/skills/dev-build-astro` (B F18 holds); `ia-spine.test.ts` `describe('stage 6: wireframes')` and `[gsp-c2]` pin the borrow; open leaf review-capture-by-unit picks members by `structure_signature` section names (its plan.md D2, step 4).

## Baseline

- Geo stem: `resolveStem` returns `stemOfRoute(entry.borrows)`; `BORROWING_ROLES = ['geo_area', 'geo_service']`; `service-area` and `service-area-combo` in `BASE_STEMS.local` are unreachable (A, B, C).
- Pointer copy: not on main; it is Buffalo commit `61909e327` previewing writer-follows-spec's unlanded town-pages fork (B, C; A said "fixed on main", corrected).
- `unit-type-rules.ts` already maps `SERVICE-AREA` to `location-page` and `SERVICE-AREA-COMBO` to `service-page` (A).
- Thin state: no framework rule; Buffalo's lives in `_component-notes.md` mode notes and site components (`SectionNote.astro` falls back to split prose when copy has more than one paragraph group) (A, B, C).
- Shown waiver: `blankShownCovered` on main, Buffalo `bodyCovered`; 41 of 123 Buffalo members halt under main's rule (A, B, C).
- Split gate: `family-membership.ts` checks no stem; Step 2b of `page-planner.md` is prose (A, B, C). Family key by file stem already on main (B, C).
- #818: Rule 13 exclusive; `propsSource` `service-area-framing` is a prop authority from the unit spec, unused by the build (A, B, C; build use B).
- `location-family-routes` is agent-built in `shared-data-prepass.md`, includes the page itself, flattens office groups (B, C).

## Forks

### Q1 Geo stem

- a. Own base stem per role: `geo_area` gets `service-area`, `geo_service` gets `service-area-combo`; `pool-stems` keeps its `<base>-<suffix>` split for real differences (A, B, C). Removes the borrowed stem and the `home` family of towns. Cost: tests `[wf-a1]`, `[gsp-c2]`, stage 6 replay pin the old rule (B).
- b. Per office or per parent kind (A, B, C rejected): stem sprawl with no evidence offices differ.
- c. `service-area` for `geo_area` only (C rejected): geo service pages keep full service-location templates.
- Reading of the lock "similar to a location page or a location-service page": two templates, one per role; Buffalo's `city_service` town pages keep `service-location` and are covered by the thin state only (B Q4).

### Q2 Geo wireframe evidence

- a. No read: geo pages are `facts_only` (`no_read`) and the stem goes through the existing `definition/section-skeleton.md`; `plan-units.ts` hands the skeleton model each area's fact rows; the model picks sections the records can fill and records why in the sidecar it already writes (B, C). Removes `borrows` end to end (stamp, `BORROWING_ROLES`, `borrowOf`, `BORROWS_MISMATCH`, `evidenceOf` branch, `borrowed_from`, contract prose) (B, C). Cost: geo pages lose borrowed `punished_bans` (C).
- b. Keep the lender's read as evidence only (A). Keeps the citation #797 names as a contributing cause and keeps `borrows` (B, C against).
- c. Fixed geo list in `section-patterns.md` (B O3, part of C a): same on every site; B says it needs the operator's words.
- d. Own Google read per town (A, B, C rejected): paid reads for pages with no search volume.

### Q3 Thin state

- a. Component-owned declared states: each collection component declares its states (empty, single, many) in `_component-map.json`, the library shows one specimen per state, the component picks the state from its own items length; default thin form `section-note`, with declared exceptions (trust-signals logo row, one-question FAQ); multi-paragraph thin copy falls back to prose (B, C). Removes per-member decisions, the split motive, notes as rule home, `blankShownCovered` (B, C).
- b. One build-level swap to a shared `section-note` under 2 items with a per-component override where the map declares one (A). Fewer specimens; the build owns the switch.
- c. Composition drops or swaps per member (A, B, C rejected): per-member templates and a source for N.
- Count bound: "0 or 1" has its named source in the #805 decision and holds only after N3; empty needs no source (A, B, C).
- Shown rule: a blank collection prop on a member is a state, a blank heading stays a finding; `blankShownCovered` deleted (B, C).
- `conditional` and the writer marker rule unchanged here (B, C).
- Length: no word limit (needs a source); the thin form is a prose layout with no capacity, specimens built from the longest and shortest real member (B PF3, C).

### Q4 Split gate

- a. One rule in `family-membership.ts check`: each template key equals the stem of every member route (B O1, C a). Free, one right answer; repairs bypass the planner (C).
- b. A script writes the template units from stems, replacing Step 2b's per-route reader calls (B O2). Paid composition re-record.
- c. No gate (A leaned): the geo stem does not remove item-count splits inside service-location families (B).

### Q5 How review reads thin states

- a. Specimens in `_component-library.html` and states in `_component-map.json`, both already review inputs (A, B, C). The component writes `data-state` on the section so capture pairs a section with its specimen and the state joins `structure_signature`, so review-capture-by-unit's sample does not miss thin members (B).
- b. `_component-notes.md` as review input (A, B, C rejected): prose, not executable (3a).

### Q6 Writer framing plus canonical items (#818)

- a. One authority per prop: writer sources bind heading and intro, a canonical projection binds the collection; K1's schema gains a canonical binding kind; a script builds the town list from the stamped page plan, scoped to the page's office and without the page itself (A, B, C). Removes Rule 13's section exclusion, the agent projection step, and `propsSource`/`canonical_section_props`/`service-area-framing`/Rule 16 (B; A, C low confidence). Could break: Rule 18 one geo surface, `block-map.json` role `service-area-grid`, composition recordings (B).
- b. A new `routesSource` key (B, C rejected): a fourth source key duplicating `dataSource`.
- c. Writer copies the links (A, B rejected): stored copy against 1a.

### Q7 Porting under 6a and N3

- N3 holds only the thin-state leaf (A, B, C). Do not port Buffalo's `family-membership.ts` rename (B, C). N3 should state which lines of the walk rule become canonical: `section-note` default, trust-signals exception, note stacking, and the crammed-note defect (B Q1, C).

## Proof

- Geo stem: `resolveStem`/`plan-units.ts` on the committed Buffalo scope, free (A, B, C). The recorded stage 6 finalize sidecars hold no `service-area` stem, so stage 6 of `FX/ia-spine/wireframes/buffalo/` is re-recorded (paid) in the same leaf as the switch (B, C).
- Split check: hand-written red case with one `service-location-7.json` (B, C).
- Canonical list: script on K1's Buffalo snapshot (B, C).
- Thin state: K1 derivation gives item counts; Playwright render of 0, 1, 3 items (A, B, C). Component guidance changes re-record `FX/declared-surfaces/recordings/components/` (B).
- "A correct thin state is not a finding" is a model judgment, read on review-by-template's waiting `site-review-rerecord-by-unit` after the thin leaf (A, B).
- Composition guidance changes (#818, thin) re-record `FX/composition-spine/recordings/` stage 2 and finalize once (B; C low confidence).

## Pitfalls

- Shared re-records: ia-spine stage 6 is also wanted by wireframe-brief-control's and local-page-plan's waiting drafts; composition stage 10 by K1's `page-data-spine-rerecord` (B). One grant, one order.
- `PLAN_ENTRY_SHAPE` strict, `ia-plan.ts` also edited by local-page-plan's waiting `market-region-pick` (B, C): land `borrows` removal as one commit.
- `service-area` may hold PLB towns and SAB counties (B, low).
- review-capture-by-unit sampling misses thin members (B): `data-state` in the signature.
- writer-follows-spec town-pages fork may reintroduce pointer copy for `geo_area` (C); its draft reads `parent`, not `borrows` (B, low).

## Leaf split proposals

- A: geo-own-stem; thin-collection-state (N3, after K1); framing-plus-items (after K1).
- B: L1 geo-pages-own-stem (paid, N2); L2 template-files-are-stems (free); L3 props-bind-canonical-lists (after K1 derivation); L4 thin-states-declared (N3, N2, after K1 and review-capture-by-unit); L5 composition-contract-by-prop (paid, after L3, L4).
- C: geo-area-template (free); template-stem-split-gate (free); writer-framing-plus-routes (free); thin-state-contract-and-library (N3, after K1); review-reads-thin-specimens (after thin leaf and review-by-template leaves); geo-and-thin-rerecord (N2).

## Where slots differ

1. Q2: A keeps the lender's read; B, C go facts-only and remove `borrows`. Inside B/C: model-picked skeleton (B) vs a fixed geo list (C).
2. Q3: component-owned states (B, C) vs one build swap with overrides (A).
3. Q4: gate in `family-membership.ts` (B, C) vs no gate (A).
4. Geo leaf free (C) vs paid because stage 6 must be re-recorded with the switch (B).
5. Review-reading as its own leaf (C) vs inside the thin leaf (B).
6. #818 split into script side and paid guidance side (B) vs one free leaf (C, A).
