# Brief 1: U1 skill-effort-pins.test.ts (D1)

## 1. Goal
D1: `.claude/hooks/tests/skill-effort-pins.test.ts` keeps only the test `make-batch-slots.sh regenerates the committed slots byte-identically`, and that test no longer compares pins with the effort oracle. `contracts:verify` (`collectEffortOracleFindings`, contracts-verify.ts:562) is the one live-pin-vs-oracle comparison and still catches the bug the removed tests duplicated.

## 2. Acceptance criteria
1. The file holds exactly one `test(...)`, the byte-identity test. It keeps `Array.from({ length: 11 }, ...)`, the regeneration and `expect(regenerated.equals(committed)).toBe(true)`.
2. Removed: `SkillPin`, `expectedModel`, `expectedEffort`, `pinField`, `scanSkillPins`, `assertSkillPins`, `EXPECTED_SONNET_MODEL`, the import from `contracts-verify`, the tests `assertion rejects a wrong pin in a fixture tree`, `assertion rejects a wrong model pin in a fixture tree`, `live pins match the effort oracle` and `scan ignores nested SKILL.md files`, and inside the kept test the two `expect(pinField(...)).toBe(expectedModel/expectedEffort(...))` lines plus the now-unused `content` variable.
3. `bun test --isolate ./.claude/hooks/tests/skill-effort-pins.test.ts` reports 1 pass, 0 fail. `bun run hooks:typecheck` passes.

## 3. Read-first list
- `.claude/hooks/tests/skill-effort-pins.test.ts` (whole file, 187 lines)
- `.claude/workflow/scripts/contracts-verify.ts:555-683` (what still catches the bug, read only)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
- Owned path: `.claude/hooks/tests/skill-effort-pins.test.ts`. No prerequisite and no shared test resource.
- Worktree: `/home/ivan/.akrogon/worktrees/framework/recorded-pin-tests-u1`, created at `804682791`.
- Keep the `fs`, `os`, `path`, `execFileSync`, `afterAll`, `expect` and `test` imports and `REPO_ROOT`/`cleanupPaths`/`afterAll` only where the kept test still uses them. Drop anything unused.

## 5. Do-not, reasons and exceptions

- Edit only the paths this unit owns. Other units edit other files in parallel. Exception: none. A scope or interface conflict comes back to A as a mismatch with evidence (the conflicting line, the actual code, the smallest brief correction).
- Do not edit any recording or fixture file under `.claude/hooks/tests/fixtures/`. The design forbids hand-patching recordings. Exception: none.
- Do not edit `contracts-verify.ts`, `contracts-verify.test.ts`, any `SKILL.md` or the slot pool. They are out of scope, and some belong to fable-design-pins. Exception: a temporary deliberate-break edit to a `SKILL.md` that step 6 names, reverted with `git checkout --` before committing.
- Add no new test case, helper module or abstraction. The unit only removes code or changes where a pin is read from. Exception: none.
- Never run any `git stash` subcommand. Every worktree of this repo shares one stash, so a pop can lift a sibling worker's edit. To set work aside, make a WIP commit. Before returning, run `git reset --soft <creation commit>` and make the unit's one returned commit.
- Never stop a process by command-line pattern (`pkill -f`, `killall`). Use `akrogon stop-run <run-id>`.
- Do not run `akrogon verify` or the whole suite. A runs those.

Reasons restated: parallel workers share the repo, recordings are frozen evidence, and scope is locked by the design. The only exceptions are the temporary pin break and a revised brief from A.

## 6. Ordered steps
1. Edit the file per criteria 1-2.
2. Run `akrogon run-check --name u1-pins -- bun test --isolate ./.claude/hooks/tests/skill-effort-pins.test.ts`. Expect 1 pass.
3. Run `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`. Expect exit 0.
4. Commit.

Advisory size: 1 file, under 8 turns.

## 7. Commands
- `bun test --isolate ./.claude/hooks/tests/skill-effort-pins.test.ts` (the `./` prefix is required: without it bun treats the path as a name filter)
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Run the configured setup first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"`.

Return one commit (its ID). Its message ends with one `Test-Change: <exact path> <source and reason>` trailer per changed existing test file, with source "recorded-pin-tests design, Pin-test duplicates option a". Add no co-author line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
