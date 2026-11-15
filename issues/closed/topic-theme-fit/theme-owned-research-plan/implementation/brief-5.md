# Brief 5: U5 fixtures (main test network, pilot-trials snapshot) and fixture-build consumers

## 1. Goal
The main test network and the pilot-trials snapshot each carry a hand-written ownership record in which every site owns its whole kind, frozen by the real `build-pools.ts`; the fixture runner's pool step freezes it; every test that builds the fixture network passes again. Plan decisions D8, D10 (copied below) and D9 for the consumers.

## 2. Acceptance criteria
1. Planned test (committed, do not edit) passes: `.claude/workspaces/seo/satellite-network/test/topic-ownership-fixtures.test.ts` (criterion 3). It checks:
   - `fixture-network/00-network/topic-ownership-judgments.json` exists and `fixture-network/README.md` mentions `topic-ownership-judgments.json` (label it hand-written: each site owns its whole kind).
   - After the runner's `seedRun`, `execNetworkInit`, `execProviderBuild`, `execPoolBuild`, the frozen `pools/topic-ownership.json` exists with the same membership as the judgments; after `execNetworkPlan` the selected pages hash equals `1a58e3b560277276c5f1d66243fcfff17c4587ce4206a33fb105fd5fbeab268e` (pages before the leaf; D8 measured whole-kind = identical) and no topical page is outside the owned set. If the hash moves, find why before anything else and return a mismatch; never change the pin.
   - The snapshot manifest (`.claude/workflow/scripts/fixtures/pilot-trials/snapshot/manifest.json`) lists `seo/satellite-network/fixture-network-2026-q1/00-network/pools/topic-ownership.json` with its sha256, the file exists under `snapshot/files/`, a new `snapshot/README.md` mentions `topic-ownership` (what the snapshot is, that the ownership record is hand-written whole-kind and was frozen by real `build-pools.ts --ownership`, and the command used), `restoreSnapshot` passes its hash check, and `runPlan` completes after `writeAllEligible`.
2. The snapshot record is produced by real `build-pools.ts --ownership <hand-written judgments>` over the snapshot's own `pool-observations.json` and config; every other snapshot file keeps its bytes (verify the rebuilt pools equal the committed ones; if not, return a mismatch). Keep the judgments file you used beside the snapshot only if the manifest lists it; simplest is to list only the frozen record.
3. Runner `execPoolBuild` (`.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:~204`): plain build, then `--ownership <fixture-network>/00-network/topic-ownership-judgments.json`, then `--check --pages plan` (accepting 0/4 as before). The judgments' binding must equal the plain build's printed `ownership binding:`.
4. The fixture-build consumers below pass again (fail only where base 048383df93 also fails; show the base run).

## 3. Read first
- /home/ivan/.claude/skills/implement-issue/ponytail.md
- the planned test above; `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`; `fixture-network/README.md`
- `.claude/workflow/scripts/lib/satellite-trial.ts:102` `restoreSnapshot`; the snapshot manifest
- `.claude/skills/arch-discover-providers/test/ownership-helpers.ts` (`wholeKindRows` can generate the rows once; the committed judgments file is the hand-written fixture)
- sweep logs: /home/ivan/Work/infra/tamdoma/framework/issues/open/topic-theme-fit/theme-owned-research-plan/implementation/check-sweep-*.log (read with `akrogon log <path>`)

