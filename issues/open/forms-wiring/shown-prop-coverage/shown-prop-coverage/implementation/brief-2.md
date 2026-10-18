# brief-2 — U2: producer and extraction doc wording (plan D5)

Worktree: `/home/ivan/.akrogon/worktrees/framework/shown-prop-coverage-u2`

## 1. Goal

Implement plan D5: producer instructions and the extraction phase doc must
state the new coverage contract — every prop in `binding.shown` resolves
through the section's `binding` (`binding.props` entries: `{literal}` or
`{ref}` through declared sources), never through a duplicated top-level entry
field; a `shown` prop absent from `binding.props` or resolving blank fails
`SECTION_FIELD_EMPTY:<page>/<sectionId>:shown:<field>` at extraction and at
coverage gate 11.

## 2. Numbered acceptance criteria

1. `page-composition.md` and `template-composition.md` each state, inside
   their existing `shown`/`binding` sentences (not a new section): every
   `binding.shown` prop must be bound in `binding.props` and resolve
   non-blank through the binding; missing or blank fails
   `SECTION_FIELD_EMPTY:<page>/<sectionId>:shown:<field>`.
2. `content-extraction.md` Step 3c (the paragraph naming `binding.shown` and
   "top-level field of the same name") rewrites the shown half: role
   `required_fields` still check the entry's top-level field, but
   `binding.shown` props resolve through the binding (`binding.props`
   literal/ref resolution, including block-carried values); missing binding
   or blank resolution halts `SECTION_FIELD_EMPTY:<page>/<sectionId>:shown:<field>`.
3. No other paragraph, code fence or checklist item changes meaning; no new
   files; diffs are minimal.
4. `grep -n 'top-level' <each file>` after edits shows no stale claim that a
   shown prop is validated against a top-level entry field.

## 3. Read-first list

- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`
  (shown rules at ~line 143–153 and checklist ~line 235).
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md`
  (binding rule ~line 121, examples ~226–241, checklist ~272).
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
  (Step 3c paragraph at ~line 214).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`

Chunks that must land first: none (wave 1, parallel with the code unit).
Shared test resource: none. Consumed by: the wave-2 recapture session reads
these docs inside its consumer copy.

Wording model (copy the semantics, keep each file's voice):
- "Every `binding.shown` prop resolves through the binding — bound in
  `binding.props` as `{literal}` or `{ref}` against declared `sources`,
  resolving non-blank (block-carried values count). A shown prop missing from
  `binding.props`, or resolving blank, fails
  `SECTION_FIELD_EMPTY:<page>/<sectionId>:shown:<field>`."

## 5. Do-not, reasons and exceptions

- Do not add checklists, sections, or restate the whole binding contract —
  extend the existing `shown` sentences only. Reason: minimal diff; the docs
  already describe `shown` as rendered props.
- Do not touch `kit/contracts.md`, any script, fixture, or test. Reason:
  contracts.md already documents the semantics; code owns U1.
- Do not weaken "lists only rendered props" — the new wording adds binding
  resolution on top, never replaces the rendering rule. Reason: criterion 3.
- Restating: wording-only, inside existing sentences, in the three files;
  a mismatch (e.g. a paragraph asserting a different mechanism) is returned
  to A with the line, not improvised.

## 6. Ordered steps

Advisory size: 3 files, ~12 turns.

1. Read the three files' relevant paragraphs; locate the exact `shown` and
   Step-3c sentences. (AC1, AC2)
2. Edit `page-composition.md`: extend the `shown` sentence (~line 147) with
   the binding-resolution clause. (AC1)
3. Edit `template-composition.md`: extend the binding rule (~line 121) with
   the same clause. (AC1)
4. Edit `content-extraction.md` Step 3c: split the union sentence so role
   `required_fields` keep the top-level check while `binding.shown` props get
   the binding-resolution sentence. (AC2)
5. `grep -n 'top-level' <each file>` — confirm no stale shown claim; re-read
   each diff. (AC3, AC4)
6. One commit `docs(shown-prop): bind shown props through the binding`
   listing each file and why.

## 7. Commands

Wording-only unit: no test commands. `git diff` review is the check.

## 8. Done-when, evidence and report

Done when the three files carry the binding-resolution clause, the diffs are
wording-only, and the commit exists.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
