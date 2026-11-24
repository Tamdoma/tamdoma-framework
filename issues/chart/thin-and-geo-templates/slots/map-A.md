# Map A, thin-and-geo-templates, 2026-11-22

Framework main 154753429c. Buffalo read only.

## 1. What main does now

- #797 geo stem: partly fixed. `resolveStem` (`.claude/skills/_shared/libraries/wireframe/wireframe.ts`) returns `stemOfRoute(entry.borrows)` for any entry with `borrows`. `stamp-page-plan.ts` stamps `borrows` on `geo_area` (lender: the office landing route holding `city/<city>`) and `geo_service` (lender: `city/<city>/<service>`), `ia-plan.ts` `BORROWING_ROLES`, lender rule near `borrowOf`. So a geo page still takes its lender's stem: `location` for an office landing, `home` when the office landing is `/` (Buffalo's 16 towns), `service-location` for geo service pages. `BASE_STEMS.local` already holds `SERVICE-AREA: service-area` and `SERVICE-AREA-COMBO: service-area-combo`, unreachable for borrowing pages. `arch-create-wireframe/kit/contracts.md` "Stems" and "Geo Pages" state the borrow. `plan-units.ts` `evidenceOf` borrows the lender's read (`borrowed_from`).
- #797 pointer copy: fixed on main. `write-content/libraries/writer-brief.md` no longer holds the two-sentence pointer rule (writer-follows-spec landed "write each town page as its own page"). Only the borrowed stem remains.
- #797 writer unit: `write-content/scripts/unit-type-rules.ts` `TYPE_RULES` maps `SERVICE-AREA` to `location-page` and `SERVICE-AREA-COMBO` to `service-page`, so writers already treat geo pages as location and service pages. The stem is the only part that disagrees.
- #805 thin state: unchanged. No framework file names a thin state (search for `section-note`, `thin`, `zero_card` in `.claude/skills` and `.claude/docs` finds only fixtures). The Buffalo rule lives in `_component-notes.md` "Content-originated and IA-originated components", mode notes "Thin-state rule" and "trust-signals thin state". The walk's local diff (`git diff` in Buffalo `.claude/skills/design-create-components`) holds no thin-state text; the rule exists only in the site's notes and its site components.
- #805 shown waiver: changed. Main uses `blankShownCovered` (`_shared/libraries/binding-resolution/index.js`) from `check-extracted-entries.js`; the K1 chart's Off route says 41 of 123 Buffalo members halt under main's rule against Buffalo's `bodyCovered`. `conditional` is still judged by writer marker presence (`check-extracted-entries.js`, the `active` filter: `entry.section.conditional !== true` keeps the section).
- #805 review inputs: unchanged. `test-verify/subroutines/verify/finished-site-review.md` "component_library_path" lists `_component-library.html` and `_component-map.json`, not `_component-notes.md`.
- #805 split: unchanged. `design-create-compositions/subroutines/prep/page-planner.md` Step 2b splits a template only by stem. `_shared/scripts/family-membership.ts` keys each `templates/<stem>.json` as its own family by file stem and checks nothing against wireframe stems (low confidence on the full check path).
- #818: unchanged. `design-create-compositions/kit/contracts.md` "Required Fields" and rule 13 "Content authority": writer sources, props-only, or `dataSource`, exclusive. A precedent exists: `propsSource` (`unit-spec-v1`, `service-area-framing`) is a prop authority beside a content authority, required on `comp-section-service-area-grid`, framing from the unit spec `canonical_section_props`, not from writer copy. Rule 18 "One geo surface" allows one geo surface per page.

## 2. Forks

G1 · What stem does a geo page take?
- a. Its own base stem: `geo_area` gets `service-area`, `geo_service` gets `service-area-combo`, from `BASE_STEMS` by type, like every other template type. Removes the `borrows` branch in `resolveStem` and the contract line. Invites: a new stem must get a section list from somewhere (G2).
- b. A per-office geo stem (`service-area-<office>`). Removes nothing extra; multiplies stems and composition units by office with no stated need.
Recommend a (decision: "own template, similar to a location page or a location-service page"; one stem per type is the existing rule).

G2 · What evidence builds the geo stem's sections?
- a. Keep borrowing the lender's read as evidence only (cards already exist, no new Google read), and let the finalize model (`finalize/pool-stems`) pick the geo stem's sections from those cards for a town page. Removes nothing; no new read cost. Risk: the model re-picks the office page's full list.
- b. Facts-only: geo stem sections come from route facts (services, locks, `local-area`, office) with no competitor read; `plan-units.ts` stops borrowing. Removes the read borrow and `borrowed_from`. Risk: thinner evidence; facts-only sections have `word_ceiling: null`.
- c. Its own Google read per town. Adds paid/browser work per town; rejected by the cost goal.
Recommend a, with the pool-stems model told a geo stem is a town page of its lender (the choice and reason recorded in `_section-source-map/<stem>.yaml`, which it already writes). Low confidence between a and b; peers should weigh it.

