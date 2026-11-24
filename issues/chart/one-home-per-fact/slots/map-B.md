# Map B: one-home-per-fact

Slot B, 2026-11-22, framework main at `9c9a9f63d7`. Written blind. `S/` = `.claude/skills/`, `H/` = `.claude/hooks/`, `BUF/` = the Buffalo repo (read only). Items marked [LC] are low confidence.

## 1. Seeds against main

All four are unchanged on main. No landed leaf fixed any of them.

- **#832 (H1), unchanged.**
  - `S/write-content/scripts/carry-wireframe-briefs.ts` `carrySpec` copies the meta-mapping H1 into the spec (`seo: { ...seo, h1 }`) and throws `H1_MISSING`.
  - The writer copies it to the `#` line (`S/write-content/subroutines/units/core-homepage.md` and `custom-page.md`: `# [inputs.seo.h1]`). Other unit templates show `# [Service]`, `# [Location]`, which contradicts `kit/contracts.md` "Hero H1 canonical source".
  - `S/dev-build-astro/scripts/extract-template-family.ts` `extractPage` reads `heroHeading` from the writer `#` line and sets `entry.heading`. The meta lookup it also reads holds title and description only.
  - `S/dev-build-astro/scripts/verify-h1-meta-content.js` `verifyDist` emits `META_H1_EMPTY` and `META_H1_DUPLICATE` only.
  - The seed missed one thing: `S/test-verify/subroutines/verify/meta-content-coverage.md` assertion 11 compares the built H1 with the plan (`META_PLAN_MISMATCH:<route>:h1`). An agent runs it after the build. The only code that emits that string is the test runner `S/test-verify/scripts/test-meta-content-coverage-cases.ts` `assertPlanCorrespondence`.
- **#819 (stale specs), unchanged.**
  - The spec base is written by the model (`S/write-content/subroutines/prep/extract-unit-specs.md` "Step 3" and "Step 5"). Scripts then add `area_facts`, `reviews`, briefs and `seo.h1`.
  - Buffalo's `location_details.google_rating`, `business.trust_facts` and `client_rules` appear in neither `kit/contracts.md` nor `extract-unit-specs.md` (grep, 0 hits). The prep model added them free-form. No schema file exists.
  - "Rewrite Mode" re-specs selected units only. `S/_shared/scripts/unit-outcomes.ts` `inputRevisionFor` hashes spec bytes and `context_paths`, so it sees a page stale against its spec, never a spec stale against a record.
  - `BUF/.spec/shared/business/brand/review-numbers.md:6` already said the Sanborn rating is not stated in copy, before D8. The rating still reached 128 specs and 3 meta descriptions.
- **#833 (record change), unchanged for general records, fixed for one file.**
  - `H/validation/business-write-gate.ts` `decideRecordLaneWrite` admits only a Write to a missing file, and only for `BUSINESS_RECORD_LANE_SKILL` (`admin-add-business-records`).
  - The same file's `decideBusinessWrite` already allows Write and Edit, with no existence check, on any other skill's declared `produces` path (`matchDeclaredBusinessOutput`), and allows everything in `info-gathering`. Bash is not gated (`H/validation/validate-orchestrator-work.ts` `getBusinessOperation`).
  - #445 was solved in chart `progression-evidence`, not `client-review-integrations`: `arch-create-analytics-config` declares `integrations/google-analytics.yaml` and edits its own file (leaf `analytics-record-update`, merged).
  - Two earlier forks rejected a general editor: `issues/chart/progression-evidence/forks/progression.md` `## Taken` ("Rejected: an overwrite mode in `admin-add-business-records`, a general record editor") and `issues/chart/business-write-orchestrator/CHART.md` `## Off route` ("editing an existing record is outside #333's 'added'"). #833's lock now asks for what they left out.
