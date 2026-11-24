# Territory map B, thin-and-geo-templates, 2026-11-22

Written blind (map-A.md and map-C.md not read). Prefixes: `S/` = `.claude/skills/`, `FX/` = `.claude/hooks/tests/fixtures/`, `T/` = `.claude/hooks/tests/`, `BUF/` = the Buffalo repo (read only). Framework main at HEAD. LOW = low confidence.

## 1. What main does now, per seed

### #797 geo pages take the parent template: unchanged in effect, mechanism renamed

- F1. `S/_shared/libraries/wireframe/wireframe.ts` `resolveStem`: `if (entry.borrows !== undefined) return stemOfRoute(entry.borrows);` runs before the `BASE_STEMS` lookup. The seed's `page_role === 'geo_area'` and `parent.route` test is gone (closed leaf geo-service-pages replaced it with a stamped `borrows`). The result is the same: a geo page gets its lender's stem.
- F2. `BASE_STEMS.local` already holds `'SERVICE-AREA': 'service-area'` and `'SERVICE-AREA-COMBO': 'service-area-combo'`. Neither is reachable: `S/arch-create-ia/scripts/ia-plan.ts` `BORROWING_ROLES = ['geo_area', 'geo_service']` and a borrowing entry with no `borrows` is refused (`PAGE_PLAN_UNSTAMPED`).
- F3. `S/arch-create-wireframe/scripts/plan-units.ts` `evidenceOf` copies the lender's read with `borrowed_from`. A geo page is never a unit. `S/arch-create-wireframe/kit/contracts.md` `## Stems` and `## Geo Pages` state both borrows. `S/arch-create-ia/subroutines/mapping/local-pages.md` `### Geo Pages` still sets `reads` to the parent office home read.
- F4. Pointer copy: `S/write-content/libraries/writer-brief.md` on main has no town, geo or pointer rule (the seed's lines 29-33 and 68 are Buffalo's local copy, commit `61909e327`). The town rule on main exists only in the waiting draft `issues/chart/writer-follows-spec/slots/leaf-drafts/writers-write-full-unique-pages`.
- F5. A path for a stem with no read already exists: `S/arch-create-wireframe/subroutines/definition/section-skeleton.md` (tier `default`, sections picked from `libraries/section-patterns.md`). `section-patterns.md` has a `## Fixed homepage list` and no geo list.
- F6. Role naming changed since the seed. On main a service-in-town page is `geo_service` (type SERVICE-AREA-COMBO) and is planned only when a business record asks for it (`local-pages.md`). Buffalo's 88 `city_service` pages predate that. So "geo pages" on main means two roles: `geo_area` and `geo_service`.
- F7. Scope of `geo_area`: local only. National and e-commerce plans carry none (`FX/ia-spine/ia/{national,ecommerce}/run/page-plan.yaml`, `T/page-identity.test.ts` `[gsp-c3]`). No hit in satellite, landing, EmDash or `.claude/workflow/`.

### #805 thin collection sections: unchanged, except the family key

