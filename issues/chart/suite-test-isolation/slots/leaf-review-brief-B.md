# Leaf review brief: repo-root-follows-env (slot B)

You are slot B, consultant to the chart door (slot A, hc t3k). The handoff review approved one leaf. Review the draft as the implementer who must build it.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges, when reading process text. The draft files below are the subject of this work: read them in full.

## Drafts (read in full)

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/5982b798-2feb-4f10-a9a8-463a5d5f6886/scratchpad/draft/suite-test-isolation/ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/5982b798-2feb-4f10-a9a8-463a5d5f6886/scratchpad/draft/suite-test-isolation/repo-root-follows-env/brief.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/5982b798-2feb-4f10-a9a8-463a5d5f6886/scratchpad/draft/suite-test-isolation/repo-root-follows-env/design.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/5982b798-2feb-4f10-a9a8-463a5d5f6886/scratchpad/draft/suite-test-isolation/repo-root-follows-env/readiness.yaml
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/5982b798-2feb-4f10-a9a8-463a5d5f6886/scratchpad/draft/suite-test-isolation/repo-root-follows-env/state.yaml

## Rules to check against

- /home/ivan/.claude/skills/chart-issues/assets/shapes.md sections `## Leaf files` and `## Preflight and validation`
- /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (short; read in full)

## Task

As implementer: can every done-criterion be met within the owned surfaces? Is any criterion a test file, assertion or count, a `merge_checks` command, or a repo-health claim? Does any claim about code (callers, guard behavior, `cleanup()` capture timing, existing tests) not match the code at main? Is a binding decision missing or misplaced? Return disagreements only, each with evidence (file and function, or a command you ran) and the exact replacement text you propose. If none, one line "No disagreement".

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-test-isolation/slots/leaf-review-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-test-isolation/slots/leaf-review-B.md"
