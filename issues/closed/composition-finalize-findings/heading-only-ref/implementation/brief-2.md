# Brief U3: teach the heading-only ref form in composition instructions

## 1. Goal

Document the `<source-id>#<slug>@heading` ref form — binding a heading
alone, beside its own steps or rows — in the candidate-binding contract
and both composition build subroutines. Plan decision D7. Wave-1 unit,
independent of the Wave-1 resolver unit (U1) and the Wave-2 extraction
unit (U2): the docs are committed in parallel with U1's code.

## 2. Acceptance criteria

1. Each of the three files contains a literal `#...@heading` ref example
   (e.g. `<source-id>#<slug>@heading` or `steps#how-it-works@heading`) —
   the planned test regex `/#\S*@heading|#<[^>]*>@heading/` matches.
2. `kit/contracts.md` additionally states the form's use — `@heading` and
   `steps` or `rows` on the same line (test regex
   `/@heading[^\n]*(steps|rows)|(?:steps|rows)[^\n]*@heading/i`).
3. The form is taught at the ref-grammar points: the Candidate Binding
   shape line (contracts.md ~line 237), the `props` bullet (~line 258),
   rule 21's ref mention (~line 370), page-composition.md's Binding
   emission paragraph (~line 153) and template-composition.md's binding
   paragraph (~line 121).

## 3. Read-first

- `.claude/skills/design-create-compositions/kit/contracts.md` — ref
  grammar at lines ~237, ~258, ~370.
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`
  — Binding emission paragraph ~line 153.
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md`
  — binding paragraph ~line 121.
- `.claude/hooks/tests/heading-only-instructions.test.ts` — the planned
  test this work turns green (read it; do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (edit only these three files, only the listed regions):

- `.claude/skills/design-create-compositions/kit/contracts.md` — the ref
  grammar at the three spots above. The Fragment paragraph and other
  rule lines belong to a sibling leaf (template-anchor-ids); do not
  touch them.
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`
  — extend the Binding emission paragraph's ref-list sentence with the
  form and its use (a heading bound beside its own steps or rows).
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md`
  — same, in the binding paragraph.

No prerequisite chunks; no shared test resource; no consumed output.

What the form means (one sentence, accurate for the doc text): a
`<source>#<slug>@heading` prop ref resolves the heading unit of that slug
alone — the heading text, never its nested steps/rows — so a heading prop
and a steps prop can bind the same section without duplicating the
steps' text in the heading value.

## 5. Do-not, reasons and exceptions

- Do not edit any other file or region, and no test edits — a red or
  wrong planned test is a mismatch returned to A, never fixed here.
- Do not restructure paragraphs or rewrite surrounding grammar — smallest
  clause that states the form and its use.
- Do not invent new ref tokens or claim `@heading` resolves slices;
  its contract is the heading text alone.
- Return a mismatch (conflicting requirement, actual file evidence,
  smallest brief correction) instead of changing scope; the exception is
  a revised brief from A authorizing that change.

These exclusions exist because sibling leaves own adjacent regions and
over-editing contract prose conflicts; the only exception is a revised
brief from A.

## 6. Ordered steps

1. `contracts.md`: add `"<source-id>#<slug>@heading"` to the shape line's
   ref alternation (~237); add one clause to the `props` bullet (~258)
   for a heading bound beside its own steps or rows; extend rule 21's
   ref pattern (~370) to mention the form.
2. `page-composition.md`: one clause in the Binding emission paragraph
   (~153).
3. `template-composition.md`: one clause in the binding paragraph (~121).
4. Run the targeted test command (section 7); expect green.
5. Commit the three doc files with a conventional message. No test file
   in your commit — it is already committed on the lane.

Advisory size: 3 files, under 12 turns.

## 7. Commands

- `akrogon run-check --name u3-heading-only-instructions -- bun test --isolate ./.claude/hooks/tests/heading-only-instructions.test.ts`

No other test command. `akrogon verify` and `checks` belong to A. A
`bun install` is not needed for doc edits unless the test run complains.

## 8. Done-when, evidence and report

Done when the targeted test exits 0 and your commit holds only the three
doc files. Cite the `check <name>: <exit> <path>` line `akrogon
run-check` prints; `akrogon log <path>` reads it back.

No `Test-Change:` trailer — you own no test files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
