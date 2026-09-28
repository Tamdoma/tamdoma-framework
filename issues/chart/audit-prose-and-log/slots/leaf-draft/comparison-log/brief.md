# Brief: comparison-log

## What
A network comparison that halts writes its `log_path` with status failed, mode, halt code and message, then rethrows. The success log is unchanged.

## Why
`runNetworkComparison` writes its log only on success (`audit-core.ts:643`). Early halts (`:603-613`) and later halts such as `QA_BODY_LINK_PLAN_VIOLATION` leave no log, and it had to be written by hand from stderr (#90 item 2). #90 items 1 and 3 need no work: v2 never calls `postAudit`, and `site_root` is already required only in per-site mode.

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. Every halt raised inside `runNetworkComparison`, including input halts before comparison starts, writes `{status: "failed", mode: "network-comparison", halt_code, error}` to `outputs.log_path` and rethrows the same halt, matching `failPerSite`'s log shape.
2. A passing comparison writes the same log as today.
3. Fixture cases: a comparison halting on a link-plan violation and one halting on a missing input each leave a log naming the halt code. Negative case: a passing comparison still writes its success log.
4. `bun run test:audit-satellite-network` passes and the report records the command and exit code.
5. The configured `checks` commands from `issues/config.yaml` pass.
