# Mockup Notes: Harborview Plumbing (mockup)

## Design Source

- Tokens: `.spec/workspaces/mockup/deliverables/design/systems/mockup/tokens.yaml` (design system "Harbor Light", light theme).
- Both variants inject the full token set into their Tailwind config: brand primary/secondary/accent scales, neutral scale, semantic colours, declared surfaces (canvas, paper, ink, hero) with their `surface_foreground` roles, text and border colours, font families, client fonts (none supplied) and accessibility values (touch target 44px, focus ring).
- Fonts: no client fonts supplied. Variant-chosen Google Fonts are declared in each file's `font-delivery` note. 01 uses Public Sans. 02 uses Source Serif 4 and Source Sans 3. `check-font-delivery.ts` passed.
- Media: staged bundle under `assets/` with `assets/provenance.json` (3 photos, 1 raster logo, `logo.svg`, 2 `video_groups[]`: bg-loop background and intro-clip content with English captions).

## Research Findings

No gap research ran (`research[]` is absent from the assignments). The industry frame below guided both briefs.

| Finding | Source | How Applied |
|---------|--------|-------------|
| Visitors arrive problem-first and need service, area and one action above the fold | https://www.ciwebgroup.com/blog/plumbing-website-design-guide-2026 | Both heroes name the shop, the service area and the callback CTA |
| Contractor homepages should show verifiable trust signals and real reviews | https://www.shiftflow.app/playbook/what-should-a-contractor-homepage-include | Verbatim testimonials, trust markers drawn only from the copy |
| Real photos of team, trucks and work beat stock imagery | https://cyberoptik.net/blog/ultimate-guide-to-plumbing-website-design | Only staged project photos and videos are used, no external media |
| Separate urgent and planned contact paths, keep mobile fast | https://www.simpalm.com/blog/plumber-website-design-guide | Call link beside the callback CTA. Background video binds only in view and never under reduced motion |

## Deployment

Cloudflare Pages:

1. Upload the whole `mockup/` folder (HTML files plus `assets/`) as the Pages project root. All references are relative, so the folder works at any path.
2. `npx wrangler pages deploy .spec/workspaces/mockup/deliverables/design/mockups/mockup --project-name <project>`
3. Open `/variant-01-harbor-ledger.html` and `/variant-02-dockside-workbook.html` on the preview URL.

Local preview:

```bash
cd .spec/workspaces/mockup/deliverables/design/mockups/mockup
python3 -m http.server 8080
# open http://localhost:8080/variant-01-harbor-ledger.html
```

Serve over HTTP rather than `file://` so the videos and caption track load.

## Handoff Notes

- Show the client both variants on a phone and a desktop. Ask which order fits how they sell: services-first (01) or people-first (02).
- Record the choice with `.claude/workflow/scripts/select-mockup.ts select`. Component extraction then works from the chosen file only.
- The chosen variant's photo treatments are in `_photo-treatments.yaml`.

## Animation Tier

- variant-01 harbor-ledger: `animation_tier: 1`
- variant-02 dockside-workbook: `animation_tier: 1`

Both use inline CSS and IntersectionObserver only, no animation library. Content stays visible with JS off and under reduced motion.
