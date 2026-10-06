# Brief 1: local-coverage-trigger — verifier, contract, fixtures, prose

## 1. Goal

Switch the design-create-components local-business coverage trigger to the plan's one-condition rule (D1–D3): `business_scope` PLB|SAB, `industry` in plumbing|hvac|electrical|roofing, and at least one page with pageType `SERVICE`. Remove the `homepage` and `service-detail`/`industry-detail` conditions everywhere the rule is stated.

Context: the IA never emits `homepage`/`service-detail`/`industry-detail` pageTypes — it emits `CUSTOM`/`SERVICE` (see `architecture-template-physical-location-business.md:35-40`). The current trigger can never fire.

## 2. Acceptance criteria

1. `bun .claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` exits 0, prints `PASS plb-plumbing-positive` with `comp-section-client-gallery` + `comp-section-service-area-grid`, and `PASS` for the three negative fixtures.
2. `pageType` values in all four fixture `handoff.json` files are IA forms only: `CUSTOM` (home) and `SERVICE` (service page). No `homepage`, `service-detail`, or `industry-detail` remains.
3. Contract rows at `kit/contracts.md:123-124` have Page Type Trigger cell `SERVICE` (single token). The sentence at :110 states "at least one page with pageType `SERVICE`" instead of the homepage-plus-detail clause.
4. `gap-analysis.md:170` precondition and `extract-unit-specs.md:198` trigger sentence state the same at-least-one-`SERVICE` rule.
5. Fixture `expected.json`, `title`, `url`, `contentPath`, `$schema` unchanged; fixture count stays 4; fixture directory names unchanged.

## 3. Read-first list

- `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` — `rowIsSatisfied` at lines ~135-147
- `.claude/skills/design-create-components/kit/contracts.md` — lines 108-126
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` — lines 164-184
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — line 198
- `.claude/skills/design-create-components/kit/fixtures/local-business-coverage/*/handoff.json`
- `.claude/skills/arch-create-ia/kit/architecture-template-physical-location-business.md:35-40` — the upstream pageType forms (reference)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

| File | Change |
|------|--------|
| `verify-local-business-coverage.ts` | In `rowIsSatisfied`: replace `row.pageTypeTrigger === "homepage AND (service-detail OR industry-detail)"` with `row.pageTypeTrigger === "service"`, and replace `pageTypes.has("homepage") && (pageTypes.has("service-detail") \|\| pageTypes.has("industry-detail"))` with `pageTypes.has("service")`. `normalizePageType` already lowercases/kebab-cases. Nothing else changes. |
| `kit/contracts.md` | :110 sentence — replace "the IA page metadata includes a homepage plus at least one service-detail or industry-detail page" with "the IA page metadata includes at least one page with pageType `SERVICE`". Rows :123-124 — Page Type Trigger cell → `SERVICE`. Classifier rules :114-118 and HALT text unchanged. |
| `gap-analysis.md` | :170 — replace `If \`pages\` does not include \`homepage\` plus at least one of \`service-detail\` or \`industry-detail\`, skip this validation.` with `If \`pages\` does not include at least one page with pageType \`SERVICE\`, skip this validation.` |
| `extract-unit-specs.md` | :198 — replace "and the IA carries homepage plus `service-detail` or `industry-detail` pages" with "and the IA carries at least one page with pageType `SERVICE`". Keep `business.type` as written (it is this skill's local input name). |
| Four `handoff.json` fixtures | `plb-plumbing-positive`: home pageType `homepage`→`CUSTOM`, Drain Cleaning `service-detail`→`SERVICE`. `plb-cleaning-negative-industry`: same two changes. `b2b-negative-scope`: same two changes. `plb-plumbing-negative-no-detail`: home `homepage`→`CUSTOM` (already homepage-only). |

Interfaces: none external. The verifier parses the contract table; the row cell value `SERVICE` and the code literal `"service"` must agree (post-normalization).

Owned paths: all files above. Shared test resource: fixture files are also named in `test/coverage-runner-aggregation.test.ts` — do NOT edit it; directory names must not change. Prerequisite: none.

## 5. Do-not

- Do not rename fixture directories or edit `coverage-runner-aggregation.test.ts` — the test pins names; renaming gains nothing. Exception: revised brief from A.
- Do not touch `expected.json` files, `title`, `url`, `contentPath`, `$schema` — handoff entry format is unchanged by design.
- Do not edit `.claude/docs/llm-context.md` or `canonical-data-sources.md` — `.claude/docs/` is excluded from leaf scope; `canonical-data-sources.md` names unit-spec keys, not IA pageTypes.
- Do not touch the ecommerce verifier, handoff schema, or IA templates — out of leaf scope.
- Do not add new fixtures, tests, or files — D5/D6: no vanity tests, proof is recorded by A.
- Do not weaken the classifier rules or HALT strings — byte-stable outside the named replacements.

Reasons restated: each exclusion preserves either leaf scope, the handoff format, or a byte-stable surface; the only exception is a revised brief from A.

## 6. Ordered steps

1. `cd` into the worktree and `bun install` (fresh worktree has no node_modules).
2. Edit `verify-local-business-coverage.ts` per the table. (Criterion 1)
3. Edit `kit/contracts.md` :110 and :123-124. (Criteria 1,3)
4. Edit the four `handoff.json` fixtures. (Criteria 2,5)
5. Edit `gap-analysis.md:170` and `extract-unit-specs.md:198`. (Criterion 4)
6. Run `bun .claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` — must exit 0 with all PASS. (Criterion 1)
7. Run the `test_changed` command (section 7).
8. Commit all changes in ONE commit on the current HEAD (detached — commit anyway), message `fix: local-business coverage trigger keys on SERVICE pageType` with trailer block:
   ```
   Test-Change: .claude/skills/design-create-components/kit/fixtures/local-business-coverage/plb-plumbing-positive/handoff.json leaf brief: pageType forms switch CUSTOM/SERVICE per IA output (pagetype-forms)
   Test-Change: .claude/skills/design-create-components/kit/fixtures/local-business-coverage/plb-plumbing-negative-no-detail/handoff.json leaf brief: pageType forms switch CUSTOM/SERVICE per IA output (pagetype-forms)
   Test-Change: .claude/skills/design-create-components/kit/fixtures/local-business-coverage/plb-cleaning-negative-industry/handoff.json leaf brief: pageType forms switch CUSTOM/SERVICE per IA output (pagetype-forms)
   Test-Change: .claude/skills/design-create-components/kit/fixtures/local-business-coverage/b2b-negative-scope/handoff.json leaf brief: pageType forms switch CUSTOM/SERVICE per IA output (pagetype-forms)
   ```

Advisory size: ~10 files, under 40 turns.

## 7. Commands

```bash
AKROGON_BASE=d0187e139f8248e00233a5a1f8565612e4e16a9c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when all acceptance criteria hold, the verifier prints all-PASS, and `test_changed` is green — with the commit ID reported.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
