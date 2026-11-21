# Driver survey: wipe-after-write order in capture-*.ts

## Question

Which capture drivers remove their committed recording after steps already wrote into it?

## Findings

Read at main b130ccd36b, 2026-11-20, door seat A:

- capture-local.ts: yes. `snapshot()` :213-214 and `review()` :506-509 write into `state.recording` during the run; :669 removes it on fresh success.
- capture-stage-4-pitch.ts: no. `captureCase` writes nothing into `recordingDir` before :224; after the session it removes `recordingDir` and writes handoff, session, child transcript, captures, inputs and output from the consumer and session.
- capture-website.ts: no. `writeRecording` :1136-1146 removes `dir`, then writes sessions, artifacts, site, business, scripts, `hashes-<name>.json` from `run.snapshots` and review from `ecom.review.stageDir`. `runSlots` :573 writes only `run.outcomes` and `run.scripts`. This confirms the watcher's read: repeats-move-to-verify's rewrite capture keeps its snapshots.
- capture-landing.ts `writeRecording` :461-465 and capture-research.ts `writeRecording` :556-561: no. Remove then write whole from `run` and the consumer. capture-landing reads `landing/happy` as inputs for other cases (:240-241), not as an in-run write target.
- capture-review.ts :572-575 and capture-verify.ts :171-172: no. Each stages in the evidence root (`laneDir`, `caseDir`), then removes the fixture folder and copies the stage.
- capture-topic-facts.ts: removes nothing.
- Twelve more capture drivers outside this folder, read by slot B at the same head (slots/leaf-review-B.md D8): ia-spine capture-ia.ts:411-417, capture-wireframes.ts:456-469, capture-seo-planning.ts:223-230, capture-phrases.ts:271-274, capture-reads.ts:311-314 and composition-spine capture-landing-composition.ts:403-408 stage in `runDir` and copy at the end; capture-finalize.ts:174 removes then writes whole; backlink-audit-spine capture-audit.ts:748, capture-review.ts:385 and writer-proof capture-writer-proof.ts:147, :214 remove before the run starts (a failed run leaves no recording, a different property, not this leaf's); test-audit-backlink-portfolio capture-analysis-validation.ts:193-194 removes two subfolders after the run and writes them from `runDir`; capture-font-catalog.ts, capture-page-inventory-ingest.ts and capture-chain-evidence.ts have no wipe after an in-run write. (A,B)

## Taken

Recorded observation (A): the driver-fix leaf owns only capture-local.ts.
