import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { backgroundPatterns } from '../../../shared/background-patterns/index.mjs';
import { weightedPick } from '../libraries/hash.mjs';
import { readJson } from '../libraries/build-image-model.mjs';
import { loadModel } from './load-model.mjs';

export async function generateBackgroundSvg(model) {
  const weights = await readJson('.claude/skills/design-bootstrap-image-slots/data/background-pattern-weights.json');
  const patternId = weightedPick(weights.weights, `${model.seed}|background-family`);
  return backgroundPatterns[patternId].renderPattern(model.tokens, model.seed);
}

export async function writeBackground(model, outputPath) {
  const target = path.join(outputPath, '06-images', 'background.svg');
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, `${await generateBackgroundSvg(model)}\n`);
}

if (import.meta.main) {
  const [personaPath, pageSchemaPath, designTokensPath, geography, outputPath] = process.argv.slice(2);
  await writeBackground(await loadModel(personaPath, pageSchemaPath, designTokensPath, geography, outputPath), outputPath);
}
