# Canonical Data Sources

Canonical data sources are framework-owned inventories that sections may render without asking `write-content` to enumerate the same entities in page copy.

## Rule

A composition section that renders a navigation-resident inventory uses `dataSource` instead of `content_source` or `content_mapping`. The source inventory remains `_navigation-spec.json` with `$schema: "navigation-spec-v1"` as defined in `.claude/skills/design-create-compositions/kit/contracts.md`.

```json
{
  "order": 4,
  "component": "comp-county-city-directory",
  "variant": "base",
  "rationale": "The section renders the IA-owned city inventory without writer duplication.",
  "dataSource": {
    "kind": "canonical",
    "source": "navigation-spec-v1",
    "projection": "county-grouped-cities",
    "variant": "default"
  }
}
```

Sections must declare exactly one content authority:

- `composition-v1`: `content_source` or `dataSource`
- `template-composition-v1`: `content_mapping` or `dataSource`

`dataSource` is for structured inventories. It is not a fallback when writer content is missing.

## Navigation Closure

`_navigation-spec.json` remains the canonical navigation inventory for projections; closure no longer reads residency from it. The `nav-closure` development gate verifies that every built indexable route is either reachable from `/` over built `<a href>` links or declared in `.navigation-closure-intent.json`, while spec presence only runs shape validation. Routes in `.navigation-closure-intent.json` require `schemaVersion: 1` and `routes: [{ "route": string, "reason": string }]`; the manifest is for deliberately non-navigable indexable routes, not for noindex pages or routes that are already reachable.

## Production Projections

| Projection | Variant | Canonical source | Input slice | Output file | Output shape |
|---|---|---|---|---|---|
| `county-grouped-cities` | `default`, `<service-slug>` | `navigation-spec-v1` | County-parent `dropdown.groups[]`, or `footer.columns[]` with county labels (footer `action` entries are skipped) | `src/data/shared/county-grouped-cities.json` or `src/data/shared/county-grouped-cities--<service-slug>.json` | `Array<{ county: string; cities: Array<{ label: string; href: string; isFeatured?: boolean }> }>` |
| `service-family-routes` | `default`, `<location-slug>` | `navigation-spec-v1` | Service-family navigation items, optionally sliced to services available under one location route | `src/data/shared/service-family-routes.json` or `src/data/shared/service-family-routes--<location-slug>.json` | `Array<{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }>` |
| `location-family-routes` | `default`, `<service-slug>` | `navigation-spec-v1` | Location-family navigation items, optionally sliced to locations available under one service route | `src/data/shared/location-family-routes.json` or `src/data/shared/location-family-routes--<service-slug>.json` | `Array<{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }>` |
| `related-page-routes` | `<page-route-slug>` (mandatory) | `navigation-spec-v1` | The consuming page's navigation container, resolved dropdown `groups[]` -> mega-menu `categories[]` -> `footer.columns[]` (footer `action` entries are skipped), minus the page's own route (exact normalized-href self-exclusion) | `src/data/shared/related-page-routes--<page-route-slug>.json` | `Array<{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }>` |

The generated output must be assignable to the consuming component's typed Props interface. Component Props are the source of truth; do not add a parallel `acceptedProjections` field.

## Unit-spec Prop Projections

Unit-spec prop projections bind component framing props to writer-owned unit-spec blocks through a section's `propsSource` field. They are prop authorities, not content authorities — they do not enter the `content_source`/`content_mapping`/`dataSource` mutual-exclusion rule, and they emit no data file. The finalize composition validator resolves the binding against `unit_spec.canonical_section_props`.

| Projection | Variant | Canonical source | Input slice | Output shape |
|---|---|---|---|---|
| `service-area-framing` | `<unit-spec page-type key>` (`homepage`, `service-detail`, `industry-detail`, `geo-page`) | `unit-spec-v1` | `unit_spec.canonical_section_props.service-area-grid.<variant>.props` | Component framing props: `headline`, `subhead`, optional `eyebrow`, optional `cta` |

Template compositions set `variant` to the family's page-type key; CUSTOM compositions set it to the page's own. On `comp-section-service-area-grid` the binding is required and literal framing keys in `props` are forbidden.