G3 · How does a collection section with 0 or 1 items render?
- a. One shared thin state applied at build: when a section's items prop (cards, steps, tiles, quotes, FAQ items) has fewer than 2 items, the page renders it as the library's `section-note` (one FAQ item: heading plus answer); consecutive notes stack. The bound "fewer than 2" is the operator-decided Buffalo rule (#805 decision makes it canonical), so a script may decide it. Removes per-site guessing, the item-count split motive and the need for review to read notes. Library gets one specimen per thin form.
- b. Each collection component declares its own thin mode in `_component-map.json` with a specimen. More flexible (trust-signals keeps its logo row); more work per component and per site.
- c. Composition drops the section under N items. Needs a writer marker change and a source for N; contradicts the walk rule ("never renders as a collection with one member", not "never renders").
Recommend a, with b's per-component override allowed only where the component map declares one (trust-signals). Held by N3.

G4 · Where does the thin rule live so writer, builder, library and review agree?
- a. One executable definition (a function the build imports; the components skill instructs the library to include its specimen; the review reads the library, which then shows it). Matches signpost 3a. Removes `_component-notes.md` as a rule home.
- b. Prose in three skills. Rejected by 3a.

G5 · Is a gate needed against template files that are not wireframe stems?
- a. No new gate: with G1a and G3a no reason to split by item count remains; `page-planner.md` already splits only by stem.
- b. `family-membership.ts check` refuses a `templates/<name>.json` whose name is neither a stem `read-wireframes.ts` prints nor a type name. One existing check gains one rule; catches a repair that re-splits.
Recommend b only if peers find the 49-file repair path still reachable; otherwise a (removing over adding). Low confidence.

G6 · How does a section take writer framing plus canonical items (#818)?
- a. Per-prop authority: a section may carry writer sources for framing props (heading, intro) and a `dataSource` for its items prop; rule 13 changes from "exactly one content authority per section" to "exactly one authority per prop". Matches 1a (copy's home is the writer page, routes' home is the navigation spec).
- b. Extend `propsSource` to read writer framing. Two framing routes stay (unit spec and writer).
- c. Writer copies the town list into its page. A stored copy; rejected by 1a.
Recommend a. Possible removal: the `propsSource` `service-area-framing` route if writer framing covers it (low confidence; it may belong to one-home-per-fact).

## 3. Removals

- R1 `borrows` branch in `resolveStem` and "Stems" line 3 in the wireframe contract (G1a).
- R2 the read borrow in `plan-units.ts` `evidenceOf` only under G2b.
- R3 the stamped `borrows` key, its `BORROWS_MISMATCH` check and `BORROWING_ROLES` once nothing reads it (only under G2b; under G2a the stem stops reading it but evidence still does).
- R4 `_component-notes.md` as a rule source for thin states (G4a).
- R5 `propsSource` `service-area-framing` (G6a, low confidence, check consumers first).

## 4. Proof

- G1: `resolveStem` and route-facts output on the Buffalo page plan (25 geo pages) replayed by script; no model.
- G2: the pool-stems choice for the new stem is a model choice: read, not tested, no paid call; the mechanical part (briefs land under `service-area/`, gates accept the stem) replays recorded Buffalo cards with a hand-written section-source-map.
- G3/G4: a fixture build with members holding 3, 1 and 0 items renders a collection, a note and a note; the library specimen exists; a deliberate break (thin rule off) turns it red. No model.
- G6: composition validator fixtures for writer framing plus `location-family-routes` items, and a build fixture rendering tiles. No model.
- Paid re-record: none foreseen. The review's recordings (`finished-site-review/recordings/`) are re-recorded by review-by-template's waiting `site-review-rerecord-by-unit`; the thin specimen joining the library is a review input change that recording should include (cross-chart ordering, not a new re-record).

## 5. Pitfalls

- Thin rule with no length rule (B in shared map): a long single item crammed into one note. Removed by the note rendering the item's full body as prose, not a card (part of G3a).
- Stamped page plan shared with place-pages and local-page-plan leaves: G1a reads `type`, already stamped; leave `borrows` untouched under G2a so no landed leaf breaks.
- Multi-office home (office landing `/`): G1a removes the `home` borrow outright.
- National and satellite `geo_area`: `BORROWING_ROLES` is local only (low confidence); check satellites before removing `borrows`.
- K1 data shape: G3 reads the items prop of the typed page data K1 defines; building on today's extracted data would be redone. Order G3 and G6 after K1's derivation leaf.

## 6. Leaf split

- L1 `geo-own-stem` (#797): G1, G2. No dependency.
- L2 `thin-collection-state` (#805): G3, G4, G5. Held by N3. Needs K1's derivation leaf (data shape).
- L3 `framing-plus-items` (#818): G6. Needs K1's derivation leaf.

## 7. Needs

None beyond N3 (already holds #805's port).
