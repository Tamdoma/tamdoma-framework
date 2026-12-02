# Brief: small-truths leaf review (2026-12-02)

You are a consultant on chart small-truths in /home/ivan/Work/infra/tamdoma/framework. A drafted three issue trees from the taken picks in issues/chart/small-truths/forks/small-truths.md `## Taken`:

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/df35735d-f3fe-4e83-95e1-3b4c80897445/scratchpad/drafts/flatten-variant-optional/
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/df35735d-f3fe-4e83-95e1-3b4c80897445/scratchpad/drafts/status-lead-seed/
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/df35735d-f3fe-4e83-95e1-3b4c80897445/scratchpad/drafts/small-truth-fixes/

Each holds ISSUE.md and a leaf folder with brief.md, design.md, readiness.yaml and state.yaml.

## Task

Review the drafts against the taken picks and the live code. Report only concrete defects: a criterion that is wrong, unprovable, red-first where the base is already green, a surface named wrongly, a missing reader that the change breaks, a pick stated differently from `## Taken`, or a lesson retired or kept against the lesson rule (/home/ivan/.claude/skills/chart-issues/lesson-rule.md, Retire). Give path, function or section, and date for each. A preference is not a defect. Do not re-open the picks.

Free probes are welcome in a scratch folder outside the repo, in the background, with no visible window. No paid launches. Do not edit the drafts.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when citing process text.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/small-truths/slots/small-truths-leaf-<your slot letter>.md, then run:

hc send t1xr "done <your slot letter>: <absolute return path>"
