# Brief U2: package-size-fits-pools check

## 1. Goal

Implement plan D2: a test that fails when the largest `package.size` in `satellite-network-config.schema.json` exceeds `contactPairs().length` or the `editorial-identities.json` record count, and passes on shipped data (brief done-criterion 2).

## 2. Numbered acceptance criteria

1. New test file `.claude/skills/dev-render-satellite/test/package-pool-size.test.ts` exists and is picked up by `bun test ./.claude/skills/dev-render-satellite/test/` (the existing `test:render-satellite` glob).
2. It parses `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`, extracts `package.size` enum values, and takes `Math.max`.
3. It reads `.claude/skills/arch-define-entity/data/editorial-identities.json` and takes `records.length`.
4. It imports `contactPairs` from `../../../../workspaces/seo/satellite-network/lib/satellite-vocabulary` (check the real relative path from the test dir: `.claude/skills/dev-render-satellite/test/` → `../../../workspaces/seo/satellite-network/lib/satellite-vocabulary`; verify with a read first).
5. Test asserts `maxSize <= contactPairs().length` and `maxSize <= identityCount` with messages naming all three numbers.
6. Negative tests: calling the same fit logic with a pair pool sliced to one below max size fails; an identity count one below max size fails. Extract a small pure `sizeFits(maxSize, pairCount, identityCount)` check inside the test file (or export nothing; keep it local) — do not add production code; the design says "the check and its test" are owned by this leaf and no runtime caller exists.
7. Passes: `bun test ./.claude/skills/dev-render-satellite/test/package-pool-size.test.ts`.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/render-page.test.ts` (existing test style: `bun:test`, `describe`, `expect`)
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (package.size enum at `properties.package.properties.size.enum`)
- `.claude/skills/arch-define-entity/data/editorial-identities.json` (`records` array)
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` (`contactPairs()` returns 16 pairs at HEAD)
- ponytail.md in the implement-issue skill folder: minimum code, no new abstractions.

## 4. Change list and needed interfaces

- Owns only: `.claude/skills/dev-render-satellite/test/package-pool-size.test.ts` (new file).
- Prerequisite already landed: `contactPairs()` returns 16 (8 profiles × 2 layouts); max package size is 15; identity pool is 20.
- Relative import from test dir to vocabulary: `.claude/skills/dev-render-satellite/test/` up to `.claude/` is `../../..`; so `../../../workspaces/seo/satellite-network/lib/satellite-vocabulary`. Repo root is 4 levels up (`../../../../`).

## 5. Do-not, reasons and exceptions

- Do not modify `satellite-vocabulary.ts`, the schema, or any production file — the check is a test, not shipped code.
- Do not create a script under `scripts/` or a `package.json` entry — the existing `test:render-satellite` glob already covers `bun test ./.claude/skills/dev-render-satellite/test/`.
- Do not hardcode 15/16/20 as the "expected" values; derive from the real files (the check must fail when the files drift).
- A mismatch (e.g., import path, schema shape differs) returns evidence to A instead of guessing.
- Restating: scope is one test file; anything else is a mismatch return.

## 6. Ordered steps

1. Read the read-first files; confirm the `contactPairs` import path and schema shape (ac 4).
2. Write the test file (ac 1-6): local helper `sizeFits`, three tests (positive on shipped data; pair-pool-too-small negative; identity-pool-too-small negative).
3. Run `bun test ./.claude/skills/dev-render-satellite/test/package-pool-size.test.ts` and paste the result (ac 7).

Advisory size: 1 file, under 10 turns.

## 7. Commands

`bun test ./.claude/skills/dev-render-satellite/test/package-pool-size.test.ts`

## 8. Done-when, evidence and report

The file exists, the positive test passes on shipped data, both negatives fail inside the test's own assertions (expect-style: `sizeFits(15, 14, 20)` returns false).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
