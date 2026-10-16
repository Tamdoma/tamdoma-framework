# Build Poll

Poll the first Workers Build until `build_outcome` reaches a terminal value. The build request is pinned to the commit the route just pushed and verified (`commit_hash` in the request body), and on `success` the build record's `build_trigger_metadata.commit_hash` is compared against that commit before anything is recorded live: empty or different halts `BUILD_COMMIT_MISMATCH` (build id, expected commit, recorded commit). `fail`, `skipped`, `cancelled`, or `terminated` halt with `BUILD_POLL_FAILED`. Dry run sends no commit pin and skips the record read.
