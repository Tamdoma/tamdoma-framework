# Brief r13c — check.fix round-3 repair of re-check F1: affected-site scope at request creation and folding (leaf repair-allowance-per-walk)

## 1. Goal

Repair review-B re-check round-3 F1 in `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` plus the step-5 wording: the affected-site scope must gate request creation and folding so no unserviceable request is ever written. An outside-only pair is recorded as blocked rows for operator disposition. Count-only routing when the scope covers the full network must be preserved. The red-first regression case is committed — your job is the product repair only.

## 2. Numbered acceptance criteria

1. `mergeVarietyFindings` gains a fifth optional parameter `inScope` (a `ReadonlySet<string>` or null). Null means no scoping (legacy behavior — every existing test without the argument keeps passing unchanged).
2. The verify call site at `:1186` passes the already-computed `affected` set (`:929`) as the scope. In-cycle, `affectedSites` returns exactly the open ledger sites; with no cycle at all it returns every config site, so full-network operation is unchanged.
3. An outside-only pair — no member in scope — writes no request and does not fold; instead it is recorded as blocked rows for its members for operator disposition (same shape and spec_path as the existing fall-through rows: `"08-review/variety-findings.json"`).
4. Request creation for a mixed/live pair never lands on an out-of-scope member: the count-holder fallback `pair.sites.find(holdsAllowance)` must not pick an out-of-scope member when scoping is active. (When scoping is active, in-scope ⟺ open cycle for ledger sites, so the first preference already covers open holders — the fallback scope gate is what keeps a count-holding out-of-scope member from receiving the request.)
5. The fold path never delivers reasons to an unserviceable request. With creation scope-gated and per-site findings inherently in-scope (an out-of-scope failed review halts PEER_REVIEW_STALE before the merge), this is a structural consequence — verify it by tracing, and keep the existing round-2 fold machinery coherent with it.
6. The committed case `check.fix round-2` passes; every other case in `all-kind-review.test.ts` (all 5 criterion-4 cases, both round-1 `check.fix` cases, every pre-existing case) stays green. You write and edit no test.
7. `rendered-review-verify.md` step 5: align the recipient/fallback wording with the repaired scope — the merge applies the walk's affected-site scope, an outside-only pair is recorded without a repair request, and the count-only fallback applies when the scope covers the full network. Clause-level edits only; preserve the surrounding structure.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `mergeVarietyFindings` `:711-830`, the call site `:1186`, the `affected` computation `:929`
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `affectedSites` at `:143-148`
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — the `check.fix round-2` case and the criterion-4 describe
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — step 5
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (yours alone): `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`.

The interface change — the fifth optional `inScope` parameter on `mergeVarietyFindings` — is pre-authorized by this brief: it is inherent to the committed regression case, which already passes it. Tests calling with fewer arguments must keep passing unchanged.

Creation commit: `1740fbc068` (your `git reset --soft` target if you set work aside). Must land first: nothing. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file. A planned test red once your code is correct is a mismatch returned to A. Reason: tests are locked; the exception is A's own cited correction — note the round-2 correction already landed as commit `1740fbc068`, so do not re-correct it.
- Do NOT change `holdsAllowance`, `walkHolds`, the poison branch or the fall-through tail's row shape. Reason: the locked outcomes pin them. Exception: the fall-through path may be reused or shared for the outside-only recording (criterion 3) — extracting a shared helper is fine.
- Do NOT change `affectedSites` in `update-cycle.ts` or anything in `design-prep.ts`. No exception.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base. Exception: none. To set work aside: commit it as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant, never around a secret or `.env`; no permitted formulation means a mismatch to A with the denial text verbatim. Name no env file path on a command line. There is no exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the round-2 case and `affectedSites`. Run the case once to confirm red.
2. Implement the scope parameter and the pair-loop gate; wire the call site.
3. Edit the step-5 wording.
4. Trace by hand: the round-2 case; the criterion-4 quintet (no scope argument — null behavior); the round-1 `check.fix F1` and `F3` cases; a full-network walk (scope = all sites).
5. Run both commands in section 7 to green.
6. Commit once, e.g. `fix(repair-allowance-per-walk): affected-site scope gates repair-request creation and folding (check.fix F1 round 3)`.

Advisory size: 2 files and under 14 turns.

## 7. Commands

```
akrogon run-check --name r13c-f1 -- bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts -t "round-2"
akrogon run-check --name r13c-full -- bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts
```

Before the first run install dependencies once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

Both commands exit 0 (the second with every pre-existing case green), one commit holds the repair, and the four fill-in lines are completed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
