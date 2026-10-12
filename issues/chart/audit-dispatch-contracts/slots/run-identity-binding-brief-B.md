# Fork notes brief, slot B: run-identity-binding

You are slot B. Work blind: do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/audit-dispatch-contracts/slots/run-identity-binding-A.md or any merged file for this fork. Read-only: do not edit repo files, do not run writing akrogon commands, do not close GitHub issues.

Repo: /home/ivan/Work/infra/tamdoma/framework at main.

## Intake
/home/ivan/Work/infra/tamdoma/framework/issues/chart/audit-dispatch-contracts/INTAKE.md (sources #216, #222 verbatim, scope, settled parts).

## Current question
/home/ivan/Work/infra/tamdoma/framework/issues/chart/audit-dispatch-contracts/forks/run-identity-binding.md, section Question and Carries only (ignore its Findings section, it holds the opening map you already contributed).

Q1. Who binds `site_slug` and the generated `run_id` before dispatch, so output parity can resolve exact per-run paths: the handoff producer, or an explicit supported output-root input?

Settled (operator approved grouping 2026-10-12): stop declaring the envelope as required `inputs.handoff` in the 9 phase subroutines, use the existing `[key]` placeholder syntax, never widen a declared output to `/seo/`.

## Related forks and locks
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md (Taken 2a, 3a, 4a)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/backlink-audit-run/forks/promotion-layout.md (Question only: run directory from manifest path vs stored run_root)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/forks/step-commit-ownership.md (Question only)

## Operator corrections, verbatim
- 2026-10-12: "go with your recommendations first. I want the biggest impact changes first."

## Task
Investigate how these skills are dispatched today: who writes the handoff (orchestrator, blueprint phase, skill parent), where `[key]` substitution takes its values from, where a run_id is generated today, how other skills with per-run output folders bind them (find a working precedent), and what output parity needs at admission time vs completion time.

Return blind notes per question in the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange": the pick with reason and cost; each rejected option with reason; evidence with tier, source (path:line) and date; pitfalls with what removes each; any question you would ask that the fork does not ask.

## Return
Write once, when finished, to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/audit-dispatch-contracts/slots/run-identity-binding-B.md
