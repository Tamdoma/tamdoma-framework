# Fork notes, claim-rule and town-pages, slot B

Evidence dated 2026-11-19. Framework paths are under `/home/ivan/Work/infra/tamdoma/framework/.claude/`. "Seed" is INTAKE.md "Source: Tamdoma/tamdoma-framework#722". Blind: no other slot note read.

## Root

Two causes, at two stages. The writer had two orders that conflict (cover every topic, stay under a ceiling measured on a different unit) and an undefined word ("claim"). Place pages in one stem share one brief, so a writer that obeys the brief writes one page many times. The seed's pilot shows the two are coupled: loosening the first alone made the copies longer (1,865 and 1,846 words, 108 of 132 sentences identical, seed pilot table row 3).

## Fork claim-rule

### Q1 What lands, and how is it worded

- T1, T2, T3: land as locked. Checked against the framework: `kit/contracts.md:370` has § Section Structure Choice, `skills/_shared/libraries/wireframe/wireframe.ts:42` has source kind `operator`, and `kit/contracts.md:95` is the T3 line.
- T4 record paragraph. O1 (pick) land it with one change: a record is a fact field under the spec's `inputs`, and the voice and customer-words files are never records for a business claim. O2 land as written ("or a `source_paths` file").
  - Fact against O2: `source_paths` is the voice files and `voc/research.md` (`skills/write-batch/SKILL.md:73`), and that research file mixes client, competitor and market quotes (#720 intake, Observation). As written, a competitor review becomes a record that "backs what it says".
  - Cost of O1: none for the framework, because batch workers read no other business file.
- T4 served-place bullet. Pick: word it on `inputs.primary_location` alone. Drop "from `inputs.serving_office`" (no such framework field). The office name comes from the town mark below when the spec has one.
- T4 place-itself bullet. O1 (pick) state and kind of place and regional weather need no row, and the county needs a record. O2 the closed list as written, county included.
  - Reason: the seed's own risk note says only Erie County was tested. A wrong county is a false statement on a client site, and no gate can see it. Cost: pilot pages all stated the county, so pages lose that line until a record carries it.
  - Name `inputs.area_facts` only. `pest_town_facts` is a Buffalo field (seed U6) and belongs with #719.
- T6: land. It also makes a carried reviewer name a record, which the #720 leaf needs.
- T7: land (`skills/write-content/subroutines/units/location-page.md:241`).
- T8: land in the #721 leaf, not here. It is a `hero-minimal` follow-up to that leaf's G-items.
- T9 steps 8, 9 and 12 (claim parts): land, worded on `area_facts`, `primary_location` and `inputs.reviews` when present. The framework lane has those steps at `skills/write-review-copy/subroutines/lanes/website.md:28,29,32`. Without T9 the review lane removes what the new writer rule allows, on every run.
- T10: land. The coverage file says nothing on length today (grep of `skills/test-verify/subroutines/verify/content-writing-coverage.md`, 0 hits), so this is one added sentence.
- T11 and decision 6: project-side. Record only.

### Q2 U1 to U9

- U1 (delete `word_ceiling`): record only. T1 is locked text that names the field as "the usual length". Deleting it here would contradict the lock. Offer it to wireframe-brief-control as a later seed.
- U2, U3, U4, U5: wireframe-brief-control. They edit the same lines as #713 (`assemble-wireframes.ts:138,144,152`) and the same step as #712 (`pool-stems.md:60`).
- U6: split. The sibling mark lands here (town-pages below). `inputs.reviews` is the #720 leaf. `pest_town_facts` goes to place-pages with #719.
- U7: place-pages (#709).
- U8: record only. It is untested and no design artifact exists.
- U9: new fact for fork write-batch-budget. Under T1 and T2 the rodents page went from 674 to 1,984 words (pilot row 1), and Buffalo dropped to 5 units per batch (seed T11). "No measured failure" still holds, but output per worker roughly tripled. Record it in that fork.
### Pitfalls

- P1 General knowledge read as business practice ("traps are placed where pets cannot reach them", seed risks). Removed by: T2's "kept about the subject, never about the business", plus T9 step 9 in the review lane.
- P2 #712 lands later and edits the same § 5. Removed by: this leaf lands T2 whole, and the #712 leaf then has only the pool-stems side left.

## Fork town-pages

### Q1 The mark, its writer and the rule

- O1 (pick) `carry-wireframe-briefs.ts` writes one field from `page-plan.yaml`, which it already reads: `inputs.sibling_place: {place, office, full_page}`.
  - `page_role: geo_area`: place is `area`, office is `office`, full page is `parent.route`.
  - `page_role: city_service`: place is the office city, full page is the entry with `page_role: service` and the same `services` value.
  - Evidence that the plan holds all of it today: `hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml:20-27` (geo), `:243-250` (service) and `:261-270` (city service).
  - Reason: the stage that knows writes it once (signpost 2a). Cost: one script change, one contract line, one test.
- O2 the writer infers it from "route ends in `primary_location`" (T5 trigger 2). Cost: `primary_location` is a display label (`skills/write-content/subroutines/prep/extract-unit-specs.md:411`), so the writer matches "Alden" to "alden-ny" by eye, per run.
- O3 mark every page whose stem holds several pages. Cost: over-triggers. Twelve service pages can share a stem, and they are the full pages, not copies.
- The rule: T5 as written, with the trigger "a spec that carries `inputs.sibling_place`" and the parent named by `full_page`. Pick T5 over the soft rule: the soft rule removed copied sentences but both pages still said the same things in 14 of 16 sections (seed, below the pilot table).

### Q2 Dependency on place-pages

- Lands alone. The mark needs no `tree_parent` (#711) and no per-route office (#710), because the three roles above are in the plan now.
- Pest-in-town pages are not planned by the framework yet (#703, open half). When that leaf gives them a role, it adds one case to the mark. Record that as a note for local-page-plan, not a blocked-by.
- Limit to state in the leaf: with about 2 own facts per page (#719), the rule gives short pages that do not copy, not rich ones (seed U7).

### Pitfalls

- P3 One or two sentence sections may break a shared template: a blank bound prop halts with `SECTION_FIELD_EMPTY` (seed U8, untested). Removed by: nothing in this chart. Record for the operator before the first design run on town pages.
- P4 "No repeat across the pages in a batch" only covers one batch. Siblings in other batches are unseen. Removed by: T9 step 4 in the review lane, which compares siblings across the whole page type (`website.md:17-18`).
- P5 The client's fixed content (a five-question FAQ) shrinks on town pages unless it is an `operator` topic (seed risks). Removed by: T5's own exception for `operator` topics. State it in the rule text.
## Q3 Proof

| Outcome | Stage | Proof |
|---|---|---|
| Mark written for geo and city-service pages, absent on others | script | unit test on `carry-wireframe-briefs.ts` with a hand page plan |
| Rule text reaches every worker | script render | `inject-context.ts write-batch` output read by the reviewer |
| No section cut, general knowledge written, unbacked claim left out and listed under Open | model | one real write-batch run on a synthetic 16-18 section service spec (shared with the #721 run, Needs N1) |
| Each town page is its own page | model | same run plus a synthetic pair of sibling specs. The reviewer applies the swap test by reading. A shared-sentence count is reported as evidence, never a pass line |
| Review lane keeps what the rule allows | model text | rendered lane text read by the reviewer. No run needed |

## Pick

One leaf for #722 (`claims-length-and-sibling-pages`), blocked by the #721 leaf because both rewrite writer-brief § 4. Not blocked by #720: the review sentence is worded "when the spec carries `inputs.reviews`".

Reason for one leaf, not two: landing the claim and length rule without the town rule is a measured regression for every site with place pages (pilot row 3). One leaf makes that state impossible. Signpost 6a allows it, since it is one report and its decision does not split it.
