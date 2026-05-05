import { patternSvg, rect } from './_lib/pattern-svg.mjs';

export const familyId = 'solid-with-accent-band';
export const supports = ['accent_angle', 'opacity_tier', 'accent_color_role'];

export function renderPattern(tokens) {
  return patternSvg([
    rect({ x: 0, y: 0, width: 1600, height: 900, fill: tokens.colors.surface }),
    rect({ x: 0, y: 640, width: 1600, height: 120, fill: tokens.colors.primary, opacity: 0.22 }),
    rect({ x: 0, y: 760, width: 1600, height: 40, fill: tokens.colors.accent, opacity: 0.45 })
  ]);
}
