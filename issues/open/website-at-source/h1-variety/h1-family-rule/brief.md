# Brief: h1-family-rule

## What

`test-audit-technical-seo/scripts/check-seo-plan.ts`, the planning exit gate, faults `SEO_PLAN_H1_DUPLICATE` naming both routes when two routes in `meta-mapping.md` plan the same H1; `test-audit-technical-seo/SKILL.md` lists the fault. One rule in `libraries/on-page-elements-guide.md` "Meta Mapping Deliverable", "Mapping Guidelines", beside the title and description writing rules (B J6): the planner writes H1s family by family, a family being pages that share a page-plan role and a service or a place; members do not share one sentence form with only names swapped; each keeps its target keyword words and its place; every qualifier comes from a business record. The three "H1 (P4)" sections (`subroutines/planning/meta-tag-generation.md`, `national-meta-tag-generation.md`, `ecommerce-meta-tag-generation.md`) point to that rule and keep only route-specific lines.

## Why

#843: every town, geo and service page had one H1 pattern with only the names swapped (operator item 10). The H1 rule is per page and copied three times, so no step reads a family together. Buffalo's verified fix rewrote the family H1s under the rules above.

## Done-criteria

These are the door's criteria: seed decision #843 has no `Done when:` clause.

1. `check-seo-plan.ts` exits 1 with `SEO_PLAN_H1_DUPLICATE` naming both routes on a planning set where two routes plan the same H1, and passes the committed planning sets. Proof: own test, failing before the change. (B)
2. The family rule exists once, in the on-page elements guide's mapping guidelines, and each of the three "H1 (P4)" sections points to it with no copy of its text. Proof: model-choice form, the reviewing seat reads the four files.
