import { patternSvg, rect } from './_lib/pattern-svg.mjs';

export const familyId = 'dot-grid';
export const supports = ['pattern_density', 'opacity_tier', 'accent_color_role'];

export function renderPattern(tokens) {
  const dots = Array.from({ length: 10 }, (_, index) => rect({ x: 120 + index * 140, y: 160 + (index % 3) * 140, width: 14, height: 14, rx: 7, fill: tokens.colors.accent, opacity: 0.28 }));
  return patternSvg([rect({ x: 0, y: 0, width: 1600, height: 900, fill: tokens.colors.surface }), ...dots]);
}
