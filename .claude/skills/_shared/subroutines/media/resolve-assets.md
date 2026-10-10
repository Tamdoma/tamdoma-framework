---
name: media/resolve-assets
type: shared
version: "1.0.0"
description: |
  Resolves managed pool photos to page assignments and produces a media manifest
  whose values are source identities. Manifest-only: it never copies files;
  phases/site-media-publish owns byte delivery and destinations.
  Always non-interactive - orchestrator handles user confirmation separately if needed.
inputs:
  required:
  - key: media_path
    type: path
    description: Path to the managed photo pool (e.g., /.spec/shared/business/media/web/photos/).
  - key: target_base_path
    type: path
    description: Astro project root the manifest is written for; recorded in _meta for traceability.
  optional:
  - key: content_data_path
    type: path
    description: Path to content data JSON.
  - key: offer_slug
    type: string
    description: Bound offer slug (join mode). Recorded in _meta; the publisher prefixes offer destinations from it, so manifest values stay offer-agnostic.
  variants: []
---

# Resolve Assets

## Purpose

Manifest-only resolver: take the managed photo pool and a page list, and produce a `media-manifest.json` that maps pool photos to pages as source identities. It copies nothing and writes nothing under `public/`. File copy, destination ownership, and identity-to-URL resolution belong to `dev-build-astro` `phases/site-media-publish` (`site-media-publisher.ts`), which reads these identities through `public/site-media-map.json`. This subroutine is retained for the `media_manifest_mode: require` lane: run it to author the manifest a `require` build consumes, or by any skill that needs photo-to-page matching. Video sources resolve from the managed tree `/.spec/shared/business/media/web/videos/` (recorded in `video-map.json`), never from the intake originals under `media/videos/`.

## When to Use

- To author or regenerate `media-manifest.json` for a build running `media_manifest_mode: require`
- Can be invoked by any skill that needs to resolve photos to pages

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `media_path` | string | Yes | Path to managed photo derivatives (e.g., `/.spec/shared/business/media/web/photos/`). Must be the optimizer's managed tree, never the intake originals. |
| `target_base_path` | string | Yes | Astro project root the manifest is written for (e.g., `.` or `site/`). The resolver writes no files under it; the publisher resolves map/destinations from it. Recorded in `_meta` for traceability. |
| `page_list` | array | Yes | Array of page descriptors: `{ slug, template_type, has_hero, has_gallery }` |
| `content_data_path` | string | No | Path to content data files for keyword matching (e.g., `src/data/`) |
| `offer_slug` | string | No | Bound offer slug (join mode). Recorded in `_meta.offer_slug`. Destination scoping is the publisher's job, so manifest values never carry an offer prefix. |

## Process

### Offer-Scoped Outputs

The resolver emits no byte destinations, so offer scoping changes nothing in the manifest values themselves. When `offer_slug` is bound:

- Record `offer_slug` in `_meta`; manifest `src`, `hero`, and `gallery` values stay identical to the unbound form (source identities, never URL paths).
- The publisher owns destinations: at publish time every destination for a bound offer lands under `public/offers/<slug>/media/` and every emitted URL carries the `/offers/<slug>` prefix. Consumers must not pre-compose that prefix into manifest values.

When `offer_slug` is absent, the manifest is identical minus the `_meta.offer_slug` entry.

### Phase A: Inventory and Identity Resolution

**The resolver does NOT copy files.** It inventories the managed pool and maps each file to a verifiable source identity:

