# Leaf review brief: fork-tool-boundary (slot B)

You are slot B, consultant to the chart door (slot A, hc terminal t3k). The handoff review is approved, under autopilot with A answering. Review each draft leaf as the implementer who will build it. Return disagreements only, each with evidence (path, line or proof record) and a concrete fix. Look for: a done-criterion that cannot pass within the leaf's ownership, a binding decision missing or misquoted against its fork, a pre-existing key part with no proof, a criterion naming a test file, assertion or count, a consumer of changed state that is missed, or a contradiction between the two leaves.

Drafts (scratchpad, read in full):
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/bce7cb5d-3813-4e3a-9f53-83de348f8f34/scratchpad/leaves/ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/bce7cb5d-3813-4e3a-9f53-83de348f8f34/scratchpad/leaves/worker-browser-deny/brief.md, design.md, readiness.yaml, state.yaml
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/bce7cb5d-3813-4e3a-9f53-83de348f8f34/scratchpad/leaves/providers-maps-read/brief.md, design.md, readiness.yaml, state.yaml

Forks they come from: /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/forks/enforcement-point.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/forks/maps-route.md (sections Taken and Proofs). Contract rules: /home/ivan/.claude/skills/chart-issues/assets/shapes.md section "Leaf files" and "Preflight and validation", and /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Return

Write "no disagreement" or each disagreement (leaf, file, issue, evidence, fix) to /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/slots/leaf-review-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/slots/leaf-review-B.md"
