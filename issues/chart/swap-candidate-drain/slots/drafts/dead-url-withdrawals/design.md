# Design: dead-url-withdrawals

## Binding decisions, verbatim

From issues/chart/swap-candidate-drain/forks/withdrawn-urls.md, Taken:

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. The ledger holds one network-level list of withdrawn dilutor URLs (url, time, cycle). `predeploy-dilutor-swap` appends its `failed_url` in the locked ledger write before candidate selection, so the record survives an exhausted or no-idea run. It is the only writer. A withdrawal is permanent for the network. Which liveness outcomes justify running predeploy stays the operator's existing choice. Reason: signpost 1a (one stock, one writer) and 3a (a record decides, not an inference). Rejected 1b (copies the mark per idea and cannot record a run with no idea), 1c (misclassifies both ways, B and C), 1d (over-drains healthy rebalance pools). D conceded the primary stock.
- 2a. `loadSwapContext` removes withdrawn URLs from `eligibleByKey` once, so `groupCitingPages` and `selectSwapCandidates` in both openers see one effective eligibility. The frozen fit file is unchanged. The redundant post-selection `admitDilutorUrls` loops in both callers are deleted. Reason: 1a (subtract at the one reader, delete the duplicate). Rejected 2b (grouping already happened on the dead URL).
- 3a. On any opener run, a pending `dilutor_refresh` idea whose `candidate_urls` holds a withdrawn URL no longer counts as covering its slugs or reserving its candidates, and is rewritten in the same locked write with the drained list. Its old choice files are invalidated through `isValidChoiceFile`. An idea drained to no candidates halts with the existing exhaustion error, naming the withdrawn URLs it lost. A page whose body links a withdrawn URL is covered by a repair idea for that URL: `predeploy-dilutor-swap` already discovers citing pages from bodies. Legacy networks record their known dead URLs by rerunning `predeploy-dilutor-swap <network> <url>`, an existing command, so 7a holds with no new command. Reason: 7a and 1a. Rejected 3b (B,C): it changes the group-member contract and invents links. Standing dissent (D): a partially assembled idea can be marked applied while its pages link the withdrawn previous choice. Answer recorded: those pages link a withdrawn URL, so the predeploy rerun for that URL covers them. Accepted cost: the operator must name each legacy dead URL once.
- Unchanged: `dilutors.json` keeps its single writer (`applyDilutorResolutions`, B,C). The rebalance opener's per-site reuse under `maySiteTakeUrl` is unchanged. D's per-site shed drain is rejected because it over-drains healthy cap moves (C).

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md), A's, 2026-11-05, restating 1a, 2a and 3a with no new mechanism. (A's brief named chart 1's deploy surfaces for Part 1 by mistake. C and D checked the right surfaces, and no seat is dropped.)
- 1a record and write: each withdrawn URL has one entry (`url`, `withdrawn_at`, `cycle_id` or null), deduplicated by url, and recording it creates no cycle. `predeploy-dilutor-swap` appends it in its own locked ledger write as the first step of `main`, before `loadSwapContext`. The same run's subtraction therefore includes it, and the record survives every later halt. The existing expectation that an exhausted predeploy halt leaves the ledger byte-identical changes to "only the withdrawal entry is added" (B F6, C P1-1, D 3).
- 2a: `loadSwapContext` keeps the raw bound URL set from the eligibility file for the `PREDEPLOY_URL_NOT_BOUND` check, so a rerun for an already withdrawn URL does not false-halt. It subtracts withdrawn URLs from `eligibleByKey` once and keeps what it removed per page for the exhaustion detail (D 1).
- 3a reconciliation: a pending idea whose `candidate_urls` holds a withdrawn URL is rewritten in place with those URLs removed. It keeps covering its slugs and reserving its remaining candidates while any remain. An opener run that finds taint performs the locked write even when it plans no new idea (C P1-2, P1-3, D 2). An idea drained to an empty list is persisted empty and stops covering, and the same run plans fresh ideas for its slugs on effective eligibility. If none can be planned, the halt is raised after the write with the running caller's existing exhaustion code (`PREDEPLOY_NO_CANDIDATES` or `REBALANCE_NO_CANDIDATES`), naming the withdrawn URLs lost. Choices made against the old lists stay invalid (B F7, C P2-2). `update-cycle.ts` gains the candidate-rewrite and withdrawal-append helpers (C P1-3).
- 3a page coverage is scoped: after `predeploy-dilutor-swap <network> <url>` succeeds, every never-deployed page citing that URL is covered by a repair idea. Rebalance makes no such coverage, and deployed-site exclusions are unchanged (B F8, C P2-1).
- Unchanged writers: the existing verification and finalization synchronization of `dilutors.json` stays, and assembly gains no writer (B F9).

Signposts carried (issues/chart/swap-candidate-drain/forks/signposts.md, Taken): 1a one stock and one writer, subtract at the one reader, delete duplicates; 3a records decide; 4a framework code, schemas and fixtures only, no client `.spec`; 7a an existing network repairs on rerun.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: the bug is shown failing on the base first (B reproduced the grouping case locally); proofs run the real openers on framework fixtures; no external operation and no liveness probe.

## Leaf architecture

Owned surfaces:
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` (`loadSwapContext`, `pendingIdeas`, `coveredCitingSlugs`, `recordSwapIdeas`, the exhaustion error detail);
- `predeploy-dilutor-swap.ts` (the withdrawal write before selection) and `rebalance-dilutors.ts` (the deleted post-selection loop), plus the predeploy caller's own loop;
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` and `scripts/satellite-ledger.ts` (`NetworkLedger`, `assertLedgerSchemaValid`) for the withdrawal list; `lib/update-cycle.ts` for the withdrawal-append and candidate-rewrite helpers;
- the runbook and skill text describing `predeploy_dilutor_swap`, which gains the legacy rerun step;
- the existing opener tests and fixtures where proof cases land, chosen by the plan.

Consumers of the changed state: every ledger reader and validator (the new field must validate); `update-units.ts` `isValidChoiceFile` (invalidates old choices); `verify-network.ts` `applyDilutorResolutions` and `finalize-network.ts` (unchanged `dilutors.json` synchronization); the content-review swap lane that assembles chosen URLs.

Exclusions: dilutor-fit and the eligibility file; `resolveDilutorEntry` and `updateFindings` predicates; liveness probes; initial network placement; client networks.

Open for the plan: the ledger field's exact name.
