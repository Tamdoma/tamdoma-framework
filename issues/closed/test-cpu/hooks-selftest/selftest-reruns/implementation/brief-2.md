# Fix brief 2: cleanup-absence assertions inside children's own runs (review B F2)

## 1. Goal

The deleted `scratch-writer-cleanup.test.ts` writer table asserted each writer's scratch root is absent after process exit. Calling `rm` in a cleanup hook is the behavior under test, not a test. Add the absence assertion inside each child's own run so the success-and-failure cleanup property survives.

## 2. Acceptance criteria

- Every listed cleanup path asserts its scratch root is absent immediately after removal (post-`rm`), and each listed file's tests still pass.
- No file gains a `*.test.*` spawn, self-test flag, or new test file; existing tests only gain the absence assertions.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts:15-23` (`afterEach` rm loop over `fixtureRoots`)
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts:20-23` (same pattern)
- `.claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts` (mkdtemp `ledger-` root, `finally { rm }`)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:941-947` (`afterEach` rm loop) and ~7850 (`gate-build-at-commit-` root's own cleanup)
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts:200-204` (`afterEach` rm loop)
- `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts:26-27` (`afterAll` rmSync of `RUNS`)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths: the six files above only. Concurrent sibling unit edits hooks test files — disjoint. No shared test resource.

In each cleanup site, after the `rm`/`rmSync` completes, assert the root does not exist:

- `afterEach` loops: `for (const root of fixtureRoots.splice(0)) { await rm(root, { recursive: true, force: true }); expect(await fileExists(root)).toBe(false); }` — use the file's existing import style (`existsSync` from `node:fs` or a tiny `fileExists` if none imported; do not add new helpers beyond what's already imported where possible).
- `concurrent-ledger-write.test.ts` `finally` block: assert `root` absent after `rm`.
- `run-render-sites.test.ts` `afterAll`: assert `RUNS` absent after `rmSync`.
- `gate-build-at-commit` case in `deploy-core.test.ts`: its root is removed inline (~line 7850 region); assert absence at that removal point.
- `setup-core.test.ts` `afterEach` loop: same assertion.

Keep it minimal: assertion lines only, no restructuring, no new test cases.

## 5. Do-not

- No new test cases or files — assertions inside existing tests/hooks only. Exception: none.
- No `bun test` child spawns, no `.test.` literals added to `.claude/hooks/tests/` owned files (you touch none). Exception: none.
- Do not change removal behavior (no extra retry/force logic). Exception: none.
- Do not edit files outside the six owned paths; return a mismatch with evidence instead.
- Restating: scope changes return a mismatch, never silent edits.

## 6. Ordered steps

1. Read each file's cleanup site and imports.
2. Add the post-`rm` absence assertions.
3. Run the commands below; commit with a `Test-Change:` trailer per changed test file (fixtures under `test/` count).

Advisory size: 6 files, under 24 turns.

## 7. Commands

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts -t 'dry run writes shaped deploy log'`
- `bun test ./.claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts`
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'writeJsonAtomic preserves formatted JSON output'`
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'gate wiring: buildAtCommit'`
- `bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts -t 'doctor emits four-class readiness'`
- `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t 'unlisted Bun halts'`

## 8. Done-when, evidence and report

All criteria green on your worktree head; commit ID returned.

Commit: ddb56eb727b305c7c57acb1ad791bc0e2cc36b70 (detached HEAD)

Changed files and reasons:
- .claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts - afterEach rm loop asserts fixtureRoots entry absent post-rm (existsSync imported from fs)
- .claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts - same afterEach rm loop assertion
- .claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts - finally asserts ledger- root absent post-rm
- .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts - afterEach rm loop asserts each fixture root absent; gate-build-at-commit finally asserts distV1/distV2 absent post-discardBuildTree (its root is removed by the same afterEach loop, which now asserts)
- .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts - afterEach rm loop asserts fixtureRoots entry absent post-rm
- .claude/skills/dev-render-satellite/test/run-render-sites.test.ts - afterAll asserts RUNS absent post-rmSync

Tests run (all pass on worktree head):
- bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts -t 'dry run writes shaped deploy log' -> 1 pass, 44 filtered out, 0 fail
- bun test ./.claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts -> 1 pass, 0 fail
- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'writeJsonAtomic preserves formatted JSON output' -> 1 pass, 279 filtered out, 0 fail
- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'gate wiring: buildAtCommit' -> 1 pass, 279 filtered out, 0 fail
- bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts -t 'doctor emits four-class readiness' -> 1 pass, 21 filtered out, 0 fail
- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t 'unlisted Bun halts' -> 1 pass, 11 filtered out, 0 fail

Known limitations: deploy-core.test.ts has unlisted finally rm sites (lines ~7944, ~7959, ~8014 disk-capture mkdtemp roots) that did not gain assertions; left unchanged to stay inside the brief's enumerated sites.
Unverified criteria: none
