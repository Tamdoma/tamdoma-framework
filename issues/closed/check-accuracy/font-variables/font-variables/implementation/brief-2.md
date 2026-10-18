# Brief 2: halt literal lists in finalize + publish instructions

## 1. Goal

Implement plan decision D6 for leaf `font-variables`: the new finding code `FONT_VAR_UNRESOLVED` reaches the two owned halt-literal enumerations so finalize and publish instructions know the literal.

## 2. Numbered acceptance criteria

1. `grep -n "HALT: FONT_VAR_UNRESOLVED" .claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` returns one line.
2. `grep -n "HALT: FONT_VAR_UNRESOLVED" .claude/skills/dev-lens-connector/subroutines/connectors/publish.md` returns one line.
3. The added literal sits inside the existing finding-code enumeration each file already uses for `HALT: FONT_INPUT_MISSING` / `HALT: FONT_NOTE_STALE`, same phrasing style.
4. No other line in either file changes.

## 3. Read-first

- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` step 6.6 (~lines 188–198): the halt sentence is "`HALT: FONT_INPUT_MISSING` or `HALT: FONT_NOTE_STALE`".
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` step 2.9 (~lines 72–82): identical sentence shape.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` and `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` only.

In each file, extend the finding-code list with `HALT: FONT_VAR_UNRESOLVED` — e.g. "`HALT: FONT_INPUT_MISSING`, `HALT: FONT_NOTE_STALE` or `HALT: FONT_VAR_UNRESOLVED`" matching the file's existing punctuation.

No shared test resource. No prerequisite unit. The script-side `FONT_VAR_UNRESOLVED` output is being added in a parallel unit; this doc edit is the instruction-surface half.

## 5. Do-not, reasons and exceptions

- Do not edit `whole-skill-mockup-refine.md` — plan D6 verified it needs no line (it names only the stale-note consequence, not the halt set).
- Do not edit `variant-builder.md` — its `FONT_NOTE_STALE` mention is authoring guidance, unchanged.
- Do not reword surrounding sentences beyond inserting the literal — minimal diff.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Edit the halt enumeration in `variant-assembler.md` step 6.6 (criteria 1, 3, 4).
2. Edit the halt enumeration in `publish.md` step 2.9 (criteria 2, 3, 4).
3. Run the grep commands in section 7 (criteria 1–2).

Advisory size: 2 files, under ~8 turns.

## 7. Commands

- `grep -n "HALT: FONT_VAR_UNRESOLVED" .claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md .claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

## 8. Done-when, evidence and report

Commit your chunk on the detached HEAD (`docs(font-delivery): add FONT_VAR_UNRESOLVED to finalize and publish halt lists`).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
