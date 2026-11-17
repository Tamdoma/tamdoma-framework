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
| 📚 | RESOURCE |
| 📄 | SECONDARY |

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "payroll services for small business"
├── 📂 Solutions | /solutions | CUSTOM | CUSTOM | "payroll and hr solutions"
│   ├── 💡 Payroll Processing | /solutions/payroll-processing | SOLUTION | SOLUTION | "payroll processing services"
│   ├── 💡 Employee Onboarding | /solutions/employee-onboarding | SOLUTION | SOLUTION | "employee onboarding"
│   └── 💡 Payroll Tax Filing | /solutions/payroll-tax-filing | SOLUTION | SOLUTION | "payroll tax filing"
├── 📂 Industries | /industries | CUSTOM | CUSTOM | "payroll services by industry"
│   ├── 🏭 Construction | /industries/construction | INDUSTRY | INDUSTRY | "construction payroll services"
│   └── 🏭 Restaurants | /industries/restaurants | INDUSTRY | INDUSTRY | "payroll processing for restaurants"
├── 📂 Resources | /resources | CUSTOM | CUSTOM | "payroll resources for small business"
│   ├── 📚 Small Business Payroll Guide | /resources/small-business-payroll-guide | RESOURCE | RESOURCE | "how to do payroll for a small business"
│   │   ├── 📚 Payroll Services Cost | /resources/payroll-services-cost | RESOURCE | RESOURCE | "payroll services cost"
│   │   ├── 📚 Payroll for One Employee | /resources/payroll-for-one-employee | RESOURCE | RESOURCE | "payroll services for one employee"
│   │   ├── 📚 How to Choose a Payroll Service | /resources/how-to-choose-a-payroll-service | RESOURCE | RESOURCE | "how to choose a payroll service"
│   │   ├── 📚 Weekly vs Biweekly Payroll | /resources/weekly-vs-biweekly-payroll | RESOURCE | RESOURCE | "weekly vs biweekly payroll"
│   │   └── 📚 Multi-State Payroll | /resources/multi-state-payroll | RESOURCE | RESOURCE | "multi state payroll processing"
│   ├── 📚 Payroll Taxes Guide | /resources/payroll-taxes-guide | RESOURCE | RESOURCE | "payroll taxes for employers"
│   │   ├── 📚 How to File Payroll Taxes | /resources/how-to-file-payroll-taxes | RESOURCE | RESOURCE | "how to file payroll taxes"
│   │   ├── 📚 Payroll Tax Deadlines | /resources/payroll-tax-deadlines | RESOURCE | RESOURCE | "payroll tax deadlines"
│   │   ├── 📚 New York Payroll Taxes | /resources/new-york-payroll-taxes | RESOURCE | RESOURCE | "new york payroll taxes"
│   │   ├── 📚 New Jersey Payroll Taxes | /resources/new-jersey-payroll-taxes | RESOURCE | RESOURCE | "new jersey payroll taxes"
│   │   └── 📚 Pennsylvania Payroll Taxes | /resources/pennsylvania-payroll-taxes | RESOURCE | RESOURCE | "pennsylvania payroll taxes"
│   └── 📚 New Hire Onboarding Guide | /resources/new-hire-onboarding | RESOURCE | RESOURCE | "new hire onboarding"
│       ├── 📚 Employee Onboarding Program | /resources/employee-onboarding-program | RESOURCE | RESOURCE | "employee onboarding program"
│       ├── 📚 Onboarding Workflow | /resources/onboarding-workflow | RESOURCE | RESOURCE | "onboarding workflow"
│       ├── 📚 Pre-Onboarding | /resources/pre-onboarding | RESOURCE | RESOURCE | "pre onboarding"
│       ├── 📚 Remote Employee Onboarding | /resources/remote-employee-onboarding | RESOURCE | RESOURCE | "remote employee onboarding"
│       └── 📚 New Hire Paperwork | /resources/new-hire-paperwork | RESOURCE | RESOURCE | "new hire paperwork"
├── 📂 Pricing | /pricing | CUSTOM | CUSTOM | "ledgerline payroll pricing"
├── 📂 About | /about | CUSTOM | CUSTOM | "about ledgerline payroll"
├── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact ledgerline payroll"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| HOME | 1 | Home |
| CUSTOM | 5 | Solutions, Industries, Resources, Pricing, About |
| SOLUTION | 3 | Payroll Processing, Employee Onboarding, Payroll Tax Filing |
| INDUSTRY | 2 | Construction, Restaurants |
| RESOURCE | 18 | 3 pillars, 15 spokes (see Content Hub Map) |
| SECONDARY | 3 | Contact, Privacy Policy, Terms of Service |
| **Total** | **32** | |

## Page Details

