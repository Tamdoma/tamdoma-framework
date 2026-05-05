import { selfClosingTag } from './svg-string-builder.mjs';

export function roundedRect(x, y, width, height, radius, attrs) {
  return selfClosingTag('rect', { x, y, width, height, rx: radius, ry: radius, ...attrs });
}

export function circle(cx, cy, r, attrs) {
  return selfClosingTag('circle', { cx, cy, r, ...attrs });
}

export function polygon(points, attrs) {
  const pointString = points.map(([x, y]) => `${x},${y}`).join(' ');
  return selfClosingTag('polygon', { points: pointString, ...attrs });
}

export function pathBuilder(commands, attrs) {
  const d = commands.map((command) => command.join(' ')).join(' ');
  return selfClosingTag('path', { d, ...attrs });
}
