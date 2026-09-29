# Review A: pool-smell-freeze

Base: `fa6c347b1a36444e4028c8ff7c7aff413db8b30b`
Reviewed head: `bebaf74f87de1cb05dfd32e76d67d867976670a1` (5 commits u1-u5)
Debate: off; no positions/rebuttals, expected.

## Verification evidence

- `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` → 18 pass 0 fail (includes 4 new POOL_SMELL_FAILED negatives).
- `bun test ./.claude/skills/_shared/scripts/pool-smell.test.ts` → 7 pass 0 fail.
- `bun run hooks:typecheck` → clean. `bun run hooks:parity` → 17 pass. `bun run contracts:verify` → ok (pre-existing warns in test-audit-backlink-portfolio only).
- Live criterion-5 recipe: built pools from the new `pool-observations.json` via real `build-pools.ts` (exit 0, 98 files), then `bun .claude/skills/_shared/scripts/pool-smell.ts` over run-1 artifact pools (`tucson-az`, `albuquerque-nm`) → exit 0 both geos, no output. Artifact `pool-observations.json` sha256 `adbfcfcef...` matches the committed fixture file byte-for-byte; `pool-smell.ts` exit 0 confirms values are clean (not just absence of top-N greps).
- Session evidence verified: transcript `/home/ivan/.claude/projects/...-u3/d3950b35-....jsonl` exists (960KB), committed observations sha256 matches report. `ANTHROPIC_API_KEY: absent` claim consistent with report; no .env touched anywhere in diff.
- Report's `test:satellite-fixture-network` claim corroborated by `.temp/fixture-network-runs/report.json` (all steps pass) plus pools-test PASS line in report (`smell_geos=2`); pools-test is wired into `phases.ts` and `framework:verify:core` confirmed via package.json.
- Docs grounded: `search-pools-citations.md` names the live ban-file path and the three rule kinds (`banned_tokens`, `phrase_patterns`, `phrase_repetition_threshold` keys) with zero literals — scoped check `implementation/u2-literal-check.txt` reports 0 hits. `build-pools-file.md` documents `POOL_SMELL_FAILED` format and zero-write halt in both build and `--check` sections, matching code behavior.
- No `AREA.md` files in diff. No reference-index pointers to the changed files; nothing stale.

## Findings

### Fix
None.

### Nit
- N1: `runPhase` in `pools-test.ts` calls `configSites()` twice (`assertNameTopics`, `assertPoolSmell`). Harmless re-parse; matches existing call style.
- N2: Build-path smell negatives assert the halt but not the zero-write tree hash (only the `--check` negative hashes the tree). Gate ordering before `mkdirSync` makes it correct regardless; a hash assertion would only strengthen the test.
- N3: `assertPoolSmell` treats exit 1 with zero `POOL_SMELL_FAILED` lines as pass. Unreachable under current CLI (exit 1 ⇒ failures printed); noted for completeness only.

### Decisions check
- D1: `assertPoolsSmellClean` called on staged files after count checks, before `mkdirSync`/write loop; also in `runCheck` before `OK`. Confirmed in code.
- D2: `loadPoolSmellBans`/`poolCopyGroupsFromData`/`BanFile` exported from `pool-smell.ts`; `copyGroups` delegates; `scanPools` and CLI unchanged in behavior. No copied rules or second ban path.
- D3: `HaltError('POOL_SMELL_FAILED', '<pools-relative path>: <field>: <rule>')`, exit 1, same code as prepare-briefs gate. Confirmed.
- D4: every staged file gated including `citations.json` (yields zero copy groups). Confirmed via `files` map contents.
- D5: subroutine references ban file by path only. Confirmed.
- D6: only `pool-observations.json` re-recorded; `citations.json`, `provider-observations.json`, `operator-ranking.json` untouched in diff (byte-identical, verified via git diff stat).
- D7: `assertPoolSmell` in `pools-test.ts` dedups geos, spawns real CLI, fails `POOLS_C5`. Wired in `runPhase`; `phases.ts` includes `pools-test.ts`; runner is in `framework:verify:core`.
- D8: `build-pools-file.md` updated in both sections. Confirmed.

### Criteria
- C1 (gate + typed error + nothing written): code path verified; halt thrown before any write in both build and `--check`.
- C2 (three negatives): 4 tests cover top-N slug, banned token, repetition threshold on build; plus `--check` banned-token with tree-hash. Pass.
- C3 (subroutine rules from ban file): file-path reference + three key names, zero literals.
- C4 (real re-record): session id, transcript path, sha256 all verified; ANTHROPIC_API_KEY absent per report.
- C5 (fixture pools exit 0 + test): verified live on run-1 artifacts (exit 0 both geos) and `POOLS_C5` assertion present and wired.
- C6 (downstream green): report's suite verified in part by rerun (typecheck, parity, contracts, unit tests); fixture-network run evidence in `.temp` report; `framework:verify` red only on pre-existing lint errors unrelated to this leaf (consistent with report's known limitation).

## Verdict: ready

No blocking defects. All done-criteria have concrete evidence.

## Merge evidence (slot A)

- Worktree clean, zero outstanding changes to commit.
- Fetched origin; rebased onto `origin/main` = `796e398baf74bb2d9dbe9a182b89ca8bd4c29242` (11 upstream commits since base `fa6c347b1`, all effort-evidence-lag/effort-preflight/add-issues). No conflicts; range-diff unnecessary (clean replay).
- Old base `fa6c347b1`, prior reviewed head `bebaf74f8`, rebased head `1c45ab409`.
- Refreshed AKROGON_BASE = `796e398baf74bb2d9dbe9a182b89ca8bd4c29242`.
- Checks on rebased head: `bun run hooks:parity` → 17 pass 0 fail; `bun run contracts:verify` → ok (same pre-existing test-audit-backlink-portfolio warns, also present pre-rebase); `bun run hooks:selftest` → 1895 pass 0 fail; `test_changed` recipe (parity + contracts with AKROGON_BASE set) green. Advisory list empty.
- Rebased diff is verbatim replay of reviewed commits (u1-u5, cherry-pick equivalent); review evidence from `bebaf74f8` carries (build-pools 18 pass, pool-smell 7 pass, smell CLI exit 0 both geos, typecheck clean).
