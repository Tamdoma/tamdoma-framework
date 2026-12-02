# Brief r2b — check.fix round-2 repair of re-check F4: rebinds keep unrelated blocked rows (leaf repair-allowance-per-walk)

## 1. Goal

Repair review-B re-check F4 in `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: the F2 served-repair drop must apply only to ordinary repairs, never to rebinds. A rebind serves the home hero only and leaves the allowance spent, so the site's blocked row for an unrelated unresolved defect must survive. The red-first regression case is committed — your job is the product repair only.

## 2. Numbered acceptance criteria

1. `servedRepairSites` includes only units whose `repair` is non-null AND `repair.kind !== 'rebind'`.
2. The committed case `check.fix round-2: a hero rebind keeps the site's unrelated blocked row` passes; the original `check.fix F2` case (ordinary repair drops the stale row) still passes; every other case in `design-prep.test.ts` stays green. You write and edit no test.

## 3. Read-first list

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — the `servedRepairSites` construction near `:1066-1069` and `writeBlockedRows` at `:218-227`
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — both `check.fix` cases in the per-walk describe
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned path (yours alone): `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`. Expected change: a few lines in the filter plus the comment.

Creation commit: `f5b860413d` (your `git reset --soft` target if you set work aside). Must land first: nothing. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file. A planned test red once your code is correct is a mismatch returned to A. Reason: tests are locked; the exception is A's own cited correction.
- Do NOT change anything beyond the rebind exclusion. Reason: minimal diff. No exception.
- Do NOT touch `verify-rendered-review.ts` — a parallel worker owns it this wave. No exception.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base. Exception: none. To set work aside: commit it as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant, never around a secret or `.env`; no permitted formulation means a mismatch to A with the denial text verbatim. Name no env file path on a command line. There is no exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read both `check.fix` cases. Run the round-2 one once to confirm red.
2. Apply the exclusion.
3. Run both commands in section 7 to green.
4. Commit once, e.g. `fix(repair-allowance-per-walk): rebinds keep unrelated blocked rows (check.fix F4)`.

Advisory size: 1 file and under 8 turns.

## 7. Commands

```
akrogon run-check --name r2b-f4 -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "round-2"
akrogon run-check --name r2b-full -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts
```

Before the first run install dependencies once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

Both commands exit 0 (the second with every pre-existing case green), one commit holds the repair, and the four fill-in lines are completed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
