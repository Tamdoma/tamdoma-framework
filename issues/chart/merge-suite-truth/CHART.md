# Chart: merge-suite-truth

## Destination

A framework merge verify goes red only for a real product failure: no test reruns a suite the verify already runs or copies the checkout to prove history-freedom, no test reads git history it cannot have in a consumer, and no test depends on where bun is installed. No fix raises a limit or changes the lane cap without a measure.

Seeds: #849 #851 (#798 closed as delivered by deploy-core-waits f3afaeff0b; #850 closed as delivered by Tamdoma/akrogon#148)

Route: lifecycle

## Forks taken

- [Signposts](forks/signposts.md): A's picks 1a-9a
- [Split](forks/split.md): A's pick a, seven charts
- [verify-load](forks/verify-load.md): A's picks Q1 O1, Q2 O3, Q3 test env (corrected 2026-11-23), Q4 O1, Q5 two akrogon seeds
- [replay-consumer-cost](forks/replay-consumer-cost.md): A's pick O1, one link-install shim for T1-T3

## Open forks

None.

## Fog

None. Opening map G1 is answered by forks/verify-load.md and forks/replay-consumer-cost.md.

## Off route

- Lane cap on the merge verify (verify-load Q2 O3): after this chart's leaf merges, the door reads M1 (red merge verifies whose tree later goes green unchanged) and M2 (timeout share per red log) over the following merges. A lane-cap chart opens only if load reds remain.
- Checkout-copy tests and raised limits (replay-consumer-cost M3): after both leaves merge and merge logs are kept, the door reads T1-T3 durations, `run-effort-guard-live` and `fixture-weave-recorder-repair.test.ts`. A chart opens only if their reds remain, and the 300 s and 480 s limits reset to measured need.

## Pending steps

None.

## Mode record

- mode 2026-11-23T17:27:47Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c18e0a59-1a3f-437f-9fdc-57c6e10f62ed.jsonl: on full autopilot (signposts answered by A); handed: the 67 seeds pulled at 2026-11-23T17:27:51Z (34 not yet charted: #798-#803, #835-#846, #848-#863; 33 already in earlier charts: 15 in this door's open charts local-page-plan, independent-fixes, wireframe-brief-control, place-pages, writer-follows-spec, page-data-by-script, 18 in handed-off charts), to be consolidated, categorized and charted; consultants B claude/claude-fable-5-2/high, C agy/gemini-4-neon-high/high (door-created)

- mode 2026-11-23T18:06:43Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c18e0a59-1a3f-437f-9fdc-57c6e10f62ed.jsonl: paused for the operator's PC restart; consultants B t387 and C t388 collected, then lost with the restart; instruction "I need to restart my PC, please save the state so you know exactly where you are, along with the need to reload the agnets as well. I can wait for slot b to finish" (operator, 2026-11-23, this session; A's reading: on resume, recreate B and C with the same recipes and continue autopilot from Pending steps)

- mode 2026-11-23T18:17:37Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c18e0a59-1a3f-437f-9fdc-57c6e10f62ed.jsonl: resumed after the PC restart, same A transcript, full autopilot continues; operator "Ok, I restarted. Continue. Bring back the agents in the panes where they were." (2026-11-23); B restarted as t389 and C as t38b with their recorded recipes in the saved column positions

- mode 2026-11-23T18:20:48Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c18e0a59-1a3f-437f-9fdc-57c6e10f62ed.jsonl: paused for a second operator PC restart; operator "I need to restart again, unfortunately." (2026-11-23); consultants B t389 (rebuttal collected) and C t38b (rebuttal open) lost with the restart

- mode 2026-11-23T18:27:48Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c18e0a59-1a3f-437f-9fdc-57c6e10f62ed.jsonl: resumed after the second PC restart, same A transcript, full autopilot continues; operator "ok, you can continue now, reboot the agents in their panes." (2026-11-23); B restarted as t38c and C as t38d in the saved column positions

## Autopilot

- switch-on: INTAKE.md `## Source: operator 2026-11-23 /chart-issues`
- signposts: A — original in this chart, forks/signposts.md
- route: lifecycle
- recorded only: the 33 seeds already in earlier charts (opening map dedupe in INTAKE.md); open-time close offers for skipped identities; `akrogon flaky` and failed leaves outside the handed list
- closed as delivered: Tamdoma/tamdoma-framework#798 by deploy-core-waits f3afaeff0b (`akrogon close`, 2026-11-23)
- seed decisions taken at import: #835 and #837 (page-data-by-script), #836 (walk-stop-truth), #838-#846 (website-at-source); none in this chart
- consultant: B t387 (claude-fable-5-2 high) and C t388 (gemini-4-neon-high high) active; no drops

Handed off 2026-11-23
