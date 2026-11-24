---
name: phases/image-prop-wiring
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Normalize section entries to SectionImage[] and derive image = images[0]
  when exactly one image is present. Resolve media-path and manifest-derived
  values to site-media-map.json urls, stage satellite 06-images/... slot files
  under public/images/, and HALT on missing
  required-slot sources, missing staged files, unsafe paths, schema-version
  major-version drift, and component lookup misses.
inputs:
  required:
    - key: data_files_path
      type: path
      description: "Path to src/data/ populated by website derivation or phases/content-extraction"
    - key: component_map
      type: object
      description: "Parsed _component-map.json from component-library analysis"
    - key: composition_maps_path
      type: path
      description: "Path to composition JSONs from design-create-compositions"
  optional:
    - key: media_manifest_path
      type: path
      description: "Path to media-manifest-v1 consumed by phases/media-asset-integration"
    - key: site_media_map_path
      type: path
      description: "Path to the committed site-media-map.json; media_path and manifest-derived values resolve to its url entries. Default <project>/public/site-media-map.json."
    - key: image_slots_path
      type: path
      description: "Satellite-network: project 06-images/ directory"
    - key: media_path
      type: path
      description: "Website and landing-page source photo directory"
outputs:
  - key: wired_data_files
    type: array
    description: "Data files updated with images[] and derived image aliases"
  - key: wiring_report
    type: object
    description: "Image-prop wiring counts appended to .render-coverage-report.json"
---

# Subroutine: phases/image-prop-wiring

## Purpose

Run after `phases/site-media-publish` (which owns media bytes and map `url`s) and before `phases/page-assembly`. This phase turns preserved composition image slots, media-manifest assignments, and satellite `06-images/` slot manifests into the `SectionImage[]` data shape consumed by components.

The phase does not create a top-level skill and does not call sibling subroutines. It is a leaf executor inside `dev-build-astro`.

## Process

### Step 1: Inventory

Walk every structured section entry under:

- Derived website pages: `src/data/pages/<slug>.json` for custom pages and `src/data/<family>/<slug>.json` for template members. Both use `data.sections[*]`.
- Batch-extracted pages: custom files use `data.sections[*]` and template files use `data[*]`.

Inventory entries that either:

- carry a `component` reference whose resolved component metadata has `requiresImage: true`
- carry composition-preserved `images[]`
- have manifest-derived fields from `phases/media-asset-integration` (`heroImage`, `backgroundImage`, `galleryImages`)

Entries outside that set are recorded as base-variant skips and are not mutated.

### Step 2: Resolve Variant Requirements

For each inventoried entry, look up `entry.component` in the parsed `_component-map.json`.

- If the lookup misses, HALT `IMAGE_PROP_COMPONENT_NOT_FOUND: <component>`.
- Read `requiresImage` and `imageTreatment` from the resolved component metadata.
- Treat absent `requiresImage` as false.

### Step 3: Resolve Sources

Resolve sources in this order:

1. Composition-explicit `images[]` from website derivation or preserved by `phases/content-extraction` Step 3b.
2. Media-manifest fields already written by `phases/media-asset-integration` Step 4 / Step 4B.
3. Satellite slots from `image_slots_path`.

#### Website And Landing-Page Adapter

For derived website entries, an `images[]` item with `source: "composition"` is already resolved. Use its `src` as the resolved URL for that slot in Steps 4 and 5. Derivation already looked up the assignment identity in the site media map.

Composition `media_path` values and manifest-derived fields (`heroImage`, `backgroundImage`, `galleryImages`) are source identities. Resolve each to its published URL by lookup in the committed `site-media-map.json` (`site_media_map_path`, default `<project>/public/site-media-map.json`): a `.spec/shared/business/media/…` or pool `source_path` matches `entries[identity]`, a bundle `delivered_path` matches `entries[identity]`, and a video `use_id` matches `video_groups[use_id]`. The resolved `src` is that entry's `url`; never a hand-derived `/images/` or `assets/` literal. An identity absent from the map is unresolved: treat it as no resolved source for the Step 4 predicate.

Bytes and map entries are owned by `phases/site-media-map`/`phases/site-media-publish`; this adapter performs lookup only and never copies files.

#### Satellite Adapter

When `image_slots_path` is set:

1. Open `<image_slots_path>/image-manifest.json`.
2. Validate it against `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json` using the existing framework schema-validation primitive.
3. Read `_schema_version`. Major version `1` maps to `source: "image-manifest-v1"`. Any other major version HALTs `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH`.
4. Copy page slot files from each slot `drop_path` into `public/images/<slug>/<slot_id>.<ext>`.
5. Copy shared library outputs from the bootstrap skill's actual filenames:
   - `06-images/logo.svg`
   - `06-images/background.svg`
   - `06-images/og-card-template.svg`

The satellite staging primitive is intentionally co-located here. It is narrow, satellite-only, and does not become a second shared public-copy primitive.

### Step 4: Apply HALT Predicate

If `requiresImage: true` and no source resolves for the required slot, HALT:

```text
IMAGE_PROP_SOURCE_MISSING: page <route> section <key> slot <slot>: no source resolved
```

Base variants with `requiresImage` absent or false do not halt and do not receive synthetic images.

### Step 5: Normalize And Write Back

Lane rule: website-lane derived page data is never written here. The derivation (prep/derive-page-data) emits the canonical shape below, so for entries in files it owns this step is read-only validation: the byte, path-safety and shape checks run, a violation halts, and nothing mutates the file. The write-back below applies only where this phase still owns the files: offer lanes (`offer_slug` bound, files under `src/offers/<slug>/data/`) and satellite lanes (`image_slots_path` bound).

