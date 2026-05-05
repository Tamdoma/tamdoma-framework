import { logoModel } from './_lib/logo-model.mjs';
import { renderByComposition } from './_lib/render-by-composition.mjs';

export const familyId = 'editorial';
export const supports = ['typography_weight', 'letterspacing', 'accent_geometry_orientation'];

export function renderLogo(tokens, persona, hashSeed, compositionVariant, temperament) {
  return renderByComposition(compositionVariant, logoModel(tokens, persona, hashSeed, familyId, temperament));
}
