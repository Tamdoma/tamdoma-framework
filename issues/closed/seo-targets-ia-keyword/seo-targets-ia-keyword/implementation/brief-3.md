# Brief 3 (U3): remove the test-verify title tag cap

## 1. Goal

Plan decision D9 (seed decision #707 item 4): no 60-character title tag failure remains in test-verify. The description cap of 160 stays at every site.

## 2. Numbered acceptance criteria

1. `.claude/skills/test-verify/scripts/meta-plan-summary.js` no longer has `TITLE_CAP` (about :7) or the `META_PLAN_TITLE_OVERCAP` push (about :23). The description cap logic is unchanged.
2. `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`:
   - The title length assertion (about :74, "assert title length is at or below 60 characters…") is gone.
   - The `META_TITLE_OVERCAP` FAIL line (about :90) is gone.
   - Its Repairs row (about :112) is gone.
   - Every description cap line stays.
3. `.claude/skills/test-verify/scripts/verify-spec-contracts.ts` (about :142): the `specRequires(spec, failures, 'title cap', '60 characters')` requirement is gone. The description cap requirement (about :143) stays. If the script checks that each FAIL code has a Repairs row, or the reverse, keep that check and leave it green.
4. A already committed the test side:
   - `test-verify/test/meta-content-coverage.test.ts` now expects no plan violation for a 69-character title. It is red until criterion 1 lands.
   - `test-verify/scripts/test-meta-content-coverage-cases.ts` no longer has the over-cap case or its emitter.
   - Both commands in section 7 must be green.

## 3. Read-first list

- The three files above.
- `.claude/skills/test-verify/test/meta-content-coverage.test.ts`, test "meta-plan-summary emits plan rows and rendered rows, with no title tag length violation".
- `.claude/skills/test-verify/test/spec-contracts.test.ts:70-125`. The real spec must pass `checkMetaContentCoverageSpec`.
- `/home/ivan/.akrogon/releases/47bca6c1c62a3e6e320179a7a98baf54443d1922/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owned paths: `meta-plan-summary.js`, `meta-content-coverage.md` and `verify-spec-contracts.ts` under `.claude/skills/test-verify/`.
- Must land first: nothing (A's test commits are already on the base). Shared test resource: none.
- Worker worktree created at commit: `4aeece61cea7e17d354b64b752a3477453e20af9`.

## 5. Do-not, reasons and exceptions

- Do not edit any test or the cases script (`test-meta-content-coverage-cases.ts`). Tests are locked, and A already made the test change.
- Do not change description caps, H1 checks or the rendered-title equality check (`meta-content-coverage.md` about :79). Only the title length cap goes.
- Never run any `git stash` subcommand. Every worktree shares one stash. To set work aside, make a WIP commit, and before returning run `git reset --soft <creation commit>` and make one commit.
- Exception to all of the above: a revised brief from A.

Reasons restated: locked tests, a scope limited to the title cap, and a shared stash. The only exception is a revised brief from A.

## 6. Ordered steps

1. Install deps: `bun install --frozen-lockfile --backend=copyfile`.
2. Edit the three files per criteria 1-3.
3. Run section 7 until green.
4. Commit once: `fix(test-verify): no title tag length cap`. Add no trailers and no co-author line.

Advisory size: 3 files, under 12 turns.

## 7. Commands

- `akrogon run-check --name u3-meta-coverage -- bun run test:meta-content-coverage`
- `akrogon run-check --name u3-spec-contracts -- bun run test:verify-spec-contracts`

## 8. Done-when, evidence and report

Done when both commands are green and one commit exists. Cite each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
