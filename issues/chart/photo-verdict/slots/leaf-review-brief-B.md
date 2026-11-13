# Leaf review, chart photo-verdict, slot B

You are slot B, reviewing draft leaf contracts as the implementer who will have to build them. You did not see this chart before; your context is what this brief names.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges. The drafts and the framework code below are the subject of this work, so read them in full as needed.

## Drafts (read in full)

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/5bdbcdf4-275b-4b58-9782-bff7ea8e0233/scratchpad/drafts/photo-verdict/ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/5bdbcdf4-275b-4b58-9782-bff7ea8e0233/scratchpad/drafts/photo-verdict/photo-verdict-carry/brief.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/5bdbcdf4-275b-4b58-9782-bff7ea8e0233/scratchpad/drafts/photo-verdict/photo-verdict-carry/design.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/5bdbcdf4-275b-4b58-9782-bff7ea8e0233/scratchpad/drafts/photo-verdict/photo-verdict-carry/readiness.yaml
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/5bdbcdf4-275b-4b58-9782-bff7ea8e0233/scratchpad/drafts/photo-verdict/photo-verdict-carry/state.yaml

## Context you may read

- Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-verdict/CHART.md (Destination, Off route)
- Fork with proofs P1-P4: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-verdict/forks/reuse-key.md
- Binding text: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-verdict/slots/reuse-key-final-shape-4.md
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-verdict/INTAKE.md
- Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- Leaf file rules: /home/ivan/.claude/skills/chart-issues/assets/shapes.md sections "Leaf files", "readiness.yaml", "Preflight and validation"
- Framework code at /home/ivan/Work/infra/tamdoma/framework (HEAD efe7cff4b1), for example `.claude/skills/_shared/libraries/satellite-review-records.ts`, `.claude/skills/test-audit-satellite-network/scripts/{prepare-rendered-review,verify-rendered-review}.ts`, `.claude/workflow/scripts/lib/rendered-review-case.ts`, `.claude/workflow/scripts/run-unit-outcome-proof.ts`, the reviewer text in `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` and `.claude/skills/test-rendered-satellite-batch/SKILL.md`.

The binding decisions are settled; do not reopen them. Review whether the drafts carry them faithfully and can be built.

## Task

Read the drafts as the implementer. Return disagreements only, each with evidence (file and function, or the draft line), and the exact correction you propose. Look for:

1. A done-criterion that cannot be fulfilled within the leaf's ownership, rests on machinery that does not exist on main, names a test file, assertion or test count, or claims repo health outside the leaf.
2. A binding decision missing from the design, or contradicted by the brief.
3. A changed state or precondition whose consumer the design does not name (file and function), or existing code called reusable without its preconditions checked.
4. A grant or proof in readiness.yaml that does not cover what criterion 7 runs, or a bound that is unclear.
5. Anything an implementer would have to guess.

Write "no disagreement" if you find none. Do not edit the drafts or any other file except your return file.

## Return

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-verdict/slots/leaf-review-B.md, then run:

```bash
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-verdict/slots/leaf-review-B.md"
```
