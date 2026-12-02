# Leaf review brief: close-tab (blepsis)

You are a consultant slot in a chart-issues door. Read-only. Do not edit any file and do not run any blepsis command or launch any browser (operator, 2026-12-02: nothing may open a window on their screen).

## Task

Review the draft leaf as the implementer who must build it in /home/ivan/Work/infra/blepsis:
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/38f493fa-8001-4849-bcf3-4d6d416930ce/scratchpad/leaf/close-tab/ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/38f493fa-8001-4849-bcf3-4d6d416930ce/scratchpad/leaf/close-tab/close-tab/brief.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/38f493fa-8001-4849-bcf3-4d6d416930ce/scratchpad/leaf/close-tab/close-tab/design.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/38f493fa-8001-4849-bcf3-4d6d416930ce/scratchpad/leaf/close-tab/close-tab/readiness.yaml

The binding source is `## Taken` in /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/forks/browser-owner.md. The done-criterion and design rules are the `## Leaf files` and `## Preflight and validation` sections of /home/ivan/.claude/skills/chart-issues/assets/shapes.md and the standing lines in /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Return only disagreements with evidence: a criterion that cannot pass within the leaf's ownership, cannot be proven without a visible window, names a test file or count, contradicts the Taken shape or the code (path:line read today), or leaves the implementer to guess. Give the fix for each. If none, write "No disagreement." with one line of reason.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, for process text. Code under study is the subject of the work and may be read in full.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/slots/leaf-review-<X>.md where <X> is your slot letter (B or C). Then run:

hc send t1xr "done <X>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/slots/leaf-review-<X>.md"
