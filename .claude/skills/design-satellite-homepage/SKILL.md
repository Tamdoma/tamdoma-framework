---
name: design-satellite-homepage
description: Writes the network homepage directions file and each site's saved homepage design. The renderer enforces bindings and owns head/chrome; instructions carry industry, copy, sidecar, photos, direction and any redesign reasons.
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
    - key: directions_path
      type: path
    - key: network_config_path
      type: path
  optional:
    - key: repair
      type: object
      description: "Repair object design-prep emits on repair and rebind units ({kind, items}); absent on create and redesign units. record-design-step classifies its presence as the repair step."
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

1. Run `bun .claude/skills/design-satellite-homepage/scripts/design-prep.ts <network_id>` and read `<network_root>/00-network/homepage-design-prep.json`. The plan handoff's `network_root` input feeds the `homepage-directions-valid` gate (`check-homepage-directions.ts` reads each site's sitemap under it).
2. When prep emits `homepage-design-handoffs/network-plan.json`, dispatch it first (one session).
3. After the plan dispatch returns, re-run `design-prep.ts`, then dispatch (a) `display-copy-handoffs/<site>.json` on `write-satellite-content` for `needs_display_copy` sites, (b) `bun .claude/skills/dev-render-satellite/scripts/photo-gate.ts --network <id> --sites <ids>` for `needs_photo_gate` sites (operator-driven reply path), (c) site design handoffs in parallel, max 5.
   To redesign saved sites, the operator writes `00-network/homepage-design-request.json` with `operator_named_sites` (the site ids to redesign) and `operator_reasons` (one non-blank reason per named site, keyed by site id). Each reason is required until the request is consumed for that site; otherwise prep refuses `DESIGN_REQUEST_INVALID`.
4. After each returned dispatch, run `bun .claude/skills/design-satellite-homepage/scripts/record-design-step.ts --handoff <path>`.
5. After the last site design dispatch of a round returns, run `bun .claude/skills/_shared/scripts/check-site-design.ts --network <network_root>` — one collector-backed cross-site comparison over the round's saved packages refusing each site whose package literal sentence repeats another site's (SITE_PACKAGE_TEXT_REPEAT) or whose stylesheet holds CSS `content` copy (SITE_PACKAGE_CSS_CONTENT). The pass writes `05-design-system/design-review-request.json` under each refused site; re-run `design-prep.ts` and dispatch its emitted repair units as the next round. Repeat until the pass exits 0.
6. Prep also writes `00-network/renderer-upgrade.json` (`{to_version, site_ids[]}` over the designed sites whose build record pins a renderer below the floor; the file keeps every listed member still pending a build at the target and adds this run's admitted sites) and migrates admitted sites' chrome.json to the section-root `nav_routes`; plan-only runs leave `renderer-upgrade.json` untouched. It is the `renderer_upgrade_path` input the photo-gate detour and the following `network-build` consume — pass it as `run-sites.ts`/`photo-gate.ts` `--upgrade <network_root>/00-network/renderer-upgrade.json` when invoking those phases.
7. Close the phase with `bun .claude/workflow/scripts/advance-phase.ts --from network-homepage-design --manifest <network_root>/00-network/homepage-design-manifest.yaml`.

## Subroutines

| id | purpose | use when | multi-fit |
|---|---|---|---|
| `units/network-plan` | Write the network homepage directions file, one industry-derived direction plus per-kind arrangement per site. | Prep emitted the network-plan handoff (directions absent or invalid). | no |
| `units/site-design` | Write one site's design package from industry, direction and per-kind ideas. | A create or operator-redesign unit was emitted for the site. | no |
| `repairs/site-design-repair` | Repair the saved package against binding-repair or reviewer reasons. | The spec carries a repair object. | no |

## Work

Read `inputs.manifest_path` and `work.items[].spec_path`, then execute the dispatched subroutine for each unit (the resolved route carries the subroutine paths). Write the log-facts log to `outputs.log_path` with `units[]` naming every dispatched `unit_id`.

Reply with exactly:

```
DONE
Log: [outputs.log_path]
```

Last step, run gates: `bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS`; repeat until it reports the complete set or `nothing verified` (a `nothing verified` report is terminal: no gate binds the dispatch).
