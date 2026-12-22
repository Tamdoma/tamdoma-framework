# Keep several variants

## Question

Q1. How does a client keep several variants and see them refined and reviewed again?
Research: better-than-training, select-mockup.ts, active-set.ts, the connector's publish scripts, gate-repairs.ts, batch-lane.ts and the pretool hook, read and run 2026-12-16. The framework has one idea of narrowing (one pick) and reads the round number where it means "is there a pick yet". The repair lane already edits named variants in place and re-audits them. That turned the question from "which new stage" into "which two rules are wrong".

- O1. `select` takes several planned variants, the live set is the plan minus the dropped ones, publish follows the selection, and comments go through the existing repair lane. Cost: comments on kept variants close on the operator's word, not on edit proof.
- O2. A subset saved per round. Cost: a second record of which designs are live, fed to every gate.
- O3. Rewrite the variant plan. Cost: the planned count, the briefs and the unit manifest must be kept in step.
- O4. Refine each kept variant into its own final. Cost: final.html and its manifest are one name per folder, and every later step expects one.
- O5. A second mode of the refine step that edits the whole kept set. Cost: a second input and manifest shape and a step back in the walk, for edits the repair lane makes today.

### Carries

- Signposts 3a, 4a, 5a. close-by-reason Taken 1 to 4.

## Findings

- Leaf review: slots/merged/leaf-review-1.md. It corrected Taken 1, 4, 5 and 7 and added 8.
- Merged notes and rebuttal: slots/merged/map.md (C1 to C8, D1, D3). Returns: slots/map-B.md, slots/map-rebuttal-B.md (seat B, t6hp).
- Nothing but the single pick reads the dropped designs as dropped today: with no pick, the live set is the whole plan.
- All four website and landing-page blueprints hold their own copy of the review loop text.
- Standing dissent: none. B gave up O5 in the rebuttal.

## Charting proofs

- 2026-12-16, free, local. `bash slots/round.sh <tree> <scratch folder>` runs the real select, gallery, staging, review-evidence and refine-freshness scripts on five tiny variants. The audit's summary file is written by the script. Main 2701270b71: keeping three is a usage error and round 2 stops at the gallery. With slots/charting-diff.patch: round 2 is refused while the edited variants are not re-audited, then publishes exactly the three. One pick then passes the freshness check. With the refined file missing the publish stops and names it, with it round 3 publishes final.html. Keeping two again by command publishes those two and not the old final.html, and an old refined staging folder fails the evidence check. A copy of a planned file in another folder, and one path given twice, are refused with the state file unchanged.
- 2026-12-16, free, local, main 2701270b71 unchanged. slots/client-round-probe.ts (copied into .claude/hooks/tests/, `PROBE_BP=<blueprint>`), on all four blueprints with the lens-client-review checkpoint pending: comments written as `functional` findings on two variants in files of their own, pass `gate-repairs.ts emit` and `batch-lane.ts repair`, one handoff each, and the real pretool hook admits both repairs, the content check, the audit and the second publish. Limit: admission only. No model edited a page, and the content check itself did not run.
- 2026-12-16, same patched tree. 175 selection, retirement and Lens tests pass. The refine-round fixtures need a recorded pick, as a real refine round has: 12 connector tests and 2 fixture cases stage one without it and fail until they do.
- Limit: no live Lens project (signpost 5a).

## Taken

A's pick under Full autopilot, 2026-12-16, not operator words: O1, decided by signpost 3a and the operator's "Less code is always better".

1. `select-mockup.ts select` takes one or more paths. One is the pick, as today. Several keep those planned variants: the others go to retired_designs, the log gets the operator's words, and no pick is recorded. Several must be distinct files the variant plan names. Anything else is refused by name and changes nothing.
2. With no pick, the live set is the plan minus retired_designs. A fresh blueprint entry clears retired_designs with the other selection fields.
3. What a publish holds follows the pick, not the round number alone. Round 1, or no pick: the live variants, with an accepted review of their current bytes. A pick after round 1: final.html plus extra pages as today, and a missing final.html stops it.
4. The operator's relay gets a third answer beside one pick and edits-done: keep these. Each kept path must match the active round's published path and hash, as a pick does. So several can be kept only while variants are what the client is looking at, not after a refined page was published.
5. Comments on kept variants go through the audit's existing repair lane while lens-client-review waits: findings of kind `functional`, in their own files beside the accepted audit's and bound to its id, `gate-repairs.ts emit`, `batch-lane.ts repair`, then the content check with the original prep handoff, the audit, and the normal publish. Each item names the comment id, the concrete target and the change. A request for all variants is an item on each kept one. With no change to make, the repair is skipped. The content check and the audit still run, because the live set changed.
6. A wording change goes to the shared writer page first, then to every kept variant. When two kept variants ask for different wording of the same text, the operator decides before any edit. There are no separate copies of the text per variant.
7. Handled comments of a kept round close by operator reason before the next publish. A comment already in an earlier round's snapshot and still open is never applied again by itself. It goes to the operator, also in the refine pass after the pick.
8. The refine pass starts from final.html when the active round published it, otherwise from the recorded pick. The round number does not decide it.
9. The round's steps are written once, and the four blueprints point to them.

Rejected: O2, O3, O4, O5 for the costs above.
