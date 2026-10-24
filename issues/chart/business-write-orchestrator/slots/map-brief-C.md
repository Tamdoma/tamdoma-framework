# Opening map brief: business-write-orchestrator, slot C

You are consultant slot C for the chart door (slot A) of chart /home/ivan/Work/infra/tamdoma/framework/issues/chart/business-write-orchestrator. Work blind: do not read any other slot's map file under that chart's slots/ folder.

## Task

Write an independent territory map for this chart's destination (a business record a later blueprint phase requires can be added after operator approval, without bypassing the business-write hook or re-approving earlier phases; GitHub #333). Cover:
1. The material forks: each decision that changes the outcome, with the options and what each could break or invite later, not only now. Include at least: where the fix lives (prevent the gap at info-gathering, add a sanctioned late write lane, a non-resetting return to info-gathering, or softening the downstream requirement), who writes the record and how the operator approval is expressed, and how the fix reaches the consumer run that is stuck right now.
2. Questions an experienced practitioner would ask (workflow phase gates, late-discovered required inputs, approval provenance).
3. Pitfalls over the work's lifetime and what removes each (a part of an option, a probe before handoff, a done-criterion, or an operator step).
4. Your recommended split into leaves (an independently checkable outcome per leaf) and any real dependency between them.
5. Evidence per claim with tier (operator, practitioner, better-than-training, model-knowledge), source path plus function or section, or URL, and date read.

Keep it compact. This repository's mechanism claims cite the inspected file and function.

## Inputs

- Intake (operator words and GitHub report #333, verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/business-write-orchestrator/INTAKE.md
- Live surface (destination repo framework, root /home/ivan/Work/infra/tamdoma/framework):
  - .claude/hooks/validation/business-write-gate.ts (decideBusinessWrite, resolveBusinessPhasePermission, the declared-business-output branch) and its caller .claude/hooks/validation/validate-orchestrator-work.ts
  - .claude/hooks/infrastructure/hook-state-tracking.ts (matchDeclaredBusinessOutput and the declared-output window it reads) and .claude/workflow/skill-dependencies.yaml (existing produces entries under /.spec/shared/business/, for example write-research-voc, legal/privacy-context.yaml)
  - .claude/workflow/scripts/enter-blueprint.ts (the --at refusal and progression reset)
  - .claude/skills/write-content/SKILL.md (MISSING_BUSINESS_DATA), .claude/skills/write-content/subroutines/prep/extract-unit-specs.md (team and PRODUCT_RECORD_MISSING), .claude/skills/write-content/kit/contracts.md
  - the info-gathering phase of the ecommerce-website blueprint under .claude/workspaces/website/ and whatever skill it runs to collect team and product records
- Prior decisions that bind unless the chart reopens them (read their Taken sections):
  - /home/ivan/Work/infra/tamdoma/framework/issues/chart/business-write-grant/forks/grant.md and forks/owners.md (#109: no operator grant, writes only in info-gathering, every other phase denies; generated artifacts left the business root)
  - /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/CHART.md (#179: the analytics business file was resolved by collecting it at info-gathering)
- Existing locks: none on this chart. Leaves edit only TypeScript (never .js) and skill/workflow text, and never paths under issues/.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the hook and script sources above are the subject here). Name sections, never line ranges, when you read process text.

## Return

Write your map to exactly this path, and nothing else: /home/ivan/Work/infra/tamdoma/framework/issues/chart/business-write-orchestrator/slots/map-C.md
Do not edit any other file.
