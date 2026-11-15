# Plan: theme-owned-research-plan (slot A)

Worktree `/home/ivan/.akrogon/worktrees/framework/theme-owned-research-plan`, base `033322bc19`. All paths below are repo-relative.

## Read first

1. `docs/reference-index.md` and the satellite AREA it links.
2. `learnings/LESSONS.md` (recorded-output and paid-run lessons).
3. `.claude/workspaces/seo/satellite-network/lib/topic-ownership.ts` (loader, parser, `bindTopicOwnership`, `ownershipStaleAxis`).
4. `.claude/skills/_shared/scripts/site-draws.ts` (`previewSiteDraws` 629, `ownedRow` 283, live split 658-660, `isPlanRecorded` 165).
5. `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (`parityGate` 840, `runCheck` 895, `bindStagedOwnership`).
6. `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`runPlan` 586, preview call near 1198).
7. `.claude/skills/arch-discover-providers/SKILL.md`, `subroutines/finalize/build-pools-file.md`, `subroutines/search-pools-citations.md`.
8. `.claude/workflow/scripts/lib/session-trace.ts` (`buildArgv`, `SessionExitError`, `sessionCost`), `lib/satellite-replay-consumer.ts` (`createReplayConsumer`, `acceptConsumerTrust`), `record-satellite-write-stage.ts:303-321` (trust removal pattern), `capture-analysis-validation.ts` (receipt shape).
9. `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`, `run-fixture-network.ts` (`execPoolBuild` 204, `execNetworkPlan`).
10. `.claude/workflow/scripts/lib/satellite-trial.ts:102` (`restoreSnapshot`), `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/manifest.json`.
11. `.claude/skills/arch-discover-providers/test/ownership-helpers.ts` (new shared test helper, committed with the tests).

## Decisions

