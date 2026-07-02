---
name: admin-pbn-teardown-abort
aliases:
  - pbn-teardown-abort
description: Abort an in-progress satellite-network teardown before stage 2 starts.
version: "1.0.0"
_schema_version: "3.0.0"
model: sonnet
tools: Read, Write, Bash
output-type: artifact
workspace: admin
context: fork
allowed-tools: [Read, Write, Bash]
disable-model-invocation: true
user-invocable: true
intent_id: teardown
---

# admin-pbn-teardown-abort

Aborts teardown while the network is in `tearing_down` or `cooldown`.

## Input

- `network_id`

## Process

1. Require network state `tearing_down` or `cooldown`.
2. Invoke `admin-pbn-network-teardown` with action `abort`.
3. Preserve the teardown audit trail.
4. Regenerate STATUS.html after the transition.

## Must Not

- Abort after stage 2 starts
- Delete teardown snapshots
