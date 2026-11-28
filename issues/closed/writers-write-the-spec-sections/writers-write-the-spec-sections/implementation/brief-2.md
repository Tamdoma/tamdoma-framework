# Brief 2: U2 shared kit and prep docs

## 1. Goal

Land plan D2, D6, D7, D8, D9 in the shared write-content docs. All paths below are under `.claude/skills/write-content/`.

## 2. Numbered acceptance criteria

1. `libraries/writer-brief.md` § 4 keeps its two existing sentences, then gains these three paragraphs verbatim (seed #721 D1 with seed #722 decision 2's clause; no `word_ceiling` text anywhere in § 4):

   > Write one section per `inputs.sections` id, in that order, and no other section. Open each with `<!-- section: {id} -->` on its own line, with the id exactly as the spec writes it. Each section does what its `sections.<id>.brief` says: it covers every `required_topics` entry as far as § 5 allows, resolves what `resolution_brief` names, and follows `heading_directive` when present. Write nothing on `inputs.page_brief.prohibited_topics` and no section named in `prohibited_sections`. A unit's page-type rules add constraints. They never add, drop, rename or reorder a section.
   >
   > The first section is the hero (`hero` or `hero-*`). It is the only section with a fixed form: the H1, which is `inputs.seo.h1` word for word, then the hook (the display line), the value proposition and the CTA line (the button label), as `kit/contracts.md` § Render-Ready Field Contract defines them. The hero brief decides what those lines say. A `hero-minimal` hero holds the H1 and only what its brief asks for, such as a date or a phone number.
   >
   > A spec that arrives with `status: failed` is failed: log `unit_id: <reason>` and write nothing.

2. § 5 gains, directly before the unchanged "**Area rows tie to the page topic (lock #724).**" paragraph, the area-row use rule (moved from four unit files, which U3 deletes):

   > **Area rows are used as recorded.** When the spec carries `inputs.area_facts`, local area content comes only from those rows: a `research` row's `statement` is used only within its `qualifications` (place and time), and a `folder` row's `text` is the owner's own words, used as written. Make no area claim beyond those rows.

3. § 7: the three bullets "One `<!-- section: id -->` marker per spec section, in spec order.", "Heading roles: one H1, …" and "The hero carries the hook display line, …" become one bullet "Section markers, the single H1 and the hero lines, per § 4." The bullet "Real links only: …" becomes "Real links only: place every `inputs.internal_links` entry, in the section its `section` names when it names one, linking to `href` when present, else `to_route`. Contact links (`tel:`, `mailto:`) come from the records." Other bullets unchanged.
4. `kit/contracts.md`:
   - G2: replace the "### Required Sections (All Pages)" and "### Section Markers" blocks (from that heading up to "### Heading Hierarchy") with one short "### Sections" block: sections follow `libraries/writer-brief.md` § 4 (one marker per `inputs.sections` id, in spec order), then the `<!-- METADATA -->` delimiter and `## Handoff Notes` (Completed, Decisions, Open). Keep the METADATA parser-contract note and the pointer to `/.claude/skills/_shared/constants/section-markers.json`. No example section ids (`hero`, `service-intro`, `faq`) remain in it. The "### Required Frontmatter Fields" block above stays byte-identical (its `page_type ... custom` line is pinned by `custom-page-registration.test.ts:51`).
   - In "### Section Structure Choice", delete the sentence "Canonical examples live in `kit/templates.md`." and reword the rest of that paragraph so it stands alone (keep "match the structure to the content, and keep every source block, price pairing, step order, link target, and image caption intact for extraction"). After this, `rg -n "templates\.md" kit/contracts.md` finds nothing.
   - G3: the legal-page block's required inputs add `seo.h1` and `sections` (prose list and YAML block). The "#### Legal Pages (All Scopes)" list gains first: the H1 (`inputs.seo.h1`) in the hero section and the legal text in the remaining `inputs.sections` sections.
   - Render-Ready "Hero display line" paragraph: add that a `hero-minimal` hero is exempt; it holds the H1 and only what its brief asks for, so a hook, value or CTA line missing there is absent by design and is not reported missing.
   - Leave every per-type `business.usps` line and the custom-page `offices` lines unchanged (they match `validate-handoff-schema.ts`).
5. `kit/quickref.md`: delete "## Unit Templates (Quick Reference)" to end of file (Service and Location Page Structure), and the `---` separator left dangling before it if any. The LOCAL/NATIONAL/ECOMMERCE SCOPE blocks stay (pinned by `custom-page-registration.test.ts:55`).
6. `kit/templates.md`: keep only the title, a header line that describes what is left (reusable structure examples, not unit skeletons), and "## Reusable Blocks" with its content. Delete Service/Location/Core Homepage Templates, "## Section Marker Reference", "## National Templates" and "## E-commerce Templates" with all subsections. The file still exists (`build-routes.test.ts:105`).
7. `SKILL.md` § Page Format: "See `kit/templates.md` for skeletons." becomes "See `kit/templates.md` for structure examples."; "- Required sections per page type" becomes "- One section per `inputs.sections` id, in spec order".
8. `subroutines/prep/extract-unit-specs.md`, "**Office phones (all scopes):**" paragraph only: "write `inputs.offices` on every `custom-page` unit" becomes "write `inputs.offices` on every `custom-page` and `core-contact` unit". One instruction, no copy elsewhere. The team-record paragraph above it and the Step 2.6b "Allowed writer-owned fields remain unflagged" line stay byte-identical.

## 3. Read-first list

- The design: `/home/ivan/Work/infra/tamdoma/framework/issues/open/writers-write-the-spec-sections/writers-write-the-spec-sections/design.md` (seed #721 D1, D3, D5, D6; G2, G3; corrections).
- The files above. `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `libraries/writer-brief.md`, `kit/contracts.md`, `kit/quickref.md`, `kit/templates.md`, `SKILL.md`, the one paragraph in `subroutines/prep/extract-unit-specs.md`. Nothing under `subroutines/units/` (U3, U4 own those).
- Prerequisites: test commit on the lane. No shared test resource.
- Worktree created at: 710c1323ff394ca286a4f705a4e010ea9bd00973.

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture or recording: tests are locked; a red planned test is a mismatch returned to A.
- Do not touch the lock #724 paragraph, the custom-page/usps contract lines, or any other part of extract-unit-specs.md: other leaves own them, and tests pin neighbouring lines.
- Do not add a new file, script or check: the design rejects them (writer-brief is already injected everywhere).
- Do not edit unit files: other workers own them in the same wave.
- Never run any `git stash` subcommand (shared across worktrees). Set work aside as a WIP commit, then `git reset --soft <creation commit>` and make one unit commit before returning.
- Reasons and exceptions restated: tests locked (no worker exception); neighbouring text is owned elsewhere or pinned (exception: a revised brief from A); no new machinery by design decision; disjoint ownership in the wave; shared stash.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit writer-brief.md (criteria 1-3), contracts.md (4), quickref.md (5), templates.md (6), SKILL.md (7), extract-unit-specs.md (8).
3. Run section 7 commands.
4. Commit once: `docs(write-content): section rule in writer-brief, kit skeletons removed`. No co-author line.

Advisory size: 6 files, under 24 turns.

## 7. Commands

- `akrogon run-check --name u2-doc-pins -- bun test ./.claude/hooks/tests/custom-page-registration.test.ts ./.claude/hooks/tests/build-routes.test.ts ./.claude/hooks/tests/website-writer-context.test.ts ./.claude/hooks/tests/blueprint-team-record.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/context-paging-walk.test.ts ./.claude/hooks/tests/review-phase-placement.test.ts`
- `akrogon run-check --name u2-templates-pointer -- rg -n "templates\.md" .claude/skills/write-content/kit/contracts.md` (pass = exit 1, no match)

## 8. Done-when, evidence and report

The test command exits 0 and the rg command exits 1; cite each `check <label>: <exit> <path>` line. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
