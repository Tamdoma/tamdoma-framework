# Page identity on the brief (#709)

## Question

1. Where does a place page's brief get its area? 1a assembly copies route-facts `area` onto `PageBrief`; 1b only the writer-side `inputs.sibling_place` (#722).
2. How does the brief direct local sections to that area's facts? 2a assembly adds one required topic naming the area to the `local-area` section on pages with `area`, with the section's own computed source; 2b swap the section ref to `facts/local.md`.
3. Do siblings need new machinery to differ in section set or order? 3a no; own area, topic and facts make the difference, split stems stay the existing set mechanism; 3b sidecar `page_variants`.
4. Role-targeted operator topics? 4a not in this chart; 4b `roles` map or per-entry key.

### Carries

Locks: forks/seed-decision-709.md, seed-decision-710.md. Signposts 2a, 3a (forks/signposts.md). Related: issues/open/page-briefs-take-the-stem-brief (#713), the #722 leaf draft in writer-follows-spec (inputs.sibling_place).

## Findings

Merged notes slots/map-merged.md K1; rebuttals slots/map-rebuttal-{B,C,D}.md.
- (A,B,C,D) `PageBrief` drops route-facts office and area (`_shared/libraries/wireframe/wireframe.ts` `PageBrief`; `assemble-wireframes.ts` `PageView`).
- (B rebuttal) `sectionBriefs` drops section `source` before the writer, so a ref swap never reaches the unit spec; a topic does.
- (D rebuttal) `facts/local.md` missing is a supported local state (Step 5b opening); a topic sourced `{client_fact, facts/local.md}` would halt such projects, since `client_fact` resolves by file existence (`verify-section-traceability.ts` `resolve`).
- (C rebuttal) `#key` on a `.md` ref breaks `readYamlFile` in `resolve`.
- (B,C) One composition per template family renders sections in composition order (`extract-template-family.ts` contentArea order; `template-composition.md` Step 3.5): per-page order cannot reach built HTML without build work.
- Outside source: Google Search Central, Spam policies, "Doorway abuse" (D fetched 2026-11-19; C searched with Sterling Sky and Whitespark guidance): substantially similar city pages are the doorway pattern; own place value is the remedy, not reordering.

## Taken

A's picks under full autopilot, 2026-11-19, not operator words.

1. 1a. `PageBrief` gains `area` when route facts hold it, copied by assembly. No spec-side copy: prep reads the joined route view (`read-wireframes.ts`), and the writer receives the area through the topic in 2; the #722 leaf keeps `inputs.sibling_place` (D rebuttal: two spec records would drift). Reason: one stage knows the area (signposts 2a). Rejected 1b: brief stays identical to its parent.
2. 2a. On a page whose route facts hold `area`, assembly appends to the page brief's `local-area` section one required topic, text `Local facts about <area>, this page's own area`, with the section's own computed source (#710 `pageSource`). Pages without `area` get none. Reason: reaches the writer through `required_topics`, needs no gate change, never halts a project without `facts/local.md`. Rejected 2b: breaks #710's Done when and never reaches the writer. This topic also delivers what Buffalo's stem-level "Pest-in-town pages only: the page's own town" operator line did by hand.
3. 3a. A's reading of #709 "sibling pages can differ in section set or order": "can" is a capability, which split stems (`base_stem`) already give; the operator's background words were "Maybe also different orders" (INTAKE #709). Other reading: every sibling must differ in set or order; the leaf would then need per-page section lists plus build work. Reason: built HTML renders composition order, so per-page order is not deliverable inside this chart; difference comes from own area, topic and facts (#719). Rejected 3b (C dissent kept): shape, reader and composition changes that still cannot reorder built pages.
4. 4a. Off route. Reason: 2's topic removes the reported workaround; removing over adding. Rejected 4b (B, C, D dissent kept): a town-only operator topic written later still reaches parent pages.

Correction 2026-11-19 after the final-shape check (A's under autopilot; slots/final-check-{B,C,D}.md):
- 1 (B, C on M8 elsewhere): `PageBrief` also gains `services` (route-facts `services`, copied by assembly as `area` is), so prep can name each unit's service keys in the allocation request (forks/area-facts.md 3).
- 2 (B, C, D): the gate's existing AREA_SECTION_MISSING rule (`verify-section-traceability.ts`, today "a stem holding a city_service page needs local-area") extends to a stem holding any page whose route facts hold `area`; kit/contracts.md §Local Area says the same. Reason: geo pages sit on their landing's stem, which need not hold `local-area`, so the topic had no home and the area reached no writer. This widens one existing rule's page set, no new gate (signposts 3a); the section stays the pool-stems model's to write (the gate halts and the model adds it).

Correction 2026-11-19 after the leaf review (A's under autopilot; place-pages/slots/leaf-review-{B,C,D}.md):
- 1: `PageBrief` also gains `page_role`. `services` and `page_role` are added by page-briefs-name-their-area, the leaf that already regenerates the committed briefs, not by the area-facts leaf (B, C, D).