- **#808 (review check), unchanged.**
  - `S/write-review-copy/scripts/check-review-edit.ts` `comparePage` (website) compares frontmatter, section ids, the delimiter count and approved spans. `recordLane` scans only the target. `compareLane` walks only the before pages.
  - Write gate: `validate-orchestrator-work.ts` `validateWritePath` admits a worker when any live window covers the path (`coveringKeys.length > 0`). The window is not tied to the caller. Bash writes are not path-checked.
  - The review's handoff declared only `deliverables/writing/pages/buffalo-exterminators/` (`BUF/.spec/workspaces/website/orchestrator/handoffs/2dd69f69…json` `outputs`). So the meta-mapping edit passed through another live window or through Bash. [LC: which one]
  - Emptied section: `S/test-verify/scripts/check-writing-pages.ts` `structureIssues` reports `section is blank` only when nothing follows the marker. A heading-only section passes. `blankShownCovered` (`S/_shared/libraries/binding-resolution/index.js`) judges bound props in page data, not writer markdown. The seed's line ref is stale: the `blank-shown` filter is now near `check-extracted-entries.js:1210`.

Brief correction: `.claude/docs/canonical-data-sources.md` covers navigation projections only. It says nothing about H1, meta or business facts.

## 2. Where each fact is stored today

**H1** (Buffalo: six stored places for one string)

| # | Place | Written by | Read by | Derivable |
|---|---|---|---|---|
| 1 | `meta-mapping.md` Quick Reference row | SEO planning agent | `parseMetaMapping` (`S/_shared/libraries/meta-slice/meta-mapping.js`) | home |
| 2 | Same file, per-page block | same agent | `parsePageMappingTables`, run after the table, so it wins on a conflict [LC] | yes |
| 3 | spec `inputs.seo.h1` | script `carrySpec` | writer template, review rule 11 (`lanes/website.md`) | yes |
| 4 | writer page `#` line | writer model | `extractPage`, `hero-check.js` (H1 unit binding), `check-writing-pages.ts` | yes |
| 5 | page data `hero.heading` | script (families) or agent (custom pages) | the page component | yes |
| 6 | `src/data/_approved/` mirror | `approved-page-data.js` | build | removed by page-data-by-script |

Buffalo log `2dd69f69:619`: 122 of 133 page H1s differed from spec copy 3.

**Title and meta description**

- `meta-mapping.md`, twice (table and block).
- Spec `inputs.seo.title`, `description`, `keywords`: model copy (`extract-unit-specs.md` "Step 2.5"). Unit templates list them as context (`location-page.md`, `core-about.md`). `BUF/…/unit-specs/lockport.yaml:10` still holds "Rated 5.0 on Google".
- `src/data/shared/meta-lookup.json`: written by an agent from prose parse rules (`S/dev-build-astro/subroutines/prep/shared-data-prepass.md` "Step 4") that restate `parseMetaMapping`.
- Page data `meta`: script copy from the lookup (`extractPage`). Plus the mirror.
- Buffalo also had the description in one `.astro` JSON-LD line (log `cacb9df6:23-29`). [LC, from the log]
- All but the first are derivable by script.

**Business facts**

- Records. Buffalo held the Sanborn rating in four records: `business/info.md:12`, `locations/sanborn-ny/info.md:10`, `customers/testimonials.md:12`, `brand/review-numbers.md:5-6`.
- Spec: model-written free-form copies (`business.usps`, `trust_facts`, `location_details.*`, `team`). Script-carried blocks with a literal source: `area_facts` (`allocate-area-facts.ts`), `reviews` (`carry-page-reviews.ts`), `purchase_facts` (`check-purchase-facts.ts` compares).
- Meta description text in `meta-mapping.md` (a fact inside the SEO plan).
- Writer page prose, then page data (`hero.ratingLabel` in `BUF/website/src/data/home/depew.json`).
- Wireframe briefs carry no facts except `facts/trust.yaml#disclosures` as `required_topics` (`S/arch-create-wireframe/scripts/assemble-wireframes.ts`).
- Readers: the writer reads the spec only (`kit/contracts.md` "Forbidden Reads"). The reviewer already reads the records whole (`lanes/website.md` "Facts").

## 3. Open forks

**F1. How do the writer page and page data get the H1?**
- O1: the writer page carries no `#` line. The derivation fills the hero H1 prop from `meta.h1`.
  - Removes copies 3 and 4, review rule 11, `H1_MISSING` in `carrySpec`, the hero-H1 line in `check-writing-pages.ts`, and the reviewer's reason to touch an H1 (the cause of #808's meta-mapping edit).
  - Breaks: model-facing text changes (unit templates, `kit/contracts.md`, `lanes/website.md`, hero binding guidance), so writer, review and maybe composition recordings need a paid re-record.
