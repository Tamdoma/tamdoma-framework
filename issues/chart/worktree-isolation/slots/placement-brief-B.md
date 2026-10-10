# Fork notes brief: placement, slot B, 2026-10-10

Write blind fork notes (do not read slots/placement-A.md or the other peer's file). Note definition: /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (five parts per question: pick with reason and cost; each rejected option with reason; evidence with tier, source, date; pitfalls with what removes each; questions the fork does not ask).

Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/INTAKE.md
Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/boundary.md (Q1 taken 1a, Q3 taken 3a; only Q2 is open)
Related: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/map-merged.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/map-rebuttal-B.md, and the other fork files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/
Locks: boundary Q1 = 1a (root influence removed from dependency lookup, installed deps and implicit inputs; toolchain, credentials, services declared as inputs).

Operator, verbatim, 2026-10-10:
"2 - Why do we have to move them outside of the repo, can you tell me?  What do we get with that?"
"Is there a more elegant solution so we don't have to move it and still resolve the problem? Consult with slot B and C. Look at it from the systems thinking perspective. Is there a way to make improved reinforcing feedback loops and make the target better for the balancing loops? What about the stock and flow? Find all possible angles and find the most elegant solution. If this is the best solution then we will move it anyways."

Operator priorities: remove the whole problem class even with a bigger rewrite; merge speed and reliability first; fewest moving parts, obvious in a year.

Task for Q2: find every angle that solves the problem without moving leaf worktrees out of the repo, and compare each with moving them (store outside every checkout). Include a systems view: the stocks (for example root node_modules contents, live worktrees, failed leaves), their inflows and outflows, the balancing loops (checks steering leaves toward "works in a clean checkout") and whether their sensor measures the true target, and reinforcing loops (good or bad) the options create or break. Probe cheaply where a claim is testable (scratch dirs under /tmp only, delete after; do not touch the root checkout's node_modules or any live worktree). Name the most elegant option and why.

Return path: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/placement-B.md
