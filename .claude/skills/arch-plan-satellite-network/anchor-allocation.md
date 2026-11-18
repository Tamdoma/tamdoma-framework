# Anchor Allocation

## One Link Per Site

Every satellite site carries exactly one client link. The planner never emits
per-page client links beyond the placement rule for the site's assigned
position.

1. `planned_total = site count`: affected sites plus peers, one link each.
2. Compute desired final network counts by largest-remainder rounding over
   `anchor_distribution[type] * planned_total`. Tie order: `branded`,
   `partial_match`, `naked`, `exact_match`. Peers' recorded `anchor_summary`
   sums subtract from the desired counts once — their placements are never
   charged again. A `partial_match` deficit is placeable while the network
   has any home site, affected or peer. When a desired type the peers
   already exhausted blocks an affected rank or footer site, the halt names
   the recovery: change `anchor_distribution` or the affected set.
3. Assign per placement:
   - `rank` sites take `branded`.
   - `footer` sites take `branded` or `naked`.
   - `partial_match` is valid only on `home` sites.
4. Assignment order: rank first, then `partial_match` to home sites, then
   footer, then the remainder to home. Ties resolve through `hashOrder`.
5. Anything unplaceable (`exact_match > 0`, or `partial_match` with no home
   site) halts `ANCHOR_MIX_UNPLACEABLE` naming needed and available counts.

## Summary

`anchor_summary` in each 0.2.0 link plan sums to 1: the single link the site
received. Peers recover their recorded counts from their own 0.2.0 files; the
orchestrator owns the canonical running total.
