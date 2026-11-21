# Design: local-capture-inputs-stamped

## Binding decisions, verbatim

### Operator decision relayed by watch t1xw, 2026-11-20 (issues/chart/local-capture-inputs/INTAKE.md)

"(1) chart a new inputs leaf that brings the local case's prep inputs to write-content prep's stamped-page-plan contract (capture-inputs-stamped is already at merge, so do not reopen it), and add it to local-recording-tie-rerecord's blocked-by"

Reason: the local re-record's capture halted at S4 prep on stale local inputs; capture-inputs-stamped covers only `capture-website.ts --case rewrite`. Foreclosed: reopening capture-inputs-stamped.

### Taken (A, under the relayed delegation): scope (issues/chart/local-capture-inputs/forks/settled.md)

The leaf changes only the local case's wireframe set, its README and one test. The page plan, IA and meta mapping stay the rewrite case's (capture-local.ts reuses `prepHandoff('rewrite')`). Reason: P1 shows Step 4 passes on the reused plan and only Step 5c fails, in `readWireframes` over the local set. Foreclosed: a separate local page plan or IA (a second copy of the six routes that could drift from the rewrite set); hand-editing recorded files.

### Off route

- The SAB case (`capture-local.ts --case sab`, `local/sab-inputs/`) has the same old-shape wireframes, and its handoff reuses the rewrite page plan with a three-page SAB IA. No grant covers an SAB capture (the local grant's stop_line forbids `--case sab`), so it is not needed now. Recorded in the chart's Off route.

<standing design: /home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md>

Current interpretation: no live run and no paid call; proof is the leaf's own offline test, red on the base inputs and green at head. Whether a section's brief "asks for local area content" is prep's model judgment at Step 5b (extract-unit-specs.md Step 5b item 1); this leaf's test checks only the literal section ids and non-empty briefs per page, never brief wording. The wording is the reviewing seat's reading under standing-design's model-choice line: it reads each service `local-context` brief and the location `areas-served` brief and records whether each asks for local area content, with its reason, in its review file, before the next paid capture spends its sessions (A,B). The paid S4 to S7 run belongs to local-recording-tie-rerecord.

## Leaf architecture

- Owned: `.claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/**`, `.claude/hooks/tests/fixtures/client-voice-spine/local/README.md`, one new test case in `.claude/hooks/tests/recording-driver-inputs.test.ts` (or a sibling test file if the plan finds that cleaner), and `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts`, exports of the two prep handoff builders only (A,B).
- Consumers of the changed set: `capture-local.ts` `localPrepHandoff` and `localRewritePrepHandoff` (S4, S7), which pass `wireframes_path: abs(LOCAL_INPUTS_REL) + '/wireframes'`; write-content prep Step 2.6 `read-wireframes.ts` and Step 5c `carry-wireframe-briefs.ts`, through `_shared/libraries/wireframe/wireframe.ts` `readWireframes`.
- The local recording under `local/recording/` replays the 2026-10-09 capture and does not read `local/inputs/`: at charting the only TypeScript file under `.claude/` naming `local/inputs` or `LOCAL_INPUTS` is `capture-local.ts` (grep, 2026-11-20), so replays stay green unchanged.
- The test builds the handoffs through `capture-local.ts`'s builders. Those builders are not exported today (the file exports `failureDir`, the fixture constants and `writeRecording`); the leaf exports `localPrepHandoff` and `localRewritePrepHandoff` without changing what the capture sends (A,B).
- Starting point: copy the rewrite case's wireframe set from capture-inputs-stamped's head, then add the local deltas. P2 shows one buildable shape: `local-context` after `what-to-expect` in `wireframes/service.md`, `wireframes/briefs/service.yaml`, each of the three page briefs under `wireframes/briefs/service/services/` and `_section-source-map/service.yaml` (source kind `client_fact`, ref `facts/local.md`). A page brief that leaves the section out still passes `read-wireframes.ts` and `carry-wireframe-briefs.ts`, so criterion 2 checks each page (A,B). The rewrite set already holds `areas-served` on the location page; the leaf adjusts that brief only if the reviewing seat's reading needs it.
- Excluded: `website/inputs/**`, `capture-website.ts`, `capture-local.ts` behavior beyond the two exports, `local/recording/**`, `local/sab-inputs/**`, every write-content script.
