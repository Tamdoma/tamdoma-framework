# Fork notes brief, slot B: checkpoint-skip

You are slot B. Work blind: do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/slots/checkpoint-skip-A.md or any merged file for this fork. Read-only: no repo edits, no writing akrogon commands, no GitHub mutations.

Repo: /home/ivan/Work/infra/tamdoma/framework at main.

## Intake
/home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/INTAKE.md (source #229 verbatim, scope, settled parts).

## Current question
/home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/forks/checkpoint-skip.md, sections Question and Carries only (ignore Findings, it holds the opening map you contributed).

Q1. Does SKIP waive the checkpoint review and advance the phase, or only allow work while staying at the checkpoint?
Q2. Is recovering next-phase work already completed under a stuck SKIP part of this change?

## Related forks and locks
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md (Taken 2a, 3a, 4a)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/forks/step-commit-ownership.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/forks/promotion-ignored-state.md, sections Taken (operator 2026-10-12)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/forks/manual-checkpoint-residual.md (Question only)

## Operator corrections, verbatim
- 2026-10-12: "go with your recommendations first. I want the biggest impact changes first."

## Task
Investigate what CHECKPOINT OVERRIDE: SKIP was meant to do (its docs, the delivering issue or commit history, orchestrator and blueprint docs, other user controls such as approve/reject), how approve advances and commits (`resolveCheckpointGate`, step commit, promotion), what SKIP should record so a skipped review is never mistaken for an approval, whether a skipped phase should still get its step commit and promotion, and whether any sanctioned recovery exists or could be built for next-phase work completed while stuck (dispatch-bound evidence only, never file existence, never rerunning paid pulls). Also check whether removing SKIP entirely is a viable option.

Return blind notes per question in the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange".

## Return
Write once, when finished, to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/slots/checkpoint-skip-B.md
