---
name: media-manifest-v1
type: schema
version: "1.0.0"
description: |
  JSON schema for photo-to-page mapping manifest. Maps service-category photos,
  facility photos, and general page imagery for the development skill's media
  integration phase across all blueprint page types.
---

# Media Manifest Schema (v1)

## Purpose

Defines the structure of `media-manifest.json` - the handoff artifact that maps user-provided photos to service pages, location pages, general page families, and shared sections. Produced by the `media/resolve-assets` shared subroutine or authored manually, and consumed by `dev-build-astro` under `media_manifest_mode: require`.

**Value semantics:** `hero`, `gallery[].src`, `shared` entry `src`, and `unmatched.available_photos` values are **source identities**, never literal `/images/` or `/media/` URLs. An identity is either a pool `source_path` from `/.spec/shared/business/media/web/photo-map.json` (e.g., `.spec/shared/business/media/photos/services/injectables-botox/hero.jpg`) or a bundle `delivered_path` (e.g., `assets/photos/hero.webp`). At build time `phases/site-media-publish` (`site-media-publisher.ts`) hash-verifies and copies each identity's bytes to a destination it owns and resolves the identity to a URL through `public/site-media-map.json`.

**Canonical path:** `/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json` (resolved at runtime against the active workspace)

## Top-Level Structure

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `$schema` | string | Yes | Must be `"media-manifest-v1"` |
| `generated` | string | Yes | ISO 8601 date of manifest creation |
| `source` | string | Yes | Path to the managed photo pool the manifest was resolved from (e.g., `/.spec/shared/business/media/web/photos/`) |
| `services` | object | Yes | Service-slug-keyed photo mappings. Accepts arbitrary category slugs - not limited to predefined categories. |
| `locations` | object | Yes | Location-slug-keyed photo mappings |
| `pages` | object | No | Page-slug-keyed photo mappings for non-service/non-location pages. Keyed by `family/slug` (for example, `"resources/my-article"`). |
| `shared` | object | Yes | Cross-cutting imagery (consultations, facility) |
| `_meta` | object | No | Auto-generation metadata (present when created by `media/resolve-assets`) |
| `unmatched` | object | No | Lists available-but-unassigned photos and unfilled-but-no-photo slots (present when created by `media/resolve-assets`) |

**Removed keys:** `public_base` is removed. Manifests carry no public URL base because values are source identities, not URLs; consumers resolve identities through `site-media-map.json`.

## Per-Service Entry

Each key in `services` is a service slug (e.g., `"botox"`, `"laser-hair-removal"`).

