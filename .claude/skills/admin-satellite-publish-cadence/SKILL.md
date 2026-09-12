---
name: admin-satellite-publish-cadence
aliases:
  - satellite-publish-cadence
  - admin-pbn-drip
  - pbn-drip
description: |
  Runs the publish cadence cadence engine for satellite-network sites that are live or handed off. Verifies at least one qualifying site exists, passes through to write-satellite-publish-cadence with the active network handoff, appends the emitted cadence record to drip_history, and regenerates STATUS.html. Never runs drip suggestions for non-live networks and never mutates deploy or teardown state.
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
intent_id: drip
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-publish-cadence "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-satellite-publish-cadence

Passes through to `write-satellite-publish-cadence` after verifying at least one site is live or handed off.

## Process

1. Resolve the active network ledger.
2. Require at least one site in `live` or `handed_off`.
3. Invoke `write-satellite-publish-cadence` with the active network handoff. Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and spawn through `Agent`. Native `Skill` invocation is rejected by design.
4. Append the emitted cadence record to `drip_history`.
5. Regenerate STATUS.html through the satellite-network wrapper.

## Must Not

- Run drip suggestions for non-live networks
- Mutate deploy or teardown state
