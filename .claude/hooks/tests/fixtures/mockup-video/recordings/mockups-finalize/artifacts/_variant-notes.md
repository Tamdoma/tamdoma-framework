# Variant Notes: Harborview Plumbing (mockup)

Business type: plumbing contractor. Variants: 2 (explicit count). No selection recorded.

## Variant Comparison

| Variant | Brief | Section order | Type | Colour | Imagery | Motion | Rationale |
|---------|-------|---------------|------|--------|---------|--------|-----------|
| 01 Dock Ledger | `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-01-brief.md` | header, hero, contact, about, tour, services, testimonials, footer | One grotesque (Archivo) for headings and body, about 1.25 ratio, hierarchy from weight and rules, tabular figures for phone, hours, years | Mostly `bg-surface-canvas` with `bg-surface-paper` bands. Primary 500-800 for hero overlay. Accent only on callback CTA and links. Secondary green only on guarantee marks. Footer `bg-surface-ink` | Square-cornered staged photos with thin rule border. Van in contact strip, team-at-work in about (primary), bathroom renovation beside the remodels row | Hero bg-loop plus service-row rules drawing in from the left. Driver: `animation-timeline: view()` with IntersectionObserver fallback | Urgent phone visitors decide on the first screen, so the callback strip sits second and the CTA lives in a sticky header. The ledger idea reads as "written down, accounted for" |
| 02 Harbor Logbook | `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-02-brief.md` | header, hero, services, testimonials, tour, about, contact, footer | Humanist serif headings (Alegreya) with Source Sans 3 body, about 1.333 ratio, display hero headline, serif italic pull quote, display-size phone | Warm-led. `bg-surface-paper` mid-page, `bg-surface-canvas` services, `bg-surface-ink` tour and footer, `bg-surface-hero` contact band. No gradients | Soft 4-8px radius. Bathroom renovation as wide services strip (primary), team-at-work under the about story, van beside the contact phone | Hero bg-loop plus testimonial quotes rising 12px with opacity. Driver: `animation-timeline: view()` with IntersectionObserver class toggle | Proof before story. Services and reviews follow the hero, and a floating callback button keeps the CTA visible after the header scrolls away |

## Variant Metadata

### variant-01

- `brief_path`: `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-01-brief.md`
- `section_ids`: [header, hero, contact, about, tour, services, testimonials, footer]
- `requirement_ids`: [req-1, req-2, req-3, req-4, req-5, req-6]
- File: `variant-01-dock-ledger.html` (sha256 `c51dfa586d63a559375c24f968f8ef0a1f982168ce262d3b1a6a0d329e7499b3`)

### variant-02

- `brief_path`: `.spec/workspaces/mockup/context/design/mockup/unit-specs/variant-02-brief.md`
- `section_ids`: [header, hero, services, testimonials, tour, about, contact, footer]
- `requirement_ids`: [req-1, req-2, req-3, req-4, req-5, req-6]
- File: `variant-02-harbor-logbook.html` (sha256 `e49f7be2a47a754d2517059d2adf1896381a1ad02e9150900c237d6f979fb82b`)

## Open Validation Failure

Both variants fail req-4. Neither emits the `kit/video-playback.md` background controller verbatim, and both add a scroll-exit `pause()` that the contract forbids. See the execution log for details. Fix before client selection.
