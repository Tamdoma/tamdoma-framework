---
created: 2026-11-17
skill: arch-create-ia
business-type: national
business-model: B2B
status: draft
project: ledgerline-payroll
---

# Ledgerline Payroll — Site Architecture

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME |
| 📂 | CUSTOM (hub/landing) |
| 💡 | SOLUTION |
| 🏭 | INDUSTRY |
| 📄 | SECONDARY |

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "payroll services for small business"
├── 📂 Solutions | /solutions | CUSTOM | CUSTOM | "payroll service solution"
│   ├── 💡 Payroll Processing | /solutions/payroll-processing | SOLUTION | SOLUTION | "payroll processing services"
│   ├── 💡 Employee Onboarding | /solutions/employee-onboarding | SOLUTION | SOLUTION | "employee onboarding"
│   └── 💡 Payroll Tax Filing | /solutions/payroll-tax-filing | SOLUTION | SOLUTION | "payroll tax filing"
├── 📂 Industries | /industries | CUSTOM | CUSTOM | "payroll services by industry"
│   ├── 🏭 Construction | /industries/construction | INDUSTRY | INDUSTRY | "construction payroll services"
│   └── 🏭 Restaurants | /industries/restaurants | INDUSTRY | INDUSTRY | "payroll processing for restaurants"
├── 📂 Pricing | /pricing | CUSTOM | CUSTOM | "payroll services pricing"
├── 📂 About | /about | CUSTOM | CUSTOM | "about ledgerline payroll"
├── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact ledgerline payroll"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| HOME | 1 | Home |
| CUSTOM | 4 | Solutions, Industries, Pricing, About |
| SOLUTION | 3 | Payroll Processing, Employee Onboarding, Payroll Tax Filing |
| INDUSTRY | 2 | Construction, Restaurants |
| SECONDARY | 3 | Contact, Privacy Policy, Terms of Service |
| **Total** | **13** | |

## Page Details

| Page | URL | Sections |
|------|-----|----------|
| Home | / | Hero for small employers in NY, NJ and PA; three solutions; two industries; trust strip (registered IRS reporting agent, E&O insurance, tax penalty guarantee); pricing teaser; demo CTA |
| Solutions | /solutions | Overview of the three solutions; how they connect (onboarding feeds payroll, payroll feeds tax filing); demo CTA |
| Payroll Processing | /solutions/payroll-processing | Weekly, biweekly and monthly pay runs; direct deposit; link to tax filing and onboarding; links to both industries; pricing link; disclosure |
| Employee Onboarding | /solutions/employee-onboarding | New hire setup that flows into payroll; link to payroll processing; demo CTA; disclosure |
| Payroll Tax Filing | /solutions/payroll-tax-filing | Federal and NY, NJ, PA state filings; registered IRS reporting agent; penalty guarantee; link to payroll processing; disclosure |
| Industries | /industries | The two industries served, each with its main pain point |
| Construction | /industries/construction | Construction payroll pain points; links to payroll processing and payroll tax filing; demo CTA; disclosure |
| Restaurants | /industries/restaurants | Tip reporting and shift-based pay; links to payroll processing and payroll tax filing; demo CTA; disclosure |
| Pricing | /pricing | Per-employee monthly pricing; what each plan covers; demo CTA |
| About | /about | Founded 2014; service area NY, NJ, PA; credentials and guarantee |
| Contact | /contact | Demo and contact form |
| Privacy Policy | /privacy | Legal text |
| Terms of Service | /terms | Legal text |

## Cross-Links

| From | To |
|------|----|
| Payroll Processing | Payroll Tax Filing, Employee Onboarding, Construction, Restaurants, Pricing |
| Payroll Tax Filing | Payroll Processing, Construction, Restaurants |
| Employee Onboarding | Payroll Processing |
| Construction | Payroll Processing, Payroll Tax Filing, Pricing |
| Restaurants | Payroll Processing, Payroll Tax Filing, Pricing |

Breadcrumbs follow the tree: Home > Solutions > [Solution], Home > Industries > [Industry].

## Handoff Notes

### Decisions

- No merges. All 10 service pairs keep their own pages. Every pair with employee-onboarding or payroll-tax-filing is `keep` (thin read). The pairs payroll-processing + construction-contractors, payroll-processing + restaurants and construction-contractors + restaurants are `keep` with 0 shared real competitor pages. No pair landed in `model`.
- Homepage/offering keyword: `/` holds the homepage term "payroll services for small business". `/solutions/payroll-processing` takes "payroll processing services" (2900/mo) because both pages share the same read and query.
- The solutions hub takes "payroll service solution" (1300/mo) from the payroll processing cluster. No other page holds it.
- The phrases services construction-contractors and restaurants are industries in the business records, so they sit under `/industries` as INDUSTRY pages. Construction uses the slug `/industries/construction`.
- Solutions follow the phrases.yaml volume order: payroll processing, employee onboarding, payroll tax filing. Industries follow the same order: construction (170/mo), restaurants (10/mo).
- No content hub. phrases.yaml holds no article keywords, so no `/resources` or `/blog` hub and no article rows are planned.
- No case-study pages, no careers page and no separate demo page. No record supports them. Contact carries the demo form.
- No kept live URLs. The business records name no live site.
- Competitor marks: premierpayrollny.com marked `local` (New York payroll firm). chase.com and bankofamerica.com payroll pages marked `competitor` (they sell payroll to small businesses). nav.com comparison page marked `directory`. Government pages marked `article` (guidance) or `other` (filing portals).

### Open

- Unread pages: none. All 5 reads are ok.
- Title suggestion, payroll-tax-filing: "automatic payroll tax filing services". Source title: "Automatic Payroll Tax Filing Services" (paychex.com, position 5, the only real competitor on page 1). Volume: null (not in phrases.yaml terms). The current head term "payroll tax filing" (140/mo, `unsure: unknown_volume`) stays until the operator accepts the suggestion.
- No title suggestion, employee-onboarding: `no_titles`. Page 1 holds no real competitor. Google shows only guides (SHRM, AIHR, ADP articles), so a solution page may not rank for "employee onboarding". A guide article is the likely fit.
- Geo pages: none. Refused areas: none.
- Recorded-fact conflicts: none. The pricing page matches `facts/trust.yaml` (prices published on the pricing page).
- Only 2 industries are recorded (the industry guide suggests 4 to 8). Construction has no detail record, only the overview line.
- No case studies are recorded. Industry pages will have no customer proof until one is added.
- First article: add it through the `targeted` route (`targeted/apply-change`) once an article keyword is researched. The hub row joins the tree with it.
