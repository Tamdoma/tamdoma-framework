# Brief: opening map for chart claim-gate-scope (seat B, C or D)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/claim-gate-scope/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/claim-gate-scope/forks/signposts.md, section Taken. 1a systems lens: name the stocks (the dossier number set; the page proper-noun allowlist; the page link-target multiset) and the flows that build and read them (prepare-briefs, assemble-page, verify-network, check-review-edit), the loop the defect breaks (gates too broad or too narrow push writers into Source lines and vague names, which the operator then rejects), and any duplicate rule to delete; prefer one builder read everywhere over a new lane. Signposts findings carried: #554 and #559 are separate mechanisms with separate forks (B); no blanket heading exemption, a figure in a heading is still a claim (B); buildPageProperNounAllowlist already takes extra names and the brief drops the dilutor source field (B,C,D); assemble-page already masks headings and allowlisted nouns elsewhere (D). 3a records decide, never widen what passes beyond the real claim. 4a no client .spec. 7a already-written briefs and bodies must pass on rerun without re-running prepare-briefs where a reader fix exists.

## Live surfaces (start here, go wider as needed)

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`assertClaimBindings`, `dossierNumberSet`, `claimSentences`, number coverage, the shared `Source:` handling, `assertKnownProperNouns`, `buildPageProperNounAllowlist`, `extractPageSubjectEntities`)
- `prepare-briefs.ts` (site inputs and `briefJson`: `proper_noun_allowlist`, `dilutors`), `assemble-page.ts` (`assemble`, heading masking, `unknownProperNoun`), `verify-network.ts` (`verifyPage`)
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (`satelliteBody`, `link_targets`, `comparePage`), `assertPageLinks`
- writer instructions that tell writers how to credit figures (page-kind templates, display-copy, cross-site-copy rule)

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/claim-gate-scope/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/claim-gate-scope/slots/map-C.md, seat D /home/ivan/Work/infra/tamdoma/framework/issues/chart/claim-gate-scope/slots/map-D.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
