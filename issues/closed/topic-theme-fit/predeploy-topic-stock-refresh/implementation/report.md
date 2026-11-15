# Implementation report: predeploy-topic-stock-refresh

Mode: serial-solo (one unit, U1), A implemented with no workers.
Base: 25067ae595254ea1b3bd5c7bddaf7d204270800c. Committed head: a17a703e0600e419d08af7717a95f517265a1da8.
Refresh: fetched origin and rebased at start and before verify. The branch did not move (origin/main = base both times).
No grant, no model call, no credential used.

## Commits

- 4a402f6600 test: criterion tests (plan.synthesis).
- 577bd0e008 test: pool-parity stock tests read the real binding and preview output (Test-Change).
- c9d27c6c59 test: stock c4 matches the existing finished check (Test-Change).
- a17a703e06 feat: prospective arm, remedy text, docs.

## Changed files

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`: `runProspectiveBuild` runs when the plan is recorded, `--pages plan` is passed and `networkLiveStatus` is not live (D1). It splits `page_records`, `qa_topics` and `qa_questions` observations into `keep` and `append` against the frozen ids (D2). It stages candidate bytes (D3). A plain build prints the lines plus the candidate binding and writes nothing (D4). An owned build binds the judgments, runs the scratch gate, then writes the changed stock, new citations and `pools/topic-ownership.json` (D5). Citation merging is extracted from `runRecordedBuild` into `mergedCitations` with no behavior change, and is skipped when the observations carry no citations (D6). Shared helpers: `checkedPageRecords` (used by `buildFiles`), `StagedStock`/`stagedBinding`/`bindStagedOwnership` and `scratchGate` (used by the fresh build too).
- `.claude/skills/_shared/scripts/site-draws.ts`: the recorded not-live remedy names `build-pools.ts --pages plan` and `discovery/topic-ownership` (D7).
- Docs (D9): `finalize/build-pools-file.md` (planned-network route, `--pages plan` in the command), `discovery/topic-ownership.md` (pass `--pages plan` on both builds), `finalize/dilutor-fit.md`, `finalize/topic-facts.md` (judge again with `--pages plan`), `SKILL.md` (finalize row), runbook `## Rework` (route sequence). `arch-plan-satellite-network/SKILL.md` names no stock source, so it is unchanged.

## Test corrections (Test-Change commits)

- `pool-parity.test.ts` (577bd0e008): `printedBinding` parsed one line, but the binding is pretty-printed `stableJsonForHash` JSON, the same format `ownershipBindingLine` already prints. `previewPageDiffs` reset a site when the preview repeated `site <id>` in its content redo section. c1 now writes each site's editorial direction before the preview, because the preview's content forecast reads it (the same setup as `setupForecastNetwork`). Before the fix c1 failed with `DIRECTION_MISSING ... site-1/04-content/editorial-direction.json` from `forecastContent` (check-impl-stock-c1-1794614907507-2043659.log).
- `network-plan.test.ts` (c9d27c6c59): stock c4 parses the binding the same way. Its `emitted == moved briefs` and `kept > 0` content-prep assertions contradicted the existing finished check: `requestIdFor` hashes every unit of the network, so an added or dropped page re-emits finished pages. Real output: the stock c4 run re-emitted 12 site-2 pages whose briefs did not change, and base walk c4 logs `re-emitted finished pages = 18` (check-walk-c4-baseline-1794615094085-2165325.log). c4 now asserts every moved brief emits and the emit list equals the forecast, and logs the re-emit count as walk c4 does. Its build-freshness assertions are kept: the site-1 build is refused naming `sitemap`, and the site-2 build inputs are unchanged with its build accepted.

## Criterion proofs (head a17a703e06 unless noted)

| Criterion | Test | Command | Result |
|---|---|---|---|
| C1 | `stock c1:` | `bun test --timeout 300000 ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` (whole file) | 23 pass, check-regress-pool-parity-1794615200487-2217344.log |
| C2 | `stock c2:` | same run | pass |
| C3 | both `stock c3:` | same run | pass |
| C5 | `stock c5:` | same run | pass |
| C4 | `stock c4:` | `bun test --timeout 600000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'replan'` | 27 pass, check-regress-replan-1794615262554-2226040.log (stock c4 alone: check-impl-stock-c4-1794615132658-2179576.log). Wall time about 48 s. |
| Remedy (What bullet 4) | `... planned-network research invocation` | `bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/topic-ownership-plan.test.ts` (whole file) | 9 pass, check-regress-topic-ownership-plan-1794615205111-2219972.log |

Other regressions: build-pools, topic-ownership (three files), dilutor-fit and topic-facts tests: 71 pass (check-regress-discover-tests-1794615214008-2224452.log).

`akrogon verify` on a17a703e06: `verify leaf a17a703e0600e419d08af7717a95f517265a1da8: green` (wall time 27 s).

## Condition reds (deviation in plan.md: new code, so the reds are shown here)

Each break was a temporary edit to build-pools.ts, reverted with `git checkout` before the next.
- C1, non-topic files untouched: the owned build also rewrote `pools/name-topics.json`. Result: `non-topic pool files stay byte-identical` red (check-cond-c1-break-1794615277205-2249776.log).
- C2, existing value kept: a later observation's title and subject overwrote the frozen record. Result: `a conflicting addition leaves the candidate stock unchanged` red (check-cond-c2-overwrite-break-1794615290104-2258318.log). A second break that ignored the frozen ids turned c2 red with a duplicate-slug refusal (check-cond-c2-break-1794615278126-2250962.log).
- C3, live split: the planning-time break `if (recorded && false)` (check-stock-c3-break-1794614465052-1876606.log).
- C5, write only after the gate: the changed stock was written before the scratch gate. Result: `every pool file, citations and the ownership record stay byte-identical` red (check-cond-c5-break-1794615279082-2252093.log).

## Known limitations

- L1 (C4, for review): content prep keeps no finished page after a fitted replan that adds or drops any page, because finished outcomes are keyed by the network-wide request id. This is base behavior, owned by content prep and the closed replan-walk leaf, not by this diff. The "keep" half of C4 is shown at build freshness (the site-2 build stays accepted) and by the forecast matching the run, not by finished content pages staying finished.
- L2: the replan preview needs each changed site's `04-content/editorial-direction.json` (written during content prep). A planned network paused before content prep would stop at the preview with `DIRECTION_MISSING` until direction exists. This is preview behavior, outside this leaf's owned surfaces.
- R1 held: the scratch gate on a recorded network needed only the files the fresh-build gate already copies, plus the whole frozen `pools/` tree.
