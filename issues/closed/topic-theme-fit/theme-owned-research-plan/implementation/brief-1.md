# Brief 1: U1 product core (not-live plans require bound ownership)

## 1. Goal
A not-live network's draw uses only the bound frozen ownership record, refusing with a typed code when it is missing, unreadable, invalid or stale; `build-pools.ts --check` answers exit 4 for a missing or stale record; the plain build is a stock freeze. Plan decisions D1, D2, D3, D4, D5 (copied below).

## 2. Acceptance criteria
Planned tests (already committed, do not edit): 
- `.claude/skills/arch-plan-satellite-network/test/topic-ownership-plan.test.ts` (criteria 1 and 6) all pass.
- `.claude/skills/arch-discover-providers/test/topic-ownership-check.test.ts` (criterion 2) all pass.
Facts they assert:
1. network-plan CLI on a not-live network without `00-network/pools/topic-ownership.json` exits 1 with stderr containing `TOPIC_OWNERSHIP_MISSING`, `arch-discover-providers` and `topic-ownership`, and the artifact tree is byte-unchanged.
2. Stale binding: `TOPIC_OWNERSHIP_STALE` and the axis name (e.g. `page_records`). Unparseable JSON: `TOPIC_OWNERSHIP_UNREADABLE` and `topic-ownership.json`. A config site without a row: `TOPIC_OWNERSHIP_INVALID` and the site id.
3. A network with a completed network-plan ledger entry (`isPlanRecorded`) and no record: `TOPIC_OWNERSHIP_MISSING` and `predeploy-topic-stock-refresh` in the message.
4. Live networks (deployed site or `deploy_pending.json`) never mention TOPIC_OWNERSHIP; `previewSiteDraws` for a live network draws with no record.
5. Criterion 6: the plan honors the record (no topical page outside each site's owned set) and reordered id lists give byte-identical plan files and output_hash.
6. `--check --pages plan` not-live: stdout `MISSING topic-ownership.json` / `STALE topic-ownership.json <axis>` (and `INVALID topic-ownership.json <detail>`), exit 4, before the eligibility verdict; with a bound record no `topic-ownership` text appears; live unchanged.

## 3. Read first
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/workspaces/seo/satellite-network/lib/topic-ownership.ts` (whole file: `bindTopicOwnership`, `loadTopicOwnership`, `ArtifactLoadStop` codes `TOPIC_OWNERSHIP_MISSING/_UNREADABLE/_INVALID/_STALE`)
- `.claude/skills/_shared/scripts/site-draws.ts`: `PreviewArgs` (~142), `isPlanRecorded` (~165), `ownedRow` (~283), `previewSiteDraws` (~629; `live` computed ~658), `owned_stock` use (~1117)
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`: `parityGate` (~840), `runCheck` (~895), `bindStagedOwnership` (~1051), `main` (~1082)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` `runPlan` (~586) and preview call (~1198): its catch appends a failed ledger entry and the CLI prints `error.message` to stderr, exit 1.
- `.claude/skills/arch-discover-providers/test/ownership-helpers.ts` (`frozenBinding` = configHash(config file) + sha256 of each pools file's bytes; files are written as `stableJsonForHash(body)`, so this equals `bindStagedOwnership`'s hashes).

## 4. Changes and interfaces
Owned paths: `topic-ownership.ts`, `site-draws.ts`, `build-pools.ts` (network-plan.ts only if strictly needed; prefer no change). Prerequisites: none. Shared test resource: none.
- D3 in `topic-ownership.ts`:
  - `export class TopicOwnershipStop extends Error { code; file; detail }` with message `HALT: <CODE>: <file>: <detail>; <remedy>`.
  - `frozenStockBinding(configHash: string, poolsDir: string): OwnershipBinding` (sha256 of the three files' bytes) and a loader `loadBoundOwnership(poolsDir, expected: OwnershipExpected, remedy: string): TopicOwnership` that reads `poolsDir/topic-ownership.json` through `loadTopicOwnership` + `bindTopicOwnership` and maps `ArtifactLoadStop` (MISSING/UNREADABLE/INVALID/STALE) to `TopicOwnershipStop`. Reuse existing code; no second binding computation anywhere.
- D1/D2 in `previewSiteDraws`: when `live` is false, `ownership = args.ownership ?? loadBoundOwnership(<artifact_root>/00-network/pools, expected from args.config_hash + the frozen stock files + config site ids, remedy)`, loaded once, and pass it where `args.ownership` is used today. Remedy for a network with no recorded plan: run `arch-discover-providers` on the finalize route with output_path `<artifact_root>/00-network`; its `discovery/topic-ownership` step writes `pools/topic-ownership.json`. For `isPlanRecorded(args.ledger)`: the research route for a planned network arrives with predeploy-topic-stock-refresh. Throw it (not a run failure). Live path unchanged and never reads the file. Run the load after the existing pool-path and peer-input checks so a network missing pools still reports its old code first.
- `args.config_hash` is the seed hash (ledger `config_hash`, or the live config hash with no ledger); bind the config axis against it. If a planned test shows the two differ, return a mismatch with evidence.
- D4 plain build (no `--ownership`, not recorded): runs every pool check, writes pools and citations, skips the parity gate, prints `ownership binding: <stableJson of binding>`; does not touch an existing `pools/topic-ownership.json`. With `--ownership`: unchanged (bind, gate on scratch, write record after gate).
- D5 `--check` not-live: catch `TopicOwnershipStop` from the gate's preview and print `MISSING topic-ownership.json` / `STALE topic-ownership.json <axis>` / `INVALID topic-ownership.json <detail>` (UNREADABLE maps to INVALID or its own line, your choice), plus the binding line, return 4. Recorded-pages checks unchanged.

## 5. Do-not
- Do not edit any test file or helper: many existing tests that plan a not-live network will go red; unit U4 owns their upkeep. Return a mismatch if a planned test above is wrong.
- Do not change the live path, `search-pools-citations.md`, schema, or the `--ownership` build behavior.
- Do not add fallbacks (e.g. theme-blind draw when the file is missing).
Reasons: tests are locked after planning; live networks must plan as today; a missing record must never quietly restore the theme-blind draw. Exception: a revised brief from A.

## 6. Steps
1. `topic-ownership.ts` helpers (D3).
2. `site-draws.ts` load and refusal (D1, D2); run topic-ownership-plan.test.ts.
3. `build-pools.ts` plain freeze and `--check` verdict (D4, D5); run topic-ownership-check.test.ts.
4. `bun run hooks:typecheck` if it covers these files, else `bunx tsc --noEmit -p .` equivalent the repo uses (check package.json).
Advisory size: 3 files, under 20 turns.

## 7. Commands
First `bun install --frozen-lockfile --backend=copyfile` in your worktree.
- `akrogon run-check --name u1-plan -- bun test ./.claude/skills/arch-plan-satellite-network/test/topic-ownership-plan.test.ts`
- `akrogon run-check --name u1-check -- bun test ./.claude/skills/arch-discover-providers/test/topic-ownership-check.test.ts`

## 8. Report
Commit only your chunk (no co-author line). Return the commit id and:
Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
