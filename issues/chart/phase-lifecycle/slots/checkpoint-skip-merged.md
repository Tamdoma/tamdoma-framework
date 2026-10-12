# Checkpoint skip: merged notes

## Q1 options
- **SKIP advances once, recorded as skipped (A,B).** Reuse approval's checked transition: gate bound to blueprint, phase and entry. Keep STOP and deliverable/intake refusals (`userprompt-controls.ts:112-124,150-160`, `hook-state-checkpoint.ts:307-321`). Clear the gate, advance, arm the next manual gate. Persist a `skipped` record that outlives the gate. Report success only after the transition. A completed worker's step commit uses the frozen list. Docs calling checkpoints non-skippable are aligned (`interaction-checkpoints.md:15,32-40`) (B).
- **Stay at checkpoint, allow work (rejected, A,B).** This is the bug (`posttool-core.ts:346-356` never credits it).
- **Alias to approve (rejected, A,B).** False record. Unlocks approval-only actions.
- **Remove SKIP (rejected, A,B).** Viable, but the operator uses it (#229) and the docs list it (`invoke-contract.md:87`).

## Q2 options
- **Fix forward only, no recovery in this change (A).** New stuck states stop. Old recovery would be a separate chart that needs the affected consumer's original records.
- **Separate bounded recovery operation (B).** Adopt one named historical dispatch after verifying its records. Never by file existence, backdating or rerunning paid pulls. Needs real retained records (`hook-state-tracking.ts:165-189`), which are unverified for the #229 consumer.
- Agree (A,B): no automatic adoption inside the SKIP fix. No manual advance as recovery.

## Q3 (B, A agrees)
A skip does not authorize approval-only actions such as backlink curated promotion (`backlink-portfolio-audit.md:132-136,190-193`).

## Q4 (B, A agrees)
SKIP while STOP is active, or with a stale or missing gate, is refused with a reason and changes nothing. Replaying the same command never skips the next gate.

## Where slots differ
- Q2: none after rebuttal. B accepts forward-only scope; any requested recovery needs a separate contract and retained evidence (B F1).
