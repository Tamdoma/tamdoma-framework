# Fork notes brief: selector-lock, slot C

Task: write blind fork notes for the question below, per the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (five parts: pick with reason and cost, rejected options with reasons, evidence with tier/source/date, pitfalls with what removes each, questions the fork does not ask). Your own position, not a review. No repo edits. Measure where useful (scratch worktree; record command, Bun revision, host load, result). From records, count merge-red causes that a seat-time selection of tests for changed files would have caught before merge, given the taken forks below.

Question: Should seat-time `test_changed` also run tests selected from the changed files (for example changed test files, or suites owning changed skills), or stay exactly guard + framework:verify:cheap as cheap-checks 1a set it? Does the verify-speed round 3 "no selector or dependency map" lock (made for merge) also forbid this at seat time?

Second task: for each Fog line in /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/CHART.md, say whether it is material to this chart's destination, and if so the question it becomes, with evidence.

Permitted context (absolute paths):
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/INTAKE.md
- Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/CHART.md
- Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/selector-lock.md
- Taken in this chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/{cheap-checks,load-flakes,fail-fast}.md Taken
- Lock: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/forks/verify-shape.md Taken round 3 1a and its reasons; /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-gate/ forks on gate composition
- Seat mechanics: /home/ivan/Work/infra/akrogon/skills/implement-issue/SKILL.md, skills/check-issue/SKILL.md, skills/merge-issue/SKILL.md, src/ (checks, merge_covers, AKROGON_BASE), src/test-files.ts
- Records: /home/ivan/Work/infra/tamdoma/framework/issues/closed/*/ review-B.md and merge logs, issues/log.jsonl
- Repo: /home/ivan/Work/infra/tamdoma/framework at HEAD (package.json, issues/config.yaml)
- Operator correction, verbatim: "you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works."
- Operator priority, verbatim: "I mean when it comes to merging, that's the priority. So always prioritize the machinery that makes faster merges and better working."

Return to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/slots/selector-lock-C.md
