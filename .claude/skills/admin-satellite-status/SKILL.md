---
name: admin-satellite-status
aliases:
  - satellite-status
  - admin-pbn-status
  - pbn-status
description: |
  Regenerates and reports the active satellite network's STATUS.html surface without mutating any ledger or blueprint state. Resolves the active network id, reads the network ledger, refreshes the status surface through cast-satellite-status-report when it is stale, and returns the STATUS.html path with a network state summary. Use it to inspect satellite-network progress, site states, and teardown posture at any time.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-4-8
effort: medium
tools: Read, Bash
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Bash]
user-invocable: true
intent_id: status
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-status "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-satellite-status

Inspects the active satellite network without mutating the ledger.

## Input

- Active SEO workspace
- Active satellite-network ledger

## Process

1. Resolve the active `network_id`.
2. Read the network ledger and current STATUS.html path.
3. Invoke `cast-satellite-status-report` for the active network when the status surface is stale. Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and spawn through `Agent`. Native `Skill` invocation is rejected by design.
4. Return the STATUS.html path and network state summary.

## Must Not

- Advance blueprint phases
- Mutate network state
- Create a separate command registry
