import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { centerOf, insetBox, viewBox } from '../../../shared/logo-templates/_lib/alignment.mjs';
import { circle, polygon, roundedRect } from '../../../shared/logo-templates/_lib/geometric-primitives.mjs';
import { escapeText, svgDocument, tag } from '../../../shared/logo-templates/_lib/svg-string-builder.mjs';
import { letterSpacingValue, textNode, weightValue } from '../../../shared/logo-templates/_lib/text-rendering.mjs';

test('svg string builder escapes text and attributes deterministically', () => {
  assert.equal(escapeText('A&B <C> "D"'), 'A&amp;B &lt;C&gt; &quot;D&quot;');
  assert.equal(tag('g', { id: 'x&y' }, ['body']), '<g id="x&amp;y">body</g>');
  assert.equal(svgDocument({ viewBox: '0 0 1 1' }, []), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>');
});

test('geometric primitives emit stable SVG fragments', () => {
  assert.equal(roundedRect(1, 2, 3, 4, 5, { fill: '#fff' }), '<rect x="1" y="2" width="3" height="4" rx="5" ry="5" fill="#fff"/>');
  assert.equal(circle(5, 6, 7, { fill: '#000' }), '<circle cx="5" cy="6" r="7" fill="#000"/>');
  assert.equal(polygon([[0, 0], [1, 1]], { fill: 'red' }), '<polygon points="0,0 1,1" fill="red"/>');
});

test('text and alignment helpers expose pinned values', () => {
  assert.equal(viewBox(10, 20), '0 0 10 20');
  assert.deepEqual(centerOf(10, 20), { x: 5, y: 10 });
  assert.deepEqual(insetBox(10, 20, 2), { x: 2, y: 2, width: 6, height: 16 });
  assert.equal(letterSpacingValue('wide'), '0.08em');
  assert.equal(weightValue(700), 700);
  assert.equal(textNode('Acme', { x: 1, y: 2 }), '<text font-family="Arial, Helvetica, sans-serif" x="1" y="2">Acme</text>');
});
