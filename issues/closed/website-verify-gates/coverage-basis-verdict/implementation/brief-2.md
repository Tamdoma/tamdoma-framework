# Brief 2 — report validator: schema, verifier, fixtures

## 1. Goal

Make the redirect-continuity coverage report carry `coverage_basis` and make its schema validation reject reports lacking it. Plan D1, D2. Code + tests.

## 2. Acceptance criteria

1. `.claude/skills/test-verify/schemas/redirect-coverage-report.schema.json` requires `coverage_basis`: object, `additionalProperties: false`, required `scope`/`surface`/`renditions`; `scope` enum `["census","sample"]`; `surface` string minLength 1; `renditions` array minItems 1 of strings minLength 1.
2. `verify-redirect-continuity.ts`: `CoverageReport` interface gains `coverage_basis`; `verifyRedirectContinuity` populates it (`scope: "census"`, surface naming the crawled-200 inventory vs approved map, renditions naming `public/_redirects`, `dist/_redirects`, and the rebuilt dist file tree); a new exported `validateCoverageReport(report: unknown): void` compiles the schema and throws `Coverage report schema validation failed: {...}`; the CLI `import.meta.main` block calls it instead of the inline Ajv block.
3. `verify-redirect-continuity-fixtures.ts` gains tests: `validateCoverageReport` throws `Coverage report schema validation failed` on a report missing `coverage_basis`; it accepts the report returned by `verifyRedirectContinuity`; the produced report's `coverage_basis.scope === "census"`.
4. `bun run test:redirect-continuity` passes (tsc strict + fixtures).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/website-verify-gates/coverage-basis-verdict/plan.md` (D1, D2)
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` — `CoverageReport` (~line 44), `verifyRedirectContinuity` (~line 336), CLI schema block (~line 385)
- `.claude/skills/test-verify/schemas/redirect-coverage-report.schema.json`
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — `test`, `assert`, `expectThrow`, `createFixture` helpers
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

- `redirect-coverage-report.schema.json`: add `coverage_basis` to `required` and `properties` per criterion 1.
- `verify-redirect-continuity.ts`:
  - `CoverageReport` gains `coverage_basis: { scope: "census" | "sample"; surface: string; renditions: string[] }`.
  - `verifyRedirectContinuity` returns `coverage_basis: { scope: "census", surface: "every crawled-200 URL classified against the approved redirect map and every emitted _redirects rule", renditions: ["public/_redirects", "dist/_redirects", "rebuilt dist file tree"] }`.
  - Extract the CLI's inline Ajv compile into `export const validateCoverageReport = (report: unknown): void => { ... }` throwing `Coverage report schema validation failed: ${JSON.stringify({ reportSchema, errors: validate.errors })}`; CLI calls it.
- `verify-redirect-continuity-fixtures.ts`: add the three assertions from criterion 3 using existing `test`/`assert`/`expectThrow`/`createFixture`; build the missing-field report by deleting `coverage_basis` from a produced report.

## 5. Do-not, reasons and exceptions

- Do not change verdict logic, error strings, or rule parsing — only the report shape and validation extraction.
- Do not touch subroutine markdown or contract docs — brief-1 owns them.
- Do not touch shared libraries or other schemas — outside leaf ownership.
- Do not weaken `additionalProperties: false` or make `coverage_basis` optional — criterion 3 depends on rejection.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Write the failing fixture tests first (criterion 3) — run `bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` and show red.
2. Schema change (criterion 1).
3. Script changes (criterion 2) — green.
4. `bun run test:redirect-continuity` — full pass (criterion 4).

Advisory size: 3 files, under 15 turns.

## 7. Commands

```bash
bun run test:redirect-continuity
AKROGON_BASE=0a8353c6cd8a309ceecd5e2e6e7d6662a91ba2c2 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All four criteria hold with pasted command output. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
