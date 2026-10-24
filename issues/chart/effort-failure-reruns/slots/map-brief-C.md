# Opening map brief: effort-failure-reruns (slot C)

You are consultant slot C for the chart door (slot A). Work blind: do not read other slots' files under this chart's slots/ folder.

## Task

Produce an independent territory map for this chart, proportional to the work:
- the material forks (decisions that change the outcome), each with its options and what each option could break or invite later, not only now;
- questions an experienced practitioner would ask;
- pitfalls over the work's lifetime and what removes each;
- your own pick per fork with reason and cost, rejected options with reasons, evidence with tier (operator, practitioner, better-than-training = inspected code/docs, model-knowledge), source path:line or URL, and date;
- any question you would ask that is not obvious from the intake.

First confirm or refute the reporter's suspected cause against the live code (it is unverified intake). Also check what happens after admission: whether the admitted rerun's verified completion actually clears its entry (compare the admission matcher with the clearing matcher), and whether advance-phase then closes, so the fix does not move the refusal one step later. Cite inspected code as path:line. Do not edit any file except your return file.

## Inputs

- Intake (verbatim report #324 + operator notes): /home/ivan/Work/infra/tamdoma/framework/issues/chart/effort-failure-reruns/INTAKE.md
- Destination: /home/ivan/Work/infra/tamdoma/framework/issues/chart/effort-failure-reruns/CHART.md section "Destination"
- Live surfaces (repo root /home/ivan/Work/infra/tamdoma/framework):
  - .claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts (effort-failure block, isEffortFailureRerun)
  - .claude/hooks/posttool/skill-completion.ts (recordEffortEvidence, clearMatchingEffortFailures, effortFailureRerunMatch)
  - .claude/hooks/pretool/pretool-skill.ts (inline mismatch write)
  - .claude/hooks/infrastructure/hook-state-tracking.ts (setEffortFailure, clearEffortFailure)
  - .claude/hooks/scripts/effort-evidence-reconcile.ts
  - .claude/workflow/scripts/advance-phase.ts (pendingRefusals)
  - .claude/hooks/tests/effort-failures.test.ts
  - original design: issues/closed/opus-effort-tiers/effort-dispatch-guard/design.md
- Existing locks: none.
- Leaf contract rules you may consult: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the live surfaces above are the subject). Reads name sections, never line ranges, for process text.

## Return

Write your map to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/effort-failure-reruns/slots/map-C.md
