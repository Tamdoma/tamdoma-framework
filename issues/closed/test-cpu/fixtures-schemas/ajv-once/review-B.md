# Review B: ajv-once

Phase: check.review, initial blind review, 2026-10-14.
Base: `3008d9008bf73b20cba2d208b96dd3b945db2534`.
Reviewed head: `4295d3dbc06f799c4d07dc52956cec6c15127ed0`.
Verdict: **ready**.

## Findings

No blocking defects or actionable Nits found in the eight-file diff. No peer review was read. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected.

The four artifact literals compile at module initialization. File-backed validators retain their option sets and use path, mtimeMs and size to invalidate cached validators. Fresh Ajv instances on a cache miss avoid duplicate `$id` registration after a schema edit. Preflight still installs ajv-formats on every compiler. Validation error formatting remains unchanged. Schema-mapper reuses loaded sources when their file stats match and compiles each outputSchema object once. Its injected-source callers continue to supply distinct schema objects.

The stat-key limitation for same-size, same-mtime replacements is explicitly accepted by the design. No additional acceptance criteria were imposed for it. The module-instance deviation from plan D4 is justified by the reported duplicate-$id failure and preserves the requested reuse between file changes.

## Verification

Read brief.md, design.md, plan.md, implementation/report.md, the reference index and skills AREA.md. Opened the status-report, network-plan, renderer and audit SKILL.md pages and entity quickref describing the affected behavior. No documented behavior changed. No AREA.md file is changed or deleted by this diff.

The report records the planned fixture/test commands on the reviewed head: status-report fixtures, entity identity (27 pass), network plan (127 pass), renderer (165 pass), audit fixtures (147 PASS) and audit tests (21 pass). Package scripts match these commands. No lane, assertion, runner setting or fixture was removed, skipped or filtered. The current test changes precede those reported runs.

Required cheap checks: implementation/report.md records `akrogon verify` exit 0 on this head; preserved output is `implementation/check-cheap-1792007351237-3623840.log`. No code changes or specific cheap-check concern required a repeat. Merge's full verify remains the merge seat's responsibility.

Red-first evidence: `implementation/check-plan-tests-red-1792003301777-1347166.log` ends with `fixture failures: VALIDATOR_COMPILE_ONCE`, on the test-only commit before product changes.

B independently ran the planned status-report command through run-check after the configured frozen-lockfile setup:

```bash
akrogon run-check --name review-B-status -- bash -c 'TIMEFORMAT="real=%3R user=%3U sys=%3S"; read -r load rest < /proc/loadavg; echo "load_1m=$load"; time bun run test:cast-satellite-status-report'
```

Run: `38e3aa50-dcd5-4d39-a7e2-9b9b0ac453fa`, exit 0; log: `implementation/check-review-B-status-1792007628467-4019909.log`. All 42 cases passed, including VALIDATOR_COMPILE_ONCE, INVALID_LEDGER, MALFORMED_NETWORK_CONFIG, MALFORMED_PERSONA, RULES_VERSION_DRIFT and STATE_MODEL_VERSION_DRIFT. Load 24.03. Bash time: real 1.912s, user 1.175s, sys 0.218s. CPU = **1.393s**, below the 4s limit. This confirms both compile reuse and schema mutation detection after warming the copied module.

Other-lane cost evidence is the report's same-command, same-day base/head table under the standing design's load-recording and one-retry protocol: satellite-network 33.34 → 31.45 CPU-s, network-plan 21.63 → 18.21, audit 46.40 → 30.84, cf-pages-deploy 15.88 → 15.50. These comparisons use the recorded before runs, rather than historical measurements on a different revision. The report also discloses the faster optional cf-pages baseline repeat (14.89), so the small cf-pages difference does not establish a performance improvement. No improvement is required there.

Working tree was clean and HEAD unchanged after B's proof.

## Test-Change trailers

One trailer in the leaf commits above the reviewed base (also present in `main..HEAD`):

```text
Test-Change: .claude/skills/cast-satellite-status-report/test/run-fixtures.ts plan.md D7 — adds VALIDATOR_COMPILE_ONCE plus a warm-cache call in the drift block
```

The path matches the test-file rule in akrogon's src/test-files.ts. The cited plan D7 and brief criteria 2/3 justify the added compile-count assertion and warming the existing schema-drift case. Existing expectations are unchanged, and the red-first log demonstrates the assertion catches the pre-change behavior.

## Operator actions

None.

## Merge verification, 2026-10-14

Attempt: `535a5d4c-9def-49a6-80b0-00de071f27d3`.
Rebase target: `d79a6b8f76f001b81db4059f4c8c4141731b37d4`.
Tested top: `57d386df7adc1dcc994a1d56724d46b30faac393`.

The command supplied the already-rebased branch. `git range-diff 3008d9008bf73b20cba2d208b96dd3b945db2534..4295d3dbc06f799c4d07dc52956cec6c15127ed0 d79a6b8f76f001b81db4059f4c8c4141731b37d4..57d386df7adc1dcc994a1d56724d46b30faac393` shows all nine leaf commits unchanged (`=`). No merge repair or conflict resolution was needed.

`akrogon verify --attempt 535a5d4c-9def-49a6-80b0-00de071f27d3` exited 0, ending `verify merge 57d386df7adc1dcc994a1d56724d46b30faac393: green`. Setup passed. The configured full merge verification passed, including VALIDATOR_COMPILE_ONCE and STATE_MODEL_VERSION_DRIFT. Log: `implementation/check-verify-1792008892460-1092355.log`. No advisory commands are configured. Working tree remains clean. `akrogon phase ajv-once merged --slot B --check --attempt 535a5d4c-9def-49a6-80b0-00de071f27d3` returned `ok`.
