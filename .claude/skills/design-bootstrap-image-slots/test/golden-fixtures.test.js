import { test } from 'node:test';

import { renderWordmarkStacked } from '../../../shared/logo-templates/_lib/compositions/wordmark-stacked.mjs';
import { assertGoldenText } from './helpers/golden-file.mjs';
import { loadTextFixture } from './helpers/fixture-loader.mjs';

const fixtureRoot = '.claude/skills/design-bootstrap-image-slots/test/golden-fixtures';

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

test('golden fixture loader compares deterministic composition output', async () => {
  const expected = await loadTextFixture(fixtureRoot, 'wordmark-stacked.svg');
  assertGoldenText(renderWordmarkStacked(model), expected.trimEnd());
});
