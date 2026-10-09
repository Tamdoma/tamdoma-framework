# Mockup Notes: Harborview Plumbing

## Design Source

- Tokens: `.spec/workspaces/mockup/deliverables/design/systems/mockup/tokens.yaml` (Harbor Light v1.0.0).
- Both variants inject the token set into their inline `tailwind.config` (primary, secondary, accent and neutral 50-950 scales, surfaces, typography colors, font families). No client fonts were supplied (`client_fonts.fonts: []`). Each variant records its Google or system fonts in its `font-delivery` note, and `check-font-delivery.ts` passed.

## Research Findings

No gap research ran (`research[]` is absent from the assignments). The industry frame below shaped both briefs.

| Finding | Source | How Applied |
|---------|--------|-------------|
| Visitors arrive with a problem and urgency. The first screen must state who, where, and how to reach a person | ciwebgroup.com/blog/plumbing-website-design-guide-2026, simprogroup.com/blog/plumbing-websites | Phone and callback CTA in the first screen of both variants. Variant 01 puts the callback strip directly under the hero |
| Trust signals decide: licensing, insurance, guarantees, reviews, named staff | invoicefly.com/academy/website-for-plumbers/, cyberoptik.net/blog/best-plumbing-website-designs/ | Licence and two-year guarantee marks in secondary green. Testimonials with a proof photo in both variants |
| Real photos of team, van and finished work. Stock hurts trust | simpalm.com/blog/plumber-website-design-guide | Only staged project photos and videos are used. No external media |
| Scannable services with a separate emergency path | ciwebgroup.com, simpalm.com | Variant 01 uses ledger rows, variant 02 a compact list with a highlighted emergency line |
| Calm, mobile-first layouts. No experimental agency layouts or heavy motion | cyberoptik.net, simprogroup.com | Variant 01 is nearly still. Variant 02 limits motion to photo reveals |

## Deployment

Each variant is a self-contained HTML file that reads shared binaries from the sibling `assets/` folder through relative paths.

- Local preview: `cd .spec/workspaces/mockup/deliverables/design/mockups/mockup && python3 -m http.server 8080`, then open `http://localhost:8080/variant-01-dockside-ledger.html` or `variant-02-shop-floor-story.html`. Serve over HTTP so videos and caption tracks load.
- Cloudflare Pages: `npx wrangler pages deploy .spec/workspaces/mockup/deliverables/design/mockups/mockup --project-name harborview-mockups`. Upload the whole folder so `assets/` ships with the HTML. Every asset is under the 25 MiB per-file limit.

## Handoff Notes

- Review both variants at 375px, 768px, 1024px and 1440px.
- Variant 01 leads with contact and facts. Variant 02 leads with the people and the shop.
- Record the client's choice through the mockup selection script so later phases read one artifact from the active set.
- Per-variant photo treatments are in `_photo-treatments.yaml`.

## Animation Tier

- variant-01-dockside-ledger: `animation_tier: 1`
- variant-02-shop-floor-story: `animation_tier: 1`
