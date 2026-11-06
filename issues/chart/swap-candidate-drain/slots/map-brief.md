# Brief: opening map for chart swap-candidate-drain (seat B, C or D)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/swap-candidate-drain/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/swap-candidate-drain/forks/signposts.md, section Taken. 1a systems lens: name the stock (dead URLs a network has withdrawn; dilutor eligibility; the citing pages' placed dilutors and dilutors.json), every flow that fills or drains it (liveness checks, predeploy swaps, rebalance swaps, assembly on swap repair), and the loop the defect breaks; prefer subtracting at the one reader and deleting a duplicate over adding a check. Signposts findings carried: dead-URL withdrawals and over-cap rebalancing both emit dilutor_refresh, so draining every replace_url over-drains healthy pools (B,C,D); groupCitingPages filters eligibility before selectSwapCandidates, and assembly on swap repair updates pages and the weave manifest but not dilutors.json (D). 3a records decide. 4a no client .spec. 7a an existing network with open ideas must repair on rerun.

## Live surfaces (start here, go wider as needed)

- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` (`selectSwapCandidates`, `groupCitingPages`, `loadSwapContext`, `pendingIdeas`, `recordSwapIdeas`)
- `rebalance-dilutors.ts`, `predeploy-dilutor-swap.ts` (callers), and where liveness failures are recorded (deploy liveness, predeploy failed_url)
- `assemble-page.ts` swap-repair path, `04-content/dilutors.json`, `weave-manifest.json` `placed_dilutor_urls`, dilutor-fit eligibility (`dilutor-eligibility.json`)
- ledger `update_cycles` and idea records

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/swap-candidate-drain/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/swap-candidate-drain/slots/map-C.md, seat D /home/ivan/Work/infra/tamdoma/framework/issues/chart/swap-candidate-drain/slots/map-D.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
