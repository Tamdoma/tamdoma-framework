# Blueprint alias

## Question
Do workspaces still naming `satellite-network` get an alias to v2, or a state migration?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- Rename alias fork (C) [map-merged](../slots/map-merged.md)
- Skill hook rejects with unreadable-blueprint (#194 source)
- Autopilot map and rebuttal 2026-10-18 at a050863d7: [forks-merged](../slots/forks-merged.md), [rebuttal B](../slots/forks-rebuttal-B.md). The blueprint was retired, not renamed: `remove-legacy-route/brief.md:24` requires the old name to fail like any unknown blueprint (B F4). v2 is a build route frozen networks cannot use (A,B). A direct draft skips blueprint context (`handoff-resolver.ts:619-622`), and direct mode worked in the intake (B R2). `--mode` is a required argument the agent picks (`handoff-resolver.ts:1172-1175`), and the status and decommission wrappers do not say which (A).

## Taken
2026-10-18, A's pick in autopilot (not an operator answer).

No alias, no state migration, no hook change. The four frozen-lane wrappers (`admin-satellite-status`, `admin-satellite-decommission`, `-stage2`, `-abort`) draft their handoffs with `--mode direct`, and the runbook's frozen-network line says status and shutdown run in direct mode. (A,B)

Reason: the retired name keeps failing as the retirement decided, and the supported commands no longer depend on the saved blueprint name.

Rejected: alias to v2 (wrong route, contradicts retirement), migrating saved execution state (no demonstrated need, B R2), a retired-name hook branch (amends retirement).
