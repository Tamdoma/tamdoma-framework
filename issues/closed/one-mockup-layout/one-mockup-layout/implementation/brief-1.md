# Brief 1: U1 active-set typed flat-dir halt

## 1. Goal
Plan D1, D2 (plan.md in this folder). A plan-less flat `deliverables/design/mockups` variants dir makes `readActiveSet` (and its CLI) throw a typed error naming `deliverables/design/mockups/<project>/`. Every other dir keeps today's behaviour.

## 2. Acceptance criteria
1. `readActiveSet({variantsDir: <...>/deliverables/design/mockups})` with no explicit assignments path and no in-dir `_variant-assignments.yaml` throws an Error whose `code === 'MOCKUPS_FLAT_DIR'` and whose message contains `deliverables/design/mockups/<project>/`.
2. The active-set CLI on that dir exits non-zero with that text on stderr (an uncaught throw does this; add no catch).
3. Explicit assignments path on the flat dir is honoured; a flat dir with its own in-dir plan keeps its set; a plan-less project dir returns `{selection:null, artifacts:[]}`; a project dir finds its workspace-derived plan.
Planned test (already committed, do not edit): `.claude/skills/_shared/scripts/active-set-layout.test.ts`. Today: 2 fail, 4 pass. Target: 6 pass.

## 3. Read first
- `.claude/skills/_shared/scripts/active-set.ts` (whole, 194 lines; `resolveAssignmentsPath` at 58-70).
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/types.ts` (`CoverageHalt`: the repo's typed-error pattern to copy).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces
Owns: `.claude/skills/_shared/scripts/active-set.ts` only. No prerequisite. No shared test resource. Worktree created at commit f6c9b3b77427191f85ac43cc4a7e694ed508765d.
- Export `class MockupsLayoutError extends Error` with `readonly code = 'MOCKUPS_FLAT_DIR'`, constructor `(variantsDir: string)`, `name = 'MockupsLayoutError'`, message: `${variantsDir} is the flat mockups directory and holds no _variant-assignments.yaml; mockups belong in deliverables/design/mockups/<project>/`.
- Export `isFlatMockupsDir(dir: string): boolean`: `normalizeSlashes(resolve(dir))` ends with `/deliverables/design/mockups`.
- `resolveAssignmentsPath`: explicit path → in-dir plan → `if (isFlatMockupsDir(variantsDir)) throw new MockupsLayoutError(variantsDir)` → today's derivation. Strict types on every new value.
Unit U2 (later wave) will import both exports from `../../skills/_shared/scripts/active-set`; keep these exact names.

## 5. Do-not, reasons and exceptions
- Do not add a catch in any consumer (coverage-core, stage-publish-set, check-review-evidence, review-variants, select-mockup): design says no consumer catches the halt.
Standing exclusions:
- Never run any `git stash` subcommand: every worktree of this repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, make a WIP commit; before returning, `git reset --soft f6c9b3b77427191f85ac43cc4a7e694ed508765d` and make the unit's one returned commit.
- Write and edit no test file. A planned test that stays red once your code is correct, or looks wrong, is a mismatch you return to A with evidence (failing output, the code, the smallest brief correction).
- Do not change scope, an interface, or files outside "Owns". Return a mismatch instead. Exception: a revised brief from A.
- Stop no process by command-line pattern (pkill -f, killall). Use `akrogon stop-run <run-id>`.
- No new dependency, no comments on unchanged code, no fallback or broad try/catch.
Reasons and exceptions restated: the stash is shared across worktrees (no exception); tests are locked after planning (exception: none for workers); scope is the plan's (exception: a revised brief from A).

## 6. Ordered steps
1. Edit active-set.ts per section 4 (criteria 1-3).
2. Run the targeted test; all 6 green.
3. Commit (typecheck and other checks are run by A).
Advisory size: 1 file, under 8 turns.

## 7. Commands
First: `bun install --frozen-lockfile --backend=copyfile` in the worktree.
- `akrogon run-check --name u1-active-set -- bun test --isolate ./.claude/skills/_shared/scripts/active-set-layout.test.ts`
- `akrogon run-check --name u1-lens -- bun test --isolate ./.claude/skills/dev-lens-connector/test/mockups-layout-publish.test.ts` (should go green from this change alone)

## 8. Done-when, evidence and report
Both commands exit 0. Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Commit one commit (no Co-Authored-By line, no Test-Change trailer needed since you touch no test). Return the commit ID and this report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
