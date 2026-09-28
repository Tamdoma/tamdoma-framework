# Brief U5f: always freeze page-records.json (fix)

## 1. Goal

Fix the D1-pattern deviation in the U5 commit: freeze `pools/page-records.json` unconditionally like `qa-questions.json`, so record-less networks fail early and uniformly instead of halting late in the sitemap.

## 2. Numbered acceptance criteria

1. `buildFiles` always emits `pools/page-records.json` (zero records allowed structurally); empty observations halt `POOLS_SCHEMA_INVALID` on the sources rule exactly like an empty `qa-questions` array does today.
2. All 25 `build-pools.test.ts` cases stay green (adjusted only where the unconditional file changes expectations, with each adjustment justified in the report).
3. The valid-build file list still contains exactly one `pools/page-records.json`; the real CLI proof from U5 still exits 0 on the fixture-network observations.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (`buildFiles` qa-questions branch plus page-records branch)
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `build-pools.ts` (freeze branch only), `build-pools.test.ts` (expectation adjustments only). Starting state: this retained worktree already contains the U5 commit; build on it. Prerequisites: none beyond the tree state.

Binding fix: move the `page-records.json` `files.set` out of any emptiness conditional so it mirrors the `qa-questions.json` branch one for one (records mapped from observations, `sources` from `sourcesOf(observations.page_records)`). Keep every check (lib value check, duplicates, dangling groups, minimums, summed sizing, smell gate) exactly as they are. No new halt codes, no schema change.

## 5. Do-not, reasons and exceptions

- Do not touch fixtures, lib, schemas, or any other file: minimal fix.
- Do not weaken any negative case: adjustments are expectation-only and justified per case.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict, return a mismatch with file, line, and smallest fix; the exception is a revised brief from B.
- Restated: scope stays minimal because this is a surgical fix; negatives stay strict because only the unconditional file changes expectations; `issues/` stays out because the gate rejects it; mismatches return to B.

## 6. Ordered steps

1. Move the freeze out of the conditional (criterion 1).
2. Run the suite red/green and adjust only expectations the unconditional file changes, justifying each (criteria 1-2).
3. Re-run the real CLI proof on fixture-network observations (criterion 3).
4. Run section 7; repair only this unit's files. Under 10 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root:

```sh
export AKROGON_BASE=ce0e1b6550c7b1f96a034209234c829cf349d4f5
bun test ./claude/skills/arch-discover-providers/test/build-pools.test.ts
bun run hooks:parity && bun run contracts:verify
```

Plus the criterion-3 CLI proof:

```sh
bun ./claude/skills/arch-discover-providers/scripts/build-pools.ts --network-config .claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json --observations .claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json --output-dir "$(mktemp -d)/00-network"
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
