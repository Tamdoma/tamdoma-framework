# Fork notes brief: install sharing, slot B, 2026-10-10

Write blind fork notes (do not read slots/sharing-A.md or the other peer's sharing file). Note definition: /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (five parts per question).

Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/INTAKE.md
Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/install-sharing.md (Q1 open)
Related: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/boundary.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/binary-boundary.md (both Taken), /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/map-merged.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/map-B.md (E9, M4), /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/outside-inputs.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/migration.md
Locks: boundary 1a, 2a (worktrees in ~/.akrogon/worktrees/<repo>/<slug>, ancestor guard at every check), 3a. binary-boundary 1a (exact-path package load, binary inside canonical package), 2a (C8 copies real source into a fresh test-owned root), 3a (every test that installs or removes packages uses a fresh root per run and deletes it; added time measured per fixture).

Operator, verbatim, 2026-10-10: "1a | 2a | 3a" for binary-boundary; standing priorities: "you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works." and "always prioritize the machinery that makes faster merges and better working."

Task: answer Q1. Establish what actually shares bytes today (Bun backend in use, link counts, global cache location, whether the cache itself is a shared inode with every checkout and fixture), what can write to a shared installed file (postinstall, patch tools, tests, editors, bundlers caching inside node_modules), and whether any such write has happened. Compare copy/clonefile backends, hardlinks plus read-only enforcement, and any other angle, with install time measured where cheap (scratch dirs under the job or /tmp only, delete after; never touch any checkout's node_modules or a live worktree; never change the global Bun cache). Systems view: stocks, inflows, outflows, and whether the check sensor can see a corrupted shared byte.

Return path: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/sharing-B.md
