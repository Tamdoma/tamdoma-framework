# Fork notes brief: reads-declaration, slot C

Task: write blind fork notes for the question below, per the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (five parts per question: pick with reason and cost, rejected options with reasons, evidence with tier/source/date, pitfalls with what removes each, questions the fork does not ask). Your own position, not a review. No repo edits.

Question: What does a skill's file-read declaration hold, which skills must declare it, and does contracts-verify fail on an unpaired or mismatched writer and reader?

Permitted context (absolute paths):
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/INTAKE.md
- Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/reads-declaration.md (Question, Carries, Findings)
- Binding decision: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md, Taken 2a: skills declare the files they read; contracts-verify pairs every writer output with its readers on one shared schema and fails before merge on a mismatch; no new registry file.
- Related forks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/step-checks.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/stub-recordings.md
- Operator correction, verbatim: "you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works."
- Repo: /home/ivan/Work/infra/tamdoma/framework at HEAD. Key surfaces: .claude/schemas/skill.schema.yaml, .claude/workflow/scripts/contracts-verify.ts, SKILL.md frontmatter outputs.

Return to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/slots/reads-declaration-C.md
