# Brief r2 — check.fix repair of review-B F2: stale blocked rows drop when the repair is served (leaf repair-allowance-per-walk)

## 1. Goal

Repair review-B check.review F2 in `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: when prep emits a repair unit for a site this run, that site's existing rows in `00-network/homepage-design-blocked.json` must not survive the write. The red-first regression test is already committed on the branch — your job is the product repair only.

## 2. Numbered acceptance criteria

1. When a repair unit is emitted for site X in this run (any repair kind — a rebind re-serves the repair just as an ordinary repair serves it), rows for X in the pre-existing blocked file are dropped from the merged write.
2. Rows for sites that block in this run are written exactly as today (shape, revision, reasons, `at`).
3. Rows for untouched sites (no unit, no new block) survive unchanged — the merge semantics of `mergeBlockedVarietyRows` is untouched.
4. The committed regression case `check.fix F2: a served repair drops the site's stale blocked row instead of carrying it` passes, and every other case in `design-prep.test.ts` stays green. You write and edit no test.

## 3. Read-first list

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — the repair emission sites (the branches that push a repair unit, `:730-800`), the blocked-row accumulation (`blockedRows.push` in the D6 block), `writeBlockedRows` (`:218-224`) and its call near the end (`:1062`)
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — the `check.fix F2` case inside the `design-prep per-walk repair allowance` describe
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned path (yours alone): `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`.

Smallest correct shape (guidance, not a lock): track the sites that receive a repair unit this run in a `Set` populated at the emission point; pass it to `writeBlockedRows` (or filter there) so pre-existing rows for those sites are excluded from the merged write. Note the emission and the block are mutually exclusive within one iteration, so no same-run conflict exists. Keep the change minimal — a few lines.

Creation commit: `8c032b5ef4` (your `git reset --soft` target if you set work aside). Must land first: nothing. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file. A planned test red once your code is correct is a mismatch returned to A. Reason: tests are locked; the exception is A's own cited correction.
- Do NOT extend the drop to create/redesign units. Reason: the finding scopes the repair to emitted repairs; redesign semantics are a separate question the review did not ask. No exception.
- Do NOT change `mergeBlockedVarietyRows`, the row shape, or the verify-side reader. Reason: minimal diff; other consumers depend on them. No exception.
- Do NOT touch `verify-rendered-review.ts` — a parallel worker owns it this wave. No exception.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base. Exception: none. To set work aside: commit it as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant, never around a secret or `.env`; no permitted formulation means a mismatch to A with the denial text verbatim. Name no env file path on a command line. There is no exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the `check.fix F2` case. Run it once to confirm red.
2. Implement the drop.
3. Run both commands in section 7 to green.
4. Commit once, e.g. `fix(repair-allowance-per-walk): a served repair drops the site's stale blocked rows (check.fix F2)`.

Advisory size: 1 file and under 12 turns.

## 7. Commands

```
akrogon run-check --name r2-f2 -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "check.fix F2"
akrogon run-check --name r2-full -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts
```

Before the first run install dependencies once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

Both commands exit 0 (the second with every pre-existing case green), one commit holds the repair, and the four fill-in lines are completed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
