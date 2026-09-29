# Review B: pool-smell-freeze (check.review)

Base: `fa6c347b1a36444e4028c8ff7c7aff413db8b30b`
Reviewed head: `bebaf74f87de1cb05dfd32e76d67d867976670a1`
Verdict: `nits`

## Scope checked

Diff `fa6c347b1..bebaf74f8`: 319 files, 8 code/docs/data paths plus regenerated `sites/site-*/04-content|07-build|07-project`. No `AREA.md` in diff. No change to `llm-tic-bans.json`, `prepare-briefs.ts`, or live-replay paths (grep clean). `SKILL.md` carries zero halt codes. Only the 2 subroutine files plus script/test carry `POOL_SMELL_FAILED`, matching D8.

## Verification evidence

- D1/D2/D3/D4: `assertPoolsSmellClean` uses `loadPoolSmellBans` + `poolCopyGroupsFromData` + `smellPoolValues`, throws `HaltError('POOL_SMELL_FAILED', relative(outputDir, file.path) + ': ' + field + ': ' + failures[0])`. Called after count checks before `mkdir`/write loop and in `runCheck` before `OK`. Citations yields zero groups (no copyFields/questions/geographies), always clean. Live AC1 probe: `top-5-leak-detection-tools` → `HALT: POOL_SMELL_FAILED: pools/slug-pools/service/family_owned.json: slugs: formulaic pattern: top-5-leak-detection-tools`, exit 1, output dir absent (zero writes). Format matches D3 example.
- D5/AC3: scoped check over `search-pools-citations.md` against live ban values → 0 hits; ban path plus `banned_tokens`/`phrase_patterns`/`phrase_repetition_threshold` keys named; self-check step present.
- D8: `build-pools-file.md` documents `POOL_SMELL_FAILED` in build and `--check` sections with format, exit 1, writes-nothing, and cleaner-entries remedy.
- D6/AC4: only `00-network/pool-observations.json` changed in `00-network/` (citations/provider/ranking byte-identical). Counts 25/6/1310/78/41/30/219 with `Notes,Answers` tail. Session `d3950b35-d248-4677-a9a0-a404520daffe`, transcript 938K exists with session id in head, sha256 `adbfcfce...59444` matches file, `ANTHROPIC_API_KEY: absent` (live print).
- D7/AC5: `assertPoolSmell` dedups `city|region|country`, writes per-geo `networkPoolPaths` JSON, `Bun.spawnSync`s real CLI over artifact pools + `00-network/providers.json`, fails `POOLS_C5` on nonzero exit (other than 0/1) or any `POOL_SMELL_FAILED` line. `runPhase` wires it with `smell_geos=N`. Standalone green: `POOLS_TEST PASS names_with_frozen_topic=3 legacy_paths=6 smell_geos=2`.
- AC2/AC6: `build-pools.test.ts` 18 pass (4 smell negatives + realigned live-derivation expectations), `pool-smell.test.ts` 7 pass, `pools-test.ts` PASS. Report's `test:satellite-fixture-network` green (`CONTRACT_TEST PASS sites=4 pages=88`, determinism 345/0) and `hooks:typecheck`/`hooks:selftest` green accepted with rerun of the three targeted suites above; full `framework:verify` red only on pre-existing unrelated `biome lint` errors (10 errors in `hooks/infrastructure`, 0 from this leaf's 3 code files which report 23 infos, 0 errors; `bun run lint` fails on main too). No new lint errors introduced.
- Ponytail: reuse throughout (shared smell helpers, `prepare-briefs` dedup pattern, record tool as only 04/07 writer), one helper plus two call sites, no new deps or abstractions. No defect.

## Findings

N1 (Nit): build-path smell negatives use `expectHalt` without a tree-hash/zero-writes assertion, though checklist 3 asks for it. Behavior is correct (gate precedes `mkdir`, live probe shows no dir; `--check` negative does assert hash). Reason: minor test completeness gap, not a behavior or contract defect.

N2 (Nit): banned-token negatives hardcode `delve`/`Delve` instead of reading a token live from the ban file as brief-1 step 2(b) describes. Reason: test robustness only; ban file is frozen by design exclusion, so breakage would be loud, not silent. Not a behavior defect.

No Fix: wrong behavior, broken contract, and concrete maintainability defects were checked across gate order, label format, citations exemption, CLI/result stability, doc claims, session evidence, and regenerated-tree ownership; none found. Uncertainty alone was not raised to Fix.
