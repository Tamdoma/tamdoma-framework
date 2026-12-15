# Implementation report: lint-orphan-expressions

## Change

- `biome.json` only (commit `a3650fb276f2681f70acedfbb1b4632df95eb476`, "config: fail lint on orphaned expressions"): added `linter.rules.suspicious.noUnusedExpressions: "error"` beside `recommended` and `a11y`, and added `".claude/**/*.test.mjs"` to `files.includes` before `"!**/node_modules"`. No new test, script or check. `learnings/` unchanged per design.

## Refresh

- Prior base `3a145c8fd0d1690b3b8d8f0fd171174fcd0b5776`, new base `c8c7639cabeba77f88c24621c11ab1d3038c0cde` (`origin/main` after fetch). Prior head `3a145c8fd0d1690b3b8d8f0fd171174fcd0b5776` (no leaf commits), new head `c8c7639cabeba77f88c24621c11ab1d3038c0cde` after rebase. Second refresh after committing moved nothing. Committed head `a3650fb276f2681f70acedfbb1b4632df95eb476`.

## Criterion proofs (all on committed head `a3650fb276f2681f70acedfbb1b4632df95eb476` unless noted)

1. Criterion 1: `akrogon run-check --name criteria1-lint-head -- bun run lint` → exit 0, `Checked 1970 files`. Log: `implementation/check-criteria1-lint-head-1797149853836-729501.log`. Zero rule hits in lint scope, so no outside-ownership file to report.
2. Criterion 2, base config (red before): scratch tree under `$TMPDIR` holding copies of leaf `package.json`, base `biome.json` (`c8c7639cab:biome.json`), `.claude/scripts/file-url-pathname.grit`, symlinked `node_modules`, empty target dirs, the historical orphan `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts` from `git show 7be24fe431^:` and a copy of `.claude/skills/dev-build-astro/test/site-url-env.test.mjs` with `("orphan %s", async (v) => { await Promise.resolve(v); });` appended at line 35. `akrogon run-check --name criteria2-base-head -- sh -c 'cd <scratch> && bun run lint'` → exit 0, `Checked 1 file`, no diagnostic. Log: `implementation/check-criteria2-base-head-1797149866717-730847.log`.
3. Criterion 2, leaf config (green after): same scratch tree with leaf `biome.json` copied in. `akrogon run-check --name criteria2-leaf-head -- sh -c 'cd <scratch> && bun run lint'` → exit 1, `Checked 2 files`, `Found 2 errors`, with `lint/suspicious/noUnusedExpressions` at `wrangler-replay.test.ts:103:1` and `site-url-env.test.mjs:35:1`. Log: `implementation/check-criteria2-leaf-head-1797149868583-731140.log`. Scratch tree discarded after the runs; no test joins the suite.
4. Supporting kept test: `akrogon run-check --name lint-error-level-head -- bun test --timeout=10000 --isolate ./.claude/hooks/tests/lint-error-level.test.ts` → exit 0, 2 pass, 0 fail, no edit. Log: `implementation/check-lint-error-level-head-1797149870520-731453.log`.
5. Full checks: `akrogon verify` on head `a3650fb276f2681f70acedfbb1b4632df95eb476` → `verify cheap: 0`, `verify leaf a3650fb276f2681f70acedfbb1b4632df95eb476: green`. Logs: `implementation/check-setup-1797149839978-727488.log`, `implementation/check-cheap-1797149848551-727488.log`.

Pre-commit runs of proofs 1-4 on the same `biome.json` content gave identical results (`check-criteria1-lint-1797149816722-723859.log`, `check-criteria2-base-1797149823005-724960.log`, `check-criteria2-leaf-1797149824852-725252.log`, `check-lint-error-level-1797149826822-725566.log`).

## Timing, limitations

- No command was sized minutes, hours or unknown. Lint runs took about 1 second and the scratch lint runs under 10ms of Biome time. No paid session ran.
- The rule stops only the partial-cut orphan shape. Whole-invocation removal, duplicated describes and per-file count checks stay uncovered, per design, so the lesson line and history file are unchanged. `.claude/**/*.test.js` stays out of lint scope per design.
- No doc is affected by this diff.
