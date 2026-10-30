# Brief 3 — U3: page-map writer, schema, gate, shared lib (composition-page-map, wave 1)

## 1. Goal

Plan D2: every `.page-bindings.json` binding must carry `unit_id` (string or null); the kit writer refuses a missing/invalid one with `PAGE_MAP_BINDINGS_INVALID` and copies it into `.page-map.json`; the schema and `verify-page-map.js` shape-check require it; `_shared/libraries/page-map/index.ts` enforces it on reads.

Worktree: `/home/ivan/.akrogon/worktrees/framework/composition-page-map-u3` (checked out at the leaf HEAD `bf12372657`; install deps there first).

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs`: `assertEntryShape` throws `entryInvalid(index, 'unit_id must be a string or null')` when `entry.unit_id` is absent, not a string and not null (i.e. `entry.unit_id !== null && typeof entry.unit_id !== 'string'` → throw; but absent key also fails since `undefined` is neither — one check). `writePageMap` copies `unit_id: entry.unit_id` into each emitted entry.
2. `.claude/skills/dev-build-astro/kit/page-map.schema.json`: `unit_id` added to `required` and `properties` (`{ "type": ["string", "null"] }`).
3. `.claude/skills/dev-build-astro/scripts/verify-page-map.js`: `validateEntries` adds the same check (`entry.unit_id !== null && typeof entry.unit_id !== 'string'` → `PAGE_MAP_SHAPE_MISMATCH:<where>.unit_id: expected a string or null` — where an absent key also fails, since `undefined` is not string/null; one line). NOTE: another worker moves `normalizeRoute` out of this file to a new lib module and adds a require — stay out of the function-removal region (lines 10-21) and module.exports edits beyond what you need; your own region is `validateEntries` (~lines 55-80) and you must not touch the self-test `cases` array (already updated at HEAD).
4. `.claude/skills/_shared/libraries/page-map/index.ts`: `PageMapEntry` gains `unit_id: string | null`; `checkEntry` enforces `entry.unit_id !== null && typeof entry.unit_id !== 'string'` → `MANIFEST_SHAPE_MISMATCH` naming `.unit_id`; return object gains `unit_id`. `toRepoRelativePosix`, `normalizeRoute` untouched.
5. The three byte-identical writer copies are refreshed to the new kit bytes exactly: `.claude/skills/dev-build-astro/test/mpa-navigation/page-map-writer.cjs`, `.claude/skills/dev-build-emdash/test/fixture/page-map-writer.cjs`, `.claude/skills/dev-build-emdash/test/fixture-simple-banner/page-map-writer.cjs` (`cp` the kit file over each).
6. `node .claude/skills/dev-build-astro/scripts/verify-page-map.js --self-test` fully green (the two unit_id cases at HEAD now pass; all prior cases unchanged).
7. `bun test ./.claude/hooks/tests/writer-proof.test.ts -t "unit_id"` green (refusal + copy-through).
8. `bun run hooks:typecheck` or `bunx tsc --noEmit` scoped so `_shared/libraries/page-map/index.ts` compiles.

## 3. Read-first

- `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs` (whole file — `assertEntryShape`, `writePageMap`)
- `.claude/skills/dev-build-astro/kit/page-map.schema.json` (whole file)
- `.claude/skills/dev-build-astro/scripts/verify-page-map.js` (`validateEntries` ~lines 55-80 only; self-test already carries the unit_id cases)
- `.claude/skills/_shared/libraries/page-map/index.ts` (whole file — `PageMapEntry`, `checkEntry`)
- `.claude/hooks/tests/writer-proof.test.ts` — the `page-map writer unit_id contract` describe (~line 361)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- EDIT `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs`
- EDIT `.claude/skills/dev-build-astro/kit/page-map.schema.json`
- EDIT `.claude/skills/dev-build-astro/scripts/verify-page-map.js` (validateEntries only)
- EDIT `.claude/skills/_shared/libraries/page-map/index.ts`
- OVERWRITE 3 writer copies byte-identical to the kit file (see criterion 5)

The writer's `main` already prints `PAGE_MAP_BINDINGS_INVALID: <detail>` on `entryInvalid` — no CLI change needed.

## 5. Do-not

- Do not touch `normalizeRoute`, `walkHtmlFiles`, `routeFromFile`, `verifyDist`, `dataRouteFindings`, self-test `cases`/`PASS_MAP` in `verify-page-map.js` — another worker owns the move; self-test cases were written in the test commit.
- Do not write or edit tests — a red or wrong planned test is a mismatch returned to A.
- Do not update `.page-bindings.json` / `.page-map.json` fixture data — that is unit U4 in wave 2.
- Do not hand-edit the three writer copies — copy the kit file bytes.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief from A authorizing that change. Restated: these exclusions bind; the only override is a revised brief.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Writer `assertEntryShape` + `writePageMap` (criterion 1).
3. Schema (criterion 2).
4. `validateEntries` (criterion 3).
5. `index.ts` type + checkEntry (criterion 4); run the typecheck.
6. Copy kit bytes over the three fixture copies (criterion 5); `diff` to confirm identical.
7. Run the targeted commands; `node --check` edited scripts; commit.

Advisory size: 6 files, under 30 turns.

## 7. Commands

Targeted: `cd /home/ivan/.akrogon/worktrees/framework/composition-page-map-u3`:
- `node .claude/skills/dev-build-astro/scripts/verify-page-map.js --self-test` (must be fully green)
- `bun test ./.claude/hooks/tests/writer-proof.test.ts -t "unit_id"` (must be green)
- `bun run hooks:typecheck` (full repo typecheck; if slow, scope it: `bunx tsc --noEmit .claude/skills/_shared/libraries/page-map/index.ts` plus the repo's normal library typecheck if one exists — name what you ran)

## 8. Done-when, evidence and report

`unit_id` required at writer, schema, gate and shared reader; copies byte-identical; commands green; commit on detached HEAD; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
