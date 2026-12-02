# Leaf review brief: satellite-walk-gates

Review each draft leaf as the implementer who must build it. Drafts (read all files):

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1aba472b-3236-4750-a83d-0d33861b0865/scratchpad/leaves/leftover-pairs-reach-gate/ (ISSUE.md, leftover-pairs-reach-gate/brief.md, design.md, readiness.yaml)
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1aba472b-3236-4750-a83d-0d33861b0865/scratchpad/leaves/photo-gate-holds-reply/ (ISSUE.md, photo-gate-holds-reply/brief.md, design.md, readiness.yaml)

Check against the code in /home/ivan/Work/infra/tamdoma/framework: can each done-criterion be met inside the leaf's owned surfaces; does any criterion name a test file, assertion or count, or rest on a model choice; is a consumer of changed state missing; does a design contradict its binding decisions or the code. Leaf shape rules: the `## Leaf files` and `## Preflight and validation` sections of /home/ivan/.claude/skills/chart-issues/assets/shapes.md.

Return disagreements only, each with the leaf, the line, the evidence (path:line read today) and the smallest change. Do not re-argue a recorded standing dissent. "none" per leaf when you find nothing. Under 400 words.

Reading rule: read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, for process text.

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-gates/slots/leaf-review-<X>.md (<X> your slot letter), then run:

hc send t1xr "done <X>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-gates/slots/leaf-review-<X>.md"
