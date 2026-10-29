# Plan: analytics-sink-skip

## Decisions

- D1: `extractDataFiles` skips exactly `src/data/analytics.public.json`, matched on the project-relative POSIX path via `toRepoRelativePosix(projectPath, file)` from `../../../page-map` — the same key `pairDataFilesToRoutes` uses for `.page-map.json` claims. One literal in the extractor names the committed sink path; the agreement test binds that literal to `container.public_id_sink.path.const` in `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`. Project-relative (not dataRoot-relative) also keeps the rule inert under `src/data/_approved` walks.
- D2: The skip branch sits after the `shared/` and `_*` guards and pushes `{file, reason: 'analytics public-ID sink'}` into `skippedFiles`. The analytics reason naming the contract satisfies Q6; the sink is a real JSON file and no earlier guard can match it, so branch order is inert.
- D3: Proof split per design: runner fixtures carry status/halt_code/skipped count; the direct bun test `.claude/hooks/tests/analytics-sink-skip.test.ts` carries reason, named halting file, and schema agreement over `extractDataFiles` + `pairDataFilesToRoutes`. No runner expectation extension, no new script.
- D4: Base-state colors per design red-first scope: `pass-analytics-sink-skipped` and test 1 are red at base (the repair); both halt fixtures and tests 2-3 are green at base (preserved negatives). Test 2's unmapped file is `a-unmapped.json` so it halts naming itself both before and after the fix; test 3's paired file sits at `pages/analytics.public.json` so only path-exactness distinguishes it.
- D5: `INDEX.md` step 3 gains the analytics sink skip in one line alongside the existing skip enumeration. No other doc enumerates skip reasons.

Open-for-the-plan questions in the design: none beyond Q6/Q7, answered by D1-D4.

## Read-first

- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — runner contract, algorithm step 3 (skip enumeration), report shape.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` — `extractDataFiles` walk, guard chain, `skippedFiles`.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` — `pairDataFilesToRoutes` halt on unclaimed data files (unchanged).
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/types.ts` — `SkippedFile`, `RenderCoverageHalt`.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` — `ExpectedFixture` supports `skipped_files` count; halt fixtures check code only.
- `.claude/skills/_shared/libraries/page-map/index.ts` — `toRepoRelativePosix`.
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` — `container.public_id_sink.path.const: src/data/analytics.public.json`.
- `.claude/hooks/tests/approved-render-coverage.test.ts` — existing direct-test pattern for these libs.
- `learnings/LESSONS.md` — `bun test <path>` needs `./` prefix; fixture `.tmp` writes must not live in committed trees (runner already temp-copies).

## Interfaces

- `extractDataFiles(projectPath: string, compositionMapsPath: string): DataExtraction` — signature unchanged; `skippedFiles` gains the analytics entry.
- `SkippedFile = { file: string; reason: string }` — unchanged shape; reason `'analytics public-ID sink'` (asserted to contain `analytics`).
- `toRepoRelativePosix(projectPath, absPath): string` — existing export, new import in `data-extractor.ts`.
- Report `skipped_files` already emits `{file, reason}` entries; runner `skipped_files` expectation already counts them.

## File/criterion checklist

Serial-solo: the only wave holds one unit, so A implements inline (no workers).

### Wave 1 — U1 (product + doc)

Owns:

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` — add `toRepoRelativePosix` import and the D2 skip branch (guard on the project-relative path).
- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — step 3 line records the analytics sink skip.

Committed test surfaces (this pass, before product code):

- `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-analytics-sink-skipped/` — pass site (copy of `pass-typed-payloads`) plus `src/data/analytics.public.json`; `expected.json` `{status: pass, checked_routes: ["/"], skipped_files: 1, skipped_paragraphs: 0}`.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-unmapped-json/` — same site plus `src/data/a-unmapped.json` unmapped; `{status: halt, halt_code: PAIRING_UNMATCHED_FILE}`.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-nested-same-name/` — same site plus `src/data/analytics.public.json` and `src/data/pages/analytics.public.json`; `{status: halt, halt_code: PAIRING_UNMATCHED_FILE}`.
- `.claude/hooks/tests/analytics-sink-skip.test.ts` — tests 1-3 below.

Depends on: nothing. Shared test resource: none (mkdtemp projects; fixture trees are disjoint copies).

## Criterion proofs

### C1 — sink at schema path skipped with analytics reason, stage passes

Observations:

