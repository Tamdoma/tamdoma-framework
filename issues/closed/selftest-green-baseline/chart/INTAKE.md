# Intake: selftest-green-baseline

## Scope
Destination: the six reported cases have current-HEAD verdicts and hooks:selftest passes without weakening intended behavior. Standalone issue; diagnosis precedes any fix leaf.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#8
- Operator: 2026-09-15 session, /chart-issues "Pick up all the issues and let's chart it out. Use slot b."

## Source: Tamdoma/tamdoma-framework#8
# hooks:selftest has 6 failing tests on a clean checkout

Source: Tamdoma/tamdoma-framework#8
URL: https://github.com/Tamdoma/tamdoma-framework/issues/8

Unverified intake.

## Observation
`bun run hooks:selftest` reports 1423 pass, 6 fail on an untouched worktree of consumer HEAD d500d823:

- spawned Bash hook allows canonical assignment-prefixed writes, post-terminator operands, and non-executed interpreter text (write-lane-reachability.test.ts, 5s timeout)
- make-batch-handoffs emits one VALID handoff per non-empty batch (batch-scripts.test.ts)
- make-repair-handoffs emits repair units and full units, no spec_path on repair units (batch-scripts.test.ts)
- Skill async launch receipt is processed as a terminal return
- killed run clears the pending entry and closes the declared-output window
- async receipt is processed as a terminal return

The last three are in posttool-skill.test.ts / declared-output-window.test.ts.

## Location
`.claude/hooks/tests`, consumer project north-fork-radiance at d500d823, WSL2 Ubuntu 26.04, bun 1.4.2.

## Reproduction
`bun install --frozen-lockfile`, then `bun run hooks:selftest`. Same 6 failures on every run.

## Expected behavior
hooks:selftest passes.

## Urgency
Not provided. Red baseline tests can hide new regressions.

## Agent findings
Inspected at HEAD. All four named suites exist. Failure sites: `write-lane-reachability.test.ts:911/:953` (many synchronous child launches, no per-test timeout override); `batch-scripts.test.ts:143` (real generated-handoff validation) and `:221` (repair case); `posttool-skill.test.ts:113/:125` and `declared-output-window.test.ts:710` (async/killed lifecycle: pending-log cleanup, closed write window). `posttool-skill.ts:420` closes windows and `:440` clears missing logs, so the source already expresses the expected cleanup; the failing call path is not identified. The reported 1423/6 baseline is from consumer d500d823 on WSL2/bun 1.4.2, not a framework-HEAD baseline; no claim that all six still fail. Cannot run selftest safely in this repo until selftest-spec-safety lands.
