---
name: admin-satellite-decommission-stage2
aliases:
  - satellite-decommission-stage2
  - admin-pbn-teardown-stage2
  - pbn-teardown-stage2
description: |
  Completes stage 2 teardown for a satellite network after the cooldown has elapsed. Requires network state cooldown, verifies cooldown timing through the teardown skill preflight, invokes admin-satellite-network-decommission with the stage_2 action to retire domains and hosting, records the terminal archived state from the teardown output, and regenerates STATUS.html. Never retires domains before the cooldown window ends.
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

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-decommission-stage2 "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-satellite-decommission-stage2

Completes the second stage of `admin-satellite-network-decommission`.

## Process

1. Require network state `cooldown`.
2. Verify cooldown elapsed through the teardown skill preflight.
3. Invoke `admin-satellite-network-decommission` with action `stage_2`. Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and spawn through `Agent`. Native `Skill` invocation is rejected by design.
4. Record terminal archived state from the teardown output.
5. Regenerate STATUS.html after the transition.

## Must Not

- Retire domains before cooldown elapses
- Bypass teardown preflight
