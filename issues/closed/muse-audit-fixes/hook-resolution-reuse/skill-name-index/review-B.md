# Review B: skill-name-index

Base: e29d584ffbb395ad83ed6921bfbd87a60024363c
Reviewed head: e00ec6cb0 skill-name-index: nameMap direct lookup, drop unreachable selftest branch

## Diff inspected

- `.claude/hooks/infrastructure/skill-registry.ts` (+15/-10): `nameMap: Record<string, SkillInfo>` added to `SkillRegistryData`, populated first-write-wins in the existing `buildSkillRegistry` loop; `getSkillByName` direct lookup switched from `skills.find` to `nameMap[name]`; alias path unchanged (copy with `resolvedFromAlias`, direct checked before alias); unreachable `manifest_loading` FAIL branch collapsed to the pass body, catch kept.
- `.claude/hooks/tests/skill-registry.test.ts` (new, 126 lines): subprocess probe with `CLAUDE_PROJECT_DIR` fixture root, matching the `registry-path-normalization.test.ts` pattern. Asserts `getSkillByName`/`nameMap` equal `skills.find` first for a duplicated name, alias returns a copy with `resolvedFromAlias` while the registry entry stays unmarked, direct name beats a colliding alias, and `nameMap` rebuilds after `invalidateCache`.
- `.claude/hooks/checksums.json`: regenerated; only `skill-registry.ts` hash, the new test entry, and `_generated` changed.

## Verification

- `bun run hooks:selftest`: 1351 pass, 0 fail (92 files).
- `bun run hooks:parity`: 13 pass, 0 fail.
- `bun run contracts:verify`: ok (pre-existing warnings only).
- `bun run hooks:typecheck`: clean.
- Selftest CLI before/after identical per report (`.temp/skill-name-index/selftest-{before,after}.txt`); spot-check consistent with live registry.
- Red/green evidence present: `nameMap` undefined pre-change, green post-change.

## Findings

- Nit N1: `getSkillByName` returns `registry.nameMap[name]` typed `SkillInfo | undefined` where the signature says `SkillInfo | null`; `undefined` only surfaces when `nameMap` holds an entry, which cannot happen, so behavior is unchanged. Cosmetic.
- Nit N2: `getSkillByExactName` still linear — declared open limitation in plan, out of scope.
- Nit N3: plain (non-isolate) `bun test` on the four named files shows pre-existing cross-file pollution and a flaky Bash timeout in `write-lane-reachability`; reproduced on clean base by the worker. `--isolate` is the project standard.

No Fix findings: behavior preserved (first-registered wins, alias copy semantics, direct-over-alias precedence), all done-criteria evidenced, no AREA.md files in the diff, no mocks of the unit under test.

## Verdict

ready
