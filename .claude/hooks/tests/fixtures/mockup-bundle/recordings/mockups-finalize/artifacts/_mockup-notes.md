# Mockup Notes: Harborview Plumbing Website

## Design Source

- Tokens: `.spec/workspaces/mockup/deliverables/design/systems/mockup/tokens.yaml` (design system "Harbor Light", light theme).
- Both variants inject the token set into their Tailwind config: primary, secondary, accent, neutral, success, warning, error, info, surface, text, border, brand colours, heading/body/mono font families, plus ring, touch-target min sizes, and transition durations from the accessibility tokens.
- Client fonts: none supplied. Each variant chose Google fonts and records them in its `font-delivery` note (01: Source Serif 4 + Source Sans 3; 02: Archivo + Public Sans). Font-delivery check passed.
- Content: `.spec/workspaces/mockup/deliverables/writing/pages/mockup/homepage.md`. `about.md` belongs to the /about/ page and is not rendered on the homepage variants.

## Research Findings

No gap research ran (`research[]` absent in assignments). The industry frame below shaped every brief.

| Finding | Source | How Applied |
|---------|--------|-------------|
| Visitors are often stressed, urgent, and on a phone. They expect phone, tap-to-call, and a callback action in the first screen. | https://www.ciwebgroup.com/blog/plumbing-website-design-guide-2026 ; https://hookagency.com/blog/plumbing-websites/ | Both variants put the phone number and a "Request a callback" CTA in the header and first screen. 02 adds a hero callback form and a mobile bottom bar. |
| Trust comes from real team, van, and job photos, not stock. | https://www.simprogroup.com/blog/plumbing-websites ; https://www.simpalm.com/blog/plumber-website-design-guide | Only staged project photos are used (van, crew, finished bathroom). No stock URLs. |
| Named reviews, licence and insurance, upfront pricing, guarantees, and years in business should show early. | https://hookagency.com/blog/plumbing-websites/ ; https://techbullion.com/the-ultimate-guide-to-web-design-for-plumbers-attract-engage-and-convert-customers-online/ | 01 sets the two-year guarantee as a pull line and marks "Licensed and insured". 02 places named testimonials straight under the hero. |
| Services and service area must be clear so visitors can self-qualify. | https://www.simpalm.com/blog/plumber-website-design-guide | 01 uses three plain service rows. 02 uses a numbered list with a 24/7 tag. Both show the service window in contact and footer. |
| Keep it fast, clear, uncluttered. Experimental layouts and heavy motion do not fit. | https://www.ciwebgroup.com/blog/plumbing-website-design-guide-2026 | No carousels, icon grids, preloaders, or custom cursors. Motion is light and respects reduced motion. |

## Deployment

Cloudflare Pages:

1. Deploy the whole `mockup/` folder so `assets/` stays a sibling of the HTML files: `npx wrangler pages deploy .spec/workspaces/mockup/deliverables/design/mockups/mockup --project-name harborview-mockups`.
2. Open `/variant-01-harbor-ledger.html` and `/variant-02-dock-street-workbook.html` on the preview URL.

Local preview:

```bash
cd .spec/workspaces/mockup/deliverables/design/mockups/mockup
python3 -m http.server 8080
# open http://localhost:8080/variant-01-harbor-ledger.html
```

All references are relative (Lens-safe). Tailwind and Google Fonts load from CDN, so preview needs network access.

## Handoff Notes

- Show the client both variants on a phone first, then desktop. Ask which one makes them trust the shop faster and which makes the callback easier.
- 01 is the quieter editorial option. 02 is the more direct, callback-first option.
- Record the choice with `select-mockup.ts select`. The chosen file feeds `design-create-components`, with `_photo-treatments.yaml` as the photo reference.

## Animation Tier

- variant-01: `animation_tier: 2`, `tier_reason: "Scroll reveal uses IntersectionObserver JS with a native animation-timeline: view() path; content stays visible with JS off and under reduced motion."`
- variant-02: `animation_tier: 1`
