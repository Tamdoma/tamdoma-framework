# Freeze on the 0.3.0 networks

## Question

This fork replaces an operator answer (legacy-route-retirement QA-A1, 2026-09-28), so it is printed to the operator as a full round in every mode (SKILL.md `## Take`, autopilot.md exception) and the chart waits for the reply.

Round as printed 2026-12-21:

On 2026-09-28 you froze the two old satellite networks (my-aesthetic-doctor-2026-q3 and hoboken-nj-aesthetics-2026-q3): they stay live and can be shut down, but get no new content or fixes. Your reasons: they did not need changes, and moving them would cost days plus a new look. Report #1090 says quarterly content is now owed on them and the first quarter is overdue. The framework blocks that on purpose today. Only you can change your earlier answer, so this one question decides whether the chart builds anything.

### 1 · Should the two frozen networks start getting quarterly content again?

Today the content command refuses any network on the old 0.3.0 record format, and so do republish, approve, audit and domain buying (for example `run-drip-cadence.ts:427-431`). The old build tool was deleted in September, so the framework cannot rebuild these sites the way they were made. If you keep the freeze, the framework only fixes two docs that wrongly say the content command works on these networks. If you lift it, the chart builds a supported way to add content to these two networks and nothing else changes for them.

Research: better-than-training · run-drip-cadence.ts:427-431, README.md:156, admin-satellite-publish-cadence/SKILL.md:43, the deleted builder (commit 3c0a2ce8f6) and the 2026-09-28 decision record, read 2026-12-21; both map notes in slots/merged/map.md · the block is deliberate, and the two docs contradict it · made "keep" a real choice with a small fix instead of "do nothing".

- **1a (recommended)** Keep the freeze. The framework fixes the two wrong docs, and #1090 is closed as decided on 2026-09-28. It wins because your earlier reason ("they do not need changes") is your knowledge, and the report that says otherwise was written by an agent reading code, not by you. Cost: if the content really is owed, it stays outside the framework, done by hand each quarter.
- **1b** Lift the freeze for quarterly content only, on these two networks only. No redesign, no fixes beyond what content needs, and the old build tool stays deleted. The route is picked by a test on a copy of each network's records: if the current site builder can rebuild a site with no visible change, the network moves into the normal quarterly workflow; if not, content is added on top of the pages already published, without rebuilding them. Every live page, link to the client, address, domain and hosting account stays as it is now. Cost: a few days of build work, plus two things only you can supply (listed below the question), and possibly a second, smaller publish path kept alive for these two networks.

```
1a  keep                         1b  lift for content only
report #1090                     copy of both networks' records
   |                                |
fix 2 wrong docs                 no-change rebuild test per site
   |                             passes /            \ fails
close #1090                     normal quarterly    add pages on top
   |                            workflow            of published site
stop: content done by hand          \                /
                                 proven on copies, 2 quarters,
                                 restart after a crash, shutdown
                                    |
                                 stop: you run the first live
                                 quarter yourself
```

How to choose: 1a is the safe pick unless you actually owe the client quarterly content on these sites. Pick 1b only if that obligation is real.

Pitfalls avoided: a site moved into the normal workflow with a changed look is blocked by the no-change rebuild test before any site counts; a new page copying an old page's client link onto every page is blocked by placing links only by the site's link plan and comparing each existing page's links before deploy; a crash between publishing and recording that could publish twice is covered by interruption tests on copies; and no leaf writes to a live client site, because the first live quarter is your step.

Reply `1a` or `1b`, or a free-text answer.

Challenge check: an experienced practitioner could say 1a only moves the work to hand edits, which are unrecorded live changes and worse than a supported path. That holds only if the obligation is real, which is why the pick turns on it. The consultant's remaining disagreement: it would prefer the normal workflow over the add-on-top route whenever the no-change rebuild passes. That is now how 1b picks the route. A third route, rebuilding from the old deleted tool, is not offered: your September answer ruled out repairing the old route, and it would bring back a whole old toolchain.

### Carries

- Operator decision QA-A1, 2026-09-28, verbatim: "the old networks are frozen as deployed. No migration to v2, no move tool, no move checks. They stay live, get no new content or fixes, and can still be shut down. Reason: they do not need changes, and a move costs days plus a new look." Source: `git show 3086c7430d:issues/open/legacy-route-retirement/remove-legacy-route/design.md`.
- Operator decision QC-C1, 2026-09-28: keep only the legacy piece decommission stage 1 needs.
- Legacy-route Taken 1a, 2026-09-28: repairing the legacy route foreclosed.
- Session signposts: forks/signposts.md `## Taken` (A's picks) and its Q2 correction.

## Findings

- Map: slots/merged/map.md (P1 to P17 and the map-rebuttal section). Both seats trace the refusal to QA-A1, not to a defect; both name the README.md:156 and admin-satellite-publish-cadence/SKILL.md:43 contradiction as needed under either answer.
- Real harm alleged by the report (Tamdoma/tamdoma-framework#1090): quarterly content owed on live client sites, first drip overdue, only workaround hand edits outside the framework. The report is an agent's code reading in a client repository; the command was not run.
- QA-A1 can still be built as written (it is built). Its premise "they do not need changes" is what the report contradicts.
- B's position (slots/map-B.md opening, chart legacy-ledger-drip, batch map, seat B): keep the freeze unless the obligation warrants an exception; permission for content does not imply permission to move the networks to v2.
- runbook.md:117 "content generation refuses" has no matching version check (P4, grep only); B reads the line as a correct policy statement, so it is not among the docs to fix.

## Charting proofs

- 2026-12-21, free, no budget: `akrogon run-check --holder <chart>/direct --name drip-frozen-refusal -- bun run test:drip-cadence` at framework@6c2704d3f8 (clean tree for the skill), identity: local operator shell, no credentials. Result: exit 0, "drip fixture smoke: ok", which includes fixture T7 (`write-satellite-publish-cadence/test/run-fixture.ts:469-475`): `--apply` on a 0.3.0 ledger fails `DRIP_APPLY_FROZEN_LEDGER` and the message names 0.3.0. Cleanup: none, the fixture writes temp files only. Limits: proves the engine behaviour the corrected docs describe; says nothing about the doc text, which the reviewing seat reads.

## Taken

Operator, 2026-12-21, verbatim: "1a"

Keep the freeze on my-aesthetic-doctor-2026-q3 and hoboken-nj-aesthetics-2026-q3 as decided 2026-09-28 (QA-A1). The two docs that contradict the code (README.md:156 and admin-satellite-publish-cadence/SKILL.md:43) are corrected to say what `run-drip-cadence.ts` does on a 0.3.0 ledger (`--apply` refuses `DRIP_APPLY_FROZEN_LEDGER`, `--dry-run` still reads), and Tamdoma/tamdoma-framework#1090 closes on the 2026-09-28 decision. Reason, the round's recommendation the operator took: "they do not need changes" is the operator's knowledge, and the report saying otherwise came from an agent reading code. Foreclosed: 1b, lifting the freeze for quarterly content, and with it needs rows N1 and N2. Accepted cost: content owed on these sites, if any, stays outside the framework.
