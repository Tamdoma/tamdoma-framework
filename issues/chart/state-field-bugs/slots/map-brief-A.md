# Map brief, slot A: state-field-bugs

You are slot A, mapping one chart for a chart door (slot A, hc terminal t1xr) under full autopilot. Map independently: other seats' maps are not shared until all finish. Work read-only in the repo: edit nothing except your return file, start no agents. Scratch experiments go under /tmp/claude-1000/map-A-state-field-bugs/ and are deleted when you finish.

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence.

## Context

- Repo /home/ivan/Work/infra/tamdoma/framework, registered key `framework`, default branch main. Blocking checks: `bun run framework:verify:cheap`; merge check `bun run framework:verify` (issues/config.yaml).
- Intake, verbatim seeds #631 #634 #649 #652 #673 plus the operator's words: /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/INTAKE.md
- Locks: the session signposts, section Taken and Needs of /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/forks/signposts.md. Key ones: delete over repair when a check cannot prove its claim (2a); a new check needs owner, evidence, meaningful failure and recovery (3a); gate tests prove one correct and one broken case (4a); every seed reproduced at framework head before it becomes a leaf, already-fixed seeds close (6a); one leaf per root mechanism with seeds as proof cases (7a); client repos read-only, no live writes or paid calls.
- Live surfaces named by the seeds: .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts (assignSiteAnchors, runPlan); .claude/skills/write-satellite-content/scripts/finalize-network.ts; .claude/skills/_shared/scripts/unit-outcomes.ts and batch-lane.ts; .claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md and phases/page-assembly.md; .claude/hooks/posttool/skill-completion.ts; .claude/hooks/infrastructure/verification-gates.ts and handoff.ts; learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md.
- Possible overlaps to check: open lifecycle work (`akrogon status`), and handed-off charts issues/chart/framework-model-judgment and issues/chart/framework-proxy-gates (batch judgment and completion work).

## Task

Write a territory map, proportional to the work:

1. Per seed: does it reproduce at framework head (cite path and function, or a scratch fixture run with its command and output)? If already fixed, say by what commit.
2. Per seed: the mechanism, the smallest fix that removes the class (not just the reported case), and what that fix could break later.
3. Material forks: each question the implementer would otherwise guess, with options, what each option breaks or invites over the work's lifetime, and your pick with reason.
4. Practitioner questions and pitfalls a careful implementer would raise.
5. External operations or pre-existing key parts any done-criterion would rest on (outside systems, existing checkers, existing data), and the smallest free observation that proves each. Say "none" if none.
6. Overlaps with open leaves or other charts, by path.
7. Proposed leaf split: leaves, each with its outcome and the seeds it proves, and only real dependencies as blocked-by.

Keep it under 1500 words. Cite evidence by path and function, never line numbers alone.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/slots/map-A.md, then run:

hc send t1xr "done A: /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/slots/map-A.md"
