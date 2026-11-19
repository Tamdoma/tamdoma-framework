# Final check B: temp-root-restore (#705)

Checked 2026-11-19 at HEAD 682e96b9e.

- X1 (item 7, will not work as written). A case that "always times out" inside the discard suite's own tests is a failing case, so `test:satellite-update-discard` goes red on every run. The timing-out pair must live in a fixture file the suite glob does not pick up (`bun test ./.claude/skills/admin-satellite-discard/test/` runs every `*.test.ts` there, `package.json:201`), run by a child `bun test` with its own short `--timeout`. The parent test asserts that case 1 failed by timeout and case 2 passed.
- X2 (item 1, trap). The preload is global (`bunfig.toml` `[test] preload`), so the new `afterEach` restores env after every case in every test file, not only the 122 importers. 105 `*.test.ts` files set `CLAUDE_PROJECT_DIR`, the spec-root env or a root override themselves (grep today: `process.env.CLAUDE_PROJECT_DIR =`, `setTestSpecRoot(`, `setRepoRootOverride(`). Any file that binds env inside one case body and relies on it in a later case breaks. I found no lazy `??= createTempProjectRoot` pattern, but did not read the 105 files. Done-criterion needed: the whole `framework:verify` is green, not only the new tests.
- X3 (item 1, gap). `setRepoRootOverride` is a process-wide override that is not env (`.claude/skills/_shared/libraries/repo-paths/index.ts:14-16`). The per-case baseline saves two env keys only, so an override leaked by a timed-out case still reaches the next case. Either the baseline covers it or the leaf names it as residual.
- X4 (item 1, evidence scope). M7 was measured on a scratch file. The suites run with `--isolate` (`package.json:201`). The preload test should run under the same flag, because `--isolate` gives each file a fresh global object.

No defect in items 2 to 6. Item 2 without a stack is safe only because item 1 resets env before the next create. The leaf should say the two parts depend on each other.
