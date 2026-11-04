# Brief: opening map for chart rerun-promotion (seat B or C)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/rerun-promotion/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/rerun-promotion/forks/signposts.md, section Taken. Most relevant: 4a structured records decide (promotion.yaml, file hashes), never prose; 2a/5a no client .spec edits by leaves; removing over adding.

## Live surfaces (start here, go wider as needed)

- .claude/hooks/infrastructure/shared-promotion.ts (promoteSharedDeliverableForHandoff, ensureSharedPromotion)
- .claude/hooks/posttool/posttool-core.ts (promotion call, alreadyPromoted handling)
- .claude/workflow/orchestrator/handoff-schema.md (Shared-Owned Output section)
- .claude/workflow/orchestrator/verification.md (step 6)
- tests under .claude/hooks/tests/ touching shared promotion

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/rerun-promotion/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/rerun-promotion/slots/map-C.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
