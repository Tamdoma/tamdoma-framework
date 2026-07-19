---
name: admin-pbn-drip
aliases:
  - pbn-drip
description: |
  Runs the PBN drip cadence engine for satellite-network sites that are live or handed off. Verifies at least one qualifying site exists, passes through to write-pbn-drip-cadence with the active network handoff, appends the emitted cadence record to drip_history, and regenerates STATUS.html. Never runs drip suggestions for non-live networks and never mutates deploy or teardown state.
version: "1.0.0"
_schema_version: "3.0.1"
model: sonnet
tools: Read, Write, Bash
output-type: artifact
workspace: admin
context: fork
allowed-tools: [Read, Write, Bash]
disable-model-invocation: true
user-invocable: true
intent_id: drip
---

# admin-pbn-drip

Passes through to `write-pbn-drip-cadence` after verifying at least one site is live or handed off.

## Process

1. Resolve the active network ledger.
2. Require at least one site in `live` or `handed_off`.
3. Invoke `write-pbn-drip-cadence` with the active network handoff.
4. Append the emitted cadence record to `drip_history`.
5. Regenerate STATUS.html through the satellite-network wrapper.

## Must Not

- Run drip suggestions for non-live networks
- Mutate deploy or teardown state
