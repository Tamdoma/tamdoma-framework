# 2026-10-15 — `process.kill(0, sig)` / `kill(0)` targets the caller's whole process group

## Case
During browser-socket-runtime, a U5 test edit registered the pm- link in the `cleanup` list of `browser-owner.test.ts` with a placeholder `pid: 0` (dir-only cleanup intent). `afterEach` runs `process.kill(pid, 'SIGKILL')` on each entry, so the test suite called `kill(0, SIGKILL)`, which signals every process in the test's process group — under `systemd-run`/`akrogon run-check` that includes `bun run`, the `sh -c` wrapper, and the `akrogon verify`/`run-check` caller itself.

## Evidence
- Symptom: `bun test` on `browser-owner.test.ts` died with SIGKILL ~10s in with zero result lines; `akrogon verify` and `akrogon run-check` callers died the same way, even on a clean base commit control.
- Proof: `auditctl -a always,exit -F arch=b64 -S kill -F a1=9` caught `syscall=kill a0=0x0 a1=SIGKILL` from the test process itself (type=1300, comm="bun"), with `OBJ_PID opid=<test's own group members>`.
- Fix in leaf: links moved to the `tmpDirs` cleanup list (dir-only rm), never a fake pid (`69af6896b`). Suite went green in ~14s and `akrogon verify` completed.

## Learning
Never use `pid: 0` (or any pid you haven't verified is a live, intended target) in a cleanup list whose consumer calls `process.kill` — `kill(0, sig)` on Linux broadcasts to the caller's process group, so a "harmless" placeholder kills the harness, its wrappers and any same-group lane. For dir-only cleanup, use a list whose handler only `rmSync`s, or guard kills with `pid > 0`.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/964
