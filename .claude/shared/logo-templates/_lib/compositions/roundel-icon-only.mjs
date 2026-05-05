import { circle, polygon } from '../geometric-primitives.mjs';
import { baseline } from '../alignment.mjs';
import { textNode } from '../text-rendering.mjs';
import { svgDocument } from '../svg-string-builder.mjs';

export function renderRoundelIconOnly(model) {
  const children = [
    circle(64, 64, 52, { fill: model.colors.primary }),
    polygon([[64, 20], [102, 86], [26, 86]], { fill: model.colors.accent, opacity: 0.72 }),
    textNode(model.monogram, { x: 64, y: baseline(66, 32), 'font-size': 32, 'font-weight': 800, 'text-anchor': 'middle', fill: model.colors.surface })
  ];
  return svgDocument({ viewBox: '0 0 128 128', role: 'img' }, children);
}
