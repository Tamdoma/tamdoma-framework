---
name: phases/site-media-publish
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Publish planned media destinations: hash-verify staged sources, copy bytes
  under public/media/, rewrite data-file identities to mapped urls, and sweep
  only the destinations the map owns.
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root under the active workspace artifact root"
  optional:
    - key: bundle_path
      type: path
      description: "Path to the reviewed mockup bundle root. Forwards to --bundle-root; must match the lane used by phases/site-media-map."
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory from design-create-compositions. Forwards to --compositions to locate assignment-manifest.json."
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). Destinations and map urls scope under public/offers/<slug>/media/."
    - key: design_system_path
      type: path
      description: "Design system deliverable directory (or its design-system.md); `logo:` frontmatter path declares a brand-lane member. Must match the value used by phases/site-media-map or the recomputed plan goes SITE_MEDIA_MAP_STALE."
    - key: site_media_map_path
      type: path
      description: "Committed map file written by phases/site-media-map. Default <output_path>/public/site-media-map.json; forwards to --map-path."
    - key: data_files_path
      type: path
      description: "Data-file root whose JSON string values the rewrite pass scans. Default <output_path>/src/data/."
outputs:
  - key: published_files
    type: array
    description: "Media destinations written or verified-reused under public/media/ (or public/offers/<slug>/media/)"
  - key: rewritten
    type: array
    description: "Data-file values rewritten from source identities to mapped urls ({file, from, to})"
  - key: site_media_map_path
    type: path
    description: "Committed map file consumed (and rewritten with final hashes) by this run"
---

# Subroutine: phases/site-media-publish

## Purpose

Materialize the media plan. The site-media publisher's `publish` command recomputes the map, refuses drift, hash-verifies every staged source byte, copies each owned destination exactly once, rewrites data-file identity values to mapped `url`s, and sweeps stale files only under destinations it owns.

## When to Use

Invoke on the `data-extraction-finalize` route after `phases/media-asset-integration` (which writes identity-valued manifest fields into data files) and before `phases/image-prop-wiring` (which resolves those identities to the now-published `url`s). Requires a committed `site-media-map.json` from `phases/site-media-map`.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Astro project root |
| `bundle_path` | path | No | Reviewed mockup bundle root; must match the lane used at map time |
| `composition_maps_path` | path | No | Composition maps directory; locates `assignment-manifest.json` (absent tolerated) |
| `offer_slug` | string | No | Bound offer slug; scopes destinations under `public/offers/<slug>/media/` |
| `design_system_path` | path | No | Design system deliverable; must match the value used at map time |
| `site_media_map_path` | path | No | Committed map file; default `<output_path>/public/site-media-map.json` |
| `data_files_path` | path | No | Data-file root for the rewrite pass; default `<output_path>/src/data/` |

## Process

### Step 1: Run the publish command

From the repository root:

```bash
bun .claude/skills/dev-build-astro/scripts/site-media-publisher.ts publish \
  --project-path <output_path> \
  --spec-root <repo root> \
  [--bundle-root <bundle_path>] \
  [--compositions <composition_maps_path>] \
  [--design-system <design_system_path>] \
  [--offer-slug <offer_slug>] \
  [--map-path <site_media_map_path>]
```

Pass the same `--bundle-root`, `--compositions`, `--design-system`, and `--offer-slug` values used by `phases/site-media-map`; a mismatch surfaces as `SITE_MEDIA_MAP_STALE`. `--design-system` re-declares the brand lane (the design-system `logo:` path), so publish plans the identical set.

### Step 1b: Generate the social preview card

After publish succeeds, generate the default OpenGraph card:

```bash
bun .claude/skills/dev-build-astro/scripts/social-card.ts \
  --project-path <output_path> \
  --design-system <design_system_path>
```

It writes (or regenerates) `public/og-image.jpg`: a 1200x630 JPEG rendering the site name (`tokens.yaml` `meta.project`, or `--name`) in `semantic.colors.<scheme>.brand.onAccent` on `brand.accent`. A missing input halts `SOCIAL_CARD_INPUT_MISSING:<input>` before any write.

### Step 2: What publish does

