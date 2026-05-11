---
name: admin-pbn-mark-handoff
aliases:
  - pbn-mark-handoff
description: Mark a live satellite-network site as handed off to the operator.
version: "1.0.0"
_schema_version: "3.0.0"
model: sonnet
tools: Read, Write
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Write]
disable-model-invocation: true
user-invocable: true
intent_id: mark_handoff
---

# admin-pbn-mark-handoff

Marks one site as handed off after it is live.

## Input

- `network_id`
- `site_id`

## Process

1. Require the site state to be `live`.
2. Set the site state to `handed_off`.
3. Set `handed_off: true`.
4. Regenerate STATUS.html.

## Must Not

- Create an aggregate `mixed_handoff` network state
- Mark non-live sites as handed off
