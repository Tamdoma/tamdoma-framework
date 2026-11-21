---
name: phases/site-media-map
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Compute the site media map (site-media-map.json): the authoritative
  identity-to-URL plan for every owned media destination under public/media/,
  produced before any component conversion consumes media URLs.
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root under the active workspace artifact root; the map file writes to <output_path>/public/site-media-map.json"
  optional:
    - key: bundle_path
      type: path
      description: "Path to the reviewed mockup bundle root. Forwards to --bundle-root; absent means no bundle lane."
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory from design-create-compositions. Forwards to --compositions to locate assignment-manifest.json."
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). When present, every planned destination scopes under public/offers/<slug>/media/ and map url values carry the /offers/<slug>/ prefix."
    - key: design_system_path
      type: path
      description: "Design system deliverable directory (or its design-system.md). Its frontmatter `logo:` path declares a brand-lane member regardless of basename; forwards to --design-system."
    - key: site_media_map_path
      type: path
      description: "Committed map location consumed by phases/site-media-publish and the Gate 1 URL check. Default <output_path>/public/site-media-map.json; record it so downstream steps bind the same file."
outputs:
  - key: site_media_map_path
    type: path
    description: "Path to the written site-media-map.json (default <output_path>/public/site-media-map.json)"
  - key: entry_count
    type: string
    description: "Number of entries plus files planned in the map"
---

# Subroutine: phases/site-media-map

## Purpose

Produce the committed media plan before component conversion. The site-media publisher's `map` command reads the media pool, the reviewed bundle, and slot assignments, then writes `site-media-map.json` — the single authority that later steps resolve image URLs from.

**Planned destinations before component conversion:** every `url` in the map is a planned destination under `public/media/` (or `public/offers/<slug>/media/`), computed deterministically from source identities. Components, layouts, data files, and the Gate 1 URL check all consume these planned URLs; no step may hand-derive a `/images/` or `assets/` literal instead. Destinations stay unwritten until `phases/site-media-publish` copies verified bytes at finalize.

## When to Use

Invoke on the `data-extraction-prep` route between `phases/content-collections` and `prep/shared-data-prepass`, so the map exists before shared chrome (logo/favicon) and component wiring reference media URLs.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Astro project root; map writes to `<output_path>/public/site-media-map.json` |
| `bundle_path` | path | No | Reviewed mockup bundle root; absent = no bundle lane |
| `composition_maps_path` | path | No | Composition maps directory; locates `assignment-manifest.json` (absent file = no assignments, not an error) |
| `offer_slug` | string | No | Bound offer slug; scopes destinations under `public/offers/<slug>/media/` |
| `design_system_path` | path | No | Design system deliverable dir (or its design-system.md); `logo:` frontmatter path declares a brand member |
| `site_media_map_path` | path | No | Committed map location for downstream consumers; default `<output_path>/public/site-media-map.json` |

## Process

### Step 1: Run the map command

From the repository root (the directory holding `.spec/` and `.claude/`):

```bash
bun .claude/skills/dev-build-astro/scripts/site-media-publisher.ts map \
  --project-path <output_path> \
  --spec-root <repo root> \
  [--bundle-root <bundle_path>] \
  [--compositions <composition_maps_path>] \
  [--design-system <design_system_path>] \
  [--offer-slug <offer_slug>] \
  [--map-path <site_media_map_path>]
```

- `--spec-root` is the repository root; the script resolves the pool (`photo-map.json`, `video-map.json`, managed derivatives) under it and never opens the raw-upload source directories.
- `--bundle-root` absent means no bundle lane; `--compositions` absent or without `assignment-manifest.json` means no slot assignments; neither is an error at map time.
- `--design-system` binds the brand-lane declaration: a `logo:` file path in the deliverable's `design-system.md` frontmatter is planned and published even when its basename is not `logo*`/`favicon*`/`og*`. The `"text logo"` flag and absent/missing deliverables declare nothing. A declared path that resolves to no file under the spec root warns `SITE_MEDIA_LOGO_UNRESOLVED` instead of planning phantom bytes. Pass the identical value to publish, or the recomputed plan goes `SITE_MEDIA_MAP_STALE`.
- On success the command exits 0 and writes the map file.

### Step 2: Map file shape contract

The written `site-media-map.json` is `site-media-map-v1`:

