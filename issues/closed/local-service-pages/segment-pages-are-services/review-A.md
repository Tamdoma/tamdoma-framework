# Review A: segment-pages-are-services

- Base: `a8cf0aa87` (AKROGON_BASE, `origin/main`)
- Reviewed head: `a27f06b88`
- Verdict: **nits**

## Scope reviewed

`git diff a8cf0aa87..a27f06b88`: `ia-plan.ts`, `check-page-plan.ts`, `arch-create-ia/SKILL.md`, `arch-create-ia/kit/contracts.md`, `write-content/subroutines/prep/extract-unit-specs.md`, `.claude/hooks/tests/ia-spine.test.ts`. Judged against plan.md D1–D7, the brief's three done-criteria, the design's lock and exclusions, and implementation/report.md. No `AREA.md` is in the diff.

## Verification evidence

- Criterion proof on the reviewed head: `check spas: 0 implementation/check-spas-1795056656563-4046034.log`, 135 pass, 0 fail. The run is on `a27f06b88`, after the last commit.
- `akrogon verify` on `a27f06b88`: `verify leaf a27f06b8873604781feda95abcf31e747808b73c: green`.
- No rerun here: no code changed since those runs, and no specific concern needs one.

## Criteria

1. **Local INDUSTRY refused, national INDUSTRY passes, local segment SERVICE maps to `service-page`.** `unmappedProblems` (`ia-plan.ts:508-514`) calls the writer's `classify` on every tree row, with scope from `planScope` (`:505-506`). The tests are `[spas-c1]` x2, run through the real CLI (`check-page-plan.ts` and `map-unit-types.ts`). The base red and the breaks are recorded in plan.md. Met.
2. **E-commerce read from `ecommerce_model` presence; Step 4 reads the same key; recorded plans pass.** `planScope` and `hasEcommerce` read `context.market` (`readMarketFacts(files.business)`). Step 4 (`extract-unit-specs.md:747`) now names `<business_data_path>/facts/market.yaml` `ecommerce_model`, the same placeholder Step 2 uses (`:200`). The `[spas-c2]` cases plus `[ia-c1]`, `[ia-c9]` and `[ipd-c1]` pass. Met.
3. **contracts.md SERVICE row.** `contracts.md:19` reads "Service page, including a service sold to one customer segment, with `page_role: service`", which matches the locked text. Met.

Lock boundaries hold:
- `ROLE_TYPES` is unchanged.
- No scope-split table was added.
- `ALL_BASE_STEMS` and `map-unit-types.ts` are untouched.
- Local INDUSTRY is not remapped.

## Docs

- `arch-create-ia/SKILL.md` Page Plan Check: the Codes list gains `UNMAPPED_IA_PAGE`. "Fix the deliverable and rerun" still applies. The detail line names the TYPE and scope, and `contracts.md` lists the TYPEs for each scope.
- `test-audit-deliverable/libraries/rules/architecture.md` Page Plan: still accurate, because each stderr line is already a finding.
- `subroutines/targeted/apply-change.md:42` only says to rerun the check, and stays accurate.
- No local guidance teaches a TYPE the local writer cannot map. `mapping/local-pages.md` and the PLB and SAB templates name no RESOURCE, SOLUTION, INDUSTRY or e-commerce TYPE. `mapping/industry-verticals.md` is national-only (`SKILL.md:207`).
- The only other lists of these codes are `ia-plan.ts` and `check-page-plan.ts`, both in the diff.

## Tests

- The four new cases run the real CLIs on copies of the recorded runs and mock nothing. Each pass half was shown red under a deliberate break (plan.md Conditions table).
- No existing expectation changed. The only `Test-Change:` trailer is on the planning commit `39b2ac757` (cases added).

## Findings

### Nits

- **Nit 1. The plan N3 note is wrong, and hybrid directory creation still keys on the handoff.** plan.md N3 says `has_ecommerce` has no reader in write-content after D4. `write-content/subroutines/prep/init-manifest.md:174` still creates the hybrid e-commerce directories from the handoff `has_ecommerce`, and several unit subroutines declare it. A local or national business with `ecommerce_model` but no handoff flag would get product or category units from Step 4 but no hybrid output folders from init-manifest. Why deferred: no realistic source is shown. No blueprint sets `has_ecommerce` (only test fixtures do), and no recorded local or national business has `ecommerce_model`. The init-manifest surface is outside the owned paths. What would promote it: a real prep run where the handoff flag and the market key disagree and a unit write fails or lands outside the manifest.
- **Nit 2. A national business with both `business_model` and `ecommerce_model` is judged ECOMMERCE.** In that case SOLUTION and INDUSTRY rows are refused. This matches `businessRoute` (`wireframe-scripts.ts:49`) and `frontmatterProblems:502`, and the design defines e-commerce as `ecommerce_model` presence. Why deferred: there is no recorded or real business with both keys. What would promote it: such a business record and the IA plan it produces.
- **Nit 3. The emoji variation selector stays in row names** (plan N4). `parseIaRows` keeps a leading U+FE0F after stripping `🏷️`, `⚖️` or `⚙️`, so the `UNMAPPED_IA_PAGE` detail and the writer's `page_title` carry it. This is a pre-existing writer parser issue, outside the diff. What would promote it: a rendered `custom-page` title or H1 showing the stray character from a real IA.

No Fix found.
