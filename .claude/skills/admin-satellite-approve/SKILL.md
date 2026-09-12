---
name: admin-satellite-approve
aliases:
  - satellite-approve
  - admin-pbn-approve
  - pbn-approve
description: |
  Approves a satellite network at the network-human-gate checkpoint after deploy-readiness passes. Runs scripts/resolve-gate.ts, which requires overall_status pass, enforces the strategy.audit_evidence_ttl_days freshness window so stale audit evidence is never approved, writes gate_opened_at when absent, resolves the checkpoint gate with the approve action, and records current_state approved for the network.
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
intent_id: approve
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-approve "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-satellite-approve

Approves the existing framework checkpoint for the satellite-network human gate.

## Input

- `network_id`

## Process

1. Run `scripts/resolve-gate.ts <network_id>`.
2. The script requires `overall_status: pass`.
3. The script enforces `strategy.audit_evidence_ttl_days`.
4. The script writes `gate_opened_at` if absent.
5. The script calls `resolveCheckpointGate({ action: "approve" })`.
6. The script records `current_state: approved`.

## Must Not

- Call `setCheckpointGate`
- Import `hook-state.ts` helpers other than `getCheckpointGate` and `resolveCheckpointGate`
- Approve stale audit evidence
