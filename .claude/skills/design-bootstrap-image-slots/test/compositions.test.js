import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { renderRoundelIconOnly } from '../../../shared/logo-templates/_lib/compositions/roundel-icon-only.mjs';
import { renderRoundelWithMonogram } from '../../../shared/logo-templates/_lib/compositions/roundel-with-monogram.mjs';
import { renderWordmarkInline } from '../../../shared/logo-templates/_lib/compositions/wordmark-inline.mjs';
import { renderWordmarkStacked } from '../../../shared/logo-templates/_lib/compositions/wordmark-stacked.mjs';

const model = {
  name: 'Acme',
  tagline: 'LOCAL SERVICE',
  monogram: 'A',
  radius: 10,
  weight: 700,
  letterSpacing: '0.08em',
  colors: {
    primary: '#123456',
    secondary: '#345678',
    accent: '#abcdef',
    surface: '#ffffff'
  }
};

function assertPortableSvg(svg) {
  assert.match(svg, /^<svg /);
  assert.doesNotMatch(svg, /<script/i);
  assert.doesNotMatch(svg, /\s(?:href|xlink:href)=["']https?:/i);
  assert.doesNotMatch(svg, /@font-face/i);
  assert.doesNotMatch(svg, /data:image\//i);
}

test('composition variants emit portable deterministic SVG', () => {
  const svgs = [
    renderWordmarkStacked(model),
    renderWordmarkInline(model),
    renderRoundelWithMonogram(model),
    renderRoundelIconOnly(model)
  ];

  for (const svg of svgs) {
    assertPortableSvg(svg);
  }

  assert.notEqual(svgs[0], svgs[1]);
  assert.equal(renderWordmarkStacked(model), renderWordmarkStacked(model));
});
