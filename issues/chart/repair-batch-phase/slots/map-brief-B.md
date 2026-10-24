# Opening map brief: repair-batch-phase (slot B)

You are consultant slot B for the chart door (slot A). Work blind: do not read other slots' files under this chart's slots/ folder.

## Task

Produce an independent territory map for this chart, proportional to the work:
- the material forks (decisions that change the outcome), each with its options and what each option could break or invite later, not only now;
- questions an experienced practitioner would ask;
- pitfalls over the work's lifetime and what removes each;
- your own pick per fork with reason and cost, rejected options with reasons, evidence with tier (operator, practitioner, better-than-training = inspected code/docs, model-knowledge), source path:line or URL, and date;
- any question you would ask that is not obvious from the intake.

First confirm or refute the reporter's suspected cause against the live code (it is unverified intake). Also check what happens after the guard: whether posttool attribution, phase-actor resolution and advance-phase.ts --gate-handoff accept a repairs_with batch completion, so the fix does not just move the refusal one step later. Cite inspected code as path:line. Do not edit any file except your return file.

## Inputs

- Intake (verbatim report #317 + operator notes): /home/ivan/Work/infra/tamdoma/framework/issues/chart/repair-batch-phase/INTAKE.md
- Destination: /home/ivan/Work/infra/tamdoma/framework/issues/chart/repair-batch-phase/CHART.md section "Destination"
- Live surfaces (repo root /home/ivan/Work/infra/tamdoma/framework):
  - .claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts (skillPhaseDeclarationError)
  - .claude/hooks/validation/validate-phase-sequence.ts (resolveNamedPhase, phase-skill-mismatch)
  - .claude/hooks/validation/validate-handoff-schema.ts (repairs_with acceptance)
  - .claude/hooks/infrastructure/phase-actor.ts (repairs_with field)
  - .claude/workflow/orchestrator/parallel.md section "Repair Lane"
  - .claude/skills/_shared/scripts/batch-lane.ts (repair subcommand)
  - .claude/workflow/scripts/advance-phase.ts (--gate-handoff)
  - every other reader of repairs_with in .claude/ (grep it)
  - git history around commit 969d8c8de (slot-pool-dispatch) and any closed leaf under issues/closed/ touching repairs_with
- Existing locks: none.
- Leaf contract rules you may consult: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the live surfaces above are the subject). Reads name sections, never line ranges, for process text.

## Return

Write your map to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/repair-batch-phase/slots/map-B.md
