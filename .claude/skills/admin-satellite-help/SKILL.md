---
name: admin-satellite-help
aliases:
  - satellite-help
  - admin-pbn-help
  - pbn-help
description: |
  Shows the operator command reference for client satellite-network workflows: status, resume, approve, reject, publish cadence, decommission staging, decommission abort, and handoff marking. Read-only; when alias exposure is unavailable, use the canonical /admin-satellite-* command names. Deprecated /pbn-* aliases still resolve during migration.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-4-8
effort: medium
tools: Read
output-type: log
workspace: admin
context: fork
allowed-tools: [Read]
user-invocable: true
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-help "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-satellite-help

Shows the operator commands, their intent ids, and their preconditions from the satellite-network runbook.

## Commands

- `/satellite-status`
- `/satellite-resume`
- `/satellite-approve`
- `/satellite-reject`
- `/satellite-publish-cadence`
- `/satellite-decommission`
- `/satellite-decommission-stage2`
- `/satellite-decommission-abort`
- `/satellite-mark-handoff`
- `/satellite-help`

Canonical skill names are `/admin-satellite-*`. Deprecated `/pbn-*` aliases still resolve during the migration window.
