import { describe, expect, test } from 'bun:test';
import { buildSteps } from './run-fixture-network';

// Spine stage registration (design chain-spine table): five homepage chain
// steps in the satellite fixture spine. Red until run-fixture-network.ts
// carries them.
describe('homepage chain spine steps', () => {
  const expected: Array<{ name: string; kind: string; mode: string }> = [
    { name: 'chain-per-site-display-copy', kind: 'model', mode: 'recorded' },
    { name: 'chain-network-design-plan', kind: 'model', mode: 'recorded' },
    { name: 'chain-per-site-homepage-design', kind: 'model', mode: 'recorded' },
    { name: 'chain-per-site-homepage-render', kind: 'script', mode: 'real' },
    { name: 'chain-network-variety-review', kind: 'model', mode: 'recorded' },
  ];

  test('buildSteps registers the five chain steps in order with the spine kinds', () => {
    const names = buildSteps().map((step) => step.name);
    const indexes = expected.map((row) => names.indexOf(row.name));
    for (const row of expected) {
      expect(names).toContain(row.name);
    }
    expect(indexes).toEqual([...indexes].sort((a, b) => a - b));
    for (const [i, row] of expected.entries()) {
      const step = buildSteps()[indexes[i] as number];
      expect(step.kind).toBe(row.kind);
      expect(step.run.mode).toBe(row.mode);
    }
  });
});
