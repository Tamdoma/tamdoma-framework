# Fork notes brief, slot B: step-commit-ownership

You are slot B. Work blind: do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/slots/step-commit-ownership-A.md or any merged file for this fork. Read-only: do not edit repo files, do not run writing akrogon commands, do not close GitHub issues.

Repo: /home/ivan/Work/infra/tamdoma/framework at main.

## Intake
/home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/INTAKE.md (source #224 verbatim, scope, settled parts).

## Current question
/home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/forks/step-commit-ownership.md, sections Question and Carries only (ignore its Findings section, it holds the opening map you already contributed).

Q1. How does a step commit know which files it owns: explicit produced-file records, or a file baseline captured at dispatch start and compared at completion?
Q2. When ownership cannot be proved, does the commit hold with a reason, or commit with a warning?

## Related forks and locks
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md (Taken 2a, 3a, 4a)
- /home/ivan/Work/infra/tamdoma/framework/issues/closed/phase-commits/step-commits/brief.md (the delivered step-commit contract)
- /home/ivan/Work/infra/tamdoma/framework/issues/open/audit-dispatch-contracts/ (handed off 2026-10-12: backlink setup/pull/analysis now declare exact `seo/[site_slug]/backlink-pulls/[run_id]/...` outputs; this removes the `/seo/` trigger, not the defect)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/forks/promotion-ignored-state.md (Question only)

## Operator corrections, verbatim
- 2026-10-12: "go with your recommendations first. I want the biggest impact changes first."

## Task
Investigate how step commits pick files today and what evidence already exists of who wrote a file: declared `outputs_written` entries (file vs directory shape), work-unit paths, deliverable verification inventory, pretool write tracking (Write/Edit/Bash), output windows, and git state at dispatch start. Find whether any existing record already names the files a step wrote, how Bash or script writers would be covered, and how a directory-shaped declared output (for example a run folder) should be committed without absorbing files that existed before dispatch. Check what the delivered step-commits brief promised about ownership and failure.

Return blind notes per question in the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange": the pick with reason and cost; each rejected option with reason; evidence with tier, source (path:line) and date; pitfalls with what removes each; any question you would ask that the fork does not ask.

## Return
Write once, when finished, to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/slots/step-commit-ownership-B.md
