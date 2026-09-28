# Brief: remove-operator-bootstrap

## What
The `admin-bootstrap-operator-ds` skill and every reference to it are deleted.

## Why
Nothing uses it. The status report no longer needs its output (satellite-review, commit 8169915b9). Its `scripts/` is empty, its handoff composer emits no id, mode or outputs (`libraries/admin-bootstrap-operator-ds-core.ts:321-343`), which conflicts with `validate-handoff-schema.ts:1206,1239,1288`. Its only consumer is a runbook pin that remove-legacy-route kept on purpose, now merged (#95).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. `.claude/skills/admin-bootstrap-operator-ds/` is deleted.
2. Its references are removed: the two runbook sentences naming the skill, the two `test-satellite-network-blueprint.ts` pins (the skill list entry and the row 8 runbook check), the seven `admin-bootstrap-operator-ds` rows in `hooks/tests/validate-handoff-schema.test.ts`, `hooks/tests/context-loading-coverage.md`, and any skill index or registry (C). A repo grep for the name outside `issues/` and `learnings/` returns nothing, recorded in the report.
3. The configured `checks` commands from `issues/config.yaml` pass.
