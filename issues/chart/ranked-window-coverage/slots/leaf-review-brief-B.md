# Leaf review brief: ranked-window-cover-all, slot B

You are slot B, consultant to the chart-issues door (slot A, hc address t1xr).

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Task

Review the draft leaf as the implementer who will build it from these files alone:
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b8fb8fca-a8e3-49a0-a92a-c4fa0c185d4a/scratchpad/leaf/ranked-window-cover-all/brief.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b8fb8fca-a8e3-49a0-a92a-c4fa0c185d4a/scratchpad/leaf/ranked-window-cover-all/design.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b8fb8fca-a8e3-49a0-a92a-c4fa0c185d4a/scratchpad/leaf/ranked-window-cover-all/readiness.yaml
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b8fb8fca-a8e3-49a0-a92a-c4fa0c185d4a/scratchpad/leaf/ranked-window-cover-all/../ISSUE.md and /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b8fb8fca-a8e3-49a0-a92a-c4fa0c185d4a/scratchpad/leaf/ranked-window-cover-all/state.yaml

Check against the live code: can each done-criterion pass within the owned surfaces, is any expected window wrong, is a forced test change missing, does any line contradict the binding decisions, and is anything you would have to guess. The shapes rules for leaf files are in /home/ivan/.claude/skills/chart-issues/assets/shapes.md sections `## Leaf files` and `## Preflight and validation` (second paragraph). Return disagreements only, each with evidence (file and function) and the exact correction. Write "no disagreement" if none. Edit no file except your return file.

## Return

1. Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/ranked-window-coverage/slots/leaf-review-B.md
2. Then run: hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ranked-window-coverage/slots/leaf-review-B.md"