- `render-coverage-fixtures` (`bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`) runs `pass-analytics-sink-skipped` end-to-end: pass site + real `analytics.public.json`, `.page-map.json` naming only home → expects `pass`, `checked_routes ["/"]`, `skipped_files 1`. Base-red output: `FAIL ... pass-analytics-sink-skipped - halt PAIRING_UNMATCHED_FILE: .../src/data/analytics.public.json is not named by any .page-map.json entry` (`check render-coverage-fixtures: 1 .../check-render-coverage-fixtures-1793223531333-2823115.log`). Size: seconds. Rerun: any change to `data-extractor.ts`, fixtures, or `pairDataFilesToRoutes`.
- `analytics-sink-skip-test` test 1: derives sink path from schema const, builds a mkdtemp project, asserts `dataFiles` is exactly `[src/data/pages/home.json]`, `skippedFiles` is one entry whose repo-relative path equals the schema const and whose reason contains `analytics`, and pairing does not throw. Base-red output: `expect(received).toEqual(expected)` showing `src/data/analytics.public.json` still in `dataFiles` (`check analytics-sink-skip-test: 1 .../check-analytics-sink-skip-test-1793223528813-2822986.log`). Product failure caught: sink extracted and halting pairing. Size: seconds.

Conditions checked:

- Skip key is project-relative (not dataRoot-relative): violation cases (dataRoot-relative match, or first-segment match) cannot exist at base because no skip exists; T1's red proves the missing behavior; the project-relative key is the only form that both fires here and stays inert for T3 — enforced by T3's red demonstration below.
- Reason names the analytics contract: red-demonstrated in violation run — basename-skip temp edit with reason `TEMP VIOLATION basename skip` failed `expect(reason).toContain('analytics')` (`check analytics-sink-violation-red: 1 .../check-analytics-sink-violation-red-1793223540062-2823386.log`), edit discarded.

### C2 — extra unmapped JSON still halts PAIRING_UNMATCHED_FILE naming that file

Observations:

- `render-coverage-fixtures` runs `halt-analytics-sink-unmapped-json`: real sink + mapped home + unmapped `a-unmapped.json` → halt `PAIRING_UNMATCHED_FILE`. PASS at base (same code halts on the first unmapped data file). Preserved-negative: green before and after.
- `analytics-sink-skip-test` test 2: pairing throws `RenderCoverageHalt` with `code PAIRING_UNMATCHED_FILE` and message containing `a-unmapped.json`. Green at base (`a-unmapped.json` sorts ahead of the sink, so it is the named file both ways); after the fix it still names the unmapped file while the sink is skipped. Product failure caught: skip swallowing real page data, or halt dropping the file name. Size: seconds. Rerun trigger: `data-extractor.ts`/`route-pairing.ts` changes.

Conditions checked:

- The skip fires only for the analytics reason, not for eligible JSON generally: violation case "skip all root JSON" cannot keep C1 green and C2 green only if `a-unmapped.json` were skipped — test 2 asserts it stays in `dataFiles`, and fixture 2 still demands the halt; a broad-skip edit fails both.

### C3 — same name at another census path not skipped; `shared`, `_*`, `_approved` unchanged

Observations:

- `render-coverage-fixtures` runs `halt-analytics-sink-nested-same-name`: real sink + `src/data/pages/analytics.public.json` unmapped → halt `PAIRING_UNMATCHED_FILE` (green at base: sink halts first; after fix the nested file halts with the same code).
- `analytics-sink-skip-test` test 3: `skippedFiles` does not contain `src/data/pages/analytics.public.json`, `dataFiles` does, pairing halts `PAIRING_UNMATCHED_FILE`. Product failure caught: basename-keyed skip hiding a same-named page file. Size: seconds.
- Preserved `shared`/`_*`/`_approved` rules: `pass-restored` fixture (`skipped_files: 2` from `shared/nav.json` + `_draft.ts`) and `approved-render-coverage.test.ts` stay green — untouched at base, still required to pass.
- Red demonstration (path-exactness): temp edit `name === 'analytics.public.json'` (basename) made test 3 fail `expect(skippedPaths).not.toContain('src/data/pages/analytics.public.json')` — `check analytics-sink-violation-red` log above; edit discarded.

### C4 — skipped path equals schema const

Observation: test 1 reads `container.public_id_sink.path.const` from `config-schema.yaml` and asserts the observed skipped file's repo-relative path equals it (with `toBe('src/data/analytics.public.json')` pinning the expected contract so a schema edit is caught, not followed silently). Base-red: covered by test 1's failing assertion. Product failure caught: extractor literal drifting from the analytics contract. A violation changing the extractor literal to `src/data/analytics-private.json` fails test 1's `skippedFiles[0].file` equality (the file placed at the schema path is no longer skipped).

## Docs affected

- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — step 3 skip enumeration gains the analytics sink line. No other agent or human doc enumerates these rules.

## Environment

`akrogon status` shows no `Missing:` env lines; the design names no credentials.
