# Brief: factory-update-one-process

## What

`test:factory-update` (`.claude/skills/admin-factory-update/test/run-fixtures.ts`, rest-a) runs its 51 `*.fixtures.ts` files without one `bun` process per file: in one process, or a bounded pool where a fixture needs its own process. Every fixture verdict stays the same, new files still join by glob, and the timestamped log tee stays.

## Why

51 sequential `spawnSync` calls take 74.6 s clean and 546.8 s loaded, the worst load inflater in the kept logs. Runner mechanics change no assertion (lanes-and-guard split, C R4).

## Done-criteria

1. `test:factory-update` runs its fixture files in one process, with a file in its own process only where `implementation/report.md` shows that file failing or polluting a neighbour when run in-process (C); the report records the wall before and after on this host with revision and load. The full-run before is the kept clean verify log `check-verify-1792859803083-2861540.log` (387 s, 2026-10-24); the full-run after is this leaf's own merge verify, which the door reads (C X1).
2. An induced failure in any one fixture file, whether a throwing assertion or the file's own failure exit, makes the run exit non-zero and names that file, and the other files still run (B F11, C).
3. A new `*.fixtures.ts` file in the directory is run without editing the runner, and the timestamped log under `os.tmpdir()/factory-update-tests/` is still written (B F11).
