import { svgDocument, selfClosingTag, tag } from '../../logo-templates/_lib/svg-string-builder.mjs';

export function patternSvg(children) {
  return svgDocument({ viewBox: '0 0 1600 900', role: 'img' }, children);
}

export function rect(attrs) {
  return selfClosingTag('rect', attrs);
}

export function group(attrs, children) {
  return tag('g', attrs, children);
}
