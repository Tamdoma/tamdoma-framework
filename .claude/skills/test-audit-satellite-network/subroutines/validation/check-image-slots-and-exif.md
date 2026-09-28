---
name: validation/check-image-slots-and-exif
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Validate image slots and metadata stripping.
inputs:
  required:
  - key: site_root
    type: path
    description: Site artifact root.
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  optional: []
  variants: []
---

# Subroutine: validation/check-image-slots-and-exif

## Purpose

Confirm every declared image slot has a conforming raster and no EXIF/XMP/IPTC metadata ships.

## Inputs

- `06-images/photos.json` (declared photo files; a missing `photos.json` means the site carries no photos and the slot check passes)
- `06-images/image-manifest.json` (v1 slot declarations)
- `06-images/pages/**`
- `07-build/dist/**`

## Steps

1. Run `scripts/check-image-slots-and-exif.ts` with the handoff path.
2. Read `06-images/photos.json` when present and resolve every declared `file` under `06-images/pages/<page>/`; a declared file absent on disk halts `IMAGE_SLOT_MISSING`.
3. Compute source and dist raster hashes and scan metadata.

## Outputs

- Image-slot and EXIF evidence in the audit report.

## Halt Conditions

- `IMAGE_SLOT_MISSING`
- `EXIF_METADATA_PRESENT`
- `EXIFTOOL_VERSION_MISMATCH`
