# Brief 3: contracts.md SERVICE row (U3)

## 1. Goal

`arch-create-ia/kit/contracts.md` Local Scope table SERVICE row reads the operator's locked text. Plan decision D5.

## 2. Numbered acceptance criteria

1. Line 19 becomes this table row (the cell text ends with the inline code span page_role: service, written in single backticks, no backslashes):

   ``| SERVICE | 🔧 | Service page, including a service sold to one customer segment, with `page_role: service` |``
2. No other line changes.

No planned test: read by the reviewing seat. Nothing else greps this row.

## 3. Read-first list

- `.claude/skills/arch-create-ia/kit/contracts.md` lines 10-21
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- One table cell edit. Owned path: that file only. Prerequisites: none. Shared test resource: none. Worktree created at `39b2ac757`.

## 5. Do-not, reasons and exceptions

- Do not reword the operator text: it is a locked decision (seed decision #703).
- Do not touch other rows or files.
- Never run any `git stash` subcommand: all worktrees share one stash. Set work aside with a WIP commit, and before returning `git reset --soft 39b2ac757` and make the one unit commit.
- Reasons and exceptions: the text is locked; the only exception is a revised brief from A.

## 6. Ordered steps

1. Edit line 19 (criteria 1-2).
2. `git --no-pager diff` shows one changed line.
3. Commit once: `docs(arch-create-ia contracts): SERVICE includes a service sold to one customer segment`. No co-author line.

Advisory size: 1 file, under 4 turns.

## 7. Commands

None. Show the diff as evidence.

## 8. Done-when, evidence and report

One commit with the one-line change.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