## Route Projections

Route projections are render-eligible URL inventories. They let page assembly pass sibling-family route links as data instead of letting components derive hrefs from slugs.

`service-family-routes` entries are limited to `{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }`. The default variant emits the service family. A `<location-slug>` variant emits the service links valid for that location route.

`location-family-routes` entries are limited to `{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }`. The default variant emits the location family. A `<service-slug>` variant emits the location links valid for that service route.

`related-page-routes` entries are limited to `{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }`. Unlike the other route projections it has no default variant: every consumer declares a mandatory `--<page-route-slug>` variant derived from the consuming page's full route path (slashes stripped, segments kebab-joined; the root route `/` uses `home`). The slice is the consuming page's own navigation container — resolved in dropdown `groups[]` -> mega-menu `categories[]` -> `footer.columns[]` order — minus the page's own route by exact normalized-href self-exclusion. Generation is demand-driven per Step 2.6 of `dev-build-astro/subroutines/phases/content-extraction.md`. Residual: two declaring pages whose route paths kebab-join to the same `<page-route-slug>` collide on one dataset stem; Step 2.6 HALTs at generation instead of disambiguating.

`related-page-routes` carries a navigation-residency obligation: a page declaring a dataSource-fed `related-links` section must resolve to a navigation container in `_navigation-spec.json`. A non-resident page HALTs with `CANONICAL_VARIANT_UNKNOWN`, and a page whose container is a family of one (empty after self-exclusion) HALTs with `CANONICAL_DATASET_EMPTY`; both HALTs name the page, which must switch its `related-links` section to conditional absence instead. The full data path is IA/navigation (`_navigation-spec.json`) -> Step 2.6 `related-page-routes--<page-route-slug>.json` projection -> the component's `links` props. Composition `props` cannot supply `links` on a `related-links` section; the build verifier blocks that as a dataSource-owned defining prop.

Future route projections must remain route inventories only. Entries must not carry body copy, SEO meta, image fields, descriptions, or other content-bundle fields.

Unknown route projection names HALT with `UNKNOWN_CANONICAL_PROJECTION`. Unknown route projection variants HALT with `CANONICAL_VARIANT_UNKNOWN`. Resolved route projection slices with zero entries HALT with `CANONICAL_DATASET_EMPTY`.

## Extension Points

| Projection | Variant slot | Status | Notes |
|---|---|---|---|
| `county-grouped-cities` | `<service-slug>` | Production reserved slot | Rewrites city URLs through the IA's per-service geo-page convention and emits `county-grouped-cities--<service-slug>.json`. |
| `flat-link-list` | `default` | Not implemented in production | Fixture-only proof that the dispatcher can support a second shape. |
| `category-grouped-services` | `default` | Not implemented in production | Reserved for a future service-category consumer. |

Unknown production projection names HALT. Unknown production variants HALT with `CANONICAL_VARIANT_UNKNOWN`.

## Fixture Coverage Boundary

The executable fixture harness verifies canonical `dataSource` fixtures. Nine fixtures invoke the production coverage script through subprocesses: `pass-county-grouped`, `variant-default-positive`, `variant-service-slug-positive`, `variant-unknown-negative`, `variant-mandatory-negative`, `fail-missing-dataset`, `fail-empty-dataset`, `fail-orphan-dataset`, and `fail-props-owned-links`.

Eight fixtures are agent-mediated contract checks: `pass-flat-link-list`, `pass-related-page-routes`, `pass-related-page-routes-footer`, `fail-empty-source`, `fail-props-mismatch`, `fail-writer-enumeration`, `fail-related-page-routes-family-of-one`, and `fail-related-page-routes-non-resident`. For those eight, the fixture harness exercises the shared `scripts/lib/navigation/` projection helper, not the production Gate 8, Step 2.6, or Step 2.6b agent procedure.

## Migration

When an existing section asks writers to provide a structured list of cities, counties, service areas, or service categories that already lives in IA navigation, remove that writer-owned enumeration field from the unit spec and replace the composition section's content binding with `dataSource`. Editorial framing fields such as SEO copy, voice, internal links, USPs, and location details remain writer-owned.
