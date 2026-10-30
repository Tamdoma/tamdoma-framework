# Fork notes brief: settle-boundary, slot C

You are consultant slot C. Write blind notes for the fork below: your own position, not a review of anyone.

Return path (write your whole answer here, nothing else): /home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-settle-order/slots/settle-boundary-C.md

Reading rule: read process text by named section for the step you answer, locate the section first, batch independent reads with bounded output, read content you already hold at most once per session; sections you have not read, changed content and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work (here the capture library, its tests and Playwright's installed source under node_modules). Cite sections, never line ranges.

Note definition: /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (the five parts of a returned peer file).

Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-settle-order/INTAKE.md (sections "Source: Tamdoma/tamdoma-framework#495" and "Agent findings").
Fork (Question and Carries only): /home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-settle-order/forks/settle-boundary.md
Locks: the destination in /home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-settle-order/CHART.md section "Destination"; standing design /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (red-first reproduction for a proven bug; no machinery built by the leaf for its own proof; cheapest sufficient test).
Destination checks: issues/config.yaml `checks.cheap` = `bun run framework:verify:cheap` (does not run test:cf-workers-deploy); `merge_checks.verify` = `bun run framework:verify`.

Do not change files in the repository. Scratch experiments go under /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c581b406-d9ce-45e3-b4e5-9d1d036849cb/scratchpad/c-scratch/ and are removed when done; a 16-loop traced stress run of the whole deploy-core.test.ts is running on this host from a scratch worktree, so expect load; do not run your own stress loop.
