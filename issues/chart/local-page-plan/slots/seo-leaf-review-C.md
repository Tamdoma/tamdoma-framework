# Leaf review: seo-targets-ia-keyword (slot C, 2026-11-24)

Checked against framework HEAD `587e44bbcc` and all open leaves under `issues/open/`. Disagreements only:

## 1. Named surfaces and missing copies

1. **Stale deletion ranges in Seed #707 item 1 (`design.md`) hit `### H1 (P4)` pointers and `custom-page` outcome-page rules merged since 2026-11-19.**
   - **Evidence**: `design.md` cites deleting `meta-tag-generation.md:144-151,173-177`, `national-meta-tag-generation.md:146-153,177-179,203`, and `ecommerce-meta-tag-generation.md:146-153,178-180,207`. On HEAD:
     - Commit `373b2c3d55` (2026-11-24) already moved the H1 family rule to `.claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md` (`Mapping Guidelines`) and reduced `### H1 (P4)` in all three subroutines (`meta-tag-generation.md` `### H1 (P4)`, `national-meta-tag-generation.md` `### H1 (P4)`, `ecommerce-meta-tag-generation.md` `### H1 (P4)`) to one-line pointers to `on-page-elements-guide.md`. Those second ranges are H1 pointers, not title tag copies.
     - Commit `992da587b4` (2026-11-19) added outcome-reporting page rules (`form confirmation, form error, 404, unsubscribe`) at `meta-tag-generation.md` `### Title Tag Generation (P2)` (last bullet) and `### H1 (P4)` (second sentence); neither rule exists in `on-page-elements-guide.md`.
   - **Consequence**: Deleting the cited ranges verbatim drops the `### H1 (P4)` step pointers from all three subroutines and deletes the `custom-page` outcome-page title and H1 rules.

2. **Missing copies of the title tag rule, `|` separator, 60-character title cap, `evidence.read.query`, and `check-seo-plan.ts` fault codes.**
   - **Evidence**:
     - `.claude/skills/test-audit-technical-seo/kit/meta-mapping-template.md` (`## Summary` rows `Title too long (>60 chars)` / `Title too short (<30 chars)` and `## Title Tag Guidelines Used`, verbatim copy of the old title tag rule and `(| or -)` separator) — missing from Owned surfaces.
     - `.claude/skills/test-audit-deliverable/libraries/rules/testing.md` (`## When target_skill = test-audit-technical-seo` -> `### Planning Mode: Length Guidance Met`: `Titles 50-60 chars, descriptions 150-160 chars`, `Severity: High`) — missing from Owned surfaces.
     - `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` (`page-title` triage rows referencing `libraries/on-page-elements-guide.md` Title Tags "Character Limits" under-30 / over-60 bounds) — missing from Owned surfaces.
     - `.claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md` (`## Page-by-Page Mapping`, both `**Target Keyword**` rows still read `[page brief evidence.read.query, or -]`; file is owned, but `design.md` only cites deleting `## Title Tag Guidelines Applied`).
     - `.claude/skills/test-audit-technical-seo/SKILL.md` (`## Final Verification`, enumerates the exact `check-seo-plan.ts` fault codes for the planning repair loop) — missing from Owned surfaces.
   - **Consequence**: Built as written, `kit/meta-mapping-template.md` keeps an active duplicate of the old title rule, `|` separator, and 60-char failure; `test-audit-deliverable` audits of planning output fail valid >60-char titles at `High` severity; `spider-findings-triage.md` cites a removed "Character Limits" section; `kit/planning-meta-mapping-template.md` tells the model to fill `Target Keyword` from `evidence.read.query` in contradiction to P1; and `SKILL.md` omits the new Item 6 fault code(s) from the planning repair loop.

3. **Unowned `test-verify` scripts enforcing the 60-character title tag failure, and incomplete edit locations in `meta-content-coverage.md`.**
   - **Evidence**:
     - `.claude/skills/test-verify/scripts/verify-spec-contracts.ts` (`checkMetaContentCoverageSpec`) runs `specRequires(spec, failures, 'title cap', '60 characters')` on `meta-content-coverage.md` and enforces 1:1 parity between FAIL codes and Repairs mapping rows (exercised by `.claude/skills/test-verify/test/spec-contracts.test.ts` `meta-content-coverage spec contract` and `runAll`).
     - `.claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts` (`assertPresence` pushes `META_TITLE_OVERCAP` for `record.title.length > 60`, and a test case expects `META_TITLE_OVERCAP:/services/foo/:84`, exercised by `.claude/skills/test-verify/test/meta-discovery-runner.test.ts`).
     - `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` holds the 60-char failure in three places (`Cross-reference` step 4, `FAIL threshold` `META_TITLE_OVERCAP`, and `Repairs mapping` row `META_TITLE_OVERCAP`), whereas `design.md` cites only step 4 (`:74`).
   - **Consequence**: Removing the 60-char title failure from `meta-content-coverage.md` breaks `spec-contracts.test.ts` unless `verify-spec-contracts.ts` is owned and updated; removing only step 4 leaves `META_TITLE_OVERCAP` active in `FAIL threshold`, `Repairs mapping`, and `test-meta-content-coverage-cases.ts`; removing `FAIL threshold` without `Repairs mapping` (or vice versa) also fails `checkMetaContentCoverageSpec`.

