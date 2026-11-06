# Worker brief 2 — home-rebind-repair U2: instruction surface

## 1. Goal

Implement plan decisions D1 and D8: declare `kind` in the spec repair gate and teach the home hero shape plus the rebind scope in the two instruction files. Plan: `issues/open/renderer-home-bindings/home-rebind-repair/plan.md`.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` goes fully green (currently 2 intentional failures committed at HEAD `edc51b5bb2`).
2. A spec whose `repair` carries `kind: rebind` passes `check-design-instructions.ts --spec`; a spec with an undeclared repair key still fails.
3. Outside every fenced code block, `subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md` each name `{{page.title}}` and `{{{display.lines}}}`; the repair file names `rebind` (already names `check-site-design.ts`).
4. The fenced rule block in both files stays byte-equal to `SITE_PACKAGE_RULES` (existing test locks it).

## 3. Read-first list

- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `REPAIR_KEYS` (~line 24) is the whole code change.
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — home-relevant prose: the Inputs field list (currently describes `repair` as `{reasons, revision, repairs_used}`) and the reading-inputs/output-contract paragraphs are where the hero shape belongs.
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — add the rebind scope paragraph near the `## Repair` section.
- `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — the two new cases (`a rebind spec carrying repair.kind passes the spec gate`, `the instruction files teach the home hero shape and the rebind scope`) pin token presence outside fences only.
- `.claude/skills/_shared/libraries/site-design.ts` — `SITE_PACKAGE_RULES` (the fenced block; do not regenerate or alter it; home set already lists `{{{display.lines}}}`).
- `design.md` 2a/3b in the leaf folder for the hero semantics: `{{page.title}}` is the visible cover headline, `{{{display.lines}}}` renders the 0–3 sidecar lines beside it, never literal display copy.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

You own exactly three files:

- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `REPAIR_KEYS` gains `'kind'`. Nothing else in the file changes (`SITE_KEYS` untouched; `kind` is a repair-scope key, not a top-level spec key).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — state the home hero rule in the prose (home template: the visible cover headline binds `{{page.title}}` and the sidecar display lines render through `{{{display.lines}}}`; never write the display copy as literal text). Update the `repair` field description to name the optional `kind` (`{reasons, revision, repairs_used, kind?}` or equivalent prose). Outside every fenced block.
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — add a short `kind: rebind` paragraph: when `spec.repair.kind` is `rebind`, the repair changes only the home template's hero — `{{page.title}}` becomes the visible cover headline, `{{{display.lines}}}` renders the display lines, the literal display copy is removed, and nothing else in the package changes; the save check (`check-site-design.ts`) applies as for any repair. Outside every fenced block.

Doc assertions check token presence only — write natural prose in each file's existing voice; do not quote this brief.

## 5. Do-not, reasons and exceptions

- Do not edit `design-instructions.test.ts` or any test file — a planned test that is wrong or stays red returns a mismatch, never a worker test fix. Exception: a revised brief from me.
- Do not alter the fenced `SITE_PACKAGE_RULES` block in either md file — byte-equal verbatim is leaf-1-owned and the first test pins it. Exception: none.
- Do not touch `design-prep.ts`, `site-design.ts`, or any renderer file — U1 owns prep; renderer surfaces are leaf-1. Exception: none.
- Do not add `kind` to `SITE_KEYS` or anywhere top-level — the gate accepts it only under `repair` (the negative case asserts undeclared repair keys still fail). Exception: none.
- Do not name new steering tokens (`style_hints`, `section_list`, `layout_catalog`) in prose — the forbidden-token scan checks key position in specs; still, keep steering vocabulary out. Exception: none.
- Return a mismatch with evidence for any conflicting requirement or wrong planned test instead of changing scope.

## 6. Ordered steps

1. Read `check-design-instructions.ts` `REPAIR_KEYS` and the two test cases at the bottom of `design-instructions.test.ts`.
2. Add `'kind'` to `REPAIR_KEYS`.
3. Edit `units/site-design.md`: hero-shape sentence where the home/display input is discussed + `repair` field description mentions `kind`.
4. Edit `repairs/site-design-repair.md`: `kind: rebind` scope paragraph.
5. `bun install --frozen-lockfile --backend=copyfile` then run the targeted test file; iterate until green.
6. Commit your chunk with message `feat(home-rebind-repair): declare repair.kind and teach the bound home hero` (or similar), no Test-Change trailer (you changed no test file).

Advisory size: 3 files, under ~20 turns.

## 7. Commands

Targeted: `akrogon run-check --name u2-design-instructions -- bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`

Run it from the worktree root. First run `bun install --frozen-lockfile --backend=copyfile` (node_modules is absent in a fresh worktree).

## 8. Done-when, evidence and report

All acceptance criteria green under the command above with the cited `check u2-design-instructions: <exit> <path>` line pasted; your commit id returned. Keep no other command output; `akrogon verify` and criterion proofs are mine.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
