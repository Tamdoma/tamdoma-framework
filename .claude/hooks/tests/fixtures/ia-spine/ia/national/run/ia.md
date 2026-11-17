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

**Line Format:** `[emoji] Page Name | URL | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "payroll services for small business"
├── 📂 Solutions | /solutions | CUSTOM | CUSTOM | "payroll and hr solutions"
│   ├── 💡 Payroll Processing | /solutions/payroll-processing | SOLUTION | SOLUTION | "payroll processing services"
│   ├── 💡 Payroll Tax Filing | /solutions/payroll-tax-filing | SOLUTION | SOLUTION | "payroll tax filing"
│   └── 💡 Employee Onboarding | /solutions/employee-onboarding | SOLUTION | SOLUTION | "employee onboarding"
├── 📂 Industries | /industries | CUSTOM | CUSTOM | "payroll by industry"
│   ├── 🏭 Construction Contractors | /industries/construction | INDUSTRY | INDUSTRY | "construction payroll services"
│   └── 🏭 Restaurants | /industries/restaurants | INDUSTRY | INDUSTRY | "payroll processing for restaurants"
├── 📂 Pricing | /pricing | CUSTOM | CUSTOM | "payroll services pricing"
├── 📂 About | /about | CUSTOM | CUSTOM | "about ledgerline payroll"
├── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact ledgerline payroll"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

## Solution Map

| Solution | Route | Cross-links |
|----------|-------|-------------|
| Payroll Processing | /solutions/payroll-processing | /solutions/payroll-tax-filing (same payroll run), /solutions/employee-onboarding (new hires feed payroll), /industries/construction, /industries/restaurants, /pricing |
| Payroll Tax Filing | /solutions/payroll-tax-filing | /solutions/payroll-processing, /industries/construction, /industries/restaurants, /pricing |
| Employee Onboarding | /solutions/employee-onboarding | /solutions/payroll-processing, /pricing |

## Industry Map

| Industry | Route | Primary solution | Secondary solutions | Case study |
|----------|-------|------------------|---------------------|------------|
| Construction Contractors | /industries/construction | /solutions/payroll-processing | /solutions/payroll-tax-filing | None recorded |
| Restaurants | /industries/restaurants | /solutions/payroll-processing (tip reporting, shift-based pay) | /solutions/payroll-tax-filing | None recorded |

Industry pages cross-link to each other, to their solutions and to `/pricing`.

## Handoff Notes

### Decisions

- No merges. All 10 service pairs keep their own pages. The 7 pairs with employee-onboarding or payroll-tax-filing keep because those reads are thin. Payroll-processing + construction-contractors, payroll-processing + restaurants and construction-contractors + restaurants keep because their page-1 competitors share 0 pages.
- Homepage and offering keyword: the homepage term "payroll services for small business" is also the payroll-processing query. `/` holds it. `/solutions/payroll-processing` takes "payroll processing services" (2,900 a month).
- Construction-contractors and restaurants are industries in the business records, so they are INDUSTRY pages under `/industries/`, not solutions.
- Two industry pages, not the 4-8 the industry guide suggests. The business records list only restaurants and construction contractors.
- No content hub. phrases.yaml holds no article terms, and a `/resources` hub needs at least one article. The first article is added later through `targeted/apply-change`.
- No case study pages and no careers page. No business record supports them.
- The demo CTA in navigation points to `/contact`. No separate demo page is planned.
- No kept live URLs. The business records name no live site.

### Open

- Unread pages: none.
- Title suggestion for payroll-tax-filing (read united-states--payroll-tax-filing, thin, unsure: unknown_volume): "automatic payroll tax filing services". Source title: "Automatic Payroll Tax Filing Services" (paychex.com, the only real competitor on page 1). Volume: none recorded. Current term "payroll tax filing" has 140.
- No title suggestion for employee-onboarding (read united-states--employee-onboarding): reason no_titles. Page 1 has no real competitor. Every page-1 result is a guide or article, so Google reads "employee onboarding" as an informational query. The solution page may not rank for it.
- Geo pages: none. Refused areas: none.
- No page dropped for a recorded-fact conflict. Pricing is published per facts/trust.yaml, so `/pricing` is planned.
- Industry pages have no case study. Each industry page needs at least one before launch.
