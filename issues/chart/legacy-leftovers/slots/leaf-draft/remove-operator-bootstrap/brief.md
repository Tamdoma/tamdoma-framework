# Brief: remove-operator-bootstrap

## What
The `admin-bootstrap-operator-ds` skill and every reference to it are deleted.

## Why
Nothing uses it. The status report no longer needs its output (satellite-review, commit 8169915b9). Its `scripts/` is empty, its handoff composer emits no id, mode or outputs (`libraries/admin-bootstrap-operator-ds-core.ts:321-343`), which conflicts with `validate-handoff-schema.ts:1206,1239,1288`. Its only consumer is the v1 runbook (`runbook.md:14,132`) (#95).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. `.claude/skills/admin-bootstrap-operator-ds/` is deleted.
2. Its references are removed: the runbook lines, `workflow/scripts/test-satellite-network-blueprint.ts`, `hooks/validation/validate-handoff-schema.ts` entries and test, `hooks/tests/context-loading-coverage.md`, and any skill index or registry. A repo grep for the name outside `issues/` and `learnings/` returns nothing, recorded in the report.
3. The configured `checks` commands from `issues/config.yaml` pass.
