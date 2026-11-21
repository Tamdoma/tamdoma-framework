# Brief 2: U2 test-satellite-network-blueprint.ts (D2)

## 1. Goal
D2: remove the hand-copied pin check `validateV2SkillPins` and its helpers from `.claude/workflow/scripts/test-satellite-network-blueprint.ts`. `contracts:verify` stays the one live-pin-vs-oracle comparison.

## 2. Acceptance criteria
1. Removed:
   - `validateV2SkillPins` (:467-478) and its `validateV2SkillPins(),` entry in `run()` (:788)
   - `V2_MOVED_PIN_LINES` with its comment (:457-465)
   - `pinLines` (:453-455) and `gitOutput` (:450-452)
   - the `AKROGON_BASE` const and its comment (:358-361)
   - `satelliteV2SkillNames` (:77 onward, used only by `validateV2SkillPins`)
   - `execFileSync` from the `node:child_process` import, keeping `spawnSync`
2. Kept: `REPO_ROOT`, `extractFrontmatter` and `isFrontmatterError`, which other code uses. Before deleting any identifier, grep it and remove only what has no other use.
3. `bun run test:satellite-network-blueprint` exits 0 and prints no `v2-skill-pins` line. `bun run hooks:typecheck` passes.

## 3. Read-first list
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` lines 1-12, 70-95, 350-480, 780-800
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
- Owned path: `.claude/workflow/scripts/test-satellite-network-blueprint.ts`. No prerequisite and no shared test resource.
- Worktree: `/home/ivan/.akrogon/worktrees/framework/recorded-pin-tests-u2`, created at `804682791`.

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
1. Grep each identifier in criterion 1 to confirm it has no other use, then delete.
2. Run `akrogon run-check --name u2-satbp -- bun run test:satellite-network-blueprint`. Expect exit 0 and no `v2-skill-pins` in the output.
3. Run `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`. If this script is outside that tsconfig, say so and also run `bunx tsc --noEmit -p tsconfig.hooks.json` only if it covers the file.
4. Commit. This is not a test file under the trailer rule, so add a Test-Change trailer only if `src/test-files.ts`-style naming matches it. When unsure, add one.

Advisory size: 1 file, under 8 turns.

## 7. Commands
- `bun run test:satellite-network-blueprint`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Run the configured setup first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"`.

Return one commit (its ID). Its message ends with one `Test-Change: <exact path> <source and reason>` trailer per changed existing test file, with source "recorded-pin-tests design, Pin-test duplicates option a". Add no co-author line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
