# Worker brief 4 — page-kind docs + prep/quickref instruction edits

Worktree: `/home/ivan/.akrogon/worktrees/framework/editorial-direction-u4`
Unit: U3 (plan decision D6; criterion C4)

## 1. Goal

Every page-kind instruction drops part-order, mandatory glossary, closing
heading and sitemap-presentation-order prescriptions while keeping required
coverage, and each gains the direction/voice inputs. prep.md gains the
editorial-direction step before prepare-briefs.

## 2. Acceptance criteria

`bun test ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts` passes end to end. Read every assertion in that file — it is the contract. Summary:

- Every `page-kind-*.md`: no `/use this part order/i`, `/output structure/i`, `/exist in order/i`, `/present in order/i`, `/sitemap order/i` text; keeps `required_sections`, `dilutor_link_count`, `[[BODY_LINK_HOST]]` (where they exist today).
- `topic_hub`/`topic_cluster`: still bind children to the brief (text matches `/the brief'?s? \`?children\[\]\`?/`), no sitemap order.
- `topic_hub`: no mandated `the glossary` text.
- `home`/`about`: keep `site_reason`, forbid the self-descriptive opening (file states the writer never opens with the site describing itself).
- `prep.md`: names `editorial-direction.json`, `check-editorial-direction.ts`, read-only context for unaffected peers, and the direction schema keys (`Object.keys(DIRECTION_SCHEMA.properties)` = `_schema_version`, `site_id`, `reader_purpose`, `required_facts`, `section_intents` — prep.md names `reader_purpose`, `required_facts`, `section_intents`).
- `quickref.md` (kit): Writing-brief section names `direction`, `tone_of_voice`, `temperament`, `writing_instructions`, `voice_seed`.
- Every page-kind file splices `direction.` (e.g. `direction.section_intents` — check the test's exact regex) and every `PART_LABELS[kind]` label still appears as `` `label` `` backtick text.

## 3. Read-first

- `.claude/skills/write-satellite-content/test/direction-instructions.test.ts` — read it fully first; its regexes are the literal contract.
- `.claude/skills/write-satellite-content/scripts/page-kind-parts.ts` — `PART_LABELS` (the labels each file must keep verbatim).
- `.claude/skills/write-satellite-content/scripts/editorial-direction.ts` — `DIRECTION_SCHEMA.properties` keys the docs name.
- The 15 `subroutines/targeted/page-kind-*.md`, `subroutines/phases/prep.md`, `kit/quickref.md`, `subroutines/targeted/repair-paragraphs.md`.
- `.claude/skills/write-satellite-batch/SKILL.md` and `.claude/skills/write-satellite-content/SKILL.md` — name direction/voice only where they already describe brief contents (check the agreement test for whether it asserts on them; if not asserted, leave them alone).

## 4. Change list

- 15 `page-kind-*.md`: remove `Output structure` numbered-order blocks, `Use this part order`, validation `in order`/`present in order`, `sitemap order`, mandatory `the glossary`; keep `required_sections`/`optional_sections` backtick lists verbatim (labels must still appear), `body_link_host`, `dilutor_link_count`, sentinel rules, supplied-fact limits, child coverage, attribution, client-link placement. Add an Inputs line naming `direction.section_intents` (ordered intents for this kind steer the section plan; labels name coverage duties, never headings) and the precedence: direction → editorial_identity → voice fields.
- `home`/`about`: replace fixed first-part with opening in the site's voice on what the reader came for; use `site_reason`'s meaning, never open with the site describing itself.
- `topic_hub`/`topic_cluster`: children list keeps "link every child exactly once" from the brief's `children[]`; drop sitemap order; children differ through supplied facts only.
- `prep.md`: add the direction step before `prepare-briefs.ts` — write `<site>/04-content/editorial-direction.json` per affected site (schema keys: `site_id`, `reader_purpose`, `required_facts`, `section_intents` mapping each used kind to an ordered intent list), with unaffected peers' existing directions/briefs read-only context, then run `check-editorial-direction.ts` and fix until clean.
- `quickref.md`: the Writing-brief block names `direction`, `tone_of_voice`, `temperament`, `writing_instructions`, `voice_seed` and the precedence line.
- `repair-paragraphs.md`: add `part_label_heading` item resolution (rename the heading to reader-facing text; never reuse an internal part label) and a line that repair prose follows the brief's direction and voice fields.

Owned paths: the 15 page-kind files, `prep.md`, `quickref.md`,
`repair-paragraphs.md`, `batch/SKILL.md`, `SKILL.md` (only if the test or
stale content requires). No code files, no test files.

## 5. Do-not

- Do not write or edit any test. `direction-instructions.test.ts` is committed and is the contract; a wrong or red test returns a mismatch.
- Do not edit scripts (`page-kind-parts.ts`, `editorial-direction.ts` are read-only inputs for you).
- Do not drop required coverage (supplied-fact limits, children, attribution, client-link placement, sentinels) — only the order/glossary/closing-heading/sitemap-order prescriptions go.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A. These exclusions exist because the committed agreement test defines criterion 4 exactly and scripts belong to landed units.

## 6. Steps

1. Read the test file fully, then `page-kind-parts.ts` and `editorial-direction.ts`.
2. Edit the 15 page-kind files.
3. Edit `prep.md`, `quickref.md`, `repair-paragraphs.md`.
4. Run the command in section 7 until green.

Advisory size: ~19 files, under ~60 turns.

## 7. Commands

`akrogon run-check --name 'u4-docs' -- bun test ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts`

## 8. Done-when, evidence, report

The agreement test fully green, commit id returned with the report,
changed files and reasons, the run-check cite line, limitations and
unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
