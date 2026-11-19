# Final check 2 B: temp-root-restore (#705)

Checked 2026-11-19 at HEAD 682e96b9e.

- X1 ([c2] item 1, order trap). The override is dropped by a cache reset: `resetRepoRootCache()` sets `repoRootOverride = null` (`.claude/skills/_shared/libraries/repo-paths/index.ts:21-25`), and the setter's comment says it "binds until the next cache reset". The preload `afterEach` both resets caches and puts the override back. It must put the override back after the reset, or a file that sets the override in `beforeAll` loses it after its first case. The leaf should state the order and cover it in the preload test.
- X2 ([c2] item 7, small). The parent asserts on the child's report of "timed out" and "passed". Assert on the child's exit code plus the per-case result lines, not on the timeout message wording, which bun can change between versions.

Checked and found sound: a fixture file whose name no glob matches still runs when passed by explicit path (probe today, bun 1.4.4: `bun test ./pair.fixture.ts` ran 1 test). The preload's `bun:test` guard exists as described (`.claude/hooks/tests/harness/spec-sandbox-preload.ts:15-19`).

No other defect.
