# Leaf draft review, slot C

You are consultant slot C for a chart door (A). Fresh context: read only what this brief names.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. Sections not yet read, changed content and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Context

- This chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-time-tradeoffs/INTAKE.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-time-tradeoffs/forks/tradeoffs.md (operator answer "yes."), /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-time-tradeoffs/CHART.md.
- The leaves it builds on, already handed off and not to be edited: /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/{chain-evidence-capture,chain-recorded-audit,verify-lane-balance}/brief.md and design.md.
- Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- Live code: /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts, package.json `framework:verify:cheap`.

## Task

Review the draft as the implementer who must make it pass: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/47617a36-6510-434f-b514-956442509acb/scratchpad/draft2/merge-verify-time/chain-recording-upkeep/brief.md, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/47617a36-6510-434f-b514-956442509acb/scratchpad/draft2/merge-verify-time/chain-recording-upkeep/design.md, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/47617a36-6510-434f-b514-956442509acb/scratchpad/draft2/merge-verify-time/chain-recording-upkeep/readiness.yaml. It lands as a standalone issue `issues/open/verify-time-tradeoffs/chain-recording-upkeep/`, blocked-by chain-recorded-audit, sources empty.

Return disagreements only, with evidence (tier, source, date): a criterion that cannot pass within the leaf's ownership or its dependencies' delivered outputs, a guess left to the implementer, a binding decision without a home, a missed consumer, a criterion naming a test file, assertion or count, a wrong dependency, or anything that gives back the merge-time gains. Say "none" per file you accept.

Do not change any file. Write to exactly /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-time-tradeoffs/slots/leaf-review-C.md and end your turn.
