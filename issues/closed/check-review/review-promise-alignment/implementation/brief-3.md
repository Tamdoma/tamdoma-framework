# Brief 3 — SKILL.md checklist byte-identity claim (plan U3, decision D4)

Worktree: /home/ivan/.akrogon/worktrees/framework/review-promise-alignment-u3

## 1. Goal

`SKILL.md`'s validation checklist must claim byte identity only for what the check compares byte for byte, and name what is kept by rule (done-criterion 3).

## 2. Acceptance criteria

1. The checklist line "- [ ] Approved text and titles are byte-identical." is replaced by a line that:
   - claims byte identity only for items the check byte-compares (website approved spans; website frontmatter, section markers and headings as applicable),
   - states titles keep their value and the satellite title is compared by parsed value, and
   - names the kept-by-rule items: landing and pitch approved exact-wording lines, meta-mapping titles.
2. Every other checklist line stays byte-identical, including "- [ ] `check-review-edit.ts check` exits 0 on the final copy.".
3. Step 4's rules are untouched: "Approved text is never edited, only flagged." and "Titles are never edited: website frontmatter and meta-mapping titles, the landing page title (the `**Page Title:**` line or the first line under `### Page Title`) and the satellite frontmatter `title`." stay byte-identical.
4. Nothing else in SKILL.md changes.

## 3. Read-first

- `.claude/skills/write-review-copy/SKILL.md` — the file to edit (checklist line ~187; Step 4 lines ~124-125 are read-only context)
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — `comparePage`: `approved_spans` and `frontmatter` compare via `differ` (byte-wise after JSON.stringify); satellite `title_changed` compares the parsed frontmatter value; landing/pitch approved lines are never compared
- `/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

One file owned: `.claude/skills/write-review-copy/SKILL.md`. One checklist line replaced. No code interfaces.

Suggested wording (may tighten, never widen the byte-identity claim):

```
- [ ] Website approved spans are byte-identical; approved text and titles everywhere keep their value — the check compares the satellite title's parsed value, and landing/pitch approved exact-wording lines and meta-mapping titles are kept by review, not by the check.
```

## 5. Do-not, reasons and exceptions

- Do not touch Step 4's rule lines — criterion 4 requires every editing rule stays in the text.
- Do not claim the check byte-compares titles — `title_changed` compares the parsed value; equivalent YAML spelling passes (G12).
- Do not claim the check verifies approved text on landing or pitch — it does not read `approved-copy.md` (G7, G9).
- Do not touch any other file — other units own them.
- Do not write or edit any test — planned tests are A's.
- A requirement that conflicts with the file as found returns a mismatch naming the conflict and the smallest correction, instead of an improvised change.

## 6. Ordered steps

1. Read the file and `comparePage` in the checker; confirm which items are byte-compared vs parsed-value vs uncompared. (~2 files, under 8 turns)
2. Replace the checklist line per section 2.
3. `git diff` the file: exactly one line changed.
4. Run the targeted command in section 7.
5. Commit only `SKILL.md` with a conventional `docs(write-review-copy):` message; return the commit id.

## 7. Commands

Targeted check for this unit:

```bash
cd /home/ivan/.akrogon/worktrees/framework/review-promise-alignment-u3 && akrogon run-check --name u3-reader-focused -- bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts
```

(Reads files only; no `bun install` needed.)

## 8. Done-when, evidence and report

The checklist line is replaced per section 2, `git diff` shows exactly one changed line, the section-7 command is green (or its output is reported), and the worktree is clean after the commit. Keep command output through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
