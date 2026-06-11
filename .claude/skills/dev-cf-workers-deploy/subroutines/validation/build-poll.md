# Build Poll

Poll the first Workers Build until `build_outcome` reaches a terminal value. `success` continues to `workers.dev` liveness; `fail`, `skipped`, `cancelled`, or `terminated` halt with `BUILD_POLL_FAILED`.
