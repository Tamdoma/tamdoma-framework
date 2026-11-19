# Fork notes: claim-rule & town-pages (#722), slot C (2026-11-19)

## Fork 1: `forks/claim-rule.md`

### Q1. T1–T10 scope & framework field wording
- **Pick 1a:** Land locked T1–T3 plus adapted T4, T6, T7, T8, T9, T10 (T5 in `town-pages`), rewriting Buffalo-only `inputs.serving_office` / `inputs.pest_town_facts` to real framework fields (`inputs.primary_location`, `inputs.area_facts`, `inputs.reviews`, optional office record when present) and updating `extract-unit-specs.md:413` (`target_word_count` comment still citing `word_ceiling`). *Reason:* T4 implements locked Decision 4 and closes the place-basics ambiguity; T6/T7 remove direct contradictions in `writer-brief.md:42` and `location-page.md`; T8 aligns `kit/contracts.md:299` + `kit/quickref.md:74` with `hero-minimal`; T9 (`write-review-copy/subroutines/lanes/website.md:12,20,28-29,32`) and T10 (`content-writing-coverage.md:58-65`) stop downstream review/verify from stripping county names, trade knowledge, served-town lines and short town sections. *Cost:* Touches 6 framework docs across 3 skills (`write-content`, `write-review-copy`, `test-verify`).
- **Rejected 1b (T1–T3 only):** Leaves Decision 4 unimplemented, leaves `writer-brief.md` § 7 contradicting § 5 on county/state proper nouns, and causes `write-review-copy/lanes/website.md:28-29,32` to undo `#722` in the very next phase.
- **Rejected 1c (copy T4–T10 verbatim):** Imports non-existent `inputs.serving_office` and `inputs.pest_town_facts` into framework rules (same dead-field defect caught in `#721` `core-contact`).

### Q2. Routing U1–U9
- **Pick 2a:** Route **U3** (`assemble-wireframes.ts:144,152`) and **U4** (`patterns/topic-card.md` step 5) to `wireframe-brief-control` (`#713`, `#712`); **U6** splits cleanly (`inputs.reviews` -> `#720` here, `office` -> `#710`, service-filtered facts -> `#719`, sibling marker -> `town-pages` below); **U7** -> `place-pages` (`#709`); **U9** already settled off-route (`forks/write-batch-budget.md`); **U1** (delete `word_ceiling`), **U2** (`:138` tier tag), **U5** (0-page-1 hosting) and **U8** (`dev-build-astro` `SECTION_FIELD_EMPTY`) recorded only as follow-up issues. *Reason:* Keeps `#722` focused on writer/review/verify truth and avoids cross-chart `ia-spine` fixture churn (U1). *Cost:* `word_ceiling` stays in wireframe YAML as unused metadata until U1 lands.
- **Rejected 2b (fold U1 into `#722`):** Touches `wireframe.ts`, `assemble-wireframes.ts`, and `ia-spine` Stages 6/8/9 fixtures across charts for zero behavior gain once T1 makes `word_ceiling` non-capping.

### Q3. Proof (`claim-rule`)
- Deterministic: rendered `inject-context.ts write-batch` + review/verify doc inspection confirming zero `serving_office`/`pest_town_facts` leaks and existing writing/review/verify test suites pass.
- Model (N1 grant, bounded 1 run + 1 retry): run `write-batch` on one synthetic 16-section service spec with low `word_ceiling` (e.g. 50) over multi-topic subjects, general-trade topics (biology/signs/entry points), and one unbacked business-claim topic; `check-writing-pages.ts` exits 0 and reviewer verifies no section cut to `word_ceiling`, trade knowledge written without a record, and unbacked business claim omitted + listed under Open.

## Fork 2: `forks/town-pages.md`

