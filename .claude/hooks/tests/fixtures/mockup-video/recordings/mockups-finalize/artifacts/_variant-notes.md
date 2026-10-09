# Variant Notes: Harborview Plumbing (mockup)

Business type: plumbing contractor. Variants: 2. No selection recorded.

## Variant Comparison

| Variant | Brief | Section order | Type | Colour | Imagery | Motion | Rationale |
|---------|-------|---------------|------|--------|---------|--------|-----------|
| 01 harbor-ledger | `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-01-brief.md` | header, hero, services, tour, about, testimonials, contact, footer | Public Sans for heading and body. Modest scale (hero ~3rem desktop, 2.25rem mobile), uppercase letter-spaced eyebrows, tabular figures for phone and hours | Canvas for most sections, ink under the hero scrim and in the footer, paper for testimonials, brand blue (hero surface) only for contact. Accent reserved for the callback CTA. Ledger rules from `border.default`/`border.subtle` | Square-ish corners (4-6px), no filters. Bathroom renovation beside the remodel row, team-at-work in about, van exterior in contact. Logo SVG in header and footer | bg-loop hero video plus a 12px/300ms fade-and-rise on each services row. Driver: IntersectionObserver with CSS transitions. Motion is on text rows, never images | Services-first ledger answers the problem-first visitor fast. Orderly ruled rows read calm and competent |
| 02 dockside-workbook | `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-02-brief.md` | header, hero, about, testimonials, tour, services, contact, footer | Source Serif 4 headings and pull quotes, Source Sans 3 body. Hero ~3.25rem desktop, sentence case. Pull quote 1.75rem serif italic | Paper for testimonials, ink for tour and footer, canvas for about, services and contact. Brand blue only as hero scrim tint. Accent fill on every callback CTA. Light `border.subtle` borders | Soft corners (12-16px), paper-coloured frame on the tour panel, no filters. Wide team-at-work photo leads about, tall portrait bathroom panel in services, van exterior strip in contact | bg-loop hero video plus a 1.04 to 1.0 scale-in (600ms) on the about and services photos. Driver: native `animation-timeline: view()` when `CSS.supports` reports it, IntersectionObserver class toggle otherwise. Motion is on images, not text | People-first order sells a long-standing family shop on trust: who they are and what neighbours say come before the service list |

## Variant Metadata

### variant-01 (harbor-ledger)

- File: `variant-01-harbor-ledger.html`
- brief_path: `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-01-brief.md`
- section_ids: header, hero, services, tour, about, testimonials, contact, footer
- Rendered split group: `about-shop` follows `about` (dense about content split, shared canvas banding)
- requirement_ids: req-1, req-2, req-3, req-4, req-5

### variant-02 (dockside-workbook)

- File: `variant-02-dockside-workbook.html`
- brief_path: `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-02-brief.md`
- section_ids: header, hero, about, testimonials, tour, services, contact, footer
- requirement_ids: req-1, req-2, req-3, req-4, req-5

## Key Differences

- Order: 01 puts services right after the hero. 02 puts about and testimonials before services.
- Type: 01 is all grotesque sans. 02 pairs a serif with a sans.
- Motion: 01 moves text rows. 02 moves photos.
- Imagery: 01 uses tight corners and ruled lists. 02 uses soft framed photos at large crops.
