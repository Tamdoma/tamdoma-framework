# Unit 2 sub-brief: retire emdash-env.template and repoint the halt hint

Worktree: `/home/ivan/.akrogon/worktrees/framework/env-example-sources-u2` (created at leaf HEAD `77f7d1c9b0c6591f6db916a5860e03c07ab436fc`; dependencies: `bun install --frozen-lockfile --backend=copyfile` if your test commands need node_modules).
Unit-owned paths: `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template` (deletion), `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts`. Prerequisite: none.

## 1. Goal

Implement plan decisions D1, D2, D3: delete the retired env template and its pin test, repoint the preflight doc hint at the root `.env.example`, and drop the two hint-sentence assertions while keeping the code and env_var assertions.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template` is deleted (`git rm`).
2. `deploy-core.test.ts`: the whole `test("emdash env template carries all eight env names", async () => { ... });` block (at ~line 6432) is removed. Nothing else in the file changes.
3. `emdash-profile.ts`: `const EMDASH_ENV_DOC_HINT = " (values documented in .claude/skills/dev-cf-workers-deploy/data/emdash-env.template)";` becomes `const EMDASH_ENV_DOC_HINT = " (values documented in .env.example)";`. Both halt call sites stay untouched.
4. `emdash-profile.test.ts`: the line `expect(empty.message).toContain(" (values documented in .claude/skills/dev-cf-workers-deploy/data/emdash-env.template)");` (~line 460) is deleted and the line `expect(halt.message).toContain(" (values documented in .claude/skills/dev-cf-workers-deploy/data/emdash-env.template)");` (~line 557) is deleted. The `expect(...code)` and `expect(...context.env_var)` assertions beside them stay. Nothing else in the file changes.
5. `grep -rn "emdash-env.template" .claude` from the worktree root returns no hits (exit 1) — but see Do-not: the final leaf-wide grep is A's; yours must at least show no hits inside `.claude/skills/dev-cf-workers-deploy/`.
6. `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` passes.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (hint at ~139, halt sites ~151 and ~342)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (pin test ~6432-6446, inside the last describe)
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` (assertions ~460 and ~557)
- `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template` (the file being deleted)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Straight deletions plus a one-constant text change; no interfaces. The `readFile`/`path` imports in `deploy-core.test.ts` are used by many other tests — do not touch the import block.

## 5. Do-not, reasons and exceptions

- Do not add replacement assertions for the hint text anywhere: tests assert behaviour (halt code, `env_var`), not a doc sentence. The new hint wording is reviewed by a person, not tested.
- Do not delete any assertion other than the two `toContain` lines in criterion 4, and do not delete any test other than the pin test in criterion 2.
- Do not touch `.env.example`, `admin-session.ts`, `setup-claim.playwright.ts` or `secret-env/` — sibling unit owns them.
- Do not run `git stash` in any form: every worktree of this repo shares one stash. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 77f7d1c9b0c6591f6db916a5860e03c07ab436fc` and make the unit's returned commit once.
- Do not stop processes by command-line pattern; `akrogon stop-run <run-id>` only.
- A red or wrong planned check returns a mismatch with evidence, not a test fix; the exception is a revised brief from A.
- Restated: delete only what the criteria name, keep every code/env_var assertion, return mismatches instead of improvising.

## 6. Ordered steps

1. `git rm .claude/skills/dev-cf-workers-deploy/data/emdash-env.template` (criterion 1).
2. Remove the pin test block from `deploy-core.test.ts` (criterion 2).
3. Edit `EMDASH_ENV_DOC_HINT` (criterion 3).
4. Delete the two `toContain` lines in `emdash-profile.test.ts` (criterion 4).
5. Run the Commands below; paste results.

Advisory size: 4 files, under ~16 turns.

## 7. Commands

- `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` — must pass.
- `grep -rn "emdash-env.template" .claude/skills/dev-cf-workers-deploy/` — must return nothing.
- `bun run skills:typecheck` — must exit 0.

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite each `check <label>: <exit> <path>` line; read back with `akrogon log <path>`.

## 8. Done-when, evidence and report

All criteria hold, all commands pass, ONE commit on the detached HEAD (message like `refactor(env-example): retire emdash-env.template and point halt hints at .env.example`).

Your commit changes two existing test files, so its message MUST end with a final trailer block carrying one line per changed test file:
`Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts plan-issue env-example-sources D1: deleted the pin test for the deleted template file`
`Test-Change: .claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts plan-issue env-example-sources D3: deleted hint-sentence assertions, code and env_var assertions kept`

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
