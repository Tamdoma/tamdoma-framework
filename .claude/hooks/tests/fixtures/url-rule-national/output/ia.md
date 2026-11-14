---
created: 2026-11-14
skill: arch-create-ia
business-type: national-b2b
status: draft
project: tallyforge
---

# Tallyforge — Site Architecture

## Business Context

| Field | Value |
|-------|-------|
| Type | National B2B |
| Business Model | B2B |
| Industry | Field service software for trade contractors (US) |
| Solutions | 4 core solutions, 1 feature page |
| Target Industries | 4 verticals |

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
🏠 Home | / | HOME | CUSTOM | "field service software"
├── 📂 Solutions | /solutions | CUSTOM | CUSTOM | "field service software features"
│   ├── 💡 Scheduling | /solutions/scheduling | SOLUTION | SOLUTION | "field service scheduling software"
│   │   └── 💡 Route Optimization | /solutions/scheduling-route-optimization | SOLUTION | SOLUTION | "field service route optimization"
│   ├── 💡 Dispatch | /solutions/dispatch | SOLUTION | SOLUTION | "field service dispatch software"
│   ├── 💡 Invoicing | /solutions/invoicing | SOLUTION | SOLUTION | "field service invoicing software"
│   └── 💡 Customer Portal | /solutions/customer-portal | SOLUTION | SOLUTION | "field service customer portal"
├── 📂 Industries | /industries | CUSTOM | CUSTOM | "field service software by industry"
│   ├── 🏭 HVAC | /industries/hvac | INDUSTRY | INDUSTRY | "hvac field service software"
│   ├── 🏭 Plumbing | /industries/plumbing | INDUSTRY | INDUSTRY | "plumbing field service software"
│   ├── 🏭 Electrical | /industries/electrical | INDUSTRY | INDUSTRY | "electrical contractor field service software"
│   └── 🏭 Landscaping | /industries/landscaping | INDUSTRY | INDUSTRY | "landscaping field service software"
├── 📂 Resources | /resources | CUSTOM | CUSTOM | "field service resources"
│   ├── 📚 Field Service Management | /resources/field-service-management | RESOURCE | RESOURCE | "field service management"
│   │   ├── 📚 How to Schedule Field Technicians | /resources/how-to-schedule-field-technicians | RESOURCE | RESOURCE | "how to schedule field technicians"
│   │   ├── 📚 Field Service KPIs to Track | /resources/field-service-kpis | RESOURCE | RESOURCE | "field service kpis"
│   │   └── 📚 Reducing Truck Rolls | /resources/reducing-truck-rolls | RESOURCE | RESOURCE | "how to reduce truck rolls"
│   └── 📚 Technician Productivity | /resources/technician-productivity | RESOURCE | RESOURCE | "technician productivity"
│       ├── 📚 Cutting Drive Time Between Jobs | /resources/cutting-drive-time-between-jobs | RESOURCE | RESOURCE | "reduce technician drive time"
│       └── 📚 First-Time Fix Rate Explained | /resources/first-time-fix-rate | RESOURCE | RESOURCE | "first time fix rate"
├── 📂 Case Studies | /case-studies | CUSTOM | CUSTOM | "field service software case studies"
│   └── 📂 Northbeam Heating and Air Case Study | /case-studies/northbeam-heating-and-air | CUSTOM | CUSTOM | "northbeam heating and air case study"
├── 📂 Pricing | /pricing | CUSTOM | CUSTOM | "tallyforge pricing"
├── 📂 About | /about | CUSTOM | CUSTOM | "about tallyforge"
├── 📄 Careers | /careers | SECONDARY | SECONDARY | "tallyforge careers"
├── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact tallyforge"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| HOME | 1 | Home |
| CUSTOM | 7 | Solutions, Industries, Resources, Case Studies, Northbeam Heating and Air Case Study, Pricing, About |
| SOLUTION | 5 | Scheduling, Route Optimization, Dispatch, Invoicing, Customer Portal |
| INDUSTRY | 4 | HVAC, Plumbing, Electrical, Landscaping |
| RESOURCE | 7 | Field Service Management, How to Schedule Field Technicians, Field Service KPIs to Track, Reducing Truck Rolls, Technician Productivity, Cutting Drive Time Between Jobs, First-Time Fix Rate Explained |
| SECONDARY | 4 | Careers, Contact, Privacy Policy, Terms of Service |
| **Total** | **28** | |

