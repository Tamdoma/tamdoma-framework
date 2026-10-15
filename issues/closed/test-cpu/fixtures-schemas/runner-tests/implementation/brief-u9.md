# U9: assemble-page.test.ts + readable-outbound-links-e2e.test.ts → in-process (runner-tests, D4, D8)

Worktree: `/home/ivan/.akrogon/worktrees/framework/runner-tests-u9` (detached at leaf HEAD 91b32414f). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 1. Goal

Convert `assemble-page.test.ts` and `readable-outbound-links-e2e.test.ts` from `Bun.spawnSync` CLI calls to in-process `runMain` calls, keeping exactly one real CLI spawn for `assemble-page` (plan D8). Both scripts already export `main` on this HEAD: `assemble-page` `main(args): number` (sync, `<brief_path> <body_path>`), `verify-network` `main(args): Promise<number>` (`<network_id> <gate_handoff_path>`).

## 2. Acceptance criteria

### assemble-page.test.ts
1. The `assemble(briefPath, bodyPath)` helper (~line 154) calls `runMain(assembleMain, [briefPath, bodyPath], {repoRoot: <fixture root>})`. Brief/body paths are absolute fixture paths; `repoRoot` binding = the mkdtemp fixture root (`fx.root`/`root` where the fixture lives — check each call site; for files using `makeRepo`-style roots use that root).
2. Exactly ONE test keeps a real `Bun.spawnSync(process.execPath, ASSEMBLE, ...)` CLI run — pick the simplest passing-path case (`AC5.2 clean assembly writes contract output` at ~line 212). All other `assemble()` calls go through `runMain`.
3. Tests calling `assemble` become `async` where needed; assertions unchanged.

### readable-outbound-links-e2e.test.ts
4. The `assemble` helper (~line 126) and the `verify` spawn (~line 345) become `runMain` calls with `repoRoot: repo.root`, `specRoot: path.join(repo.root, '.spec')`. `makeRepo`'s `git init` (~line 208) is deleted.
5. `renderAssembled` is already in-process — untouched. No test case added or removed; assertions unchanged.
6. `bun test` both files green; `no-test-respawn.test.ts` green.

## 3. Read-first

- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` and `readable-outbound-links-e2e.test.ts` (whole files)
- `.claude/skills/write-satellite-content/test/run-in-process.ts` (`runMain` signature)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (exported `main` tail)

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts`
- `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`

Interfaces on HEAD:
- `runMain(main, args, {repoRoot, specRoot?})` from `./run-in-process` → `{code, stdout, stderr}`. Note assemble-page `main` is sync — `runMain` accepts that.
- `assemble-page` `main` args: `[briefPath, bodyPath]` — no network id, no spec root needed; still pass `repoRoot` (the fixture root) for path-relative lookups.

## 5. Do-not

- One CLI spawn survives in `assemble-page.test.ts` — do not convert it (criterion 3 pins it; the guard checks it).
- Do not change assertions or test names; do not edit scripts or other files.
- A planned test red under correct code is a mismatch returned to me.
- Return a mismatch with evidence instead of widening scope; exception: revised brief.

## 6. Ordered steps

1. Install deps under the flock.
2. `assemble-page.test.ts`: swap helper, keep one CLI case, async call sites.
3. `readable-outbound-links-e2e.test.ts`: swap both spawns, drop `git init`.
4. Run targeted tests.

Advisory: 2 files, ~15 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`
- `bun test ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts`
- `bun run hooks:typecheck` if present.

## 8. Done-when

Green, commit on detached HEAD with trailers
`Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts runner-tests D4/D8: spawn→runMain, one CLI smoke kept; no expectation changed`
`Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts runner-tests D4/D8: spawn→runMain, git init removed; no expectation changed`,
report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
