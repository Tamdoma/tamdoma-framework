import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { loadModel } from './load-model.mjs';

export function imageManifest(model) {
  return {
    _schema_version: model._schema_version,
    _library_version: model._library_version,
    site_id: model.site_id,
    persona_id: model.persona_id,
    design_system_slug: model.design_system_slug,
    aspect_tolerance_pct: model.aspect_tolerance_pct,
    dimensions_tolerance_pct: model.dimensions_tolerance_pct,
    pages: model.pages
  };
}

export async function writeImageManifest(model, outputPath) {
  const target = path.join(outputPath, '06-images', 'image-manifest.json');
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, `${JSON.stringify(imageManifest(model), null, 2)}\n`);
}

if (import.meta.main) {
  const [personaPath, pageSchemaPath, designTokensPath, geography, outputPath] = process.argv.slice(2);
  await writeImageManifest(await loadModel(personaPath, pageSchemaPath, designTokensPath, geography, outputPath), outputPath);
}
