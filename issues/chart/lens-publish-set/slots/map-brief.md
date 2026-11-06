# Brief: opening map for chart lens-publish-set (seat B, C or D)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-publish-set/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-publish-set/forks/signposts.md, section Taken. 1a systems lens: name the stocks (the variants folder, the staged publish set under _lens-publish/round-NNN, the remote mirrored upload, publish.json and the session round row), the flows (intendedHtmlFiles, gallery --files, stager copy plus localAssetRefs, evidence and font checks, upload with remote prune, ensure-review-link, publish.json write), and the loop the defect breaks (the publish set is derived twice, by the gallery from --files and by the stager from intendedHtmlFiles; when they disagree the mirrored upload prunes what was not staged, so the operator hand-stages and hand-writes state: a workaround that grows outside the skill). Prefer recording the publish set once, read by gallery, stager, evidence checks and publish.json, over adding a second --files to the stager. Reuse intendedHtmlFiles and localAssetRefs. Pages outside variants_dir need an explicit root and served-path contract. 3a records decide, never widen what passes (evidence and font checks cover every published page). 4a framework code, instructions, schemas and fixtures only; no client .spec; no live Lens upload without an operator grant. 7a fix at the reading layer so an existing review session works on its next round.

## Live surfaces (start here, go wider as needed)

- .claude/skills/dev-lens-connector/scripts/stage-publish-set.ts (intendedHtmlFiles, localAssetRefs, args)
- .claude/skills/dev-lens-connector/scripts/generate-gallery.ts (main, --files)
- .claude/skills/dev-lens-connector/subroutines/connectors/publish.md (Steps 1-6)
- .claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json
- check-review-evidence.ts, check-font-delivery.ts, _shared/scripts/active-set.ts, publish.json and session.json writers

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-publish-set/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-publish-set/slots/map-C.md, seat D /home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-publish-set/slots/map-D.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
