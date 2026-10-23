---
name: design-satellite-homepage
description: Writes the network homepage directions file and each site's saved homepage design. The renderer enforces bindings and owns head/chrome; instructions carry industry, copy, sidecar, photos and direction only.
context: fork
agent: general-purpose
background: true
model: claude-opus-5-5
effort: medium
allowed-tools: [Read, Write, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
inputs:
  required:
    - key: network_id
      type: string
    - key: manifest_path
      type: path
  optional:
    - key: directions_path
      type: path
    - key: network_config_path
      type: path
routes:
  network-plan: [units/network-plan]
  default: [units/site-design, repairs/site-design-repair]
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-satellite-homepage "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-satellite-homepage "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-satellite-homepage "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-satellite-homepage "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-satellite-homepage "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-satellite-homepage "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-satellite-homepage "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-satellite-homepage "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-satellite-homepage "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-satellite-homepage "$ARGUMENTS" --page 10`

# Design Satellite Homepage

Handoff path: $ARGUMENTS

## Phase lane

For the orchestrator driving the `network-homepage-design` phase. The network root is the satellite-network workspace root for `network_id`.

1. Run `bun .claude/skills/design-satellite-homepage/scripts/design-prep.ts <network_id>` and read `<network_root>/00-network/homepage-design-prep.json`.
2. When prep emits `homepage-design-handoffs/network-plan.json`, dispatch it first (one session).
3. After the plan dispatch returns, re-run `design-prep.ts`, then dispatch (a) `display-copy-handoffs/<site>.json` on `write-satellite-content` for `needs_display_copy` sites, (b) `bun .claude/skills/dev-render-satellite/scripts/photo-gate.ts --network <id> --sites <ids>` for `needs_photo_gate` sites (operator-driven reply path), (c) site design handoffs in parallel, max 5.
4. After each returned dispatch, run `record-design-step.ts --handoff <path> --step <plan|design|repair|display-copy> --site <id|-> --revision <n|null>`.
5. When prep emits zero handoffs at entry, close the phase with `bun .claude/workflow/scripts/enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at network-build`; otherwise close with `bun .claude/workflow/scripts/advance-phase.ts --from network-homepage-design --manifest <network_root>/00-network/homepage-design-manifest.yaml`.

## Work

Read `inputs.manifest_path` and `work.items[].spec_path`, then execute the dispatched subroutine for each unit (the resolved route carries the subroutine paths). Write the log-facts log to `outputs.log_path` with `units[]` naming every dispatched `unit_id`.

Reply with exactly:

```
DONE
Log: [outputs.log_path]
```
