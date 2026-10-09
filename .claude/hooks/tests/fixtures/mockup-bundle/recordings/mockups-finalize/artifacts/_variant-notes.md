# Variant Notes: Harborview Plumbing Website

Business type: plumbing contractor. Variants: 2 (explicit count). Assignments: `.spec/workspaces/mockup/context/design/mockup/unit-specs/_variant-assignments.yaml`.

Client direction: "Harborview Plumbing is a calm, competent local shop — trustworthy, not flashy. Hard requirements: every homepage variant must use the real staged project photos from the media pool (never placeholders, stock imagery, or external photo URLs), must show the business logo, and must keep the request-a-callback CTA visible. Otherwise explore freely."

## Variant Comparison

| Variant | Brief | Section order | Type | Colour | Imagery | Motion | Rationale |
|---------|-------|---------------|------|--------|---------|--------|-----------|
| 01 `variant-01-harbor-ledger.html` | `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-01-brief.md` | header, hero, about, services, testimonials, contact, footer | Source Serif 4 headings, Public Sans body. Modest scale: hero headline is the only large element (about 3.5rem desktop, 2.25rem mobile), section headings near 1.75rem, 1.6 line height, 65ch measure, letter-spaced ledger labels. | Mostly `canvas` with `paper` banding for testimonials and contact. Primary 500-700 for headings and rules. Accent reserved for the callback button. Footer on `ink`. | Framed, square-cornered photos with a thin rule and caption, like evidence on a job sheet. Van in a split hero (dominant), team photo in about, bathroom renovation beside the remodel row. | Section rules draw in and content lifts 8px as each section enters view. CSS `animation-timeline: view()` behind `@supports`, IntersectionObserver path otherwise. Content visible by default, off under reduced motion. | A light, written-quote page that matches the "calm, competent" direction. Sticky header keeps phone and callback in view, hero names Harrison and the 40-year history, about surfaces licensing, written quotes, and the two-year guarantee. |
| 02 `variant-02-harbor-dispatch.html` | `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-02-brief.md` | header, hero, contact, services, testimonials, about, footer | Barlow Condensed 600 headings, IBM Plex Sans body. Larger scale contrast: hero headline about 4.5rem desktop, 2.75rem mobile, section headings near 2.25rem, tabular figures for phone numbers. | Strong banding: `hero` surface over the hero photo and in the footer, `ink` for testimonials and the scrolled header, `paper` for the contact strip, `canvas` for services and about. Accent callback buttons on every surface. Secondary green only as an "on call" status dot. | Edge-to-edge photos, no frames or captions. Full-bleed van hero under a partial `hero` scrim (dominant), bathroom renovation as a wide band in services, team photo filling half of about. | Header turns from transparent to solid `ink` and shrinks on scroll, hero photo drifts slower than the page. CSS `animation-timeline: scroll()` behind `@supports`, passive scroll listener otherwise. Parallax and transitions off under reduced motion. | A photo-led dispatch-desk page for the urgent visitor. The callback strip sits directly under the hero, and the header plus a mobile bottom bar keep call and callback in view. Trust proof follows for visitors who keep reading. |

## Variant Metadata

### variant-01 (harbor-ledger)

- `brief_path`: `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-01-brief.md`
- `section_ids`: [header, hero, about, services, testimonials, contact, footer]
- `requirement_ids`: [req-1, req-2, req-3]
- Rendered `data-section` values: header, hero, about, about-shop, services, testimonials, contact, footer. `about-shop` is a split group of `about` that carries the about-page shop and standards copy.
- Creative decisions: square corners, hairline `line-default` rules, no card grids, `paper` banding, accent used on one action only.

### variant-02 (harbor-dispatch)

- `brief_path`: `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-02-brief.md`
- `section_ids`: [header, hero, contact, services, testimonials, about, footer]
- `requirement_ids`: [req-1, req-2, req-3]
- Rendered `data-section` values: header, hero, contact, services, testimonials, about, footer.
- Creative decisions: full-bleed photography, heavy surface banding, fixed mobile bottom action bar with body padding so nothing is covered, no section reveals.

## Hard Requirements

| Id | Requirement | variant-01 | variant-02 |
|----|-------------|------------|------------|
| req-1 | Real staged project photos only | All three staged `assets/photos/home/*.webp` photos, no external image URLs | All three staged `assets/photos/home/*.webp` photos, no external image URLs |
| req-2 | Business logo shown | `assets/logo.svg` in header and footer | `assets/logo.svg` in header and footer |
| req-3 | Request-a-callback CTA visible | Sticky header callback button at every breakpoint, plus hero and contact | Header callback button at every breakpoint, contact strip under the hero, mobile bottom bar, footer |
