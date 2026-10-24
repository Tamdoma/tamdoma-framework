# Brief: audit-route-steps

## What

`test-audit-satellite-network` loses the separate preflight and post-audit entry points: `SKILL.md` Process Steps 1 and 3, `scripts/preflight.ts`, `scripts/post-audit.ts`, the `postAudit` export with its `runCli` branch, and the `validation/preflight` and `validation/post-audit` subroutines with their catalog rows. Per-site and network-comparison runs keep running both checks inside their own process, as they already do. `readConfig` in `scripts/audit-io.ts` halts `MISSING_INPUTS network_config_path` when the handoff has no `network_config_path`, and `failureConfig` in `scripts/audit-core.ts` reads config only when that field is present.

## Why

`SKILL.md` tells every invocation to run `preflight.ts` before and `post-audit.ts` after the route's work. On the `rendered-review-prep` route the handoff carries only `network_id`. `preflight.ts` then crashes with EISDIR, because a missing `network_config_path` resolves to the repo root, `existsSync` passes and `readFileSync` hits a directory. `post-audit.ts` validates nothing without a mode and overwrites the phase log at `outputs.log_path` with `{"status": "post-audit-ok"}` (#363). The same write over a per-site log was #90. Both steps duplicate work the modes already do: `runPerSiteStrict` runs `resolvePreflight` first and `validatePostAudit` last, and `runNetworkComparisonStrict` runs `preflight` first and `validatePostAudit` last. Removing the duplicates removes the crash and the overwrite on every route.

## Done-criteria

1. The skill's Process tells a worker on any route to run only that route's phase subroutine. No script in the skill writes `outputs.log_path` except the route's own runner. `preflight.ts`, `post-audit.ts` and `postAudit` no longer exist, and nothing in the repo refers to them or to the removed subroutines.
2. A per-site or network-comparison handoff without `network_config_path` halts `MISSING_INPUTS` naming `network_config_path` and writes its failure log at `outputs.log_path`, instead of crashing with EISDIR. Shown by the skill's own fixture, which fails on main.
3. A per-site run and a network-comparison run with valid inputs still halt `POST_AUDIT_VALIDATION_FAILED` when an emitted artifact fails its schema, and still halt on uncalibrated thresholds before any check runs.
