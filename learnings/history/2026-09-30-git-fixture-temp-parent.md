# 2026-09-30: Git-negative fixtures need scratch outside repositories

## Case

`offer-join-deploy` review B at `741503e845db9e021e441994adf31cb0d5fb1f31`. System `/tmp` had only 77 free inodes, so review checks used owned repo-local `TMPDIR` scratch.

## Evidence

- `hooks:selftest` returned 1,972 pass and two failures in 87.24 seconds. The failing cases were `normal completion sets the pending entry and closes the window` and `forced git failure (.git removed): prints command + exit code + stderr, work uncommitted`.
- Their expected Git-error output was replaced by `[step-commit] ... no changed outputs, skipping`. With the fixture's `.git` absent, Git found the surrounding leaf worktree. The leaf's tracked status and HEAD stayed unchanged.
- `git -C /home/ivan/.cache rev-parse --show-toplevel` returned the expected not-a-repository error, establishing a replacement scratch parent outside repository discovery.
- The exact full configured selftest command then passed with owned `TMPDIR` under that directory: 1,974 pass, 0 fail, 11,218 assertions across 127 files in 87.36 seconds. No hook or test source changed. All owned scratch and logs were removed.

## Learning

A Git-negative fixture's surroundings affect its behavior after `.git` is removed. Keep temporary fixture roots outside repositories when the test expects Git discovery to fail. An alternate temp location inside a worktree can create false failures even when it avoids the original system resource limit.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/984
