# Brief 3: U3 local and core unit files

## 1. Goal

Apply plan D3, D4, D5 to eight unit files: service-page, location-page, core-homepage, core-about, core-contact, core-pricing, legal-page, custom-page.

## 2. Numbered acceptance criteria

1. Every owned file follows the unit-file rules below.
2. Per-file constraints kept under "Write the Page", and display-label/constraint required fields:
   - service-page: required adds `inputs.primary_service`, `inputs.primary_location`. No other constraint. (`seo.h1` and `page_brief` become required.)
   - location-page: required adds `inputs.primary_location` and the `location_details` fields the contracts block marks required for the location's address/identity. Keep the `inputs.area_facts` Input line.
   - core-homepage: no type constraint beyond the common fields. Its Step 2 "one section per id … at most `word_ceiling` words" text is replaced by the single step.
   - core-about: common fields only.
   - core-pricing: required adds its display/constraint fields per `kit/contracts.md` National block; pricing tiers become used-when-present.
   - core-contact (plan D5): Input replaces `inputs.phone` with "`inputs.offices` (optional): `[{label, phone}]` office phones, present only when prep found `facts/gbp-profiles.yaml`". Under Write the Page keep exactly one constraint: "Phone numbers come from `inputs.offices`, and email, address and hours from `inputs.email`, `inputs.address` and `inputs.hours`, copied as written and used when present. Write each `phone` with its `label` when present. When none of these is present, write no contact detail and invent none." Do not add `inputs.conversion`.
   - legal-page: required adds `inputs.business_address`, `inputs.contact_email`, `inputs.effective_date`. Replace Steps 2a/2b/3 with: "### Step 2: Write the Page" (the single step text) followed by these constraints: the hero holds the H1 (`inputs.seo.h1`) and only what its brief asks for, such as the effective date; the legal text goes in the remaining spec sections, in order. When `inputs.legal_source` is present, its text is copied unchanged into those sections in order, no rewording and no business insertions. When it is absent, write standard legal content for `unit_id` (privacy: data collection, usage, third parties, contact; terms: service terms, limitations, governing law; disclaimer: general disclaimer, liability limitations), where a section brief's topics win over that list. Business name, contact information and effective date come from the spec. Governing law and jurisdiction: keep the existing `inputs.privacy_context` rules verbatim, and `inputs.privacy_context` is the record a brief names. Keep the `status: failed` rule in Step 1.
   - custom-page: required adds `inputs.page_title`, `inputs.has_child_pages`. Its Step 4 becomes the single step. Keep the child-page rule ("When `inputs.has_child_pages` is true, framing copy may say … composition owns child listings."), add "A section whose brief asks for a line or link per child page gets framing copy only. Composition renders that list from the IA.", and keep the whole **Status pages.** block, except its precedence clause now reads: the hero rules below take precedence over the hero form in `libraries/writer-brief.md` § 4 and the missing-line rule in `kit/contracts.md` § Render-Ready Field Contract. Delete Step 5 "Add Internal Links" (covered by the single step). Keep the `inputs.offices` Input line.
3. The section 7 commands pass.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/writers-write-the-spec-sections/writers-write-the-spec-sections/design.md` (seed #721 D4, D7; correction 2026-11-19 point 1; correction 2026-11-24 custom-page bullet).
- `.claude/skills/write-content/kit/contracts.md` § Required Unit Spec Fields (per-type required fields) and § Render-Ready Field Contract.
- Pattern already close to the target: `subroutines/units/custom-page.md` Step 4.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: the eight files above. U2 edits writer-brief/contracts in parallel; refer to them by section name (`libraries/writer-brief.md` § 4, § 7; `kit/contracts.md` § Render-Ready Field Contract), never by line.
- Prerequisites: test commit on the lane. No shared test resource.
- Worktree created at: 710c1323ff394ca286a4f705a4e010ea9bd00973.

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

- `akrogon run-check --name u3-unit-pins -- bun test ./.claude/hooks/tests/research-route.test.ts ./.claude/hooks/tests/custom-page-registration.test.ts ./.claude/hooks/tests/parallel-execution-mandate.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/context-paging-walk.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/page-identity.test.ts ./.claude/hooks/tests/slot-render.test.ts`
- `akrogon run-check --name u3-section-literals -- rg -n "<!-- section: |Render-ready interpolation rule|Display-line mapping|templates\.md|Minimum [0-9]" .claude/skills/write-content/subroutines/units/{service-page,location-page,core-homepage,core-about,core-contact,core-pricing,legal-page,custom-page}.md` (pass = exit 1, no match)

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
4. Commit once: `docs(write-content): local and core units write the spec sections`. No co-author line.

Advisory size: 8 files, under 32 turns.
