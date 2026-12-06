# Brief: verify-lane-ledger

## What

Under akrogon, the verify runner keeps running every test. For each member it now also does the following. A member is a direct child of the parallel core stage, or a direct child of the one `--sequential` member inside it.
- It computes two input keys from a tracked inputs file: one with whole `_shared`, one with each used `_shared` library (A,C,D).
- It predicts, per key, whether a green record for the same key exists, with any caveat (unmapped, repo-wide reader, network, unlocked install, commands read from unlisted files) (C,D).
- It writes a green record per key when the member's first run passes with clean inputs.
- It appends one ledger row per finished member.

A reader prints the per-member evidence the operator needs to turn skipping on. A cheap-stage check keeps the inputs file true for imports. Nothing is skipped. That is the later leaf `verify-lane-skip`, handed off after the operator's turn-on answer. Outside akrogon (no `AKROGON_RUN`), and in client installs, the runner behaves as today: no key, no record, no row (B G6).

Consumes:
- from `verify-area-collapse`, the final stage shape: area roots and one `--sequential` heavy member inside the parallel core stage, the wiring check, and the rerun path;
- from `hook-cli-trim-area`, the trimmed runner tests in `.claude/hooks/tests/run-with-root-state-guard.test.ts` (B G4).

## Why

Operator 2026-12-05: "V3 yes", and the full verify stays at every merge (merge-run-shape (b)). V3 cuts CPU by not re-running a member whose inputs did not change since it passed. Signpost 2a: it starts log-only. The ledger is the operator's evidence for turning skipping on, per member. It also gives the first per-member CPU numbers, which price V3 and V2.

## Done-criteria

1. On a fixture root whose inputs file names a small staged layout (a parallel stage holding a `--sequential` member, as the runner's existing tests build), a runner invocation under a set `AKROGON_RUN` does three things (B G5):
   - It starts every member and ends with the exit it has without this leaf. A stopped run still reports unstarted members as `not_run` (D F4).
   - It appends one ledger row per finished member, never for an unstarted or interrupted one (D F4). The row holds:
     - the member, the worktree path, HEAD sha and tree, and `AKROGON_BASE`;
     - per key strategy: the key, would-skip true or false, and the caveat;
     - the first-run exit and the failing test names in the forms akrogon's scan reads (`describe > test`, `(unnamed) <script>`, `(script) <script>`);
     - wall time and CPU from the child's resource use.
     The admission token itself is never stored (B G1, C).
   - With `AKROGON_RUN` unset, it writes nothing and prints what it prints today.
2. Each member's output still carries `<member> | Exited with code N` when it exits non-zero, and `<member> | Done in ...`, as `bun run --parallel` prints today. So a member that fails with no test line is still named by akrogon's scan (B G2).
3. A member's key changes when any of its declared inputs changes, and only then:
   - file content, an added, deleted or renamed file in a declared folder, the executable bit, or a symlink target;
   - the member's script bodies;
   - a shared input, which changes every member's key: `bun.lock`, `bunfig.toml` and its preload, `tsconfig*`, the runner and its modules, `package.json` without `scripts`, bun and node versions, system Chrome and Playwright Chromium versions when present (C), the rule version;
   - each env name the inputs file lists for that member, with its value or absence (default none) (B G8, C, D F3);
   - a change outside every declared input changes no key.
4. A green record is written per key strategy only under these conditions: the member's first run exits 0, `AKROGON_RUN` is set, the member's declared paths are clean in git, and the same runner invocation ran the cheap stage first and that stage exited 0 (B G8, C). A red member, a run filtered to named tests, or a run without `AKROGON_RUN` or with dirty declared paths writes none. The next run with the same key predicts would-skip true for that strategy. The record code has no default store path, and the runner alone passes the real one.
5. A member missing from the inputs file gets no key and the caveat "unmapped" on every run (D F3). A member with a caveat still gets its keys, records and predictions, and the row carries the caveat (C).
6. The cheap stage fails, naming the member and the path, when an entry file of a member that claims a complete mapping reaches a local import outside its declared inputs. It passes on main as delivered (B G8, D F3).
7. The reader, given the ledger and akrogon's `verify-runs.jsonl`, joins rows on worktree path and sha. A row's path ends in `verify-<run>` (B G1, C). Base-compare rows are kept apart (C). Per member and per key strategy it prints:
   - would-skips;
   - misses: would-skip true and still red after akrogon's rerun;
   - first-run reds on would-skip members;
   - unknowns: no matching receipt, or a final state that cannot be attributed to the member (D);
   - CPU and wall totals.
8. The runner's own tests leave the real ledger and store unchanged (B G3).
9. The CPU the runner adds is shown by interleaved paired runs on the fixture root's members (B G5):
   - at least 3 runs each way, without and with this leaf;
   - each in `systemd-run --user --scope --slice=akrogon.slice` with a temp XDG pair, reading its own `cpu.stat` before exit and returning the run's own exit status (D F5);
   - the same first-run test names and outcomes;
   - an added CPU no larger than the limit the implementer writes in plan.md before the first measured run, with the reason.

Full-core evidence comes from the first real lands after merge, read through the reader, never from extra full verifies.
