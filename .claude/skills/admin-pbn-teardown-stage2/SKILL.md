---
name: admin-pbn-teardown-stage2
aliases:
  - pbn-teardown-stage2
description: |
  Completes stage 2 teardown for a satellite network after the cooldown has elapsed. Requires network state cooldown, verifies cooldown timing through the teardown skill preflight, invokes admin-pbn-network-teardown with the stage_2 action to retire domains and hosting, records the terminal archived state from the teardown output, and regenerates STATUS.html. Never retires domains before the cooldown window ends.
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

# admin-pbn-teardown-stage2

Completes the second stage of `admin-pbn-network-teardown`.

## Process

1. Require network state `cooldown`.
2. Verify cooldown elapsed through the teardown skill preflight.
3. Invoke `admin-pbn-network-teardown` with action `stage_2`.
4. Record terminal archived state from the teardown output.
5. Regenerate STATUS.html after the transition.

## Must Not

- Retire domains before cooldown elapses
- Bypass teardown preflight
