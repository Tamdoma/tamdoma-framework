# Leaf review, chart review-capture, slot D

You are slot D, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Round: leaf-review exchange, 2026-11-12, under full autopilot. A drafted both leaves from the Taken sections and their corrections. Review each draft as the implementer who must build it.

Read:
- Drafts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/slots/leaf-drafts/capture-settle/ (ISSUE.md, capture-settle/brief.md, design.md, readiness.yaml, state.yaml) and /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/slots/leaf-drafts/label-lines/ (same files under label-lines/).
- Decisions they must match: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/forks/capture-settle.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/forks/label-lines.md, sections "## Taken" (the corrections at the end of each supersede earlier lines where they differ).
- Leaf shape and standing design: /home/ivan/.claude/skills/chart-issues/assets/shapes.md (leaf files) and /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- The final-shape corrections (brand rule, blocked-by, filter and placement refinements) were not checked separately; check them here.

Return, under 40 lines, per leaf: each done-criterion that is unprovable, untestable as written, contradicts a binding decision or the code at HEAD, or misses a binding decision; each place an implementer would have to guess; anything wrong in readiness.yaml (grant scope, bounds, proofs) or state.yaml. Give evidence (tier, path or URL, date read) and the exact change you propose. "none" is valid per leaf.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/slots/leaf-review-D.md, then run:

hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/slots/leaf-review-D.md"
