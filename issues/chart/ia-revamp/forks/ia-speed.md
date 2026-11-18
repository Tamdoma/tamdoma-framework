# IA speed and shape

## Question

Q1. Which structural waste does the IA revamp remove on every route: the `default` route runs both plb-locations and sab-service-areas, kit process files restate subroutines, detection asks the user inside a forked skill, a scope-check order conflict? Options: one home per step with business type read from records, or also split routes per business type. Map I7; LESSONS warns route changes leave dead variant conditions.

### Carries

- Same carries as forks/page-plan.md; merged map issues/chart/serp-wireframing/slots/map-merged.md.

## Findings

Blind notes slots/tail-{A,B,C,D}.md, merged slots/tail-merged.md, rebuttals slots/tail-rebuttal-{B,C,D}.md (2026-11-15).

## Taken

A's pick 2026-11-15 (autopilot; S11, S15, S19; D weighted where it changed position):
- Routes stay `default`, `national-brand`, `ecommerce`, `targeted`; no PLB/SAB split (A,B,C,D). Each of the first three starts with the competitor-marking step (E15b, named `detection/competitors`) (A,C,D).
- `mapping/plb-locations` and `mapping/sab-service-areas` become one `mapping/local-pages` that branches on each office's record fact (hidden address or not, `gbp-profiles.yaml`) (A,B,C,D). The SAB county-with-parentheses keyword rule goes (B).
- `detection/business-scope` and `detection/business-type` are dropped: scope comes from the blueprint route (each blueprint names it, D rebuttal 5), office type from records. `detection/business-model` and `detection/ecommerce-model` stay, because SEO schema planning reads the model and records do not guarantee it (B; D rebuttal 5); their "Ask User" sections are removed and an unresolved model halts through the existing Missing Business Records lane. PLB-3 and SAB-4 ask steps are removed (A,B,C,D). Steps 1 and 2 merge into one validation that reads scope from the route and type from records, removing the order conflict (C rebuttal 2) and the quickref decision tree (D).
- `structure/url-design` stays (it holds the national hub URL line the URL Rule lacks; URL structure is off route) (B,C; D rebuttal 2).
- Kit process files keep only their checklists; the steps live once in subroutines; the tree format lives once in `kit/contracts.md` (A,D). Rejected: deleting the kit files outright (C), since checklists have no other home.
- Output: keep the five-column tree with emoji and Legend (S19 operator reader, D rebuttal 3), the page plan YAML, the navigation file (declared in `produces`), frontmatter (carries business type and project), Content Hub Map, Handoff Notes Decisions and Open. Drop: the Business Context table (frontmatter already carries type and name) (C rebuttal 3), Handoff Notes Completed and Writer Note, Template Type Registry prose (C,D), the `customers/testimonials` discovery category (C). Page Summary and per-page sections / Page Details are dropped only in the wireframing leaf that moves their readers to the wireframe output (C,D; S6, S16). Subroutine outputs with no named reader (persona map, funnel map, competitor gap analysis, breadcrumb and feature-flag maps, `confidence`) are dropped one by one after a final heading grep finds no reader (B rebuttal 3, D).
- Same leaf: one output file name across the four places that disagree (D); `test-audit-deliverable/libraries/rules/architecture.md` updated to the tree format (D); `targeted/apply-change` loads libraries by scope (D); every IA `SKILL.md` edit in one leaf so the paid `keyword-intent` recording runs once (D).
- Done-criterion: a grep for every removed subroutine name across skills, blueprints and tests finds none (LESSONS dead variant conditions) (A,C,D).
- Rejected: split PLB/SAB routes (one company holds both kinds; more routes leave dead conditions) (A,B,C,D).
- Final-shape fills 2026-11-15 (slots/tail-final-check-{B,C,D}.md):
  - Output drops: a grep finds candidate readers, then each named reader file is read; an output is dropped only when no reader uses it under any name (B).
  - Office type is per office: each `gbp_landing_page` plan entry carries `office_type` (`plb` or `sab`) from the records; frontmatter `business-type` holds `plb`, `sab` or `mixed`; wireframe extraction reads the plan per row (moves with the wireframing leaf) (D).
  - Kept model detection writes `business-model` / `ecommerce-model` into the deliverable frontmatter, where SEO schema planning reads it (C); an unresolved model halts with `MISSING_BUSINESS_DATA` and the record lane writes the fact in `business/info.md` (D).
  - `mapping/local-pages` loads `location-page-guide` and `geo-hierarchy-guide`, with the county-with-parentheses rule removed from the guide (D).
  - Kept checklists lose lines the taken forks contradict, for example "Each location has physical address" and "Service areas same as physical location (should be one level up)" in `kit/process-local.md` (D).
  - These fills go to the leaf review exchange as the next check.
