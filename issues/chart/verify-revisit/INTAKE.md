# Intake: verify-revisit

## Scope

Destination: framework (`/home/ivan/Work/infra/tamdoma/framework`). Make `bun run framework:verify` (the merge check, about 20 minutes) substantially shorter without lowering what it catches. Grouping is decided after the opening map.

## Provenance

- Operator: 2026-10-24, door pane w8:pNP (akrogon session bacd17ee), after removing `full:` from every repo

## Source: operator 2026-10-24 w8:pNP

f3, chart it out, full autopilot. This has been a huge problem for me forever. Use both consultants and full autopilot. Find a way to make the test shorter. 20 mins is just too much. Look at it from all angles (cutting flakey tests, cutting unnecessary tests, and whatever else you and consultants find). We need to get it down substantially without sacrificing the quality. These tests were done a long time ago, and they need a detailed revisit.

Context the operator answered ("f3"): F3 from the door's prior reply, "The real fix: make framework's verify lighter or shorter. Then running everything at once stays cool and nothing has to wait. That is a framework chart, not an akrogon one."

## Agent findings

- `merge_checks.verify` runs `bun run framework:verify` (cheap stage, then `framework:verify:core` in parallel); leaf `checks` run only `framework:verify:cheap`. The 20 minutes is the merge verify (package.json `framework:verify`, `framework:verify:core`, `rest-a`..`rest-d`).
- Earlier speed charts, all handed off: verify-gate (2026-10-03), split-phase-gates (2026-10-07), verify-speed (2026-10-08), test-cost (2026-10-13), test-scratch (2026-10-15), suite-reshape (2026-10-19, destination "same assertions and same red/green verdicts, in less wall time"). This chart differs: the operator now allows cutting flaky and unnecessary tests.
- `akrogon flaky` at open (verify): runParity injects one browser (5), failing second prepareRun removes scratch root (4), unnamed (9), recorded skill source replays in shallow checkout (3), phase-capture captureStage (3), criterion 3 stale axis (2), plus 11 single hits.
- Failed leaf at open, outside this chart: homepage-chain-recording (operator grant G21 needed). Recorded only.
