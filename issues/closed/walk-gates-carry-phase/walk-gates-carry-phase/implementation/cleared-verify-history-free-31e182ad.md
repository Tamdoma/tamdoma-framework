# Cleared: abandoned run-check recovery (check.fix, slot A, 2026-11-22)

Two invocations of the narrow reproducing command were killed by the caller's tool timeout (300s and 480s) before `akrogon run-check` printed any `run`, `capture` or `check` line — no capture pair exists for either:

1. `akrogon run-check --name merge-red-history-free -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/verify-history-free.test.ts -t 'test:satellite-content exits 0'` (tool log `command-31e182ad-...`, killed ~20:10)
2. Same command with `--name merge-red-history-free-a` (tool log `command-4cf0a764-...`, killed ~20:21; zero bytes)

## Discovery

- `find /var/tmp/akr-1000 -name 'verify-history-free-*' -newermt 19:30` → one consumer scratch: `/var/tmp/akr-1000/6855/95a54389/verify-history-free-p1cXNQ`, created 19:59, inside session scratch `95a54389` (last write 20:08 — matches killed run 1's window).
- Ownership check: `pgrep -af 'akrogon run-check'` — no process holds `95a54389`; the two live same-name runs (`merge-red2-b-history-free` pid 1862610, `rrb-merge4-hooks-retry` pid 1975245) hold scratch `2af78280` and `bfa24cba` (read from `/proc/<pid>/environ`).
- `fuser`/`lsof` on `95a54389`: no open holders.
- `akrogon leftovers` listed only `77861a00` (unrelated older run); `95a54389` unreferenced by any live process.

## Cleanup

- `rm -rf /var/tmp/akr-1000/6855/95a54389` — the run's scratch root (consumer copy + hook-state dirs only; no external resources: leaf grants `[]`, readiness `env_names: []`).
- Absence read: `ls /var/tmp/akr-1000/6855/95a54389` → `cannot access ... No such file or directory`.
- No second scratch found for killed run 2 (`verify-history-free-*` newer than 19:30 listed only `p1cXNQ`, inside `95a54389`); run 2 was killed before its consumer copy stage.
- Nothing else to clean: the test's only fixed-path external resource is `/var/tmp/akrogon-content-run-baseline.lock` (a flock, released on process death; file is a normal held-empty lock, not left content).

## Disposition

Both invocations ended by the caller's kill, never by the test's own verdict — incomplete evidence, counted as nothing. The reproducing command still needs one clean run.