- O2: the `#` line stays and a script stamps it from the plan. Removes nothing. Two writers on one file. Changes page hashes that `supersedeReviewedPages` reads.
- O3: page data reads `meta.h1`. The writer `#` line stays for now, unread by the build.
  - Removes the copy-H1 review run, the re-extraction and the dependence on spec freshness. No model-facing change.
  - Invites: reviewers still see the line and "fix" it to the stale spec.
- Recommend O3 as a free leaf now and O1 as the end state in the paid leaf. Never O2.
- Sub-question: `page-data-derivation` criterion 6 lets a run succeed with no meta lookup. Then the `#` line is the only H1 source, which is a second home by mode. Recommend: a route with a writer page and no `meta.h1` halts. Prep already requires the row (`H1_MISSING`).

**F2. Which route changes an existing record?**
- O1: an amend route on the record lane. The handoff lists `outputs.amend_paths`, each with the operator's words and date. `decideRecordLaneWrite` gains one branch: an `Edit` to an existing declared amend path, claimed once per window.
  - Removes the hand edit. Edit is a literal find and replace, so no whole-file rewrite.
  - Breaks: create-only no longer protects approved facts from the lane. Reverses the two "rejected" lines in section 1.
- O2: a decisions or overrides record (create-only, no gate change) that prep applies over the records.
  - Removes nothing and adds a second home that a model must reconcile on every run.
  - Buffalo already ran this shape (`review-numbers.md:6`) and the fact still spread.
- O3: widen the existing halt-triggered lane (business-write-orchestrator) to an "operator decision" trigger. It stays create-only, so it lands as O2.
- O4: re-enter `info-gathering`, where the gate allows any edit. No code. Rewinds the phase and reopens earlier approvals. Rejected before.
- Recommend O1.
  - Trigger: the operator states the change, the orchestrator quotes it in the handoff. Approval stays procedural, as in `business-write-orchestrator/forks/lane-shape.md` ("No approval field").
  - The handoff check is functional only: path exists, outside `from-client/`, decision words not blank.

**F3. What happens to fact copies in unit specs?**
- O1: re-derive every spec at every prep.
  - Which facts fit a page is a model's choice (standing design), so no script can build that block.
  - A model re-spec is not byte-stable, so `inputRevisionFor` would mark every page `pending`.
- O2: specs stop copying record facts and carry pointers (`fact_paths`, like `source_paths` and `product_record_path`). The writer reads those records whole. Script-carried blocks stay.
  - Removes the free-form keys, the fact restating in prep and fact staleness in specs.
  - Costs: about 10 KB more writer input per unit on Buffalo (seven core records) against a 2-3 KB spec target. Prep and writer text change, so a paid re-record.
- O3: keep copies and add a spec-versus-record check. This is signpost 1c, already not taken.
- Recommend O2.
- Open detail [LC]: whether `fact_paths` join `context_paths`. If they do, a change to a shared record marks every unit `pending`. Recommend they do not, and F4 names the affected units.

**F4. Does "the page still states the removed fact" need a check, and who decides?**
- O1: no script gate. The amend run's model names the affected units with a reason in its log. A script hands it grep hits for the replaced text across records, specs, `meta-mapping.md` and writer pages as evidence. The orchestrator runs the rewrite or review on those units.
- O2: a literal gate that fails the build when the removed text appears. One right answer exists only for the exact old string. "Rated 5.0 on Google" does not match "5.0 stars from 14 reviews". It also needs a stored list of banned strings, which is a new home.
- O3: nothing. The next review catches it, but only on the pages that review selects.
- Recommend O1. The choice is the model's, recorded in a log the run already writes.

**F5. Where does the review lane's write scope live?**
- O1: in the check. `record` also hashes the lane's read-only inputs it can find from the workspace layout (specs via manifest `spec_path`, `meta-mapping.md`, the business folder). `check` reports `input_changed <path>`.
  - Catches Bash writes too. No `SKILL.md` command change, so no model-facing change.
  - Could break: a parallel skill that legitimately changes one of those files during the review.
