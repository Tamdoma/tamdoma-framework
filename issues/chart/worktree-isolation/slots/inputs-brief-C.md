# Fork notes brief: outside inputs, slot C, 2026-10-10

Write blind fork notes per question, following the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange".

Permitted context:
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/INTAKE.md
- Fork (Question and Carries only): /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/outside-inputs.md
- Taken sections only: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/boundary.md, binary-boundary.md, install-sharing.md, migration.md
- Live surfaces: akrogon /home/ivan/Work/infra/akrogon/src (next.ts linkEnv and seat env, config.ts, shell.ts), docs/guide/setup.md; framework fixture links (grep tests for symlinks back to the checkout), the root .env shape (names only, never print values), the seat environment akrogon passes.
- Systems framing: list every input that reaches a leaf check from outside its worktree, its inflow path, and which single mechanism stops the whole class rather than one case.

Never print secret values. Read-only.

Return path: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/inputs-C.md
