# Map brief, slot D: completion-records

You are slot D, a consultant for the chart-issues door (slot A, hc t1xr) on repo /home/ivan/Work/infra/tamdoma/framework (registered key `framework`, default branch main, HEAD 4e5832fe2c). The session runs full autopilot: A answers every fork; you give your own independent view. Do not edit any file outside your return path. Do not edit any consumer repo.

## Task

Write an independent territory map for this chart: the material forks that change the outcome, the questions a practitioner would ask, and the pitfalls over the work's lifetime, including what each option could break or invite later, not only now. Ground every claim in inspected files (path and function) on framework main. The three seeds have no operator decision section; every fork is open. Look at completion records as a system: which writers create and close a `skill_dispatches` record and a deliverable triage problem, which readers judge them (recheck, checkpoint approve, advance-phase, enter-blueprint), and where two readers disagree about the same record so a walk gets stuck.

Cover at least:
1. #763: `recheck-completion.ts` blocks VERIFICATION_FAILED after every `checker:deliverable-verification:*` problem is accepted. Compare the readers of acceptance: `gateExcused` in `completeSkill` (`.claude/hooks/posttool/skill-completion.ts`), `evaluateVerificationDisposition` (`.claude/hooks/posttool/posttool-core.ts`), `openDeliverableProblems` (`.claude/hooks/infrastructure/deliverable-verification.ts`, which checks `status !== 'accepted'` without `current`), `pendingRefusals`/`recordExcusedByAcceptance` in `.claude/workflow/scripts/advance-phase.ts`, and `residueDisposition`/`attemptEvidenceClear` in `.claude/hooks/infrastructure/residue-triage.ts`. Where does one shared rule belong so every reader asks the same question? What must still happen when accepted problems excuse the completion (shared promotion, step commit, `stampVerifiedUnits`), and what does an acceptance voided by an artifact change do?
2. #765: `enter-blueprint` (`enterBlueprint`-path refusal "Unfinished blueprint-mode records remain open" in `.claude/hooks/infrastructure/hook-state-checkpoint.ts`) counts any record without `completed_at`; `eligibility` in `.claude/hooks/scripts/recheck-completion.ts` refuses a record whose phase the walk left. Which reader is wrong, or is the producer wrong (the forked worker's late SubagentHandback never claimed the record)? Does `.claude/workflow/scripts/stop-excluded-worker.ts` (`--session-ended`) or #792's supersession rule (`recordSuperseded` / `repairAcceptedByGateRerun` in advance-phase.ts, lock in /home/ivan/Work/infra/tamdoma/framework/issues/chart/repair-loop-closure/forks/decision-792.md) already cover it? What could a looser enter-blueprint check let through (a worker still writing)?
3. #773: the unanchored `.replace(/phase:\s*\S+/ ...)` and `current_phase_index` replaces in `advanceFromChecked` and the rewind writer in hook-state-checkpoint.ts, against the existing top-level-only `upsertProgressionField`. Every other writer or reader of top-level `phase:` in state.md that could hit a nested key (for example `reconcile-phase.ts`, state readers). What happens to a workspace whose nested key was already corrupted?
4. The split: one leaf or several, and any real dependency (consumed output only, never file overlap). Do the open leaves under /home/ivan/Work/infra/tamdoma/framework/issues/open/ (render-coverage-truth, repair-loop-closure) touch the same readers, and does any of this chart's work need their output?
5. Proof: tests under `.claude/hooks/tests/`, `bun run hooks:verify`; no paid or live run. Name existing test files that already build the states each fix needs.

Per finding: the pick with reason and cost, rejected options with reason, evidence with tier (operator, practitioner, better-than-training, model-knowledge), source and date, pitfalls with what removes each, and any question the chart should ask that the list above misses.

## Inputs

- Intake (seed reports verbatim, operator door words): /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-records/INTAKE.md
- Session signposts (A's picks, binding for this session): /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-records/forks/signposts.md, section Taken (4a fix the producer of the wrong state or the false check itself, no new acceptance path or fallback; 5a recordings and synthetic fixtures, one leaf per independently checkable outcome; 6a consumer repos are evidence only, no migration)
- Locks: none in this chart. Related lock from another chart: decision-792 above.
- Live surface, framework main: the files named in the task above, plus .claude/workflow/orchestrator/residue-triage.md (the documented close), .claude/workflow/scripts/reconcile-phase.ts, .claude/workflow/scripts/enter-blueprint.ts, .claude/hooks/tests/.
- Consumer evidence (read only): the seeds cite Korvat (no local clone) and Sun Aesthetic Clinic; use the seed text.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the files above are the subject). Reads name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-records/slots/map-D.md. Do not read any other map-*.md file in that folder. Then run:

hc send t1xr "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-records/slots/map-D.md"
