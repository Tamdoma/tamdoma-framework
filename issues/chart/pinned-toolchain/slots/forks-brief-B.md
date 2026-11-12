# Fork notes, chart pinned-toolchain, slot B

You are slot B, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Write blind notes for two forks. They are independent; answer each on its own.

## Inputs

- Fork 1, its Question and Carries: /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/forks/bun-install.md
- Fork 2, its Question and Carries: /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/forks/pages-wrangler.md
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/INTAKE.md
- The merged opening map of all four slots: /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/slots/map-merged.md
- Signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/forks/signposts.md, sections "## Taken" and "## Needs".
- Note definition: /home/ivan/.claude/skills/chart-issues/assets/questions.md, section "## Blind peer exchange", the paragraph that starts "For the opening map" (the five parts of a returned peer file).

Do not read other slots' files in /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/slots/ except map-merged.md. Your own position, not a review of A. Inspect code and run free scratch observations as you need (scratch dirs only, never change the repo or a consumer repo).

Per question, five parts: the pick with reason and cost; each rejected option with reason; the evidence with tier, source and date; the pitfalls with what removes each (a part of the option, a probe before handoff, a leaf done-criterion, or an operator step with owner); any question you would ask that the fork does not ask. Under 60 lines per fork.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write fork 1 notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/slots/bun-install-B.md and fork 2 notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/slots/pages-wrangler-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/slots/bun-install-B.md /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/slots/pages-wrangler-B.md"
