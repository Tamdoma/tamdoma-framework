# Brief R1: product repairs found at wave 2

## 1. Goal
Three repairs to landed product code (implementation notes in plan.md, 2026-11-13): live update replans honor a present ownership record (keeps B11, no live recorded plan moves); the `--ownership` build binds the config axis to the seed hash; the live-replay print-plan chain freezes the fixture ownership.

## 2. Acceptance criteria
1. `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` cases "identical pending new_article ideas across open sites record one slug and reject one TITLE_COLLISION" and "fresh collision retry excludes retired kept identity ids from the handoff" pass (both green at base 048383df93, red now with `PLAN_IDEA_UNPLACEABLE: site-2: idea-dup-2: group topic_hub-group-4` and `PLAN_DRIFT: site-3: 03-ia/sitemap.json: fixture-topic-hub-6`). Whole file passes.
2. `.claude/hooks/tests/satellite-live-replay-cases.test.ts` "print-plan builds the recorded research inputs before planning" passes (red now: `TOPIC_OWNERSHIP_MISSING` at `run-satellite-live-replay.ts` `seedEligibilityWhenAbsent`). Whole file passes.
3. Planned criterion tests stay green: `topic-ownership-plan.test.ts` (criterion 1 live cases: no record on a live network still draws and the CLI live halts still say PLAN_NETWORK_LIVE), `topic-ownership-check.test.ts`, `topic-ownership-fixtures.test.ts`, and `.claude/skills/arch-discover-providers/test/topic-ownership-absent.test.ts`, `topic-ownership.test.ts`.

## 3. Read first
- /home/ivan/.claude/skills/implement-issue/ponytail.md
- `.claude/workspaces/seo/satellite-network/lib/topic-ownership.ts` (`loadBoundOwnership`, `frozenStockBinding`, `TopicOwnershipStop`)
- `.claude/skills/_shared/scripts/site-draws.ts` `siteOwnership` (~783-797): not-live loads the record; live returns `args.ownership` only.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` `runPlan` (~586) and the preview call (~1198, passes `live: opts.live`, `config_hash: seedHash`)
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` `bindStagedOwnership` (~1070) and `main` (seedHash computed there)
- `.claude/workflow/scripts/run-satellite-live-replay.ts` `buildResearchOutputs` (~1291), `RECORDED_00_REL` (fixture-network/00-network, which now holds `topic-ownership-judgments.json`)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` `execPoolBuild` (the same three steps)

## 4. Changes
Owned paths: `network-plan.ts`, `build-pools.ts`, `run-satellite-live-replay.ts`. Prerequisites: on HEAD. Shared test resource: none.
- `network-plan.ts runPlan`: on a live network, when `<artifactRoot>/00-network/pools/topic-ownership.json` exists, load it once with `loadBoundOwnership` (expected: binding from `frozenStockBinding(seedHash, poolsDir)`, config site ids, stock ids in pool order; reuse whatever helper site-draws uses to build `OwnershipExpected`, export it from `topic-ownership.ts` or site-draws rather than copying) and pass `ownership` to `previewSiteDraws`. Absent file: unchanged. Not-live: unchanged (preview loads it). No change to `previewSiteDraws`' live behavior.
- `build-pools.ts bindStagedOwnership`: config axis = the seed hash (`drawSeedHash(preLedger, configHash(config), ledgerPath)` already computed in `main`), not `configHash(config)`.
- `run-satellite-live-replay.ts buildResearchOutputs`: after the plain build branch, when `outDir/pools/topic-ownership.json` is absent, run build-pools with `--ownership <recorded>/topic-ownership-judgments.json` (same args plus the flag).

## 5. Do-not
- Do not edit tests or helpers. A planned or existing test that turns red from these changes is a mismatch with evidence.
- Do not make `previewSiteDraws` read the record on a live network (the criterion 4 break and topic-ownership-absent tests call it with `live: true` and must stay theme-blind).
- No fallback: a present record that fails to bind on a live network refuses with its code.
Reasons: tests are locked; criterion 1 says a live network with no record plans as before. Exception: a revised brief from A.

## 6. Steps
1. build-pools seed hash. 2. network-plan live ownership; run network-plan.test.ts. 3. live-replay print-plan; run its test. 4. Run the criterion tests. Commit (no co-author line).
Advisory size: 3 files, under 15 turns.

## 7. Commands
First `bun install --frozen-lockfile --backend=copyfile`.
- `akrogon run-check --name r1-plan -- bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`
- `akrogon run-check --name r1-replay -- bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts`
- `akrogon run-check --name r1-criteria -- bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/topic-ownership-plan.test.ts ./.claude/skills/arch-discover-providers/test/topic-ownership-check.test.ts ./.claude/workspaces/seo/satellite-network/test/topic-ownership-fixtures.test.ts ./.claude/skills/arch-discover-providers/test/topic-ownership-absent.test.ts ./.claude/skills/arch-discover-providers/test/topic-ownership.test.ts`

## 8. Report
Return the commit id and:
Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
