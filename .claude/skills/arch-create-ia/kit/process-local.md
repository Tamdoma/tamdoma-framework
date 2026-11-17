---
version: "2.0.0"
scope: local
skill: arch-create-ia
purpose: Local business IA validation checklist
---

# Local Business IA Checklist

## Common
- [ ] `ia/[project].md`, `navigation.md`, `page-plan.yaml` and `competitors.yaml` created
- [ ] All frontmatter fields populated per `kit/contracts.md` Frontmatter
- [ ] Every page has exactly one template type
- [ ] Every new URL follows the URL Rule in `kit/contracts.md`; kept live URLs stay unchanged
- [ ] No duplicate URLs
- [ ] CUSTOM pages <= 7 (exception: may exceed if `category_hub_pages = true`)
- [ ] `navigation.md` URLs match `ia/[project].md`
- [ ] Handoff Notes Decisions and Open included
- [ ] No placeholder text remains
- [ ] Site Tree Diagram included in deliverable
- [ ] Tree diagram uses correct emojis per `kit/contracts.md`
- [ ] Home page uses 🏠 with HOME type (not CUSTOM)

## Category Hub Validation
- [ ] If `category_hub_pages = false`: no category hub URLs exist
- [ ] If `category_hub_pages = false`: Categories do not appear in the site tree diagram
- [ ] If `category_hub_pages = false`: Service URLs are flat
- [ ] If `category_hub_pages = true`: Category hub pages exist and are counted in CUSTOM total

## Locations
- [ ] Locations appears before Services in navigation when the site has more than one office city
- [ ] Every office has one `gbp_landing_page` entry with its record `office_type`
- [ ] Every planned geo page sits under its office landing page
