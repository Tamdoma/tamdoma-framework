import { describe, expect, test } from 'bun:test';
import { runPhases } from './run-fixture-network';

// Phase-lane selection (renderer-package-cutover): the design lane of the
// fixture spine is the six chain-* steps on the second seeded network,
// with the site-design + design-check pair, the new site-render stage,
// and variety-review last.
describe('runPhases', () => {
  test('design includes the six chain steps in order', () => {
    const names = runPhases('design').map((step) => step.name);
    expect(names).toEqual([
      'chain-per-site-display-copy',
      'chain-network-design-plan',
      'chain-per-site-site-design',
      'chain-per-site-design-check',
      'chain-per-site-site-render',
      'chain-network-variety-review',
    ]);
  });
});
