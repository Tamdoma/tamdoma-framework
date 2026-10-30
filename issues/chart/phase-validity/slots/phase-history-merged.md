# phase-history, merged notes (A, B, C)

Sources: phase-history-A.md, -B.md, -C.md. HEAD 4561e7959c, source read 2026-10-29. Tags name the slots that wrote the point.

## Q1 refused dispatch
- Pick (A,B,C): delete `recordHardBreak` from `handoff-schema.ts` `refuse` for every code; `pushBlock` and its ledger line stay (`hook-logger.ts:260-264`). Only producer of `contract-input`; `skill-completion.ts` context-delivery stays.
- Already-recorded `contract-input` facts stop blocking through the shared blocking readers, by structured boundary, like the existing `effort` skip in `triageRefusals` (B,C). A's "Q2 read rule handles them" was wrong: #486's break sat in the still-open phase (A withdraws).
- Rejected (A,B,C): clear on assigned-skill completion (new replacement path; missing handoff stays live); exempt one code (other codes keep the trap). Rejected (C): operator acceptance of hard-breaks.
- Pitfalls: real execution breaks must still refuse close (B R2); refusal stays visible in the ledger (B R3, C P3).
- Open: does any reader use the block ledger to spot repeated refusals (C)? Context-delivery break with a deleted handoff stays permanent (A); unreported.

## Q2 closed-phase residue
- Pick (A,B,C): history by reading, no write; frees already-stalled walks. Supersedes 2026-10-21 fix-location Taken ("bindings checks in every phase") on #492/#493 evidence; acceptance stays acceptance, never re-bound (B).
- Scope of readers: one "phase open" predicate used by every blocking reader: `verification-gate-failure.ts` pending findings, checker problems and effort-mismatch branches; `residueDisposition`/`problemBlocking`; close and report readers (B). C named the two checker paths only. A adds: the effort branch ignores disposition today, so an accepted effort mismatch closed at `pendingRefusals` still vetoes every later spawn; same class.
- Closed identity: B: from the effective walk plus `cohort_tracker.completed` (a completed cohort member is closed while siblings stay open). C: outside `currentSlotPhases` (cohort members stay in slot). A follows B.
- Unknown slot, direct mode: today's every-phase rule (A,B,C).
- Unaccepted closed-phase problems also stop blocking (C P3, B by "all obligations"); close already required accepted-current for its own phase.
- Rejected (A,B,C): retire on close (stalled walks stay stalled; acceptance recorded as retirement); repair records re-bind with rerun (new mechanism, rerun on closed phases); lane re-binds dist (build only, misses manifest). Rejected (B): filter Skill admission only.
- Pitfalls: re-entry: the full checks return when the phase is back in slot (B R6, C P2). Late findings for a closed phase (C's question): hook-budget's gate-runner refuses a missing live record, and close deletes the phase's records, so none arise (A).

## Q3 retention
- Pick (A,C): drop on leave inside `deleteBlueprintPhaseRecords` (the one function all three leave paths call: `advance-phase.ts`, `posttool-core.ts`, `hook-state-checkpoint.ts`): the leaving phase's dispatch records are deleted, not preserved, with its attempt records, triage problems, acceptances, pending findings, hard-break facts and gate runs. Attempt records with no blueprint phase take the existing one-hour TTL. No new file.
- Pick (B): hot keeps open-work evidence; closed history moves to one cold append-only file read only by historical CLI readers (live-replay outcome, design-step elapsed time); outside-hook migration for legacy state.
- Readers (A,B,C): `hardBreakReplaced`, `recordSuperseded*` (open phase), `resolveRetryTransfers` (same window), `recheck-completion` (refusal wording), `dispatchOutcome` (C: runs before advance), `record-design-step` (C: after each returned dispatch, in phase). B reads the last two as post-close.
- Final phase (B): leave paths skip cleanup on transition to `completed`; A: that skip is deliberate (`74e7c3b91d`, walk receipt retention) and stays.
- Legacy state (B R10): A: the drop also removes entries whose phase is outside the new slot, so the next close cleans earlier phases with no migration command. B: outside-hook migration.
- Rejected (A,B,C): count cap. Rejected (A,C): cold file (a store no reader needs after close). Rejected (B): drop without replacement (loses replay/elapsed reads and acceptance evidence).
- Open: other growing maps (C); a strict cap for a never-closing phase, no (B).

## Q4 dual close
- Pick (A,B,C): remove `parallelizable: true` from `development-render-verify` in `national-brand-website.md` and `ecommerce-website.md`; a phase declaring both is an invalid blueprint at the existing contract boundary (C: `parseEffectivePhases` invalid-selection path; B: no silent drop); delete the dual-only branches in `advance-phase.ts` and their dual-close tests (`phase-advance-decisions.test.ts:704`, `:1033`, B).
- Rejected (A,B,C): flags only; repair records satisfy coverage (C: a shared-component repair voids untouched units either way). Rejected (B): rerun all page batches.
- Pitfalls: generation manifests still refuse when incomplete; stale or non-empty repair envelopes still refuse (B R13, R14); shipped-blueprint sweep before the rule turns on (C P3).
- Open (C): refuse `parallelizable` on any phase whose skill has no unit lane. A: no shipped batch skill declares `unit_execution` in its own SKILL.md frontmatter (scan 2026-10-29, 26 parallelizable phases), so the rule needs a lane-ownership model this chart does not have.

## Where slots differ
1. Q2 cohort member: closed on completion (A,B) vs slot membership (C).
2. Q3 history: drop (A,C) vs cold file (B); legacy cleanup at next close (A) vs migration command (B).
