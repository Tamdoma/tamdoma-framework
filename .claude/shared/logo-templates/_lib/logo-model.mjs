import { pick } from '../../../skills/design-bootstrap-image-slots/libraries/hash.mjs';
import { letterSpacingValue, weightValue } from './text-rendering.mjs';

export function logoModel(tokens, persona, hashSeed, familyId, temperament) {
  const colors = {
    primary: tokens.colors.primary,
    secondary: tokens.colors.secondary,
    accent: tokens.colors.accent,
    surface: tokens.colors.surface
  };

  return {
    name: persona.brand_name,
    tagline: familyId.toUpperCase(),
    monogram: persona.brand_name.slice(0, 1).toUpperCase(),
    radius: pick([0, 4, 10, 18], `${hashSeed}|${familyId}|radius`),
    weight: weightValue(pick([500, 600, 700, 800], `${hashSeed}|${familyId}|weight`)),
    letterSpacing: letterSpacingValue(pick(['tight', 'normal', 'wide'], `${hashSeed}|${familyId}|tracking`)),
    colors,
    temperament
  };
}