- D1. Not-live plans read ownership in `previewSiteDraws`. When the network is not live, ownership is `args.ownership` (the build gate's staged record, already bound) or else is loaded once from `<artifact_root>/00-network/pools/topic-ownership.json` and bound against `args.config_hash` and the sha256 of the frozen page-records, qa-topics and qa-questions files. The live path (deployed site or pending deploy) is unchanged and never reads the file.
- D2. Refusals are one typed error, `TopicOwnershipStop`, with message `HALT: TOPIC_OWNERSHIP_<MISSING|UNREADABLE|INVALID|STALE>: <file>: <detail>; <remedy>`. The remedy names running `arch-discover-providers` on the finalize route with output_path `<artifact_root>/00-network`, whose `discovery/topic-ownership` step writes the record. For a recorded plan (`isPlanRecorded`) the remedy says the route arrives with predeploy-topic-stock-refresh. `network-plan.ts` needs no new branch: its catch already appends the failed ledger entry, and the throw happens before any plan file is written.
- D3. One helper in `topic-ownership.ts`, `frozenStockBinding(configHash, poolsDir)`, plus a disk loader `loadBoundOwnership(poolsDir, expected, remedy)` that maps `ArtifactLoadStop` and binder failures to `TopicOwnershipStop`. Preview, the build-pools binding print and `--check` all use it. No second binding computation exists.
- D4. `build-pools.ts` plain build (no `--ownership`, pre-plan, never live) is the stock freeze. It runs every pool check, writes pools and citations, skips the draw gate, and prints the binding the judgments must carry. The draw gate runs only with `--ownership`, which binds, gates on the scratch root, and writes `pools/topic-ownership.json` after the gate passes (existing S1 behavior kept).
- D5. `--check --pages plan` on a not-live network gives the ownership verdict before eligibility: exit 4 with `MISSING topic-ownership.json`, `STALE topic-ownership.json <axis>` or `INVALID topic-ownership.json <detail>`, plus the binding line. It does this by catching `TopicOwnershipStop` from the shared loader. Recorded-pages checks and live networks are unchanged.
- D6. New subroutine `.claude/skills/arch-discover-providers/subroutines/discovery/topic-ownership.md` carries B1 (broad themes, overlap goes to one site), B5, B8 (one top-up per (site, pair), appended as page_records to `pool-observations.json`, then plain rebuild and re-judge; a second shortfall refuses) and B9. The model judges from frozen stock and writes `00-network/topic-ownership-judgments.json`, then runs build-pools with `--ownership`. It sits in both routes before `finalize/build-pools-file`. `build-pools-file.md` passes `--ownership <output_path>/topic-ownership-judgments.json`. `search-pools-citations.md` bytes stay unchanged.
- D7. B12 exclusions stay.
- D8. Design open question answered: whole-kind ownership on the main fixture network gives a byte-identical preview to the theme-blind one (measured "SAME true" at planning). Base selected-pages pin is `1a58e3b560277276c5f1d66243fcfff17c4587ce4206a33fb105fd5fbeab268e`. If a page moves during implement, find the cause before touching the pin.
- D9. Test upkeep goes through `ownership-helpers.ts` (`readFrozenStock`, `frozenBinding`, `wholeKindRows`, `writeBoundOwnership`, `writeRawOwnership`). Each existing setup that writes pools directly then writes a bound whole-kind record. `topic-ownership-absent.test.ts` is rewritten so its absent-record case runs the live path and keeps the base hash. Edited test files carry `Test-Change` trailers.
- D10. Main fixture network: hand-written `fixture-network/00-network/topic-ownership-judgments.json` (whole kind per site), and `execPoolBuild` runs plain, then `--ownership`, then `--check --pages plan`. Snapshot: `pools/topic-ownership.json` produced by real `build-pools.ts --ownership`, added to `manifest.json` with its sha256, and a new `snapshot/README.md` saying how it was made.
- D11. Three-theme network at `.claude/workspaces/seo/satellite-network/test/three-theme-network/`: control config (three info_or_blog sites, plumbing themes such as water heaters, drains and sewer, leak detection, one theme planted short), hand-planted `00-network/pool-observations.json` and `provider-observations.json`, `theme-map.json` `{short_site, records:[{record_id, class: core|sibling|either|none, sites, filler_candidate?}]}`, README, and `recording/` with `appended-observations.json`, `topic-ownership-judgments.json`, `accepted-records.json`, `receipt.json`, `meta.json`, `transcript.jsonl`.
- D12. Recorder `.claude/workflow/scripts/record-topic-ownership.ts`: requires `--grant <words>` and `--max-budget-usd 4` (anything else exits 2 before any consumer). Evidence under `.temp/record-topic-ownership/<iso>/`, logs `evidence dir: <path>`, builds the consumer with `createReplayConsumer`, launches one prompt-only session following the subroutine (claude-opus-5-5, medium, skipPermissions false, allowedTools Read Write Bash WebSearch WebFetch). After the session it checks the observations prefix is unchanged, runs the real build and draw outside the session, copies outputs into `recording/`, and writes `receipt.json` on every run `{argv, outcome: completed|cap-stop|failed, subtype, total_cost_usd|unknown, consumer_absent, trust_entry_absent}`. Cleanup of the consumer folder and its trust key runs in the same process on success and failure, other `~/.claude.json` entries kept.
- D13. Paid recording runs once (grant allows 2). Before each paid launch the implement seat writes the grant count line into its record file.

## Interfaces

```ts
// topic-ownership.ts
export class TopicOwnershipStop extends Error { code: 'TOPIC_OWNERSHIP_MISSING' | 'TOPIC_OWNERSHIP_UNREADABLE' | 'TOPIC_OWNERSHIP_INVALID' | 'TOPIC_OWNERSHIP_STALE'; file: string; detail: string }
export function frozenStockBinding(configHash: string, poolsDir: string): OwnershipBinding
export function loadBoundOwnership(poolsDir: string, expected: OwnershipBinding, remedy: string): TopicOwnership
// site-draws.ts: previewSiteDraws(args) keeps its signature; args.ownership stays optional input
```

## Waves

Wave 1
- U1 product core. Owns `site-draws.ts`, `topic-ownership.ts`, `build-pools.ts`. No shared resource. No prerequisite. Criteria 1, 2, 6.
- U2 subroutine and docs. Owns `subroutines/discovery/topic-ownership.md`, `arch-discover-providers/SKILL.md`, `subroutines/finalize/build-pools-file.md`, the skill quickref. No prerequisite.
- U3 recorder. Owns `.claude/workflow/scripts/record-topic-ownership.ts`. No prerequisite. Criterion 5 free cases.

Wave 2 (needs U1)
- U4 test upkeep. Owns the existing tests and helpers H2 (`fit-helpers.ts`), H3 (network-plan.test setups), H4 (local stage-and-build copies): `network-plan.test.ts`, `site-draws-preview.test.ts` (baseline adds the new file key), dilutor-fit tests in both skills, topic-facts(-snapshot), pool-parity, build-pools, topic-ownership(-absent), appended-page-records-e2e, one-client-link-e2e runner, editorial-identity-e2e, page-records-e2e, write-satellite-content tests (prepare-briefs-live-plan, contact-no-reply, assemble-page, recorded-fit-pages, readable-outbound-links-e2e), dev-render-satellite (buildFixtureSites, render-fixture-run `--prepare-seed`, record-expectations), write-satellite-publish-cadence run-real-inputs, network-distinct-slugs.
- U5 fixtures. Owns `fixture-network/00-network/topic-ownership-judgments.json`, `fixture-network/README.md`, `run-fixture-network.ts` (H1 `execPoolBuild`), `run-fixture-network.test.ts`, run-fixture-network phases (negative-suite ordering), fixture-network-bookstore, the snapshot files (H5), `manifest.json`, `snapshot/README.md`. Criterion 3.
- U6 three-theme network. Owns `three-theme-network/` except `recording/`. Criterion 4 inputs.

Wave 3 (needs U1, U2, U3, U6)
- U7 paid recording. Owns `three-theme-network/recording/`. Shared resource: the operator's Claude Code login and the grant. Slot B then reviews the found records in `accepted-records.json` against the map. Criteria 4 and 5.

## Criteria and observations

| C | Test and command | Boundary, before/after, failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test ./.claude/skills/arch-plan-satellite-network/test/topic-ownership-plan.test.ts` | network-plan CLI on a staged snapshot. Before: plan halts on `PLAN_FIT_STALE` or plans off-theme. After: `TOPIC_OWNERSHIP_*` halt before any plan file, research invocation named, live cases unchanged. Catches plans drawing from unowned stock. | seconds | U1 changes |
| 2 | `bun test ./.claude/skills/arch-discover-providers/test/topic-ownership-check.test.ts` | build-pools `--check` CLI. Before: `STALE pages`. After: exit 4 MISSING/STALE ownership, pass once bound, live unchanged. | seconds | U1 changes |
| 3 | `bun test ./.claude/workspaces/seo/satellite-network/test/topic-ownership-fixtures.test.ts` | fixture runner steps, and `restoreSnapshot` plus `runPlan`. After: frozen membership equals judgments, selected-pages hash equals the D8 pin, no topical page outside the owned set, snapshot hash check passes. | minutes | U1, U5 changes |
| 4 | `bun test ./.claude/workspaces/seo/satellite-network/test/three-theme-network.test.ts` | replays the recording through real build-pools and network-plan, free. After: pages only from the owned set, map met, short site owns at least one non-planted record, the theme-blind draw (`live: true`) fails the map. Model-facing inputs: the subroutine text, the three-theme network fixture, the model pin. Recording: `three-theme-network/recording/`. Real consumer: this test. | seconds | a change to the subroutine, network fixture or pin requires a new recording |
| 5 | `bun test ./.claude/hooks/tests/record-topic-ownership.test.ts` | recorder process with consumer and session mocked, plus the committed receipt. After: usage exit 2 with no consumer, consumer folder and trust key gone on setup failure and budget stop, other entries kept, receipt holds buildArgv argv, subtype and cost. | seconds | U3 changes, new recording |
| 6 | criterion 6 case in `topic-ownership-plan.test.ts` (command as C1) | same seed and `--now` with reordered id lists. After: byte-identical written files and output_hash. input_hash is excluded because it hashes pool bytes. | seconds | U1 changes |

Restart boundaries for the paid run (U7): (1) consumer built, (2) session ended with receipt, (3) outputs copied to `recording/`. A failure after (2) reruns only the free build and draw from the evidence dir. A second paid launch uses the last grant slot and needs its own count line.

## Condition checks

- C1 live condition: the not-live rule must not reach a live network. Decision D1. Case: preview live case in topic-ownership-plan.test.ts. A temp edit throwing MISSING whenever `args.ownership` was undefined made it red: `implementation/check-c1-live-violation-1794606326284-1667130.log`. Reverted. CLI live halts come before preview, so the CLI live cases cannot reach the rule (traced).
- C1 refuse before write: traced. The preview throw precedes every plan file write in `runPlan`.
- C2 live condition: D5. A temp edit in check mode ignoring live status made the live case red: `implementation/check-c2-live-violation-1794606370093-1669579.log`. Reverted.
- C6 reorder: traced. The binder normalizes rows to config and pool order, and generate-sitemap filters pool order by Set membership, so id order never reaches output.

## Red runs at planning

- C1, C6: `implementation/check-c1-c6-red-1794606334389-1667579.log` (6 fail, 3 live cases pass).
- C2: `implementation/check-c2-red-1794606362406-1668750.log` (MISSING and STALE cases red).
- C3: `implementation/check-c3-red-1794606403587-1673642.log` (judgments file absent, manifest lacks entry).
- C4: `implementation/check-c4-red-1794606475615-1687152.log` (three-theme config absent).
- C5: `implementation/check-c5-red-1794606520692-1704763.log` (recorder and receipt absent, 6 fail).

## Docs

- `arch-discover-providers/SKILL.md`: route table row for `discovery/topic-ownership`.
- `subroutines/discovery/topic-ownership.md`: new.
- `subroutines/finalize/build-pools-file.md`: `--ownership` argument.
- arch-discover-providers quickref: new step and exit-4 lines.
- `fixture-network/README.md`: the judgments file.
- `three-theme-network/README.md`: new.
- `pilot-trials/snapshot/README.md`: new.

## Grant

readiness.yaml grant: at most 2 invocations of `bun .claude/workflow/scripts/record-topic-ownership.ts --grant "<operator approval words>" --max-budget-usd 4`. Count lines from this seat: none, no paid launch made.

## Notes

- Design vs brief: no conflict.
- The snapshot's eligibility is already STALE on pages at base. Criterion 3 rebinds with `writeAllEligible` before planning.
- The fixture runner is red at base later, at per-site-deploy-preflight `SITEMAP_FINALIZER_STALE`. Criterion 3 runs only the runner's steps up to network-plan.
- network-distinct-slugs' 10-cloned-sites tests may lack stock once kinds split across same-type sites. U4 checks this first.
- Config edits after staging make bindings stale (S3). Helpers write ownership after the last config edit.
- `akrogon status` shows no missing env names.

## Implementation notes (2026-11-13)

- Refines D12: the recorder imports only from `.claude/workflow/scripts/lib/`, `.claude/skills/`, `.claude/workspaces/` and `.claude/hooks/`, never a sibling script in `.claude/workflow/scripts/`, because the criterion 5 free test copies the recorder alone and symlinks only those folders. It passes `claudeJsonPath: path.join(os.homedir(), '.claude.json')` to `createReplayConsumer` and removes the same key from the same file.
- Refines D1: the ownership load runs after the preview's existing pool-path and peer-input checks, so a network missing its pools still reports its old code first (fixture negative suite ordering).
- Refines D4: the plain build prints one line `ownership binding: <stable JSON of the binding>` and does not touch an existing `pools/topic-ownership.json` (a stale one is refused at plan and `--check`).
- Regrouping after wave 1 (sweep logs `implementation/check-sweep-*.log`): U4 split by owned paths into U4a (planner tests, brief-4, worktree -u4) and U4b (research tests plus the pinned finalize route in `satellite-live-replay-cases.test.ts`, brief-5b, worktree -u5). U5 (brief-5, worktree -u6) also owns the fixture-build consumers (dev-render-satellite, write-satellite-content, fixture-weave and handoff-fixture hook tests), red only because the runner's pool step writes no ownership. Wave 2 = U4a, U4b, U5. U6 moves to wave 3 (wave cap 3); U7 stays last.
- Mismatch found at wave 2 (U4a, for review): B7 says a live network keeps today's path, B11 says no live recorded plan moves. A not-live plan now draws from ownership; the first live update replan redrew theme-blind and hit `PLAN_DRIFT`/`PLAN_IDEA_UNPLACEABLE` on networks with two same-type sites (network-plan.test.ts: "identical pending new_article ideas across open sites ...", "fresh collision retry excludes retired kept identity ids ..."; both green at base). Decision refining D1, keeping B11: `network-plan.ts runPlan` on a live network loads `pools/topic-ownership.json` through the shared `loadBoundOwnership` when the file is present and passes it as `ownership`; absent, the live plan is today's. `previewSiteDraws` itself still never reads the file on a live network, so direct live previews (criterion 4 break, topic-ownership-absent) stay theme-blind and criterion 1's live cases are unchanged.
- Refines D3: `build-pools.ts bindStagedOwnership` binds the config axis to the seed hash (`drawSeedHash`), the same value the plain build prints and the planner checks (U5 finding).
- `run-satellite-live-replay.ts` print-plan chain: after the plain build it runs the owned build with the fixture network's committed `topic-ownership-judgments.json` when `pools/topic-ownership.json` is absent, the same steps as the fixture runner.
- Revised live repair after R1's evidence (5 update tests turned `TOPIC_OWNERSHIP_STALE` before `PLAN_DRIFT`/`PLAN_UPDATE_INPUT_REFUSED`, and 2 hit empty owned stock): on a live network `runPlan` reads a present record with the schema loader (`loadTopicOwnership`) and no binding check. Reason: a live network's pools are frozen by its plan, and the existing `PLAN_DRIFT` check already refuses changed pools after the preview, so a binding check there adds a second guard for the same failure and reorders the old refusal codes. Absent record: today's live path. Test setups whose recorded peer pages conflict with their ownership rows get upkeep under brief What bullet 3; no expectation changes.
- R1's print-plan step runs the owned build after `runInit`, because the committed judgments carry the ledger seed hash that init writes (refines the earlier note on `buildResearchOutputs`).
- U6 fixture correction (6c95d9205d): the three-theme control config now lists all four site-type counts (runInit refused it with `SATELLITE_CONFIG_INVALID`) and carries the per-site `cf_hosting_label` overrides init writes, so a pre-init ownership build, init and plan share one seed hash.
- U7 outcome: two granted invocations used. Invocation 1 (pre-fix config) completed and met the map, but its record is bound to the pre-fix config. Invocation 2 (fixed config) stopped where the subroutine says to stop: site-3 article need 10 have 9 after its one top-up. Criterion 4 is cut under signpost 5a. The committed recording is invocation 1 (it proves criterion 5). Its transcript is left out because it holds the operator's email from session context.
- Operator decision 2026-11-14 (hc t6): no new grant. The criterion 4 replay case is skipped with its reason (a2b76dfbaa), criterion 4 is recorded unverified in implementation/report.md, and the leaf goes to check.review. The paid re-record is deferred to the operator's live check.
