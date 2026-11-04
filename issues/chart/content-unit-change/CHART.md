# Chart: write-content retires or adds one page after content phases close

## Destination

After content phases close, write-content retires or adds single units through one deterministic batch-lane reconcile command, unchanged units keep their completed outcome proof through a generation-scoped transfer, and only the added and rewritten units are written and reviewed before the walk returns to client review (#516).

Route: lifecycle

## Forks taken

- [Outcome transfer](forks/outcome-transfer.md): in-place manifest rewrite with revision-valid records carried into a generation-scoped successor request (A's pick, corrected after B and C).
- [Inventory route](forks/inventory-route.md): one batch-lane reconcile command, rewrite mode add and hand-off, scoped rewrite and review, existing earlier-phase return (A's pick, corrected after B and C).

## Open forks

none

## Fog

## Off route

- The 119-of-121 hash mismatch after content-writing-review (#516 second observation): no reproduction or consumer artifacts; recorded only.
- Whole-site content prep reruns and outcome-store rearchitecture: not needed for #516.

## Pending steps

none

## Mode record

- mode 2026-11-03T12:45:55Z t5 a0c71fd6-26ad-40e4-9976-2238a7ecd22b: on handed: all pulled seeds (#506-#537, issues/seeds pulled 2026-11-03), consolidated into stale-dispatch-close, copy-bound-accept, network-spread, about-titles, content-unit-change (about-titles split from network-spread at the opening map); consultants B codex fw-slot-b, C pi fw-slot-c (hc children of t5)

## Autopilot

- switch-on: INTAKE.md "Source: operator door pane t5 2026-11-03T12:45Z"
- route: lifecycle
- consultant: B and C restarted fresh at chart entry (t38, t39), first task the final-shape check of both forks
- consultant: final-shape check of both forks, combined correction check and leaf review, one focused recheck; no loss
- friction: the correction check and the leaf review ran as one exchange to save a round
- handoff review (A, autopilot): issues/open/content-unit-change, leaves unit-outcome-transfer and unit-inventory-reconcile (blocked by unit-outcome-transfer, consumes its exported transfer and the inventory_generation term); sources #516 on both; grants none; no live run; no paid launch; no seats block; route lifecycle
- handed off: unit-outcome-transfer, unit-inventory-reconcile (issues/open/content-unit-change, akrogon status valid 2026-11-03T13:41:23Z)
- usage: chart content-unit-change - operator wait 9.6 min, operator turns 1; A=15117, B=11597, C=0 output (USAGE.md)

Handed off 2026-11-03
