# Brief: residue-triage

## What
Operator-accepted residue becomes its own terminal outcome, scoped to named obligations, the artifact revision and the accepting operator. When a step ends with problems, the orchestrator reports every problem in plain words (what failed, where, downstream effect, a fix or harmless recommendation with evidence and uncertainty). Only the operator's per-problem answer creates acceptance, recorded with the recommendation, and recording plus the allowed transition happen in one checked operation under the state boundary. Both worker leftovers and failed checker complaints are acceptable per occurrence: the singleton gate record (`hook-state-tracking.ts:900-911`) becomes per-finding, and Skill admission and close gain an operator-accepted gate and repair branch. Hard breaks are classified in code from structured facts recorded at their originating boundary and are never offered. The gate runner keeps every failure without stopping at the first or truncating (`skill-completion.ts:510-517,728-741`), and unrun checks are reported as unknown. One scope-aware disposition check is read by close, Skill admission and effort reconciliation.

It consumes unit-outcome-evaluator's per-unit disposition and the `findings[]` of performed reviews: triage problems and acceptance scope name units from it (A,B). It produces the triage record and the disposition check that photo-intake-optimizer, video-intake-optimizer, image-slot-assignment, phase-close-obligations and log-contract's deliverable-obligations consume.

## Why
GitHub Tamdoma/tamdoma-framework#152: there is no operator path to accept Coverage residue on completion-advanced phases, so one wrong checker or a harmless leftover traps the project, and the operator will not review every checker by hand.

## Done-criteria
1. A step ending with two worker leftovers and one failed checker complaint produces one triage report listing all three, each with location, downstream effect, recommendation, evidence and uncertainty. A problem with unproven harmlessness is recommended "fix".
2. Answering "good enough" to one problem and "fix" to another records one acceptance (operator words, recommendation, problem identity, evidence revision) and routes the other to the normal repair or rerun path. An ambiguous batched reply leaves the unmatched problems open.
3. An accepted checker complaint is recorded as operator-accepted, never as passed, and Skill admission and phase close let the work proceed on it. A second complaint from the same gate on another finding still blocks.
4. A hard break (invalid contract or input, failed context delivery, execution failure, effort veto) recorded from its originating boundary is reported but never offered as acceptable, and an acceptance attempt for it is refused.
5. The gate runner reports every failing check of a run with untruncated evidence to triage, and a check that did not run appears as unknown.
6. Changing the accepted artifact, or re-entering the phase, voids the acceptance and the problem returns.
7. Close, Skill admission and effort reconciliation reach the same verdict on the same state for an accepted, a rejected and an open problem.
8. Skipped required checks run against the accepted revision before close. Acceptance is never recorded as retirement.
9. Real orchestrator run (A,B): one recorded orchestrator session on the criterion 1 fixture produces the triage report through the changed triage instructions, with every problem listed and a "fix" recommendation for the unproven one. A hand-written operator answer then drives the real acceptance script. The recording keeps model, date, source revision and capture command and is replayed in `bun run hooks:selftest`.
10. Spine (A,B): this leaf adds the triage report stage (replayed) and the acceptance and disposition stage (real) to the outcome spine in `bun run hooks:selftest` and deletes their stand-ins.
