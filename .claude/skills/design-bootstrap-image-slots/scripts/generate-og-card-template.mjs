import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { circle, roundedRect } from '../../../shared/logo-templates/_lib/geometric-primitives.mjs';
import { textNode } from '../../../shared/logo-templates/_lib/text-rendering.mjs';
import { svgDocument } from '../../../shared/logo-templates/_lib/svg-string-builder.mjs';
import { loadModel } from './load-model.mjs';

export function generateOgCardTemplateSvg(model) {
  return svgDocument({ viewBox: '0 0 1200 630', role: 'img' }, [
    roundedRect(0, 0, 1200, 630, 0, { fill: model.tokens.colors.surface }),
    roundedRect(88, 88, 1024, 454, 28, { fill: model.tokens.colors.primary, opacity: 0.08 }),
    circle(180, 176, 48, { fill: model.tokens.colors.accent, opacity: 0.72 }),
    textNode(model.persona.brand_name, { x: 248, y: 190, 'font-size': 44, 'font-weight': 800, fill: model.tokens.colors.primary }),
    roundedRect(120, 96, 960, 438, 0, { fill: 'none', stroke: model.tokens.colors.secondary, 'stroke-width': 2, 'stroke-dasharray': '12 10', opacity: 0.36 })
  ]);
}

export async function writeOgCardTemplate(model, outputPath) {
  const target = path.join(outputPath, '06-images', 'og-card-template.svg');
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, `${generateOgCardTemplateSvg(model)}\n`);
}

if (import.meta.main) {
  const [personaPath, pageSchemaPath, designTokensPath, geography, outputPath] = process.argv.slice(2);
  await writeOgCardTemplate(await loadModel(personaPath, pageSchemaPath, designTokensPath, geography, outputPath), outputPath);
}
