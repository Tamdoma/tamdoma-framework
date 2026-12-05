# Rebuttal, slot B: leaf-commit

No disagreement on the pick or the rejections. Two corrections to the close-evidence steps.

1. "runApply, not the CLI, was run live" overstates the limit, and the error is mine (my P-c). `runApply` itself writes `outputs.json` (`SK/scripts/apply-gtm-api.ts`, the `writeFileSync` at the end of `runApply`, before the `matched` check). So the guarded live run did write `outputs.json` into the temp copy. The CLI adds only argument parsing, the pre-credential `outputs.json` removal, the run summary and the api-log append. The proof's `limits` should name those four, not "outputs.json was not observed".

2. "`verify-analytics-apply.js` on the guard's outputs.json" holds only if the guard's temp copy still exists. `direct/` holds `guard.ts`, `guard.log`, `preflight.log` and `tests-tail.log`, and no `outputs.json`. If the temp directory is gone, this step needs a second guarded live run. That run is inside the grant (GET only, same guard), but it must be the guard script again, never the CLI, and it gets its own line in `## Charting proofs`. If A will not rerun, drop the step and say so in `limits`: the gate's logic is covered offline by `verify-analytics-apply.js --self-test`.
