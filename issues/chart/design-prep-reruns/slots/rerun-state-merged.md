# rerun-state, merged (A rerun-state-A.md, B rerun-state-B.md, C rerun-state-C.md)

## Q1 display-copy identity
- One shared emitter for both branches; id `display-copy-<network>-<site>-<n>` with n counted from 1 past every DONE log via the existing logIsDone; keep an existing handoff whose own log is not DONE, replace it when DONE (A,B,C). Count from logs even with no handoff file, so a hand-deleted file cannot expose an occupied id (B,C). PARTIAL counts as done, matching logIsDone (B,C).
- Rejected: id from package cycle/revision (A,C); delete the handoff when DONE (A,B,C); fresh suffix per prep (B,C); separate generation store (B); overwrite DONE logs (B).
- Evidence: design-prep.ts displayCopyHandoff, planGeneration, logIsDone, both emit branches; record-design-step matches by handoff path; design-prep.test.ts attempt-identity group exercises pretool admission (A,B,C). C grep: displayCopyHandoff is the only hardcoded `-1` handoff id in design-satellite-homepage scripts and photo-gate.ts.
- Pitfalls: one-branch fix (shared emitter, test per branch) (A,B,C); single-run tests miss it (sequence test) (A,B,C).

## Q2 renderer-upgrade lifecycle
- Read the existing file back; site_ids = existing members ∪ this run's admitted design sites; keep each only while its build record pins below the target; a site built at or above the target drops out on the next full prep (A,B,C). Reconcile every existing member, not only this run's affected subset (B: loadNetwork returns affectedSites). Never-built and absent records: never-built sites resolve RENDERER_VERSION without the file (A,C); B: a missing record does not prove completion, never-built admissions keep fresh-site resolution. Drop sites no longer in config (C). Halt on a malformed existing file naming the path (C). Plan-only runs keep leaving the file untouched (A,B,C).
- Target: retarget pending members to the current RENDERER_VERSION each full run, as today (A,C); keep the recorded target while members remain pending and refuse a new admission needing a different target before prep mutates anything (B).
- Rejected: write only when units were admitted (A,B,C); derive from package/build state alone (A,B,C); network-build or renderer clears/stamps the file (A,B,C); union forever under today's target without retirement (B); upgrade every package below floor (B,C).
- Evidence: design-prep.ts upgrade block, render-sites.ts resolveRendererVersion (explicit upgrade beats build-record pin), renderSiteRecorded writes the rendered version, dev-source path writes no production record (B); verify-network.ts also reads the file for the nav_routes expectation (C); design-prep is the only production writer (C).
- Pitfalls: partial build retires members individually (B); retarget across a floor rise renders a site on a version newer than its design check (B, C as cost); operator-authored pins to a non-floor version would already be destroyed today (C question).

## Q3 split
- One leaf with two named test groups and a two-cycle sequence (A,B,C).

## Where slots differ
1. Q2 target when the floor moves while members are pending: retarget (A,C) vs keep recorded target and refuse mixed admissions (B).
2. Q2 never-built members: filter out (A,C) vs keep without proof of completion (B wording).
