# Worker brief 1 — U1 reproduction verdict and conditional fix (leaf homepage-zero-close)

Worktree: `/home/ivan/.akrogon/worktrees/framework/homepage-zero-close-u1`, created by A at commit `9bb4fb9fbe900230a04cb0ff43dfc5869449a31f` (leaf HEAD at wave start). Paths this unit owns: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`; it may reach `.claude/workflow/scripts/advance-phase.ts`, `.claude/workflow/scripts/rewind-phase.ts`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts` only when the red diff points there. It never owns the test file `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — tests are locked. No shared test resource; no prerequisite (wave 1).

## 1. Goal

Decide the fate of the red-first reproduction of #919 (plan decisions D1, D2, D5 of `plan.md` in the leaf folder — read it first): the committed test `#919 zero-close` either goes red on the current rebased head (then this unit diagnoses and fixes the cause, turning it green) or stays green (then this unit records non-reproduction with the entry stamps the run observed, and no product code changes).

## 2. Numbered acceptance criteria

1. The test `./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "#919 zero-close"` passes on the final state of this unit. Either it passed unchanged from the creation commit (verdict: did not reproduce) or a product-code fix made it pass (verdict: reproduced, cause named).
2. When a fix was needed: the report names the cause in one paragraph — which line or mechanism let the re-entry read the earlier entry's `phase_entered_at` or otherwise keep the stale pending row — and the fix is the smallest change turning the test green, in priority order design-prep.ts same-entry/rewrite logic, then advance-phase.ts checkManifestRule, then rewind/checkpoint stamping.
3. When green from the start: the report states the reported failure did not reproduce and names the observed entry stamps (the original entry stamp e1, the rewound stamp e2, the re-entry stamp e3, read from a scratch rerun or the test flow) — the brief criterion's branch B,C requirement.
4. The full file `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` stays green end to end (82 + 1 tests).
5. No test file changes of any kind. A worker writes and edits no test: a planned test wrong or red once the code is correct returns a mismatch, never a test fix.
6. One commit if product code changed (message in repo style, e.g. `fix(design-prep): <cause>`); zero commits and an explicit "no product change" line when the verdict is non-reproduction.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-repair-loop/homepage-zero-close/homepage-zero-close/plan.md` (decisions D1–D7, criterion verification, red run evidence)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-repair-loop/homepage-zero-close/homepage-zero-close/brief.md` and `design.md`
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — the test `#919 zero-close` inside `describe("design-phase close survives pruned handoffs")` and its helpers (`readEnteredAt`, `rewind`, `seedCompletedPhotoGate`, `advanceBare`, `closeFixture`, `prep`, `close`)
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — the manifest rewrite block (`priorGeneration`/`sameEntry`, near line 940)
- `.claude/workflow/scripts/advance-phase.ts` (`checkManifestRule`, plain-phase close branch), `.claude/workflow/scripts/rewind-phase.ts`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`rewindChecked`, `advanceFromChecked` — both stamp fresh `phase_entered_at`)
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`

## 4. Change list and needed interfaces

Expected verdict per the planning evidence: green (the same chain ran green in a planning prototype on the pre-rebase tree, and the rebase touched only unrelated seed-fits-emdash files). If green:

- No file changes at all.
- Run the test once more to capture the stamps. The stamps are not printed by the test; derive them by reading the test flow: e1 is the workspace state's `phase_entered_at` before the original close, e2 after the rewind, e3 after the photo-gate advance. The simplest honest capture: copy the test file to a scratch path outside the repo (e.g. `$TMPDIR/zero-close-probe/` — never `/tmp` fixed names inside the repo), add console.log of the three stamps, run the copy from the worktree with `bun test <abs path> -t "#919 zero-close"`, and quote the three numbers in your report. The scratch copy is throwaway evidence, not a test edit; the committed test file stays byte-identical. If the copy's relative imports break outside the test tree, instead report the stamps as "not directly observable; e3 > e1 proven by the passing assertions" — that is acceptable evidence.

If red:

- Diagnose with the actual failing assertion and the sandbox state; the leaf worktree is not yours, everything happens in `homepage-zero-close-u1`.
- Fix at the pointed layer per the priority order; never weaken an existing assertion.
- The fix commit carries no `Test-Change:` trailer unless you change a test file — you never do (tests are locked).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file (`test/`, `tests/`, `*.test.*` paths) — tests are locked after planning; a wrong or red planned test is a mismatch returned to A. Exception: the throwaway scratch copy for stamp capture, which lives outside the repo and is never committed.
- Do NOT edit `.claude/skills/design-satellite-homepage/SKILL.md` — that is unit 2's path in its own worktree.
- Do NOT edit `run-satellite-live-replay.ts` or `replay-no-design.test.ts` — design binding exclusion.
- Do NOT weaken or remove an existing assertion anywhere — the fix must turn the reproduction green while every existing test stays green.
- Do NOT run any `git stash` subcommand — every worktree of a repo shares one stash; to check behavior on the base use a second worktree. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 9bb4fb9fbe900230a04cb0ff43dfc5869449a31f` and make the unit's one commit.
- You write no command that waits on a human; you write no poll or sleep loop; a slow command runs once in the foreground with the tool timeout set above its expected run time. You re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. You name no env file path on a command line, and a value you need that is not declared is a mismatch, not a formulation to work around. Reason: no human answers a seat's command, and a worker reads only its brief; there is no exception.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read `plan.md`, `brief.md`, `design.md` in the leaf folder, then the test and `design-prep.ts`'s rewrite block.
2. Install dependencies: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree (skip if node_modules already present and complete).
3. Run the section-7 targeted command; read the result.
4. Branch on verdict: green → stamp capture per section 4, no code change; red → diagnose, fix at the pointed layer, iterate to green.
5. Run the full test file command; iterate to green.
6. Commit if there is a fix (one commit); report per section 8.

Advisory size: about 1 file changed (most likely zero) and under 40 turns.

## 7. Commands

Targeted tests (each through `akrogon run-check --name <label> -- <cmd>`, cite the printed `check <label>:` line):

```
bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "#919 zero-close"
```

Full-file regression (must stay green):

```
bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts
```

Both run from your worktree root. The whole file takes under a minute.

## 8. Done-when, evidence and report

Verdict recorded (reproduced with named cause, or non-reproduction with entry stamps), criterion commands green, commit ID returned or "no product change" stated. Report with `hc send` to your parent when done or stuck. End the concrete brief with these four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
