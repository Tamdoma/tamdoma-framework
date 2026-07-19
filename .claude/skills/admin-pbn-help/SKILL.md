---
name: admin-pbn-help
aliases:
  - pbn-help
description: |
  Shows the operator command reference for satellite-network PBN workflows: the ten pbn-* commands, their intent ids, and their preconditions from the satellite-network runbook. Covers status, resume, approve, reject, drip, teardown staging, teardown abort, and handoff marking. Read-only; when alias exposure is unavailable in a runtime it points operators at the canonical /admin-pbn-* command names.
version: "1.0.0"
_schema_version: "3.0.1"
model: sonnet
tools: Read
output-type: log
workspace: admin
context: fork
allowed-tools: [Read]
disable-model-invocation: true
user-invocable: true
---

# admin-pbn-help

Shows the ten operator commands, their intent ids, and their preconditions from the satellite-network runbook.

## Commands

- `/pbn-status`
- `/pbn-resume`
- `/pbn-approve`
- `/pbn-reject`
- `/pbn-drip`
- `/pbn-teardown`
- `/pbn-teardown-stage2`
- `/pbn-teardown-abort`
- `/pbn-mark-handoff`
- `/pbn-help`

If alias exposure is unavailable in a runtime, use the canonical `/admin-pbn-*` command names.
