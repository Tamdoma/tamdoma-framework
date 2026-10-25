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

## check.fix repair: second red merge run (review-B "Merge attempt d318720c")

### Recorded run

- Recorded command: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && akrogon guard own-modules && sh -c "bun run framework:verify"'`
- Recorded failing output (`implementation/check-verify-1792855950403-1736480.log`, known-red comparison head log): `(fail) favicon e2e > a live held site blocks its mark; an archived site's mark is released (criterion 6)`, `favicon-e2e.test.ts:484 expect(result.first.ok).toBe(true)` — head-only: the same test passed on the fresh base in that run.
- Rejected run base (rebase target) `2e5311f99c4a36354f5e5970a5c35340f8dd79c9`, head `dd5023d6ff5d04f335a694815728ad6166fa2f9a`.

### Reproduction on the rejected head

- `./node_modules/.bin/bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts -t 'criterion 6'` (narrowest red command, pinned Bun): exit 1, `result.first.ok` false. `check check-fix-favicon-red: 1 implementation/check-check-fix-favicon-red-1792856159039-3407935.log`.
- Captured child halt the assertion hides (direct `render-fixture-run.ts` invocation under $TMPDIR): `{"ok":false,"code":"NETWORK_BUILD_FAILED","message":"site site-1 audit: …/site-1/02-schema/schema.json: 6d5524c5…a6842233 != 1892a9bd…a55b8c"}`. Live mutated config hashed to `ab448bdb…`; the fixture ledger's `config_hash` is `0a931119…` — the rewritten binding described a seed the planner never recorded.

### Repair (commit `19386059e`)

- Cause: `render-fixture-run.ts` `reconcileIdentityBindings` (`--favicon-held`, `--favicon-exhausted`, `--mutate-persona` paths) seeded `identityBindingHash` from `sha256(stableJsonForHash(live config))`, while the audit re-derives from the ledger's plan-time `config_hash`. The live hash is a post-mutation value, so every mutation-triggered reconcile wrote bindings that could not match.
- `reconcileIdentityBindings` now reads the seed from `<controlRoot>/ledger.json` `config_hash`, mirroring `audit-core.ts` `identityBindingFor`, and throws loudly when the field is absent or non-string. Live identity inputs (entity_intake, persona_id, effective geography) still come from the live config/persona. `Test-Change:` trailer on `19386059e` names the file and the real failing output.

### Results on the repaired head `19386059e`

- Rerun, reproducing command widened to the full file (`env PATH=…/node_modules/.bin:$PATH ./node_modules/.bin/bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts`): 15 pass, 0 fail. `check check-fix-favicon-rerun: 0 implementation/check-check-fix-favicon-rerun-1792856654118-350507.log`. (An earlier unprefixed rerun showed 5 RENDERER_RUNTIME_UNTESTED pin-version fails — the child spawns `bun` from PATH; host PATH bun is 1.4.4 while pinned renderers list ≤1.4.3. `bun run` semantics prepend `node_modules/.bin`; with that PATH all 15 pass. No causal overlap with the diff.)
- Done-criteria reruns on `19386059e`: `check audit-ledger-seed: 0 implementation/check-audit-ledger-seed-1792856873623-946552.log` (all 5 identity-binding cases); `check audit-ledger-seed-config-hash: 0 implementation/check-audit-ledger-seed-config-hash-1792856871473-946558.log` (both config_hash cases). The repair touched no input of these proofs; reran for head-pinned evidence.
- `check check-fix-spine-rerun: 0 implementation/check-check-fix-spine-rerun-1792856968161-1279060.log` — 3 pass, 0 fail on `19386059e`.
- `bun run hooks:typecheck` on `19386059e`: exit 0.
- Refresh after repair: `origin/main` = `2e5311f` = `AKROGON_BASE`; rebase no-op (branch already descends from the merge target). Prior reviewed base `89cec729`, prior reviewed head `a6cd01fc7`; handed-off base `2e5311f`, handed-off head `19386059e`.
- merge_checks verify (the recorded command) deferred to merge; `akrogon verify` ran on the committed head after the host watch GO: green — `verify cheap: 0 implementation/check-cheap-1792857236789-1843468.log`. `akrogon phase audit-ledger-seed check.review --slot A`: moved.

