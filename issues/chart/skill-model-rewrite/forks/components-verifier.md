# Components verifier field

## Question
Which page field does the design-create-components local verifier read after its repair, given that the handoff page entry has no TYPE field (`.claude/workflow/orchestrator/handoff-schema.md:386`) and its tokens (`homepage`, `service-detail`, `industry-detail`) are write-content unit-spec keys, not IA values?

### Carries
Contradictions round 5 answer 3a: "the design-components local verifier repair is its own small code leaf in this chart, failing test first. In the meantime its parsed contract row and trigger sentence stay byte-stable during that skill's rewrite." Contradictions answer 5a: TYPE alone is not enough (B,C). The repair touches a handoff field, verifier code, a parsed contract row, five fixtures and `gap-analysis.md:170`. Local `industry-detail` has no TYPE in local scope, a separate policy row (B,C). Related: `forks/contradictions.md`, `forks/leaf-shape.md`. Not part of skill-rewrite-tooling (its CHART.md Off route).

## Findings
Taken from `forks/contradictions.md` lines 40-43, plus round 13, single slot (A), read 2026-10-05 at main `866127cd7`:
- better-than-training, `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts:132-145`: fires only when normalized `pageType` holds `homepage` and `service-detail` or `industry-detail`. Normalizing lowercases and turns `_` into `-` (`:116-118`). The trigger cell must equal `homepage AND (service-detail OR industry-detail)` literally (`:141`).
- better-than-training, `.claude/skills/arch-create-ia/kit/contracts.md:128-150`: homepage pageType is `CUSTOM`, TYPE `HOME`. Dynamic pages take the TYPE as pageType after C10 (SERVICE, LOCATION). Today the PLB and SAB templates write `service-page` and `location-page` (`kit/architecture-template-physical-location-business.md:37-40`).
- better-than-training, repo grep: `INDUSTRY` TYPE appears only in `architecture-template-b2b.md` and the contract, never in the PLB or SAB templates. Each local template has exactly one `HOME` row. So for PLB and SAB the `industry-detail` branch never fires and the homepage condition is always true.
- better-than-training, `kit/fixtures/local-business-coverage/`: four fixtures (positive, negative-no-detail, negative-industry, negative-scope). None tests a missing homepage.
- better-than-training, `.claude/workflow/orchestrator/handoff-schema.md:386`: page entries carry `slug`, `url`, `pageType`. No TYPE. Blueprint `local-business-website.md:884-892` passes the "Page list from IA" to the skill.
- better-than-training, prose consumers of the same trigger: `design-create-components/kit/contracts.md:110,123-124`, `subroutines/analysis/gap-analysis.md:170`.
- Dependency: the verifier can only fire on real IA output after L2 (C10) makes IA write `SERVICE` as pageType.

## Round 13 (2026-10-05)
Single slot. Question 1 presented in plain language.

## Answer (round 13)
Operator 2026-10-05: "1a |"
- 1a: the check fires when `business_scope` is PLB or SAB, `industry` is one of plumbing, hvac, electrical, roofing, and at least one page has pageType `SERVICE` (normalized `service`). The homepage and industry-detail conditions are removed, because for local IA they are always true and always false. The changes are the trigger cell in `design-create-components/kit/contracts.md:123-124`, the sentence at `:110`, `subroutines/analysis/gap-analysis.md:170`, the verifier, and the four fixtures, which switch to the IA pageType forms (`CUSTOM` home, `SERVICE` detail). The handoff format is unchanged. The leaf is blocked-by L2 (C10). It needs a failing test first and the two-direction proof and no-shrink count from contradictions.md.
