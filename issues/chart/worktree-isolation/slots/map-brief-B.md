# Opening map brief, slot B, 2026-10-10

Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation
Intake (read first): /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/INTAKE.md

Task: map this territory independently (blind; A maps in parallel, do not read slots/map-A.md). Operator priorities: systemic fixes that remove the whole problem class, even if they need a deeper rewrite; merging speed and reliability come first.

Live surfaces to inspect (absolute paths):
- /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/tests/video-intake-optimizer.test.ts (:37, :625) and /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/video-intake-optimizer.ts (binary resolution)
- /home/ivan/Work/infra/akrogon/src/config.ts (:42 worktree_root default, withSetup), /home/ivan/Work/infra/akrogon/src/init.ts:60-62, /home/ivan/Work/infra/akrogon/src/sync.ts:17, worktree creation and cleanup code in /home/ivan/Work/infra/akrogon/src/
- /home/ivan/Work/infra/akrogon/docs/guide/setup.md:57
- /home/ivan/Work/infra/tamdoma/framework/issues/config.yaml and the other registered repos' issues/config.yaml (paths from `akrogon config` repos)
- Other framework tests that touch node_modules or rely on resolution (grep NODE_MODULES / node_modules under .claude)
- Bun module resolution docs (parent directory walk, NODE_PATH, any opt-out), dated

Return: one map file with the material forks (each as a question with options and what each option could break or invite later), practitioner questions, pitfalls over the work's lifetime, and which destination repo owns each piece. Cite path:line and source tier with date for every claim. Mark low-confidence items.

Return path: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/map-B.md
Do not edit any other file.
