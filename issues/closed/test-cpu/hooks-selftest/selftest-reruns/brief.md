# Brief: selftest-reruns

## What
Hooks tests stop re-running other test files, lanes or self-tests just to check a side property such as scratch location or prerequisite presence. Each child's direct assertion moves into the child's own run.

The files that spawn `*.test.*` or `--self-test` children on main 65c6a36e0:
- `scratch-writer-isolation.test.ts`
- `scratch-writer-cleanup.test.ts`
- `prereq-fails.test.ts`
- `prereq-fails-repair.test.ts`
- `page-line-missing.test.ts`
- `verify-aliases.test.ts`

Paths are under `.claude/hooks/tests/`. D scope F8 also names `strategy-output-relocation` and `hooks-selftest-hermeticity`.

## Why
D scope F8 estimated 145 s of file time across these files, and 400-500 CPU-s per verify including the reruns outside hooks. L1 (`e4bc3ec5d`) moved launch budget and scratch root checks into each self-test. The remaining reruns now duplicate those checks.

## Done-criteria
1. None of the files listed in What spawns another test file or a `--self-test` run, except `verify-aliases.test.ts`, which reads the test closure without executing it.
2. Each property the deleted reruns checked is still checked by the child's own run, or the report names what covers it. Properties: scratch outside the checkout, cleanup on success and failure, and the prerequisite negatives (missing browser, missing recording, denied symlink at `prereq-fails.test.ts:61-108`).
3. The files this leaf owns take at most 15 s together in a selftest timings run (baseline 58.7 s).