- F8. No thin-state rule exists in the framework. Greps for thin state, empty state, item count in `S/design-create-components`, `S/design-create-compositions` and `S/dev-build-astro/kit` find nothing. `_component-map.json` (`S/design-create-components/kit/contracts.md` `## _component-map.json Schema`) has no state field.
- F9. The shown waiver moved and grew. Main: `S/_shared/libraries/binding-resolution/index.js` `blankShownCovered` (text matching with an 8-character either-way include), called from `S/dev-build-astro/scripts/check-extracted-entries.js` and `scripts/lib/composition/section-contract.js`. Buffalo: `bodyCovered` in its `section-contract.js` plus an inline block. The two differ (K1 counted 41 of 123 Buffalo members halting under main's rule). `S/design-create-compositions/kit/contracts.md` "Required means shown" on main no longer carries the waiver sentence. `S/dev-build-astro/kit/contracts.md` does.
- F10. A member cannot lose a section. `S/arch-create-wireframe/kit/contracts.md` `## Briefs`: "A page brief carries exactly the sections of its stem." `writer-brief.md` `## 7. Structural outputs`: one marker per spec section. `conditional` is judged by marker presence (`check-extracted-entries.js`, the `active` filter). Buffalo's 10 templates hold 148 sections, all `conditional: false`.
- F11. Family key: fixed. `S/_shared/scripts/family-membership.ts` `loadCompositions` sets `key: basename(file, '.json')` (commit `37cb5058d8`, #744). Buffalo's uncommitted copy does the same under the name `family`, lowercased.
- F12. Split gate: not fixed. `family-membership.ts` `resolveFamilies` has ten error codes and none compares a template file to a wireframe stem. The stem rule is prose in `S/design-create-compositions/subroutines/prep/page-planner.md` `### Step 2b`, where the model runs `read-wireframes.ts` once per route. The only stem comparison is a test on recorded data (`T/family-membership-spine.test.ts`).
- F13. Review inputs: unchanged. `S/test-verify/subroutines/verify/finished-site-review.md` (Read list) names `_component-library.html` and `_component-map.json`, never `_component-notes.md`. The judgment name `library-match` (93 of 347 findings in `BUF/.spec/workspaces/website/logs/testing/test-verify/site-review-3758b46d/site-review.json`) is defined in no skill file on main or in Buffalo. The reviewer made it up under "The checklist is open". LOW: it may be defined in a file my grep skipped.

### #818 writer framing plus canonical items: unchanged, and half-built already

- F14. `S/design-create-compositions/kit/contracts.md` `### Required Fields (per section)` and Validation Rule 13 still say one content authority per section.
- F15. The framework already has one section with canonical items plus framing: `comp-section-service-area-grid` with `dataSource` (`county-grouped-cities`) and `propsSource` (`service-area-framing`, variant `geo-page`). Its framing lives in the unit spec (`canonical_section_props`, written by `S/write-content/subroutines/prep/extract-unit-specs.md`), not on the writer page.
- F16. Buffalo never got that component. `S/design-create-components/kit/contracts.md` `### Local-Business Coverage Contract` requires it only for industry `plumbing|hvac|electrical|roofing`. Buffalo is pest control. Its compositions hold zero `dataSource` and zero `propsSource`, and its `comp-section-service-area-map` has props `heading`, `intro`, `items`, `groups`.
- F17. No script builds `location-family-routes`. The builder is agent prose in `S/dev-build-astro/subroutines/prep/shared-data-prepass.md`. `scripts/lib/navigation/index.js` implements `related-page-routes` only. The default list includes the page's own route and drops office groups (Buffalo compositions log `116e69d0`, lines 45-58).
- F18. LOW: no file under `S/dev-build-astro` names `propsSource` or `canonical_section_props`, so the build seems to get framing only through props the composer copied by hand.
- F19. Sibling and child route lists already have a script home on the stamped page plan: closed leaf child-links-from-the-tree writes `child-links` rows from `tree_parent` in `S/write-content/scripts/carry-wireframe-briefs.ts`.

## 2. Open forks

### K1 Geo template form

Question: what stem does a geo page get?

- O1 (recommended). Delete the `borrows` branch in `resolveStem`. `BASE_STEMS` then gives `service-area` to every `geo_area` page and `service-area-combo` to every `geo_service` page. `pool-stems.md` keeps its existing split rule (`<base>-<suffix>`) for pages needing another shape. Removes: the borrowed stem, the `home` family holding 16 towns, the multi-office-home case. Could break: `T/ia-spine.test.ts` `[wf-a1]`, `[gsp-c2]` and the byte-equal `route-facts.yaml` replay, plus the `fixture-pass` set under `S/arch-create-wireframe/test/section-traceability/`. These pin the old rule and are deleted with #797 as the reason.
- O2. One stem per lender (`service-area-<office>` always). Removes the same borrow. Invites one template per office with no evidence that offices differ.
- O3. Keep the borrow and add a geo section override. Guards the borrowed template. Contradicts the #797 lock.

### K2 Geo wireframe evidence

Question: what does a geo stem's section list read?

- O1 (recommended). No read. Geo pages become `facts_only` with reason `no_read` and the stem goes through the existing `definition/section-skeleton`. `plan-units.ts` hands the skeleton model each area's fact rows from `locations/<office>/geo-areas.md` as evidence, so it picks sections the records can fill. Removes: the read borrow, `borrowed_from`, and with K1-O1 the whole `borrows` key (list in section 3). Could break: LOW, any consumer of a geo brief's `evidence.call`. I found none.
- O2. Keep `borrows` for the read only. Keeps a citation that describes another page, which #797 names as a contributing cause.
- O3. A fixed geo section list in `section-patterns.md`, like the homepage list. Cheapest per walk and the same on every site. Needs the operator's words for the list (section 7, Q3).
- O4. An own Google read per geo page. Paid Chrome reads for pages with no search volume. Reverses closed leaf keyword-intent-geo.

### K3 Thin state: where it lives and who decides

Question: what makes a section render thin on one member?

- O1 (recommended). The component owns it. Each collection component declares its states in `_component-map.json` (empty, single, many), the library shows one specimen per state, and the Astro component picks the state from its own `items.length`. Nothing stores "this member is thin". Buffalo already works this way: eight section components fall back to `BUF/website/src/components/layout/SectionNote.astro`. Removes: per-member decisions, `blankShownCovered`, the motive for the 49-file split, notes as a rule home. Could invite: a designer skipping a state. A function check catches it: every (component, state) that occurs in page data has a declared state.
- O2. The composition swaps or drops the section under N items. Needs a stored decision per member or a count rule in the composer, and a named source for N. Brings back per-member templates.
- O3. A framework-wide default only (`section-note` for everything). Smallest. Breaks on components where the walk already needed its own state (trust-signals, one-question FAQ, `_component-notes.md:113-114`).

Count boundary. "0 or 1" comes from the walk's rule (`_component-notes.md:113`). Its named source is the #805 decision, which holds only after N3. Until then no script may use it. Empty (0) needs no source: nothing to render is a fact.

Shown rule under O1. K1's derivation halts on any orphan writer unit, so "the copy renders somewhere" is already proven. A blank collection prop on a member is then a state, not a finding. A blank heading stays a finding. "Required means shown" narrows to the heading, and the text-matching waiver is deleted.

`conditional` and the marker rule: no change in this chart. The marker rule belongs to writer-follows-spec (its fork "#722 town-pages" is taken). `conditional` stays as is. All 148 Buffalo sections have it false, so it is a removal candidate for a later chart, not this one.

### K4 Split gate

Question: is a gate still needed once geo pages have their own stem?

Yes. The split was by item count inside SERVICE-LOCATION families, so the geo stem does not remove it. The thin state removes the motive. Only one of these removes the possibility:

- O1 (recommended now, free). One check in `family-membership.ts check`: each template key equals the stem of every member route (`joinRoute` in the shared reader). One right answer, script only.
- O2 (better end state, paid). A script writes the template units from stems, replacing the model's per-route reader calls in `page-planner.md` `### Step 2b` (131 calls on Buffalo). The gate becomes unnecessary because the planner cannot name a non-stem file. Changes model-facing planner text, so it needs the page-planner re-record (section 4).
- O3. No gate. Leaves `family-membership.ts check` passing 49 files again.

### K5 The review reading the thin state

- O1 (recommended). Specimens per state in `_component-library.html` and states in `_component-map.json`. Both are already review inputs, so `finished-site-review.md` needs no new input. The component writes the state name on the section (a `data-state` attribute), so capture can pair a rendered section with its specimen by name. Could break: review-by-template's open leaf review-capture-by-unit picks members by `structure_signature` section names. A thin member has the same names, so the sample can miss every thin state unless the state joins the signature.
- O2. Add `_component-notes.md` as a review input. Prose a model re-reads on every route. Not executable (signpost 3a).

### K6 #818 writer framing plus canonical items

- O1 (recommended). One authority per prop, not per section. K1's schema module gains a third binding kind beside writer ref and literal: a canonical projection. Heading and lead prose bind to the writer section, the collection binds to the projection. The derivation script builds the list from the stamped page plan (`tree_parent`, `office`), scoped to the page's office and without the page itself. Removes: Rule 13's section-level exclusion, `propsSource`, `canonical_section_props`, `service-area-framing`, Rule 16, the agent-built projection step, and the industry allowlist as the trigger for a geo link component. Could break: the one-geo-surface rule (Rule 18, `verify-composition-rules-fixtures.js` `GEO_PROJECTIONS`), `S/dev-build-astro/kit/emdash/block-map.json` role `service-area-grid`, and every composition recording that quotes the contract.
- O2. Widen the section rule with a `routesSource` (the walk's ask, log line 60). A fourth source key beside `dataSource`, `mediaSource`, `propsSource`.
- O3. The writer writes the links from spec rows (F19) and K1's `links` kind renders them. No contract change. A model copies about 24 routes onto each of 25 pages. Against signpost 1a.

### K7 Porting the walk's rule (6a, N3)

- The walk's thin rule is in no framework file. It lives in `BUF/.../_component-notes.md:113-116` and nine Astro components. The port is new guidance in `design-create-components` plus a kit pattern, with those site files as reference.
- Already on main, nothing to port: the family key (F11), the blank-shown relaxation (F9, replaced by K3-O1).
- Belongs elsewhere: Buffalo's town-page writer block (writer-follows-spec draft).
- N3 holds only the thin-state leaf (L4 below).

## 3. Removals

- R1. The `borrows` key end to end (K1-O1 with K2-O1): `resolveStem` branch, `plan-units.ts` `evidenceOf` branch, `ia-plan.ts` `BORROWING_ROLES`, `borrowOf`, `BORROWS_MISMATCH` and the lender `READS_MISMATCH`, `stamp-page-plan.ts` `borrows` in `STAMPED_KEYS`, `S/arch-create-ia/kit/contracts.md` rows, `local-pages.md` "`reads`: the parent office home read", `S/arch-create-wireframe/kit/contracts.md` `## Geo Pages`, `kit/quickref.md` "Geo pages use their parent's stem", tests `[gsp-c2]`, `[gsp-c3]`, `[wf-c5a]`. Evidence: `resolveStem` and `evidenceOf` are the only readers (sweep of `.ts` and `.js`). LOW: markdown-only readers.
- R2. `blankShownCovered` and its contract text in `S/dev-build-astro/kit/contracts.md`. Evidence: two callers, both in files K1 retires or rewrites.
- R3. `propsSource`, `canonical_section_props`, `service-area-framing`, Rule 16, `verify-canonical-section-coherence-fixtures.js` and its fixture folder, the framing block in `S/write-content/kit/templates.md`. Evidence: F18. Verify F18 before deleting.
- R4. The agent projection steps in `shared-data-prepass.md` for route lists the script now builds.
- R5. `_component-notes.md` as a place for render rules. The file stays for decisions and handoff.
- R6. The per-route reader loop in `page-planner.md` `### Step 2b` (K4-O2 only).
- R7. The industry allowlist in the Local-Business Coverage Contract as the trigger for a geo link component. The stem's sections decide which components the library needs.
- Not removable here: the writer brief's pointer rule (already absent on main, F4), `conditional` (other owner).

## 4. Proof

- P1. Geo stem (L1). Script level, free: `resolveStem` and `plan-units.ts` on the committed Buffalo scope (`FX/ia-spine/wireframes/buffalo/inputs/scope.yaml`, 16 geo pages) give `stem: service-area` and `facts_only`. The model stage cannot be replayed: the recorded finalize sidecars have no `service-area` stem, so assembly fails on them. Paid re-record: `FX/ia-spine/wireframes/buffalo/` sessions `01-prep` to `06-finalize-rerun` (revision `e42d2fe4`, 2026-11-17). The resolver is shared code, so the switch and the re-record land in one leaf.
- P2. Split check (L2). Script only. Buffalo's 49 files were reverted and not saved, so the red case is a hand-written set with one `service-location-7.json`.
- P3. Canonical prop binding (L3). Script only, on K1's committed Buffalo snapshot: each town page's list equals its office's other towns from the page plan. No model stage.
- P4. Thin state (L4). Free: K1's derivation on the Buffalo snapshot gives item counts per member, and every (component, state) that occurs has a declared state. One Playwright render of a fixture section at 0, 1 and 3 items shows the declared `data-state`. Paid: the component guidance changes, so `FX/declared-surfaces/recordings/components/` (2026-10-07) is re-recorded.
- P5. "A correct thin state is not a finding" is a model's judgment. No script proves it. It is read on review-by-template's waiting paid leaf `site-review-rerecord-by-unit`, recorded after L4. Until then it stays unproven and the leaf says so. Buffalo's 93 `library-match` findings are the comparison, a report and not a gate.
- P6. Composition guidance (L5). `contracts.md` and `page-planner.md` are model-facing: `FX/composition-spine/recordings/` `stage-2`, `page-planner`, `design-compose-batch` and `finalize` are re-recorded once, after L3 and L4 settle the text.

## 5. Pitfalls

- PF1. Three charts each pay for an ia-spine stage 6 re-record: this chart's L1, wireframe-brief-control's waiting `claims-need-a-record`, local-page-plan's waiting `seo-targets-ia-keyword`. Removed by one shared re-record after all three text changes land.
- PF2. Two charts pay for composition recordings: K1's `page-data-spine-rerecord` (stage 10) and L5 (stages 2 and finalize). Removed by ordering L5 before that leaf and recording once.
- PF3. The thin rule has no length rule. The second review found long copy crammed into one note card. A word limit would need a named source. Removed by making the empty state a prose layout with no capacity, and by building each state's specimen from the longest and shortest real member. The script picks those members as evidence. The designer judges the look.
- PF4. The stamped page plan is shared. `PLAN_ENTRY_SHAPE` is strict, so dropping `borrows` touches `ia-plan.ts`, which local-page-plan's waiting `market-region-pick` also edits. Removed by landing R1 as one commit in L1 and rebasing the waiting drafts.
- PF5. `service-area` may hold two kinds of page: PLB town pages and SAB county pages (`FX/client-voice-spine/local/sab-inputs/wireframes/service-area.md`). LOW: I did not confirm the SAB role on main. Removed by the existing split rule in `pool-stems.md`.
- PF6. A geo stem alone does not end thin sections. Towns differ in fact count. K3 is still needed for `service-area` members.
- PF7. Review sampling misses thin states (K5). Removed by the state joining `structure_signature`. Needs agreement with review-capture-by-unit, now at `plan.synthesis`.
- PF8. writer-follows-spec's waiting draft adds `inputs.sibling_place: {parent_route}` on `geo_area` entries. It reads `parent`, not `borrows`, so R1 does not break it. LOW: not checked against the draft's design.
- PF9. Geo pages under a multi-office home, and national or satellite use: both gone (K1-O1, F7).

## 6. Leaf split

- L1 geo-pages-own-stem. K1-O1, K2-O1, R1, the section-skeleton evidence. Paid (N2, PF1). No dependency inside this chart.
- L2 template-files-are-stems. K4-O1. Free. No dependency.
- L3 props-bind-canonical-lists. K6-O1 script side: schema kind and projection builder. Free. Depends on page-data-by-script `page-data-derivation`.
- L4 thin-states-declared. K3-O1, K5-O1, R2, R5. **N3 holds this leaf and only this one.** Also N2 (P4). Depends on `page-data-derivation` and on review-capture-by-unit.
- L5 composition-contract-by-prop. K6-O1 guidance side, R3, R4, R7, K4-O2 if taken. Paid (N2, PF2). Depends on L3 and L4.

L1 and L2 can hand off now. L3 waits on K1's first leaf. L4 waits on N3.

## 7. Operator-only needs beyond the signposts

- Q1. N3 should say which lines of the walk's rule become canonical: the `section-note` default (`:113`), the trust-signals exception (`:114`), "Consecutive notes close into one stack", and whether the crammed-note defect from the second review is accepted or must be fixed first.
- Q2. One N2 grant and one order for the shared ia-spine stage 6 re-record across three charts (PF1), and the same for composition recordings (PF2).
- Q3. Only if K2-O3 is taken: the operator's own section list for a geo page.
- Q4. Reading of the #797 lock: "similar to a location page or a location-service page" is read here as two templates, one per role (`geo_area`, `geo_service`). Buffalo's 88 `city_service` town pages keep their `service-location` stems and are covered by K3 only. Confirm or correct.
