# Signposts: legacy-ledger-drip

Original, held in this chart. Session: door t4vv opened 2026-12-21, Full autopilot, one handed chart (legacy-ledger-drip). Decision record written by A under Full autopilot, not an operator round.

## Question

### Q1 Ranked priorities

Research: better-than-training · issues/closed/legacy-route-retirement/remove-legacy-route/design.md (git 3086c7430d history, read 2026-12-21) and slots/signposts-research-B.md F1 · the old networks were frozen on purpose so live sites stay as deployed and can still be shut down · put live-site continuity and shutdown above new content.

- 1a: live-site continuity and shutdown first, repeatable delivery of owed content second, speed to the overdue quarter third. Reason: a broken live client site costs more than a late drip. Cost: the overdue quarter may slip further.
- 1b: speed to the overdue quarter first. Reason: the report calls it overdue. Cost: invites a one-off path that does not survive the next framework update, which the report itself rules out.

### Q2 Hard limits on live sites

Research: better-than-training · INTAKE.md `## Expected behavior`, runbook.md:81-87, issues/chart/satellite-live-anchors/CHART.md:12-14 (read 2026-12-21) · the report already lists URLs, designs, domains, hosting accounts and client links as unchanged · makes them hard limits instead of goals.

- 2a: hard limits: existing URLs and redirects, existing page copy outside named edits, look, domains, hosting account and serving project, and each client link's destination, words, placement and count stay as published. Reason: these are what the report and the frozen decision protect. Cost: rules out any route that rebuilds existing pages with a different look.
- 2b: look may change if URLs and client links hold. Reason: opens the renderer route. Cost: brings back the "new look" cost the operator named when freezing (QA-A1).

### Q3 Which networks

Research: better-than-training · design.md QB-B1 names two old networks (my-aesthetic-doctor-2026-q3, hoboken-nj-aesthetics-2026-q3); INTAKE.md names two live ten-site 0.3.0 networks · no third 0.3.0 network is recorded · scope to the recorded pair.

- 3a: the two recorded networks, each proven on its own records. Reason: the only known population. Cost: a third unknown 0.3.0 network would need its own check.
- 3b: every possible 0.3.0 network. Reason: general. Cost: unknown historical layouts, no evidence to build against.

### Q4 Recorded and published disagree

Research: better-than-training · run-drip-cadence.ts:204-214,539-545 and slots/signposts-research-B.md S3b (read 2026-12-21) · the drip's baseline check compares snapshot, last deploy and local build, not what visitors see · a site whose records do not match its live output must not pass as matching.

- 4a: a site whose records cannot be shown to match its published output is held out, named as outstanding, and the verified sites go on. Reason: unaffected sites keep moving and nothing passes on missing evidence. Cost: a split quarter with explicit outstanding work.
- 4b: hold the whole network. Cost: one bad site delays nine.

### Q5 What counts as done for framework work

Research: better-than-training · lifecycle-rules.md `## Grant reuse and paid sessions` and SKILL.md `## Take` proof rule (read 2026-12-21) · live client changes need operator grants; leaves prove on throwaway targets · keep live delivery out of the leaf's done bar.

- 5a: framework work is done when a repeatable run on a copy of real network records passes, including a rerun after interruption and across a framework update; first live delivery is the operator's step. Reason: no live client writes inside a leaf. Cost: client obligation stays open until the operator runs it.
- 5b: leaves also deliver live. Cost: production exposure, client account grants and scheduling inside a leaf.

### Q6 Whether to reopen the freeze

Not answered by A. Reopening the freeze replaces the operator's 2026-09-28 answer QA-A1, so it is asked of the operator as its own fork in every mode (SKILL.md `## Take`, autopilot.md exception).

## Findings

- Research returns: slots/signposts-research-A.md and slots/signposts-research-B.md (one consultant return, batch not relabelled; B at t707, 2026-12-21).
- B ranks continuity first, owed content second, speed third, and names the freeze as the first decision (signposts-research-B.md opening). A carries this.
- No standing consultant dissent.

## Taken

A's picks under Full autopilot, not operator words, 2026-12-21:

- Q1: 1a, by evidence (QA-A1 reason) and standing value systems thinking. Rejected 1b: a one-off path.
- Q2: 2a, by the report's expected behaviour and the frozen decision. Rejected 2b: brings back the named "new look" cost.
- Q3: 3a, by evidence (QB-B1). Rejected 3b: nothing to build against.
- Q4: 4a, by standing value speed. Rejected 4b.
- Q5: 5a, by the grant rules. Rejected 5b.
- Q6: left to the operator.

Traps avoided by the taken routes: 1a avoids a one-quarter hack that breaks on the next update; 2a avoids silent look or client-link changes on live client sites; 3a avoids building for unseen layouts; 4a avoids passing a site on missing evidence; 5a avoids live client writes inside a leaf. A orders no chart and drops none (one handed chart).


2026-12-21 correction to Q2 (A's own pick, after map-rebuttal, slots/merged/map.md): the client-link limit reads "existing pages keep each client link's destination, words and placement; new pages follow the site's link plan", because on footer-plan sites every page carries the client link and a new page necessarily adds one.

## Needs

- N1 (pending, needed only if Q6 reopens the freeze): a read-only copy of both networks' records from the client repository: control roots (ledger.json, satellite-network-config.json), every per-site folder 00- to 09- including 07-build/dist, deploy receipts and logs, network research, any historical build source, and evidence of what is published today. Purpose: map evidence and the copy-based proof of Q5 5a. Consumers: every leaf of this chart. Destination: a local path the operator names; values never printed. Done: the path exists and A can read both ledgers.
- N2 (pending, needed only if Q6 reopens the freeze): whether a quarterly content obligation exists for each network, since when, the first quarter still owed, and what each quarter must contain (new articles only, or also changes to existing pages and links). Purpose: sets the outcome, its deadline and which route can serve it. Destination: operator words in the door.
- 2026-12-21: N1 and N2 no longer needed. Both were conditional on reopening the freeze, and the operator kept it (forks/freeze.md, "1a").
