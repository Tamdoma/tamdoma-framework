# Brief 1: shared wrangler-shim invocation builder (plan U3, decisions D6–D8)

## 1. Goal

Every generated wrangler wrapper invokes the bun running the suite by quoted absolute path, from one shared builder (leaf plan D7/D8). Worktree: `/home/ivan/.akrogon/worktrees/framework/test-path-fixes-u1` (detached at `2994f414bf`).

## 2. Acceptance criteria

1. `createFixture` (replay default and static stub bodies, `wrangler` + `wrangler.cmd`) and `createShutdownFixture` (`wrangler` + `wrangler.cmd`) in `test/_helpers/site-fixture.ts` invoke `"<process.execPath>" "<shimPath>" "$@"` / `"%*"` via one exported builder; each keeps its existing prefix lines (`WRANGLER_REPLAY_CASE` defaults, calls-log `echo`, `--config` capture block, env assignments).
2. `writeWranglerWrapper` in `deploy-core.test.ts` uses the same builder for both forms, keeping its env-set prefixes.
3. No file contains a bare `bun "<interp>"` invocation; `/bun\s+["'`]\$\{/` matches nowhere in the two files.
4. Planned tests (already committed, do not edit) go green: `wrangler runs the project-local binary with a wrangler-free PATH`, `every generated wrapper invokes the running bun by quoted absolute path and keeps its prefixes` in `deploy-core.test.ts`; `shutdown runs the project-local wrangler, never PATH` in `shutdown-core.test.ts`.

## 3. Read-first list

- `test/_helpers/site-fixture.ts` — the two fixture writers (lines ~185–215 and ~295–320).
- `deploy-core.test.ts` — `writeWranglerWrapper` (~line 75), the new tests at file end, `plantDecoy`.
- `ponytail.md` in the plan-issue skill folder is not needed; apply senior-dev judgment directly.

## 4. Change list and interfaces

- Add to `test/_helpers/site-fixture.ts`: `export const wranglerShimInvocation = (shimPath: string): { sh: string; cmd: string } => ({ sh: \`"${process.execPath}" "${shimPath}" "$@"\`, cmd: \`"${process.execPath}" "${shimPath}" %*\` });`
- `createFixture`: replace `WRANGLER_REPLAY_CASE="\${WRANGLER_REPLAY_CASE:-p1-deploy-first}" bun "${shimPath}" "$@"` and the static `printf` fallback path — only the replay line's `bun "${shimPath}" "$@"` becomes `wranglerShimInvocation(shimPath).sh`; the static `printf` body does NOT invoke bun (it exits inline), keep it unchanged; both `wrangler.cmd` writes' `bun "${shimPath}" %*` become `wranglerShimInvocation(shimPath).cmd`.
- `createShutdownFixture`: same replacement in `wrapperBody` (`...p1-deploy-existing..." bun "${shimPath}" "$@"` → `${tail}` via builder) and its `wrangler.cmd`.
- `deploy-core.test.ts`: import `wranglerShimInvocation` in the existing site-fixture import; `writeWranglerWrapper` replaces both `bun "${shimPath}" …` with `${wranglerShimInvocation(shimPath).sh}` / `.cmd`.
- Owned paths: `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts`, `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`. No shared test resource. Lands last (U1, U2 already on the branch).
- The static-stub `wrangler.cmd` in `createFixture` does currently write `bun "${shimPath}" %*` even for `kind: "static"` — that line is invoked only via cmd on Windows, and it must still switch to the builder for consistency (the criterion says every wrapper the fixtures generate).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test expectation or add tests — planned tests are locked; a wrong/red planned test means return a mismatch.
- Do NOT touch `project-wrangler.fixtures.ts`, `wrangler-runner.ts`, `wrangler-shim.mjs`, production deploy code, or `verify-lighthouse-floor.js` — locked design scope.
- Do NOT remove the static-stub `printf` body or change replay-case defaults — they are the behavior under test.
- Do NOT run `akrogon verify` or any suite beyond section 7 — A owns those.
- Exception to every exclusion: a revised brief from A authorizing the change.

## 6. Ordered steps (~2 files, ~8 turns)

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (fresh tree, no node_modules).
2. Edit `site-fixture.ts` (criterion 1): add the builder export, re-point all four invocation sites.
3. Edit `deploy-core.test.ts` (criterion 2): extend the site-fixture import, re-point `writeWranglerWrapper`.
4. Run the two `deploy-core.test.ts` planned tests (should go green).
5. Run the `shutdown-core.test.ts` targeted test (regression: shutdown wrapper also rebuilt).
6. Commit both files with the trailer in section 8.

## 7. Commands

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts -t 'wrangler runs the project-local binary|every generated wrapper'`
- `bun test ./.claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts -t 'shutdown runs the project-local wrangler'`

## 8. Done-when, evidence and report

All four section-7 tests pass; commit exists on the detached HEAD. Commit message trailer required (both files match the test path rule):

`Test-Change: .claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts brief test-path-fixes criterion 4; wrapper invocations re-pointed to the shared wranglerShimInvocation builder, no test expectation changed`
`Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts brief test-path-fixes criterion 4; writeWranglerWrapper re-pointed to the shared builder, no test expectation changed`

Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
