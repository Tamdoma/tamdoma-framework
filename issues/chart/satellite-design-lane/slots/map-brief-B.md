# Opening map brief — slot B (consultant), chart door autopilot

You are slot B, an independent consultant. Slot A (the chart door) is mapping the same intake in parallel; you will not see A's map until both finish. Write your own position, not a review.

## Operator words (verbatim)

"I just pulled a new set off gh issues. Analyze them and use slot b consultant (active codex pane in this herdr tab) to help you. Think about them from a systems thinking perspective. Consolidate them together and see if the same systemic issue plagues multiple of those issues. Then consolidate them together and find the best most elegant solutions. Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality. Do it on autopilot and when you're done charting, tell the watcher (watch-framework tab) to start the lifecycle process."

## Intake

29 mirrored GitHub reports, one file each: /home/ivan/Work/infra/tamdoma/framework/issues/seeds/*.md (#404, #416-#420, #423-#445). Read all of them. They are unverified reports; verify against code.

## Live surface

Repo root: /home/ivan/Work/infra/tamdoma/framework (TypeScript under .claude/hooks, .claude/workflow/scripts, .claude/skills/*/scripts; Bun). Grounding index: docs/reference-index.md. Lessons: learnings/LESSONS.md. No existing locks. No open leaves or open charts exist.

## Task

Produce a territory map:
1. Cluster the 29 reports by shared systemic root cause (one mechanism that produces several symptoms). For each cluster: member issue numbers, the mechanism in one or two sentences with inspected file paths (path:line where useful), and whether you confirmed it in code or it stays suspected.
2. For each cluster, the most elegant fix. Prefer removing code or a whole over-engineered subsystem when that removes the problem class (fewer moving parts, faster, cheaper). Name what would be deleted. Give one rejected alternative and why.
3. Material forks: decisions a reasonable engineer could take two ways, with your pick and reason, and what each option could break later.
4. Pitfalls over the work's lifetime and what removes each.
5. Proposed split: which clusters are independent leaves (can run in parallel) and which truly depend on another. Only real dependencies order work, never file overlap.
6. Issues that do not belong in a cluster, already fixed on main, or should be closed as duplicate/invalid, with evidence.

## Reading rule

Read process text by named section for the step you answer: locate a section before reading it, batch independent reads in one call with bounded output, and read content you already hold at most once. Sections you have not read, content changed since, and content lost to compaction stay readable; the full source stays allowed when it is the subject of the work. Name sections, never line ranges, when citing process text. Code files under investigation are subjects of the work and may be read fully.

## Constraints

Read-only. Do not edit the repo, do not run git commands that change state, do not file issues.

## Return

Write your map to exactly this path, then end your turn:
/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fa4cc077-206c-4bad-afb2-152feba64df5/scratchpad/map/map-B.md
