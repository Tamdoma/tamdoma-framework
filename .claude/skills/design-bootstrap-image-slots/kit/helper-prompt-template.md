# Image Helper Prompt

## Operator Brief

Use the manifest slots below to create page-specific raster images. Keep generated images aligned with the site persona, geography, design-system style, and each slot's aspect and dimension contract.

## Per-Page Image Requirements

The runtime emitter fills this section from `06-images/image-manifest.json`.

## EXIF Strip Instructions

Use ExifTool 12+ as the canonical command:

```bash
exiftool -all= -overwrite_original *.{webp,jpg,png}
```

Use ImageMagick 7+ as the alternate command:

```bash
magick mogrify -strip *.{webp,jpg,png}
```

Install references:
- ExifTool: https://exiftool.org/install.html
- ImageMagick: https://imagemagick.org/script/download.php

`xattr -c` clears macOS extended attributes only. It does not strip EXIF, XMP, or IPTC metadata.

## Format Guidance

Use WebP as the primary content-raster format, JPG as the fallback, and PNG only when transparency is genuinely required. OG cards use PNG or JPG only.

## OG Card Guidance

Use a 1200 by 630 image. Preserve the text-safe area declared in the manifest. The SVG template is a reference, not a required production pipeline.

## Non-Conforming Raster Failure Mode

Leaf 9 halts the network when a dropped raster breaches its slot tolerance, format, dimension, or EXIF contract. The framework does not silently downsample or reformat operator images.
