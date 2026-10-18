---
name: admin-satellite-decommission-abort
aliases:
  - satellite-decommission-abort
  - admin-pbn-teardown-abort
  - pbn-teardown-abort
description: |
  Aborts an in-progress satellite-network teardown before stage 2 starts. Requires the network to be in tearing_down or cooldown state, invokes admin-satellite-network-decommission with the abort action, preserves the full teardown audit trail and snapshots, and regenerates STATUS.html after the transition. Refuses to abort once stage 2 has started, so domain and hosting retirement are never interrupted mid-flight.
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

# admin-satellite-decommission-abort

Aborts teardown while the network is in `tearing_down` or `cooldown`.

## Input

- `network_id`

The command receives `network_id` as `$ARGUMENTS`.

## Process

1. Require network state `tearing_down` or `cooldown`.
2. Invoke `admin-satellite-network-decommission` with action `abort`. Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` using `--mode direct` and invoke through the `Skill` tool with the handoff path as the argument.
3. Preserve the teardown audit trail.
4. Regenerate STATUS.html after the transition. Draft that refresh handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` using `--mode direct` and invoke through the `Skill` tool with the handoff path as the argument. A refresh failure is its own failure: report it with the reported code, keep the recorded teardown outcome, and never repeat teardown for a refresh-only failure.

## Must Not

- Abort after stage 2 starts
- Delete teardown snapshots