## check.fix pass: third red merge run (review-B "Merge attempt 16613589")

### Recorded run

- Recorded command: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && akrogon guard own-modules && sh -c "bun run framework:verify"'`
- Recorded failing output (`implementation/check-verify-1792862296083-2644914.log`, read via akrogon log): `recorded skill source replays in a fresh shallow checkout without the source commit` timed out — the test's `git clone --no-local --depth 1 <repoRoot>` was still updating files at the 30s test limit (`exitCode` null). The head retry (`check-verify-1792862809524-4005137.log`) also stayed red on this case; the fresh base (`check-verify-1792863342876-988627.log`) passed it, so the known-red comparison failed.
- Rejected run base `22bd7438b278ce4b0fee4be295bf68995b9e7f57`, head `ccf8aceeb121502f9280e479b510ec8de058298f` (same leaf commits rebased; remote advanced twice during the merge gate, no B repair or push).

### Reproducing command on the rejected head

- `./node_modules/.bin/bun test --timeout=60000 ./.claude/hooks/tests/check-shape-inline-trace.test.ts -t 'shallow checkout'` (the single failing test): **green**, 7.4s for the clone path. `check check-fix-shallow-red: 0 implementation/check-check-fix-shallow-red-1792863446824-2030228.log`.
- Full file with the recorded runner's 30s timeout: `./node_modules/.bin/bun test --timeout=30000 ./.claude/hooks/tests/check-shape-inline-trace.test.ts` — **green**, 9/9, clone path 11.6s. `check check-fix-shallow-file: 0 implementation/check-check-fix-shallow-file-1792863466780-2145227.log`.

### Judgment and repair

- The test's clone is a local `--no-local --depth 1` of the worktree with no network or leaf input. Its suite-time failure is concurrency timing (host CPU/IO under parallel suites during the merge gate), with no plausible cause in the leaf's five-file diff: leaf changes only the audit seed source and fixtures, none of which alter repo size, checkout content or clone speed. Head-vs-base green/red on this test is timing luck, as shown by the red inconsistency between the head's own runs (red at 30s, green in isolation at 11.6s).
- No product or fixture defect exists to repair; the honest resolution per B's instruction (no weakened contracts, no changed assertions) is unchanged code plus the green reproducing-command rerun. No commit in this pass — nothing to repair.

### Results on the rejected head `ccf8aceeb` (unchanged)

- Green reruns: `check check-fix-shallow-red: 0 …-2030228.log`, `check check-fix-shallow-file: 0 …-2145227.log`.
- Done-criteria reruns: `check audit-ledger-seed: 0 implementation/check-audit-ledger-seed-1792863492170-2191460.log` (5 cases); `check audit-ledger-seed-config-hash: 0 implementation/check-audit-ledger-seed-config-hash-1792863491081-2191459.log` (2 cases).
- `check check-fix-favicon-rerun: 0 implementation/check-check-fix-favicon-rerun-1792863533156-2196252.log` — 15/15 on `ccf8aceeb`.
- `check check-fix-spine-rerun: 0 implementation/check-check-fix-spine-rerun-1792863537074-2294498.log` — 3/3 on `ccf8aceeb`.
- Refresh: `origin/main` = `22bd7438b` = `AKROGON_BASE`; HEAD `ccf8aceeb` already descends, rebase no-op, worktree clean. Prior reviewed base `2e5311f`, prior reviewed head `19386059e`; handed-off base `22bd7438b`, handed-off head `ccf8aceeb`.
- `akrogon verify` on `ccf8aceeb`: green — `verify cheap: 0 implementation/check-cheap-1792863588084-2303576.log`.
- merge_checks verify not rerun in-branch (merge only); the green reproducing-command rerun stands as the merge-repair record.
