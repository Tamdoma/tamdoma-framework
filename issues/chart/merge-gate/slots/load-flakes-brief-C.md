# Fork notes brief: load-flakes, slot C

Task: write blind fork notes for the question below, per the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (five parts: pick with reason and cost, rejected options with reasons, evidence with tier/source/date, pitfalls with what removes each, questions the fork does not ask). Your own position, not a review. No repo edits. Find the cause per flake in the test or the code under test, citing path:line; mark any cause you could not establish as unproven. Running a suite in isolation or under load in a scratch worktree is allowed; record command, Bun version, host load and result.

Question: What makes each named framework#207 load flake fail under a full framework:verify run, and what fix in the test or the code under test removes it? Flakes: deploy EPIPE x2 (candidate-binding-check 2026-10-08 11:16, lens-review-hub-publish 12:40); 5 s timeouts and audit-satellite fixtures x3 (apply-change-routes, hot-suite-concurrency, declared-surfaces-contrast 20:44); blepsis "No page list cached" x1.

Permitted context (absolute paths):
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/INTAKE.md (#207 lines 41-45, operator notes)
- Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/load-flakes.md (Question, Carries, Findings)
- Taken in this chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/cheap-checks.md Taken
- Related forks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/fail-fast.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/selector-lock.md
- akrogon decision: /home/ivan/Work/infra/akrogon/issues/chart/merge-load-flakes/forks/flake-cause.md Taken
- Closed stall fix: /home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-spawnsync-stall/
- Leaf records: /home/ivan/Work/infra/tamdoma/framework/issues/closed/ (review-B.md, implementation/report.md of the named leaves), issues/log.jsonl
- Binding: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/../shared-contracts/forks/systemic-structure.md Taken. verify-speed round 3 lock: every failure shown.
- Operator correction, verbatim: "you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works."
- Operator priority, verbatim: "I mean when it comes to merging, that's the priority. So always prioritize the machinery that makes faster merges and better working."
- Repo: /home/ivan/Work/infra/tamdoma/framework at HEAD.

Return to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/slots/load-flakes-C.md
