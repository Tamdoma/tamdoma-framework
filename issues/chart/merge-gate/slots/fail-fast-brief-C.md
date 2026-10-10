# Fork notes brief: fail-fast, slot C

Task: write blind fork notes for the question below, per the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (five parts: pick with reason and cost, rejected options with reasons, evidence with tier/source/date, pitfalls with what removes each, questions the fork does not ask). Your own position, not a review. No repo edits. Measure where useful (scratch worktree, record command, Bun revision, host load, result). Count from records how many red merge runs failed in fast versus core, and how long a red run took before its first failure, if the records allow it.

Question: Should the merge run of framework:verify stop at the first red stage, and where: between fast and core only, or first-failure cancellation inside core? How does a seat still get every failure for repair?

Permitted context (absolute paths):
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/INTAKE.md (fail-fast source near lines 120-150, #207, #211, operator notes)
- Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/fail-fast.md
- Taken in this chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/cheap-checks.md Taken (fast = cheap + selftest, checks = test_changed + selftest, merge_covers both), /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/load-flakes.md Taken
- Related fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/selector-lock.md
- Locks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/forks/verify-shape.md Taken round 3 and 4 (every failure shown, non-zero exit, root-state guard, per-run time recorded no ceiling); verify-gate reporting-main-run 1a reason.
- Merge mechanics: /home/ivan/Work/infra/akrogon/merge-issue/SKILL.md, /home/ivan/Work/infra/akrogon/src/ (checks, merge_checks, merge_covers, how a red merge returns a leaf)
- Records: /home/ivan/Work/infra/tamdoma/framework/issues/log.jsonl, issues/closed/*/ merge logs, seat command records
- Repo: /home/ivan/Work/infra/tamdoma/framework at HEAD (package.json:162-166, issues/config.yaml, .claude/hooks/scripts/run-with-root-state-guard.ts)
- Operator correction, verbatim: "you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works."
- Operator priority, verbatim: "I mean when it comes to merging, that's the priority. So always prioritize the machinery that makes faster merges and better working."

Return to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/slots/fail-fast-C.md