```json
{
  "$schema": "site-media-map-v1",
  "revision": "<sha256 of canonical inputs>",
  "favicon_url": "/media/brand/favicon.svg",
  "entries": {
    "<source_identity>": {
      "source_hash": "<sha>", "revision": "<rev>", "url": "/media/photos/…", "kind": "photo|video|brand|asset",
      "width": 1600, "height": 900,
      "candidates": [{ "url": "/media/photos/…-640w.webp", "width": 640 }, { "url": "/media/photos/…-1024w.webp", "width": 1024 }, { "url": "/media/photos/….webp", "width": 1600 }]
    }
  },
  "video_groups": {
    "<use_id>": { "role": "…", "video": "/media/videos/<use_id>-<hash8>/video.mp4", "poster": "…", "captions": [{ "url": "…", "srclang": "en", "label": "…" }], "text_alternative": "…" }
  },
  "files": [{ "url_path": "media/photos/…", "identity": "…", "hash": "<sha256>", "source": "bundle|pool|brand" }]
}
```

- `entries` is keyed by `source_identity`: pool `source_path`, bundle `delivered_path`, the verbatim reviewed assignment `media_path` (repo-relative; resolved through the reviewed bundle first, else by its exact path under `.spec/shared/business/brand/assets` with the recorded hash checked against the source bytes, else through `photo-map.json` — a `media_path` equal, after stripping leading slashes, to an entry's `output_path` or `source_path` pins the record's `output_hash` or `source_hash` respectively, verifies the bytes at `output_path` against `output_hash`, and publishes that recorded derivative — sharing the resolved item's url), and video `use_id` for the group record.
- `url` values are site-root-relative planned destinations (`/media/photos/…`, `/media/videos/<use_id>-<hash8>/…`, `/media/brand/…`); with `offer_slug` bound they carry the `/offers/<slug>/` prefix.
- `files[]` `url_path` is the same destination without the leading slash, for `public/`-relative checks.
- Brand-lane rasters encode at map time (brand-raster-webp): a single-frame PNG, JPEG or TIFF whose basename is not a chrome/SEO name (`logo*`, `favicon*`, `og*`) and is not the design-system-declared logo plans `media/brand/<stem>.webp` encoded with the photo recipe's WebP settings (`quality: 80, alphaQuality: 100`) at source pixel dimensions. Its `files[].hash` is the encoded derivative's sha256 and `entries[].source_hash` stays the source's. Chrome/SEO names, the declared logo, SVG and other non-raster files, and animated or multipage rasters keep their original bytes and extension. Two sources planning the same `.webp` destination fail `SITE_MEDIA_NAME_COLLISION` naming both.
- Photo entries carry `width`/`height` (probed from the verified bytes, EXIF orientation applied) and `candidates`: for each width in 640 and 1024 strictly below the photo's width, a q80 WebP derivative is encoded from the verified bytes and planned at `<stem>-<w>w.webp` beside the photo (photo-width-candidates). `candidates` lists each derived rendition as `{url, width}` then the published file itself at its width — the complete responsive list, largest last — and is omitted when the photo is narrower than every candidate width; `url` stays the largest file. A photo whose verified bytes cannot be decoded fails `SITE_MEDIA_PHOTO_UNREADABLE:<identity>`. Candidate files join `files[]` under the parent's `<identity>#<w>w` identity; non-photo lanes never gain candidates.
- Two identities with equal bytes and extension share one `url`; clashing basenames with different bytes get `-<hash8>` disambiguation (except `.webp` destinations, which collide per above). The map is deterministic: identical inputs produce byte-identical output.

### Step 3: Record outputs

Emit `BREADCRUMB: site-media-map written to <path>. Entries: [n], files: [n].` and record `site_media_map_path` for the handoff so `prep/shared-data-prepass`, `phases/site-media-publish`, `phases/image-prop-wiring`, and the Gate 1 check bind the same file.

## Output

- `site-media-map.json` committed at `<output_path>/public/site-media-map.json`
- `site_media_map_path` output for downstream steps

## Validation

- [ ] Map file exists at `<output_path>/public/site-media-map.json` with `$schema: site-media-map-v1`
- [ ] Every `entries[].url` is a `/media/` planned destination (or `/offers/<slug>/media/` when `offer_slug` is bound); no `/images/` values
- [ ] Photo entries carry `width`/`height` and `candidates` at 640/1024 strictly below the photo width followed by the published file itself (largest last); non-photo entries have neither
- [ ] `favicon_url` populated when the brand lane contains a `favicon*` asset, else null
- [ ] Re-run with identical inputs produces byte-identical map JSON

When `offer_slug` is bound, the default map is `<output_path>/public/offers/<slug>/site-media-map.json`. Forward the same `offer_slug` to map, publish and check. An explicit `site_media_map_path` overrides that default and must be forwarded as `--map-path` to all three commands.