| Page | URL | Sections |
|------|-----|----------|
| Home | / | Hero for small employers, three solutions, industries strip, tax penalty guarantee, IRS reporting agent credential, pricing teaser, contact CTA |
| Solutions | /solutions | Solution cards for payroll processing, employee onboarding and payroll tax filing, cross-links between them |
| Payroll Processing | /solutions/payroll-processing | Weekly, biweekly and monthly pay runs, direct deposit, link to tax filing and onboarding, industry links, pricing CTA |
| Employee Onboarding | /solutions/employee-onboarding | New hire setup flowing into first payroll, link to payroll processing, onboarding guide link, pricing CTA |
| Payroll Tax Filing | /solutions/payroll-tax-filing | Federal and state filing for NY, NJ and PA, IRS reporting agent, penalty guarantee, link to payroll processing, payroll taxes guide link |
| Industries | /industries | Industry cards for construction and restaurants |
| Construction | /industries/construction | Contractor payroll pain points, link to payroll processing and payroll tax filing, case study slot, pricing CTA |
| Restaurants | /industries/restaurants | Tip reporting and shift-based pay, link to payroll processing and payroll tax filing, case study slot, pricing CTA |
| Resources | /resources | Three pillar cards with their spokes |
| Pricing | /pricing | Per-employee monthly pricing, what each plan includes, contact CTA |
| About | /about | Founded 2014, NY/NJ/PA employer focus, credentials and insurance |
| Contact | /contact | Sales contact form |
| Privacy Policy | /privacy | Legal text |
| Terms of Service | /terms | Legal text |

Cross-links: Payroll Processing links to Payroll Tax Filing and Employee Onboarding (used together on every pay run). Each industry page links to Payroll Processing and Payroll Tax Filing. Each pillar links to every spoke, each spoke links back to its pillar, and each pillar links to its matching solution page.

## Content Hub Map

Strategy A (`/resources/<slug>`). Pillars and spokes sit at the same URL level; the cluster lives in internal links.

| Pillar | Spoke Articles | Target Cluster |
|--------|---------------|----------------|
| Small Business Payroll Guide | Payroll Services Cost, Payroll for One Employee, How to Choose a Payroll Service, Weekly vs Biweekly Payroll, Multi-State Payroll | Running payroll in a small company; links to Payroll Processing and Pricing |
| Payroll Taxes Guide | How to File Payroll Taxes, Payroll Tax Deadlines, New York Payroll Taxes, New Jersey Payroll Taxes, Pennsylvania Payroll Taxes | Employer payroll tax duties in the three served states; links to Payroll Tax Filing |
| New Hire Onboarding Guide | Employee Onboarding Program, Onboarding Workflow, Pre-Onboarding, Remote Employee Onboarding, New Hire Paperwork | Bringing a new hire from offer to first paycheck; links to Employee Onboarding |

Publishing order: the three pillars first, then the commercial spokes (Payroll Services Cost, How to Choose a Payroll Service, Payroll for One Employee), then the state tax spokes, then the onboarding spokes.

## Handoff Notes

### Decisions

- No merges. The selection keeps every service pair apart. payroll-processing with construction-contractors, payroll-processing with restaurants, and construction-contractors with restaurants share 0 competitor pages (keep band). Every pair that includes employee-onboarding or payroll-tax-filing is kept because those two reads are thin.
- Homepage and offering keyword: "payroll services for small business" is both `homepage.term` and the payroll-processing query. Home holds it. Payroll Processing takes "payroll processing services" (2,900).
- Pricing holds the branded "ledgerline payroll pricing" so the informational spoke can own "payroll services cost".
- The pillar for onboarding holds "new hire onboarding" because "employee onboarding guide" would be the same keyword as the solution page's "employee onboarding".
- Industries are limited to the two recorded ones (construction contractors, restaurants). The guide's 4-8 range is not met because no other industry is recorded.
- No sub-solution pages. No solution records 4 or more distinct features.
- No Careers or Case Studies pages. No business record lists open roles or case studies.
- Kept live URLs: none. The business records name no live site.

### Open

- Unread pages: none. All five reads are ok.
- Title suggestion for payroll-tax-filing (read `united-states--payroll-tax-filing`, due because `unsure: unknown_volume` and the read is thin): suggested "automatic payroll tax filing services", source title "Automatic Payroll Tax Filing Services" (paychex.com, position 5), volume null. The plan keeps "payroll tax filing".
- No title suggestion for employee-onboarding (read `united-states--employee-onboarding`, thin): no real competitor ranks on page 1, every result is a guide or glossary (reason `no_titles`). Google treats "employee onboarding" as an informational query, so the solution page may struggle to rank for it.
- Geo pages: none. Refused areas: none. National route has no geo areas.
- Industry pages have no case study. Both need one before launch.
- Article keywords without a measured volume in phrases.yaml: "how to do payroll for a small business", "how to choose a payroll service", "weekly vs biweekly payroll", "payroll taxes for employers", "how to file payroll taxes", "payroll tax deadlines", the three state payroll tax keywords, "new hire paperwork". Hub keywords without a measured volume: "payroll and hr solutions", "payroll services by industry", "payroll resources for small business". Confirm volume before writing.
- Recorded-fact conflicts: none. The pricing page matches `pricing_stance` in `facts/trust.yaml`.
