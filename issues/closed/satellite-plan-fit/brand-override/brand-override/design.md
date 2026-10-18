# Design: brand-override

## Binding decisions, verbatim

### Brand override
Verbatim from [brand-override](../../../../chart/satellite-plan-fit/forks/brand-override.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/satellite-plan-fit/slots/forks-merged.md).

1. Option (a) (B, A adopts). A site without the field keeps its generated name.
2. Rejected: (b) (B: reading `working_title` renames every network that never chose a brand).
3. `working_title` stays unread. Removing it is a seed offer, not this chart.

### Other satellite-plan-fit decisions
Excluded: owned by the sibling leaves replay-cases, page-draw-preview, dilutor-fit, pool-parity, neutral-identities, hub-child-links. The persona length cap ([persona-cap](../../../../chart/satellite-plan-fit/forks/persona-cap.md)) is held for the operator and is not part of this leaf.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the plumbing fixture config with one site given an override.
- Synthetic, labelled: the empty and non-string override.
- Deterministic scripts, so no live run.
- No auth, secret or browser is involved.

## Leaf architecture
Owned surfaces: `satellite-network-config.schema.json` (site entry), the forward in `arch-plan-satellite-network/scripts/network-plan.ts:862-870`, and their tests.

Literal interfaces: `business_name_override` in `generate-persona.ts:301`, `:549`.

States and their consumers: the persona business name. Consumers: briefs, chrome and pages.

Exclusions: `working_title`, identity text (neutral-identities).

Dependencies: none.

Open for the plan: none.
