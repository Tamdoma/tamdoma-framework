# Variant Notes: Harborview Plumbing (plumbing contractor)

Client direction: calm, competent local shop. Trustworthy, not flashy. Six hard requirements (req-1 to req-6): real staged photos, logo, visible callback CTA, and three staged videos (bg-loop hero background, intro-clip captioned content video in tour, silent-tour content clip with text alternative in about).

## Variant Comparison

| Variant | Brief | Section order | Type | Colour | Imagery | Motion | Rationale |
|---------|-------|---------------|------|--------|---------|--------|-----------|
| 01 Dockside Ledger | `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-01-brief.md` | header, hero, contact, services, tour, about, testimonials, footer | One sober sans (Public Sans 400/600/700), moderate scale (~3rem hero), tabular figures for phone and hours | Canvas base, ink scrim over hero video, hero blue contact strip, paper testimonials. Accent orange only for callback and links, green for guarantee and licence marks | Square-cornered staged photos with 1px border, no filters. Van in hero, team in about, bathroom renovation as testimonial proof | Almost still. Only the hero bg-loop moves (IntersectionObserver start, never under reduced motion). 200ms opacity fade-in via `animation-timeline: view()` with IntersectionObserver fallback | Urgent visitors get phone, callback and trust facts in the first screen, with the callback strip directly under the hero. A ledger tone fits a calm local shop |
| 02 Shop Floor Story | `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-02-brief.md` | header, hero, about, tour, testimonials, services, contact, footer | Humanist serif headings (Source Serif 4, italic quotes) with Source Sans 3 body, larger scale (~3.75rem hero) | Paper base for story sections, canvas for services and contact, ink tour band, hero blue footer. Accent orange for floating callback pill and submit | Large staged photos with 12px radius, no filters. Team photo leads about, bathroom renovation as full-width proof band, van as hero edge context | Scroll-linked clip-path photo reveals (`animation-timeline: view()`, IntersectionObserver class toggle otherwise), hero panel 16px slide-up. Everything shown under reduced motion and JS off | Trust is built through people and the shop before services. A floating callback pill and header phone keep contact one tap away |

## Variant Metadata

### variant-01
- brief_path: `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-01-brief.md`
- file: `variant-01-dockside-ledger.html`
- section_ids: [header, hero, contact, services, tour, about, testimonials, footer]
- requirement_ids: [req-1, req-2, req-3, req-4, req-5, req-6]
- Key decisions: sticky header with callback button, rule-separated service rows (no icon cards), large pull-quote testimonials, `about` pairs the silent-tour clip and its caption with the about copy, and an `about-shop` split group carries the team photo.

### variant-02
- brief_path: `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-02-brief.md`
- file: `variant-02-shop-floor-story.html`
- section_ids: [header, hero, about, tour, testimonials, services, contact, footer]
- requirement_ids: [req-1, req-2, req-3, req-4, req-5, req-6]
- Key decisions: centred logo header, copy on a paper panel overlapping the hero video edge, fixed bottom-right callback pill on all viewports, compact two-column services with highlighted emergency line.
