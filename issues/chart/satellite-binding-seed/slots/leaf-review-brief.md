# Leaf review brief (implementer view)

Reading rule: read process text by named section only, batch independent reads with bounded output, re-read only changed or lost content; the full source stays allowed when the source is the subject of the work (the drafts and the code they name are). Reads name sections, never line ranges. Process text you may need: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` sections `## Leaf files` and `## Preflight and validation`, and `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Context: the chart's settled picks are in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-binding-seed/CHART.md` and `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-binding-seed/forks/`. Do not reopen a taken pick; report only where a draft is wrong, unfulfillable, outside its ownership, contradicts a pick, or misses a binding decision or consumer.

Drafts to review (do not edit them):
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/417fa4a5-0911-4d0d-86eb-6894b207e7e1/scratchpad/draft/satellite-binding-seed/ISSUE.md`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/417fa4a5-0911-4d0d-86eb-6894b207e7e1/scratchpad/draft/satellite-binding-seed/audit-ledger-seed/` (brief.md, design.md, readiness.yaml, state.yaml)
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/417fa4a5-0911-4d0d-86eb-6894b207e7e1/scratchpad/draft/satellite-binding-seed/update-cycle-seed/`

For each leaf, read it as the implementer: can each done-criterion be met within the owned surfaces on main `3eb24abf6`? Is any code claim wrong (check the cited functions)? Is a needed consumer or kept failure missing? Should the two leaves be ordered (an actual dependency only)? Return disagreements only, each with the draft line, your correction and evidence (path and function, tier). Write "No disagreement." for a leaf you accept. Under 80 lines.

Return path:
- seat B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-binding-seed/slots/leaf-review-B.md`
- seat C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-binding-seed/slots/leaf-review-C.md`

End your turn when the file is written.
