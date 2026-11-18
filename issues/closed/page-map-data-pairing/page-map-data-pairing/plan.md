# Plan: page-map-data-pairing

`render-paragraph-coverage` stops walking `src/data/` (or `_approved/`). The census becomes map-driven: every `.page-map.json` entry's `data_file` claim is resolved, classified (skip or extract), and paired to its route's built page. Unmapped files are never opened; the `ANALYTICS_SINK_PATH` special case and the #458 fixtures that depended on the walk are deleted (test commit `fb620a1dc1` on the leaf branch).

## Decisions

- **D1**: `extractDataFiles(projectPath, compositionMapsPath)` keeps its signature but sources its file list from `.page-map.json`, not a directory walk. `runCoverage`'s call shape is unchanged. `skippedFiles` now means "map claims classified out", not "walked files rejected". The `src/data` existence guard and its `MISSING_INPUT` halt stay first, preserving the `halt-missing-src-data` fixture and the `halt-missing-page-map` precedence (data check before map read, same as today).
- **D2**: Claim resolution lives in `route-pairing.ts`, the module that already owns map reading and route pairing. `resolveDataFileClaims(projectPath)` returns `{ claims: Map<resolvedAbsPath, route>, skipped: SkippedFile[] }` after `readPageMap` (its `PageMapError` keeps mapping to `MISSING_PAGE_MAP` / `MANIFEST_SHAPE_MISMATCH`). `extractDataFiles` consumes `claims` + `skipped`; `pairDataFilesToRoutes` keeps its `(dataFiles, pages, projectPath)` signature and calls the same resolver, so the ambiguity set and route lookup are single-sourced. The map is read once per caller per run — deterministic, small.
- **D3**: Resolution rule. For `data_file` starting `src/data/`: when `src/data/_approved/` exists and the path lacks the `_approved/` segment, resolve to `src/data/_approved/<rest>`; otherwise resolve verbatim. A `data_file` outside `src/data/` resolves verbatim. No fallback: when the mirror dir exists and the resolved mirror file is absent, the claim is missing (criterion 2), even when the plain-spelling file exists.
- **D4**: Skip classification by spelling, before existence: resolved path ending `.ts` → `typescript data module`; basename starting `_` → `private data module`; first segment under `src/data/` equal `shared` → `shared projection`. Skipped claims land in `skippedFiles` and are exempt from the existence halt and from pairing. `data_file: null` produces no claim at all — it contributes nothing, including to `skippedFiles` (criterion 4).
- **D5**: Ambiguity is judged on the resolved absolute path over every non-null claim including skipped ones: two routes whose claims resolve to one file halt `PAIRING_AMBIGUOUS_ROUTE` — this is criterion 3's "resolves to the same file once" made enforceable, and it keeps today's duplicate-claim halt.
- **D6**: A non-skipped claim whose resolved file does not exist halts `PAIRING_UNMATCHED_FILE` naming the map path — thrown by the resolver, so it fires identically from the extract path and the pair path. A claim whose route normalizes to no built page keeps halting `PAIRING_UNMATCHED_FILE` in `pairDataFilesToRoutes` (existing code, unchanged semantics).
- **D7**: `extractDataFile` (per-file classification walk, composition bindings, literals, paragraph build) is untouched. Only the file inventory that feeds it changes.
- **D8**: The `ANALYTICS_SINK_PATH` constant, `walkFiles`, `readdirSync`-based inventory, and the `basename`/`relative` helpers only the walk used are deleted from `data-extractor.ts`. `INDEX.md` Algorithm step 3 and the Pairing section are rewritten to the map-driven contract; no other doc names the old walk.

