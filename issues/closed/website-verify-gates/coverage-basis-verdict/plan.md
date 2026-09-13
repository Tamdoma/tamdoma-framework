# Plan — coverage-basis-verdict (direct synthesis, debate off)

## Decisions

- **D1 — `coverage_basis` is a structured object, not a string.** Shape: `{ scope: "census" | "sample", surface: string, renditions: string[] }`. `scope` is the controlled vocabulary the brief names (sample vs census); `surface` names what was searched (routes, records, files); `renditions` names which representations of one logical source were checked. Structured beats freeform because the sample/census distinction is the honesty-critical bit and an enum makes it non-skippable. Same shape in the JSON schema and the log contract.
- **D2 — The report validator is the existing AJV check on the redirect-continuity report.** `redirect-coverage-report.schema.json` + the schema gate inside `verify-redirect-continuity.ts` is the only machine-checked verdict report in test-verify. Add `coverage_basis` to `required`, populate it in `verifyRedirectContinuity`, and export a `validateCoverageReport` function so the CLI path and the fixture test share one validator. No new validator is built — the design names "the report validator" (existing), and criterion 3 maps exactly onto this flow.
- **D3 — Subroutine docs get one appended contract line each.** Every `subroutines/verify/*.md` (14 files) gains a `coverage_basis` instruction naming its concrete scope/surface/renditions. Edits are appended lines, not rewrites — sibling `render-census-and-meta` owns `render-coverage.md` and `meta-content-coverage.md` content changes, so minimal diffs cut merge collisions.
- **D4 — The verdict contract lives in three docs.** `verification.md` gains a `## Verdict Contract` section after the subroutine list; `test-verify/SKILL.md` Step 4 and Return Format require the `coverage_basis` line; `validation.md` explicit-verification section states the requirement and the rejection rule. Brief cites `verification.md:32-37` as the verdict contract — those lines are the recommended-subroutine list today; the contract section is added adjacent to it. Stale line ref noted for review, not a design conflict.
- **D5 — Shared-library JSON reports stay untouched.** `image-slot-coverage` and `mockup-paragraph-coverage` are `_shared` libraries outside the owned list (mockup library is sibling-owned). Their `.image-coverage.json` / `.mockup-coverage.json` reports carry no `coverage_basis`; the subroutine log carries the qualifier per contract. Recorded as a limitation, not silently fixed.

## Read first

1. `issues/open/website-verify-gates/coverage-basis-verdict/{brief,design}.md`
2. `.claude/skills/test-verify/SKILL.md` — Step 4 log contract and Return Format (the report contract)
3. `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` — `CoverageReport` interface (:44), `verifyRedirectContinuity` (:336), CLI schema-validation block (:385)
4. `.claude/skills/test-verify/schemas/redirect-coverage-report.schema.json`
5. `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — `test`/`assert`/`expectThrow` helpers, `createFixture`
6. `.claude/workflow/orchestrator/verification.md` and `.claude/docs/validation.md` — insertion points
7. `issues/chart/website-run-defects/INTAKE.md:840-870` — original R7 wording (scope qualifier travels with the verdict)

## Required interfaces

- `verifyRedirectContinuity(inputs: VerifyInputs): CoverageReport` — existing; `CoverageReport` gains `coverage_basis`.
- `validateCoverageReport(report: unknown): void` — new export in `verify-redirect-continuity.ts`; compiles `redirect-coverage-report.schema.json` via Ajv and throws `Coverage report schema validation failed: {...}` on failure. CLI `import.meta.main` block calls it; fixtures import it.
- Fixture helpers already present: `test(name, fn)`, `assert(cond, msg)`, `expectThrow(fn, text)`, `createFixture()`.

## Ordered checklist

- [ ] **C1a** `.claude/workflow/orchestrator/verification.md`: add `## Verdict Contract` — every test-verify verdict carries `coverage_basis` (`scope`, `surface`, `renditions`); a verdict without it is invalid; machine-checked reports enforce it by schema.
- [ ] **C1b** `.claude/skills/test-verify/SKILL.md`: Step 4 requires a `coverage_basis` line in the log; Return Format shows `coverage_basis: scope=<census|sample>; surface=<...>; renditions=<...>` under the verdict line.
- [ ] **C1c** `.claude/docs/validation.md`: explicit-verification section states the `coverage_basis` requirement and that the report validation rejects verdicts lacking it.
- [ ] **C2a** `redirect-coverage-report.schema.json`: add `coverage_basis` to `required` + `properties` (object, `additionalProperties: false`, required `scope`/`surface`/`renditions`; `scope` enum `["census","sample"]`; `surface` minLength 1; `renditions` array minItems 1 of minLength-1 strings).
- [ ] **C2b** `verify-redirect-continuity.ts`: extend `CoverageReport`, populate `coverage_basis` in `verifyRedirectContinuity` (`scope: "census"`, surface = crawled-200 inventory vs approved map, renditions = `public/_redirects`, `dist/_redirects`, rebuilt dist file tree), extract + export `validateCoverageReport`, call it from the CLI block.
- [ ] **C2c** All 14 `subroutines/verify/*.md`: append a `coverage_basis` line with each subroutine's concrete scope/surface/renditions (e.g. render-coverage: sample — one page per template type plus custom-layout pages, built HTML rendition; nav-render-coverage: census of typed panels, sampled nested labels/hrefs).
- [ ] **C3** `verify-redirect-continuity-fixtures.ts`: add two tests — `validateCoverageReport` throws `Coverage report schema validation failed` on a report missing `coverage_basis`; passes on the report returned by `verifyRedirectContinuity`. Also assert the produced report's `coverage_basis.scope === "census"`.

## Verification

- `bun run test:redirect-continuity` — tsc strict + fixture run (covers C2a/C2b/C3).
- `bun run hooks:parity && bun run contracts:verify` — configured `checks.test`.
- `bun run skills:scan` — SKILL.md body edit sanity.
- `grep -L coverage_basis .claude/skills/test-verify/subroutines/verify/*.md` — empty output proves all 14 subroutine docs carry the field.

## Risks

- **R1** Enforcement is partial by design: only the redirect-continuity JSON report is schema-rejected without `coverage_basis`; the 13 log-form verdicts and the two shared-library JSON reports rely on the contract. This is the honest open limitation — flag in the leaf report.
- **R2** Merge overlap with `render-census-and-meta` on `render-coverage.md` / `meta-content-coverage.md`; appended-line edits minimize but do not eliminate conflict risk. Second merger resolves.
- **R3** `test-meta-content-coverage.ts` is an unreferenced internal fixture runner producing `{verdict, citations}` — not a report contract; left unchanged.
