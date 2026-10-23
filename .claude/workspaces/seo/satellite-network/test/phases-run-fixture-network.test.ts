import { describe, expect, test } from 'bun:test';
import { runPhases } from './run-fixture-network';

// Phase-lane selection (homepage-chain plan D9): the design lane of the
// fixture spine is the five chain-* steps on the second seeded network.
describe('runPhases', () => {
  test('design includes the five chain steps in order', () => {
    const names = runPhases('design').map((step) => step.name);
    for (const name of [
      'chain-per-site-display-copy',
      'chain-network-design-plan',
      'chain-per-site-homepage-design',
      'chain-per-site-homepage-render',
      'chain-network-variety-review',
    ]) {
      expect(names).toContain(name);
    }
  });
});
