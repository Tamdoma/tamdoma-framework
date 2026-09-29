# Implementation report: renderer-release-1-0-1

Four units in two waves (U1 bump+freeze, then U2/U3/U4). All worker criteria green, both mismatches wording-level with evidence in hand (noted in brief-3/brief-4, no reruns).

- Base: `dfaefb46b201595bb2f136ed9a938b83f65d3175`
- Head: `041b07d3b196c95a95d59f6e9ab7233aed1a15d8`
- Lane commits: `2de8a2125` (U1) `613c30af4` (U2) `4ef7479b4` (U3) `041b07d3b` (U4)
- Worker commits: U1 `d7b282f`, U2 `e799040`, U3 `e306870`, U4 `89c2b74` (cherry-picked clean, lane gate after each)

## Changed files and reasons

- `dev-render-satellite/scripts/render-sites.ts`, `dev-render-satellite/modules.json`: one version literal each to `1.0.1` (D1).
- `dev-render-satellite/renderers/1.0.1/**` (14 files) + `test/fixtures/renderer-expectations/1.0.1.json`: generated only by `freeze-renderer.ts` (D3).
- `dev-render-satellite/test/render-frozen-tight-list.test.ts` (new): frozen-bundle tight-list proof (D4).
- `test/render-fixture-run.ts`, `test/run-render-sites.test.ts`, `test/render-page.test.ts`: current-version triage + fresh-record assertion (D5-move, D8).
- `test/variant-assignment.test.ts`: running-renderer fixtures to 1.0.1, unknown-slot parse stays 1.0.0 (D5-move, D6).
- `test-audit-satellite-network/test/fixtures/cross-leaf-enum-inventory.json`: one 1.0.1 surface entry (D7).

Untouched per D5 stay-list: `renderers/1.0.0/`, `1.0.0.json`, `SKILL.md`, `kit/quickref.md`, `run.md`, `record-expectations.ts`, audit/fixture-network `renderer_version` fixtures, all `_schema_version`, live-replay. No doc needed changes (plan docs line stands).

## Worker returns (folded)

- U1: freeze printed `froze renderer 1.0.1 (11 closure files, bun 1.4.2)`; temp re-render matched all 4 sites (`ALL 4 SITES REPRODUCE 1.0.1 EXPECTATIONS`); C4 diff exit 0; C5 default run failed only on pre-existing 1.0.0 (`52700b96…`/`31a2c444…`); gate 17/17 + `contracts: ok`. No mismatch.
- U2: new test green (1 test, 10 expects); temp 1.0.0 run failed as expected with `<li class="text-role-body"><p class="text-role-body"><strong>A</strong> b c.</li>` (the live-run-13 bytes); gate green. No mismatch.
- U3: `render-page.test.ts` 9 pass; `-t` runs green (`renders all sites`, `fixture variant`, `upgrade intent`, `upgrade migrates`); gate green. M1: brief filter `-t "variant fixture"` matched 0, correct name is `fixture variant assignment…`; worker ran the corrected filter (pass). Correction accepted, no rerun.
- U4: `variant-assignment.test.ts` 11 pass; temp discovery script `discovered 18 = manifest 18, EQUAL`; gate green. Minor: "three resolve-path fixtures" is two literals (seeded-write resolve has none); parse-only invalid cases stay 1.0.0 (halt before table load). Accepted, no rerun.

## Commands run (B, lane head, pasted results)

- `git diff --exit-code -- …/renderers/1.0.0 …/1.0.0.json` → exit 0. `PIN-CHECK: 1.0.0 byte-identical`.
- `bun run test:render-satellite` → `32 pass, 0 fail, 217 expects, 4 files, 13.38s`.
- `bun …/record-expectations.ts` → `[FAIL] expectation mismatch 1.0.0 site-1: got {"dist_tree_hash":"52700b96…","tokens_sha256":"6b659e24…","manifest_sha256":"31a2c444…"}` (pre-existing only; `got` identical to base run before any edit).
- `… --scenario old-pin` → `[PASS] old-pin: pinned bytes stable…`; `… --scenario removed-module` → `[PASS] removed-module: …hero-split…`.
- `bun run test:renderer-colour` → both `[PASS]` lines.
- `bun run test:satellite-fixture-network` → `BOUNDARY_TEST PASS`, `NEGATIVE_SUITE PASS`, `POOLS_TEST PASS`, `RENDERED_PAIRS PASS`.
- `bun run test:audit-satellite-network` → exit 0, 116 PASS including `cross-leaf enum inventory` + synthetic discovery.
- `bun run skills:typecheck` → exit 0; `bun run hooks:typecheck` → exit 0; `bun run skills:scan` → failures=0; `bun run sections:scan` → violations=0.
- New file standalone `tsc --strict … render-frozen-tight-list.test.ts` → exit 0 (file is not in the package.json typecheck list; review may add it).
- `biome lint` on all touched files → exit 0 (warnings/infos only).
- `bun run framework:verify` → exit 1 at the `lint` leg only: `Found 10 errors`, all in `.claude/hooks/infrastructure/enforcement/rules/*` (`/tmp/lane-verify.log`). Pre-existing (see below); legs before lint passed (`hooks:verify:core`, both typechecks).
- Lane gate after every cherry-pick: `hooks:parity` 17/17 + `contracts: ok` each time.

## Pre-existing failures (for review, both independent of this diff)

1. `verifyVersion(1.0.0)` input drift. Fails identically at base (run before any edit, same `got` hashes) and at head. The check reads only the frozen 1.0.0 bundle, live fixture inputs, and the recorded JSON — zero files from this diff. Cause per render-tight-lists analysis: `run-fixture-network.ts` changed after 1.0.0 was recorded at `0f722250f` (leaves `8169915b9`, `056970acd`). Tokens match; dist + manifest drift. Re-pinning 1.0.0 is forbidden (Q43) and belongs to the fixture-drift owner. Note the default runner fail-fasts on 1.0.0, so 1.0.1 reproduction evidence is U1's temp re-render (all 4 MATCH) rather than the default run.
2. `framework:verify` lint leg. Same 10 biome errors in untouched hooks files that render-tight-lists recorded at its base. Our diff touches none of those files and `biome.json` is untouched, so identical inputs give identical errors; our touched files are lint-clean (exit 0 above). Repairing hooks lint is outside locked scope.

Per the red-baseline precedent, AC6 reads as "no new failures in the touched surface": all green except the two pre-existing legs above.

## Known limitations

- Plan's open limitation stands: seeded slot picks hash `rendererVersion`, so fresh 1.0.1 dists differ from 1.0.0 beyond tight lists by design; upgrades keep recorded slots via migration.
- Default `record-expectations.ts` cannot re-verify 1.0.1 until the 1.0.0 input drift is fixed (fail-fast order); 1.0.1 reproduction is proven by U1's pasted re-render instead.
- The new test file is type-clean but not enumerated in the `skills:typecheck` package.json list.

## Unverified criteria

- AC6 partially: `test:renderer-expectations` default and `framework:verify` stay red on the two pre-existing failures above; every other AC6 command passes. No other unverified criteria. AC1–AC5 fully verified.
