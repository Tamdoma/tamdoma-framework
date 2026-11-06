# Brief: opening map for chart dossier-row-repeat (seat B, C or D)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/dossier-row-repeat/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/dossier-row-repeat/forks/signposts.md, section Taken. 1a systems lens: name the stocks (the provider dossier and the network ranking shared by sites, the ranked windows assigned per page, the written page bodies, the exemption set exemptNorms), the flows (rawPageSentences collects every inline token in a paragraph, list items included; repeatFindings flags any normalized form on two sites; repair rounds rewrite rows; VERIFY_COPY_BOUND ends the cycle), and the loop the defect breaks (shared factual data is counted as authored prose, so the balancing repair loop cannot converge: writers contort rows to dodge the check, the next round flags the new form, and bounded rounds are spent: a goal-seeking loop with an unreachable goal). Prefer one definition of what is data versus authored copy, read by the repeat check, over a new exemption list or a length floor; delete a second derivation if the dossier names are already known to verify. 3a records decide, never widen what passes: authored sentences around the list, and an authored sentence that merely contains a provider name, must still be checked. Related: chart ranked-opening-run (#558) leaf ranked-window-assignment (issues/open/ranked-opening-run) is in implement and changes how windows overlap; say whether this chart depends on it. 4a framework code and fixtures only, no client .spec. 7a an existing network passes on its next verify run.

## Live surfaces (start here, go wider as needed)

- .claude/skills/write-satellite-content/scripts/verify-network.ts (rawPageSentences, repeatFindings, exemptNorms)
- .claude/skills/_shared/libraries/sentence-normalize (normalizeSentence)
- where verify already reads the provider dossier or ranked rows (providers.json, ranked windows), and how assembly renders a ranked row
- issues/open/ranked-opening-run/ranked-window-assignment (design.md) and closed #428 (list markers, decimals, domains on the same floor)

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/dossier-row-repeat/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/dossier-row-repeat/slots/map-C.md, seat D /home/ivan/Work/infra/tamdoma/framework/issues/chart/dossier-row-repeat/slots/map-D.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
