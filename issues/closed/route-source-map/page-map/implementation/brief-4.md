# Brief-4: map-only pairing (C1, C2, C3, C4, C6)

## 1. Goal

Rewrite render-coverage pairing to use `.page-map.json` as the only source (plan D5, D6).
Prerequisites landed: F2 shared lib at `.claude/skills/_shared/libraries/page-map/index.ts`.
This unit owns `render-paragraph-coverage/scripts/lib/{route-pairing.ts,types.ts,coverage-core.ts,handoff.ts}`
and one allowlist line in `.claude/hooks/tests/validate-handoff-schema.test.ts`.

## 2. Numbered acceptance criteria

- A1: `pairDataFilesToRoutes(dataFiles, pages, projectPath)` pairs each data file with the map entry
  whose `data_file` equals the file's repo-relative POSIX path (via `toRepoRelativePosix`), then
  resolves the entry route to a built page via `normalizeRoute`. Miss on either step throws
  `PAIRING_UNMATCHED_FILE`; two entries claiming one data file throws `PAIRING_AMBIGUOUS_ROUTE`;
  a missing map surfaces as `MISSING_PAGE_MAP` (map the shared `PageMapError` codes to
  `RenderCoverageHalt`).
- A2: `customMapRoute`, `templateMapsContainSlug`, `finalSegmentMatch`, `HOME_SLUGS`, and the local
  `normalizeRoute` are deleted; no reference to composition maps or final segment remains in
  `route-pairing.ts` (grep proof).
- A3: `types.ts` adds `MISSING_PAGE_MAP` to `HaltCode`; `coverage-core.ts` passes the project path
  (for map resolution) into pairing; `handoff.ts` removes `composition_maps_path` from
  `CoverageContext` and its reader.
- A4: The stale `render-paragraph-coverage/scripts/lib/handoff.ts:composition_maps_path` line is
  removed from `KNOWN_RUNNER_KEY_DEFECTS` in `validate-handoff-schema.test.ts`, and
  `bun test --isolate ./claude/hooks/tests/validate-handoff-schema.test.ts` passes. NOTE: the command
  needs the `./` prefix (repo lesson: without it bun matches zero tests green).
- A5: Existing render fixtures are NOT migrated here (later unit owns them); this unit proves pairing
  with a throwaway `/tmp` project (map plus two data files plus two dist pages, one nested) driven
  through `runCoverage` with a minimal handoff pair, then deletes it.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u4/.claude/skills/_shared/libraries/page-map/index.ts` (landed F2 API: import it)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u4/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` (rewrite target)
- Same dir: `types.ts`, `coverage-core.ts`, `handoff.ts` (edit targets)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u4/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` (handoff shape for the A5 probe; do not edit)
- Plan D5/D6 plus interfaces: `/home/ivan/Work/infra/tamdoma/framework/issues/open/route-source-map/page-map/plan.md`
- This skill folder's `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files: the four lib files plus the one test allowlist line. Recorded prerequisite: F2 commit landed.

```ts
import { normalizeRoute, readPageMap, toRepoRelativePosix, PageMapError } from '../../../page-map/index.js';
```

Check the actual F2 export names/spelling in the worktree before importing (mismatch back to B if the
API differs from the plan). `pairDataFilesToRoutes(dataFiles: DataFile[], pages: HtmlPage[], projectPath: string)`.
`readPageMap` throws `PageMapError`; catch and rethrow as
`new RenderCoverageHalt(error.code === 'MISSING_PAGE_MAP' ? 'MISSING_PAGE_MAP' : 'MANIFEST_SHAPE_MISMATCH', error.message)`.
`coverage-core.ts` calls `pairDataFilesToRoutes(dataFiles, pages, context.project_path)`.

## 5. Do-not, reasons and exceptions

- Do not touch `data-extractor.ts`, `verify-fixtures.ts`, fixtures, or docs: owned by other units.
  Exception: none.
- Do not keep a composition-maps fallback "just in case": the plan makes the map the only source and
  grep must prove removal. Exception: a revised brief from B.
- Do not change `PageMapError` or the shared lib: landed contract. Return a mismatch with evidence
  instead. Exception: a revised brief from B.
- Restated: no adjacent files (unit ownership), no fallback retention (deletion is the point), no
  shared-lib edits without a revised brief (contract freeze).

## 6. Ordered steps

1. Read F2's actual exports plus the four lib files. Update `types.ts`, `handoff.ts`,
   `coverage-core.ts` (A3).
2. Rewrite `route-pairing.ts` (A1, A2); grep the file for `composition` and `finalSegment` to prove
   removal.
3. Remove the allowlist line; run the A4 test file with `./` prefix.
4. Build the `/tmp` probe project plus handoff pair; run `runCoverage` through bun for pass, missing
   entry (`PAIRING_UNMATCHED_FILE`), and missing map (`MISSING_PAGE_MAP`); delete the probe (A5).
5. Run install plus section 7 commands.

Advisory size: 5 files, under 16 turns.

## 7. Commands

Run in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u4`:

```bash
bun install
export AKROGON_BASE=807730e90727a6c2323243255d8ee2e5d9ad4891
bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts
bun run hooks:parity && bun run contracts:verify
```

The first test command is this unit's targeted proof, not the full suite.

## 8. Done-when, evidence and report

Done when A1-A5 hold with pasted command results. Commit only the five touched files on the detached
worktree and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
