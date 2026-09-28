---
name: admin-satellite-help
aliases:
  - satellite-help
  - admin-pbn-help
  - pbn-help
description: |
  Shows the operator command reference for client satellite-network workflows: status, resume, approve, reject, discard, publish cadence, decommission staging, decommission abort, and handoff marking. Read-only; when alias exposure is unavailable, use the canonical /admin-satellite-* command names. Deprecated /pbn-* aliases still resolve during migration.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: low
tools: Read
output-type: log
workspace: admin
context: fork
allowed-tools: [Read]
argument-kind: positional
user-invocable: true
---

# admin-satellite-help

Shows the operator commands, their intent ids, and their preconditions from the satellite-network runbook.

This command takes no arguments; `$ARGUMENTS` is empty.

## Commands

- `/satellite-status`
- `/satellite-resume`
- `/satellite-approve`
- `/satellite-reject`
- `/satellite-discard`
- `/satellite-publish-cadence`
- `/satellite-republish`
- `/satellite-decommission`
- `/satellite-decommission-stage2`
- `/satellite-decommission-abort`
- `/satellite-mark-handoff`
- `/satellite-help`

Canonical skill names are `/admin-satellite-*`. Deprecated `/pbn-*` aliases still resolve during the migration window.