4. **Unmentioned test broken by P1 `evidence.read.query` removal (criterion 3).**
   - **Evidence**: `.claude/hooks/tests/keyword-intent.test.ts` (`criterion 3: e-commerce meta planning takes the read query as its keyword and drops the old formats`) reads `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-meta-tag-generation.md` and asserts `expect(md.includes('evidence.read.query'), ...).toBe(true)`.
   - **Consequence**: Switching P1 from `page_brief.evidence.read.query` to the page plan entry's `keyword` immediately fails `keyword-intent.test.ts`.

5. **Unmentioned `schema-spine.test.ts` conflict with Item 6 in `check-seo-plan.ts` (criterion 1).**
   - **Evidence**: `.claude/hooks/tests/schema-spine.test.ts` (`stages 1-3: producer recordings made from the page plan and wireframes`) invokes `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts` on all three recorded `schema-spine` outputs (`producer-local`, `producer-national`, `producer-ecommerce`) against `.claude/hooks/tests/fixtures/schema-spine/family/plan/{local,national,ecommerce}/page-plan.yaml` and asserts exit 0. All three `page-plan.yaml` files are unstamped (routes carry no `keyword` key), and `check-seo-plan.ts` (`check`) currently loads `--plan` with `readPagePlan` (optional `keyword`), not `readStampedPlan`. Even if those three `page-plan.yaml` files were stamped from `schema-spine/family/ia/{local,national,ecommerce}.md`, all three recorded `schema-spine` `meta-mapping.md` files have `primary_keyword: "-"` on every route (and ecommerce `/` title `"Hiking Packs & Field Gear | Spine Outfitters"` misses `"outdoor"` from `"outdoor gear"`), and `schema-spine` has no re-record grant in `readiness.yaml`.
   - **Consequence**: If `check-seo-plan.ts` switches to `readStampedPlan` or fails loud on missing `entry.keyword` (per `page-identity.md` point 5 copied into `design.md`), all three `schema-spine.test.ts` producer tests fail exit 2 (`PAGE_PLAN_UNSTAMPED`). If `check-seo-plan.ts` instead skips routes where `entry.keyword === undefined`, `design.md` needs to state that exception explicitly so the implementer does not hit a contradiction with `page-identity.md` point 5.

## 2. Owned surfaces, re-record order, and later stage replays

1. **Missing owned surface for stage 5 $0 rebuild: `.claude/skills/arch-create-wireframe/data/wireframe-defaults.json`.**
   - **Evidence**: `design.md` Re-record order step 2 instructs rebuilding `the thin_min_usable_page1 source`, which lives in `.claude/skills/arch-create-wireframe/data/wireframe-defaults.json` (`thin_min_usable_page1.source`) and is asserted against `evidence/buffalo/digests.yaml` by `[we-c5]` in `.claude/hooks/tests/ia-spine.test.ts`. `wireframe-defaults.json` is omitted from `design.md` Owned surfaces.
   - **Consequence**: If the re-recorded Buffalo IA marks change usable page-1 counts on any of the 11 Buffalo reads (even when `parse-list.yaml` is unchanged), `[we-c5]` fails unless `wireframe-defaults.json` is updated outside the listed owned surfaces.

2. **Existing stage 4 test goes red after Buffalo IA re-record + `market-region-pick`: `[ia-c2]` in `.claude/hooks/tests/ia-spine.test.ts`.**
   - **Evidence**: `[ia-c2]` (`ia-spine.test.ts`) asserts `expect(rows.find((row: TreeRow) => routeKey(row.route) === '/')!.keyword).toBe(phrases.homepage.term)`. After blocker `market-region-pick` lands, Buffalo `phrases.yaml` keeps `homepage.term: "pest control"` while `market_regions[0]` (`Western New York`, `covers_all: true`) makes `plan-pages.ts` print the `/` cell as `"pest control western new york"`. Criterion 4 requires the re-recorded Buffalo IA to follow Keyword Cells.
   - **Consequence**: `[ia-c2]` fails on the fresh Buffalo IA recording (`"pest control western new york"` !== `"pest control"`). `design.md` flags only cockroach-route pins and omits `[ia-c2]`.

3. **Other later-stage replays**: none beyond the above. (`geo-pages-own-stem` already removed `borrows` and `plan-units-before/buffalo*`, leaving only `national` and `ecommerce` in `plan-units-before`; `evidence/{national,ecommerce}/scope.yaml` already carry stamped `keyword` fields for the stage 7 national/ecommerce captures; stages 8 and 9 are `$0` script replays over stage 6 and stage 7 outputs.)

## 3. Test-file/assertion/count naming, DataForSEO calls, and writes under `issues/`

none.

## 4. Overlap with other open leaves under `issues/open/`

none beyond the already-declared `blocked-by: market-region-pick` (`issues/open/market-region-pick/market-region-pick/`). Every other open leaf under `issues/open/` touches disjoint recordings and surfaces (`issues/open/page-data-by-script/page-data-spine-rerecord/` re-records `composition-spine` stage 10 only and touches `test-verify/scripts/check-writing-pages.ts`, not `ia-spine`, `test-audit-technical-seo`, or `meta-plan-summary.js` / `meta-content-coverage.md`).
