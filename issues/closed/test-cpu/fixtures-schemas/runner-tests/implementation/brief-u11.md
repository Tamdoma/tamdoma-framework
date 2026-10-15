# U11: verify-network.test.ts + finalize-network.test.ts → in-process (runner-tests, D4, D8)

Worktree: `/home/ivan/.akrogon/worktrees/framework/runner-tests-u11` (detached at leaf HEAD). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 1. Goal

Convert `verify-network.test.ts` (1883 lines) and `finalize-network.test.ts` (936 lines) to in-process `runMain` calls, keeping exactly one real CLI spawn per script inside each file (plan D8). Scripts already export `main` on this HEAD; `runMain` lives in `./run-in-process.ts` and returns `{code, stdout, stderr}`.

## 2. Acceptance criteria

### verify-network.test.ts
1. `runScript(repo, script, args)` (~line 436) becomes an async dispatch by script path: `VERIFY`→`import { main } from '../scripts/verify-network'`, `ASSEMBLE`→`../scripts/assemble-page` (sync main), `FINALIZE`→`../scripts/finalize-network`, `BATCH_LANE`→`../../_shared/scripts/batch-lane` — all through `runMain(main, args, {repoRoot: repo.root, specRoot: path.join(repo.root, '.spec')})`.
2. Exactly ONE test keeps a real `Bun.spawnSync([process.execPath, VERIFY, NETWORK_ID, handoff])` CLI run: the first verify test, `AC7.1 full pass writes repairs: []` (~line 464) — keep its `runVerify` on the spawn path for that call only (e.g. `runVerifyCli` beside the converted `runVerify`, used once). All other `runVerify`/`runScript` calls are in-process.
3. `makeRepo`'s `git init` (~line 80) is deleted; comment updated.
4. Call sites await; assertions unchanged; no test added/removed.

### finalize-network.test.ts
5. `runFinalize(repo)` (~388) and `runPrep(repo)` (~368) become `runMain(finalizeMain, [NETWORK_ID], {repoRoot: repo.root, specRoot: path.join(repo.root, '.spec')})` and the prep equivalent — EXCEPT one real CLI run kept: the first test `AC6.1 syncs the prep manifest and writes manifest plus refusals` (~line 434) keeps a spawned `runFinalize`.
6. `makeRepo`'s `git init` (~line 72) is deleted.
7. Call sites await; assertions unchanged; no test added/removed.
8. `no-test-respawn.test.ts` green — the kept spawns must still satisfy its criterion-3 script-presence checks for `verify-network.ts` and `finalize-network.ts`.

## 3. Read-first

- Both test files (whole)
- `.claude/skills/write-satellite-content/test/run-in-process.ts` (`runMain` signature: `(main, args, {repoRoot, specRoot?, env?})`)
- `../scripts/{verify-network,finalize-network}.ts` exported `main` tails.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `.claude/skills/write-satellite-content/test/finalize-network.test.ts`

Interfaces on HEAD:
- `runMain` as above; `main` signatures: `prepare-briefs`/`finalize-network`/`verify-network` `main(args): Promise<number>`; `assemble-page` `main(args): number`; `batch-lane` `main(args): number`.
- Kept CLI runs keep the same env pin shape as today (`CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `cwd: repo.root`) — a spawned child still needs them.

## 5. Do-not

- Keep exactly one CLI spawn per script per file (verify in verify-network.test.ts, finalize in finalize-network.test.ts); do not delete them and do not add more.
- No assertion/test-name changes; no edits outside the two files.
- A planned test red under correct code is a mismatch returned to me.
- Return a mismatch with evidence; exception: revised brief.

## 6. Ordered steps

1. Install deps under the flock.
2. verify-network.test.ts: dispatch helper + one kept CLI verify + drop git init.
3. finalize-network.test.ts: same shape.
4. Run targeted tests.

Advisory: 2 files, ~20 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts ./.claude/skills/write-satellite-content/test/finalize-network.test.ts`
- `bun test ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts`
- `bun run hooks:typecheck` if present.

## 8. Done-when

Green, commit on detached HEAD with trailers
`Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts runner-tests D4/D8: spawn→runMain except one kept CLI verify; git init removed; no expectation changed`
`Test-Change: .claude/skills/write-satellite-content/test/finalize-network.test.ts runner-tests D4/D8: spawn→runMain except one kept CLI finalize; git init removed; no expectation changed`,
report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
