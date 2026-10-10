# Fork notes brief: binary boundary, slot C, 2026-10-10

Write blind fork notes (do not read slots/binary-A.md or the other peer's binary file). Note definition: /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (five parts per question).

Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/INTAKE.md
Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/binary-boundary.md (Q1 and Q2 open)
Related: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/boundary.md (Taken), /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/map-merged.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/map-rebuttal-B.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/placement-merged.md, other files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/
Locks: boundary 1a (root influence removed from dependency lookup, installed deps and implicit inputs), 2a (leaf worktrees in ~/.akrogon/worktrees/<repo>/<slug>, ancestor guard at creation and every check, fixtures keep Bun auto-install off), 3a (root ffmpeg-static/ffprobe-static removed as a temporary unblock).

Operator, verbatim, 2026-10-10: "you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works." and "always prioritize the machinery that makes faster merges and better working."

Task: answer Q1 and Q2. Code: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/video-intake-optimizer.ts and /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/tests/video-intake-optimizer.test.ts. Say whether the class "a test mutates a shared install" exists elsewhere in the suite and what removes it for all cases, not just C8. Probe cheaply where a claim is testable (scratch dirs under /tmp only, delete after, pass --no-install or an empty node_modules so nothing fetches; never touch any checkout's node_modules or a live worktree).

Return path: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/binary-C.md
