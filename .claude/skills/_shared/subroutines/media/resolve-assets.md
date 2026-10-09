---
name: media/resolve-assets
type: shared
version: "1.0.0"
description: |
  Resolves user-provided photos to page assignments and produces a media manifest.
  Delegates file copy to prep/media-asset-preparation (single authority for copy + security).
  Always non-interactive - orchestrator handles user confirmation separately if needed.
inputs:
  required:
  - key: media_path
    type: path
    description: Path to user-provided photos directory.
  - key: target_base_path
    type: path
    description: Base path for resolved media assets.
  optional:
  - key: content_data_path
    type: path
    description: Path to content data JSON.
  - key: offer_slug
    type: string
    description: Bound offer slug (join mode). When present, resolved photo destinations and manifest values scope under the offer; when absent, paths are unchanged.
  variants: []
---

# Resolve Assets

## Purpose

Take a managed photo directory and a page list, and produce a `media-manifest.json` that maps photos to pages. This is the missing link between discovery (knowing what photos exist) and integration (consuming a manifest to populate data files). Video sources resolve from the managed tree `/.spec/shared/business/media/web/videos/` (recorded in `video-map.json`), never from the intake originals under `media/videos/`.

## When to Use

- Invoked by `phases/media-asset-integration` when `media_manifest_mode=auto` and no pre-existing manifest is provided
- Can be invoked by any skill that needs to resolve photos to pages

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `media_path` | string | Yes | Path to managed photo derivatives (e.g., `/.spec/shared/business/media/web/photos/`). Must be the optimizer's managed tree, never the intake originals. |
| `target_base_path` | string | Yes | Project root where `public/` lives (e.g., `.` or `site/`) |
| `page_list` | array | Yes | Array of page descriptors: `{ slug, template_type, has_hero, has_gallery }` |
| `content_data_path` | string | No | Path to content data files for keyword matching (e.g., `src/data/`) |
| `offer_slug` | string | No | Bound offer slug (join mode). When present, photo destinations scope under `public/offers/<slug>/` and manifest URL values under `/offers/<slug>`. |

## Process

### Offer-Scoped Outputs

When `offer_slug` is bound, the offer public root is `public/offers/<slug>/` under `target_base_path`. Consequences for the phases below:

- Phase A forwards `offer_slug` to `prep/media-asset-preparation`, so copied photos land under `public/offers/<slug>/images/` instead of `public/images/`.
- Everywhere the resolution tiers, the manifest examples, and Phase C below use `public/images/` byte destinations and `/images/` URL values, the scoped forms apply: photo bytes land under `public/offers/<slug>/images/` and manifest `src`, `hero`, `gallery`, and `public_base` values carry the `/offers/<slug>` prefix (for example `/offers/<slug>/images/hub/about-hero.webp`, `public_base` = `/offers/<slug>/images/`).
- Phase C writes the manifest with `/offers/<slug>/images/` paths, and the Phase C path validation accepts that prefix alongside `/images/`.
- `public/images/` is byte-identical before and after the run: the shared photo tree is a read-only input and shared bytes already deployed there stay untouched.

When `offer_slug` is absent, every path resolves exactly as written.

### Phase A: Prep (Delegate File Copy)

**The resolver does NOT copy files itself.** Delegate to `_shared/subroutines/prep/media-asset-preparation`:

1. Invoke `prep/media-asset-preparation` with:
   - `source_photos_path` = `media_path`
   - `target_base_path` = `target_base_path`
   - `offer_slug` = `offer_slug` (forwarded only when bound)
2. Wait for prep to complete
3. If prep **halts** (security violation) -> propagate the halt; do not proceed
4. If prep returns with **zero files copied** (emits `INFO: No media assets found - skipping`) -> skip Phases B/C, return empty-inventory result (no manifest generated, no error)

After this step, all managed photos are available at `<target_base_path>/public/images/{subdir}/{filename}` (`<target_base_path>/public/offers/<slug>/images/{subdir}/{filename}` when `offer_slug` is bound). The source-to-derivative record is `/.spec/shared/business/media/web/photo-map.json`.

**Why delegate:** Prep owns copy + security (path boundary checks, symlink rejection, extension allowlist). Duplicating this logic would create drift in security controls.

### Phase B: Resolve (Photo-to-Page Matching)

For each page in `page_list`, determine which photos from `public/images/` it needs using a 5-tier matching priority. Within each tier, candidates are ordered **alphabetically by filename** for deterministic output.

#### Tier 1: Directory Mirror

Every file copied by prep is available at `/images/{subdir}/{filename}`. This tier confirms availability - no matching needed, just path construction. Build a complete inventory of available photos with their public paths.

#### Tier 2: Filename-to-Page Match

Photo filename contains a keyword matching the page slug:
- `team-img-erica.webp` -> team member page for slug `erica`
- `hp-hero-01.webp` -> homepage hero
- `botox-gallery-01.webp` -> service page for slug `botox`

