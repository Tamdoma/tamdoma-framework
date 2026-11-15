# Plan: predeploy-topic-stock-refresh

Worktree: /home/ivan/.akrogon/worktrees/framework/predeploy-topic-stock-refresh, base 25067ae595.
Run shape: serial-solo (one unit, U1). Slot A implements it itself.
Credentials: none. `akrogon status` shows no `Missing:` lines and the design names no variable. No grant is used, no model call runs.

## Decisions

- D1. The prospective arm runs in `build-pools.ts main` when the plan is recorded (`isPlanRecorded`), `--pages plan` is passed and `networkLiveStatus(networkId, config, ledger, dirname(outputDir))` is not live. A live network, or the default `--pages recorded`, keeps today's `runRecordedBuild` / `runRecordedCheck` unchanged. The split never reads a missing ownership file as "off" (B7).
- D2. The arm merges only `page_records`, `qa_topics` and `qa_questions` from `pool-observations.json`. `name_topics`, `slug_pools`, `neighborhoods` and `qa_geo_scopes` are ignored and their pool files stay byte-identical. Identity: page record by slug (case-insensitive, also against existing `record_id`), QA topic by value, question by slug. An observation entry whose id already exists is skipped and the existing value kept. New entries append in observation order. Each addition is validated as `buildFiles` validates entries (`assertValidPageRecord`, page kind, route_key, title and slug uniqueness, group minimums over the merged set). `checkPoolFile` and the smell check run on the changed files only.
- D3. Candidate bytes per stock file: the on-disk bytes when it has no additions, else `stableJsonForHash(merged)`. The candidate binding is sha256 of those bytes, so it equals `frozenStockBinding` after the write.
- D4. A plain prospective build (no `--ownership`) writes nothing. It prints one `append <file> <id>` or `keep <file> <id>` line per observation entry it considered, then `ownership binding: <JSON>` for the candidate stock. The judge reads the frozen pools plus the appended entries and writes `topic-ownership-judgments.json`.
- D5. An owned prospective build (`--ownership`) binds the judgments to the candidate stock (`bindTopicOwnership`), copies the candidate stock, `providers.json` and each site's `01-persona/persona.json` and `03-ia/sitemap.json` into a scratch root, and runs `parityGate({mode:'build', pages:'plan', ...})` there. Only after the gate passes does it write the changed stock files, `citations.json` (when D6 applies) and `pools/topic-ownership.json`. A failing draw exits `POOL_DRAWS_FAILED` through `drawReport` (`<site>: <CODE> ... page_kind <k> need <n> have <n>`) with nothing written (C).
- D6. Citations in the prospective arm reuse `runRecordedBuild`'s citation merge through one shared helper, extracted from it with no behavior change. When the observations carry no citations, `citations.json` is neither read nor written. The forecast fixture's `citations.json` is not frozen-schema-valid, so reading it would refuse c4.
- D7. The recorded not-live remedy in `_shared/scripts/site-draws.ts` (line ~794) names the planned-network invocation: it contains `build-pools.ts --pages plan` and `discovery/topic-ownership` and no longer names `predeploy-topic-stock-refresh`.
- D8. Open-for-plan answer (fixture source): the recorded never-deployed plan is generated in-test from the main test network. `stagePlannedNetwork` in `pool-parity.test.ts` runs the real `build-pools.ts`, `runInit`, `writeBoundOwnership`, `writeAllEligible` and `runPlan`. This meets the replan preconditions: recorded ledger, no 09-deploy, no `deploy_pending.json`. Criterion 4 reuses `network-plan.test.ts` `setupForecastNetwork` and the replan-walk machinery as the design asks, with the config copied to `controlRoot/satellite-network-config.json` so `build-pools.ts` finds the ledger.
- D9. Docs name the route once each (see checklist). The planned-network sequence is: plain build `--pages plan` (prints binding), judge, owned build `--pages plan --ownership`, dilutor fit and topic facts with `--pages plan`, `network-plan.ts --preview`, replan walk from network-plan.

Design vs brief note: none conflict. The brief's "freeze `pools/topic-ownership.json`" is the design's owned build (D5).

## Read first

