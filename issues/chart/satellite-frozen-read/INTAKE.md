# Intake: satellite-frozen-read

## Scope
Frozen 0.3.0 satellite networks can still render status and run the shutdown lane from their recorded configs, and workspaces naming the renamed blueprint still dispatch.

Grouping approved by operator 2026-10-10 ("1a"), split from `satellite-maintenance` by systems round 5a 2026-10-10.

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): no new seed. Scope unchanged.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#194
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#194
# Frozen 0.3.0 satellite networks cannot regenerate STATUS.html (0.5.0 network config rejected, no upgrade step), though the shutdown commands allowed on them regenerate it

Source: Tamdoma/tamdoma-framework#194
URL: https://github.com/Tamdoma/tamdoma-framework/issues/194

Unverified intake.

## Observation
After updating to release `3fd38a7e2`, `/admin-satellite-status` was run on a live network with a 0.3.0 ledger (10 sites, all live, built on release `44612466`). It ran `cast-satellite-status-report`, which halted with `INVALID_NETWORK_CONFIG`. `STATUS.html` was not rewritten and still shows the state from before the update.

Reported cause:
- The network's `satellite-network-config.json` is `_schema_version` `0.5.0` and has a top-level `link_payload_config`.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (around lines 37–38) now requires `const "0.6.0"`, with the description "A value other than this schema's const halts config loading; no upgrade step exists". Its `additionalProperties` also rejects `link_payload_config`.

Related documentation:
- `runbook.md:91` says networks on a recorded 0.3.0 ledger are frozen and take only `/satellite-decommission`, `/satellite-decommission-stage2` and `/satellite-decommission-abort`.
- `admin-satellite-decommission` SKILL.md, Process step 4: "Regenerate STATUS.html after the stage transition". The stage2 and abort skills also regenerate `STATUS.html`.

Decommission itself was not run. It is therefore not verified whether step 4 halts the command or only leaves `STATUS.html` stale.

Second observation from the same update: `.claude/workspaces/seo/blueprints/satellite-network.md` was removed and `satellite-network-v2.md` was added. The existing network's workspace `state.md` still names `blueprint: satellite-network`, so the Skill hook rejects blueprint-mode handoffs with `unreadable-blueprint`. The status run had to fall back to a direct-mode handoff.

## Location
- Release `3fd38a7e24ccb7110b0ccf0d85fbcd5c9a018ea2`; the same code is on main `09f8b8047`.
- `/admin-satellite-status` → `cast-satellite-status-report` (config loading).
- The shutdown lane (`admin-satellite-decommission`, `-stage2`, `-abort`), via its STATUS.html step.
- The workspace blueprint reference after the blueprint rename.

## Reproduction
1. Take a consumer with a satellite network on a 0.3.0 ledger and a 0.5.0 network config.
2. Update to `3fd38a7e2`.
3. Run `/admin-satellite-status`.

Deterministic.

## Expected behavior
The commands the framework still supports for frozen networks, including status regeneration as part of shutdown, work with the configs those networks were built with.

## Urgency
Every frozen network loses its status surface, and the STATUS step of the shutdown lane cannot succeed on any of them. No supported config upgrade exists. Known workaround: none sanctioned. Migrating the config to 0.6.0 by hand would alter the frozen network's recorded inputs.

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- Release-reconciliation class (A,B): schema bumps shipped with no reader for older recorded configs.
