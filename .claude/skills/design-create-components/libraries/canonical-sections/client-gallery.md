# Client Gallery

## Purpose

`ClientGallery` is the canonical local-business photo gallery section. It pairs writer-authored framing copy through `content_source` with composition-carried `images`.

## Prop Interface

Photos arrive through the section's `images` array; each entry is `{ slot, media_path, alt, caption? }` with `alt` required and `media_path` rooted under `/public/` or `/.spec/`.

Required framing props or content fields:

```ts
type ClientGalleryFraming = {
  eyebrow?: string;
  headline: string;
  subhead: string;
  cta?: {
    label: string;
    href: string;
  };
};
```

## Accessibility Contract

- Every photo requires meaningful `alt` text.
- Each image item uses semantic `<figure>` and optional `<figcaption>` when a caption exists.
- Interactive filters, lightbox triggers, or CTA controls need visible focus states.
- The first visible gallery item may load eagerly only when the section appears above the fold; all other images use `loading="lazy"`.

## Responsive Layout

- Mobile: one column, captions below images.
- Tablet: two columns with consistent image aspect ratios.
- Desktop: three columns for `standard` and `masonry`; `featured-tile` may use a 2x2 featured tile at the start of the grid.
- Color, spacing, radius, and shadow choices come from the selected variant aesthetic per `.claude/skills/design-create-components/libraries/aesthetic-doctrine.md`.

## Hover Treatment

Hover and focus treatments may reveal captions, tags, or a view affordance. The image remains inspectable without hover, and text contrast must remain readable over image overlays.

## Composition Example

```json
{
  "order": 5,
  "component": "comp-section-client-gallery",
  "variant": "base",
  "rationale": "The section shows real client work without asking writers to enumerate media records.",
  "content_source": "client-gallery",
  "images": [
    { "slot": "gallery-1", "media_path": "/public/images/project-01.webp", "alt": "Kitchen remodel with new cabinetry" },
    { "slot": "gallery-2", "media_path": "/public/images/project-02.webp", "alt": "Bathroom tile work in progress" }
  ],
  "background": "linen",
  "decorations": []
}
```

## Verifiers

- `images[].media_path` participates in Gate 3 path safety.

## Migration Note

For an existing hand-rolled gallery, remove writer-side structured photo arrays from unit specs and keep only editorial framing copy. Carry photos in the composition's `images[]` (`{ slot, media_path, alt }` entries with `media_path` under `/public/` or `/.spec/`), and keep `content_source` for the writer-owned `headline`, `subhead`, optional `eyebrow`, and optional `cta`.

For a hand-rolled service area grid migrated at the same time, drop writer-owned city or county enumeration fields, use `dataSource: { "kind": "canonical", "source": "navigation-spec-v1", "projection": "county-grouped-cities", "variant": "default" }` or a service-slug variant, and regenerate writer copy so the service-area framing block lands in the unit spec for composition-map hydration.
