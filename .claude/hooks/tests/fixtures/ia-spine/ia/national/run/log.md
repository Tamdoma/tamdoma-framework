---
skill: arch-create-ia
result: DONE
status: success
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/deliverables/architecture/ia/ledgerline-payroll.md
  - /.spec/workspaces/website/deliverables/architecture/ia/navigation.md
  - /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
  - /.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml
  - /.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml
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

# arch-create-ia — national-brand — 2026-11-17

## Summary

Route `national-brand` ran in order: detection/competitors, mapping/title-suggestions, detection/business-model, mapping/solution-hierarchy, mapping/industry-verticals, mapping/content-hub, structure/url-design, output/site-tree-diagram. Business model B2B (`facts/market.yaml`). The tree holds 32 pages: Home, 3 solutions, 2 industries, a resources hub with 3 pillars and 15 spokes, Pricing, About, Contact and 2 legal pages.

Competitor marks: 90 results across 5 current reads. Page-1 real competitors per read: payroll services for small business 6, employee onboarding 0, payroll tax filing 1, construction payroll services 6, payroll processing for restaurants 4. premierpayrollny.com is marked `local` on both reads where it appears.

Checks: `plan-pages.ts --suggestions` exit 0, `check-page-plan.ts` exit 0, `check-keyword-duplicates.ts` exit 0.

## Deliverables Created

- `/.spec/workspaces/website/deliverables/architecture/ia/ledgerline-payroll.md`
- `/.spec/workspaces/website/deliverables/architecture/ia/navigation.md`
- `/.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml`
- `/.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml`
- `/.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml`

## Handoff Notes

### Decisions

- No merges. All 10 service pairs are `keep`: 3 pairs share 0 competitor pages (keep band), the other 7 include a thin read (employee-onboarding or payroll-tax-filing).
- Homepage and offering keyword: Home holds "payroll services for small business". Payroll Processing takes "payroll processing services".
- Pricing holds "ledgerline payroll pricing" so the spoke can own "payroll services cost".
- Onboarding pillar holds "new hire onboarding" to stay off the solution page's "employee onboarding".
- Only the two recorded industries are planned. No sub-solutions, Careers or Case Studies pages, since no record supports them.
- Kept live URLs: none. The records name no live site.

### Open

- Unread pages: none.
- Title suggestion, payroll-tax-filing: "automatic payroll tax filing services", source title "Automatic Payroll Tax Filing Services" (paychex.com, position 5), volume null. The plan keeps "payroll tax filing".
- employee-onboarding: no suggestion (`no_titles`). Page 1 holds no real competitor, so the query reads as informational.
- Geo pages: none. Refused areas: none.
- Both industry pages lack a case study.
- 13 article and hub keywords have no measured volume in phrases.yaml (listed in the IA Open notes).
- Recorded-fact conflicts: none.
