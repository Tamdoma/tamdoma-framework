# Fork notes brief: cheap-checks, slot C

Task: write blind fork notes for the question below, per the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (five parts: pick with reason and cost, rejected options with reasons, evidence with tier/source/date, pitfalls with what removes each, questions the fork does not ask). Your own position, not a review. No repo edits.

Question: Do cheap checks run before merge through one fast entry or per suite? Goal behind it: a leaf that passed its checks fails at merge only for reasons merge alone can reveal (#207: 10 of 12 DEFECT bounces came from suites only framework:verify runs: biome lint x4, test:schema-version-bumps x2, satellite/audit/factory suites x3).

Permitted context (absolute paths):
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/INTAKE.md
- Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/CHART.md
- Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/cheap-checks.md
- Related forks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/fail-fast.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/selector-lock.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/forks/load-flakes.md
- Opening map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/slots/map-merged.md and rebuttals /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/slots/map-rebuttal-B.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/slots/map-rebuttal-C.md
- Binding: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/../shared-contracts/forks/systemic-structure.md Taken. Locks: verify-speed round 3 (every failure shown; no selector or dependency map), round 4 2a (per-run time recorded, no ceiling).
- Applied: issues/config.yaml merge_covers (b7ff45e46).
- Operator correction, verbatim: "you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works."
- Operator priority, verbatim: "Prioritize by what makes the entire system better first and faster."
- Repo: /home/ivan/Work/infra/tamdoma/framework at HEAD. akrogon CLI source: /home/ivan/Work/infra/akrogon.

Return to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-gate/slots/cheap-checks-C.md
