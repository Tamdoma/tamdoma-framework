import { patternSvg, rect } from './_lib/pattern-svg.mjs';

export const familyId = 'subtle-noise';
export const supports = ['pattern_density', 'opacity_tier', 'accent_color_role'];

export function renderPattern(tokens) {
  const specks = Array.from({ length: 24 }, (_, index) => rect({ x: (index * 67) % 1500, y: (index * 113) % 820, width: 3 + (index % 4), height: 3 + (index % 4), fill: tokens.colors.primary, opacity: 0.08 }));
  return patternSvg([rect({ x: 0, y: 0, width: 1600, height: 900, fill: tokens.colors.surface }), ...specks]);
}
