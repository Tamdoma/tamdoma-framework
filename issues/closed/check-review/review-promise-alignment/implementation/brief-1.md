# Brief 1 — quickref compare list (plan U1, decision D1)

Worktree: /home/ivan/.akrogon/worktrees/framework/review-promise-alignment-u1

## 1. Goal

`kit/quickref.md` must state per lane what `check-review-edit.ts check` compares, and say the reviewer keeps every other rule by reading (done-criterion 1).

## 2. Acceptance criteria

1. The line "Keep the structure the lane names. `check-review-edit.ts check` proves it." is replaced by a line that names, per lane, exactly what the check compares:
   - website: frontmatter, section markers, one `<!-- METADATA -->` delimiter line, approved spans
   - landing: `##` headings and the page title
   - pitch: the structure outside `headline`/`body`/`narration` prose fields, and no empty prose field
   - satellite: the `[[BODY_LINK_HOST]]` sentinel count, the set of body link targets, the page title's value
   - every lane: no page goes missing
   and says the reviewer keeps every other rule on these pages by reading.
2. The sentence "On a finding, fix your own edit. Never restore from the before record." is preserved verbatim on that line or the next.
3. Nothing else in quickref.md changes: every other line stays byte-identical.
4. No item is named that the check does not compare (no meta-mapping titles, no approved exact-wording lines on landing/pitch).

## 3. Read-first

- `.claude/skills/write-review-copy/kit/quickref.md` — the file to edit (line 25, inside `## Edit rules`)
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — `comparePage`/`compareLane`, the comparison contract the wording must match
- `/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

One file owned: `.claude/skills/write-review-copy/kit/quickref.md`. One line replaced inside the `## Edit rules` bullet list. No code interfaces.

Suggested wording (may tighten, never widen the compare set):

```
- Keep the structure the lane names. `check-review-edit.ts check` compares exactly: website — frontmatter, section markers, one `<!-- METADATA -->` delimiter line, approved spans; landing — `##` headings and the page title; pitch — structure outside `headline`/`body`/`narration`, and no empty prose field; satellite — the `[[BODY_LINK_HOST]]` sentinel count, the set of body link targets, the page title's value; every lane — no page goes missing. Every other rule on these pages the reviewer keeps by reading. On a finding, fix your own edit. Never restore from the before record.
```

## 5. Do-not, reasons and exceptions

- Do not touch any file outside `kit/quickref.md` — other units own them; collision breaks the wave.
- Do not drop "On a finding, fix your own edit. Never restore from the before record." — it is an existing editing rule (criterion 4).
- Do not claim the check compares anything outside the listed set — that is the defect this leaf fixes (G5, G7, G9).
- Do not write or edit any test — planned tests are A's.
- A requirement that conflicts with the file as found returns a mismatch naming the conflict and the smallest correction, instead of an improvised change.

## 6. Ordered steps

1. Read the file and the checker's `comparePage`/`compareLane`; confirm each named item maps to a real comparison. (~1 file, under 8 turns)
2. Replace the line per section 4.
3. `git diff` the file: exactly one line changed.
4. Run the targeted command in section 7.
5. Commit only `kit/quickref.md` with a conventional `docs(write-review-copy):` message; return the commit id.

## 7. Commands

Targeted check for this unit:

```bash
cd /home/ivan/.akrogon/worktrees/framework/review-promise-alignment-u1 && akrogon run-check --name u1-reader-focused -- bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts
```

(Reads files only; no `bun install` needed.)

## 8. Done-when, evidence and report

The new line names the compare set per section 2, `git diff` shows exactly one changed line, the section-7 command is green (or its output is reported), and the worktree is clean after the commit. Keep command output through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
