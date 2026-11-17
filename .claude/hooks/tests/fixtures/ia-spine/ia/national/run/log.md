---
skill: arch-create-ia
phase: information-architecture
status: success
result: DONE
coverage: complete
written: 5
failed: 0
warnings: 0
started: "2026-11-17T06:51:00Z"
completed: "2026-11-17T07:20:00Z"
units: []
inventory:
  - .spec/workspaces/website/deliverables/architecture/ia/ledgerline-payroll.md
  - .spec/workspaces/website/deliverables/architecture/ia/navigation.md
  - .spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
  - .spec/workspaces/website/deliverables/architecture/ia/competitors.yaml
  - .spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml
local_plans:
  - detection/competitors
  - mapping/title-suggestions
  - detection/business-model
  - mapping/solution-hierarchy
  - mapping/industry-verticals
  - mapping/content-hub
  - structure/url-design
  - output/site-tree-diagram
---

# arch-create-ia: Ledgerline Payroll (national-brand, B2B)

## Summary

Built a 13-page B2B site tree for Ledgerline Payroll: home, a solutions hub with 3 solutions, an industries hub with 2 industries, pricing, about, contact and 2 legal pages. All 5 competition reads were marked. The selection script found no merges. `check-page-plan.ts`, `check-keyword-duplicates.ts` and `plan-pages.ts --suggestions` all exit 0.

## Deliverables Created

- /.spec/workspaces/website/deliverables/architecture/ia/ledgerline-payroll.md
- /.spec/workspaces/website/deliverables/architecture/ia/navigation.md
- /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
- /.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml
- /.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml

## Route

Route `national-brand` ran its entries in order: detection/competitors, mapping/title-suggestions, detection/business-model (B2B from facts/market.yaml), mapping/solution-hierarchy, mapping/industry-verticals, mapping/content-hub, structure/url-design, output/site-tree-diagram.

Page-1 real competitors per read: payroll services for small business 6, construction payroll services 6, payroll processing for restaurants 4, payroll tax filing 1 (thin), employee onboarding 0 (thin). premierpayrollny.com is marked `local` (a New York payroll firm). Government, guide, forum and video results are marked `article`.

## Handoff Notes

### Decisions

- No merges. All 10 service pairs keep their own pages. The 7 pairs with employee-onboarding or payroll-tax-filing keep because those reads are thin. Payroll-processing + construction-contractors, payroll-processing + restaurants and construction-contractors + restaurants keep because their page-1 competitors share 0 pages.
- Homepage and offering keyword: the homepage term "payroll services for small business" is also the payroll-processing query. `/` holds it. `/solutions/payroll-processing` takes "payroll processing services" (2,900 a month).
- Construction-contractors and restaurants are industries in the business records, so they are INDUSTRY pages under `/industries/`.
- Two industry pages, not 4-8. The business records list only these two industries.
- No content hub. phrases.yaml holds no article terms, and a `/resources` hub needs at least one article. The first article is added later through `targeted/apply-change`.
- No case study pages and no careers page. No business record supports them.
- The demo CTA points to `/contact`.
- No kept live URLs. The business records name no live site.

### Open

- Unread pages: none.
- Title suggestion for payroll-tax-filing (read united-states--payroll-tax-filing, thin, unsure: unknown_volume): "automatic payroll tax filing services". Source title: "Automatic Payroll Tax Filing Services" (paychex.com). Volume: none recorded. Current term "payroll tax filing" has 140.
- No title suggestion for employee-onboarding (read united-states--employee-onboarding): reason no_titles. Page 1 has no real competitor. Every result is a guide or article, so the query is informational and the solution page may not rank for it.
- Geo pages: none. Refused areas: none.
- No page dropped for a recorded-fact conflict. Pricing is published per facts/trust.yaml.
- Industry pages have no case study. Each needs one before launch.

## Handoff

The information-architecture checkpoint reviews the page list, the no-merge result, the payroll-tax-filing title suggestion and the employee-onboarding note. An accepted suggestion runs through the `targeted` route.
