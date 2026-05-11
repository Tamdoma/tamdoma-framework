---
name: admin-pbn-status
aliases:
  - pbn-status
description: Regenerate and report the active satellite-network STATUS.html surface.
version: "1.0.0"
_schema_version: "3.0.0"
model: sonnet
tools: Read, Bash
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Bash]
disable-model-invocation: true
user-invocable: true
intent_id: status
---

# admin-pbn-status

Use this operator command to inspect the active satellite network without mutating the ledger.

## Input

- Active SEO workspace
- Active satellite-network ledger

## Process

1. Resolve the active `network_id`.
2. Read the network ledger and current STATUS.html path.
3. Invoke `cast-pbn-status-report` for the active network when the status surface is stale.
4. Return the STATUS.html path and network state summary.

## Must Not

- Advance blueprint phases
- Mutate network state
- Create a separate command registry
