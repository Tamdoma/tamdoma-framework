# Brief r13b — check.fix round-2 repair of re-check F1: the fold path applies the recipient preference (leaf repair-allowance-per-walk)

## 1. Goal

Repair review-B re-check F1 (round 2) in `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` plus the step-5 recipient wording: folding a pair into an existing request must follow the same recipient rule as first selection — an open walk-holder is never skipped in favor of a closed member's existing request. The red-first regression case is committed — your job is the product repair only.

## 2. Numbered acceptance criteria

1. When a pair contains a member holding the allowance with an open cycle, the fold into an existing request on a closed member does not happen; instead the pick path runs and the open holder receives its own request. The pair must not fold into a closed member's request while an open holder exists in the pair.
2. Folding otherwise behaves as before: when no member is an open holder, a pair touching any member with an existing request folds into it (cycle-free operation unchanged — there are no open cycles at all, so the guard never engages).
3. When both members hold requests, an open member's request is preferred over a closed one's (same recipient rule applied consistently).
4. The committed case `check.fix round-2` passes; every other case in `all-kind-review.test.ts` (all 5 criterion-4 cases, both round-1 `check.fix` cases, every pre-existing case) stays green. You write and edit no test.
5. `rendered-review-verify.md` step 5: the folding clause ("a site in several pairs folds their reasons and pairs onto its one request, first pick wins") is aligned so folding follows the same recipient rule — the correction must say that folding happens only when no member of the pair is an open holder, and first pick among holders with an open cycle wins. Keep it to a clause-level edit, preserving the surrounding structure.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — the fold at `:789-795` (`requests.has` check) and the pick at `:796-805`
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — the `check.fix round-2` case
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — step 5
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (yours alone this wave): `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`.

Guidance shape (not a lock — the tests rule): define an `isOpenHolder`-style predicate consistent with the pick's first preference (`holdsAllowance(siteId) && open_cycle_id !== null`); restructure the fold as: prefer a fold into an open member's existing request; when the only fold candidates are closed members and some member of the pair is an open holder, do not fold — fall through to the pick, which already prefers the open holder; otherwise fold as today. Trace the committed round-2 case, the round-1 `check.fix F1` case, the criterion-4 quintet and the legacy shapes by hand before committing; a contradiction between a locked case and this guidance means the case wins and you return a mismatch.

Creation commit: `f5b860413d` (your `git reset --soft` target if you set work aside). Must land first: nothing. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file. A planned test red once your code is correct is a mismatch returned to A. Reason: tests are locked; the exception is A's own cited correction.
- Do NOT change `holdsAllowance`, `walkHolds`, the poison branch or the fall-through tail. Reason: the locked outcomes pin them. No exception.
- Do NOT touch `design-prep.ts` — a parallel worker owns it this wave. No exception.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base. Exception: none. To set work aside: commit it as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant, never around a secret or `.env`; no permitted formulation means a mismatch to A with the denial text verbatim. Name no env file path on a command line. There is no exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the round-2 case. Run it once to confirm red.
2. Implement the fold repair.
3. Edit the step-5 folding clause.
4. Run both commands in section 7 to green.
5. Commit once, e.g. `fix(repair-allowance-per-walk): folding applies the open-member recipient rule (check.fix F1 round 2)`.

Advisory size: 2 files and under 14 turns.

## 7. Commands

```
akrogon run-check --name r13b-f1 -- bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts -t "round-2"
akrogon run-check --name r13b-full -- bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts
```

Before the first run install dependencies once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

Both commands exit 0 (the second with every pre-existing case green), one commit holds the repair, and the four fill-in lines are completed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