**Rule:** Filename must contain the page slug as a whole word or hyphen-delimited segment (not a substring of another word).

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

**Fallback rule:** Any source subdirectory not matching a known directory name above is assigned to `pages` with filename-based slug matching (Tier 2 rules still apply). Existing Tier 3 directory mappings remain unchanged; unlisted directories are additive.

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

**Manifest structure:** Uses the existing `media-manifest-v1` schema with `services`, `locations`, `shared`, and optional `pages` top-level keys. Non-service and non-location assignments are persisted under `pages` using `family/slug` keys. Auto-generated manifests may also include `_meta` and `unmatched` sections:

```json
{
  "$schema": "media-manifest-v1",
  "generated": "2026-02-28T12:00:00Z",
  "_meta": {
    "generated_by": "media/resolve-assets",
    "generated_at": "2026-02-28T12:00:00Z",
    "source_path": "/.spec/shared/business/media/web/photos/"
  },
  "source": "/.spec/shared/business/media/web/photos/",
  "public_base": "/images/",
  "services": { ... },
  "locations": { ... },
  "pages": {
    "resources/my-article": {
      "hero": "/images/blog/my-article-hero.webp",
      "gallery": [...]
    },
    "pages/about": {
      "hero": "/images/hub/about-hero.webp"
    }
  },
  "shared": { ... },
  "unmatched": {
    "available_photos": ["/images/misc/unknown-01.webp"],
    "unfilled_slots": [{ "page": "prp-therapy", "slot": "hero" }]
  }
}
```

The `unmatched` section lists:
- `available_photos`: photos that exist but were not assigned to any page
- `unfilled_slots`: page image slots that have no photo assigned

### Phase D: Halt Check

**BLOCKING:** After manifest generation, enforce the core user invariant:

| Condition | Behavior |
|-----------|----------|
| Photos exist AND all required slots filled | **PASS** - proceed |
| Photos exist AND optional slots unfilled | **WARN** - list unfilled optional slots; proceed |
| Photos exist AND required slots unfilled | **HALT: UNRESOLVED_MEDIA** - list unmatched assets and unfilled required slots |
| No photos found | **INFO** - prep reported no files; no manifest generated; return empty-inventory result |

**Required slots:** `hero` for any page whose `has_hero=true` in `page_list`.
**Optional slots:** `gallery` entries - their absence emits WARN but does not halt.
Include persisted `pages` entries when calculating filled hero/gallery slot counts for non-service and non-location page families.

Halt diagnostic format:
```
HALT: UNRESOLVED_MEDIA
Photos available: [N] files in media_path
Required slots unfilled: [list of page slugs + slot type]
Unassigned photos: [list of photo paths]

Resolution: manually assign photos to slots or add missing photos to media_path.
```

## Non-Interactive Guarantee

This subroutine **never prompts the user**. It reads inputs, processes them, and writes output. If the orchestrator wants user review of the generated manifest before proceeding to build, it reads the manifest output and handles interaction separately. This aligns with the framework pattern: skills and subroutines don't prompt users; the orchestrator owns all user interaction.

## Security

Security is split between two authorities:

| Concern | Owner | Where |
|---------|-------|-------|
| Path boundary checks | prep/media-asset-preparation | Phase A |
| Symlink rejection | prep/media-asset-preparation | Phase A |
| Extension allowlist | prep/media-asset-preparation | Phase A |
| No executable content | prep/media-asset-preparation | Phase A |
| Manifest path safety | This subroutine | Phase C |

**Phase C validation:** Before writing the manifest, verify that all generated image paths in `services`, `locations`, `shared`, and `pages`:
- Start with `/images/` (local public path)
- Do not contain `../` (path traversal)
- Do not contain `https?:`, `//`, `data:`, or `javascript:` (injection vectors)

## Output

| Field | Description |
|-------|-------------|
| Manifest file | `/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json` - persistent manifest for current and future builds |
| Summary report | Counts of matched/unmatched photos and slots |

## Relationship to Other Subroutines

- **Delegates to** `prep/media-asset-preparation` for file copy + security
- **Invoked by** `phases/media-asset-integration` when `media_manifest_mode=auto`
- **Output consumed by** `phases/media-asset-integration` for photo-to-data-file mapping
- **Independent of** component library - component library uses placeholder URLs by design

## Validation

- [ ] Prep subroutine invoked (not bypassed) for all file copy operations
- [ ] All photos in `media_path` are available in `public/images/` after Phase A (`public/offers/<slug>/images/` when `offer_slug` is bound)
- [ ] Manifest written to canonical path `/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json`
- [ ] Manifest conforms to `media-manifest-v1` schema
- [ ] Manifest persists non-service/non-location assignments under `pages`
- [ ] No external URLs or path traversal in generated manifest paths
- [ ] Required slots halt when photos exist but can't be matched
- [ ] Optional slots emit WARN only (no halt)
- [ ] Deterministic output: same input always produces same manifest
- [ ] No user prompts or interactive confirmation in any code path
