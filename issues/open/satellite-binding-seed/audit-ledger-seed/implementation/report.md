# Implementation report: audit-ledger-seed

Serial-solo run: `plan.md` holds one unit (U1) in one wave, so A implemented the plan directly with no workers, per implement-issue's serial-solo rule.

## Base and head

- Base (`AKROGON_BASE` at refresh): `89cec7291cc8107c3fcca6f66991a64593c8451c` — rebase onto `origin/main` was a no-op (branch already descended from it).
- Committed head: `13fb789d7e5adf34385ad1541f0763323b13fc95`
- Commits: `8f396ac` planned criterion tests (planning pass, `Test-Change:` trailer); `13fb789d` product fix.

## Changed files and reasons

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — committed at planning (`8f396ac`): `writeRendererArtifacts` seeds expected bindings from the ledger's recorded `config_hash`; `SiteOptions.ldBinding` embeds the binding into dist JSON-LD; `expectHalt` gains `messageIncludes`; four new cases (C1–C4). Reason: design's owned test surface.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `13fb789d`: `identityBindingFor` reads `config_hash` from `handoff.inputs.ledger_path` (already guaranteed present by `auditContract`), halts `IDENTITY_BINDING_MISMATCH` naming `config_hash` when absent or non-string, and re-derives `siteSeed(configHash, siteId)`. Live identity inputs (`entity_intake`, `persona_id`, effective geography) unchanged. `stableJsonForHash` import removed (its only use was the live-hash line). Reason: brief + locked Q1 1a.

## Commands and results

- `akrogon run-check --name 'audit-ledger-seed' -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'identity binding'` on `13fb789d`: exit 0 — all five identity-binding cases pass, including the two pre-existing cases that were red on the base. `check audit-ledger-seed: 0 implementation/check-audit-ledger-seed-1792846647832-2370746.log`
- `akrogon run-check --name 'audit-ledger-seed-config-hash' -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'config_hash'` on `13fb789d`: exit 0 — both config_hash cases pass. `check audit-ledger-seed-config-hash: 0 implementation/check-audit-ledger-seed-config-hash-1792846649946-2373236.log`
- `bun run hooks:typecheck` on `13fb789d`: exit 0.
- `akrogon verify` on `13fb789d`: green (`verify leaf 13fb789d…: green`; `verify cheap: 0 implementation/check-cheap-1792846687832-2374213.log`).

## Done-criterion proofs

- C1 (non-identity-only drift passes schema + JSON-LD binding for every site): `identity binding passes after non-identity config edit` PASS on `13fb789d` — two sites, calibration/sample-size/drip-cadence drift, per-site and network comparison all `pass`; ldBinding exercised the JSON-LD surface.
- C2 (identity edit still halts naming the site): `identity binding halts on identity edits` PASS on `13fb789d` — target_city, region override, entity_intake and persona_id edits each halted `IDENTITY_BINDING_MISMATCH` naming `site-1`.
- C3 (missing/non-string ledger `config_hash` halts naming the field, incl. live-hash-match): `missing config_hash halts naming the field` and `non-string config_hash halts naming the field even when the live hash would match` PASS on `13fb789d`.
- C4 (unedited result unchanged; no ledger/config/schema bytes written): `identity binding audit writes no config, ledger or schema bytes` PASS on `13fb789d` — byte-identical snapshots around `check-schema-validity` on a drifted config. Unedited-run half covered by the standing byte-identical and renderer-contract cases staying green in the same run.

## Known limitations

- None. No `merge_checks` run (per skill: merge only). During this pass the worktree lacked `node_modules` (worktree setup had not run since creation); `bun install --frozen-lockfile --backend=copyfile` under the install lock restored it — recorded so the earlier stalled fixture run in this session is attributable to that environment gap, not the diff.

## check.fix repair: red merge run (review-B "Merge pass: repair required")

### Recorded run

- Recorded command: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && akrogon guard own-modules && sh -c "bun run framework:verify"'`
- Recorded failing output (`implementation/check-verify-1792848441789-3193958.log`): `RenderNetworkHalt: site site-1 audit: …/02-schema/schema.json: 039e1642…ccf82f95 != 4ccc4561…c6fbdc`, failing `satellite-review spine: distinct-15` stage-4 tests ×2.
- Rejected run base `89cec729…8451c`, head `13fb789d…b13fc95`.

### Reproduction on the rejected head

- `./node_modules/.bin/bun test --timeout=30000 ./.claude/hooks/tests/satellite-review-spine.test.ts` (narrowest red command; the repo's pinned Bun, matching the merge run's runtime — PATH bun 1.4.4 halts earlier on RENDERER_RUNTIME_UNTESTED, no causal overlap): exit 1, identical halt `039e1642… != 4ccc4561…`. `check check-fix-spine-red: 1 implementation/check-check-fix-spine-red-1792848755253-4188899.log`. (One earlier unfiltered attempt logged exit 1 for a runner argument mismatch — `bun test` needs `./` prefix — at `check-check-fix-spine-red-1792848716136-4146086.log`; superseded, not evidence.)

### Repair (commit `a6cd01fc7`)

- Cause: `satellite-review-spine.test.ts` `writeLedger` wrote `config_hash: 'spine'`, but the committed distinct-15 artifacts were authored by `build-review-cases.ts` `authorSite` (:399–401) under `siteSeed(sha256(stableJsonForHash(config)), siteId)` — the ledger recorded a seed the bindings were never planned under.
- `.claude/hooks/tests/satellite-review-spine.test.ts` — `writeLedger` sets `config_hash: hashCanonicalContent(<case>/network-config.json)`; import added. The seeded config is field-identical to the committed file (seeder rewrites produce identical values), so the seeded-root audit re-derives the same seed.
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts` — sibling wrong-seed literal: `ledgerFor(config)` writes `sha256(stableJsonForHash(config))` so regenerating the case no longer halts the audit its own `renderSites` runs. Grep found no other fixture writer seeding a fake `config_hash` into an audit-consumed ledger ('hash' literals are in non-binding consumers).
- `Test-Change:` trailers on `a6cd01fc7` for both files (both match `src/test-files.ts`).

### Results on the repaired head `a6cd01fc7`

- Rerun, reproducing command: `check check-fix-spine-rerun: 0 implementation/check-check-fix-spine-rerun-1792849126760-329756.log` — 3 pass, 0 fail (pre-repair identical-content check `check-fix-spine-green-1792848813350-31233.log` also 0).
- `akrogon verify` on `a6cd01fc7`: green — `verify cheap: 0 implementation/check-cheap-1792849090780-259950.log`.
- Done-criteria reruns on `a6cd01fc7`: `check audit-ledger-seed: 0 implementation/check-audit-ledger-seed-1792849020680-252581.log` (all 5 identity-binding cases pass); `check audit-ledger-seed-config-hash: 0 implementation/check-audit-ledger-seed-config-hash-1792849023992-257583.log` (both config_hash cases pass). The repair touched no input of these proofs.
- Refresh after repair: `origin/main` = `89cec729` = `AKROGON_BASE`; rebase no-op (branch already descends). Prior reviewed base `89cec729`, prior reviewed head `13fb789d`; handed-off base `89cec729`, handed-off head `a6cd01fc7`.
- merge_checks verify (the recorded command) not rerun in-branch: per the merge-repair rule, the green rerun of the reproducing command returns the leaf to review; the full verify re-runs at merge.
