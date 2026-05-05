import { circle } from '../geometric-primitives.mjs';
import { baseline } from '../alignment.mjs';
import { textNode } from '../text-rendering.mjs';
import { svgDocument } from '../svg-string-builder.mjs';

export function renderRoundelWithMonogram(model) {
  const children = [
    circle(60, 60, 48, { fill: model.colors.primary }),
    circle(60, 60, 38, { fill: 'none', stroke: model.colors.surface, 'stroke-width': 3 }),
    textNode(model.monogram, { x: 60, y: baseline(60, 34), 'font-size': 34, 'font-weight': 800, 'text-anchor': 'middle', fill: model.colors.surface }),
    textNode(model.name, { x: 128, y: baseline(60, 24), 'font-size': 24, 'font-weight': model.weight, fill: model.colors.primary, 'letter-spacing': model.letterSpacing })
  ];
  return svgDocument({ viewBox: '0 0 300 120', role: 'img' }, children);
}
