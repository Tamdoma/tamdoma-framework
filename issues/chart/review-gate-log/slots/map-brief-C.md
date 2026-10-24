# Opening map brief: review-gate-log (slot C)

You are consultant slot C for the chart door (slot A). Work blind: do not read other slots' files under this chart's slots/ folder.

## Task

Produce an independent territory map for this chart, proportional to the work:
- the material forks (decisions that change the outcome), each with its options and what each option could break or invite later, not only now;
- questions an experienced practitioner would ask;
- pitfalls over the work's lifetime and what removes each;
- your own pick per fork with reason and cost, rejected options with reasons, evidence with tier (operator, practitioner, better-than-training = inspected code/docs, model-knowledge), source path:line or URL, and date;
- any question you would ask that is not obvious from the intake.

Cite inspected code as path:line. Do not edit any file except your return file.

## Inputs

- Intake (verbatim report + door triage): /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-gate-log/INTAKE.md
- Destination: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-gate-log/CHART.md section "Destination"
- Live surfaces (repo root /home/ivan/Work/infra/tamdoma/framework):
  - .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts (gate log write after runPerNetwork)
  - .claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md
  - .claude/skills/test-audit-satellite-network/scripts/audit-core.ts (other routes writing JSON logs to outputs.log_path)
  - .claude/hooks/infrastructure/log-facts.ts (parseLogFacts, convertJsonLog, checkContext, renderLogFactsContract)
  - .claude/hooks/posttool/skill-completion.ts (LOG_FACTS_UNRESOLVED)
  - .claude/workflow/scripts/advance-phase.ts (recordSuperseded, gate acceptance)
  - .claude/skills/_shared/scripts/batch-lane.ts (repair)
  - .claude/skills/write-satellite-content/scripts/verify-network.ts (a gate script that writes facts frontmatter)
- Existing locks: none.
- Leaf contract rules you may consult: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the live surfaces above are the subject). Reads name sections, never line ranges, for process text.

## Return

Write your map to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-gate-log/slots/map-C.md
