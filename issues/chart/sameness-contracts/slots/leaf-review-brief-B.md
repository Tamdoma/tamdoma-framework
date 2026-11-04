# Brief: leaf review for chart sameness-contracts

You are consultant seat B. Review the draft leaf contracts as the implementer who will receive them.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work (here: the drafts and the code they name). Reads name sections, never line ranges.

## Input

- Drafts (read-only): /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/3a192239-e73c-469f-8ff8-04250711d16d/scratchpad/sameness-contracts/ISSUE.md and /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/3a192239-e73c-469f-8ff8-04250711d16d/scratchpad/sameness-contracts/{writer-part-lists,footer-link-block,ranking-label,earned-rank}/{brief.md,design.md,state.yaml,readiness.yaml}.
- Taken picks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/sameness-contracts/forks/{writer-skeleton,footer-label,ranking}.md (sections Taken and Findings).
- Rules a contract must meet: /home/ivan/.claude/skills/chart-issues/assets/shapes.md section "Preflight and validation" (second paragraph, starting "Read the briefs as an implementer"), and /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- Live code in /home/ivan/Work/infra/tamdoma/framework (read-only).

## Task

Return disagreements only, each with evidence (path and function, date): a done-criterion that cannot be met inside the leaf's ownership, names a test file, assertion or count, or contradicts a Taken pick; a binding decision missing its home; a consumer of changed state the design misses; an "Open for the plan" item that must be decided now; a wrong fact about the code. Agreement needs no line. Keep it short. Do not edit any file except your return file.

## Return

Write to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/sameness-contracts/slots/leaf-review-B.md
