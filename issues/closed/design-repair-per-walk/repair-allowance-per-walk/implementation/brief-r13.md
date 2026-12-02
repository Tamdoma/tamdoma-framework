# Brief r13 — check.fix repair of review-B F1+F3: pair routing pick preference and pooled-peer rows (leaf repair-allowance-per-walk)

## 1. Goal

Repair review-B check.review F1 and F3 in `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (one shared region — one brief) plus the `rendered-review-verify.md` step-5 recipient wording. The red-first regression cases are already committed on the branch — your job is the product repair only.

## 2. Numbered acceptance criteria

1. F3: the poison branch blocks exactly the in-map non-holders — iterate `nonHolders` in the block loop instead of re-testing `!holdsAllowance(siteId)` over all pair members. A member absent from the map (no package, a pooled peer) never gains a blocked row through this branch. Why this matters: with no cycle open, a pair of a pooled site and a count-spent packaged site must produce exactly one row (the packaged member) and no request — the base routing contract for mixed pooled/packaged builds.
2. F1: the pick prefers a walk-eligible member. In `const picked = pair.sites.find(holdsAllowance)`, the holder must be a member design-prep can actually serve: a closed peer (no open cycle) holding only by count never takes the request ahead of a member with an open cycle. Implement: `pair.sites.find((siteId) => holdsAllowance(siteId) && (sites.get(siteId)?.open_cycle_id ?? null) !== null) ?? pair.sites.find(holdsAllowance)`. Why this matters: a single-site republish walk opens a cycle for one member only; the request must land on that member — a request on the closed peer is never converted to a repair unit, so the reopened site loses its repair and the review gate holds forever.
3. Every committed case in `all-kind-review.test.ts` passes: the two `check.fix` cases, all 5 criterion-4 cases, and every pre-existing case (32+2 total). You write and edit no test.
4. `rendered-review-verify.md` step 5: the recipient sentence gains the preference in one clause — the request is written for the first pair member holding the allowance *that has an open update cycle, falling back to the first holding member when none does* (preserve surrounding words and structure; the sentence already says "written for the first pair member (in `sites` order) that holds the allowance"). Also check the sentence B just rewrote ("A packaged member with a spent allowance blocks the pair unless another member's open update cycle renewed its allowance. A renewed member can take the request for that pair.") — keep it consistent with the implemented rule; it is already accurate, change it only if the pick-preference clause makes it inconsistent.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — the pair loop in `mergeVarietyFindings` (`:762-808`), `walkHolds`/`nonHolders` (`:774-788`), the pick at `:796`
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — the two `check.fix` cases and the criterion-4 describe
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — step 5
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (yours alone this wave): `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`.

Verification of the interplay before you commit — trace each locked case by hand: the criterion-4 quintet, the `check.fix F1` case (closed fresh peer first, open walk-holder second → request on the open member), the `check.fix F3` case (pooled + spent → one row, no request), the legacy both-spent case (two rows), the pooled-pair case (both rows through the unchanged fall-through tail). If any case contradicts the guidance in section 2, the case wins and you return a mismatch with the trace.

Creation commit: `8c032b5ef4` (your `git reset --soft` target if you set work aside). Must land first: nothing. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file. A planned test red once your code is correct is a mismatch returned to A. Reason: tests are locked; the exception is A's own cited correction.
- Do NOT change `holdsAllowance`, `walkHolds` or the fall-through tail. Reason: the criterion-4 outcomes pin them exactly. No exception.
- Do NOT touch `design-prep.ts` — a parallel worker owns it this wave. No exception.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base. Exception: none. To set work aside: commit it as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant, never around a secret or `.env`; no permitted formulation means a mismatch to A with the denial text verbatim. Name no env file path on a command line. There is no exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the two `check.fix` cases. Run them once to confirm red.
2. Implement both repairs.
3. Edit the step-5 recipient clause.
4. Run both commands in section 7 to green.
5. Commit once, e.g. `fix(repair-allowance-per-walk): pair routing prefers the open member and never rows a pooled peer (check.fix F1+F3)`.

Advisory size: 2 files and under 14 turns.

## 7. Commands

```
akrogon run-check --name r13-cf -- bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts -t "check.fix"
akrogon run-check --name r13-full -- bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts
```

Before the first run install dependencies once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

Both commands exit 0 (the second with every pre-existing case green), one commit holds the repair, and the four fill-in lines are completed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
