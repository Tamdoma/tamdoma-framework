# Sub-brief 2: imagery redefinition in rendered-satellite-variety.md

## 1. Goal

Apply plan decision D4 of `photos-render-as-supplied` in `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`: redefine the `imagery` aspect in Step 3 so a variety review asks for framing, placement and artwork only — never photo subject, colour or tone.

## 2. Numbered acceptance criteria

1. The `imagery` aspect bullet reads: `- imagery: how photos are framed and placed (crop, shape, size, position) plus the site's own artwork (logo, mark). Photo subject, colour and tone are not part of it; subject keeps its Step 4 route.`
2. No other line changes: the `desktop-chrome` bullet's "Name the matching or differing artwork in the `imagery` reason" line stays (artwork is inside the new definition), the aspect key `imagery` is unchanged, schema and every other aspect bullet are unchanged.
3. The three committed `variety-findings.json` files stay schema-valid (they carry `reasons.imagery` keys — untouched).

No test is planned for this unit: its proof is the diff plus the existing chain-review tests, which A runs.

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` — Step 3 aspect list (the `- imagery: the photo or graphic treatment.` line, ~line 70) and the `desktop-chrome` bullet (~line 62).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns only `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`: replace the `imagery` aspect bullet exactly as quoted in criterion 1. Nothing else.

Must land first: nothing. Shared test resource: none. Worker worktree created at leaf HEAD `0fd585262c`.

## 5. Do-not, reasons and exceptions

- Do not edit any other line of the file — one bullet, verbatim.
- Do not touch the three `variety-findings.json` fixtures, `satellite-review-records.ts`, or any `.ts` file — aspect key and schema stay.
- Do not run `git stash` — one shared stash across worktrees; set work aside as a WIP commit, and before returning `git reset --soft 0fd585262c` and make the unit's single returned commit.
- Do not stop a process by command-line pattern; `akrogon stop-run <run-id>` only.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
- Reasons and exceptions restated: the change is a verbatim one-line documentation contract; the only escape is a mismatch return to A.

## 6. Ordered steps

1. Read Step 3 of the file (lines ~58-72).
2. Replace the `imagery` bullet.
3. Confirm `git diff` shows exactly one line changed.
4. Commit on the leaf branch in your worktree: `docs(variety): redefine imagery as framing, placement and artwork` with `Issue: photos-render-as-supplied` trailer.

Advisory size: 1 file, 1 line, under 6 turns.

## 7. Commands

- `git diff` — must show exactly one line changed.
- No test command: no unit tests touch this file; A runs the chain-review and rules-context proofs.

## 8. Done-when, evidence and report

The bullet reads verbatim as quoted; diff is one line; one commit holds the unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
