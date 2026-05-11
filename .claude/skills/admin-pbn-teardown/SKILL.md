---
name: admin-pbn-teardown
aliases:
  - pbn-teardown
description: Start stage 1 graceful teardown for a live satellite network.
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

# admin-pbn-teardown

Starts stage 1 of `admin-pbn-network-teardown`.

## Input

- `network_id`
- `--confirm`

## Process

1. Require the network ledger state to be `live`.
2. Write `current_state: tearing_down`.
3. Invoke `admin-pbn-network-teardown` with action `stage_1`.
4. Regenerate STATUS.html after the stage transition.

## Must Not

- Skip the existing teardown skill
- Run without explicit confirmation
