# Mockup Notes: Harborview Plumbing (mockup)

## Design Source

- Tokens: `.spec/workspaces/mockup/deliverables/design/systems/mockup/tokens.yaml`
- Both variants carry a `tailwind.config` block (line 14) built from that file. Token injection was checked by targeted grep only, not a full key-by-key diff.
- Client fonts: none declared. Both variants use Google Fonts families declared in their `#font-delivery` note. `check-font-delivery.ts` exited 0.
- Media: staged bundle at `assets/` with `assets/provenance.json` (12 files, 3 `video_groups[]`).

## Research Findings

No gap research ran (`research[]` absent in assignments). The planner's industry frame supplied these findings.

| Finding | Source | How Applied |
|---------|--------|-------------|
| Plumbing visitors are often urgent and on a phone. The first screen must show services, area, and how to reach a person | simprogroup.com/blog/plumbing-websites, ciwebgroup.com plumbing guide 2026 | V01 puts the callback strip second with a sticky header CTA. V02 adds a floating callback button |
| Real photos of crew, van, and finished work build trust. Stock reads as generic | simpalm.com plumber design guide, hookagency.com plumbing websites | Both variants use only staged project photos and staged videos |
| Licensing, written quotes, guarantees, and named reviews should sit near the CTA | emulent.com/?p=1210, coloradowebimpressions.com | Guarantee and licensed marks in secondary green. Testimonials near services (V02) or after services (V01) |
| Navigation should lead with services before company history | framer.com Pipes template, hookagency.com | V02 places services directly after the hero |
| Experimental agency layouts and slow decorative effects do not fit | ciwebgroup.com, simprogroup.com | Neither variant uses collage, preloaders, or custom cursors. Motion is limited to one structural or editorial effect each |

## Deployment

Cloudflare Pages:

1. Deploy the whole folder so `assets/` stays a sibling of the HTML files: `npx wrangler pages deploy .spec/workspaces/mockup/deliverables/design/mockups/mockup --project-name <pages-project>`
2. Open `/variant-01-dock-ledger.html` and `/variant-02-harbor-logbook.html` on the preview URL.

Local preview:

```bash
cd .spec/workspaces/mockup/deliverables/design/mockups/mockup && python3 -m http.server 8080
```

Then open `http://localhost:8080/variant-01-dock-ledger.html`. Serve over HTTP rather than `file://` so videos and captions load.

## Handoff Notes

- Show the client both variants on a phone first. The main difference is CTA placement: sticky header plus callback strip (V01) versus floating button with services first (V02).
- The operator records the choice with `.claude/workflow/scripts/select-mockup.ts select`. Component extraction reads the selected variant only.
- Do not select either variant until the req-4 background controller is fixed (see `_variant-notes.md`).

## Animation Tier

- variant-01: `animation_tier: 1`
- variant-02: `animation_tier: 1`
