# cleared: abandoned c3-break run (2026-12-02)

The first `akrogon run-check --name c3-break` invocation (started ~13:52 CET, killed by the harness tool timeout at 600 s wall) printed nothing — no `run` line, no `capture` line, no `check` line — and left no capture pair. Recovery findings:

1. Capture pair: absent. Searched the leaf temp root `/var/tmp/akr-1000/6855/6f376eeb/`, `/tmp/akr-run/`, the leaf implementation folder and `~/.akrogon` — no `capture-c3-break-*` files exist anywhere. The wrapper died before capture creation, which precedes spawn in run-check.ts.
2. Timings: `issues/timings.jsonl` holds no `check_start` row for name `c3-break` under this slug — the wrapper died before admission completed, so the checked command (bun test) never started. The run root `run-PrJZfp` under the leaf temp is empty.
3. Discovery/cleanup: no process matching `c3-break` or the completion test remains (`ps` scan 14:04 CET). The test never ran, so no fixture state exists to clean; the run root is empty. No leaf grant exists for this check (pure local test, no paid or cloud resources), so no authenticated absence read applies.
4. No `run` id was ever printed, so `akrogon stop-run` had nothing to stop; the process tree is already dead.

Nothing ran, nothing persists. The check is rerun fresh.
