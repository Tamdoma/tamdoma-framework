# Mockup Notes: Harborview Plumbing Website

## Design Source

- Tokens: `.spec/workspaces/mockup/deliverables/design/systems/mockup/tokens.yaml` (system "Harbor Light", light theme).
- Both variants inject every token category into the Tailwind config: brand primary, secondary, and accent 50-950 scales, neutral 50-950, semantic success/warning/error/info (light/DEFAULT/dark), surfaces canvas/paper/ink/hero, text and text-on-dark roles, border default/subtle, brand link roles, font families heading/body/mono, focus ring, 44px touch target, and the reduced-motion duration.
- Both variants emit `bg-surface-canvas`, `bg-surface-paper`, `bg-surface-ink`, and `bg-surface-hero` utilities bound to their `surface_foreground` roles. Body background is `canvas` in both.
- Client fonts: none supplied (`primitive.typography.client_fonts.fonts` is empty). Variant-chosen Google fonts are declared in each file's `font-delivery` note. The font-delivery check passed.

## Research Findings

No gap research ran (`research[]` is absent from the assignments). The briefs were written inside this industry frame:

| Finding | Source | How Applied |
|---------|--------|-------------|
| Visitors arrive with an urgent problem and decide in seconds whether to call | https://www.ciwebgroup.com/blog/plumbing-website-design-guide-2026, https://www.fieldpromax.com/blog/9-tips-for-converting-plumbing-landing-page | Callback and click-to-call in the header at every breakpoint in both variants. Variant 02 puts the callback strip directly under the hero and adds a mobile bottom bar. |
| Company name, services, service area, and hours belong above the fold | https://www.ciwebgroup.com/blog/plumbing-website-content, https://cyberoptik.net/blog/ultimate-guide-to-plumbing-website-design | Hero names Harborview Plumbing and Harrison. Service window and area appear in contact and footer. |
| Trust proof: licensing, insurance, years in business, written quotes, guarantees, specific reviews | https://hookagency.com/blog/why-homeowners-dont-trust-you/, https://cubecreative.design/blog/small-business-marketing/fix-home-service-website-trust-issues | About copy surfaces licensed and insured, written quotes, and the two-year guarantee. Two named testimonials in both variants. |
| Real photos of the team and vans instead of stock models | https://www.simpalm.com/blog/plumber-website-design-guide, https://hookagency.com/blog/why-homeowners-dont-trust-you/ | Only staged project photos are used: van in the hero, team in about, bathroom renovation in services. |
| Short forms (name, phone, need) convert better | https://www.fieldpromax.com/blog/9-tips-for-converting-plumbing-landing-page | Callback form asks only name, phone, and what needs fixing. |
| Experimental layouts, hidden navigation, and decorative motion that delays the call action do not fit | https://www.ciwebgroup.com/blog/plumbing-website-design-guide-2026 | No preloaders, scroll lock, or custom cursors. Motion is light and never hides content or the call action. |

## Deployment

Cloudflare Pages:

1. Upload the whole `.spec/workspaces/mockup/deliverables/design/mockups/mockup/` folder, including `assets/`. The variants reference only relative `assets/…` paths.
2. `npx wrangler pages deploy .spec/workspaces/mockup/deliverables/design/mockups/mockup --project-name harborview-mockups`
3. Open `/variant-01-harbor-ledger.html` and `/variant-02-harbor-dispatch.html` on the deployed URL.

Local preview:

```bash
cd .spec/workspaces/mockup/deliverables/design/mockups/mockup
python3 -m http.server 8080
# http://localhost:8080/variant-01-harbor-ledger.html
# http://localhost:8080/variant-02-harbor-dispatch.html
```

Tailwind and fonts load from CDNs, so preview needs network access.

## Handoff Notes

- Review both variants at 375px, 768px, 1024px, and 1440px.
- Variant 01 is the calmer, light, written-quote direction. Variant 02 is the photo-led, dispatch-desk direction with the callback directly under the hero.
- Record the choice with `select-mockup.ts select`. The selected file becomes the source for component extraction (`design-create-components`) and page mockups.
- Photo treatments per variant are in `_photo-treatments.yaml`, keyed by staged `delivered_path`.
- Variant 02 renders homepage copy only. The about-page copy (`about.md` shop and standards) is not on its homepage. Variant 01 renders it in an `about-shop` group. The authoritative content check is `test-verify/verify/mockup-content-coverage`.

## Animation Tier

| Variant | animation_tier | Driver |
|---------|----------------|--------|
| variant-01 | 1 | CSS `animation-timeline: view()` behind `@supports`, small IntersectionObserver fallback, no JS engine |
| variant-02 | 1 | CSS `animation-timeline: scroll()` behind `@supports`, passive scroll listener fallback, no JS engine |
