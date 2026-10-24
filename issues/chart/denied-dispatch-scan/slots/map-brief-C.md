# Opening map brief: denied-dispatch-scan, slot C

You are consultant slot C for the chart door (slot A) of chart /home/ivan/Work/infra/tamdoma/framework/issues/chart/denied-dispatch-scan. Work blind: do not read any other slot's map file under that chart's slots/ folder.

## Task

Write an independent territory map for this chart's destination. Cover:
1. The material forks: each decision that changes the outcome, with the options and what each could break or invite later, not only now.
2. Questions an experienced practitioner would ask (Claude Code hook timeout semantics, transcript JSONL scanning, state reconcile design).
3. Pitfalls over the work's lifetime and what removes each (a part of an option, a probe before handoff, a done-criterion, or an operator step).
4. Your recommended split into leaves (an independently checkable outcome per leaf) and any real dependency between them.
5. Evidence per claim with tier (operator, practitioner, better-than-training, model-knowledge), source path:line or URL, and date read.

Keep it compact. This repository's mechanism claims cite the inspected file and function, and Claude Code behavior claims cite the Claude Code documentation you read (for example https://code.claude.com/docs/en/hooks) or say that you could not find it.

## Inputs

- Intake (operator words and the GitHub report #337, verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/denied-dispatch-scan/INTAKE.md
- Live surface: /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/infrastructure/hook-state-tracking.ts (functions transcriptLines, deniedToolUseKind, callingTranscriptPath, reconcileDeniedDispatchesInState, reconcileDeniedDispatches and their callers), /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/pretool/pretool-skill.ts, /home/ivan/Work/infra/tamdoma/framework/.claude/settings.json (pretool-skill hook timeout)
- Existing locks: none on this chart. Destination repo is framework (/home/ivan/Work/infra/tamdoma/framework); leaves edit only TypeScript under .claude/hooks, never .js, and never paths under issues/.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the hook source files above are the subject here). Name sections, never line ranges, when you read process text.

## Return

Write your map to exactly this path, and nothing else: /home/ivan/Work/infra/tamdoma/framework/issues/chart/denied-dispatch-scan/slots/map-C.md
Do not edit any other file.
