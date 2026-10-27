# Chart: recheck-child-paths

## Destination

`recheck-completion` pruned-child replay reads each child transcript beside the worker's own transcript (`<session>/subagents/agent-<child>.jsonl`), so a suspended subagent worker whose children were pruned can be judged terminal and content-review can close.

Route: lifecycle

## Forks taken

## Open forks

## Fog

## Off route

- No directory-search fallback for the child file (B, shared opening map): the layout is fixed, a search would hide a wrong path.
- Other `deriveAgentTranscriptPath` callers (`callingTranscriptPath` in `hook-state-tracking.ts`, `posttool-taskstop-skill.ts`): both pass a main-session transcript, no reported failure.

## Pending steps

none

## Mode record

- mode 2026-10-26T19:16:23Z wA:pMT 4d737fc0-e0eb-45da-b809-baebc10805ce: on — operator words in INTAKE.md "Source: operator 2026-10-26"; handed: satellite-slugs (#402), lens-gallery-restyle (#401), mockup-data-attrs (#395), recheck-child-paths (#394), repair-review-staleness (#404), header-logo-size (#416); consultants B wA:p1KS codex
- mode 2026-10-26T19:56:19Z wA:pMT 02b3f30b-8294-4218-af7b-635755dbf162: handover 2026-10-26T19:56:19Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/02b3f30b-8294-4218-af7b-635755dbf162/scratchpad/door-reset-2026-10-26T19:56:19Z.log: handed recheck-child-paths (#394), repair-review-staleness (#404), header-logo-size (#416); consultants B wA:p1KS codex; instructions operator 2026-10-26 door pane, scope every chart this session: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."; operator 2026-10-26 door pane, scope the handed list: "You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there."; A's split pick, scope the handed list: #395 and #394 lifecycle leaves with no fork (map found none); #404 recorded as delivered by issues/open/satellite-generated-design/all-kind-design-review criterion 4 and #416 by renderer-package-cutover criterion 1, each closed with akrogon close after that leaf merges, no new leaf; opening map and B rebuttal in issues/chart/satellite-slugs/slots/; A's reading, scope the handed list: the no-testing lock rules out live and model runs, own deterministic tests stay (B dissent recorded in issues/chart/lens-gallery-restyle/CHART.md)
- mode 2026-10-26T19:56:59Z wA:pMT ec7c6497-7fe9-4667-9357-bd5c4aea6d7b: continue autopilot (handover 2026-10-26T19:56:19Z)

## Autopilot

- switch-on: INTAKE.md "Source: operator 2026-10-26"
- route: lifecycle
- consultant: B wA:p1KS codex (restarted on entry, session 01a179ca-cc46-7762-bbe2-dbc3af0390ce from the leaf review)
- map: shared opening map `issues/chart/satellite-slugs/slots/map-merged.md` found no fork for #394 (A,B); fresh A confirmed on the live surface: `workerTranscript` returns the worker's own transcript on both branches (`suspended_stop.agent_transcript_path` from `subagentstop-skill.ts`; fork evidence `transcript_path` is the same `agentTranscriptPath`), so the child is its sibling. No fork, no fog.
- recorded only: destination seed check after `akrogon pull` (exit 0, 23 open issues): only #394 matches, confirmed by A as this chart's source; no existing leaf or intake holds the identity.
- pick against recommendation: none. No fork; the handoff review was A's, approved as written.
- handoff review (A, autopilot): tree issues/open/recheck-child-paths/pruned-child-sibling-path; repo framework; grants none, no paid model launch, no needs, no external operation; seats: no model-sensitive work, no `slots:` block; route lifecycle (direct not offered under autopilot); live-run line: none, no criterion needs a live run. Approved by A.
- leaf review: B 2 points ([leaf-review-B](slots/leaf-review-B.md)). F2 adopted (persistence consumers `replayDeferred`/`replaySuspended`/`replayForkCompletion`, `recordEffortEvidence`, effort-evidence writer named). F1 held: B reads the no-testing lock as no automated tests; A keeps no live or model runs, own deterministic tests allowed; dissent carried into the design.
- handed off: pruned-child-sibling-path (issues/open/recheck-child-paths, presence check [], preflight exit 0, akrogon status exit 0, phase plan.synthesis)
- usage: chart recheck-child-paths - operator wait 4.4 min, operator turns 1; A=14158, B=3081 output (rerun at handoff, outcome done; [USAGE.md](USAGE.md))

Handed off 2026-10-26