- O2: in the gate. Tie the declared-output window to its caller in `validateWritePath`.
  - Fixes Write and Edit for every skill. Leaves Bash.
  - Breaks batch workers that write under a parent's window by design. This is hook work and belongs to hook-guards.
- O3: nothing beyond F1. With no H1 in the writer page the incident's motive is gone.
- Recommend O1 plus F1, and a note to hook-guards for O2.
- The seed's wording "any file outside its folder" cannot be proven by a script without a full tree snapshot. `.spec/` is gitignored in consumer repos (`BUF/.gitignore:4`). The bounded form is "declared inputs unchanged".

**F6. Where does the emptied-section rule live?**
- O1: before and after, in `check-review-edit.ts`. `websitePage` records per section whether it has body text beyond headings. `comparePage` adds `section_emptied` when that goes from true to false.
  - One right answer: the lane must keep every section, and emptying is removal by another name.
  - It imports one `sectionBody`. `check-writing-pages.ts` already says its copy "Mirrors sectionBody in client-voice-spine.test.ts".
- O2: only the derivation check mode that `page-data-derivation` adds to the same script (its criterion 7). It applies `blankShownCovered` with no restating. It passes when no compositions exist, which is the first walk.
- O3: tighten `check-writing-pages.ts` to fail every heading-only section. Breaks sections that are heading-only by design and declared thin states. [LC]
- Recommend O1 and O2 together. O2 arrives with the sibling leaf. Never copy `blankShownCovered`.

## 4. Removals

- R1: the copy-H1 review run and the H1 re-extraction (Buffalo logs `64b6a0f1`, `ext-mb-r14-b*`). Gone once page data reads `meta.h1`.
- R2: spec `inputs.seo.h1`, the `h1` lines of `carrySpec`, the writer `#` line, review rule 11, the hero-H1 line in `structureIssues`. Paid leaf. After F1 O3 only the writer template and rule 11 read them.
- R3: the agent-written meta lookup ("Step 4" prose parse). A script call to `parseMetaMapping` writes title, description and h1. Removes a model step and a second parser description.
- R4: assertions 9 to 11 of `meta-content-coverage.md` as agent work. `assertPlanCorrespondence` already exists and belongs in `meta-plan-summary.js`. Check against truthful-gates first. [LC: owner]
- R5: free-form fact keys in specs and "Step 2" fact restating (F3 O2). The reviewer already reads records directly.
- R6: spec `inputs.seo.title` and `description`. The build never reads them. Unit templates list them as context only. [LC: whether writers use them]
- R7: the per-page H1, title and description rows in `meta-mapping.md` (copy 2). The SEO run had to edit both places for 19 H1s (log `455f3973:19`). Model-facing template change, so it rides the paid leaf or is dropped.
- R8: "meta-mapping titles" wording in `S/write-review-copy/SKILL.md` Step 4 and `lanes/website.md` rule 7, once F5 makes the file read-only for the lane.
- Not a removal: `verify-h1-meta-content.js`. Derivation does not make it moot. `META_H1_DUPLICATE` guards a model-written component that renders a second `<h1>`. `kit/pattern-page-template.astro` even shows `<h1>{data.meta.title}</h1>`.
- Already owned by page-data-by-script: the `_approved` H1 copy and steps 3 to 5 of "Selected-page rewrite".

## 5. Proof

- Free, script-only:
  - L1: replay the committed `H/tests/fixtures/client-voice-spine/review/website/01-review` and `website/rewrite/06-review` recordings through the real `record` and `check`. Add hand-written negative inputs: an emptied section, a changed `meta-mapping.md`.
  - L2: reuse `page-data-derivation`'s Buffalo snapshot and add Buffalo's `meta-mapping.md`. Assert each route's hero H1 equals its `parseMetaMapping` row. One hand-changed row proves the change reaches page data with the writer page untouched. Buffalo's 19-row mismatch no longer exists on disk (log `64b6a0f1` equalized all 133).
  - L3: gate and handoff-schema tests for the amend branch. The model's Edit is read, not tested. No recording of `admin-add-business-records` was found. [LC]