1. Read the source-to-derivative record `/.spec/shared/business/media/web/photo-map.json`. Build a lookup from `entries[].output_path` (repo-relative managed derivative path) to `entries[].source_path` (the source identity the publisher's map keys on).
2. Walk the directory tree at `media_path` (the managed pool `/.spec/shared/business/media/web/photos/`). For each file:
   - Form its repo-relative output path and look it up in the map.
   - If present, the file's identity is the entry's `source_path`.
   - If absent, emit `WARN: <path> is not in photo-map.json - skipping` and exclude it (an unverifiable file cannot be hash-verified at publish).
3. If the inventory is empty -> emit `INFO: No media assets found - skipping` and return an empty-inventory result (no manifest generated, no error).
4. Skip the `team/` subdirectory (handled by `prep/parse-team-csv`).

**Why identities, not URLs:** the manifest outlives any single publish. The publisher derives each identity's URL (e.g., `/media/photos/<rel>`, or `/offers/<slug>/media/photos/<rel>` for bound offers) from the committed map and owns the bytes. Writing literal `/images/` or `/media/` URLs here would couple the manifest to a destination layout it does not control.

### Phase B: Resolve (Photo-to-Page Matching)

For each page in `page_list`, determine which pool photos it needs using a 5-tier matching priority. Candidates are the identities from Phase A (each with its pool-relative subdirectory and filename for matching). Within each tier, candidates are ordered **alphabetically by identity** for deterministic output.

#### Tier 1: Pool Inventory

Every mapped pool file is an available asset with a source identity. This tier confirms availability - no matching needed, just identity construction from `photo-map.json`. Build the complete inventory of identities with their pool-relative directory shape.

#### Tier 2: Filename-to-Page Match

Photo filename contains a keyword matching the page slug:
- `team-img-erica.webp` -> team member page for slug `erica`
- `hp-hero-01.webp` -> homepage hero
- `botox-gallery-01.webp` -> service page for slug `botox`

**Rule:** Filename must contain the page slug as a whole word or hyphen-delimited segment (not a substring of another word). Matching uses the pool filename; the emitted value is the identity.

#### Tier 3: Directory-to-Template Match

Photo directory maps to template type:

| Photo directory | Template type(s) | Manifest section |
|-----------------|-------------------|------------------|
| `services/<category>/` | Service pages matching that category slug | `services` |
| `locations/<slug>/` | Location page matching that slug | `locations` |
| `hero/` | Homepage hero section | `pages` (key: `pages/home`) |
| `shared/` | Any page (reusable - see Tier 5) | `shared` |
| `blog/` | Resource/blog pages | `pages` |
| `resources/` | Resource pages | `pages` |
| `specialties/` | Solution/specialty pages | `pages` |
| `solutions/` | Solution pages | `pages` |
| `case-studies/` | Case-study pages | `pages` |
| `industries/` | Industry pages | `pages` |
| `hub/` | Hub pages (CUSTOM) | `pages` |
| `products/` | Product pages (ecommerce) | `pages` |

**Note:** `team/` is excluded from resolver matching. Team headshots are handled separately by `prep/parse-team-csv` and integrated via the team data pipeline, not the media manifest.

**Fallback rule:** Any pool subdirectory not matching a known directory name above is assigned to `pages` with filename-based slug matching (Tier 2 rules still apply). Existing Tier 3 directory mappings remain unchanged; unlisted directories are additive.

#### Tier 4: Content Keyword Match

When `content_data_path` is provided:
1. Read content data files for each page
2. Extract names, practice areas, and topic keywords
3. Match against photo filenames and directory names
4. Assign photos where content keywords appear in the photo path

#### Tier 5: Shared/Reuse

Photos from `shared/` and `logos/` are assigned to multiple pages as needed:
- `shared/consultations/` -> any page with a consultation section
- `shared/facility/` -> location pages as fallback
- `logos/` -> any page with a logo section

#### Assignment Rules

- **First match wins:** Once a photo is assigned via a higher tier, lower tiers don't reassign it (except Tier 5 shared photos which are reusable)
- **One hero per page:** Each page gets at most one hero image; first match by tier priority wins
- **Gallery accumulates:** Gallery images from all matching tiers are combined
- **Deterministic:** Alphabetical ordering within each tier ensures identical input always produces identical output

### Phase C: Persist (Write Manifest)

Write `media-manifest.json` to the canonical path: `/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json` (the writer resolves `[workspace]` from the active workspace)

This path matches the `output_path_pattern` in `skill-dependencies.yaml` and is where orchestrator verification expects to find it on subsequent runs.

**Manifest structure:** Uses the existing `media-manifest-v1` schema with `services`, `locations`, `shared`, and optional `pages` top-level keys. Non-service and non-location assignments are persisted under `pages` using `family/slug` keys. **All `hero`, `gallery[].src`, `shared` entry `src`, and `unmatched.available_photos` values are source identities** - the `source_path` strings from `photo-map.json` that the publisher resolves through `public/site-media-map.json`. They are never literal `/images/` or `/media/` URLs; the publisher owns URL and destination construction. The schema's `public_base` key is removed - no public URL base exists in the manifest. Auto-generated manifests may also include `_meta` and `unmatched` sections:

```json
{
  "$schema": "media-manifest-v1",
  "generated": "2026-02-28T12:00:00Z",
  "_meta": {
    "generated_by": "media/resolve-assets",
    "generated_at": "2026-02-28T12:00:00Z",
    "source_path": "/.spec/shared/business/media/web/photos/",
    "target_base_path": ".",
    "offer_slug": null
  },
  "source": "/.spec/shared/business/media/web/photos/",
  "services": { ... },
  "locations": { ... },
  "pages": {
    "resources/my-article": {
      "hero": ".spec/shared/business/media/photos/blog/my-article-hero.jpg",
      "gallery": [...]
    },
    "pages/about": {
      "hero": ".spec/shared/business/media/photos/hub/about-hero.jpg"
    }
  },
  "shared": { ... },
  "unmatched": {
    "available_photos": [".spec/shared/business/media/photos/misc/unknown-01.jpg"],
    "unfilled_slots": [{ "page": "prp-therapy", "slot": "hero" }]
  }
}
```

The `unmatched` section lists:
- `available_photos`: source identities that exist in the pool but were not assigned to any page
- `unfilled_slots`: page image slots that have no photo assigned

### Phase D: Halt Check

**BLOCKING:** After manifest generation, enforce the core user invariant:

| Condition | Behavior |
|-----------|----------|
| Photos exist AND all required slots filled | **PASS** - proceed |
| Photos exist AND optional slots unfilled | **WARN** - list unfilled optional slots; proceed |
| Photos exist AND required slots unfilled | **HALT: UNRESOLVED_MEDIA** - list unmatched assets and unfilled required slots |
| No photos found | **INFO** - empty pool inventory; no manifest generated; return empty-inventory result |

**Required slots:** `hero` for any page whose `has_hero=true` in `page_list`.
**Optional slots:** `gallery` entries - their absence emits WARN but does not halt.
Include persisted `pages` entries when calculating filled hero/gallery slot counts for non-service and non-location page families.

Halt diagnostic format:
```
HALT: UNRESOLVED_MEDIA
Photos available: [N] identities in media_path
Required slots unfilled: [list of page slugs + slot type]
Unassigned photos: [list of source identities]

Resolution: manually assign photos to slots or add missing photos to media_path.
```

## Non-Interactive Guarantee

This subroutine **never prompts the user**. It reads inputs, processes them, and writes output. If the orchestrator wants user review of the generated manifest before proceeding to build, it reads the manifest output and handles interaction separately. This aligns with the framework pattern: skills and subroutines don't prompt users; the orchestrator owns all user interaction.

## Security

| Concern | Owner | Where |
|---------|-------|-------|
| Source pool boundary | photo-intake-optimizer | Intake (`photo-map.json` is the only file this resolver trusts) |
| Manifest identity safety | This subroutine | Phase C |
| Byte hash verification and destination boundary | `phases/site-media-publish` (`site-media-publisher.ts`) | Publish |

**Phase C validation:** Before writing the manifest, verify that all generated identity values in `services`, `locations`, `shared`, and `pages`:
- Are safe local path strings (no leading `/` is required; they are not URLs)
- Do not contain `../` (path traversal)
- Do not contain `https?:`, `//`, `data:`, or `javascript:` (injection vectors)

## Output

| Field | Description |
|-------|-------------|
| Manifest file | `/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json` - persistent manifest for current and future builds |
| Summary report | Counts of matched/unmatched photos and slots |

## Relationship to Other Subroutines

- **Produces** `media-manifest.json` consumed by `phases/media-asset-integration` under `media_manifest_mode: require`
- **Identities resolved by** `phases/site-media-publish` (`site-media-publisher.ts`), which hash-verifies and copies bytes to destinations it owns and emits `public/site-media-map.json`
- **Independent of** component library - component library uses placeholder URLs by design
- **Never copies files** - no delegation to a prep subroutine exists; intake security lives in `photo-intake-optimizer.ts`

## Validation

- [ ] Inventory built from the managed pool via `photo-map.json`; unmapped files WARN-skipped, never emitted
- [ ] Manifest written to canonical path `/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json`
- [ ] Manifest conforms to `media-manifest-v1` schema (no `public_base` key)
- [ ] All `hero`/`gallery[].src`/`shared[].src`/`unmatched.available_photos` values are source identities, never literal `/images/` or `/media/` URLs
- [ ] Manifest persists non-service/non-location assignments under `pages`
- [ ] No external URLs or path traversal in generated manifest values
- [ ] No file-copy step runs or is delegated; nothing is written under `public/`
- [ ] Required slots halt when photos exist but can't be matched
- [ ] Optional slots emit WARN only (no halt)
- [ ] Deterministic output: same input always produces same manifest
- [ ] No user prompts or interactive confirmation in any code path