```json
{
  "botox": {
    "hero": ".spec/shared/business/media/photos/services/injectables-botox/hero.jpg",
    "gallery": [
      { "src": ".spec/shared/business/media/photos/services/injectables-botox/gallery-01.jpg", "alt": "Botox injection procedure" },
      { "src": ".spec/shared/business/media/photos/services/injectables-botox/gallery-02.jpg", "alt": "Patient consultation for Botox" }
    ]
  }
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `hero` | string | No | Source identity of the hero image for the service page |
| `gallery` | array | No | Array of gallery image entries |
| `gallery[].src` | string | Yes | Source identity of the image file |
| `gallery[].alt` | string | Yes | Descriptive alt text for accessibility |
| `needs_photography` | boolean | No | `true` if service has no usable photos and needs professional photography. Default: `false` |
| `confidence` | enum | No | Photo-match quality: `exact` (verified match), `category-only` (same category, not this service), `fallback` (generic/stock). Default: `exact` |
| `objectFit` | string | No | CSS object-fit value for images in this entry (e.g., `"cover"`, `"contain"`). When present, dev applies this; when absent, falls back to component defaults. |
| `aspectRatio` | string | No | Aspect ratio for image containers (e.g., `"16/9"`, `"4/3"`). When present, dev uses this for container sizing. |
| `overlay` | string | No | CSS overlay for images (e.g., `"rgba(0,0,0,0.3)"`). Applied as an absolute-positioned layer over the image. |
| `filter` | string | No | CSS filter for images (e.g., `"contrast(1.05) saturate(0.9)"`). Applied to the img element. |
| `objectPosition` | string | No | CSS object-position for crop gravity (e.g., `"center top"`, `"70% 30%"`). |

### Examples

**Service with exact photos:**
```json
{
  "botox": {
    "hero": ".spec/shared/business/media/photos/services/injectables-botox/hero.jpg",
    "gallery": [
      { "src": ".spec/shared/business/media/photos/services/injectables-botox/gallery-01.jpg", "alt": "Botox injection procedure" }
    ],
    "confidence": "exact"
  }
}
```

**Service needing photography (no usable photos available):**
```json
{
  "prp-therapy": {
    "needs_photography": true,
    "confidence": "fallback"
  }
}
```

**Service with category-only match (same treatment family, not this specific service):**
```json
{
  "micro-needling": {
    "hero": ".spec/shared/business/media/photos/services/skin-rejuvenation/hero.jpg",
    "gallery": [
      { "src": ".spec/shared/business/media/photos/services/skin-rejuvenation/gallery-01.jpg", "alt": "Skin rejuvenation treatment" }
    ],
    "confidence": "category-only"
  }
}
```

## Semantic Safety Fields

These fields prevent wrong-photo-on-wrong-page errors:

| Field | Behavior |
|-------|----------|
| `needs_photography: true` | Development skill MUST NOT assign any photos to this service. Set `galleryImages: []` and clear `heroImage`. The page renders with no photo sections until professional photography is provided. |
| `confidence: "exact"` | Photos are verified matches for this specific service. Proceed normally. |
| `confidence: "category-only"` | Photos are from the same treatment category but not this specific service. Development skill SHOULD emit a `WARN` diagnostic so the operator can review. Photos are still assigned but flagged for human review. |
| `confidence: "fallback"` | Generic/stock fallback photos. Development skill SHOULD emit a `WARN` diagnostic. Consider pairing with `needs_photography: true` if no photos should be shown at all. |

**Authority rule:** `needs_photography: true` always wins - even if `hero` or `gallery` paths are present in the same entry, the development skill MUST ignore them and render the page without photos.

## Per-Location Entry

Each key in `locations` is a location slug (e.g., `"summit-nj"`, `"cherry-hill-nj"`).

```json
{
  "summit-nj": {
    "hero": ".spec/shared/business/media/photos/locations/summit/hero.jpg",
    "gallery": [
      { "src": ".spec/shared/business/media/photos/locations/summit/facility-01.jpg", "alt": "Summit NJ office reception" }
    ]
  }
}
```

Structure is identical to per-service entries.

## Per-Page Entry

Each key in `pages` is a `family/slug` path (for example, `"resources/my-article"`, `"solutions/enterprise-plan"`, `"pages/about"`).

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `hero` | string | No | Source identity of the hero image |
| `gallery` | array | No | Array of gallery image entries (`{ src, alt }`, `src` is a source identity) |
| `confidence` | enum | No | Photo-match quality: `exact`, `category-only`, `fallback` |
| `objectFit` | string | No | CSS object-fit override |
| `aspectRatio` | string | No | Aspect ratio override |
| `overlay` | string | No | CSS overlay |
| `filter` | string | No | CSS filter |
| `objectPosition` | string | No | CSS object-position |

Structure is identical to per-service entries, except `needs_photography` is not included because it is a local-business-specific field for services that require professional photography.

## Shared Entry

Cross-cutting imagery not tied to a specific service or location.

```json
{
  "shared": {
    "consultations": [
      { "src": ".spec/shared/business/media/photos/shared/consultation-01.jpg", "alt": "Initial patient consultation" }
    ],
    "facility": [
      { "src": ".spec/shared/business/media/photos/shared/facility-exterior.jpg", "alt": "Office exterior view" }
    ]
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `consultations` | array | Consultation imagery usable on any page |
| `facility` | array | Facility photos usable as location page fallbacks |

Each entry follows the same `{ src, alt }` format as gallery entries.

## `_meta` Section (Auto-Generated Manifests)

Present when the manifest was created by `media/resolve-assets`. Not present in manually created manifests.

```json
{
  "_meta": {
    "generated_by": "media/resolve-assets",
    "generated_at": "2026-02-28T12:00:00Z",
    "source_path": "/.spec/shared/business/media/web/photos/"
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `generated_by` | string | Subroutine that produced this manifest |
| `generated_at` | string | ISO 8601 timestamp of generation |
| `source_path` | string | `media_path` that was resolved (the managed pool, not a single photo's identity) |

## `unmatched` Section (Auto-Generated Manifests)

Present when the manifest was created by `media/resolve-assets`. Lists photos that couldn't be assigned and page slots that have no photo.

```json
{
  "unmatched": {
    "available_photos": [".spec/shared/business/media/photos/misc/unknown-01.jpg"],
    "unfilled_slots": [{ "page": "prp-therapy", "slot": "hero" }]
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `available_photos` | array of strings | Source identities that exist in the managed pool but were not assigned to any page |
| `unfilled_slots` | array of objects | Page image slots that have no photo assigned (`{ page, slot }`) |

## Full Example

```json
{
  "$schema": "media-manifest-v1",
  "generated": "2026-02-19T12:00:00Z",
  "source": "/.spec/shared/business/media/web/photos/",
  "services": {
    "botox": {
      "hero": ".spec/shared/business/media/photos/services/injectables-botox/hero.jpg",
      "gallery": [
        { "src": ".spec/shared/business/media/photos/services/injectables-botox/gallery-01.jpg", "alt": "Botox treatment area" },
        { "src": ".spec/shared/business/media/photos/services/injectables-botox/gallery-02.jpg", "alt": "Botox consultation" }
      ],
      "confidence": "exact"
    },
    "laser-hair-removal": {
      "hero": ".spec/shared/business/media/photos/services/laser-hair-removal/hero.jpg",
      "gallery": [
        { "src": ".spec/shared/business/media/photos/services/laser-hair-removal/gallery-01.jpg", "alt": "Laser treatment in progress" }
      ],
      "confidence": "category-only"
    },
    "prp-therapy": {
      "needs_photography": true,
      "confidence": "fallback"
    }
  },
  "locations": {
    "summit-nj": {
      "hero": ".spec/shared/business/media/photos/locations/summit/hero.jpg",
      "gallery": [
        { "src": ".spec/shared/business/media/photos/locations/summit/reception.jpg", "alt": "Summit office reception area" }
      ]
    }
  },
  "pages": {
    "pages/about": {
      "hero": ".spec/shared/business/media/photos/hub/about-hero.jpg",
      "gallery": [
        { "src": ".spec/shared/business/media/photos/hub/about-gallery-01.jpg", "alt": "Team collaboration in the studio" }
      ],
      "confidence": "exact"
    },
    "resources/my-article": {
      "hero": ".spec/shared/business/media/photos/blog/my-article-hero.jpg",
      "gallery": [
        { "src": ".spec/shared/business/media/photos/blog/my-article-gallery-01.jpg", "alt": "Illustration for the featured article" }
      ],
      "confidence": "category-only"
    }
  },
  "shared": {
    "consultations": [
      { "src": ".spec/shared/business/media/photos/shared/consultation-01.jpg", "alt": "Initial consultation with provider" }
    ],
    "facility": [
      { "src": ".spec/shared/business/media/photos/shared/facility-01.jpg", "alt": "Modern treatment room" }
    ]
  },
  "_meta": {
    "generated_by": "media/resolve-assets",
    "generated_at": "2026-02-19T12:00:00Z",
    "source_path": "/.spec/shared/business/media/web/photos/"
  },
  "unmatched": {
    "available_photos": [],
    "unfilled_slots": [{ "page": "prp-therapy", "slot": "hero" }]
  }
}
```

## Security Validation Rules (BLOCKING)

Before consuming any manifest, the development skill MUST validate all `src`, `hero`, and `alt` values across `services`, `locations`, `shared`, and `pages` (if present). `src` and `hero` are source identities, not URLs: they are safe local strings that `phases/site-media-publish` resolves to byte-verified destinations through `site-media-map.json`.

1. **No external URLs:** All `src`, `hero`, and `alt` values must be safe local strings. **HALT** if any value matches:
   - `https?:` (external HTTP/HTTPS)
   - `//` (protocol-relative URLs)
   - `data:` (data URIs)
   - `javascript:` (script injection)

2. **No path traversal:** **HALT** if any identity value contains `../`

3. **Validation command:**
   ```bash
   grep -E '"(hero|src|alt)"\s*:\s*"(https?:|//|data:|javascript:|\.\./)"' <manifest_path>
   ```
   Must return empty (exit code 1). Any match is a blocking failure.

## Cross-Reference Validation Rules

These rules validate manifest consistency against the project state. Run after security validation passes.

### 1. Coverage Completeness

For each service data file in `src/data/services/*.ts`:
- Check if the service slug has a corresponding entry in `manifest.services`
- If a service exists in the project but NOT in the manifest -> emit `WARN: Service '<slug>' has no manifest entry - page will render without photos`
- If ALL project services lack manifest entries -> emit `ERROR: No manifest entries match any project service - verify manifest source path`

For each general page data file in `src/data/pages/*.json` and route-family data files under `src/data/<family>/*` (for example, `resources`, `solutions`, `industries`, `case-studies`, `products`, or `blog`):
- Check if the corresponding `family/slug` key has a manifest entry in `manifest.pages`
- If a page exists in the project but NOT in `manifest.pages` -> emit `WARN: Page '<family>/<slug>' has no manifest.pages entry - page will render without manifest-driven photos`

### 2. Identity Resolution

For every `src` and `hero` value in `manifest.services`, `manifest.locations`, and `manifest.pages` (excluding entries with `needs_photography: true`):
- Verify the value is a key of the committed `public/site-media-map.json` `entries` map
- If missing -> **HALT** with list of unresolved identities; re-run `phases/site-media-publish` (`site-media-publisher.ts`) to rebuild the map
- File placement and byte existence are owned by the publisher: it hash-verifies every staged source and writes each destination under `public/media/` (or `public/offers/<slug>/media/`). A manifest identity absent from the map means publish has not covered it yet.

### 3. Filename-Conflict Rejection

Build a map of all `src` and `hero` identities -> service slugs and page keys:
- If the **same identity** is assigned to **two or more different service slugs or page keys** -> **HALT: FILENAME_CONFLICT**
- This prevents the core bug: photos from one page scope appearing on another page's content
- **Exception:** Identities under the pool `shared/` directory (and `manifest.shared` entries) are intentionally reusable and exempt from this check

### 4. `needs_photography` Consistency

For each service with `needs_photography: true`:
- If `hero` or `gallery` entries are also present -> emit `WARN` (contradictory - photo paths will be ignored)
- Development skill MUST set `galleryImages: []` and clear `heroImage` regardless of any co-present paths
