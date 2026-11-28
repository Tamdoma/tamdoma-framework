# Leaf review brief: spaced-dilutor-retry, slot C

You are slot C. Review the drafted leaf as the implementer who must plan and build it. B was dropped; you are the only reviewer.

## Reading rule

Read process text by named section for the step you are answering: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code and the draft files are the subject of this work.

## Drafts (scratch, do not edit)

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/2da24bda-06e1-42d8-806c-4559625a7a9e/scratchpad/leaf/dilutor-connection-retry/ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/2da24bda-06e1-42d8-806c-4559625a7a9e/scratchpad/leaf/dilutor-connection-retry/spaced-dilutor-retry/brief.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/2da24bda-06e1-42d8-806c-4559625a7a9e/scratchpad/leaf/dilutor-connection-retry/spaced-dilutor-retry/design.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/2da24bda-06e1-42d8-806c-4559625a7a9e/scratchpad/leaf/dilutor-connection-retry/spaced-dilutor-retry/readiness.yaml
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/2da24bda-06e1-42d8-806c-4559625a7a9e/scratchpad/leaf/dilutor-connection-retry/spaced-dilutor-retry/state.yaml

Decisions they carry: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dilutor-connection-retry/forks/transport-failure-verdict.md and forks/retry-spacing.md (section `## Taken`). Shape rules a reviewer may cite: /home/ivan/.claude/skills/chart-issues/assets/shapes.md sections `## Leaf files` and `## Preflight and validation`; /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

## Task

Return only disagreements, each with evidence (path and function) and the exact change you propose: a done-criterion that cannot pass within the leaf's ownership, a consumer of an altered state the design misses, a decision with no home, a criterion that names a test file, count or merge check, a false claim about current code, or anything an implementer would have to guess. Check in particular: whether any consumer strictly parses the audit details or deploy-readiness rows (the `error_code` key), whether any dev-render-satellite pre-pass test reaches a retryable kind, and whether the existing "dilutor liveness" cases in run-fixtures.ts and dilutor-liveness.test.ts that the change makes false are all named by the design's rule. If you find nothing, write "none" and one sentence why.

Do not edit any file except your return file.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/dilutor-connection-retry/slots/leaf-review-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dilutor-connection-retry/slots/leaf-review-C.md"
