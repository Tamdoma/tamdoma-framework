---
name: admin-satellite-republish
aliases:
  - satellite-republish
description: |
  Republishes a live satellite-network site by returning it to the built state so the deploy lane can run again. Requires current_state live and --confirm; calls scripts/republish.ts, which refuses non-live sites, writes the live -> built transition, and appends a republish phase-log entry. Regenerates STATUS.html.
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
intent_id: republish
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-republish "$ARGUMENTS"`


# admin-satellite-republish

Returns a live site to built so it can redeploy.

## Input

- `network_id`
- `site_id`
- Required `--confirm`

## Process

1. Require `--confirm`; refuse without it.
2. Run `scripts/republish.ts` with the network and site ids.
3. The script requires `current_state: live`, writes the `live -> built` transition, and appends a `republish` phase-log entry.
4. Regenerate STATUS.html through the satellite-network wrapper.

## Must Not

- Republish non-live sites
- Edit the ledger by hand
