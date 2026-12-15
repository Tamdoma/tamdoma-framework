# Split

## Question

Decision record under Full autopilot (A's, not operator words). How does the taken launch shape split into issues and leaves?

- a: one issue `shopify-launch` with one leaf `shopify-launch-extension` in the framework. Reason: one destination, one observable outcome (a selectable extension that owns the store side), every part edits the same extension folder and blueprint and is proven by one composition run. Cost: none found.
- b: two leaves (manifest and blueprint wiring; extension.md procedure). Cost: the procedure has no consumer until the wiring lands, and neither half is checkable alone as the outcome.

## Findings

- forks/launch-shape.md `## Taken`: one framework leaf, extension folder plus one blueprint.
- Destination check 2026-12-13T09:21:24Z: `akrogon pull` at the framework root exit 0; the only seed matching the scoped work is issues/seeds/1011-feature-request-shopify-extension-needs.md, the chart's own source (full match, A confirms).

## Taken

A's pick under Full autopilot, 2026-12-13: a. Reason: evidence (one outcome, one destination) and the standing value simplicity. Rejected: b (splits one outcome with no independent check).