- docs/reference-index.md, learnings/LESSONS.md (bun install is needed in a fresh worktree, satellite fixture spine README).
- .claude/skills/arch-discover-providers/scripts/build-pools.ts (`main`, `runRecordedBuild`, `runRecordedCheck`, `buildFiles`, `bindStagedOwnership`, `parityGate`, `drawReport`, `ownershipBindingLine`).
- .claude/skills/_shared/scripts/site-draws.ts (`isPlanRecorded`, `drawSeedHash`, `previewSiteDraws`, remedy text ~794).
- .claude/skills/arch-discover-providers/scripts/lib/topic-ownership.ts (`bindTopicOwnership`, `frozenStockBinding`, `loadBoundOwnership`, `TopicOwnershipStop`).
- .claude/workspaces/seo/satellite-network/lib/deployed-set.ts (`networkLiveStatus`, `DEPLOY_PENDING_PATH`).
- .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts (`runPlan`, `--preview`, `poolHashes`).
- Tests: arch-discover-providers/test/pool-parity.test.ts (`predeploy topic stock refresh` block), test/ownership-helpers.ts, test/fit-helpers.ts, arch-plan-satellite-network/test/network-plan.test.ts (`replan walk`), topic-ownership-plan.test.ts.

## Interfaces

- CLI: `build-pools.ts --network-config <cfg> --output-dir <00-network/pools-parent> --pages plan [--ownership <judgments>]`. No new flag.
- stdout (plain prospective): `append <file> <id>` / `keep <file> <id>` lines, then `ownership binding: <JSON>`.
- Refusals: `POOL_DRAWS_FAILED` (D5), existing `TOPIC_OWNERSHIP_INVALID` / `TOPIC_OWNERSHIP_STALE` from the binder, existing addition validation codes from `buildFiles`.
- Live arm: `TOPIC_OWNERSHIP_INVALID` for `--ownership` on a recorded live network stays as today.

## Units and waves

Wave 1: U1 (serial-solo).
- U1 owns: .claude/skills/arch-discover-providers/scripts/build-pools.ts, .claude/skills/_shared/scripts/site-draws.ts (remedy line only), the docs below. Shared test resource: none (all fixtures are generated in temp dirs). Prerequisites: none. Tests are committed before U1 starts.

## Doc checklist

- arch-discover-providers/subroutines/finalize/build-pools-file.md: the recorded not-live `--pages plan` route (append, keep, refusal, write only after the gate).
- arch-discover-providers/subroutines/discovery/topic-ownership.md: a planned network passes `--pages plan` on both the plain and owned builds.
- arch-discover-providers/subroutines/finalize/dilutor-fit.md and finalize/topic-facts.md: judge again with `--pages plan` after a prospective refresh.
- arch-discover-providers/SKILL.md: one line naming the planned-network route next to the citations-only recorded route.
- .claude/workspaces/seo/satellite-network/runbook.md `## Rework`: the planned-network sequence (D9) ending at the replan preview and walk.
- arch-plan-satellite-network/SKILL.md: only if its replan text names where new stock comes from; otherwise unaffected.

## Criteria and observations

Logs are under the leaf `implementation/` folder. All runs are seconds unless noted. Rerun trigger for every row: a change to build-pools.ts, site-draws.ts, topic-ownership.ts, deployed-set, network-plan.ts or the tests' helpers. No model or outside stage runs: judgments are hand-written and labelled in the test (`themedRows`, `writeAllEligible`).

### C1. Prospective research then replan on a never-deployed plan

- Test: pool-parity.test.ts `stock c1: prospective research then the predeploy replan ...`.
- Command: `akrogon run-check --name stock-c1 -- bun test --timeout 300000 ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts -t 'stock c1:'`
- Boundary: real `build-pools.ts main` and real `runPlan` (`--preview` then write) on a generated recorded plan.
- Before: frozen stock with no themed records, plan recorded, no ownership for additions. After: themed records appended, ownership frozen, preview `site <id>` blocks equal the written plan diff, each site's topic pages come from its owned rows only, config bytes and hash, seeds and domains equal, non-topic pool files byte-equal, existing ids keep order.
- Failure caught: research adds no stock to a planned network (today), a replan that edits config, or a draw that ignores ownership.
- Red: exit 1, "the plain prospective build prints the binding, got: citations.json unchanged: no new citations" (check-stock-c1-1794614453937-1873659.log).
- Conditions: config unchanged (D1, D5 never write the config; case: c1 config byte and hash asserts). Non-topic files untouched (D2; case: c1 `nonTopicPoolBytes`). Existing ids keep order (D2; case: c1 `stockIds` prefix assert).

### C2. Repeat run identical, existing value kept

- Test: `stock c2: a repeat prospective run gives byte-identical ...`. Command: same file, `-t 'stock c2:'`, label stock-c2.
- Before/after: second plain and owned run gives byte-identical pool and ownership files. An observation reusing an existing slug with a different title leaves the stored record unchanged and is reported `keep`.
- Failure caught: non-deterministic merge or an overwrite of an existing id.
- Red: same binding error (check-stock-c2-1794614454874-1873777.log).
- Condition: existing value never overwritten (D2 identity rule; case: c2 different-value addition).