## Read first

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` — the walk to replace (lines 53–110).
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` — map read, claim map, route pairing to extend.
- `.claude/skills/_shared/libraries/page-map/index.ts` — `readPageMap`, `PageMapError`, `normalizeRoute`, `toRepoRelativePosix`, `PageMapEntry`.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/types.ts` — `SkippedFile`, `RenderCoverageHalt`, halt codes.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts` — call order: context → html pages → extract → pair.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` — fixture runner; fixtures are test-side, committed in `fb620a1dc1`.
- `.claude/hooks/tests/page-map-data-pairing.test.ts`, `.claude/hooks/tests/approved-render-coverage.test.ts` — the committed proofs.
- `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs` — producer of `.page-map.json`; unchanged.
- `.claude/skills/dev-build-astro/scripts/approved-page-data.js` — mirror producer; unchanged.
- `docs/reference-index.md` (grounding index), `learnings/LESSONS.md` — grounding read; two lessons applied: `bun test` needs `./` prefix on file paths (done in all commands), `spyOn(fs, ...)` intercepts fs calls cross-module (used by the never-read case).

## Interfaces

- `resolveDataFileClaims(projectPath: string): { claims: Map<string, string>; skipped: SkippedFile[] }` — new export in `route-pairing.ts`; key is the resolved absolute file path, value the claiming route. Halts `MISSING_PAGE_MAP`, `MANIFEST_SHAPE_MISMATCH`, `PAIRING_AMBIGUOUS_ROUTE`, `PAIRING_UNMATCHED_FILE` (missing resolved file).
- `extractDataFiles(projectPath: string, compositionMapsPath: string): DataExtraction` — unchanged signature; `skippedFiles` fed from the resolver.
- `pairDataFilesToRoutes(dataFiles: DataFile[], pages: HtmlPage[], projectPath: string): Map<DataFile, HtmlPage>` — unchanged signature; internal claim source switches to the resolver; unmatched-page halt unchanged.

## Checklist

### Wave 1

- **U1 — map-driven census (lib)**. Owns `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts`, `route-pairing.ts`, `coverage-core.ts` (only if the extract/pair call shape needs adjusting — expect none). Implements D1–D8. Criteria: all five. Deletion of the sink constant and `walkFiles` included.
- **U2 — library doc**. Owns `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md`: line 2 contract ("every paragraph extracted from per-page `src/data/**/*.json`" → data files named by `.page-map.json`), Algorithm step 3 (walk → resolve claims, skip class, unmapped never read), Pairing section (resolved-file claims, mirror rule, missing-file halt, ambiguity on resolved path). No criterion; doc consistency only.

U1 and U2 share no path, no test resource, no dependency — same wave.

### Doc checklist

- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — rewritten per U2.
- No other doc affected: grep for `analytics.public`/`ANALYTICS_SINK`/render-coverage walk outside the library found only `arch-create-analytics-config` kit files (they own the sink path contract, unchanged) and `verification-gates.json`/`page-assembly-finalize.md` (producer-side, unchanged).

## Criterion proofs

Every proof command runs in the worktree. New tests were committed red-first in `fb620a1dc1`; red evidence below cites kept `akrogon run-check` logs (the `check <label>: <exit> <path>` receipts are in the leaf's `implementation/` logs).

### C1 — fixture whose `_approved/` holds `analytics.public.json` and `ui/*.json` beside page data pairs every mapped page and completes

- Proof: fixture `pass-approved-mirror-boundary` (new): `_approved/` holds `analytics.public.json`, `ui/menu.json`, `pages/home.json`, `pages/about.json`; working copies sit beside the mirror; `.page-bindings.json` claims `/` via `src/data/pages/home.json` (no `_approved/` segment, D3) and `/about` via `src/data/_approved/pages/about.json`. Expected: `status pass`, `checked_routes ["/", "/about"]`, `skipped_files 0`.
- Observation: real boundary is the fixture runner over `runCoverage`; state before = `PAIRING_UNMATCHED_FILE` on `_approved/analytics.public.json`, after = pass report with both routes checked. Product failure caught: the #651 halt on mirrored non-page JSON.
- Command: `bun run validators:verify-render-coverage-fixtures` (the existing runner; scoped check `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` also lists it inside the full tree). Size: seconds. Rerun trigger: any change under `render-paragraph-coverage/` or the fixture tree.
- Plan-time red: `check fixtures-suite: 1 .../check-fixtures-suite-1794988750236-1065388.log` — `FAIL pass-approved-mirror-boundary - halt PAIRING_UNMATCHED_FILE: .../src/data/_approved/analytics.public.json is not named by any .page-map.json entry`. Natural red, no break needed.

### C2 — mapped `data_file` missing, or route with no built page, halts `PAIRING_UNMATCHED_FILE`

- Proof (arm 1, missing file): fixture `halt-pairing-missing-file` (map claims `src/data/pages/missing.json`, absent) + unit test `a mapped data_file that does not exist halts PAIRING_UNMATCHED_FILE naming the file`. Observation: halt code and message naming the claimed file, thrown before pairing — the failure it catches is a silent pass over a declared-but-absent data file. Plan-time red (natural): `check pairing-tests: 1 .../check-pairing-tests-1794988746530-1063814.log` — `(fail) ... PAIRING_UNMATCHED_FILE naming the file` (old code extracted `home` and never threw); fixture `FAIL .../fixture - expected status halt, got pass` in the same suite log.
- Proof (arm 2, route without page): fixture `halt-pairing-no-built-page` (claims `ghost.json` for `/ghost`, no `dist/ghost/`) + unit test `a mapped data_file whose route has no built page halts PAIRING_UNMATCHED_FILE`. Plan-time state: passes on old code (existing arm) — deliberate break shown red: `check break-no-built-page: 1 .../check-break-no-built-page-1794988789939-1082968.log` — with `if (page === undefined)` neutralized the test fails `expect(received).not.toBeNull()`. Break reverted before commit.
- Conditions checked: "halt names the file" (asserted in message), "route without page halts even when the file exists" (arm-2 fixture carries `ghost.json` on disk), "missing-file halt precedes extraction" (unit test asserts `extractDataFiles` throws). Decision coverage: D6 both halt sites; the arm-1 halt fires before any `extractDataFile` call, recorded beside D6.
- Commands: `bun test ./.claude/hooks/tests/page-map-data-pairing.test.ts` and the fixture suite. Size: seconds each.

### C3 — `data_file` with or without `_approved/` resolves to the same file once when `_approved/` exists

- Proof: unit tests `a data_file without the _approved segment resolves through an existing mirror` (asserts the resolved `DataFile.file` is the `_approved/` path), `a mirrored data_file missing under _approved halts PAIRING_UNMATCHED_FILE with no plain fallback` (D3 no-fallback), `two spellings resolving to the same file claimed by two routes halt PAIRING_AMBIGUOUS_ROUTE` (D5, the "once" condition), the new case in `approved-render-coverage.test.ts` (`a data_file without the _approved segment resolves to the same saved revision once`, against the real `approved-page-data.js save` mirror), and the existing first case there (with-segment spelling, unchanged, stays green).
- Observation: state before = `PAIRING_UNMATCHED_FILE` on plain-spelling maps under a mirror; after = one `DataFile` at the `_approved/` path, paired once. Product failure caught: pre-mirror spellings breaking pairing, or duplicated census of one file. Plan-time red (natural): `check pairing-tests` — `(fail) ... resolves through an existing mirror` (old walk found no `pages/home.json` at root level → `dataFiles []`, expected `[_approved/...]`), `(fail) ... no plain fallback` (old code found nothing and did not throw → `error null`), `(fail) ... PAIRING_AMBIGUOUS_ROUTE` (old claim map keyed on raw spellings → `error null`), `(fail) ... resolves to the same saved revision once` (`PAIRING_UNMATCHED_FILE` on the old exact-string claim).
- Conditions checked: "once" (ambiguity over resolved path, D5), "when `_approved/` exists" (no-mirror case covered by `pass-restored`/`halt-pairing-*` fixtures that bind plain `src/data/` paths without a mirror), "no fallback to the working file" (D3 arm test).
- Command: `bun test ./.claude/hooks/tests/page-map-data-pairing.test.ts ./.claude/hooks/tests/approved-render-coverage.test.ts`. Size: seconds.

### C4 — `data_file: null` stays skipped and a `.ts` data file stays in `skippedFiles`

- Proof: unit tests `a data_file null entry stays skipped and a mapped .ts file stays in skippedFiles` (null contributes nothing; `tools/draft.ts` lands in `skippedFiles` with a typescript reason and is never paired) and `a mapped .ts data_file that does not exist still skips` (D4 skip-before-existence).
- Observation: `skippedFiles` membership is the only place a `.ts` claim surfaces; the failure caught is a `.ts` claim halting or being extracted as data. Plan-time state: first test passes on old code (walk-skips `.ts` for a different reason) — deliberate break shown red: `check break-ts-skip: 1 .../check-break-ts-skip-1794988796944-1084615.log` — removing the `.ts` walk-skip makes the file hit `JSON.parse` (`SyntaxError`, test fails). Break reverted before commit. Second test: natural red in `check pairing-tests` (`skippedFiles []`, expected `[tools/draft.ts]`).
- Conditions checked: null arm — cannot be shown red on a preserved-behavior test (a "break" of the existing `continue`-on-null makes no observable difference under the old walk, since no `.ts` exists on disk to extract); the observable difference is covered by the same test asserting `skippedFiles.length === 1` and `pairingError === null` (a null claim must not demand a file). Skip-before-existence (D4) covered by the absent-`.ts` case. Skip classes `shared/` and `_*` keep their existing reasons (D4) with no case change demanded by the criterion.
- Command: same `bun test` file. Size: seconds.

### C5 — a JSON file under `src/data/` that no page-map entry names is never read

- Proof: unit test `a JSON file under src/data that no page-map entry names is never read` — `spyOn(fs, 'readFileSync')` wraps `extractDataFiles`; asserts `dataFiles` is exactly `['src/data/pages/home.json']`, `skippedFiles` is empty, and no `readFileSync` call path ends in `analytics.public.json`, `ui/menu.json`, or `a-unmapped.json`; fixture `pass-approved-mirror-boundary` doubles as the report-level check (`skipped_files 0` despite two unmapped mirror files).
- Observation: the spy is the smallest real boundary that observes "never read" — a content assertion cannot distinguish "read then ignored" from "never read". Product failure caught: any residual inventory walk (the deleted mechanism). Plan-time red (natural): `check pairing-tests` — old walk extracted `a-unmapped.json` and `ui/menu.json` into `dataFiles` (expected `[home]` only).
- Conditions checked: "no page-map entry names" boundary (unmapped files at root and under `ui/`), "never read" vs "read and skipped" (spy on the real `readFileSync` call list, per the `spyOn(fs, ...)` cross-module lesson).
- Command: same `bun test` file. Size: seconds.

### Baseline greens the leaf keeps

- `bun run validators:verify-render-coverage-fixtures` — whole suite green at implement end (readiness proof at base was exit 0).
- `bun run test:approved-page-data` — mirror producer untouched; stays green.
- `bun test ./.claude/hooks/tests/approved-render-coverage.test.ts` — both cases green.
- `checks.cheap` (`bun run framework:verify:cheap`) is not a done-criterion proof; implement/verify owns it.

## Notes

- Design-vs-brief conflict: none found. The design's "reads `(route, data_file)` pairs … never walks unmapped files" is the brief's criteria 1 and 5 made mechanical.
- Known limit preserved: no gate proves an unbound JSON file was meant as a page (design limit; the census no longer sees unmapped files at all).
- No credentials, grants, paid or live stages: `env_names` is empty and `akrogon status` reported no `Missing:` lines; every proof is a local fixture or bun test.
- Shared-file note: sibling leaves (`built-link-orphans`, `schema-route-identity`, `pre-page-architecture`, `bfcache-window-events`, `astro-fence-reader`) own different gate surfaces; the only overlap risk is the fixture tree, a merge-order matter per the design.
- Red-check record: every planned test ran through `akrogon run-check`; natural reds above; two preserved-behavior tests got deliberate-break reds (`break-no-built-page`, `break-ts-skip`), reverted pre-commit; the `data_file: null` arm is recorded as a traced no-break case (see C4). Test commit: `fb620a1dc1`.
