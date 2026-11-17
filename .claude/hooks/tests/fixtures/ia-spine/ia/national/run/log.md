---
skill: arch-create-ia
result: DONE
coverage: complete
units: []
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

# arch-create-ia log: ledgerline-payroll (national-brand)

## Summary

National B2B IA for Ledgerline Payroll: 13 pages. Home, a solutions hub with 3 solutions, an industries hub with 2 industries, pricing, about, contact and 2 legal pages. `facts/market.yaml` `business_model: B2B` sets B2B nav order. 98 results across 5 current reads marked. plan-pages.ts: all 10 service pairs `keep`, no unread pages, no geo pages, thin reads employee-onboarding and payroll-tax-filing. One title suggestion (payroll-tax-filing), one `none` (employee-onboarding, no_titles). Content hub not planned: phrases.yaml has no article keywords.

Checks: `plan-pages.ts --suggestions` exit 0. `check-page-plan.ts` exit 0. `check-keyword-duplicates.ts` exit 0.

## Deliverables Created

- /.spec/workspaces/website/deliverables/architecture/ia/ledgerline-payroll.md
- /.spec/workspaces/website/deliverables/architecture/ia/navigation.md
- /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
- /.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml
- /.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml

## Handoff Notes

### Decisions

- No merges. All 10 service pairs keep their own pages. Every pair with employee-onboarding or payroll-tax-filing is `keep` (thin read). The pairs payroll-processing + construction-contractors, payroll-processing + restaurants and construction-contractors + restaurants are `keep` with 0 shared real competitor pages. No pair landed in `model`.
- Homepage/offering keyword: `/` holds the homepage term "payroll services for small business". `/solutions/payroll-processing` takes "payroll processing services" (2900/mo) because both pages share the same read and query.
- The solutions hub takes "payroll service solution" (1300/mo) from the payroll processing cluster.
- construction-contractors and restaurants are industries in the business records, so they sit under `/industries` as INDUSTRY pages (`/industries/construction`, `/industries/restaurants`).
- No content hub, no case-study pages, no careers page, no separate demo page. No record or keyword supports them. Contact carries the demo form.
- No kept live URLs. The business records name no live site.
- Competitor marks: premierpayrollny.com `local`. chase.com and bankofamerica.com payroll pages `competitor`. nav.com comparison page `directory`.

### Open

- Unread pages: none.
- Title suggestion, payroll-tax-filing: "automatic payroll tax filing services". Source title: "Automatic Payroll Tax Filing Services" (paychex.com, position 5). Volume: null.
- No title suggestion, employee-onboarding: `no_titles`. Page 1 holds only guides, so a solution page may not rank for "employee onboarding". A guide article is the likely fit.
- Geo pages: none. Refused areas: none.
- Recorded-fact conflicts: none. Pricing page matches `facts/trust.yaml`.
- Only 2 industries recorded. Construction has no detail record. No case studies recorded.
- First article goes through `targeted/apply-change` once an article keyword is researched.