### Q1. Sibling place-page marker, owning stage, and writer rule
- **Pick 1a:** `write-content/scripts/carry-wireframe-briefs.ts` (which already reads `--page-plan` at `:99` and writes `inputs.page_brief` at `:70-75`) writes `inputs.page_brief.sibling_place: true` when the route's `page-plan.yaml` `page_role` is `geo_area` or `city_service` (plus future `#703` service-in-geo) and its wireframe stem holds 2+ routes (false/omitted otherwise). Writer rule (adapted T5 in `writer-brief.md` § 4) triggers solely on `inputs.page_brief.sibling_place: true`: lead with `inputs.primary_location`, `inputs.area_facts`, `inputs.reviews` (and office when present); swap-test shared material to <=2 concise sentences/section (+ `operator` topics) pointing to the parent page in `inputs.internal_links`, written fresh across a batch; 1-2 sentence sections valid; quote reviews only if assigned in `inputs.reviews` or naming the town. *Reason:* Honors Signpost 2a (code derives identity once from `page-plan.yaml`, never URL regex) and avoids Buffalo T5's broken `"route ends in primary_location"` heuristic (which misses `/locations/buffalo-ny/alden` vs `"Alden, NY"` and single-office sites). *Cost:* Small `carry-wireframe-briefs.ts` + `kit/contracts.md` update and deterministic Stage 8 `ia-spine.test.ts` rerun.
- **Rejected 1b (URL/field heuristic in `writer-brief.md`):** Fragile string matching on display labels vs slugs; violates Signpost 2a.
- **Rejected 1c (block on `place-pages` `#709/#710/#711`):** Inverts Signpost 1a chart order and stalls locked Decision 5 until chart 4.

### Q2. Dependency on `place-pages`
- **Pick 2a:** Land alone (no `blocked-by` on `place-pages`, same `#722` leaf or sibling leaf with `claim-rule`; depends on `#720` only if testing `inputs.reviews` together, otherwise `inputs.reviews` is referenced as used-when-present). Once `place-pages` lands `#709` (section sets), `#710` (`office`), `#711` (`tree_parent`), and `#719` (richer `area_facts`), the same `sibling_place` rule gains deeper per-town substance with zero rewrite. *Cost:* Until `#709`/`#719` land, sparse town pages are short and non-duplicate rather than deeply varied in structure (U7).

### Q3. Proof (`town-pages`, no similarity metric)
- Script test: `carry-wireframe-briefs.ts` unit test asserting `sibling_place: true` on `geo_area`/`city_service` in a multi-route stem and `false` on hub `/bed-bugs` or single-route stem.
- Model + recorded judgment (N1 grant, bundled with `claim-rule` run): write one synthetic sibling pair (`sibling_place: true`, same service stem, distinct towns/`area_facts`/`inputs.reviews`); `check-writing-pages.ts` exits 0; the **reviewing seat** reads both pages side by side against the swap test, checking own-town lead, concise fresh shared text, and zero invented local claims (drive time/job count/local staff), and records its pass/fail rationale in the leaf verification log.

## Evidence (2026-11-19)
- `operator`: `forks/seed-decision-722.md:15-30`, `INTAKE.md` `#722` pilot table (Jaccard 0.87 -> 0.09, rodents 674 -> 1,984 words).
- `better-than-training`: `write-content/scripts/carry-wireframe-briefs.ts:70-75,99`, `arch-create-ia/scripts/ia-plan.ts:81-108`, `write-content/libraries/writer-brief.md:21-46`, `write-content/subroutines/prep/extract-unit-specs.md:413`, `write-review-copy/subroutines/lanes/website.md:12,20,28-32`, `test-verify/subroutines/verify/content-writing-coverage.md:58-65`, `dev-build-astro/subroutines/phases/content-extraction.md:214`, Buffalo `git diff -- .claude/skills`.

## Pitfalls & removals
- **Review lane undoing `#722` (`website.md:28-32`):** Removed by landing adapted T9 in the same leaf + review-lane instruction check.
- **Dead Buffalo field names (`serving_office`, `pest_town_facts`):** Removed by Pick 1a field mapping + done-criterion grep checking zero occurrences in `.claude/skills/`.
- **Prep `client_rules` contradicting § 5 (T11 pattern):** Removed by checking `extract-unit-specs.md` emits no stricter claim-tracing rule than `writer-brief.md` § 5.
- **Template extraction halt on 1-2 sentence town sections (U8, `content-extraction.md:214` `SECTION_FIELD_EMPTY`):** Unremoved in this chart; file/record explicitly for design/build (`design-create-compositions` must not bind multi-item required props on optional/short town sections).
- **General trade advice reading as business practice (`INTAKE.md` `#722` Risks):** Removed by T2's explicit subject-vs-business phrasing rule + reviewer check in the bounded model run.

## Unasked questions
1. Should `inputs.page_brief.sibling_place` also carry `parent_route` (populated from `parent.route` now and `tree_parent` once `#711` lands) so writers never guess which `inputs.internal_links` entry is the parent hub?
2. Does `dev-build-astro/subroutines/phases/content-extraction.md:214` (`SECTION_FIELD_EMPTY`) require seeding a follow-up issue now so 1-2 sentence town sections (T5/T10) do not halt builds when templates bind list/item props?
