# U8: prepare-briefs.test.ts → in-process (runner-tests, D4, D8)

Worktree: `/home/ivan/.akrogon/worktrees/framework/runner-tests-u8` (detached at leaf HEAD 91b32414f). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 1. Goal

Convert `prepare-briefs.test.ts` (1647 lines) from spawned CLI calls to in-process `runMain` calls, and delete its `git init` spawn. Plan D4/D5/D8. `prepare-briefs.ts` already exports `main(args): Promise<number>` on this HEAD; `run-in-process.ts` exports `runMain(main, args, {repoRoot, specRoot, env?})` returning `{code, stdout, stderr}`.

## 2. Acceptance criteria

1. `runPrep`/`runSync`/`runScript` call `runMain` with the scripts' exported `main` (import `prepare-briefs.ts` `main` from `../scripts/prepare-briefs`, `batch-lane` `main` from `../../_shared/scripts/batch-lane`, `inject-context` `run` from `../../_shared/scripts/inject-context`). The `runScript(repo, [INJECT, ...])` call at ~1581 becomes `runMain(injectRun, rest-of-args-after-the-script-path, ...)`.
2. `makeRepo` drops the `git init` `Bun.spawnSync` (in-process binding replaces it — `runMain` binds the root via `setRepoRootOverride`; update the stale comment at ~61-63).
3. `recordOutcomes` (~line 443-463): replace its `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`/`process.chdir`/`resetRepoRootCache` juggling with `setRepoRootOverride(repo.root)` + `resetRepoRootCache()` + env pin in the same try/finally shape (keep `TAMDOMA_TEST_SPEC_ROOT` pin; `setRepoRootOverride` is imported from `../../_shared/libraries/repo-paths`). `process.chdir` is no longer needed — the override bypasses the env/cwd git-checkout guard.
4. Every `run*` call site becomes `await`-aware (tests become `async`).
5. `RunResult` shape `{code, stdout, stderr}` assertions stay identical; all existing expectations unchanged. No test case is added or removed.
6. Guard stays green: `bun test ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts`.

## 3. Read-first

- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (whole file)
- `.claude/skills/write-satellite-content/test/run-in-process.ts` (`runMain` signature and env option)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`setRepoRootOverride`)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` tail (`export async function main`)

## 4. Change list and needed interfaces

Owned path (this unit only): `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`

Interfaces (already on HEAD):
- `runMain(main, args, opts)` — `opts.repoRoot` = `repo.root`, `opts.specRoot` = `path.join(repo.root, '.spec')`. Returns `InProcessRun {code, stdout, stderr}`.
- `prepare-briefs` `main(['<network_id>'])`; `batch-lane` `main(['sync', manifestPath])`; `inject-context` `run([skill, handoffPath])` (argv without the script path element).

Subtlety: `runScript(repo, args)` is called with the script path as `args[0]` (`runScript(repo, [INJECT, skill, file])` at ~1581 and `[BATCH_LANE? check]` — audit all call sites; map each script path to its imported entry and pass the remaining args.

## 5. Do-not

- Keep exactly one nuance: this file previously spawned the CLI every call — per plan D8 the kept CLI smoke for prepare-briefs lives in `prepare-briefs-live-plan.test.ts` (unchanged), so ZERO spawn calls survive in this file. Do not leave a `Bun.spawnSync`/`spawnSync` behind.
- Do not change assertions, fixtures, or test names. Do not edit other files.
- A planned test that turns out wrong or red under correct code is a mismatch returned to me, never a test fix.
- Return a mismatch with evidence instead of widening scope; exception: revised brief.

## 6. Ordered steps

1. Install deps under the flock.
2. Swap imports: add `runMain`, script `main`s, `setRepoRootOverride`; drop `Bun.spawnSync` use.
3. Rewrite `runPrep`/`runSync`/`runScript` + `makeRepo` + `recordOutcomes` per criteria; make call sites async.
4. Run targeted tests.

Advisory: 1 file, ~20 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — all 30 cases green.
- `bun test ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` — green.
- `bun run hooks:typecheck` if present.

## 8. Done-when

Green, commit on detached HEAD with trailer `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts runner-tests D4/D8: CLI spawns replaced by in-process runMain; no expectation changed`, report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
