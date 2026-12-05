# Signposts angles, slot B (2026-12-03)

Read: INTAKE.md in full, issue-loops signposts (Question, Taken, Needs), LESSONS.md headings and satellite hits only, #1010 from GitHub.

Finding before the questions: INTAKE.md lists #1010 under Provenance but holds no `## Source` section for it. I read it with `gh issue view 1010`. It is a hook-state report (a `deferred_progressions` entry that survives TaskStop and a covering rewrite), not a content report. Add the verbatim section before the map.

## 1. Signposts

### S1 · A fix landed in one twin and not the other. Port it, or merge the twins?
#1002 (mockup-paragraph-coverage lacks the separator fix render-paragraph-coverage got in #767/#771), #1005 (build-providers.ts and build-pools.ts resolve paths differently), #1007 (#729 added a repeated-passage check to the website lane only).
- S1a (recommended) Where two pieces do the same job, keep one and make both callers use it. The report closes with the merge. Port a fix only when charting shows the twins truly differ in function. Judge by net lines removed. Steers: #1002, #1005, #1007, and the shape of every leaf that touches a shared library.
- S1b Port each fix to the missing twin (smallest diff, twins stay).
- S1c Adopt the consumer's local patch as written (#1002, #1008) to unblock `framework:update` fastest.

### S2 · False or contradictory copy: fix the producer, or add a verify check?
#1004 (prep writes an intent the page-kind rule forbids), #1006 (a drawn research_method the site never carries out), #1007, #1009.
- S2a (recommended) Fix at the earliest producer and add no downstream check for it: the draw, prep or brief stops emitting what the page may not say. A check is added only for a defect that cannot exist before the pages are written (within-site repeats). Steers: #1004, #1006, #1007, #1009, and whether content-verify grows.
- S2b Add a content-verify finding per defect class.
- S2c Both.

### S3 · When truth and variety conflict, which wins?
#1006: 20 identities exist so sites differ. Some promise methods (prices, complaints) the network's evidence cannot support. #1004: "confirm receipt" is false because the forms deliver nothing.
- S3a (recommended) A page never states something about itself that its site does not do. Variety comes second. The identity draw offers only methods the frozen citations and pools support, and a smaller usable pool is accepted. Steers: #1006, #1004, the About page-kind rule, and any later report on persona or identity claims.
- S3b Keep the full pool and have the About page describe the method loosely enough to be always true.
- S3c Remove the stated method from About pages.

### S4 · May a satellite page ship with fewer planned links or a weaker placement when no good option exists?
#1003 (no fitting replacement for a withdrawn dilutor), #1008 (client rank 1 has only one distinct covering window. Three sites then either print the same window or put the link in prose).
- S4a (recommended) Yes for dilutors, no for the client link. A withdrawn dilutor with no replacement is removed through the existing `outbound_link_unplanned` repair lane, and the page ships with one link fewer. The client link always sits inside a printed ranked list. When distinct windows run out, repeating a window is accepted over a prose link. Steers: #1003, #1008, link-plan floors, and the tests that pin "one covering planned page".
- S4b Block the walk until a replacement or a distinct window exists.
- S4c Removal allowed for both: prose client link stays legal when windows run out.

Note: #1008 says "Expected behavior: Not provided". S4 is where the operator's rule must be stated. Under Full autopilot A picks it, so record it as A's pick, not operator words.

### S5 · Does yesterday's 2a (narrow blocking authority) allow the new checks #1007 and #1009 ask for?
2a narrowed blocking to deterministic invariants. #1007 asks for a new content-verify finding and #1009 for a stricter model judge. #1010 is a gate that refuses finished work.
- S5a (recommended) Carry 2a unchanged. #1007 becomes a mechanical floor over the `headings` and `opening_paragraph` that copy-evidence.json already records, routed through the existing repair lane. #1009 is a wording change to the one rule text (state, use and orientation, stated as a principle, not a list of objects) with no new gate or reviewer. Photo judgment stays model-judged and ends at the existing human gate. #1010 is fixed by removing the frozen snapshot as a source of truth, not by a new exemption. Steers: #1007, #1009, #1010.
- S5b Add model-judged blocking checks for both.
- S5c Leave both to the human gate and close them.

### S6 · Chart grouping and order
- S6a (recommended) Charts by mechanism, not by report. Order: walk blockers first (#1010, #1003, #1005), then page truth (#1004, #1006), then footprint and placement (#1007, #1008), then #1009 and #1002. #1010 goes to its own chart or joins an open completion chart, because it shares nothing with the content reports. Steers: chart count, chart names, what lands first.
- S6b One chart for all nine.
- S6c Consumer-blocking local edits first (#1002, #1008), because they block `framework:update`.

### S7 · Carried answers from 2026-12-02
- S7a (recommended) Carry 1a (chart only a defect current destination source still has. Every report here cites an installed consumer copy at an older release), 2a, 5a, 6a and 7a. Drop 3 and 4 as spent. Reports related to an open chart (#1003 with #998's chart, #1009 with #869 and the photo-gate leaves, #1010 with the completion charts) extend that chart when it is still open. Steers: chart count and which reports close on inspection.
- S7b Re-ask all seven.

## 2. Operator-only needs

None new foreseen. Charting uses repo code, synthetic fixtures and the consumer artifacts quoted in the reports.

Possible late finds, each avoidable:
- Read access to the three consumer repos (360wellness-v2, maintenance-bar, new-beauty-company-aesthetics-academy) to see the real `copy-evidence.json`, `link-rank-windows.json` and `dilutors.json`. Purpose: confirm the mechanism on real data. Consumers: #1003, #1007, #1008. Avoid by building fixtures from the report text.
- Paid image generation to prove a reworded photo rule catches the three rejected photos. Purpose: evidence for the rule text. Consumer: #1009. Avoid by judging the three already-rejected images if the operator can supply them, which is a human-only handover.
- Carried N5-N9 stay as they are.

## 3. Strongest loop

Each satellite report has a closed ancestor in the same spot: #767/#771 before #1002, #573/#624 before #1003, #549/#440 before #1004, #729 before #1007, #558/#544 before #1008, #869 before #1009, #514/#534 before #1010. Each ancestor was fixed for the case seen (one library, one rank position, one page direction, one lane) and the fix was pinned by a test, so the neighbouring case came back as a new report after an operator caught it at the human gate. The human gate is the only place these defects surface, so every miss costs a full rerun and often a local consumer edit that then blocks `framework:update`. The loop breaks when a fix states the rule once at the producer and removes the twin, not when verify gains another finding. A second, smaller loop sits under it: an upstream free choice (identity draw, prep intents, single cover target) produces something a downstream rule forbids, and nobody downstream can repair the upstream file, so the next rewrite restores the defect (#1006 states this outright).