Build each image as:

```json
{
  "slot": "hero",
  "src": "/media/photos/pages/home/hero.webp",
  "alt": "Descriptive alt text",
  "source": "composition",
  "treatment": {},
  "width": 1600,
  "height": 900,
  "candidates": [
    { "url": "/media/photos/pages/home/hero-640w.webp", "width": 640 },
    { "url": "/media/photos/pages/home/hero-1024w.webp", "width": 1024 },
    { "url": "/media/photos/pages/home/hero.webp", "width": 1600 }
  ]
}
```

Rules:

- Keep each already resolved composition image from website derivation with its original fields. Apply the same path safety and published-file checks below.
- `src` for composition and media-manifest sources is the `site-media-map.json` `url` resolved in Step 3 (`/media/…` or `/offers/<slug>/media/…`); satellite sources keep their `public/images/` staged path.
- A `src` resolved through `site-media-map.json` gains `width`, `height` and `candidates` copied verbatim from the resolved map entry when the entry carries them; satellite `image-manifest-v1` images keep their current shape and carry none of the three.
- `source` is one of `"composition"`, `"media-manifest-v1"`, `"image-manifest-v1"`.
- `alt` is a non-empty string. Empty decorative alt text is not part of this contract without a future explicit decorative-image flag.
- `treatment` is copied verbatim from Step 3C output for manifest-derived sources.
- Composition-only sources fall back to the resolved component variant's `imageTreatment`.
- Unsafe post-translation paths HALT `IMAGE_PROP_UNSAFE_PATH`.
- Missing files under `public/` HALT `IMAGE_PROP_ASSET_MISSING`.
- Write the normalized array onto the entry's `images` field (offer and satellite lanes only).
- If `entry.images.length === 1`, mirror `images[0]` onto the singular `image` field; the alias carries the same fields, including `width`/`height`/`candidates` when wired.
- If `entry.images.length > 1`, do not derive `entry.image`.

### Step 6: Recheck Declared Slots

When `assignment-manifest.json` exists under `<composition_maps_path>` (written by the shared `image-slot-assignment` stage), run the shared checker after Step 5 so it sees final `images[]`:

```bash
bun .claude/skills/_shared/scripts/image-slot-assignment.ts check \
  --compositions <composition_maps_path> \
  --data <data_files_path>
```

Map each returned `SlotGap` to the halt table:

- `missing`, `suggestion_only`, `empty_plural`, `empty_pool` -> `IMAGE_SLOT_UNASSIGNED: page <page> section <section> slot <slot>: <code>`

The recheck verifies every manifest-declared slot independent of `requiresImage`; `requiresImage` absent stays a skip only for slots the manifest never declared. When no `assignment-manifest.json` exists, this step is skipped and pre-assignment runs stay legal.

### Step 7: Report

Emit one summary line per page:

```text
WIRING_REPORT: page <route>: <n> normalized images, <m> required slots filled, <k> base-variant sections skipped
```

Append counts to `.render-coverage-report.json` under:

```json
{
  "renderCoverage": {
    "imagePropWiring": {
      "perPage": {},
      "totalRequiredSlots": 0,
      "filledRequiredSlots": 0,
      "missingSourceCount": 0,
      "missingAssetCount": 0,
      "unsafePathCount": 0,
      "unverifiableTsCount": 0
    }
  }
}
```

## Idempotency

Re-running this phase on already-wired data files must produce byte-identical output. Preserve existing entry field order where possible, write `images[]` deterministically, and serialize `treatment` keys in canonical sorted order.

## HALT Codes

`IMAGE_PROP_ASSET_MISSING` and `IMAGE_PROP_UNSAFE_PATH` cover post-translation paths introduced by this phase. `phases/media-asset-integration` Step 3 owns manifest identity safety; media destination existence is owned by `phases/site-media-publish` (`SITE_MEDIA_DERIVATIVE_MISSING`).

| Code | Meaning |
|---|---|
| `IMAGE_PROP_SOURCE_MISSING` | A resolved image variant requires an image and no source resolved. |
| `IMAGE_PROP_COMPONENT_NOT_FOUND` | `entry.component` was not present in `_component-map.json`. |
| `IMAGE_PROP_ASSET_MISSING` | A normalized public-rooted image path does not exist under `public/`. |
| `IMAGE_PROP_UNSAFE_PATH` | A normalized path contains traversal, protocol-relative, data, JavaScript, or external URL syntax. |
| `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH` | Satellite image manifest `_schema_version` major is not supported. |
| `IMAGE_SLOT_UNASSIGNED` | A manifest-declared slot has no wired bytes (`<code>` preserves the checker gap: `missing`, `suggestion_only`, `empty_plural`, `empty_pool`). |
| `IMAGE_SLOT_RECHECK_FAILED` | The shared slot checker could not run or returned unparseable/malformed output. |

## Validation

- [ ] `images[]` is canonical on every image-required entry.
- [ ] `image` equals `images[0]` only when exactly one image exists.
- [ ] Base variants remain image-less and do not halt.
- [ ] Website/landing-page paths compose existing media helpers.
- [ ] Satellite paths are staged by the local narrow primitive only.
- [ ] `.render-coverage-report.json` includes `renderCoverage.imagePropWiring`.
- [ ] When `assignment-manifest.json` exists, manifest-declared slots recheck clean: no `IMAGE_SLOT_UNASSIGNED`.

When `offer_slug` is bound, the default map is `<output_path>/public/offers/<slug>/site-media-map.json`. Forward the same `offer_slug` to map, publish and check. An explicit `site_media_map_path` overrides that default and must be forwarded as `--map-path` to all three commands.
