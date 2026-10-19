# Brief 4 — cadence-ideation U4: fixtures, replay, capture, STATUS (wave 2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/cadence-ideation-u4`

## 1. Goal

Retire every canned/pool/test-mode surface the engine left behind: regenerate the drip fixture to the canonical shape, update the two drip test runners to author recorded `drip-proposal.json` inputs instead of canned bundles, drop pool/canned seeding from the replay and capture drivers, extend `assertNoReplaySeams` to name pool files, and point STATUS at the proposal artifact. Plan decisions D4, D6, D11 + Implementation notes in `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/plan.md`.

## 2. Acceptance criteria

1. `bun test ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` — all cases pass including the new planted-pool seam case.
2. `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` — exits 0, exercising the same cadence assertions against the canonical fixture (dry-run, wet non-apply, --apply cycle, recency skip, persona-change trigger, concurrent wet).
3. `bun .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` — exits 0 against the pilot-trials snapshot.
4. `bun test ./.claude/workflow/scripts/run-satellite-update-replay.test.ts` — unchanged cases still pass; no new case needed.
5. `test-satellite-network-blueprint.ts`'s drip SKILL.md probe still resolves (U2 docs land in parallel; confirm the probe string).
6. `gather-network-state.ts` reads `drip-proposal.json` for the drip summary and drops the `drip-suggestions.json` path.

## 3. Read-first

- `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` (whole file; your primary edit)
- `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`, `run-real-inputs.ts` (whole files)
- `.claude/workflow/scripts/run-satellite-update-replay.ts` (post-main-drift head: helpers moved to `lib/satellite-replay-consumer.ts` — read both)
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts` (`:145-160` seams, `:773-830` live-equivalent, `:890-925` cadence stage, `--plant` args)
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` (`:217` drip artifact)
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` (`:139-200` drip config + fixture file)
- `test-satellite-network-blueprint.ts:462` (probe string)
- The recorded proposal fixture `.claude/workflow/scripts/fixtures/satellite-update-replay/proposals/cycle-1/drip-proposal.json` and the boundary test `proposal-boundary.test.ts`'s `upgradeToProposalSurface`/`validProposal` — the exact canonical inputs to mirror
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns:

- `scripts/regenerate-fixture.ts` — drop `writeApprovedPools` call, drop `approved_*_pool_path` config keys, drop `cannedSuggestions`/`replayCannedSuggestions` and the two canned-dir writes, drop per-site `09-maintenance/drip-history.json` writes if the engine no longer reads that file (check the head engine), keep `drip_history` ledger field `null`. Keep everything else identical (page inventory, persona, sitemap, manifest, pages, dist, build-record, snapshot, ledger).
- `test/run-fixture.ts` — replace canned output assertions with proposal assertions: after `regenerate()`, write the recorded `drip-proposal.json` (from the replay fixture or a local fixture-authored equivalent) bound to the regenerated `config_hash`/`ledger_updated_at`; the wet/dry/--apply assertions that name `drip-suggestions.json` now assert on ledger `update_cycles`/`drip_history` + audit log instead; `titles_dropped_duplicate` assertion goes away (always 0); `prompt_template_version`/`last_curated_at` assertions go away; keep `verify-canned-prompts.ts` out of the command list (it's deleted). The `sites_processed`/`sites_skipped` counts and cycle-membership assertions stay.
- `test/run-real-inputs.ts` — same migration: drop `writeApprovedPools`, write the proposal bound to the real inputs' config_hash/updated_at, assert on cycles/drip_history/log not on bundle files.
- `run-satellite-update-replay.ts` — drop `seedCannedCycle`, canned-dir seeding, `CANNED_TEMPLATES`, the pool-key preflight strip (~:1662), and the `import { writeApprovedPools }` if present. The replay's `runCadence` step now launches the real admin session end-to-end (producer dispatch + engine); no synthetic cadence input seeding remains.
- `run-satellite-cadence-capture.ts` — `assertNoReplaySeams` gains `approved-authority-pool.json` and `approved-dilutor-pool.json` to the banned names; live-equivalent stage drops `writeApprovedPools`; cadence stage evidence copies `drip-proposal.json` (not `drip-suggestions.json`) into the cycle evidence; `--plant` accepts `pool` in addition to `canned`/`alias` and plants `approved-authority-pool.json`.
- `gather-network-state.ts` — drip summary reads `drip-proposal.json` (site count, generated_at); drop `drip-suggestions.json` reads.
- `test/run-fixtures.ts` (cast status) — config block drops pool keys; `writeJson(...'drip-suggestions.json')` becomes the proposal path or is removed if the summary now reads only the proposal.
- `fixtures/satellite-update-replay/` — keep `proposals/cycle-1/drip-proposal.json` (already committed); remove any `canned-llm-output/` dir the replay no longer seeds.
- `test-satellite-network-blueprint.ts` — only the probe literal if U2 changed `SKILL.md`'s text (check the head; `phases/per-network` and `drip-suggestions.json` references retire; `drip-proposal.json` is the new probe).

Interface contract:

- Proposal binding the test runners must honor: `input_binding.config_hash` = `sha256(stableJsonForHash(config as never))` after any config edit; `input_binding.ledger_updated_at` = `ledger.updated_at` after the edit's `updateNetworkLedger`/write. Write the proposal after mutating config/ledger, never before.
- `assertNoReplaySeams` banned names: `canned-llm-output/` (any file), `network-config.json`, `approved-authority-pool.json`, `approved-dilutor-pool.json`.
- `run-fixture.ts` uses the same env pattern it already has (`CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `DRIP_CADENCE_FIXTURE_NOW`) and `spawnSync`/`Bun.spawn` as today.
- `update-replay`'s `runCadence` unchanged in mechanics; only the seeded-input setup changes — the producer skill now runs inside that session.