- Paid (N2): L4 changes model-facing input. Named inputs: `extract-unit-specs.md`, `kit/contracts.md`, unit templates, `write-batch/SKILL.md`, `lanes/website.md`.
  - Recordings that go stale: `client-voice-spine/website/{happy,neutral,no-voc,no-voc-approved,refine,repair,rewrite,stop}` prep and write stages, `review/website/01-review`, `website/rewrite/06-review`, `local/recording`, `ecommerce/*/03-review`.
  - Also the composition spine's stage 2 if hero binding guidance changes. [LC]
- No model stage decides a done-criterion in L1 to L3. F4's affected-unit list is a model choice with a record and no test.

## 6. Pitfalls

- P1: the amend route weakens create-only. Limits: Edit only, declared paths only, one claim per path, operator words required in the handoff, before and after lines in the log. The log is the only audit, because `.spec/` is not in git.
- P2: a fact lives in several records (four in Buffalo). An amend to one leaves three. The F4 grep evidence over the business folder shows them in the same run.
- P3: an H1 edited in two places by two skills. F1 O1 removes the second place. Until then F5 makes `meta-mapping.md` read-only for the review lane.
- P4: a later rewrite re-adds a fact from a VOC quote or carried review. `carry-page-reviews.ts` copies reviews byte for byte and `lanes/website.md` keeps them byte-identical. Nothing mechanical can decide this. The amend run's evidence grep should include `voc/research.md` and `customers/*.md`.
- P5: order against page-data-by-script. L1 and L2 edit files its leaves own (`check-review-edit.ts` website lane, the derivation script, the build entry). Land after them. That chart's handoff waits on N2 and N3, so L1 and L2 wait too unless it hands its free leaves first.
- P6: spec staleness is wider than facts. Targeted repair routes and the reviewer read specs with no re-spec (`missing-sections.md`, `violations.md`, `rendered-review.md`, `lanes/website.md`). L4 removes fact and H1 staleness. Briefs stay script-carried.
- P7: paid recordings are shared with other N2 leaves (page-data-spine-rerecord, thin-and-geo's N2 leaves). Record once per spine, or pay twice.
- P8: a fact inside a meta description is changed in the SEO plan, not in the record. That is an SEO planning rerun, which may overwrite its own file. After L2 the change reaches the build alone.

## 7. Leaf split

- L1 `review-check-guards-inputs` (#808): F5 O1 and F6 O1 in `check-review-edit.ts`. Waits on `page-data-derivation` (same script). No N2.
- L2 `h1-from-seo-plan` (#832): a script writes the meta lookup with `h1` inside the build entry command, and the derivation sets the hero H1 from `meta.h1`. Removes R1 and R3. Waits on `page-data-derivation` and `page-data-build-entry`. No N2. [LC: whether the "Step 4" text change touches a recording]
- L3 `record-amend-route` (#833): the gate branch, the handoff check, the lane's amend route with F4's evidence grep and affected-unit list, one orchestrator runbook line. No dependency. No N2. Can hand off now.
- L4 `specs-hold-no-copies` (#819, the rest of #832): F1 O1 and F3 O2 with R2, R5, R6, R7, plus the re-record. Needs N2. Waits on L2 for the H1 part.
- #819 after L3 alone: a selected-page rewrite re-specs from the amended record, so that page no longer brings the fact back. Unselected stale specs stay until L4.

## 8. Operator-only needs beyond signposts

- ON1: N2 bound for L4's recording set (section 5). It is larger than one stage.
- ON2: none for L1 to L3. The amend route's runtime approval is the operator's own words, which is use, not a prerequisite.
- For A to record, not ask: F2 O1 reverses two earlier taken forks, on the reading that #833's lock covers it.

## Low confidence list

- How the #808 meta-mapping edit passed the gate (live window or Bash).
- Which copy wins inside `meta-mapping.md` when table and block differ.
- Whether writers use `inputs.seo.title` and `description`.
- Which sections are legitimately heading-only.
- Whether truthful-gates claims `meta-content-coverage`.
- Whether `fact_paths` should join `context_paths`.
- Whether prepass "Step 4" or hero binding guidance sits inside a recorded stage.