### C3. Live network stays citations-only

- Tests: the two `stock c3:` cases (completed 09-deploy ledger entry, and `site-2/09-deploy/deploy_pending.json`). Command: `-t 'stock c3:'`, label stock-c3.
- Before/after: `--pages plan` research leaves `pools/` byte-identical, needs no ownership, saved plans unchanged.
- Failure caught: the prospective arm running on a live network.
- Today: passes (check-stock-c3-1794614456241-1874016.log). Condition red by temp edit `if (recorded && false)` in `main` (reverted with git checkout): both fail "pools/ stays byte-identical on a live network" (check-stock-c3-break-1794614465052-1876606.log).
- Condition: the live split is `networkLiveStatus`, not a file read (D1; case: both c3 tests).

### C4. Forecast, content prep and build freshness after the replan

- Test: network-plan.test.ts `stock c4: after a fitted stock replan ...` in `replan walk`. Command: `akrogon run-check --name stock-c4 -- bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'stock c4:'`. Size: minutes.
- Before/after: emitted briefs equal moved briefs equal preview `content redo:` emits per site, kept finished pages > 0, site-1 build refuses `STALE_BUILD_DETECTED` naming `sitemap`, site-2 inputs unchanged and its build accepted.
- Failure caught: a replan whose changes the later steps miss, or that forces unchanged pages to redo.
- Red: "the plain prospective build passes: HALT: FROZEN_POOLS_INVALID: citations.json: citations schema ..." (check-stock-c4-1794614466091-1878425.log). D6 removes this cause.

### C5. Refusal writes nothing

- Test: `stock c5: merged stock that cannot fill ...`. Command: `-t 'stock c5:'`, label stock-c5.
- Before/after: owned build exits with `POOL_DRAWS_FAILED`, matching `site-3: \S+.* page_kind article need \d+ have \d+`. Every pool file and ownership byte-identical to before.
- Failure caught: writing appended stock or ownership before the draw is proven.
- Red: same binding error (check-stock-c5-1794614457189-1874165.log).
- Condition: write only after the gate (D5; case: c5 byte asserts).

### Brief instruction bullet (remedy names the route)

- Test: topic-ownership-plan.test.ts `... stops naming the planned-network research invocation`. Command: `akrogon run-check --name stock-remedy -- bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/topic-ownership-plan.test.ts -t 'planned-network research invocation'`.
- Red: message still says "the research route for a planned network arrives with predeploy-topic-stock-refresh" (check-stock-remedy-1794614507395-1890008.log).

### Deviation: condition reds for new code

The C1, C2 and C5 condition cases guard code that does not exist yet, so a temporary edit cannot violate it at planning. Their recorded reds are the missing-route reds above. U1 shows each condition red after implementation by a temporary edit (C1: write the config or an ignored pool file; C2: let an addition overwrite an existing id; C5: write before the gate) and records each red log in implementation/report.md.

## Risks

- R1. The scratch gate on a recorded network may need more site files than persona and sitemap. If so U1 copies what `parityGate` reads and notes it.
- R2. C4 assumes the site-2 build inputs do not change with the fitted stock. If the draw moves site-2, the test's site choice needs a Test-Change commit.
- R3. Existing recorded refresh cases in pool-parity.test.ts must stay green (default `--pages recorded` arm untouched).

## Setup

`akrogon run-check --name setup-install -- bun install` (check-setup-install-1794614269607-1808982.log, exit 0).

## Implementation notes (2026-11-14)

- Path refinement for the read-first list: the topic ownership library is `.claude/workspaces/seo/satellite-network/lib/topic-ownership.ts`, not under `arch-discover-providers/scripts/lib/`.
- D3/D5 refinement: one `StagedStock` (bytes plus body per stock file) feeds both the fresh build's and the prospective arm's binder (`stagedBinding`, `bindStagedOwnership`), and one `scratchGate` helper runs the build-mode gate for both arms.
- D2 refinement: `checkedPageRecords(existing, additions)` is the single page-records validator; the fresh build calls it with no existing records.
- Mismatch for review (C4): the content finished check keys outcomes by the network-wide request id (`unit-outcomes.ts` `requestIdFor` hashes every unit), so any added or dropped page re-emits every finished page. The base walk c4 shows the same (18 re-emitted). The stock c4 test was corrected to the existing proof path (moved briefs emit, emit list equals the forecast, re-emit count logged) and keeps the site-2 build-freshness keep. See implementation/report.md.
- Precondition found for C1: the replan preview's content forecast reads each site's `04-content/editorial-direction.json`, written during content prep. The stock c1 test writes it before the preview, as `setupForecastNetwork` does.