## 5. Do-not

- No edits to `run-satellite-update-replay.test.ts`, `run-satellite-cadence-capture.test.ts` beyond the already-committed new seam case, `proposal-boundary.test.ts`, `recorded-cadence-chain.test.ts`, or `test-satellite-network-paths.ts`. A red existing case returns as mismatch.
- No edits to `run-drip-cadence.ts`, `cycle-commit.ts`, `proposal-context.ts`, `network-paths.ts`, schemas, `network-plan.ts`, `site-draws.ts` — U1/U3's.
- Do not re-add `writeApprovedPools`/`fixture-inputs.ts`; it's deleted by U1. If a consumer still imports it on the head, fix that consumer here (that's this unit's job for `regenerate-fixture.ts`/`run-real-inputs.ts`/`capture`); if it's `test-satellite-network-paths.ts`, return a mismatch.
- Do not change `pilot-trials` snapshot bytes; `run-real-inputs` restores it read-only.
- Do not edit `package.json` beyond what U1 already did (remove `test:cadence-canned`); verify it's gone.
- Restating: fixtures/runners/replay/capture/STATUS only; anything else is a mismatch to A.

## 6. Ordered steps

1. Read `regenerate-fixture.ts` end to end; identify the exact lines to delete (pools, canned writers, template reads) and what stays.
2. Regenerate the fixture and confirm `proposal-boundary.test.ts` still passes with the new canonical tree (it already strips the retired files at setup; after regeneration it should need no stripping — confirm).
3. Rewrite `run-fixture.ts`'s proposal authoring: read regenerated config+ledger, write `drip-proposal.json` bound correctly, then run the same engine phases. Keep its assert shape; change artifact paths from `drip-suggestions.json` to ledger/log checks.
4. `run-real-inputs.ts`: same migration.
5. `run-satellite-update-replay.ts`/`lib/satellite-replay-consumer.ts`: remove canned seeding and the pool-key preflight strip; confirm `runCadence` launches the admin session end-to-end with no seed.
6. `run-satellite-cadence-capture.ts`: seam guard + live-equivalent + evidence copy + `--plant pool`.
7. `gather-network-state.ts` + `run-fixtures.ts`.
8. `test-satellite-network-blueprint.ts` probe literal if needed.
9. Run the five commands in section 7; iterate.
10. Commit `feat(cadence-ideation): canonical fixtures and replay/capture for the proposal boundary`.

Advisory size: ~8 files, under 40 turns.

## 7. Commands

```
bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts
bun .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts
bun test ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts
bun test ./.claude/workflow/scripts/run-satellite-update-replay.test.ts
bun run hooks:typecheck
```

## 8. Done-when

- `run-fixture.ts` and `run-real-inputs.ts` exit 0.
- Capture test suite green including the new pool seam case.
- Update-replay test suite green.
- Commit landed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
## 9. U4 report (commit bc02145d432650487d661384bc0d5efcf0e9e654)

