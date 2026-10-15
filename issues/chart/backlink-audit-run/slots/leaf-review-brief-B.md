# Backlink audit run leaf review, Slot B

Read-only. No outside calls, no repo edits outside your return file.

Drafts: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/backlink-audit-run` (EPIC.md, four ISSUE.md files, eleven leaf folders with brief.md, design.md, readiness.yaml, state.yaml). Chart and binding decisions: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/backlink-audit-run/` (CHART.md, forks/*.md Taken). Rules: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` (Leaf files, Preflight and validation) and `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Review every leaf as the implementer who must make its done-criteria pass. Check against the real source: can each criterion be met within the leaf's owned surfaces and blocked-by; does each consumed output have a producer leaf that accepts it; are binding decisions homed or excluded; are owned surfaces and line refs right; does any criterion name a test file, a test count, a merge_checks command, a live run or an outside call; is the base-red claim true on main; are any blocked-by entries missing or unneeded (only real dependencies, never file overlap). Pay attention to subroutines that are agent-run prose today and whether "deterministic script" scope is stated and feasible.

Write disagreements only, each with leaf slug, evidence (path:line) and the concrete fix, to exactly: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/backlink-audit-run/slots/leaf-review-B.md`. If none, write "No disagreements."
