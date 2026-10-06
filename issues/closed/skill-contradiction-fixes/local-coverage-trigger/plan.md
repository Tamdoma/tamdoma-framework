# Plan: local-coverage-trigger

One-condition page rule for the local-business coverage check: `business_scope` PLB or SAB, `industry` in plumbing|hvac|electrical|roofing, and at least one page with pageType `SERVICE` (normalized `service`). The `homepage` and `industry-detail` conditions are removed because the IA never writes those pageTypes — it writes `CUSTOM`/`SERVICE`. The check currently can never fire. `pagetype-forms` is merged (`14e8e0943`), so IA emits the new forms at this base.

## Read-first paths

- `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` — verifier, `rowIsSatisfied` at ~141
- `.claude/skills/design-create-components/kit/contracts.md` — sentence :110, rows :123-124, classifier rules :114-118
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` — step 3.7, precondition at :170
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — step 2.6c trigger sentence at :198
- `.claude/skills/design-create-components/kit/fixtures/local-business-coverage/` — four fixtures + README.md
- `.claude/skills/design-create-components/test/coverage-runner-aggregation.test.ts` — pins fixture names
- `.claude/skills/arch-create-ia/kit/architecture-template-physical-location-business.md:35-40` — IA emits `CUSTOM`/`SERVICE`
- `.claude/workflow/orchestrator/handoff-schema.md` — page entry shape (unchanged)

## Decisions

- **D1.** Trigger cell in contract rows :123-124 becomes the single token `SERVICE`. The verifier compares `row.pageTypeTrigger === "service"` against the normalized pageType set; `normalizePageType` already lowercases and kebab-cases. The contract row stays the parsed definition; prose sentences restate it.
- **D2.** Fixtures switch to IA forms without restructuring: every `"pageType": "homepage"` becomes `"CUSTOM"` and every `"pageType": "service-detail"` becomes `"SERVICE"`. `title`, `url`, `contentPath`, `$schema`, and all `expected.json` files are untouched. Handoff entry format unchanged (done-criterion 4).
- **D3.** Fixture directory names stay. Renaming `plb-plumbing-negative-no-detail` would touch the verifier list, `coverage-runner-aggregation.test.ts`, and README for zero behavior gain. The "what fails" mapping lives in the commit message and report. A README name check confirms no per-fixture description drifts.
- **D4.** `.claude/docs/llm-context.md:64` restates the old rule and nothing parses it, but `.claude/docs/` is excluded by the leaf architecture. Recorded as a gap in the implementation report; not edited. `.claude/docs/canonical-data-sources.md:52` is unaffected: it names unit-spec `service-area-grid` keys, not IA pageTypes — those keys are emitted by write-content code untouched by this leaf.
- **D5.** Two-direction K4 proof: (a) base verifier + base contract rows on new fixtures — `plb-plumbing-positive` fails `required_component_ids` assertion (new pageTypes satisfy nothing), proving the fix is needed; (b) head verifier + head contract on old fixtures — fails, proving the new rows still pin behavior. Fixture count (4) and expected-component totals do not shrink.
- **D6.** One fix commit covering all surfaces; evidence rows recorded in the implementation report. No new tests beyond existing proof commands; no vanity tests.

## File/criterion checklist

### Wave 1 (one unit)

**U1 — verifier + contract + fixtures + prose surfaces.** All changes form one atomic behavior: the trigger is defined by the contract row the verifier parses, so they cannot land separately without a red verifier.

Owns:

- `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` — replace lines ~141-144: `row.pageTypeTrigger === "service"` and `pageTypes.has("service")`; drop the `homepage`/`service-detail`/`industry-detail` conjuncts.
- `.claude/skills/design-create-components/kit/contracts.md` — :110 sentence (homepage-plus-detail clause → "at least one page with pageType `SERVICE`"); :123-124 Page Type Trigger cells → `SERVICE`. Classifier rules and HALT text unchanged.
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` — :170 precondition → `pages` must include at least one pageType `SERVICE`.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — :198 trigger condition → `business.type` PLB|SAB, listed industry, and IA carries at least one `SERVICE` page. `business.type` is this skill's local input name (projection of `business_scope`); sentence keeps its shape.
- `kit/fixtures/local-business-coverage/{plb-plumbing-positive,plb-cleaning-negative-industry,b2b-negative-scope,plb-plumbing-negative-no-detail}/handoff.json` — pageType values only, per D2.

Shared test resource: fixture files are also read by `coverage-runner-aggregation.test.ts` (names only — no edit needed). No dependencies; no earlier wave.

## Done-criteria → proof

| # | Criterion | Proof command | Catches | Size | Rerun trigger |
|---|-----------|---------------|---------|------|---------------|
| 1 | PLB plumbing handoff with `CUSTOM`/`SERVICE` pages and a missing required component halts `LOCAL_BUSINESS_COVERAGE_FAILED` naming it; complete table passes | `bun run test:local-business-coverage` | Trigger not firing on IA forms; halt message regression | seconds | Any edit to verifier, contract, fixtures |
| 2 | No `SERVICE` page / non-listed industry / non-local scope does not trigger | Same command — three negative fixtures assert empty `required_component_ids` | Over-triggering | seconds | Same |
| 3 | Verifier, contract row+sentence, gap analysis, write-content trigger state the same one-condition rule; no `homepage`/`industry-detail` condition remains | `bun run hooks:parity && bun run contracts:verify`; manual grep `homepage AND\|industry-detail` limited to unchanged areas | Surface drift between the four statements | seconds | Any edit to the four surfaces |
| 4 | Handoff page entries unchanged | `git --no-pager diff` on fixtures shows only `pageType` values | Schema-shaped edit | seconds | Fixture edits |

Base+head (design): `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest`, `bun run test:local-business-coverage`, `bun run test:ecommerce-coverage`. Base results recorded in the implementation report; this leaf must not regress any of them.

Two-direction proof (D5), both recorded with commands and output:

- Direction A: `git stash` is NOT used — run base verifier against edited fixtures before commit: `git show HEAD:.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts > /tmp/base-verifier.ts` is insufficient (it reads contract/fixtures relative to script dir). Correct method: check out base contract+verifier into a scratch copy, or simplest — apply fixture+contract edits first, run base verifier via `git stash` of the verifier edit only. Practical form: edit fixtures+contract, then `git show HEAD:<verifier> | bun /dev/stdin` fails on relative paths — so copy the skill's `kit/`+`scripts/` to scratch, overlay new fixtures+contract, keep base verifier: must fail.
- Direction B: copy head `kit/`+`scripts/` to scratch, restore old fixture pageTypes + old contract cells: must fail.

## Docs checklist

No agent doc is affected. One human doc restates the rule (`.claude/docs/llm-context.md:64`) — excluded from leaf scope per design architecture; recorded as a gap in the implementation report. `canonical-data-sources.md:52` verified unaffected (D4).

## Notes for review

- Brief/design agreement: none in conflict.
- `plb-plumbing-negative-no-detail` exercises "no SERVICE page" under the new rule (CUSTOM-only handoff) — name retained per D3.
- No credentials, env values, or live calls needed (design standing rule).
