# Slot B: leaf review, seo-targets-ia-keyword (2026-11-24)

Framework HEAD 587e44bbcc. Evidence is live code, the fixture README and one free run of `bun test ./.claude/hooks/tests/ia-spine.test.ts` (182 pass, 0 fail). No paid call and no repo write besides this file. Paths are under `.claude/` unless they start with `issues/`.

Eight disagreements. D1 to D4 answer question 1, D5 to D8 answer question 2. Questions 3 and 4: none.

## Question 1: named surfaces and missing copies

Every named surface exists and holds what the draft says. The disagreements are copies the owned surfaces do not list.

### D1. The title tag length rule stays in seven places outside the owned surfaces

- Evidence, rules applied to the planning output:
  - `skills/test-audit-deliverable/libraries/rules/testing.md`, "Planning Mode: Length Guidance Met": "Titles 50-60 chars", severity High.
  - `skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md`, "Planning Mode Checks" ("Title lengths are 50-60 characters") and "Planning Mode" good output ("Lengths are within optimal ranges (50-60 / 150-160)").
  - `workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, the SEO planning "Generates" list: "Title tags for all pages (50-60 characters ...)".
- Evidence, rules applied to a live site:
  - `skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`, the two `page-title` rows. They raise a warning over 60 and cite the guide's Title Tags "Character Limits" section by name.
  - `skills/test-audit-technical-seo/kit/meta-mapping-template.md`, issue table: "Title too long (>60 chars)".
  - `skills/test-audit-technical-seo/libraries/severity-classification.md`: "Title too long, Medium".
  - `skills/_shared/libraries/r1-r7-execution-method.md`, On-Page Elements: "50–60 chars".
- Consequence: the brief says the failure "is removed everywhere". Built as written, the deliverable audit still fails a planning meta-mapping whose title tags run past 60 at severity High, and the planning phase checklist still tells the model 50-60. The triage rows cite a guide section that criterion 2 removes.

### D2. Title tag rule and separator copies outside the owned surfaces

- Evidence:
  - `skills/test-audit-technical-seo/kit/meta-mapping-template.md`, "Title Tag Guidelines Used": the same rule sentence as the planning template, plus "separator (| or -)". The lock names only `kit/planning-meta-mapping-template.md`.
  - `skills/arch-create-ia/libraries/product-page-guide.md`, "Title Tag Formula": `[Product Name] - [Key Attribute] | [Brand/Store Name]` with two piped examples. `ecommerce-ia-guide.md` holds a second title tag formula row.
  - `skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md`: "Each subroutine contains the full title format tables". This is false once the copies are deleted.
- Consequence: lock item 0 bans `|` in every template that shows a title tag example, and item 1 wants one rule. Both stay broken in these files. Editing the two `arch-create-ia` libraries also trips the README stage 4 trigger ("`arch-create-ia` ... libraries") for the e-commerce case and for `fixtures/keyword-intent`. The planned exception sentence covers only local-route rule changes and stamped fields, so it does not cover that edit.
- Seen, not traced: the build kits join page title and site name with a pipe (`skills/dev-build-astro/kit/pattern-layout-template.astro` `fullTitle`, `skills/dev-build-emdash/scripts/build-seed.ts` `titleSeparator`). I did not check whether a built site keeps that suffix on a planned title tag.

### D3. `test-audit-technical-seo/SKILL.md` holds the fault code list and is not owned

- Evidence: the planning gate paragraph after the `check-seo-plan.ts` command lists every fault code by name (`SEO_PLAN_PAGE_MISSING` ... `SEO_PLAN_FAQPAGE`). `check-seo-plan.ts` has one title check today (`SEO_PLAN_TITLE_MISSING`).
- Consequence: the item 6 check needs a new fault code. The repair loop reads the code list in SKILL.md, and the leaf cannot add the code there.

### D4. "Their tests" must include a script that is not a test file

- Evidence: `skills/test-verify/scripts/verify-spec-contracts.ts` calls `specRequires(spec, failures, 'title cap', '60 characters')` on `meta-content-coverage.md`. It runs as `test:verify-spec-contracts`.
- Consequence: removing the 60-character step from `meta-content-coverage.md` turns that script red. An implementer who reads "their tests" as test files does not own the fix. `test-meta-content-coverage-cases.ts` and `test/meta-content-coverage.test.ts` pin the same cap and are plainly tests.

## Question 2: done-criteria and re-record order

### D5. Tests outside the ia-spine suite read the re-recorded Buffalo plan

- Evidence: `skills/test-audit-live-site/test/plan-audit.test.ts`, test "one row per page-plan route and per unplanned sitemap URL ...", reads `ia/buffalo/run/page-plan.yaml` and asserts `home.keyword` is `'pest control'`. It also pins ten routes and the keyword of `/bed-bugs/buffalo-ny`. `evidence-run.ts`, `evidence-records.test.ts` and `live-site-audit-e2e.test.ts` in the same folder read the same file. `hooks/tests/page-identity.test.ts` pins Buffalo plan routes and the cockroach routes missing from `scope-first.yaml`.
- Consequence: market-region-pick criterion 6 makes the `/` cell "homepage term + region", so the fresh plan holds `keyword: pest control western new york` and `plan-audit.test.ts` goes red for certain. The other pins go red if the fresh routes differ. Criterion 5 requires only the ia-spine suite, and these files are not owned. The leaf can meet every criterion and still fail `test:audit-live-site` at merge verify.

### D6. One ia-spine test asserts the old `/` cell rule

- Evidence: `hooks/tests/ia-spine.test.ts` `[ia-c2]` ends with `rows.find('/').keyword` equal to `phrases.homepage.term`. market-region-pick leaves it green because it does not re-record stage 4.
- Consequence: it goes red at this leaf's Buffalo re-record. The fix is a rule change in the assertion (term plus first market region when `covers_all`). The draft's only test rule is "tests pinned to the cockroach routes follow the fresh routes", which does not cover it.

### D7. Two stage 4 recordings stay stale with no exception and no grant

- Evidence: README "Stage 4" lists `ia/titles/` as a recording under the same triggers (`capture-ia.ts --case titles`). `fixtures/keyword-intent/README.md` "Re-record trigger" names any `arch-create-ia` change (`capture-ia.ts --keyword-intent`). Both were last recorded on 2026-11-17. `arch-create-ia` changed on 2026-11-19 and 2026-11-22 and changes again in market-region-pick.
- Consequence: the planned exception sentence names national and e-commerce only, and the grant names neither capture. The charting record says this leaf removes the stale state of stage 4. It does not for these two, and the criterion 6 report has no rule to call them still valid.

### D8. The `thin_min_usable_page1` source is a skill data file outside the owned surfaces

- Evidence: `skills/arch-create-wireframe/data/wireframe-defaults.json`, `thin_min_usable_page1.source`, lists the Buffalo usable page-1 count per read. `ia-spine.test.ts` `[we-c5]` asserts it holds every recorded count.
- Consequence: re-record step 2 edits this file when the Buffalo `reads.yaml` counts change. It is not an ia-spine recording, so the owned surfaces do not cover the edit.

### Later stage replays that go red

- Stage 7 national goes red under the item 6 check on today's recording: `/solutions/payroll-processing` has Primary Keyword "payroll services for small business" and plan keyword "payroll processing services". The planned stage 7 re-record fixes it. This confirms the order, and is no disagreement.
- Stage 8 and 9 hold no recordings and have no capture (`stages.json`, README "Stage 9"). A red test there is a pin on stage 6 or 7 output. The stage 8 and 9 stop can only fire on a stale stage 2 or 3 input, which this leaf does not change.
- Otherwise the order is complete. Stage 6 flags are in README "Stage 6" (`--case buffalo --evidence-root <dir>` under `akrogon run-check`).

## Question 3: test names, paid calls, writes under `issues/`

None. No criterion names a test file, an assertion or a test count. The draft makes no DataForSEO call and writes nothing under `issues/`.

## Question 4: other open leaves

None. Besides market-region-pick, no leaf under `issues/open/` changes these recordings or surfaces. page-data-by-script re-records the composition spine and edits `test-verify/scripts/check-writing-pages.ts`, which this leaf does not own. consumer-tooling, satellite-spend-shown and walk-stop-truth touch none of them.
