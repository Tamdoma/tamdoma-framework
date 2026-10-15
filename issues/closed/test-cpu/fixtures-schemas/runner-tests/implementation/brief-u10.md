# U10: content-batch-negative.test.ts + page-kind-brief-fields.test.ts → in-process (runner-tests, D4)

Worktree: `/home/ivan/.akrogon/worktrees/framework/runner-tests-u10` (detached at leaf HEAD 91b32414f). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 1. Goal

Convert `content-batch-negative.test.ts` and `page-kind-brief-fields.test.ts` spawn calls to in-process `runMain`. Plan D4. The four satellite scripts already export `main`/`run` on this HEAD; `runMain` lives in `./run-in-process.ts`.

## 2. Acceptance criteria

### content-batch-negative.test.ts
1. `runScript(repo, script, args)` (~line 241) becomes an async helper dispatching by script path: `PREP`→`import { main } from '../scripts/prepare-briefs'`, `ASSEMBLE`→`../scripts/assemble-page`, `FINALIZE`→`../scripts/finalize-network`, `VERIFY`→`../scripts/verify-network`, all via `runMain(main, args, {repoRoot: repo.root, specRoot: path.join(repo.root, '.spec'), env: <scrub>})`.
2. `scrubbedEnv` is replaced by `runMain`'s `env` option: `{ [BANNED_ENV_API_KEY]: undefined }` deletes the key during the call (keep the semantics of the existing scrub — check what `BANNED_ENV_API_KEY` is and map it through `env`).
3. `makeRepo`'s `git init` (~line 61) is deleted.
4. Call sites await; assertions unchanged.

### page-kind-brief-fields.test.ts
5. The `run(root, args)` helper splits: `[PREP, NETWORK_ID]` calls (~line 249) become `runMain(prepMain, [NETWORK_ID], {repoRoot: root, specRoot: path.join(root, '.spec')})`; the `[INJECT, ...]` call (~line 259) STAYS a real `spawnSync("bun", [INJECT, ...])` CLI run — inject-context's external boundary is asserted here.
6. `seedRepo`'s `git init` (~line 105) is deleted.
7. No test case added/removed; assertions unchanged.
8. `no-test-respawn.test.ts` green — the kept `inject-context` spawn is a product script path, not banned.

## 3. Read-first

- Both test files (whole)
- `.claude/skills/write-satellite-content/test/run-in-process.ts`
- Script tails: `../scripts/{prepare-briefs,assemble-page,finalize-network,verify-network}.ts` exported `main` signatures (`assemble-page` main is sync, returns number; others return `Promise<number>`).

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/write-satellite-content/test/content-batch-negative.test.ts`
- `.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts`

Interfaces on HEAD: `runMain(main, args, {repoRoot, specRoot, env?})` — `env` values `undefined` delete the var for the call's duration and restore after.

## 5. Do-not

- No zero-spawn drift in `page-kind-brief-fields`: its INJECT call must remain a real process.
- No assertion/test-name changes; no edits elsewhere.
- A planned test red under correct code is a mismatch returned to me.
- Return a mismatch with evidence; exception: revised brief.

## 6. Ordered steps

1. Install deps under the flock.
2. content-batch-negative: dispatch helper, env scrub option, drop git init.
3. page-kind-brief-fields: PREP in-process, INJECT stays CLI, drop git init.
4. Run targeted tests.

Advisory: 2 files, ~15 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/content-batch-negative.test.ts ./.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts`
- `bun test ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts`
- `bun run hooks:typecheck` if present.

## 8. Done-when

Green, commit on detached HEAD with trailers
`Test-Change: .claude/skills/write-satellite-content/test/content-batch-negative.test.ts runner-tests D4: spawn→runMain, git init removed; no expectation changed`
`Test-Change: .claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts runner-tests D4: PREP→runMain, git init removed; no expectation changed`,
report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
