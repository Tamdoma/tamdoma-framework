# Leaf review brief, slot C: phase-validity

You are consultant slot C for chart phase-validity. Review each draft leaf as its implementer.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. Sections not yet read, changed content and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Inputs

- Drafts: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/7fe10ff8-3c8a-4c18-b3e8-f103b9cc63b6/scratchpad/phase-validity/ISSUE.md and /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/7fe10ff8-3c8a-4c18-b3e8-f103b9cc63b6/scratchpad/phase-validity/<leaf>/{brief.md,design.md,readiness.yaml,state.yaml} for leaves refusal-no-break, closed-phase-history, phase-leave-retention, single-close-contract.
- Decisions: /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-validity/forks/phase-history.md, sections Taken and Correction 2026-10-29. This review is also the second check of that Correction, since it adds mechanisms.
- Rules for leaf files: /home/ivan/.claude/skills/chart-issues/assets/shapes.md, sections Leaf files and Preflight and validation; /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- Live source under /home/ivan/Work/infra/tamdoma/framework/.claude/.

## Task

For each leaf: disagreements only, with evidence (file and function). Look for: a criterion that cannot pass within ownership, a binding decision missing or misplaced, a consumer the design misses, a wrong claim about source, an audit refusal from shapes.md. Give the line you would write instead. No repo changes, no edits to the drafts.

Return: write to exactly /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-validity/slots/leaf-review-C.md and end your turn.
