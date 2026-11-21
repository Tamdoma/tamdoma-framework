# Brief: capture-local-keeps-step-output

## What

A successful fresh `capture-local.ts` run (`--case local` or `--case sab`, from S1) commits a recording that holds everything its steps wrote, including `snapshots/` and `review/`. A failed run still leaves the checkout's committed recording as it was before the run, which is the property `6b3455b5a` set out to keep.

- Today the steps write into the committed recording while the run is going: `snapshot()` removes and rewrites `snapshots/s<n>/...`, and `review()` removes and rewrites `review/`. On success, `capture()` removes the whole recording (`if (from === 1) fs.rmSync(state.recording, ...)`) and then `writeRecording` rewrites only the session folders, `scripts.json`, `snapshots/hashes.json` and `meta.json`.
- The steps write their output into a stage in the run's case dir (beside the consumer and `run-state.json`), and the recording is written whole from the stage and run state only after the last step, for any `--from` (A,B). A `--from S<n>` resume after an interrupted run still finds the output of the steps before n.
- One free test runs a fake successful fresh run with no model session, and one runs a fake failed fresh run.

## Why

The local re-record's renewed grant ran 7 of 7 sessions for 8.17 USD with exit 0, and 15 replays then failed with `ENOENT` because the success-path wipe deleted `snapshots/` and `review/` (issues/open/area-facts-rerecord/local-recording-tie-rerecord/implementation/report.md `## Operator blocker (second pass)`). The wipe moved after the run in `6b3455b5a`.

local-recording-tie-rerecord lists this leaf in `blocked-by`: its grant N3 starts once this leaf merges, and its paid capture commits the recording through the driver this leaf fixes.

## Done-criteria

1. A fake successful fresh run of the local case's driver, with every step replaced by a free stand-in that writes through the same `snapshot()` and review paths, ends with a recording that holds those `snapshots/` and `review/` files plus the session folders, `scripts.json`, `snapshots/hashes.json` and `meta.json`. With the seam and the test in place and the write order still as on the base commit, the same run ends without them (A,B). The reviewing seat reads `review()` at head and records whether every file it writes goes through the stage (A,B). Proof: the leaf's own test, red on base and green at head.
2. A fake fresh run whose third step throws leaves the checkout's prior recording byte-identical to before the run, and the failure evidence under the evidence root holds the completed sessions and the step output staged before the throw (A,B). Proof: the same test.
3. A fake run resumed `--from S<n>` on the case dir an interrupted run left (run state and consumer intact) finds the staged output of the steps before n, and its successful end commits a recording holding them and no file from the prior recording that the run did not write (A,B). Proof: the same test.
