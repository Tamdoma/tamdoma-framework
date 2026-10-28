# Intake: verify-time-tradeoffs

## Scope

framework: remove or shrink the three trade-offs left by issues/chart/merge-verify-time (D1 re-record cost and merge-time staleness, D2 machine Chrome drift, D3 no slowdown alarm) without giving up its merge-time gains. D3's alarm belongs to akrogon and is filed there through seed-issue; this chart's leaf covers D1 and D2.

## Provenance

- Operator: door session 2026-10-28, messages after the merge-verify-time handoff

## Source: operator 2026-10-28 (1)

what do we do about the tradeoffs. Can we eliminate them somehow without sacrificing the gains?

## Source: operator 2026-10-28 (2)

elid

## Source: operator 2026-10-28 (3)

yes.

## Agent findings

- F1 Chain fixture inputs changed often: 45 commits touched `fixture-network/homepage-chain` or `fixture-network/sites`, and 54 touched `dev-render-satellite/renderers`, from 2026-10-14 to 2026-10-28 (git log). Re-recording will be routine.
- F2 Two leaves changing the same chain package state at once: the second fails its merge verify on the stale key and must re-record.
- F3 The repo pins `@playwright/test` 1.63.0; `node_modules/playwright-core/browsers.json` names Chromium revision 1243 (153.0.8010.12), installed at ~/.cache/ms-playwright/chromium-1243. The machine's own Chrome and Chromium are 156.0.8078.47.
- F4 Blepsis is used only at capture; replay never starts it.
