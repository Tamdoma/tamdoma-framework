# Fork notes brief, slot B: promotion-ignored-state

You are slot B. Work blind: do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/slots/promotion-ignored-state-A.md or any merged file for this fork. Read-only: do not edit repo files, do not run writing akrogon commands, do not close GitHub issues.

Repo: /home/ivan/Work/infra/tamdoma/framework at main.

## Intake
/home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/INTAKE.md (source #217 verbatim, scope, settled parts).

## Current question
/home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/forks/promotion-ignored-state.md, sections Question and Carries only (ignore Findings, it holds the opening map you already contributed).

Q1. Should shared promotion honor the `.spec/` ignore policy (move files, skip or separate staging), or force-track the promoted state?

## Related forks and locks
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md (Taken 2a, 3a, 4a)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/forks/step-commit-ownership.md, section Taken (operator 2026-10-12: dispatch-start baseline, frozen commit list, hold leaves progression unchanged; step commits keep excluding `.spec/`)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/backlink-audit-run/forks/promotion-layout.md (Question only)

## Operator corrections, verbatim
- 2026-10-12: "go with your recommendations first. I want the biggest impact changes first."

## Task
Investigate what shared promotion is for: who reads the promoted files and the marker, whether anything expects promoted state to be in git history (readers in other worktrees, leaf branches, akrogon, consumer repos), what the git staging step is meant to achieve, and what happens on a retry after a partial move. Check whether consumer repos and this repo both ignore `.spec/`, and what a correct retry looks like.

Return blind notes per question in the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange": the pick with reason and cost; each rejected option with reason; evidence with tier, source (path:line) and date; pitfalls with what removes each; any question you would ask that the fork does not ask.

## Return
Write once, when finished, to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/slots/promotion-ignored-state-B.md
