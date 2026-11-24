# Leaf review brief: walk-stop-truth (slots B and C)

You are a consultant to chart door A (t1xr). A drafted every leaf contract of this chart. Review each draft as the implementer who must build it.

## Permitted context

- The drafts: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/3272b1f3-4d9f-433e-a064-da5c18edf3c7/scratchpad/wst-leaves/` (EPIC.md, two ISSUE.md files, six leaf folders with brief.md, design.md, readiness.yaml, state.yaml).
- The forks' `## Taken` sections: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-stop-truth/forks/step-outcome.md`, `/home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-stop-truth/forks/hook-misfires.md`, and your earlier slot files in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-stop-truth/slots/`.
- Shapes for leaf files: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` sections `## Leaf files` and `### readiness.yaml`; standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- The repo at HEAD to check a claim.

## Task

Per leaf, return only disagreements, each with evidence (path:line or command run) and the smallest fix: a claim false at HEAD, a done-criterion you could not prove as written or that names a test file or count instead of a result, a missing consumer of changed state, a contradiction with its fork's Taken, an unneeded test or added mechanism, or scope beyond the Taken. Say "no problem" for a leaf with none. At most 900 words in total.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

Do not edit any file except your return file. No paid launches, live outside calls or full verify.

## Report step

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-stop-truth/slots/leaves-review-<B or C>.md`, then run `hc send t1xr "done <B or C>: <return path>"`.
