# Chart: satellite-scrim-rule

## Destination

The rendered-review rubric passes hero-background text on the renderer's pinned `.hero-scrim` (black .65 backing, white foreground) when the PNG shows it clearly readable, still fails any other translucent or non-pair surface, and keeps section-background on the opaque stamped pair, so a review outcome no longer depends on reading the rule literally. Source #381.

Route: lifecycle (debate no)

## Forks taken

- [scrim-rule](forks/scrim-rule.md): keep the opaque-pair pass, add the renderer's `.hero-scrim` pass when the PNG reads clearly, section-background stays strict (A's pick)

## Open forks

none

## Fog

none

## Off route

- A `page_content` repair route for renderer defects (B, opening map): workflow scope.
- A measured composited scrim pair in `contrast_pairs` (C): a new producer and capture-contract change for a value the allowlist already pins (fork scrim-rule Taken).

## Pending steps

none

## Mode record

- mode 2026-10-24T10:18:39Z wA:pMT 417fa4a5-0911-4d0d-86eb-6894b207e7e1: on handed #381 #382 #383 #384 #385 #386; consultants B wA:pMS, C wA:pTE; INTAKE.md "Source: operator 2026-10-24 autopilot switch-on"
- mode 2026-10-24T11:05:30Z wA:pMT 417fa4a5-0911-4d0d-86eb-6894b207e7e1: handover 2026-10-24T11:05:30Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-render-defects/slots/handover-2026-10-24T11:05:30Z.log: handed #381 #382 #383 (satellite-render-defects), #385 #386 (chart not yet created); consultants B (wA:pMS, codex), C (wA:pTE, pi)
- mode 2026-10-24T11:06:34Z wA:pMT e4bd5eb8-0619-4926-80e1-6f4bff7df709: continue autopilot (handover 2026-10-24T11:05:30Z)
- mode 2026-10-24T11:26:45Z wA:pMT e4bd5eb8-0619-4926-80e1-6f4bff7df709: handover 2026-10-24T11:26:45Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-display-size/slots/handover-2026-10-24T11:26:45Z.log: handed #385 #386 (photo-display-size), #381 (satellite-scrim-rule, waiting on operator approval of grant G1); consultants B (wA:pMS, codex), C (wA:pTE, pi)
- mode 2026-10-24T11:27:18Z wA:pMT 93f69d58-5370-492d-9f6f-8a231b928220: continue autopilot (handover 2026-10-24T11:26:45Z)
- mode 2026-10-24T13:24:50Z wA:pMT 93f69d58-5370-492d-9f6f-8a231b928220: continue autopilot (operator: "G1 approved, continue autopilot")
- mode 2026-10-24T13:36:19Z wA:pMT 93f69d58-5370-492d-9f6f-8a231b928220: off, every handed chart is handed off

## Autopilot

- switch-on: INTAKE.md "Source: operator 2026-10-24 autopilot switch-on"
- consultant: B wA:pMS codex, C wA:pTE pi; fork scrim-rule was worked with them inside chart satellite-render-defects (slots there) before the split
- route: lifecycle (direct not offered under autopilot)
- pick against recommendation: none; split from satellite-render-defects ({T}, fork renderer-release-shape, C dissents)
- wait cleared 2026-10-24T13:24:50Z: operator approved grant G1
- grant G1 approved by the operator in door pane wA:pMT, 2026-10-24T13:24:50Z, verbatim "G1 approved, continue autopilot": principal operator's Claude Code login on this host; account operator's Claude Code subscription; credential Claude Code login (no API key, ANTHROPIC_API_KEY unset), holder machine; targets claude-sonnet-5-5/low top-level dispatcher and claude-opus-5-5/medium review child through the Claude Code CLI (as recorded in both cases' evidence.json); operations: one charting proof call `env -u ANTHROPIC_API_KEY claude -p --output-format json --model claude-opus-5-5 --effort medium "Reply with the single word OK."`, then in the leaf `run-unit-outcome-proof.ts --kind rendered-review` re-recording the two committed cases stub and distinct-15 with their child launches and cleanup; effects paid sessions billed to the operator's Claude Code plan, recordings committed as test input, no deploys, DNS, purchases or public effects; bounds at most 2 attempts per case recording, a rebase re-record counts under the same bound, ceiling 5 top-level sessions; stop line: stop on attempts used up, pin or tier mismatch, any wish to hand-patch a recording or weaken an assertion, a launch repeated only to replace an unwanted verdict, or cleanup residue; lifetime ends when the leaf merges. Last recorded runs: stub 47 s, distinct-15 128 s (2026-10-22).
- consultant: B (codex, new session 01a16e16-27bc-7b80-87cf-f1d1ec323178) and C (pi, restarted 13:25) completed the leaf review; 6 corrections applied (proof records from the committed recordings, criteria moved off test files, agreement test fixed to existing exports, G1 counting stated strictly, criterion 1 opaque conditions), none held
- record fix: seats.yaml span 2026-10-24T11:26:07Z to 11:26:07Z removed; zero length, rejected by chart-usage.ts, measured nothing
- handed off: rubric-scrim-pass/rubric-scrim-pass (#381), lifecycle debate no, no slots block, grant G1 and 3 proofs in readiness.yaml; `akrogon status` shows it at plan.synthesis; #381 stays open as `sources` until the leaf delivers
- usage: chart satellite-scrim-rule - operator wait 11.5 min, operator turns 1; A=27504, B=2714, C=15990 output (USAGE.md)

Handed off 2026-10-24
