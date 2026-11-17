# Brief 1 (U1): meta-mapping H1 in the parser and in test-verify

## 1. Goal

SEO planning owns each page's exact H1 in `meta-mapping.md`. The shared parser returns it, and test-verify refuses a built page whose H1 differs from it. Plan decisions: D3, D4, D10.

- D3: the Quick Reference Table is `| Page URL | Title Tag | Meta Description | H1 |`, and each page detail block gains a `**H1**` row. `parseMetaMapping` returns `{route, title, description, h1, primary_keyword}`. The H1 cell is found by header name (a header cell equal to `h1`, case-insensitive), so no column order is assumed. A detail `**H1**` row fills a blank summary H1 exactly as the existing title and description enrichment works.
- D4: when the Quick Reference Table exists but has no H1 column, `parseMetaMapping` throws `MetaMappingError` whose `code` is `META_MAPPING_H1_MISSING` and whose message contains that code and the hint `rerun seo-planning`. Export the class. `meta-plan-summary.js` turns that error into its existing exit 2 `META_PLAN_UNREADABLE:<path>` stderr line plus the error message.
- D10: `assertPlanCorrespondence` in `test-meta-content-coverage-cases.ts` adds `if (planned.h1 && record.h1_first_nonempty_text !== planned.h1) citations.push(\`META_PLAN_MISMATCH:${record.route}:h1\`)`. This is exact equality on the extractor's whitespace-normalized text. The agent-run procedure `verify/meta-content-coverage.md` gains the same step, the FAIL code `META_PLAN_MISMATCH:<route>:h1`, a repairs-table row, and `h1` in its description of `plan` rows.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/skills/test-verify/test/meta-content-coverage.test.ts -t "returns the H1"` passes. Today it fails with `expected "Home Heading", received undefined`.
2. `bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts` prints `PASS meta-content-coverage spec-cases`. Today it fails at `plan h1 mismatch`.
3. `bun test --isolate ./.claude/skills/test-verify/test/meta-discovery-runner.test.ts` still passes. It seeds the cases script by replacing three text anchors, so `createRequire(import.meta.url)`, `join(__dirname, "extract-meta-slice.js")` and `function assertDiscoveryPaths(): void {` must stay verbatim.
4. Expected red, not yours to fix: `meta-content-coverage.test.ts` test `meta-plan-summary emits one enriched plan row per summary row on recorded mappings` reads old schema-spine recordings that have no H1 column. After your change it goes red with `META_PLAN_UNREADABLE`. Those recordings are re-recorded in a later wave. Report the red, and do not touch recordings or tests.

## 3. Read-first list

- `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` (the whole file, about 100 lines)
- `.claude/skills/_shared/libraries/meta-slice/meta-slice.md` (line 16 documents `parseMetaMapping`)
- `.claude/skills/test-verify/scripts/meta-plan-summary.js` (try/catch near line 61, parse at line 66)
- `.claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts` (`MetaMappingRecord`, `assertPlanCorrespondence`)
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` (steps 9 and 10 are title and description correspondence, copy their pattern)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `meta-mapping.js`: `class MetaMappingError extends Error` with `code`. Header scan finds the `h1` column index. Each row reads `h1` from that index, and detail-block field `h1` enriches it. Export `{ parseMetaMapping, normalizeRouteKey, MetaMappingError }`.
- `meta-plan-summary.js`: catch only `MetaMappingError` around the parse, then exit 2 as above. Do not catch anything else.
- `test-meta-content-coverage-cases.ts`: add `h1: string` to `MetaMappingRecord` and add the H1 line in `assertPlanCorrespondence`. Do not touch the `metaMapping` helper or the `runCase` calls. The planning commit already gave them the H1 column and the `plan h1 match`/`plan h1 mismatch` cases.
- `meta-content-coverage.md`: an H1 step after the description step, the FAIL code, the repairs row and the plan-row doc.
- `meta-slice.md`: the record now includes `h1`, plus the D4 refusal, in one or two lines.
- Prerequisites: none. Owned paths: the five files above only. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not edit any test file (`*.test.ts`, anything under `test/` or `tests/`). The tests are locked after planning. A wrong or red planned test is a mismatch you return with evidence.
- Do not edit the `metaMapping` helper, the `runCase` cases or the three seeding anchors in the cases script. The planning commit owns those, and `meta-discovery-runner.test.ts` depends on the anchors.
- Do not touch schema-spine recordings or test-audit-technical-seo files. Other units own them.
- Add no fallback: a missing H1 column throws and never defaults to `''`. The design refuses old mappings (S16).

Reasons restated: locked tests, anchor dependency, unit ownership, refuse-not-default. Exception: a revised brief from A.

## 6. Ordered steps

1. `meta-mapping.js`: implement D3 and D4. Run criterion 1.
2. `test-meta-content-coverage-cases.ts`: the type and the H1 line. Run criterion 2.
3. `meta-plan-summary.js`: the catch. Run the whole `meta-content-coverage.test.ts` and note that only the recorded-mappings test is red (criterion 4).
4. `meta-content-coverage.md` and `meta-slice.md`: the doc edits.
5. Run criterion 3. Commit with message `feat: carry the planned H1 through meta-mapping and verify it` and no trailer (no test file changed).

Advisory size: 5 files and under 20 turns.

## 7. Commands

Install first: `bun install --frozen-lockfile --backend=copyfile`.

- `akrogon run-check --name u1-parser -- bun test --isolate ./.claude/skills/test-verify/test/meta-content-coverage.test.ts`
- `akrogon run-check --name u1-cases -- bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts`
- `akrogon run-check --name u1-runner -- bun test --isolate ./.claude/skills/test-verify/test/meta-discovery-runner.test.ts`

## 8. Done-when, evidence and report

Done when criteria 1-3 pass and criterion 4 is the only red, each cited with its `check <label>: <exit> <path>` line. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
