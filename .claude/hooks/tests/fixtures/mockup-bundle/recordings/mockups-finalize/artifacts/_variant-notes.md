# Variant Notes: Harborview Plumbing Website

Business type: plumbing contractor. Variants: 2. Client direction: calm, competent local shop, trustworthy, not flashy.

## Variant Comparison

| Variant | Brief | Section order | Type | Colour | Imagery | Motion | Rationale |
|---------|-------|---------------|------|--------|---------|--------|-----------|
| 01 Harbor Ledger | .spec/workspaces/mockup/context/design/mockup/unit-specs/variant-01-brief.md | header, hero, services, about, testimonials, contact, footer | Sober editorial pairing: Source Serif 4 headings, Source Sans 3 body. Modest scale (hero ~3.5rem, h2 ~2rem), 1.6 line height, 65ch measure. | Mostly `canvas`, `paper` for testimonials, `hero` overlay band in the hero only, `ink` for contact and footer. Accent only on callback CTA and links. | Full-bleed van-exterior hero with a lower overlay band, team-at-work in a 3:2 frame in about, bathroom-renovation as a narrow strip above the contact form. Straight photos, small radius. | Sections fade up 12px once on scroll (IntersectionObserver, native `animation-timeline: view()` where supported). Header gains a soft shadow after the hero. | Reads top to bottom like a ledger. Puts the van and crew before claims, and gives the written-quote and guarantee lines visual weight. Fits the quiet, plain-spoken direction. |
| 02 Dock Street Workbook | .spec/workspaces/mockup/context/design/mockup/unit-specs/variant-02-brief.md | header, hero, testimonials, about, services, contact, footer | Workmanlike sans: Archivo headings at heavy weight, Public Sans body. Larger scale (hero ~4rem, h2 ~2.25rem), tabular figures in the numbered services list. | Primary blue leads on header and contact (`hero`). `canvas` body, `paper` testimonials, `ink` footer only. Accent on callback buttons and the 24/7 tag. Secondary green for form success. | Split hero with team-at-work in a tall frame, full-width bathroom-renovation band under the about panel, van-exterior beside contact. Medium radius with thin `border-default` outline. | Only the callback moves: hero callback card slides in 16px on load, submit ring pulses once after 2s, focus rings transition. CSS keyframes, no JS engine. | Callback form in the first screen and reviews right after it. Proof comes before the service list, which suits stressed visitors on a phone. |

## Variant Metadata

### variant-01 (variant-01-harbor-ledger.html)

- `brief_path`: .spec/workspaces/mockup/context/design/mockup/unit-specs/variant-01-brief.md
- `section_ids`: [header, hero, services, about, testimonials, contact, footer]
- `requirement_ids`: [req-1, req-2, req-3]
- Key decisions: no icon grid (three ruled service rows), two-year guarantee set as a larger pull line, no carousel, header callback CTA stays visible beside the mobile menu button.

### variant-02 (variant-02-dock-street-workbook.html)

- `brief_path`: .spec/workspaces/mockup/context/design/mockup/unit-specs/variant-02-brief.md
- `section_ids`: [header, hero, testimonials, about, services, contact, footer]
- `requirement_ids`: [req-1, req-2, req-3]
- Key decisions: callback card in the hero, testimonials placed straight under the hero, numbered 01-03 services list, fixed bottom callback bar on mobile with matching page padding.

## Hard Requirements

| id | Requirement | 01 | 02 |
|----|-------------|----|----|
| req-1 | Real staged project photos only | Pass: 3 staged photos, 0 external or stock URLs | Pass: 3 staged photos, 0 external or stock URLs |
| req-2 | Business logo shown | Pass: `assets/logo.svg` in header and footer | Pass: `assets/logo.svg` in header and footer |
| req-3 | Request-a-callback CTA visible | Pass: 5 "Request a callback" matches, header CTA persistent | Pass: 9 matches, header button plus mobile bottom bar |
