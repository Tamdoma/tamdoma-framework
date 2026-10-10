# Fork notes brief: migration, slot C, 2026-10-10

Write blind fork notes per question, following the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (pick with reason and cost, rejected options, evidence with tier/source/date, pitfalls with what removes each, questions the fork does not ask).

Permitted context:
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/INTAKE.md
- Fork (Question and Carries only, not Findings): /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/migration.md
- Related forks and their Taken locks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/boundary.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/binary-boundary.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/install-sharing.md (Taken sections only)
- Live surfaces: akrogon source /home/ivan/Work/infra/akrogon/src (next.ts, park.ts, phase.ts, config.ts, state.ts, status.ts), /home/ivan/Work/infra/akrogon/docs/guide/setup.md, `git -C /home/ivan/Work/infra/tamdoma/framework worktree list`, issues/open/*/*/state.yaml in framework.
- Systems framing the operator asked for: treat worktrees as a stock. Name every inflow and outflow, and say which part removes the whole class of stale or misplaced worktrees, not a single case.

Do not read other slots' files. Read-only: do not move, remove or prune any worktree, and do not run akrogon commands that change state.

Return path: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/migration-C.md
