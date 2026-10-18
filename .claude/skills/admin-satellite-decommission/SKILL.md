---
name: admin-satellite-decommission
aliases:
  - satellite-decommission
  - admin-pbn-teardown
  - pbn-teardown
description: |
  Starts stage 1 graceful teardown for a live satellite network. Requires the network ledger state to be live plus an explicit --confirm flag, writes current_state tearing_down, invokes admin-satellite-network-decommission with the stage_1 action to snapshot evidence and remove client links, and regenerates STATUS.html after the stage transition. Never bypasses the underlying teardown skill and never runs without explicit confirmation.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Bash
output-type: artifact
workspace: admin
context: fork
allowed-tools: [Read, Write, Bash]
argument-kind: positional
user-invocable: true
intent_id: teardown
---

# admin-satellite-decommission

Starts stage 1 of `admin-satellite-network-decommission`.

## Input

- `network_id`
- `--confirm`

The command receives `network_id` and `--confirm` as `$ARGUMENTS`.

## Process

1. Require the network ledger state to be `live`.
2. Write `current_state: tearing_down`.
3. Invoke `admin-satellite-network-decommission` with action `stage_1`. Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` using `--mode direct` and invoke through the `Skill` tool with the handoff path as the argument.
4. Regenerate STATUS.html after the teardown result. Draft that refresh handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` using `--mode direct` and invoke through the `Skill` tool with the handoff path as the argument. A refresh failure is its own failure: report it with the reported code, keep the recorded teardown outcome, and never repeat teardown for a refresh-only failure.

## Must Not

- Skip the existing teardown skill
- Run without explicit confirmation
