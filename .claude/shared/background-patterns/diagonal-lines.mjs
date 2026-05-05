import { patternSvg, rect } from './_lib/pattern-svg.mjs';

export const familyId = 'diagonal-lines';
export const supports = ['pattern_density', 'accent_angle', 'opacity_tier'];

export function renderPattern(tokens) {
  const lines = Array.from({ length: 9 }, (_, index) => rect({ x: -200 + index * 220, y: 0, width: 24, height: 1200, fill: tokens.colors.secondary, opacity: 0.18, transform: 'rotate(28 800 450)' }));
  return patternSvg([rect({ x: 0, y: 0, width: 1600, height: 900, fill: tokens.colors.surface }), ...lines]);
}
