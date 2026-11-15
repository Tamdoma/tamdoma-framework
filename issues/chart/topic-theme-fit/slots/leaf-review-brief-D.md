# Brief: leaf review, slot D

You are slot D, a consultant on the chart at /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit. Slot A (the door, hc address t3k) owns the record. Review the leaf drafts as the implementer who will build them.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

## Context you receive

- Drafts (the subject of the work, read in full): /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/leaf-drafts/ (ISSUE.md and three leaf folders, each with brief.md, design.md, readiness.yaml, state.yaml).
- Handoff review answered by A: /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/handoff-review.md.
- Forks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/forks/fit.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/forks/shortage-and-recording.md, sections `## Taken`.
- Contract rules: /home/ivan/.claude/skills/chart-issues/assets/shapes.md, sections `## Leaf files` and `## Preflight and validation`; /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (short, read in full).
- Dependency outside this chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/slots/leaf-drafts/humanizer-retirement/humanizer-refusals/brief.md, section `## What` and criteria 4 and 5.
- Code at HEAD 7f6b9be9a4 in /home/ivan/Work/infra/tamdoma/framework, read-only for you.

## Task

For each leaf: can every done-criterion be met within the leaf's ownership and dependencies, is each criterion an observable result (not a test file, assertion or count), does every binding decision have a home or an explicit exclusion, is each pre-existing part a criterion rests on real at HEAD, and does the readiness.yaml grant cover every paid or live operation the brief names? Check the dependency order and the consumed outputs named in each brief.

Return only disagreements, each with the leaf, the file and section, what is wrong, the evidence (path and section or function, tier, date) and the exact change you propose. Write `none` when you have none. Edit no file other than your return file.

## Return

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/leaf-review-D.md, then run:

`hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/leaf-review-D.md"`
