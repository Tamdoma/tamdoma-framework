import { pathBuilder } from '../logo-templates/_lib/geometric-primitives.mjs';
import { patternSvg, rect } from './_lib/pattern-svg.mjs';

export const familyId = 'topographic';
export const supports = ['pattern_density', 'accent_angle', 'opacity_tier'];

export function renderPattern(tokens) {
  const paths = Array.from({ length: 6 }, (_, index) => pathBuilder([['M', 120, 180 + index * 90], ['C', 420, 80 + index * 70, 760, 300 + index * 40, 1080, 160 + index * 86], ['S', 1400, 240 + index * 50, 1510, 180 + index * 90]], { fill: 'none', stroke: tokens.colors.secondary, 'stroke-width': 3, opacity: 0.2 }));
  return patternSvg([rect({ x: 0, y: 0, width: 1600, height: 900, fill: tokens.colors.surface }), ...paths]);
}
