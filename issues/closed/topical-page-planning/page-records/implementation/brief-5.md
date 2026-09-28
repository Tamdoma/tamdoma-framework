# Brief U5: pool build records, checks, summed sizing

## 1. Goal

Freeze `page-records.json` from observations with value plus pool-level checks and summed sizing: plan D3 (call side), D4, D5 (checklist 5).

## 2. Numbered acceptance criteria

1. Valid observations freeze one `page-records.json` (`records` plus `sources`); `--check` passes it; the valid-build file list and `OK <n> files` count grow by exactly one.
2. Six negatives halt with named errors: dangling group, duplicate title, smell-banned title, reserved slug, combined pool below the summed need (detail names file, have, need), group below minimum (detail names group, have, need).
3. `route_key` outside `default`/archetypes halts; `route_key` never affects selection or slugs.
4. The shared `fixture-network` observations freeze green via the real CLI in a temp dir.
5. `build-pools.test.ts` is green; no other suite is touched.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts`
- `.claude/skills/arch-discover-providers/test/fixtures/observations-pools.json`
- `.claude/skills/arch-discover-providers/test/fixtures/config-pools.json`
- `.claude/workspaces/seo/satellite-network/lib/page-records.ts` (landed by U1; if absent, stop and return a mismatch)
- Copy pattern: the existing `qa-questions` freeze plus `checkPoolFile` branches
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `arch-discover-providers/scripts/build-pools.ts`, `arch-discover-providers/test/build-pools.test.ts`, `arch-discover-providers/test/fixtures/observations-pools.json`, `seo/satellite-network/test/fixture-network/00-network/pool-observations.json`. Prerequisites: U1 (lib, schemas) and U3 (`requiredPoolCounts` emits `page_records` needs) landed. No shared test resource.

Binding behavior:

- Import `assertValidPageRecord` plus `PageRecord` type from lib; load bans once via existing `loadPoolSmellBans`.
- `ObservationsFile` gains `page_records: PageRecordObservation[]`; `checkObservationsNonEmpty` includes it.
- `buildFiles`: validate each observation record with the lib check inside try/catch mapped to `POOLS_SCHEMA_INVALID` (record slug in detail); vocabulary-check `page_kind` (four record kinds) and `route_key` via entryError; then pool-level: duplicate slug/title case-insensitive, exact-string dangling group (`article` needs a `topic_hub` group, `comparison` needs a `topn_list` group), per-group minimums 3:1 and 2:1; freeze `{_schema_version:'1.0.0',records,sources}`.
- `frozenValidators` gains `'page-records'`; `checkPoolFile` gains the branch (schema, case-insensitive slug uniqueness); `readPoolFile` arrayKey map gains `'page-records':'records'`; `itemSourced` false.
- `expectedFiles`: `need.pool==='page_records'` accumulates a SUM per path (replace the max-only `put` for this def, keep max for the rest); label `page-records.json`; size failures read `page-records.json: have <n> need <sum>`.
- `assertPoolsSmellClean` already covers the new file through the U1 extractor; no second list.
- Fixtures: extend `observations-pools.json` with enough records to cover the summed need of `config-pools.json` (derive counts by running the build and reading the halt, never by hand-math alone); extend `fixture-network` observations the same way against its control config.

## 5. Do-not, reasons and exceptions

- Do not touch the generator, planner, briefs, schemas, lib, or docs: other units own them.
- Do not filter by `route_key`, suffix slugs, or split the frozen file per kind/route: the plan forbids all three.
- Do not weaken existing assertions: update counts/lists only for the one added file.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.
- Restated: other units' files stay out because waves share the lane; route filtering, suffixing, and splitting stay out because the plan forbids them; existing assertions stay strict because only the added file changes expectations; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Extend the types plus validators map plus a failing valid-freeze case (criterion 1).
2. Implement freeze, checks, and summed sizing to green it (criteria 1, 3).
3. Add the six negative cases test-first, one red/green round each (criterion 2).
4. Size both fixture observation files via build-halt feedback until green (criterion 4).
5. Run section 7 commands; repair only this unit's files. About 4 files, under 24 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=ce0e1b6550c7b1f96a034209234c829cf349d4f5
bun test ./claude/skills/arch-discover-providers/test/build-pools.test.ts
bun run hooks:parity && bun run contracts:verify
```

Plus the real CLI proof for criterion 4 (temp dir, paste exit plus file list):

```sh
bun ./claude/skills/arch-discover-providers/scripts/build-pools.ts --network-config .claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json --observations .claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json --output-dir "$(mktemp -d)/00-network"
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted results, including the CLI exit, the frozen file list, and the summed have/need line from one intentional short run.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
