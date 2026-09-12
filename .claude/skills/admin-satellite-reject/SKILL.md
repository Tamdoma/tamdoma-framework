---
name: admin-satellite-reject
aliases:
  - satellite-reject
  - admin-pbn-reject
  - pbn-reject
description: |
  Rejects selected satellite-network sites with explicit halt reasons or freezes the whole network at the human gate. Site-level rejection writes per-site halt_reason, marks each site halted, and resolves the checkpoint gate with approve so accepted sites continue; whole-network rejection resolves the gate with stop. Regenerates STATUS.html and never clears stopped checkpoint gates without the operator typing RESUME.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-4-8
effort: medium
tools: Read, Write, Bash
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Write, Bash]
user-invocable: true
intent_id: reject_or_halt
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-reject "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-satellite-reject

Rejects selected sites with explicit halt reasons or freezes the whole network.

## Input

- `network_id`
- `reason`
- Optional site ids

## Process

1. For site-level rejection, write per-site `halt_reason` and mark each site halted.
2. For site-level rejection, call `resolveCheckpointGate({ action: "approve" })` so accepted sites can continue.
3. For whole-network rejection, call `resolveCheckpointGate({ action: "stop" })`.
4. Regenerate STATUS.html through the satellite-network wrapper.

## Must Not

- Invent a satellite network-specific gate store
- Clear stopped checkpoint gates without the operator typing `RESUME`
