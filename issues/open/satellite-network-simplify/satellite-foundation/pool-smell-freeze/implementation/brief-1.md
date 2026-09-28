# Brief-1: freeze-time pool-smell gate (unit U1)

## 1. Goal

Implement plan D1, D2, D3, D4: `build-pools.ts` runs the pool-smell rules over every pool it would freeze, reusing `_shared/scripts/pool-smell.ts` with no second copy of rules or ban path. Any failure halts with a typed error naming pool file, field and rule, and writes nothing.

## 2. Numbered acceptance criteria

1. `pool-smell.ts` exports `BanFile`, `loadPoolSmellBans()` and `poolCopyGroupsFromData(data)`; CLI output and `scanPools` results are unchanged (existing `pool-smell.test.ts` green).
2. Build path: a staged pool containing a `top-5-...` slug, a banned token, or above-threshold phrase repetition each halt with `HALT: POOL_SMELL_FAILED: <pools-relative path>: <field>: <rule>` and exit 1, with the output tree hash unchanged (zero writes).
3. `--check` path: smelly bytes already frozen on disk halt the same way with zero writes.
4. `build-pools.test.ts` gains negatives proving criteria 2 (three cases) and 3 (one case); each fails before the gate exists and passes after.

## 3. Read-first list

- `issues/open/satellite-network-simplify/satellite-foundation/pool-smell-freeze/plan.md` (D1-D4, AC1-AC2)
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (pattern to copy: `checkPoolFile` + `HaltError` usage, write loop at end of `main`)
- `.claude/skills/_shared/scripts/pool-smell.ts` (pattern to copy: `copyGroups`, `smellPoolValues`)
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` (pattern to copy: `expectHalt` + `structuredClone`-style mutation)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owns (no other unit touches these): `.claude/skills/_shared/scripts/pool-smell.ts`, `.claude/skills/arch-discover-providers/scripts/build-pools.ts`, `.claude/skills/arch-discover-providers/test/build-pools.test.ts`. Chunks that must land first: none. Shared resources: none.

Needed interfaces (from plan):

- `export interface BanFile { banned_tokens: string[]; phrase_patterns: string[]; phrase_repetition_threshold: number }`
- `export function loadPoolSmellBans(): BanFile` (reads the existing module-level `bansPath`)
- `export function poolCopyGroupsFromData(data: unknown): Array<{ field: string; values: string[] }>` (extract current `copyGroups` body; `copyGroups(filePath)` becomes parse plus delegate)
- Internal in `build-pools.ts`: `assertPoolsSmellClean(files: PoolFile[], outputDir: string): void` mapping each staged `file.body` through `poolCopyGroupsFromData` + `smellPoolValues(groups.values, bans)`, throwing `HaltError('POOL_SMELL_FAILED', relative(outputDir, file.path) + ': ' + field + ': ' + reason)` on the first failure. Call after the count checks before the mkdir/write loop, and in `runCheck` over disk-read files before `OK`. `citations.json` passes through the same helper (zero copy groups, always clean).

## 5. Do-not, reasons and exceptions

- Do not copy ban values, patterns, threshold, or the ban-file path into `build-pools.ts` or tests. Reason: criterion 1 forbids a second copy; the ban file is the single source. Exception: none.
- Do not change the `pool-smell.ts` CLI, `scanPools` results, `llm-tic-bans.json`, or `prepare-briefs.ts`. Reason: design exclusions; current callers must see identical results. Exception: none.
- Do not invent a new halt code. Reason: D3 fixes `POOL_SMELL_FAILED` to match the content-prep gate. Exception: none.
- Do not touch the fixture recording or subroutine docs. Reason: owned by other units. Exception: none.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface; the only exception is a revised brief from B authorizing that change.
- Restated: no copies because single source; no CLI/caller changes because design exclusions; no new code because D3; no sibling files because unit ownership; mismatch back because scope changes need B.

## 6. Ordered steps

Each step names file and criterion. Tests before code; show red then green.

1. `build-pools.test.ts` (criterion 4): add four negatives in the existing `expectHalt` style, mutating the valid fixtures without changing array lengths (so count checks still pass and only the smell gate fires): (a) one slug value to `top-5-leak-detection-tools`; (b) one slug value to a `SLUG_PATTERN`-valid value containing a banned token read live from the ban file (e.g. containing `delve`); (c) four `qa_questions` to distinct full questions sharing one five-word prefix with distinct valid slugs (repetition 1-51/54 > 0.05, records still unique); (d) `--check` case: build valid once, corrupt one frozen pool file with a banned-token value, expect `POOL_SMELL_FAILED` plus unchanged tree hash. Run: all four fail (red). Advisory size: about 3 files, under 12 turns.
2. `pool-smell.ts` (criterion 1): add the section-4 exports via extract-delegate; run `pool-smell.test.ts` green.
3. `build-pools.ts` (criteria 2, 3): add `assertPoolsSmellClean` plus both call sites; run the four negatives green and the full `build-pools.test.ts` green.
4. Run section-7 commands; commit only the three owned files.

## 7. Commands

Run `bun install` once in the worktree first. Then the changed-test command with the supplied base, plus the unit's targeted tests for red/green evidence:

```bash
export AKROGON_BASE=fa6c347b1a36444e4028c8ff7c7aff413db8b30b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts
bun test ./.claude/skills/_shared/scripts/pool-smell.test.ts
```

(`./` prefix required; without it bun matches zero tests green.) Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted red-then-green output and the section-7 commands green. No end-to-end artifact beyond the tests. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
