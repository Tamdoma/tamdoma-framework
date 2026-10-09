# Mockup Notes — Harborview Plumbing (mockup)

## Design Source

- Tokens: `.spec/workspaces/mockup/deliverables/design/systems/mockup/tokens.yaml`
- Both variants inject the full token set into `tailwind.config`: primary, secondary and accent 50-950 scales, the neutral scale, semantic success/warning/error/info, typography colours, border colours, and font families (heading, body, mono).
- Every declared surface (`canvas`, `paper`, `hero`, `ink`) is emitted as a `bg-surface-<name>` utility and used in both variants.
- No client fonts are supplied (`primitive.typography.client_fonts.fonts` is empty). Variant 01 chose Newsreader and Public Sans (Google). Variant 02 chose Figtree (Google) with system-ui and ui-monospace stacks. Each variant declares its families in `<script type="application/json" id="font-delivery">`.
- Media: the staged bundle lives in `assets/`, bound by `assets/provenance.json` (12 files, 3 `video_groups[]`).

## Research Findings

The prep phase recorded an industry frame and no separate `research[]` entries. The findings below come from the industry frame.

| Finding | Source | How Applied |
|---------|--------|-------------|
| Visitors are mostly homeowners on phones, mid-problem, who need the service, area and contact within seconds. | https://dev.to/abdul_rehmandev/5-website-mistakes-that-cost-plumbing-companies-new-customers-5gc9 | Both heroes name the service and Harrison. The phone `tel:` link and the callback CTA are in the first screen. |
| A large tap-to-call number plus a secondary callback option is expected. | https://en.wikipedia.org/wiki/Click-to-call | V01 uses a sticky header callback button with the phone link. V02 uses a sticky mobile call/callback bar and a contact band right after the hero. |
| Trust comes from years in business, licensing, real reviews, real job photos, written quotes and guarantees. | https://latestfeeds.substack.com/p/how-professional-website-design-increases-credibility-and-trust | Trust marks use secondary green. Real staged job photos and customer testimonials are shown. |
| Sites lose visitors through hidden phones, poor mobile layouts, slow loads and dated or generic looks. | https://blog.designcrowd.com/article/2239/web-design-tips-for-home-service-businesses | Mobile-first layouts, no heavy libraries, phone visible at every width. |
| Experimental agency layouts, heavy animation, fake urgency and stock imagery do not fit the industry. | https://dribbble.com/services/163881-Modern-Plumbing-Website-Design-Redesign, https://www.designcrowd.com/jobs/job/4098353 | No horizontal scroll, collage, marquee, countdown or stock images. Motion is limited to the hero loop and light reveals or interaction feedback. |

## Deployment

Cloudflare Pages:

1. Deploy the whole folder, including `assets/`, since every reference is relative to the HTML file.
2. `npx wrangler pages deploy .spec/workspaces/mockup/deliverables/design/mockups/mockup --project-name harborview-mockups`
3. Open `/variant-01-dock-ledger.html` and `/variant-02-harbor-signal.html` on the Pages URL.

Local preview:

```bash
cd .spec/workspaces/mockup/deliverables/design/mockups/mockup
python3 -m http.server 8080
# http://localhost:8080/variant-01-dock-ledger.html
# http://localhost:8080/variant-02-harbor-signal.html
```

Use a local server rather than `file://` so video and caption (`.vtt`) loading behaves as it will in production. All staged files use Lens-allowed extensions and are under 25 MiB.

## Handoff Notes

- The client picks one direction. Variant 01 (Dock Ledger) is story-first and editorial. Variant 02 (Harbor Signal) is action-first and structured.
- Review on a phone at 375px and on desktop at 1440px. Check that the callback CTA stays reachable while scrolling.
- Check the three videos. The hero loop plays only when on screen, and its toggle pauses it. The tour clip starts only on click, with English captions. The silent shop-floor clip in about shows its text alternative beside it.
- Record the selection with `select-mockup.ts select` before the components phase runs.
- Builder findings to resolve upstream: the IA file (`.temp/mockup-video/ia/architecture.md`) names "Spine Plumbing Co" and uses root-absolute routes. Both variants use in-page anchors for navigation instead.

## Animation Tier

- variant-01: `animation_tier: 1`
- variant-02: `animation_tier: 1`
