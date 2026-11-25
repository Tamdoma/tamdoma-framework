# Service Area Grid

## Purpose

`ServiceAreaGrid` is the canonical local-business geo-route grid section. It renders the IA-owned city inventory through `dataSource`.

## Prop Interface

```ts
type CountyGroup = Array<{
  county: string;
  cities: Array<{
    label: string;
    href: string;
    isFeatured?: boolean;
  }>;
}>;

type ServiceAreaGridProps = {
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

- Wrap the grid in a named region or section with a heading.
- County group headings must be real headings, not visual-only labels.
- City links need descriptive text that stands alone in link lists.
- Keyboard focus order follows the visible county and city order.

## Per-County Card Pattern

Each county renders as a card or grouped block with a county heading, city links, and optional featured city emphasis. Layout may be a compact grid or stacked county list, but the data shape stays `CountyGroup`.

## Bottom CTA Configurability

The optional `cta` prop may render after the county groups. It must not be required for the grid to render, and it must use a project-specific visual treatment from the selected variant.

## URL-Transform Variant

The section binds canonical data with:

```json
{
  "kind": "canonical",
  "source": "navigation-spec-v1",
  "projection": "county-grouped-cities",
  "variant": "default"
}
```

The default variant writes `src/data/shared/county-grouped-cities.json`. Per-service variants write `src/data/shared/county-grouped-cities--<service-slug>.json` as described in `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`.

## Composition Example

```json
{
  "order": 6,
  "component": "comp-section-service-area-grid",
  "variant": "base",
  "rationale": "The section renders IA-owned service area links without writer-side city enumeration.",
  "dataSource": {
    "kind": "canonical",
    "source": "navigation-spec-v1",
    "projection": "county-grouped-cities",
    "variant": "plumbing"
  },
  "props": {
    "eyebrow": "Service areas",
    "headline": "Plumbing help across every nearby county",
    "subhead": "Find the nearest city page and see where our team is already working.",
    "cta": {
      "label": "Request service",
      "href": "/contact"
    }
  },
  "background": "linen",
  "decorations": []
}
```

## Writer-Bound Geo Section

A geo section may instead bind a writer source: writer `content_source`/`content_mapping` with `binding` refs for the framing props (`eyebrow`, `headline`, `subhead`, `cta`) and the town collection prop bound as `{ "projection": "office-towns" }` — the page's office's `geo_area` routes in plan order without the page's own town member, items `{ title, href }`. One page uses one form or the other: one geo surface per page either way, never both.

## Verifiers

- Zero resolved links halt with `CANONICAL_LINKS_EMPTY`.
- Unknown `dataSource.variant` values halt with `CANONICAL_VARIANT_UNKNOWN`.

## Per-Project Adaptation

Layout, color, spacing, and interaction details come from the selected variant aesthetic. The contract only fixes data shape, accessibility, canonical data ownership, and verifier expectations.
