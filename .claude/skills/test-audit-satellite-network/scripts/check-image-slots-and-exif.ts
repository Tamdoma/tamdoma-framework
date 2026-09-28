#!/usr/bin/env bun
// Purpose: verify image slots exist and ExifTool reports no EXIF, XMP, or IPTC metadata.
// Halt codes: IMAGE_SLOT_MISSING, IMAGE_EXIF_NOT_STRIPPED, EXIFTOOL_VERSION_MISMATCH.
// Fixtures: run-fixtures photos.json cases (no-photos pass, IMAGE_SLOT_MISSING / IMAGE_EXIF_NOT_STRIPPED naming the photo file) and recorded ExifTool JSON cases.
import { runCli } from './audit-core';
await runCli('check-image-slots-and-exif');
