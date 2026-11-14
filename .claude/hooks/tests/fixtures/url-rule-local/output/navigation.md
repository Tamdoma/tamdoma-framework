---
created: 2026-11-14
skill: arch-create-ia
business-type: physical-location-business
status: draft
project: harrow-lane-physical-therapy
ia_path: /.spec/workspaces/website/deliverables/architecture/ia/harrow-lane-physical-therapy.md
---

# Harrow Lane Physical Therapy - Navigation

## Primary Navigation

1. Home → /
2. Locations (dropdown):
   Locations → /locations
     - Brookfield → /locations/brookfield
     - Westlake → /locations/westlake
3. Services (dropdown):
   Services → /services
   INJURY AND SURGERY RECOVERY (header - no link)
     - Sports Injury Rehab → /sports-injury-rehab
     - Post-Surgical Rehab → /post-surgical-rehab
   SPECIALTY THERAPY (header - no link)
     - Pelvic Floor Therapy → /pelvic-floor-therapy
     - Vestibular Therapy → /vestibular-therapy
   TREATMENT TECHNIQUES (header - no link)
     - Dry Needling → /dry-needling
4. About → /about
5. Contact (CTA button) → /contact

## Contextual Links

Service-in-town pages are reached from their parent service page and their clinic page, not from the main menu.

| Page | Linked From |
|------|-------------|
| Dry Needling in Brookfield → /services/dry-needling/brookfield | /dry-needling, /locations/brookfield |
| Sports Injury Rehab in Westlake → /sports-injury-rehab/westlake | /sports-injury-rehab, /locations/westlake |

## Footer Navigation

- Locations: Brookfield → /locations/brookfield, Westlake → /locations/westlake
- Services: Dry Needling → /dry-needling, Sports Injury Rehab → /sports-injury-rehab, Pelvic Floor Therapy → /pelvic-floor-therapy, Vestibular Therapy → /vestibular-therapy, Post-Surgical Rehab → /post-surgical-rehab
- Company: About → /about, Contact → /contact
- Legal: Privacy Policy → /privacy, Terms of Service → /terms

## Breadcrumbs

Parents come from the IA tree. Non-clickable headers are skipped.

| Page | Breadcrumb |
|------|------------|
| /locations/brookfield | Home > Locations > Brookfield |
| /locations/westlake | Home > Locations > Westlake |
| /dry-needling | Home > Services > Dry Needling |
| /services/dry-needling/brookfield | Home > Services > Dry Needling > Dry Needling in Brookfield |
| /sports-injury-rehab | Home > Services > Sports Injury Rehab |
| /sports-injury-rehab/westlake | Home > Services > Sports Injury Rehab > Sports Injury Rehab in Westlake |
| /pelvic-floor-therapy | Home > Services > Pelvic Floor Therapy |
| /vestibular-therapy | Home > Services > Vestibular Therapy |
| /post-surgical-rehab | Home > Services > Post-Surgical Rehab |
