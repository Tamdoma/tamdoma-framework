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

## Production Projection

| Projection | Variant | Canonical source | Input slice | Output file | Output shape |
|---|---|---|---|---|---|
| `county-grouped-cities` | `default`, `<service-slug>` | `navigation-spec-v1` | County-parent `dropdown.groups[]`, or `footer.columns[]` with county labels | `src/data/shared/county-grouped-cities.json` or `src/data/shared/county-grouped-cities--<service-slug>.json` | `Array<{ county: string; cities: Array<{ label: string; href: string; isFeatured?: boolean }> }>` |

The generated output must be assignable to the consuming component's typed Props interface. Component Props are the source of truth; do not add a parallel `acceptedProjections` field.

## Extension Points

| Projection | Variant slot | Status | Notes |
|---|---|---|---|
| `county-grouped-cities` | `<service-slug>` | Production reserved slot | Rewrites city URLs through the IA's per-service geo-page convention and emits `county-grouped-cities--<service-slug>.json`. |
| `flat-link-list` | `default` | Not implemented in production | Fixture-only proof that the dispatcher can support a second shape. |
| `category-grouped-services` | `default` | Not implemented in production | Reserved for a future service-category consumer. |

Unknown production projection names HALT. Unknown production variants HALT with `CANONICAL_VARIANT_UNKNOWN`.

## Fixture Coverage Boundary

The executable fixture harness verifies canonical `dataSource` fixtures. Six fixtures invoke the production coverage script through subprocesses: `pass-county-grouped`, `variant-default-positive`, `variant-service-slug-positive`, `variant-unknown-negative`, `fail-missing-dataset`, and `fail-orphan-dataset`.

Four fixtures are agent-mediated contract checks: `pass-flat-link-list`, `fail-empty-source`, `fail-props-mismatch`, and `fail-writer-enumeration`. For those four, the fixture harness exercises an inline reference implementation, not the production Gate 8, Step 2.6, or Step 2.6b agent procedure.

## Migration

When an existing section asks writers to provide a structured list of cities, counties, service areas, or service categories that already lives in IA navigation, remove that writer-owned enumeration field from the unit spec and replace the composition section's content binding with `dataSource`. Editorial framing fields such as SEO copy, voice, internal links, USPs, and location details remain writer-owned.
