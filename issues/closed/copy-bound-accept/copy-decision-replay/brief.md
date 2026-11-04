# Brief: copy-decision-replay

## What

`bun .claude/skills/write-satellite-content/scripts/verify-network.ts <network> <gate-handoff> <decisions.json>` applies an `accept` or `repair_again` decision for a residual recorded by a `VERIFY_COPY_BOUND` or `VERIFY_COPY_RESIDUAL` halt when it is rerun with the unchanged verdict that halted: when the rerun verdict's findings and `bound_evidence_sha256` equal the stored snapshot's, each finding maps to its own snapshot index before new-finding routing, so `f<i>` decisions bind to the finding the halt named. An accepted residual is emitted in `operator_dispositions` with no repair, and with nothing else blocking `repairs` is `[]`. A changed verdict keeps today's reference and new-finding rules. verify.md section 5 states that the decision rerun runs as a fresh content-verify dispatch, whose clean completion supersedes the halted attempt.

## Why

On network metro-pain-clifton-2-2026-q4 (MDConsultingNY/metro-pain-centers), content-verify halted VERIFY_COPY_BOUND on a new finding; the documented accept decision on the unchanged verdict then halted `VERIFY_COPY_VERDICT_INVALID: new finding names no changed page`, because the halt had already stored that verdict as the snapshot and advanced the baseline. The operator could close the gate only by hand-editing the verdict's `reference` (Tamdoma/tamdoma-framework#535).

## Done-criteria

1. After a run halts `COPY_BOUND` on a new unreferenced finding, rerunning with the same verdict file and an `accept` decision for its awaiting reference exits 0 with `repairs: []` and the decision's reason in `operator_dispositions`; the same holds after a `COPY_RESIDUAL` halt and after an unanswered-residual halt; after a `COPY_BOUND` halt a `repair_again` decision routes that finding's repair once, while `repair_again` for a residual that routes to no affected page still halts `VERIFY_COPY_DECISION_INVALID` as verify.md section 5 states. (C)
2. With mixed findings (one kept by `reference`, one new) the decisions bind to the findings the halt named, floor items on the same pages still route, and repeating the same decisions file changes nothing further and charges no round.
3. A rerun with a changed verdict (different findings or `bound_evidence_sha256`) is judged by today's rules: an unreferenced finding naming no changed page still halts `COPY_VERDICT_INVALID`, and an acceptance whose bound judged entry changed is voided as today.
4. Halt, then a newly admitted content-verify dispatch carrying the decisions, then its completion, then `advance-phase --from content-verify --gate-handoff <handoff>` succeeds with the halted attempt preserved as failed; an unrelated failed record in the same phase still refuses.