Changed files and reasons:
- `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` — dropped `writeApprovedPools`, the two `approved_*_pool_path` config keys, `cannedSuggestions`/`replayCannedSuggestions` and the canned-dir writes, and the per-site `09-maintenance/drip-history.json` writes; it now writes the network `00-network/citations.json` the recorded proposal cites. The retired replay-canned positional stays accepted and ignored.
- `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` — authors one recorded `drip-proposal.json` bound to the regenerated `config_hash`/`ledger_updated_at` and asserts on ledger `update_cycles`/`drip_history` plus the audit log; `titles_dropped_duplicate`, `prompt_template_version` and `last_curated_at` assertions are gone, the site counts and cycle-membership assertions stay, and the refusal cases (TITLE_COLLISION, membership, domain, page identity, caps, MISSING_INPUT, baselines, frozen 0.3.0, crash reruns, receipts) run against that proposal.
- `.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` — no `writeApprovedPools` and no prompt-template copy; it authors the recorded proposal from the produced personas/sitemaps/citations bound to the restored config+ledger, deletes the two pool path keys on the restored copy before `assertValidSatelliteConfig`, and rebinds after every config or ledger edit.
- `.claude/workflow/scripts/run-satellite-update-replay.ts` — dropped `CANNED_FIXTURE_DIR`/`CANNED_TEMPLATES`, the canned helpers (load/write/remap/seed), the `canned` runCadence parameter and the pool-key checks.
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts` — `assertNoReplaySeams` collects and names both pool files, `--plant` accepts `pool`, inline pool seeding is gone and cycle evidence copies `drip-proposal.json`.
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` + `test/run-fixtures.ts` — the drip summary reads `<controlRoot>/drip-proposal.json` for the site's own proposed titles/refreshes; `readOptionalArtifact` takes a `siteId` so the network-level proposal read can report a partial. The fixture authors the proposal instead of per-site `drip-suggestions.json`.
- Six recorded fixture configs (client-voice-spine, unit-outcome/satellite-update, unit-outcome/rendered-review, page-records/control, write-satellite-content readable-outbound-links and writer-handoff-no-layout-key) lost their `approved_*_pool_path` keys; the two unit-outcome `seeded-files.json` records took the new sha256/bytes those edits imply.
- `.claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/coordination-ask-registry.md` — row 5 target artifact is `drip-proposal.json`.
- Deleted `scripts/fixture-inputs.ts` and `kit/prompt-templates/` (no importer remains); regenerated `test/fixtures/satellite-network/drip-cadence-fixture/` (no pools, no canned dir, no per-site drip-history, adds `00-network/citations.json`).

Tests run (all exit 0, logs cited in the check lines):
- `check u4-fixture-smoke: 0` — `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`
- `check u4-real-inputs: 0` — `bun .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts`
- `check u4-capture-tests: 0` — 12 pass including the planted-pool seam case
- `check u4-update-replay-tests: 0` — 26 pass, unchanged
- `check u4-drip-tests: 0` — 14 pass (proposal-boundary + recorded-cadence-chain)
- `check u4-typecheck: 0` — `bun run hooks:typecheck`
- `check u4-status-fixtures: 0` — 51 PASS cases
- `check u4-blueprint: 0` — 16 PASS cases
- `check u4-replay-fixtures-verify: 0` — 6 pass
- `bun run hooks:verify` exit 0 (whole-repo hook gate)

Known limitations:
- `run-satellite-update-replay.ts` still lists `drip-suggestions.json`/`drip-history.json` in `CADENCE_MAINTENANCE_FILES`. `run-satellite-update-replay.test.ts` (do-not-edit) pins that allowlist: the "processed non-member keeps its entry bytes and passes" case changes those two file values and expects no violation. The engine no longer writes them; only the replay checkpoint comparison still tolerates them.
- `frozen-0-5-0.network-config.json` keeps its two pool path keys: it is a frozen 0.5.0 byte fixture the status report parses directly and no live schema validator reads it.
- The `pilot-trials` snapshot config keeps its pool keys; `run-real-inputs.ts` deletes them on the restored copy, as required.
- `regenerate-fixture.ts` keeps accepting its retired second positional so older invocations do not break.

Unverified criteria:
- None. Every done-criterion was proven by an offline command; nothing in this unit needed a live replay, capture, or `claude -p` run.
