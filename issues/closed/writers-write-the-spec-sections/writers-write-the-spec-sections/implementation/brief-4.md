# Brief 4: U4 national and ecommerce unit files

## 1. Goal

Apply plan D3, D4 to nine unit files: solution-page, industry-page, resource-page, case-study-page, product-page, category-page, buying-guide, comparison-page, commerce-functional.

## 2. Numbered acceptance criteria

1. Every owned file follows the unit-file rules below.
2. Per-file constraints kept under "Write the Page", and display-label/constraint required fields (from `kit/contracts.md` § Render-Ready Field Contract's display-field list and the per-type blocks):
   - solution-page: `solution_name`. industry-page: `industry_name` (and `solution_name` if the contracts block requires it). resource-page: `resource_topic`. case-study-page: `customer_name`, `customer_industry`. buying-guide: `guide_topic`. comparison-page: `comparison_category` and the compared items the contracts block requires. category-page: `category_name`. No other constraint for these.
   - product-page: required `product_name`, `purchase_facts` (and `product_category` if the block requires it). Keep the purchase-fact rule (today near line 248) and the variant canonical rule (today near lines 313-316) verbatim under Write the Page. Delete the developer-guidance blocks (today near 266-278 and 319-329).
   - category-page: delete the developer-guidance block (today near 218-242).
   - commerce-functional: required adds `inputs.page_function`. Keep one constraint: cover the `inputs.page_function` items listed in `kit/contracts.md` § Commerce Functional Pages inside the spec's sections; they add no section.
3. The section 7 commands pass.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/writers-write-the-spec-sections/writers-write-the-spec-sections/design.md` (seed #721 D4, D7).
- `.claude/skills/write-content/kit/contracts.md` § Required Unit Spec Fields (National and Ecommerce blocks), § Render-Ready Field Contract, § Commerce Functional Pages.
- Pattern close to the target: `subroutines/units/custom-page.md` Step 4.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: the nine files above. Refer to writer-brief and contracts by section name, never by line.
- Prerequisites: test commit on the lane (wave 2: starts from the lane after wave 1). No shared test resource.
- Worktree created at: 3c015e80fa870aac6bd2af0d2763aefef16507c4.

## Unit-file rules (seed #721 D4, D7; plan D3, D4)

Apply to every owned file under `.claude/skills/write-content/subroutines/units/`. Do not change any file's YAML frontmatter (tests read its `inputs`).

1. Replace every hero, section and link writing step ("Write Hero Section", "Write <X> Section", "Write Sections", "Add Internal Links" and similar) with one step, numbered where the first removed step was:

   > ### Step N: Write the Page
   >
   > Write the hero and every other section per `libraries/writer-brief.md` § 4, from `inputs.sections` and the section briefs, placing `inputs.internal_links` per § 7. This file adds no section and no heading.

   Under that step keep only the page-type constraints this brief lists for the file. Surviving steps (load and validate, manifest, voice sources, metadata delimiter, Handoff Notes, validate, write, manifest complete) keep their text and numbers.
2. Delete: fixed section lists and heading templates (markdown skeleton blocks with `<!-- section: … -->`, `# [..]`, `## [..]`); shape hints and topic prompts; minimum counts (links, metrics, picks, FAQs, testimonials and similar); every "**Render-ready interpolation rule:**" and "**Display-line mapping:**" paragraph (`kit/contracts.md` § Render-Ready Field Contract states them once); developer-guidance blocks in page bodies; the area-facts use paragraph ("When the spec carries `inputs.area_facts`, local area content comes only from those rows …" and location-page's "**Area rows:** …" and its "[Area facts … per writer-brief § 5]" placeholder; the rule now lives in writer-brief § 5); the `kit/templates.md` line under "From Kit".
3. Required inputs (the Input list and the "Required fields check" YAML): require only the common fields `inputs.seo.title`, `inputs.seo.h1`, `inputs.business.name`, `inputs.voice`, `inputs.sections`, `sections.<id>.brief`, `inputs.page_brief`, `inputs.internal_links`, plus the type's display-label or constraint fields named in this brief. Every other listed field that fed a removed section (`business.usps`, `team.people`, `location_details.services`, `features`, `pricing_tiers`, `seo.description`, `seo.keywords` and similar) stays listed but marked "(used when present)" and leaves the required YAML.
4. Validation / checklists: keep or add "H1 equals `inputs.seo.h1` verbatim" and "One section per `inputs.sections` id, in order". Remove checklist items that check a deleted section or count.
5. No sentence anywhere in the file names a fixed section id (`hero`, `service-intro`, `faq`, …) as something the writer must write, and no `<!-- section: … -->` literal remains.
6. Keep any rule about the truth or source of a fact (canonical field, verbatim source, record-only values) when this brief lists it. A non-structural rule this brief does not list is removed and named in your report under Known limitations, with its old text in one line.

Pinned text (do not break): location-page keeps its Input line "`inputs.area_facts`: Area rows for this location's places, from prep Step 5b (optional)" (`research-route.test.ts:78`). 17 unit files stay (`parallel-execution-mandate.test.ts`).

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture, recording or file outside your owned list: tests are locked and other workers own the rest of the wave. A red planned test is a mismatch returned to A with evidence.
- Do not add a shared file, script, check or copied rule: the design states the section rule once in writer-brief § 4 and rejects copies (17 copies is how they drifted).
- Do not change YAML frontmatter: `validate-handoff-schema.test.ts` and `custom-page-registration.test.ts` read it.
- Never run any `git stash` subcommand (shared across worktrees). Set work aside as a WIP commit, then `git reset --soft <creation commit>` and make one unit commit before returning.
- Reasons and exceptions restated: tests locked (no worker exception, return a mismatch); one rule, no copies, by design decision (exception: a revised brief from A); frontmatter read by tests; shared stash.

## 7. Commands

- `akrogon run-check --name u4-unit-pins -- bun test ./.claude/hooks/tests/research-route.test.ts ./.claude/hooks/tests/custom-page-registration.test.ts ./.claude/hooks/tests/parallel-execution-mandate.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/context-paging-walk.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/page-identity.test.ts ./.claude/hooks/tests/slot-render.test.ts`
- `akrogon run-check --name u4-section-literals -- rg -n "<!-- section: |Render-ready interpolation rule|Display-line mapping|templates\.md|Minimum [0-9]" .claude/skills/write-content/subroutines/units/{solution-page,industry-page,resource-page,case-study-page,product-page,category-page,buying-guide,comparison-page,commerce-functional}.md` (pass = exit 1, no match)

## 8. Done-when, evidence and report

The test command exits 0 and the rg command exits 1; cite each `check <label>: <exit> <path>` line. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <removed non-structural rules, or none known>
Unverified criteria: <criterion and why, or none>

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit each file in the listed order, applying the rules and its constraints.
3. Run section 7 commands; fix until green.
4. Commit once: `docs(write-content): national and ecommerce units write the spec sections`. No co-author line.

Advisory size: 9 files, under 36 turns.
