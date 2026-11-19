# Seed decision #703

## Question

Tamdoma/tamdoma-framework#703: `## Operator decision (Ivan Juras, 2026-11-19): commercial segment pages, settled, not open for redesign`

## Findings

- Check: `gh api graphql` issue author/lastEditedAt/userContentEdits(first:50) and `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`, run 2026-11-19.
- Author ivanjuras; editors ivanjuras (2 edits, last 2026-11-18T23:31:09Z); permission admin; pull time 2026-11-19T01:05:22Z.

- Finding 2026-11-19 (B, C map; A ran `map-unit-types.ts` reasoning on the recorded e-commerce IA): edit 1 as written refuses SECONDARY rows outside /privacy and /terms (`/shipping`, `/returns` print UNMAPPED_IA_PAGE) until writer-follows-spec's status-pages-get-a-writer (#718 edit 1) maps SECONDARY. Kept: the segment leaf is blocked by that leaf.
- Finding 2026-11-19 (A, C): at HEAD `ia-plan.ts:39` imports only `parseIaRows`, not `classify`, and `classify` needs `hasEcommerce`, which check-page-plan derives from the business records it already reads. Buildable as written. Kept.

- Finding 2026-11-19 (B final-shape D8), replacing the second Finding's "derives from the business records": the writer's flag is the handoff input `has_ecommerce` (`write-content/SKILL.md`, passed as `--has-ecommerce` in `extract-unit-specs.md` Step 4). check-page-plan takes the same handoff value, so the IA and the writer read one source. Kept as written.

- Finding 2026-11-19 (B, C leaf review), replacing the previous Finding's source: no blueprint or IA handoff produces `has_ecommerce` (grep 2026-11-19). The one source is `facts/market.yaml` `ecommerce_model` presence, the key `ia-plan.ts` and `wireframe-scripts.ts` already read. check-page-plan reads it, and `extract-unit-specs.md` Step 4 passes `--has-ecommerce` from the same key. Kept as written.

## Taken

## Operator decision (Ivan Juras, 2026-11-19): commercial segment pages, settled, not open for redesign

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
