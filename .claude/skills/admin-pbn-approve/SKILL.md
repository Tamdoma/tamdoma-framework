---
name: admin-pbn-approve
aliases:
  - pbn-approve
description: Approve a satellite network at the network-human-gate after deploy-readiness passes.
version: "1.0.0"
_schema_version: "3.0.0"
model: sonnet
tools: Read, Write, Bash
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Write, Bash]
disable-model-invocation: true
user-invocable: true
intent_id: approve
---

# admin-pbn-approve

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
