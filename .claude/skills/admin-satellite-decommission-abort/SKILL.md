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
model: claude-opus-4-8
effort: medium
tools: Read, Write, Bash
output-type: artifact
workspace: admin
context: fork
allowed-tools: [Read, Write, Bash]
user-invocable: true
intent_id: teardown
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-decommission-abort "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-satellite-decommission-abort

Aborts teardown while the network is in `tearing_down` or `cooldown`.

## Input

- `network_id`

## Process

1. Require network state `tearing_down` or `cooldown`.
2. Invoke `admin-satellite-network-decommission` with action `abort`. Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and spawn through `Agent`. Native `Skill` invocation is rejected by design.
3. Preserve the teardown audit trail.
4. Regenerate STATUS.html after the transition.

## Must Not

- Abort after stage 2 starts
- Delete teardown snapshots
