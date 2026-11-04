# Chart: lost-completion-replay

## Destination

A skill dispatch whose completion write was lost to a hook-state lock timeout closes its phase through recheck-completion from proven terminal evidence, with no hand edit of hook state and no completion of a still-running worker.

Route: lifecycle

## Forks taken

- [Split](../fixture-clock/forks/split.md): this chart's grouping (A's pick, carried).
- [Lost receipt](forks/lost-receipt.md): recheck recovers the forked receipt from the caller transcript, proves the stop with the shared judge, binds and claims the exact attempt in one checked write and completes through the existing completer; posttool-skill writes each forked receipt once; two leaves, replay blocked by the one-write leaf for its shared bind helper (A's pick, corrected after check and leaf review).

## Open forks

none

## Fog

## Off route

- recheck-completion's inline non-fork branch passes `argsPath: dispatch.window_key`, wrong for slot skills (D, slots/lost-receipt-D.md pitfall 3): not #522's path.
- `finalizeDispatchRecord` writes twice on slot-skill completion, and SubagentStop writes `recordAgentStop` and `holdPendingStop` separately (D Q5, C Q-Y1): adjacent write reductions, not needed for this destination.
- Rooting held stops or ledger entries for unbound dispatches (D Q1): no retention change; the transcript receipt survives.
- Lock timeout, hook-state size or lock-hold work: still locked off by satellite-walk-unblock dispatch-close without a measured trace.

## Pending steps

none

## Mode record

- mode 2026-11-02T18:26:29Z wA:pMT 467583ed-6040-4e63-9d13-7bae34ed0d37: on handed: the issues pulled 2026-11-02 (#521-#532 in issues/seeds; #506-#518 already charted), split into charts fixture-clock, lost-completion-replay, recorded-plan-fit, sameness-contracts, nav-hierarchy, same-client-hosting, shopify-launch-steps; consultants B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0
- mode 2026-11-02T19:00:26Z wA:pMT 467583ed-6040-4e63-9d13-7bae34ed0d37: handover 2026-11-02T19:00:26Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/lost-completion-replay/slots/door-reset.log: handed lost-completion-replay (#522; next), recorded-plan-fit (#523, #524), sameness-contracts (#526-#530), nav-hierarchy (#531), same-client-hosting (#525), shopify-launch-steps (#532); fixture-clock handed off 2026-11-02; consultants B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0; instructions none
- mode 2026-11-02T19:00:57Z wA:pMT 535e7d31-4e14-4aa8-8bed-5b25f1284ca9: continue autopilot (handover 2026-11-02T19:00:26Z)

## Autopilot

- switch-on: INTAKE.md "Source: operator door pane wA:pMT 2026-11-02T18:26:29Z"
- consultant: B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0, created fresh at open (no loss)
- consultant: B, C, D restarted fresh in their panes on entry to this chart (peer-restart.ts, all restarted, no loss)
- route: lifecycle
- handed off: receipt-one-write, lost-receipt-replay (blocked by receipt-one-write) in issues/open/lost-completion-replay, akrogon status valid
- consultant: one fork notes round, one rebuttal round, one final-shape check and one leaf review by B, C, D (slots/lost-receipt-*.md, slots/leaf-review-*.md)
- recorded only: none outside the handed list touched this chart
- friction: the opening map covered every chart in one shared exchange, so this chart restarted the consultants and ran its own blind fork notes
- usage: chart lost-completion-replay - operator wait 32.8 min, operator turns 1; A=50192, B=20470, C=unmeasured, D=unmeasured output (USAGE.md)
- pick against recommendation: none

Handed off 2026-11-02
