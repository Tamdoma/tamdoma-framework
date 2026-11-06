# Brief: opening map for chart attempt-outcome-record (seat B, C or D)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/attempt-outcome-record/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/attempt-outcome-record/forks/signposts.md, section Taken. 1a systems lens: name the stocks (the dispatch record in .hook-state.json with completion_outcome and failure_evidence, the triage hard-break record), the flows (completion hook writes outcome and evidence, recheck-completion re-judges and sets completion_outcome, residue-triage hardBreakReplaced and attemptEvidenceClear read evidence, advance-phase close reads triage), and the loop the defect breaks (one attempt's outcome is held in two fields that recheck updates unevenly; the replacement test reads the stale one, so a passed attempt never replaces the hard break and execution-failure breaks are never acceptable: a permanent block whose only exits are hand-editing state or a needless re-dispatch). Prefer one outcome field read by every reader over clearing text in a second place; delete the second derivation, never add a parallel check. Note the earlier chart halt-prose-match fork 3a (issues/chart/halt-prose-match/forks/halt-signal.md Taken) chose not to clear stored failure_evidence by wording; reconcile with it. 3a records decide, never widen what passes: a genuinely failed or unrechecked attempt must still block. 4a framework code and fixtures only, no client .spec. 7a an existing stuck record repairs on rerun of the existing commands.

## Live surfaces (start here, go wider as needed)

- .claude/hooks/scripts/recheck-completion.ts (where it writes completion_outcome)
- .claude/hooks/infrastructure/residue-triage.ts (hardBreakReplaced, attemptEvidenceClear)
- .claude/workflow/scripts/advance-phase.ts (triage loop near the close refusal)
- .claude/hooks/posttool/skill-completion.ts and hook-state-tracking.ts finalizeDispatch (who writes failure_evidence)
- dispatch record type and its other readers

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/attempt-outcome-record/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/attempt-outcome-record/slots/map-C.md, seat D /home/ivan/Work/infra/tamdoma/framework/issues/chart/attempt-outcome-record/slots/map-D.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
