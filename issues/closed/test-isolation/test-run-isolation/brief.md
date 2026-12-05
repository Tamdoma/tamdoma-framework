# Brief: test-run-isolation

## What

Three changes to the bun test setup:

1. The test preload re-runs a plain `bun test` under `--isolate`.
2. The test preload sets a git ceiling at the temp folder.
3. Each bun-test `createFixtureRoot` caller removes its root on every throw path after the create.

Observable result: a plain multi-file `bun test` at the repo root gives the same result in any file order. Git-negative test cases hold when `TMPDIR` sits inside a git worktree. A green or failing run leaves no fixture root behind, except after a test timeout.

## Why

Seats type `bun test <file> <file>` without `--isolate`. Bun then shares one global, module registry, env and cwd across files, so results change with file order (#997, #974, #988). Bun 1.4.5 ignores every bunfig isolation key, and no seat harness reads an instruction line, so the default has to come from the preload that every root `bun test` loads.

A fixture that removes its `.git`, or a plain non-git temp folder, expects a git error. When `TMPDIR` is inside a worktree, git finds that worktree instead (#984).

`createFixtureRoot`'s `process.on('exit')` cleanup never runs under `bun test`. Callers that create a root outside their own cleanup leak a full install tree on each throw. One caller leaks three roots on every green run (#987).

## Done-criteria

1. (A,C) A plain `bun test` started at the repo root over two or more files runs each file in a fresh global. A file that changes env, a global or the cwd changes nothing a later file sees, in either file order.
2. (A,B,C) The isolated rerun keeps the run's meaning:
   - A failing file still makes the run exit non-zero.
   - A `-t` filter and other arguments reach the rerun unchanged.
   - Killing the outer runner leaves no test runner process alive.
   - A run that already carries `--isolate`, `--no-isolate`, `--parallel` or `--test-worker` starts one runner only.
   - A plain `bun --preload` run of the test preload, including one whose script takes a `test` argument, is never re-run.
3. (A,C) With `TMPDIR` inside a git worktree, a test's git command run in a folder under the temp folder that holds no `.git` gets git's "not a git repository" error, as it does with the default `TMPDIR`.
4. (A,B,C) A `createFixtureRoot` root at each site in the design's Q3 site list is removed when a throw lands after the create and before the test's own cleanup, and a root created by a helper that boots a worker is gone after its file ends.
5. The fixture-install library's exit-handler comment states the handler's real scope: it runs under node and plain `bun`, never under `bun test`.

The implementation report also records these observations (A,C):

- The file order recorded as failing on 538f99ce31 in issues/chart/test-isolation/forks/test-isolation.md `## Findings`, run plainly in both orders.
- The design's Q2 cover list run with `TMPDIR` inside a worktree.
- One plain multi-file run that includes the design's detached-child sites, or a statement per site that its child is killed at run end by design.
- A temp-folder count around one worker-response run.
- Signpost 3a's before and after timing.
