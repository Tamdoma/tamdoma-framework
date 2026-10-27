# Brief U4: fixture-spine site-design + design-check stages

## 1. Goal

Criterion 6 (plan D7): `run-fixture-network.ts` gains the two new chain stages, drops the homepage-only pair, and the fixture README tables follow. U1 already landed `check-site-design.ts` and the committed packages under `test/fixture-network/homepage-chain/site-packages/{site-1,site-2}/`.

## 2. Numbered acceptance criteria

1. `StepRun`/`StepSpec` accept `'fixture'` as a `run.mode` for `kind: 'model'` steps; `run.paths` still lists the committed sources copied in. The D12 check inside `executeSteps` stays: `kind === 'script'` must run `real` (mode `'fixture'` on a script step violates the same way `'recorded'` does today — extend or keep the check so `script`+`fixture` fails).
2. New step `chain-per-site-site-design` (`kind: 'model'`, `run: {mode:'fixture', paths: […/site-packages/site-1, …/site-packages/site-2]}`), `exec: execChainSiteDesign`: calls `seedChain(ctx)`, copies `FIXTURE_ROOT/homepage-chain/site-packages/<siteId>` into `chainRoot(ctx)/<siteId>/05-design-system/site-design` for every `chainConfigSites(ctx)` id, returns a summary string. A missing package dir → `CHAIN_RECORDING_MISSING`-style throw naming the dir.
3. New step `chain-per-site-design-check` (`kind: 'script'`, `run: {mode:'real'}`), `exec: execChainDesignCheck`: for each `chainConfigSites(ctx)` id runs `Bun.spawnSync` `['bun', join(REPO, '.claude','skills','_shared','scripts','check-site-design.ts'), join(chainRoot(ctx), siteId)]` — `skip` note when the package dir is absent (same tolerance as other chain execs); non-zero exit → throw `CHAIN_DESIGN_CHECK_FAILED: <siteId> exit <code>: <output>`; returns summary.
4. Delete step `chain-per-site-homepage-design` + `execChainHomepageDesign` + the `CHAIN_PLANTED`/`CHAIN_BINDINGS` constants, and step `chain-per-site-homepage-render` + `execChainHomepageRender`. Keep `chainRunBuild` and `findDesignSource` (used by `execChainVarietyReview`). Delete `test/fixture-network/homepage-chain/planted/` and `test/fixture-network/homepage-chain/recordings/s3-site-1-design/` and `…/s3-site-2-planted/` (per design: outdated). Keep `recordings/` and the s1/s2/s5/r4 stages.
5. Stage order in `steps[]`: `chain-per-site-display-copy`, `chain-network-design-plan`, `chain-per-site-site-design`, `chain-per-site-design-check`, `chain-network-variety-review` (all `group: 'design'`, `network: CHAIN_NETWORK_ID`, reads/writes matching the pattern of the steps they replace).
6. `test/fixture-network/README.md`: update the two stage tables (lines ~32-36 and ~86-90) and the `homepage-chain/` bullet list to name the new stages and the `site-packages/` dir instead of `planted/` + s3 recordings.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (steps table ~1140–1190, chain execs ~700–900, `StepSpec`/`StepRun` ~1130)
- `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` + `phases-run-fixture-network.test.ts` + `site-design-chain.test.ts` (committed red specs — the exact expectations)
- `.claude/skills/_shared/scripts/check-site-design.ts` (the CLI you spawn; argv = site root)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, `test/fixture-network/README.md`, deletions under `test/fixture-network/homepage-chain/` (`planted/`, `recordings/s3-*`). Must land first: U1's `check-site-design.ts` + site packages (already on HEAD). Shared test resource: the committed packages — read/copy only, never edit.

Interfaces: `execChainSiteDesign`, `execChainDesignCheck` exported as `StepExecutor`s like siblings (`(ctx: RunCtx) => Promise<string> | string`). `chainRoot`, `chainConfigSites`, `seedChain`, `copyTree`, `FIXTURE_ROOT`, `REPO` already exist.

## 5. Do-not, reasons and exceptions

- Do not edit any test file; committed expectations are the contract (spine table names/modes, `site-design-chain.test.ts` exec behavior including the `afterStep` corruption → `STEP_FAIL chain-per-site-design-check`).
- Do not touch `execChainVarietyReview`, `replayChainReviewLeg`, `chainRunBuild`, `findDesignSource`, `record-homepage-chain.ts`, `unit-outcomes.ts`, `site-design.ts`, `check-site-design.ts`, token/schema surfaces — other units.
- Do not delete `recordings/` wholesale; only `s3-site-1-design` + `s3-site-2-planted` + `planted/`.
- Exception: a revised brief from A.

## 6. Ordered steps

1. `StepRun`/`FixtureStep`/`StepSpec` + D12 check for `script`+`fixture`.
2. `execChainSiteDesign`, `execChainDesignCheck`, step-table edits, deletions of the two execs/constants.
3. `git rm -r` `planted/` + `recordings/s3-*`; README tables.
4. Run the targeted tests.

Advisory size: 2 files + deletions, under 20 turns.

## 7. Commands

After `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

`akrogon run-check --name site-design-chain -- bun test ./.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts`
`akrogon run-check --name spine -- bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts ./.claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts`

## 8. Done-when, evidence and report

Both commands green; commit on this worktree's HEAD; report below.

Commit: ed8c71f48a81a3a49e98251d49deef04e4197fec (detached HEAD, worktree site-design-contract-u4)

Changed files and reasons:
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `StepRun`/`FixtureStep`/`StepSpec` accept `{ mode: 'fixture'; paths }`; the existing `kind === 'script' && run.mode !== 'real'` D12 check covers script+fixture unchanged; new `execChainSiteDesign` (seeds chain, copies `homepage-chain/site-packages/<id>` into `<id>/05-design-system/site-design`, throws `CHAIN_RECORDING_MISSING: <dir>` on absent package) and `execChainDesignCheck` (`Bun.spawnSync` `bun check-site-design.ts <chainRoot>/<id>`, skip note on absent package, `CHAIN_DESIGN_CHECK_FAILED: <siteId> exit <code>: <output>` on non-zero); deleted `execChainHomepageDesign`, `execChainHomepageRender`, `CHAIN_PLANTED`, `CHAIN_BINDINGS`, and the two step-table rows; new rows keep design order display-copy → design-plan → site-design → design-check → variety-review.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` — both stage tables renamed to the new steps (model/fixture + script/real), the `homepage-chain/` bullet list now names `site-packages/` and drops `planted/` + s3 recordings, and the chain prose + recorded-inputs row updated.
- Deleted `test/fixture-network/homepage-chain/planted/` (3 files), `recordings/s3-site-1-design/` and `recordings/s3-site-2-planted/` (54 files) — per design, outdated.

Tests run:
- `akrogon run-check --name site-design-chain -- bun test ./.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts` → `check site-design-chain: 0` (2 pass / 0 fail)
- `akrogon run-check --name spine -- bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts ./.claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts` → `check spine: 0` (7 pass / 0 fail)

Known limitations:
- `chain-network-variety-review` still expects the recorded `05-design-system/homepage-design` manifests and build records that no remaining step produces, so in the full fixture run it self-skips after the design pair; its recorded-stage leg runs only if a later unit replants that state. `satellite-network-v2.md` prose and `record-homepage-chain.ts` still name the old stages/planted dir; both are other units' files and were left untouched.

Unverified criteria: none.
