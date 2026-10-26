import { describe, expect, test } from 'bun:test';
import { runPhases } from './run-fixture-network';

// Phase-lane selection (site-design-contract): the design lane of the
// fixture spine is the five chain-* steps on the second seeded network,
// with the site-design + design-check pair in place of the homepage-only
// design and render stages.
describe('runPhases', () => {
  test('design includes the five chain steps in order', () => {
    const names = runPhases('design').map((step) => step.name);
    expect(names).toEqual([
      'chain-per-site-display-copy',
      'chain-network-design-plan',
      'chain-per-site-site-design',
      'chain-per-site-design-check',
      'chain-network-variety-review',
    ]);
  });
});
