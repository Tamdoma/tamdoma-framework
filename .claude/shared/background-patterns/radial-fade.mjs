import { circle } from '../logo-templates/_lib/geometric-primitives.mjs';
import { patternSvg, rect } from './_lib/pattern-svg.mjs';

export const familyId = 'radial-fade';
export const supports = ['opacity_tier', 'accent_color_role', 'accent_angle'];

export function renderPattern(tokens) {
  return patternSvg([
    rect({ x: 0, y: 0, width: 1600, height: 900, fill: tokens.colors.surface }),
    circle(1240, 240, 340, { fill: tokens.colors.accent, opacity: 0.22 }),
    circle(280, 720, 260, { fill: tokens.colors.secondary, opacity: 0.14 })
  ]);
}
