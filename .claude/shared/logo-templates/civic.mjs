import { logoModel } from './_lib/logo-model.mjs';
import { renderByComposition } from './_lib/render-by-composition.mjs';

export const familyId = 'civic';
export const supports = ['typography_weight', 'corner_radius', 'accent_geometry_orientation', 'monogram_icon_scale'];

export function renderLogo(tokens, persona, hashSeed, compositionVariant, temperament) {
  return renderByComposition(compositionVariant, logoModel(tokens, persona, hashSeed, familyId, temperament));
}
