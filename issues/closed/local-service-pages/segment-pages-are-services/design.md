# Design: segment-pages-are-services

## Binding decisions, verbatim

Copied from the chart `issues/chart/local-page-plan/`. Seed-decision Taken sections are copied whole. A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #703 (issues/chart/local-page-plan/forks/seed-decision-703.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19): commercial segment pages, settled, not open for redesign

Scope: this decision covers the commercial segment (facility) pages only. The service-in-geo-area part of this issue stays open.

Reached after consulting Fable 5.2 (high) and Gemini 4 Neon (high). New fact: the 8 facility pages were typed `INDUSTRY | INDUSTRY` with `page_role: offering` on the IA targeted route. Every check passed them until write-content prep, where `map-unit-types.ts:58` refused them (`UNMAPPED_IA_PAGE`, LOCAL scope), four phases late. Log: `logs/writing/write-content/2026-11-19-buffalo-content-writing-prep.md`.

Ruling: on a local site, a service sold to one customer segment (restaurants, healthcare, warehouses, schools, offices, government, multifamily) is a service page. TYPE `SERVICE`, `page_role: service`, wireframe stem `service` (`_shared/libraries/wireframe/wireframe.ts:374`), writer `service-page` (`map-unit-types.ts:55`). It is never INDUSTRY.

Implement exactly this (two edits):
1. `arch-create-ia/scripts/ia-plan.ts:399-402`: refuse a tree row whose TYPE `classify()` (`write-content/scripts/map-unit-types.ts:144`, already imported at `ia-plan.ts:39`) cannot map in the plan's scope, with the existing `UNMAPPED_IA_PAGE` code. The writer's mapping stays the single source of which TYPEs each scope allows, so the IA and the writer cannot disagree.
2. `arch-create-ia/kit/contracts.md:19`: SERVICE reads "Service page, including a service sold to one customer segment", with `page_role: service`.

Boundary, enforced by edit 1 both ways:
- National: INDUSTRY stays (`contracts.md:30`, `map-unit-types.ts:58`). It needs vertical records (`write-content/subroutines/units/industry-page.md:118-151`).
- Ecommerce: no INDUSTRY. A "for restaurants" page is a COLLECTION, writer `category-page` (`map-unit-types.ts:62`).

Rejected (do not reopen): a scope-split copy of `ROLE_TYPES` (a second table that can drift from `classify()`), scoping `ALL_BASE_STEMS` in `wireframe.ts:391` (the IA refusal already keeps wrong TYPEs out, so it would guard nothing), mapping local INDUSTRY to `service-page` (keeps the wrong type upstream), a new local TYPE or role for segments (SERVICE already does the job).

Evidence: on scratch copies of the Buffalo Exterminators files, retyping the 8 rows to SERVICE gave `check-page-plan.ts` no new problems, and `map-unit-types.ts` then failed only on `/thank-you` and `/form-error` (separate issue).

Done test: a local plan with an INDUSTRY row fails `check-page-plan.ts` with `UNMAPPED_IA_PAGE`. A national plan with INDUSTRY passes. Local segment rows typed SERVICE map to `service-page`.

seed decision from Tamdoma/tamdoma-framework#703, taken at import on 2026-11-19, not asked, decided by ivanjuras

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: The locked done test is a script refusal with one right answer. It is proven on hand plans with one deliberate break, and the recorded plans still pass. No model stage output changes: the contracts line is model-facing, and the stage 4 re-record is seo-targets-ia-keyword's. No paid call.

## Leaf architecture

Owned surfaces: `arch-create-ia/scripts/ia-plan.ts` (import `classify` from `write-content/scripts/map-unit-types.ts`, refuse unmapped TYPE rows with `UNMAPPED_IA_PAGE`, read `ecommerce_model`), `write-content/subroutines/prep/extract-unit-specs.md` Step 4 (`--has-ecommerce` from the record), and `arch-create-ia/kit/contracts.md` SERVICE row.

Interfaces: e-commerce is `facts/market.yaml` `ecommerce_model` presence, the key `ia-plan.ts` and `wireframe-scripts.ts` already read. check-page-plan reads it, and `extract-unit-specs.md` Step 4 passes `--has-ecommerce` from the same key (owned). `classify` is called on the plan entry if page-plan-carries-identity has landed, and on the row otherwise. Whichever lands second converts the call.

State changes and consumers: SECONDARY rows outside URL rules must already map. The blocked-by leaf status-pages-get-a-writer (#718) does that. Without it the recorded e-commerce plan fails on `/shipping` and `/returns`. The scope comes from the plan's route or scope input. Open for the plan: the existing scope source inside `checkPagePlan`.

Exclusions: geo_service pages (geo-service-pages). Scoping `ALL_BASE_STEMS` (rejected by the lock).
