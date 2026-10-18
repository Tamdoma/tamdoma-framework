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
model: claude-opus-5-5
effort: medium
tools: Read, Write, Bash
output-type: artifact
workspace: admin
context: fork
allowed-tools: [Read, Write, Bash]
argument-kind: positional
user-invocable: true
intent_id: teardown
---

# admin-satellite-decommission-stage2

Completes the second stage of `admin-satellite-network-decommission`.

## Process

This command takes no arguments; `$ARGUMENTS` is empty.

1. Require network state `cooldown`.
2. Verify cooldown elapsed through the teardown skill preflight.
3. Invoke `admin-satellite-network-decommission` with action `stage_2`. Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` using `--mode direct` and invoke through the `Skill` tool with the handoff path as the argument.
4. Record terminal archived state from the teardown output.
5. Regenerate STATUS.html after the transition. Draft that refresh handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` using `--mode direct` and invoke through the `Skill` tool with the handoff path as the argument. A refresh failure is its own failure: report it with the reported code, keep the recorded archived state, and never repeat teardown for a refresh-only failure.

## Must Not

- Retire domains before cooldown elapses
- Bypass teardown preflight