## Template Types

| pageType | Chrome | Content Area |
|----------|--------|--------------|
| SOLUTION | Standard header with Solutions mega-menu, standard footer, no sidebar | Hero with demo CTA, problem statement, feature sections (Scheduling carries Recurring Jobs, Dispatch carries Live Technician Map, Invoicing carries Payment Links), industry cross-links, case study proof, CTA band |
| INDUSTRY | Standard header, standard footer, no sidebar | Industry hero, 3-5 trade pain points, solution fit linking 2+ solutions, case study highlight, trade-specific features, CTA band |
| RESOURCE | Standard header, standard footer, sidebar with pillar table of contents and demo CTA | Long-form article; pillars carry a linked list of all spokes, spokes carry a link back to their pillar and sibling spokes |
| SECONDARY | Standard header, standard footer, no sidebar | Prose body (careers, contact form, legal text) |

## Content Hub Map

| Pillar | Spoke Articles | Target Cluster |
|--------|---------------|----------------|
| Field Service Management | How to Schedule Field Technicians, Field Service KPIs to Track, Reducing Truck Rolls | Field service operations: scheduling, KPIs, truck rolls |
| Technician Productivity | Cutting Drive Time Between Jobs, First-Time Fix Rate Explained | Technician efficiency: drive time, first-time fix |

Linking: each pillar links to all its spokes, each spoke links back to its pillar. Cross-links: How to Schedule Field Technicians → Scheduling, Cutting Drive Time Between Jobs → Route Optimization, Reducing Truck Rolls → Dispatch.

## Cross-Link Map

| Page | Links To |
|------|----------|
| Scheduling | Route Optimization, Dispatch, HVAC, Plumbing, Electrical, Landscaping |
| Route Optimization | Scheduling, Cutting Drive Time Between Jobs |
| Dispatch | Scheduling, Invoicing, Reducing Truck Rolls |
| Invoicing | Customer Portal, Dispatch |
| Customer Portal | Invoicing, Scheduling |
| HVAC | Scheduling, Dispatch, Invoicing, Northbeam Heating and Air Case Study |
| Plumbing | Scheduling, Dispatch, Invoicing |
| Electrical | Scheduling, Dispatch, Invoicing |
| Landscaping | Scheduling, Route Optimization, Invoicing |
| Northbeam Heating and Air Case Study | HVAC, Scheduling, Dispatch |

## Handoff Notes

- **Completed:** National B2B IA for Tallyforge with 28 pages: 4 solutions, 1 feature page, 4 industries, 2 pillars with 5 spokes, 1 case study, and standard pages from the business records.
- **Decisions:**
  - Route Optimization gets its own page at `/solutions/scheduling-route-optimization` because the records say buyers search it on its own. Recurring Jobs, Live Technician Map and Payment Links stay sections on their solution pages.
  - Content hub uses the resources strategy (`/resources/<slug>`), with pillars and spokes at the same level.
  - Case studies get their own `/case-studies` hub, listed in the Resources dropdown in navigation.
  - No kept URLs: the records state `live_site: false`, so every URL is new and follows the URL Rule (max 2 levels).
  - Home owns "field service software" and the Field Service Management pillar owns "field service management", so the commercial and informational queries do not compete.
- **Content Strategy:** Pillar-spoke architecture with 2 clusters.
- **Open:**
  - The records list 2 pillars with 3 and 2 spokes. The content hub guide recommends 3-5 pillars with 5+ spokes each. Add topics later if marketing wants more topical depth.
  - Only HVAC has a case study (Northbeam Heating and Air). Plumbing, Electrical and Landscaping pages lack customer proof.