## Binding facts (landed on the lane, read the code)
- Not-live networks now plan only from a bound `00-network/pools/topic-ownership.json` (D1). `previewSiteDraws` (`.claude/skills/_shared/scripts/site-draws.ts`) loads it once and throws `TopicOwnershipStop` (`HALT: TOPIC_OWNERSHIP_<MISSING|UNREADABLE|INVALID|STALE>: ...`) when absent or bound to other config/stock. Live networks (deployed site or `deploy_pending.json`) never read it.
- Binding = `{config_sha256: <seed hash: ledger config_hash, or configHash(config) with no ledger>, page_records_sha256, qa_topics_sha256, qa_questions_sha256}` (sha256 of the frozen files' bytes). Editing the config or pools after writing the record makes it stale.
- `build-pools.ts` plain build (no `--ownership`) is now a stock freeze: pool checks, writes pools and citations, SKIPS the draw/fit gate, prints `ownership binding: <json>` (D4). The draw gate (`POOL_DRAWS_FAILED`, `POOL_FIT_SHORTAGE`, `POOL_DRAWS_UNCERTIFIED`) runs only with `--ownership <judgments>`, which then writes `pools/topic-ownership.json`. `--check --pages plan` on a not-live network prints `MISSING topic-ownership.json` / `STALE topic-ownership.json <axis>` / `INVALID topic-ownership.json <detail>` and exits 4 before the eligibility verdict (D5).
- Shared test helper `.claude/skills/arch-discover-providers/test/ownership-helpers.ts`: `readFrozenStock(net00)`, `frozenBinding(configPath, net00)`, `wholeKindRows(configPath, net00)` (each site owns its whole kind, split by group among same-type sites), `writeBoundOwnership(configPath, net00, rows?)` (binds through the real binder, writes `pools/topic-ownership.json`), `writeRawOwnership(net00, record)`. Use it; do not write a second binding computation. Whole-kind ownership on the main fixture network gives a byte-identical preview to the old theme-blind draw (D8), so expectations about drawn pages should not move.

## Upkeep rules
- This is the brief's required fixture upkeep (brief.md What: "Other not-live planner and pool test setups get explicit ownership"). Change setups, not product code. For each failing test: add explicit ownership after the last config/pool write (setups that write pools directly: `writeBoundOwnership`); a test that expects the draw gate from a plain build now runs the plain build, writes judgments (`wholeKindRows` + `frozenBinding`, or its own rows) and builds again with `--ownership`.
- Change an existing expectation only when the new rule contradicts it (cite D1/D4/D5 and the brief line), never to hide a real regression. Do not weaken a not-live refusal and do not hand-patch a recorded output. If a test's expected bytes move for any reason other than an added ownership file key, stop and return a mismatch with the diff.
- Every commit that changes an existing test or test helper file ends with one trailer per changed old test file in the final trailer block: `Test-Change: <exact path> brief What bullet 3 (not-live setups get explicit ownership); <what changed>` (add `; expectation per plan D4` etc. when an expectation changed). No co-author line.
- Do not edit product code (`.claude/skills/*/scripts`, `_shared/scripts`, `workspaces/*/lib`, `workspaces/*/scripts`). A product defect found is a mismatch with evidence.
- Do not edit the planned criterion tests (`topic-ownership-plan.test.ts`, `topic-ownership-check.test.ts`, `topic-ownership-fixtures.test.ts`, `three-theme-network.test.ts`, `record-topic-ownership.test.ts`) or `ownership-helpers.ts` (return a mismatch instead).


## 4. Owned paths
- `fixture-network/00-network/topic-ownership-judgments.json` (new), `fixture-network/README.md`, `run-fixture-network.ts`, `run-fixture-network.test.ts`, `run-fixture-network` phases files (negative suite: a missing pool path must still report `POOL_PATH_MISSING` first), fixture-network-bookstore test, other failing files under `.claude/workspaces/seo/satellite-network/test/` EXCEPT the planned tests `topic-ownership-fixtures.test.ts` and `three-theme-network.test.ts`
- the pilot-trials snapshot files, `manifest.json`, `snapshot/README.md` (new); `.claude/hooks/tests/satellite-trial*.test.ts` if red
- fixture-build consumers: failing files under `.claude/skills/dev-render-satellite/test/` (buildFixtureSites, render-fixture-run `--prepare-seed`, record-expectations), `.claude/skills/write-satellite-content/test/` (prepare-briefs-live-plan, contact-no-reply, assemble-page, recorded-fit-pages, readable-outbound-links-e2e, content-batch-*), `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts`, `.claude/hooks/tests/validate-handoff-fixtures.test.ts` (both green at base, red now only because the runner's pool step writes no ownership; they should pass once the runner is fixed, with no edit), `write-satellite-publish-cadence` run-real-inputs if red.
Prerequisites: U1 landed. Shared test resource: the fixture network seed cache used by dev-render tests (no other unit in this wave touches it).

## 5. Do-not
See Upkeep rules. Do not change the D8 pin, any recorded expectation bytes, or snapshot files other than adding the ownership record and its manifest entry. Reasons: criterion 3 requires the same pages; recorded outputs change only from a real source. Exception: a revised brief from A.

## 6. Steps
1. Judgments + runner (criterion 3 main network case). 2. Snapshot record, manifest, README (snapshot case). 3. Rerun consumers; fix remaining setups. 4. Commit with trailers.
Advisory size: about 10 files, under 40 turns.

## 7. Commands
First `bun install --frozen-lockfile --backend=copyfile`.
- `akrogon run-check --name u5-c3 -- bun test ./.claude/workspaces/seo/satellite-network/test/topic-ownership-fixtures.test.ts`
- `akrogon run-check --name u5-ws -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`
- `akrogon run-check --name u5-runner -- bun run test:satellite-fixture-network` (red at base later at per-site-deploy-preflight SITEMAP_FINALIZER_STALE; it must pass network-plan)
- `akrogon run-check --name u5-render -- bun test --isolate ./.claude/skills/dev-render-satellite/test/`
- `akrogon run-check --name u5-content -- bun test --isolate ./.claude/skills/write-satellite-content/test/`
- `akrogon run-check --name u5-hooks -- bun test --isolate ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts ./.claude/hooks/tests/validate-handoff-fixtures.test.ts ./.claude/hooks/tests/satellite-live-replay-cases.test.ts`

## 8. Report
Return the commit id(s) and:
Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
