# Component Notes: Northlight Painting Co

Source variant: `.claude/hooks/tests/fixtures/declared-surfaces/family/mockup/variant.html`
Design system: Harbor Light (`tokens.yaml`, light only, surfaces canvas, paper, ink, hero)

## Taxonomy

| Component | Category | Variant section | Shape role | Image eligible |
|---|---|---|---|---|
| `comp-block-stat` | content-blocks | stats `<dl>` row | stats | no |
| `comp-section-content` | content-blocks | body | body-prose | no |
| `comp-section-cta` | content-blocks | cta | cta | no |
| `comp-hero-home` / `comp-hero-home-image` | heroes-banners | hero | hero | yes |
| `comp-header` | navigation | header | n/a | no |
| `comp-footer` | navigation | footer | n/a | no |
| `comp-section-stats` | data-display | stats | stats | no |

All components are `source: variant`. Every content shape (hero, stat-callouts, heading-plus-prose, cta-block) matched a variant section, so there are no content-only components. The IA has no dropdown or mega-menu, so there are no IA navigation components.

## Surfaces

Components carry no `bg-surface-*` class except where noted. Text uses only `text-role-*` classes, which resolve against whatever declared surface the composition applies.

`comp-section-stats` paints its own surface. Its `banded` variant keeps the variant's inline `linear-gradient(135deg, #16324f 0%, #1e5b8e 100%)` and `text-white` verbatim. Compositions record it as `{"component_owned": {"component": "comp-section-stats", "variant": "banded"}}`, and the build adds no surface class around it. White text on the lightest stop (#1E5B8E) is 7.14:1, so the whole gradient passes AA.

The other homepage sections inherit the `canvas` page surface, matching the variant, which puts no background on them. A composition may still assign a declared name (`paper`, `ink`, `hero`) to `comp-section-content` or `comp-section-cta` because their text uses roles only.

## Visual Weight Strategy

- `comp-hero-home` base: oversized headline (text-5xl to text-7xl, extrabold) plus a short amber accent rule above it. There is no image well.
- `comp-hero-home-image`: two-column split with a 4:3 photo cell. Removing the photo leaves an empty column.

## Decisions

- IDs follow the existing composition (`comp-hero-home`, `comp-section-content`) so `out-composer/custom/home.json` resolves without changes. `data-section` values derive from these roots (`hero-home`, `content`) rather than the variant's `hero` and `body`.
- Real writer copy replaces the variant's hero paragraph. The CTA adds the writer's H3 and `/contact/` link. Paragraph census passes: every source paragraph has a `<p>`.
- The CTA link is an outlined `text-role-link` button rather than a filled accent. That keeps it inside the closed role vocabulary on every declared surface.
- The variant carries no CSS, JS, fonts, or motion. `_variant-code/manifest.json` is empty, `_motion-record.json` has no sections, and there is no `_font-delivery.json`. Tailwind utilities are the styling source.

## Developer Handoff

- Bind surfaces as `dev-build-astro/libraries/tailwind-integration.md` describes: one `bg-surface-<name>` utility per declared background that sets the five `--role-*` variables, plus `text-role-*` utilities that read them. The library's Tailwind config plugin uses the same binding with values from `tokens.yaml`.
- `comp-section-stats` renders `comp-block-stat` for each stat item and must not be wrapped in a surface class.
- `comp-hero-home-image` requires an image. No photos were supplied, so the library uses a placeholder.
