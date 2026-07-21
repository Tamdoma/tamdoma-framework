import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { loadModel } from './load-model.mjs';

export function helperPrompt(model) {
  const pageSections = model.pages
    .map((page) => {
      const slots = page.slots
        .map((slot) => `- ${slot.slot_id}: ${slot.drop_path}; ${slot.aspect_ratio}; target ${slot.dimensions_target.width}x${slot.dimensions_target.height}; ${slot.format_preferred} preferred, ${slot.format_fallback} fallback; prompt: ${slot.descriptive_prompt}`)
        .join('\n');
      return `### ${page.slug} (${page.kind})\n${slots}`;
    })
    .join('\n\n');

  return `# Image Helper Prompt

## Operator Brief

Create raster images for ${model.persona.brand_name}. Match the selected design system (${model.design_system_slug}) and the page-specific prompts below.

## Per-Page Image Requirements

${pageSections}

## EXIF Strip Instructions

Use ExifTool 12+ as the canonical command:

\`\`\`bash
exiftool -all= -overwrite_original *.{webp,jpg,png}
\`\`\`

Use ImageMagick 7+ as the alternate command:

\`\`\`bash
magick mogrify -strip *.{webp,jpg,png}
\`\`\`

Install references:
- ExifTool: https://exiftool.org/install.html
- ImageMagick: https://imagemagick.org/script/download.php

\`xattr -c\` clears macOS extended attributes only. It does not strip EXIF, XMP, or IPTC metadata.

## Format Guidance

Use WebP as the primary content-raster format, JPG as the fallback, and PNG only when transparency is genuinely required. OG cards use PNG or JPG only.

## OG Card Guidance

Use a 1200 by 630 image. Preserve the text-safe area declared in the manifest. The SVG template is a reference, not a required production pipeline.

## Non-Conforming Raster Failure Mode

Leaf 9 reads \`06-images/image-manifest.json\` and halts the network when a dropped raster breaches its slot tolerance, format, dimension, or EXIF contract. The framework does not silently downsample or reformat operator images.
`;
}

export async function writeHelperPrompt(model, outputPath) {
  const target = path.join(outputPath, '06-images', 'helper-prompt.md');
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, helperPrompt(model));
}

if (import.meta.main) {
  const [personaPath, pageSchemaPath, designTokensPath, geography, outputPath] = process.argv.slice(2);
  await writeHelperPrompt(await loadModel(personaPath, pageSchemaPath, designTokensPath, geography, outputPath), outputPath);
}
