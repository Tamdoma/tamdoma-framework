# Brief 2: Delete the retired batch skill folder (plan D1/D4, W1)

## 1. Goal

`.claude/skills/design-shape-extraction-batch/` is deleted as a whole folder and `docs/reference-index.md` skill count is updated. Plan decisions D1, D10; leaf plan at `issues/open/components-shape-batch/shape-batch-retire/plan.md`.

## 2. Acceptance criteria

1. `git rm -r .claude/skills/design-shape-extraction-batch/` removes the folder (it contains exactly `SKILL.md`).
2. `grep -rn "design-shape-extraction-batch" .claude/skills/ .claude/agents/ docs/` in your worktree returns zero hits (outside the files other workers own: SKILL.md of design-create-components, tests — those are being edited in parallel; your own commit must not touch them).
3. `docs/reference-index.md` line 5 reads `87 skills` instead of `88 skills` (verify the real count with `ls .claude/skills | wc -l` semantics: 98 dirs minus `_shared`, `_principles`, `_template` minus the deleted skill = 94 dirs → count only real skills; state the number you verified).

Wait — verify first: `ls .claude/skills/ | wc -l` in your worktree after the rm, minus `_shared`, `_principles`, `_template`, gives the live skill count; the doc must state that number.

## 3. Read-first list

- `.claude/skills/design-shape-extraction-batch/SKILL.md` (what is being deleted)
- `docs/reference-index.md` (the index line)
- `.claude/skills/AREA.md` (confirm no skill list lives there)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/shape-batch-retire-u2`):

- `.claude/skills/design-shape-extraction-batch/` — `git rm -r`
- `docs/reference-index.md` — one-number update

No interfaces. No other file may change.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, any SKILL.md besides the deletion, any blueprint — other workers own them; concurrent edits collide on cherry-pick.
- Do not touch `batch-slot-pool.json`, `meta-batch-slot-*`, or orchestrator docs — none name the retired skill (verified); if your grep finds one, return a mismatch instead of editing.
- Do not regenerate `context-loading-coverage.md` or `checksums.json` — owned elsewhere.
- If a file you don't own blocks the deletion (e.g. a live registry entry), return a mismatch with evidence — exception: a revised brief from A.

Reasons and exceptions restated: deletion plus one doc count only; surprises return as mismatch.

## 6. Ordered steps

1. `git rm -r .claude/skills/design-shape-extraction-batch` (criterion 1).
2. Update the count in `docs/reference-index.md` (criterion 3) to the verified number.
3. Run the criterion-2 grep; paste output (criterion 2).
4. Run `bun run skills:scan` — expected green; if it fails naming a file you don't own, return a mismatch.
5. Commit: `chore: delete design-shape-extraction-batch skill` — no Test-Change trailer (no test file changes).

Advisory size: 2 paths, under 8 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7` — run once at the end; `contracts:verify` may flag blueprint `route: prep` or `SKILL.md` entries owned by other workers; if its only failures name files outside your owned paths, report them as cross-worker dependencies rather than repairing.

## 8. Done-when, evidence and report

Done when the folder is gone from the index, the doc count matches the live count, skills:scan is green, and the commit sits on your detached HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <id>
