# Plan: impeccable-pass-two

Remove the pass-2 subroutine and its halt from the impeccable design audit. Debate off; synthesized from brief + locked design (operator "2a").

## Interpretation note for review

The brief deletes `subroutines/validation/anti-ai-design-smell.md`, but that file also carries the pass-1 procedure the decision keeps. Resolution: delete the file, inline pass 1 into `SKILL.md` (D1). "Its halt rule from the contract" is read as removing pass 2 from the contract library, which requires deleting the seven `binds_to_pass: 2` advisory heuristics and all `pass_2_applicability` fields — otherwise `INDEX.md` still references pass 2 and fails done-criterion 1 (D2).

## Decisions

- **D1 — Whole-skill conversion.** Delete `subroutines/validation/anti-ai-design-smell.md` and the now-empty `subroutines/` tree. Inline the pass-1 procedure (inputs, rule loading, severity table, artifact resolution, browser evidence, waivers, failure record, halt list) into `SKILL.md`. Drop `routes:` frontmatter and `context_loading.targets.subroutines`; keep `mode: conditional`, `always` libraries, and `targets.full: {libraries: []}` — library-injection blocks when `full` is absent and no route entries resolve. Execution logs record `Route: whole-skill` (valid only with no `subroutines/` dir).
- **D2 — Contract goes single-pass.** Delete `heuristics/` (7 files, all `binds_to_pass: 2`, bodies say "Pass 2 judges"), `two-pass-audit.md`, `fixtures/06-pass-2-halt/`, `fixtures/pass-2-stability.json`. In `INDEX.md`: drop the 7 advisory table rows and YAML entries, drop `pass_2_applicability` from the 8 remaining entries, rewrite Severity Contract (drop the advisory paragraph) and Pass Contract (single pass), keep `binds_to_pass: 1`. Strip `pass_2_applicability:` from the 8 `rules/*.md` frontmatters. `caveat.md`: drop the pass-2 HALT paragraph. `NOTICE.md`: drop "pass-2 HALT integration" from the adaptations line.
- **D3 — Keep the `anti-ai-design-smell` emitter name** in `MISSING_INPUT`, `VALIDATION_FAIL`, `VALIDATION_OK` halt codes. Only the pass-2 `VALIDATION_BLOCKED` halt is removed. Renaming the emitter changes pass-1 behavior, which the decision keeps unchanged; quickref already documents the name.
- **D4 — Rename fixture `04-non-applicable-svg-slot` → `04-non-renderable-svg`.** Keeps the non-HTML input-resolution case; `expected.json` drops pass-2 fields; `fixtures/INDEX.md` row repurposed to "non-renderable artifact resolves without pass-1 findings". Existing numbering gaps (10, 13) mean no renumber.
- **D5 — Scrub stale pass-2 claims outside the named files.** `design-create-components` and `design-create-mockup` `subroutines/validation/visual-validation.md` both claim the gate "keeps pass 2 in VALIDATION_BLOCKED mode" — remove that clause. `kit/quickref.md`: drop the subroutine path and the pass-2 line, keep the halt-code note. Remove `subroutines: [validation/anti-ai-design-smell]` from audit phases in 5 blueprints (18 sites): `landing-pages/advertising-landing-page.md` (4), `seo/satellite-network.md` (2), `website/ecommerce-website.md` (4), `website/local-business-website.md` (4), `website/national-brand-website.md` (4). The phase parser ignores `subroutines:` (dispatch is `route:` → `routes:`), but the annotation references a deleted file.
- **D6 — `run-fixtures.ts` pass-2 removal.** Drop `Pass2Applicability` type, `pass_2_applicability`/`pass_2_halt`/`pass_2_non_applicable_reason` from `Expected`, `pass_2_applicability` from `ContractRule`, the `pass2Blocked` constant, the three pass-2 comparisons in `runCase`, and pass-2 fields from `readInput` (keep html/svg file selection). Drop `'advisory'` from `Severity`. Blueprint smokes and `runPitchNonApplicableSmoke` unchanged.
- **D7 — Regenerate `context-loading-coverage.md`** via `bun run hooks:verify-libraries` (the scanner rewrites the file; the skill's row loses the subroutine target).

## Interfaces

- `impeccable-audit.json` output contract loses `pass_2_applicability` and `pass_2_non_applicable_reason` per-rule fields. No TypeScript consumers exist; documented in `SKILL.md`.
- No new interfaces. `run-fixtures.ts` type changes are internal.

## Read-first

- `.claude/skills/test-audit-design-impeccable/SKILL.md` and `subroutines/validation/anti-ai-design-smell.md` (procedure source for the inline)
- `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`, `caveat.md`, `NOTICE.md`, `two-pass-audit.md`
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`, `kit/quickref.md`
- `.claude/hooks/infrastructure/handoff-route.ts`, `subroutine-registry.ts` (route resolution)
- `.claude/hooks/validation/validate-log-route.ts` (`Route: whole-skill` rule)
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (`targets.full` requirement)
- `.claude/hooks/tests/scan-context-loading.ts` (coverage regeneration)
- `.claude/workflow/skill-shape-contract.md` (routes/subroutines contract)
- The 5 blueprint files and 2 `visual-validation.md` files listed in D5

## Ordered checklist

| # | Change | Criterion |
|---|---|---|
| 1 | Delete `subroutines/validation/anti-ai-design-smell.md` + `subroutines/` tree; `heuristics/`; `two-pass-audit.md`; `fixtures/06-pass-2-halt/`; `fixtures/pass-2-stability.json` | 1 |
| 2 | `INDEX.md`: drop advisory rows/entries, `pass_2_applicability`, rewrite Severity + Pass Contract | 1 |
| 3 | `caveat.md`, `NOTICE.md`: remove pass-2 sentences | 1 |
| 4 | Strip `pass_2_applicability:` from 8 `rules/*.md` frontmatters | 1 |
| 5 | `SKILL.md`: drop `routes:` + `targets.subroutines`, inline pass-1 procedure, update description/subroutine table/dispatch section/checklist/output table | 1, 2 |
| 6 | `kit/quickref.md`: drop subroutine path + pass-2 line | 1 |
| 7 | Both `visual-validation.md`: remove VALIDATION_BLOCKED clause | 1 |
| 8 | 5 blueprints: remove `subroutines: [validation/anti-ai-design-smell]` (18 sites) | 1 |
| 9 | Rename fixture 04 → `04-non-renderable-svg`; update `expected.json` + `fixtures/INDEX.md` | 2 |
| 10 | `run-fixtures.ts`: D6 edits | 2, 3 |
| 11 | `bun run hooks:verify-libraries` regenerates coverage doc | 3 |
| 12 | Verify (below) | 2, 3 |

## Verification

- `bun run test:audit-design-impeccable` — fixture suite green: pass-1 findings only, no `pass_2_halt` expectations, renamed 04 passes, blueprint smokes pass. This is the criterion-2 fixture audit run.
- `bun run hooks:verify` and `bun run contracts:verify` — criterion 3.
- `bun run skills:scan` — no `routes_field` finding (skill no longer partitioned).
- Grep sweep: `pass.?2|pass_2|VALIDATION_BLOCKED` over `.claude/` returns only `test-audit-backlink-portfolio`/`humanizer-contract` hits (different contract, out of scope). `anti-ai-design-smell` remains only as the halt-code emitter name in `SKILL.md`/`quickref.md` (D3) and historical issue files.

## Open limitation

No model-judgment design audit remains. Reintroducing pass 2 when a runtime can enforce structured output is new work; the deleted heuristics and prompt are recoverable from git history.
