# Bun.spawnSync can miss environment changes made after startup

## Case

The copy-review-record canonical-path regression test used a temporary project root. The fixture set `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` in the test process. The child seal did not see those values with the default `Bun.spawnSync` call. Passing `env: { ...process.env }` in `6c36f405d2` let the child find the fixture.

## Evidence

On Bun 1.4.5, slot B set one probe variable after startup. The default `Bun.spawnSync` child printed it as absent. With explicit `env`, the child printed the new value. The default `node:child_process.spawnSync` child also printed the new value. All three exited 0. See the leaf artifact `implementation/check-recheck-b-bun-spawn-env-1795568310405-3439024.log`.

## Learning

When a test changes `process.env` after startup and its Bun child depends on the change, pass the environment explicitly. Verify the child's input when a fixture fails before it reaches the behavior under test.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/978