1. **Stale-map halt:** recomputes the map from canonical inputs; when the committed map differs, halts `SITE_MEDIA_MAP_STALE` — rerun `phases/site-media-map` first, never hand-edit the map.
2. **Hash-verified copy:** every staged source is hash-verified before its bytes copy to the planned destination. A destination whose bytes already match the planned hash is **reused, never recopied**; each destination is written at most once.
3. **Destination layout:** pool photos and bundle `assets/photos/…` land under `public/media/photos/…`; bundle video uses land under `public/media/videos/<use_id>-<hash8>/` with poster and captions siblings; brand and other bundle assets land under `public/media/brand/`. Every published photo also ships its width candidates: q80 WebP derivatives at each of 640 and 1024 strictly below the photo's width, encoded from the verified source bytes at `<stem>-<w>w.webp` beside the photo (photo-width-candidates). The map's photo entry records the probed `width`/`height` and `candidates` (`{url, width}`, ascending width — the published file itself last, so the list is a complete width-descriptor srcset); `entries[].url` stays the largest file. A photo whose verified bytes cannot be decoded halts `SITE_MEDIA_PHOTO_UNREADABLE:<identity>` before any candidate is written. Brand-lane single-frame PNG, JPEG and TIFF rasters that are not chrome/SEO names and not the design-system-declared logo publish there as `<stem>.webp` — encoded at source dimensions with the photo recipe's settings (`quality: 80, alphaQuality: 100`), verified against their staged source hash before encoding. Chrome/SEO names, the declared logo, non-raster files and animated or multipage rasters publish their original bytes. With `offer_slug` bound, all of the above sit under `public/offers/<slug>/media/`.
4. **Data-file rewrite pass:** after bytes land, `src/data/**/*.json` string values equal to a known identity (pool `source_path`, bundle `delivered_path`, composition `media_path` — including one that resolved through the brand-assets lane —, or a literal `/images/…` whose tail basename resolves uniquely in the map) rewrite to the mapped `url`. Known keys: `heroImage`, `backgroundImage`, `galleryImages[]`, `images[].src`/`images[].media_path`, `site-chrome.json` `logo.src`, `ogImage`/`og_image`. Rewrites are exact string matches only.
5. **Owner-only sweep:** `<site_media_map_path>.published.json` records the last successfully published destination set. Publish removes only retired paths in that set, then records the current set after rewriting data. Files absent from the ownership record stay untouched, including migration leftovers under the media root. Missing ownership records start with an empty set. Invalid records halt `SITE_MEDIA_OWNERSHIP_INVALID` before writes.

### Step 3: The check command (Gate 1)

The same script's `check` command is the URL-provenance gate used by `phases/fidelity-gate` Gate 1:

```bash
bun .claude/skills/dev-build-astro/scripts/site-media-publisher.ts check \
  --project-path <output_path> \
  --map-path <site_media_map_path> \
  [--offer-slug <offer_slug>]
```

It scans `src/**/*.{astro,css,js,ts}` for local URL literals and fails each local asset URL absent from the committed map's `url` values. See `phases/fidelity-gate.md` for where it runs.

## Errors

| Code | Meaning |
|---|---|
| `SITE_MEDIA_MAP_MISSING` | No committed map at `--map-path` (default `<project>/public/site-media-map.json`) for `publish`/`check` |
| `SITE_MEDIA_MAP_STALE` | Committed map differs from the recomputed plan; rerun `phases/site-media-map` |
| `SITE_MEDIA_DERIVATIVE_MISSING:<identity>` | Staged derivative bytes missing or hash-mismatched for the named source identity |
| `SITE_MEDIA_PHOTO_UNREADABLE:<identity>` | A photo's verified bytes cannot be decoded or encoded by sharp; halts before candidate writes |
| `SITE_MEDIA_NAME_COLLISION:<basename>` | Two sources plan one `.webp` destination, or a `-<hash8>` rename lands on a taken URL |
| `SITE_MEDIA_URL_UNPROVEN:<file>:<url>` | `check` found a local asset URL literal in `src/` absent from the map's proven `url`s |
| `SOCIAL_CARD_INPUT_MISSING:<input>` | The card script found no value for the named input (a dotted `tokens.yaml` path, `tokens.yaml:<path>` when the file is absent, or `site name`); halts before writing `public/og-image.jpg` |

A `pool_revision` older than the current map revision that still hash-verifies publishes the recorded bytes with a `WARN` line, never the newer file.

## Output

- Destination bytes written or verified under `public/media/` (`public/offers/<slug>/media/` when bound)
- `public/og-image.jpg` social preview card generated from the design tokens
- `site-media-map.json` rewritten with final hashes at `--map-path`
- `rewritten` list of data-file value replacements

## Validation

- [ ] Committed map existed at `--map-path` before publish (`SITE_MEDIA_MAP_MISSING` otherwise)
- [ ] Recomputed map matched the committed map (`SITE_MEDIA_MAP_STALE` otherwise)
- [ ] Every copied destination hash-verified; existing matching destinations reused, not recopied
- [ ] Data-file identity values rewritten to mapped `url`s; `rewritten` recorded per replacement
- [ ] Sweep touched only owned destinations under `public/media/` or `public/offers/<slug>/media/`
- [ ] No bytes written outside owned destinations; satellite `public/images/` lane untouched

The URL gate checks the media lanes (`/media/`, `/images/`, bundle `assets/` references and offer media equivalents). Other public owners, including `/fonts/`, offer fonts and root SEO files, keep their own validation and are excluded from media provenance checking.

When `offer_slug` is bound, the default map is `<output_path>/public/offers/<slug>/site-media-map.json`. Forward the same `offer_slug` to map, publish and check. An explicit `site_media_map_path` overrides that default and must be forwarded as `--map-path` to all three commands.
