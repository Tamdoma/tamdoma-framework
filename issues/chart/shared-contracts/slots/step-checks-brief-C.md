# Fork notes brief: step-checks, slot C

Task: write blind fork notes for the question below, per the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (five parts: pick with reason and cost, rejected options with reasons, evidence with tier/source/date, pitfalls with what removes each, questions the fork does not ask). Your own position, not a review. No repo edits.

Question: How does a route mark which inputs exist outside it and which a step produces, so the handoff validator stops demanding produced values and blueprint route references are checked statically?

Permitted context (absolute paths):
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/INTAKE.md
- Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/step-checks.md (Question, Carries, Findings)
- Binding decisions: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md Taken 4a (check everything outside the route before any real change, then each step's output before the next step consumes it; values created inside the route are checked only once they exist; diagnostic and note writes are not real changes; 4b check-all-at-step-1 foreclosed). /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/reads-declaration.md Taken (subroutine reads: and outputs_written schema; the same declaration is meant to feed timing checks).
- Related fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/stub-recordings.md
- Instances in bug charts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run (#177 #178 #183), /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined (#180), /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit (#186).
- Operator correction, verbatim: "you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works."
- Repo: /home/ivan/Work/infra/tamdoma/framework at HEAD.

Return to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/slots/step-checks-C.md
