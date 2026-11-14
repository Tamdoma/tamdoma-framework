---
created: 2026-11-14
skill: arch-create-ia
business-type: physical-location-business
business-scope: LOCAL
category_hub_pages: false
status: draft
project: harrow-lane-physical-therapy
---

# Harrow Lane Physical Therapy - Site Architecture

## Business Context

| Field | Value |
|-------|-------|
| Type | Physical Location Business |
| Headquarters | 120 Mill Street, Brookfield |
| Phone | Not listed in business records (see Handoff Notes, Open) |
| Locations | 2 physical locations: Brookfield (120 Mill Street), Westlake (48 Lake Road) |
| Site URL | https://harrowlane.example.com |
| Live site | Yes. Live URLs: `/`, `/about`, `/contact`, `/locations/brookfield`, `/services/dry-needling/brookfield` |

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME (root page only) |
| 📂 | CUSTOM (hub/landing pages, 5-7 max) |
| 📍 | LOCATION (physical location pages) |
| 🔧 | SERVICE / SERVICE-LOCATION |
| 📄 | SECONDARY (utility pages) |

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "outpatient physical therapy"
├── 📂 Locations | /locations | CUSTOM | CUSTOM | "physical therapy clinic locations"
│   ├── 📍 Brookfield | /locations/brookfield | LOCATION | LOCATION | "physical therapy in brookfield"
│   └── 📍 Westlake | /locations/westlake | LOCATION | LOCATION | "physical therapy in westlake"
├── 📂 Services | /services | CUSTOM | CUSTOM | "physical therapy services"
│   ├── 🔧 Dry Needling | /dry-needling | SERVICE | SERVICE | "dry needling"
│   │   └── 🔧 Dry Needling in Brookfield | /services/dry-needling/brookfield | SERVICE-LOCATION | SERVICE-LOCATION | "dry needling brookfield"
│   ├── 🔧 Sports Injury Rehab | /sports-injury-rehab | SERVICE | SERVICE | "sports injury rehab"
│   │   └── 🔧 Sports Injury Rehab in Westlake | /sports-injury-rehab/westlake | SERVICE-LOCATION | SERVICE-LOCATION | "sports injury rehab westlake"
│   ├── 🔧 Pelvic Floor Therapy | /pelvic-floor-therapy | SERVICE | SERVICE | "pelvic floor therapy"
│   ├── 🔧 Vestibular Therapy | /vestibular-therapy | SERVICE | SERVICE | "vestibular therapy"
│   └── 🔧 Post-Surgical Rehab | /post-surgical-rehab | SERVICE | SERVICE | "post-surgical rehab"
├── 📂 About | /about | CUSTOM | CUSTOM | "about harrow lane physical therapy"
├── 📂 Contact | /contact | CUSTOM | CUSTOM | "contact harrow lane physical therapy"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

## Page Details

| Page | URL | Sections |
|------|-----|----------|
| Home | / | Hero, Locations (Brookfield, Westlake), Services overview (5 services), Why Harrow Lane, Book CTA |
| Locations | /locations | Hero, Location cards (address, map link, services), Book CTA |
| Brookfield | /locations/brookfield | Local Hero, Address (120 Mill Street) with map, Hours, Parking, Team (optional), Services at this clinic, Book CTA |
| Westlake | /locations/westlake | Local Hero, Address (48 Lake Road) with map, Hours, Parking, Team (optional), Services at this clinic, Book CTA |
| Services | /services | Hero, Service groups (Injury and Surgery Recovery, Specialty Therapy, Treatment Techniques), Service cards, Book CTA |
| Dry Needling | /dry-needling | Service Hero, What it treats, What to expect, Clinics offering it, FAQ, Book CTA |
| Dry Needling in Brookfield | /services/dry-needling/brookfield | Local Service Hero, Dry needling at the Brookfield clinic, Clinic address and map, FAQ, Book CTA |
| Sports Injury Rehab | /sports-injury-rehab | Service Hero, Injuries treated, Rehab process, Clinics offering it, FAQ, Book CTA |
| Sports Injury Rehab in Westlake | /sports-injury-rehab/westlake | Local Service Hero, Sports injury rehab at the Westlake clinic, Youth and school athletes, Clinic address and map, FAQ, Book CTA |
| Pelvic Floor Therapy | /pelvic-floor-therapy | Service Hero, Conditions treated, What to expect, Clinics offering it, FAQ, Book CTA |
| Vestibular Therapy | /vestibular-therapy | Service Hero, Conditions treated, What to expect, Clinics offering it, FAQ, Book CTA |
| Post-Surgical Rehab | /post-surgical-rehab | Service Hero, Surgeries supported, Recovery plan, Clinics offering it, FAQ, Book CTA |
| About | /about | Story, Approach, Team, Clinics, Book CTA |
| Contact | /contact | Contact form, Clinic addresses and maps, Hours per clinic, Service links |
| Privacy Policy | /privacy | Legal prose |
| Terms of Service | /terms | Legal prose |

