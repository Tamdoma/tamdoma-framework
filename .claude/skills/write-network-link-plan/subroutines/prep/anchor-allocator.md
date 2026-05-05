# Anchor Allocator

## Purpose

Assign deterministic anchor types to the site's client-link slots.

## Procedure

1. Compute `planned_site_total = total_pages`.
2. In Production Mode, require `planned_network_client_link_total`; if absent, halt with `MISSING_REQUIRED_INPUT`.
3. In Direct Mode, set the allocation total to `planned_site_total` and emit `mode: "direct"`.
4. For each anchor type, compute the desired final count with largest-remainder rounding from `anchor_distribution[type] * planned_total`.
5. Subtract `network_anchor_used_so_far[type]` in Production Mode.
6. Allocate the current site's `planned_site_total` slots from the positive deficits, using largest remainders to resolve integers.
7. Deterministically shuffle assigned anchor types onto link slots by `sha256(link_id|seed|anchor)`.
8. Emit `anchor_summary` from the assigned slot counts.

## Output

Return:

```json
{
  "mode": "production",
  "slots": [{"link_id": "site-1:services", "anchor_type": "branded"}],
  "anchor_summary": {"branded": 6, "partial_match": 3, "naked": 1, "exact_match": 0}
}
```
