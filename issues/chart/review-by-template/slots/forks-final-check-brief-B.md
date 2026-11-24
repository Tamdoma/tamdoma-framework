# Final-shape check, slot B, round 1 picks for forks review-unit, findings-and-exit, inline-html

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Task

A's picks, with the corrections taken from your and the other slot's rebuttals marked by their codes (B D1 to D18, C rebuttal 1 to 5), are in the `## Taken` section of each of:
/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/forks/review-unit.md
/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/forks/findings-and-exit.md
/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/forks/inline-html.md

One focused check: list only binding parts that conflict with each other, with a lock (seed decisions in forks/seed-*.md, signposts in forks/signposts.md), with standing design (/home/ivan/.claude/skills/chart-issues/assets/standing-design.md "Standing design lines"), or with code on main so that they cannot be built as written. Each with evidence (path and symbol). Write "none" if none. Under 30 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/slots/forks-final-check-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/slots/forks-final-check-B.md"
