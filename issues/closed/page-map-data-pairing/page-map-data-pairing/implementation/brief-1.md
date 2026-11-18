# Worker brief 1: map-driven census (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-map-data-pairing-u1` (detached at `7ef8e6f20a`).
Leaf: `page-map-data-pairing`. Plan decisions implemented: D1–D8.

## 1. Goal

Replace the `src/data/` directory walk in render-paragraph-coverage's `extractDataFiles` with `.page-map.json` `data_file` claims: resolve each claim, classify skips by spelling, halt on missing resolved files, and keep route pairing. Unmapped files are never read. The `ANALYTICS_SINK_PATH` special case and `walkFiles` are deleted.

## 2. Acceptance criteria

- `bun test ./.claude/hooks/tests/page-map-data-pairing.test.ts` → 8 pass, 0 fail.
- `bun test ./.claude/hooks/tests/approved-render-coverage.test.ts` → 2 pass, 0 fail.
- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` → every fixture PASS including `pass-approved-mirror-boundary`, `halt-pairing-missing-file`, `halt-pairing-no-built-page`.
- The planned tests are the contract; a planned test that stays red once the code is correct is a mismatch return, never a test edit. Workers write and edit no test.

## 3. Read-first

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` — the walk to replace (lines 53–110; `ANALYTICS_SINK_PATH`, `walkFiles`, `readdirSync`/`relative`/`basename` inventory pieces).
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` — map read (`readMap`), claim map, route pairing to extend.
- `.claude/skills/_shared/libraries/page-map/index.ts` — `readPageMap`, `PageMapError`, `normalizeRoute`, `toRepoRelativePosix`, `PageMapEntry`.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/types.ts` — `SkippedFile`, `RenderCoverageHalt`, `DataFile`.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts` — call order context → html pages → extract → pair.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns: `data-extractor.ts`, `route-pairing.ts`, `coverage-core.ts` (only if needed — expect no call-shape change).
Prerequisites landed: none. Shared test resources: none. Worktree created at `7ef8e6f20a`.

New export in `route-pairing.ts`:

```ts
resolveDataFileClaims(projectPath: string): { claims: Map<string, string>; skipped: SkippedFile[] }
```

- `claims` keys are resolved absolute file paths; values are the claiming route. Built from `readPageMap(projectPath)`; `PageMapError` keeps mapping to `MISSING_PAGE_MAP` / `MANIFEST_SHAPE_MISMATCH` via the existing `readMap` wrap.
- D3 resolution: for `data_file` starting `src/data/`, when `<project>/src/data/_approved/` exists and the path lacks the `_approved/` segment, resolve to `src/data/_approved/<rest>`; otherwise verbatim. `data_file` outside `src/data/` resolves verbatim. No fallback: mirror dir exists + resolved mirror file absent = missing claim.
- D4 skip classification before existence, on the resolved path: ends with `.ts` → `{file, reason: 'typescript data module'}`; basename starts `_` → `'private data module'`; first segment after `src/data/` equals `shared` → `'shared projection'`. Skipped claims go to `skipped`, exempt from existence halt and pairing.
- D5: two non-null claims whose resolved paths are equal halt `PAIRING_AMBIGUOUS_ROUTE` (covers skipped claims too — judge on the resolved path).
- D6: a non-skipped claim whose resolved file does not exist halts `PAIRING_UNMATCHED_FILE` with a message containing the resolved repo-relative POSIX path (e.g. `src/data/_approved/pages/about.json`).

`extractDataFiles(projectPath, compositionMapsPath)`: keep signature and the `src/data` `MISSING_INPUT` guard first. Then call `resolveDataFileClaims`, collect its `skipped` into `skippedFiles`, extract each claimed file via the existing `extractDataFile`, keep the `dataFiles.sort(localeCompare)` order. `skippedFiles` order = claim order. `DataExtraction` shape unchanged.

`pairDataFilesToRoutes(dataFiles, pages, projectPath)`: keep signature; source the claim map from `resolveDataFileClaims(projectPath).claims` instead of raw `data_file` strings; the `byRoute`/unmatched-page `PAIRING_UNMATCHED_FILE` halt is unchanged. The old "not named by any .page-map.json entry" arm becomes unreachable — remove it.

`coverage-core.ts`: unchanged unless a call needs adjusting.

`data-extractor.ts` deletions: `ANALYTICS_SINK_PATH`, `walkFiles`, the `pageDataRoot`/`readdirSync`/`relative`/`basename`/`toRepoRelativePosix` pieces only the walk used. `extractDataFile` and everything below it (walkNode, classify, paragraphs) is untouched.

## 5. Do-not

- Do not walk `src/data/` or `_approved/` for inventory — that is the bug class being removed. No fallback read of a plain-spelling file when the mirror dir exists (D3).
- Do not add skip categories, halt codes, or file existence tolerance beyond D3–D6.
- Do not touch `extractDataFile`'s classification walk, `handoff.ts`, `html-files.ts`, `paragraph-splitter.ts`, fixtures, or any test.
- Do not run `git stash` in any form; repo-wide stash is shared across worktrees.
- Do not change exported signatures (`extractDataFiles`, `pairDataFilesToRoutes`) — `coverage-core.ts` and the tests call them.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
- Restated: no test edits, no stash, no scope/interface changes without a revised brief.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. `route-pairing.ts`: implement `resolveDataFileClaims` (D2–D6); rewire `pairDataFilesToRoutes` onto it.
3. `data-extractor.ts`: replace the walk with claim-driven extraction; delete dead inventory code (D1, D8).
4. Run the three commands in section 7; all green.

Advisory size: ~3 files, under 15 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/page-map-data-pairing.test.ts`
- `bun test ./.claude/hooks/tests/approved-render-coverage.test.ts`
- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when / evidence / report

All three commands green; one commit on the worktree's detached HEAD containing only the unit's files; return the commit id plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
