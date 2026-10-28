# Brief: verify-fail-blocks

## What

`gate-repairs.ts run-dir <handoff>` resolves the handoff's effective phase and prints the run dir only when that phase declares `repairs_with`, otherwise the fixed line `NOT_REPAIRS_GATE` with exit 0. test-verify runs `run-dir` first on every route: on `NOT_REPAIRS_GATE` it writes only the log, with `result: FAILED` and `coverage: complete` for a FAIL verdict and `result: DONE` for PASS; on a run dir it runs the Repairs epilogue as today with `result: DONE`. The rule that a completed run is `DONE` whatever the verdict is removed.

## Why

`mockups-content-verify` wrote a FAIL verdict with `result: DONE`, and the walk advanced as if it passed (#426). Only phases with `repairs_with` consume a verdict, through repairs.json. The epilogue is keyed on the adapter's finding-kind table, which is not the phase's progression contract: `_template.md` `development-render-verify` is in that table but declares no `repairs_with`.

## Done-criteria

1. `gate-repairs.ts run-dir` prints `NOT_REPAIRS_GATE` and exits 0 for a gate handoff whose effective phase declares no `repairs_with`, including a phase whose name is a key of the adapter's route table, and prints the same run dir as today for a phase that declares `repairs_with`.
2. A completed test-verify run on a phase without `repairs_with` whose log is `result: FAILED` with `coverage: complete` ends blocked with `LOG_RESULT_FAILED` and the phase does not advance. A later run of the same phase with `result: DONE` advances it.
3. On a `repairs_with` gate phase, a FAIL run (`result: DONE`, repairs.json listing units) still makes `advance-phase.ts --gate-handoff` refuse with the repair-unit count, and a PASS rerun (`repairs: []`) still closes the phase.
4. The test-verify instructions state the `run-dir`-first rule and the FAILED-on-FAIL rule for `NOT_REPAIRS_GATE`, and no longer say a completed run is `DONE` whatever the verdict.
