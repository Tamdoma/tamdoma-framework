---
name: admin-satellite-mark-handoff
aliases:
  - satellite-mark-handoff
  - admin-pbn-mark-handoff
  - pbn-mark-handoff
description: |
  Marks one live satellite-network site as handed off to the operator. Requires the site state to be live, sets the site state to handed_off with handed_off true, and regenerates STATUS.html. Never marks non-live sites as handed off and never creates an aggregate mixed_handoff network state, so per-site handoff tracking stays accurate while the rest of the network continues its lifecycle.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-4-8
effort: medium
tools: Read, Write
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Write]
user-invocable: true
intent_id: mark_handoff
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-mark-handoff "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-satellite-mark-handoff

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
