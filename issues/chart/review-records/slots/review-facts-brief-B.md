# Fork notes, chart review-records, fork review-facts, slot B

You are slot B, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Write blind notes on the four questions of one fork, as your own position, not a review of anyone else.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/INTAKE.md
- The fork, sections "## Question" and "### Carries" only: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/forks/review-facts.md
- Locks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/forks/map-locks.md, section "## Taken"
- The session's signposts and needs: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/forks/signposts.md, sections "## Taken" and "## Needs"
- Your own map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/map-B.md
- Live code at HEAD, any file you need. The consumer repos may be read read-only with `gh api`; never write to them. Do not read .env files or Formspark tokens.

Do not read other slots' files under slots/ (map-*.md other than your own, map-merged.md, or any review-facts-*.md other than this brief).

## Task

For each question Q1 to Q4, write the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section "## Blind peer exchange" (the paragraph that defines a returned peer file's five parts). Locate that paragraph and read only it. Keep the whole return under 110 lines. For Q1, name the concrete function change and prove the find works for a blueprint-shaped gate handoff with no report_dir or run_dir by reading the code paths, not by assuming. For Q2, state what a targeted rerun of a subset logs and what your rule does with an excluded site's earlier failure.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/review-facts-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/review-facts-B.md"
