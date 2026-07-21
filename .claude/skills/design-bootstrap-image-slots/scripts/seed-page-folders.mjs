import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { loadModel } from './load-model.mjs';

export async function seedPageFolders(model, outputPath) {
  for (const page of model.pages) {
    const target = path.join(outputPath, '06-images', 'pages', page.slug, '.gitkeep');
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, '');
  }
}

if (import.meta.main) {
  const [personaPath, pageSchemaPath, designTokensPath, geography, outputPath] = process.argv.slice(2);
  await seedPageFolders(await loadModel(personaPath, pageSchemaPath, designTokensPath, geography, outputPath), outputPath);
}
