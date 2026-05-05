# Anchor Distribution

## Production Mode

Production Mode uses exact network math. The orchestrator must pass both `network_anchor_used_so_far` and `planned_network_client_link_total`.

1. `planned_site_total = total_pages`.
2. `planned_total = planned_network_client_link_total`.
3. Compute desired final network counts by largest-remainder rounding over `anchor_distribution[type] * planned_total`.
4. Compute deficit per type as `desired_final[type] - network_anchor_used_so_far[type]`.
5. Allocate the current site's `planned_site_total` slots from positive deficits.
6. Shuffle assigned types onto page link IDs by `sha256(link_id|seed)`.

Missing `planned_network_client_link_total` is `MISSING_REQUIRED_INPUT`, not a warning.

## Direct Mode

Direct Mode exists for fixtures and manual probes. It runs greedy allocation against `total_pages`, emits `mode: "direct"`, and produces non-production-consumable artifacts.

## Rounding

Largest-remainder rounding floors every raw target and distributes remaining slots to the largest fractional remainders. Ties are ordered by `branded`, `partial_match`, `naked`, `exact_match`.

## Summary

`anchor_summary` records the count actually assigned on the current site. The orchestrator owns the canonical running totals.