## Template Type Registry

| pageType | Chrome | Content Area |
|----------|--------|--------------|
| LOCATION | Standard header, standard footer, no sidebar | One clinic: local hero, address with map, hours, parking, optional team, services offered at the clinic linking to service pages, book CTA |
| SERVICE | Standard header, standard footer, no sidebar | One service: hero, conditions or injuries treated, process, clinics offering it, FAQ, book CTA |
| SERVICE-LOCATION | Standard header, standard footer, no sidebar | One service at one clinic: local service hero, clinic-specific detail, clinic address and map, FAQ, book CTA linking to the clinic page and the parent service page |
| SECONDARY | Standard header, standard footer, no sidebar | Simple legal prose |

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| HOME | 1 | Home |
| CUSTOM | 4 | Locations, Services, About, Contact |
| LOCATION | 2 | Brookfield, Westlake |
| SERVICE | 5 | Dry Needling, Sports Injury Rehab, Pelvic Floor Therapy, Vestibular Therapy, Post-Surgical Rehab |
| SERVICE-LOCATION | 2 | Dry Needling in Brookfield, Sports Injury Rehab in Westlake |
| SECONDARY | 2 | Privacy Policy, Terms of Service |
| **Total** | **16** | |

## Handoff Notes

- **Completed:** Full PLB IA for two clinics, five services, two service-in-town pages, About, Contact and legal pages, with the navigation companion in `navigation.md`.
- **Decisions:**
  - Kept live URL `/`: it replaces the live home page the business records list.
  - Kept live URL `/about`: it replaces the live About page the business records list.
  - Kept live URL `/contact`: it replaces the live Contact page the business records list.
  - Kept live URL `/locations/brookfield`: it replaces the live Brookfield clinic page the business records list.
  - Kept live URL `/services/dry-needling/brookfield`: it replaces the live dry needling Brookfield page the business records list (the practice's best-ranking page). It keeps 3 segments and the `/services/` prefix. Its tree parent is Dry Needling (`/dry-needling`). No page exists at `/services/dry-needling`.
  - New URLs follow the 2-level URL Rule: services at root (`/<service>`), the new clinic at `/locations/westlake`, and the new service-in-town page at `/sports-injury-rehab/westlake`.
  - Added Sports Injury Rehab in Westlake as a SERVICE-LOCATION page because the records name it the most competitive service there and the owner asked for it. No other service-in-town pages are added, accepting less town-level coverage in exchange for no thin combo pages.
  - `category_hub_pages` stays false. The three service groups (Injury and Surgery Recovery, Specialty Therapy, Treatment Techniques) are non-clickable navigation headers only.
  - Locations come before Services in navigation, per PLB ordering.
- **Writer Note:** Location pages should mention surrounding geo areas for wider search reach. The Westlake sports injury page should reference the youth sports complex that opened last year.
- **Open:** The business records list no phone number, clinic hours, or parking details. Location and Contact pages need these before writing.
