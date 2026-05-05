import { escapeText, tag } from './svg-string-builder.mjs';

export const systemFontStack = 'Arial, Helvetica, sans-serif';

export function textNode(text, attrs) {
  return tag('text', { 'font-family': systemFontStack, ...attrs }, [escapeText(text)]);
}

export function letterSpacingValue(bucket) {
  const values = {
    tight: '-0.01em',
    normal: '0',
    wide: '0.08em'
  };
  return values[bucket];
}

export function weightValue(bucket) {
  const values = {
    500: 500,
    600: 600,
    700: 700,
    800: 800
  };
  return values[bucket];
}
