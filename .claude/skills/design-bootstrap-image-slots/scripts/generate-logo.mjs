import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { logoFamilies } from '../../../shared/logo-templates/index.mjs';
import { pick } from '../libraries/hash.mjs';
import { loadModel } from './load-model.mjs';

const compositionVariants = ['wordmark-stacked', 'wordmark-inline', 'roundel-with-monogram', 'roundel-icon-only'];
const temperaments = ['formal', 'playful'];

export function generateLogoSvg(model) {
  const family = pick(logoFamilies, `${model.seed}|logo-family`);
  const compositionVariant = pick(compositionVariants, `${model.seed}|logo-composition`);
  const temperament = pick(temperaments, `${model.seed}|logo-temperament`);
  return family.renderLogo(model.tokens, model.persona, model.seed, compositionVariant, temperament);
}

export async function writeLogo(model, outputPath) {
  const target = path.join(outputPath, '06-images', 'logo.svg');
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, `${generateLogoSvg(model)}\n`);
}

if (import.meta.main) {
  const [personaPath, pageSchemaPath, designTokensPath, geography, outputPath] = process.argv.slice(2);
  await writeLogo(await loadModel(personaPath, pageSchemaPath, designTokensPath, geography, outputPath), outputPath);
}
