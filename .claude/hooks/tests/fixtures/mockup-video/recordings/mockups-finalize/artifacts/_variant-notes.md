# Variant Notes — Harborview Plumbing (mockup)

Business type: plumbing contractor. Variants: 2 (explicit count). Client direction: calm, competent local shop, trustworthy and not flashy.

## Variant Comparison

| Variant | Brief | Section order | Type | Colour | Imagery | Motion | Rationale |
|---------|-------|---------------|------|--------|---------|--------|-----------|
| 01 | `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-01-brief.md` | header, hero, about, services, tour, testimonials, contact, footer | Editorial. Newsreader serif headings at a restrained display size, Public Sans body at a 60-68ch measure, tracked uppercase section labels, serif italic pull-quote testimonials. | Light. Canvas and paper bands alternate. Primary for headings, rules and logo context. Accent 700 callback button. Hero surface only as the video overlay tint. Ink once, for the footer. Secondary green for trust marks. | Hero poster from the bg-loop video. Team-at-work photo in the about rail (4:5 portrait). Bathroom renovation as finished-work proof in services (4:3). Van in contact (4:3). Plain frames, small radius, no filters. | Hero background loop via the contract controller, plus a gentle fade-and-rise of text blocks. Driver: native `animation-timeline: view()` when supported, IntersectionObserver class toggle otherwise. Content visible without JS and under reduced motion. | Story-first page for visitors who want to know who the shop is before calling. Fits the calm direction. Callback stays reachable through a sticky header button at every width. |
| 02 | `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-02-brief.md` | header, hero, contact, services, testimonials, tour, about, footer | Utility. One sturdy sans (Figtree) for headings and body, contrast by weight and size, tabular figures for phone and hours, small primary labels, testimonials in card body text. | Primary-led. Hero surface for the hero panel and contact band. Canvas for services and tour. Paper for testimonials. Ink for about and footer. Accent callback button on light surfaces, accent-on-dark treatment on hero and ink. Secondary green chips for guarantee and licensing. | Hero poster from the bg-loop video. Van as the primary image in the contact band (16:10). Bathroom renovation as the dominant proof tile in services (16:10, 16:8 at md). Team-at-work beside the silent clip on ink in about (16:9). Medium radius, subtle shadow on light surfaces only. | Hero background loop via the contract controller, plus hover and focus feedback on cards and buttons, and a mobile sticky call/callback bar that slides in after the hero CTA leaves view. Driver: CSS transitions plus one IntersectionObserver. Bar is static and visible without JS. No scroll reveals. | Action-first page for visitors mid-problem on a phone. Contact band follows the hero, and the sticky bar keeps call and callback in reach. Proof follows the action. |

## Variant Metadata

### variant-01 — Dock Ledger

- file: `variant-01-dock-ledger.html`
- brief_path: `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-01-brief.md`
- section_ids: [header, hero, about, services, tour, testimonials, contact, footer]
- requirement_ids: [req-1, req-2, req-3, req-4, req-5, req-6]

### variant-02 — Harbor Signal

- file: `variant-02-harbor-signal.html`
- brief_path: `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-02-brief.md`
- section_ids: [header, hero, contact, services, testimonials, tour, about, footer]
- requirement_ids: [req-1, req-2, req-3, req-4, req-5, req-6]

## Hard Requirements

| Id | Requirement |
|----|-------------|
| req-1 | Real staged project photos only. No placeholders, stock, or external media URLs. |
| req-2 | Business logo shown. |
| req-3 | Request-a-callback CTA visible. |
| req-4 | `bg-loop` muted hero background video with the verbatim contract controller and an always-visible `data-video-toggle="bg-loop"`. |
| req-5 | `intro-clip` visitor-started content video with an English captions track in the tour section. |
| req-6 | `silent-tour` silent content clip in the about section with its declared text alternative. |
