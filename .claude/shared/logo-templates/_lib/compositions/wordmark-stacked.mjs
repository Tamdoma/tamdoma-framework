import { roundedRect } from '../geometric-primitives.mjs';
import { baseline } from '../alignment.mjs';
import { textNode } from '../text-rendering.mjs';
import { svgDocument } from '../svg-string-builder.mjs';

export function renderWordmarkStacked(model) {
  const children = [
    roundedRect(12, 12, 216, 96, model.radius, { fill: model.colors.surface, stroke: model.colors.primary, 'stroke-width': 3 }),
    textNode(model.name, { x: 120, y: baseline(44, 26), 'font-size': 26, 'font-weight': model.weight, 'text-anchor': 'middle', fill: model.colors.primary, 'letter-spacing': model.letterSpacing }),
    textNode(model.tagline, { x: 120, y: baseline(76, 12), 'font-size': 12, 'font-weight': 600, 'text-anchor': 'middle', fill: model.colors.secondary, 'letter-spacing': '0.08em' })
  ];
  return svgDocument({ viewBox: '0 0 240 120', role: 'img' }, children);
}
