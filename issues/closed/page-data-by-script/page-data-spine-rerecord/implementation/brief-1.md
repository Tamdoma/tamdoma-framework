# Brief 1 — U1: model-facing guidance to typed props at the derived path (criteria 2, 4, doc half of 3)

## 1. Goal

Rewrite every model-facing doc the leaf owns so it describes the derived typed-prop page data (`{slug, route, pageType, sections: {<consumer-id>: {…typed props…}}}` written by `extract-template-family.ts` at `src/data/<family>/<slug>.json` for families and `src/data/pages/<slug>.json` for custom/secondary/status pages) read through `src/utils/section-content.ts` `normalizePage`. Plan decisions D6, D7-doc, and the Step-8 part of D6.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/page-data-guidance.test.ts`: every case under `criterion 2`, `criterion 4`, and the doc cases of `criterion 3` (`rule 14`, `rule 13/Gate 8 item 6`, `client-gallery + validator images[].alt`, `SectionImage.source`) passes. The `section-shape-contract.md` pointer case and all `criterion 5` cases belong to other units — expect them red; do not chase them.
2. No file you own names an `_approved` path for page data (the literal `src/offers/<slug>/data/_approved` offer-mirror mentions in `page-assembly.md` may stay — the offer lane keeps it).
3. `page-assembly-finalize.md` "Step 8: Emit Status Pages" names `homeHref` and treats `block` as optional (`block` exists only when a second writer section exists).
4. `design-create-compositions/kit/contracts.md` role list + rule 14 name `testimonials`, `office-directory`, `tv-appearances`; rule 13 and `composition-validator.md` Gate 8 item 6 name `items` (never `props.links`); validator and guidance require `images[].alt` on custom compositions; `client-gallery.md` Prop Interface and Composition Example carry required `alt`; `dev-build-astro/kit/contracts.md` `SectionImage.source` lists exactly `"composition" | "media-manifest-v1" | "image-manifest-v1"` (no `site-media-map`).
5. `design-create-components/kit/contracts.md` tells a component that reads its own item members to declare the matching role in `consumes_shape`, and component guidance (contracts.md + `comp-section-text-units.md`) says a collection component renders a text item as text and reads its role's item sub-fields.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/page-data-guidance.test.ts` — the assertions your edits must satisfy.
- `.claude/skills/dev-build-astro/kit/section-content.ts:451-595` — `normalizePage`, `normalizeEntry`, `normalizeBlock` signatures and what they emit.
- `.claude/skills/dev-build-astro/scripts/lib/page-data/status.ts:1-15` — the status contract `{meta, hero, block?, home, homeHref}`.
- `.claude/skills/dev-build-astro/scripts/lib/composition/image-prop-wiring.js:33` — the accepted `IMAGE_SOURCES` set.
- `fixtures/composition-spine/extract-script/plumbing.json` — real derived TEMPLATE page data.
- Pattern to copy: the doc's own section shape — keep each file's existing structure and rewrite only the read-model/read-path text.

## 4. Change list and needed interfaces

Worker worktree: `/home/ivan/.akrogon/worktrees/framework/page-data-spine-rerecord-u1` at commit `82c644bf2f` (the wave's creation commit). Paths this unit owns — touch nothing else:

- `.claude/skills/dev-build-astro/kit/contracts.md` — schema table, parser registry, render obligations, worked examples → derived envelope + typed props; `SectionImage.source` drops `"site-media-map"`.
- `.claude/skills/dev-build-astro/kit/pattern-page-template.astro` — import `normalizePage` from `../utils/section-content`, read `page.sections.<cid>` typed props; no `sectionParts`/`blocks`.
- `.claude/skills/dev-build-astro/kit/README.md` — `### section-content.ts` entry describes `normalizePage` + typed-prop reads.
- `.claude/skills/dev-assemble-batch/SKILL.md` — the blocks-access rule becomes the `normalizePage` read rule; derived `data_files_path` description.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — `data_files_path` = derived `src/data/` page data; import/`data_file` text; typed-prop read via `normalizePage`; keep the `src/offers/<slug>/data/_approved` offer lines verbatim.
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — Step 8: name `homeHref`, `block` optional.
- `.claude/skills/design-create-components/kit/contracts.md` — `consumes_shape` gains the member-reader rule + text-item sentence.
- `.claude/skills/design-create-components/libraries/canonical-sections/comp-section-text-units.md`, `comp-section-note.md` — item vocabulary instead of `blocks[]`.
- `.claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md` — `alt` required in Prop Interface and Composition Example.
- `.claude/skills/design-create-compositions/kit/contracts.md` — vocabulary list + rules 13/14; any `blocks[]`/block-atom text to item/typed-prop terms.
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md` — `comp-block-faq-item blocks` phrasing to item terms.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gate 8 item 6 `items`; `images[].alt` required on custom compositions; `section-shape-contract.md` pointer becomes `.ts` (see do-not for the other three pointers).
- `.claude/skills/write-content/kit/contracts.md:297` — pointer `.md` → `.ts`.

No prerequisites land first; no shared test resource; no other worker owns these paths.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a planned test that reads wrong or stays red is a mismatch returned to A, never a test fix.
- Do not edit `check-section-shape-membership.js`, `section-shape-contract.ts`, `image-slot-assignment.ts`, `section-contract.js`, `family-membership.ts`, `advance-phase.ts`, `coverage.md`, `compute-content-batch-assignments.md`, `content-extraction.md`, `SKILL.md` routes, blueprints, or anything under `hooks/tests/` — other units own them.
- Do not delete `section-shape-contract.md` or repoint `section-contract.js` — unit 2 owns those; your `composition-validator.md` and `write-content/kit/contracts.md` pointer edits are the .ts repoints for the other two.
- Do not repoint `approved-page-data.js`, `page-map`, or any `_approved` code emitter — remove-agent-extraction owns them; only guidance text changes here.
- Do not `git stash` — every worktree shares one stash. To set work aside commit a WIP commit, and before returning `git reset --soft 82c644bf2f` then make the unit's single commit.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

Advisory size: ~15 files, under 60 turns.

1. Read the test file and `section-content.ts` reader; write the docs so the assertions hold. Per file: replace the read-model text (blocks/sectionParts/_approved) with derived-path + `normalizePage` + typed props, keeping each file's voice and untouched sections.
2. Vocabulary docs (contracts rules 13/14, validator Gate 8/alt, client-gallery alt, consumes_shape member-reader rule, SectionImage.source).
3. `write-content/kit/contracts.md` pointer line.
4. Run the test (section 7); iterate to green for your cases.

## 7. Commands

`bun test --isolate ./.claude/hooks/tests/page-data-guidance.test.ts` — expect green for `criterion 2`, `criterion 4`, and criterion-3 doc cases except `section-shape-contract.md is deleted and its four pointers name the .ts` (partially yours: it also needs U2's .md deletion and `section-contract.js` pointers, so expect it red; confirm your two pointer edits show in its failure text).
`bun test --isolate ./.claude/hooks/tests/repair-rule-text.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/build-routes.test.ts` — must stay green; if a live pin legitimately contradicts the new doc text, return a mismatch naming the pin (A owns test edits).

## 8. Done-when, evidence and report

Green on your acceptance cases with the run output pasted; every owned path edited; one commit on the worker head carrying your changes. Keep kept output via `akrogon run-check --name u1-<label> -- <cmd>` for any command output cited. A commit touching an existing test-file path needs `Test-Change:` trailers; your commit should touch no test file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
