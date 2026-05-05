import { roundedRect } from '../geometric-primitives.mjs';
import { baseline } from '../alignment.mjs';
import { textNode } from '../text-rendering.mjs';
import { svgDocument } from '../svg-string-builder.mjs';

export function renderWordmarkInline(model) {
  const children = [
    roundedRect(12, 28, 48, 48, model.radius, { fill: model.colors.primary }),
    textNode(model.monogram, { x: 36, y: baseline(52, 24), 'font-size': 24, 'font-weight': 800, 'text-anchor': 'middle', fill: model.colors.surface }),
    textNode(model.name, { x: 72, y: baseline(52, 28), 'font-size': 28, 'font-weight': model.weight, fill: model.colors.primary, 'letter-spacing': model.letterSpacing })
  ];
  return svgDocument({ viewBox: '0 0 280 104', role: 'img' }, children);
}
