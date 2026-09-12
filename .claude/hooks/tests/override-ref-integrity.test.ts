
import { expect, test } from 'bun:test';
import type { PackInfo } from '../infrastructure/pack-registry';
import { checkOverrideRefIntegrity } from '../infrastructure/override-validator';

const pack: PackInfo = {
  id: 'fixture-pack',
  version: '1.0.0',
  description: 'Synthetic override integrity fixture',
  directoryPath: '.claude/browser-packs/fixture-pack',
  manifestPath: '.claude/browser-packs/fixture-pack/pack.yaml',
  docPath: '.claude/browser-packs/fixture-pack/pack.md',
  manifest: {
    id: 'fixture-pack',
    version: '1.0.0',
    description: 'Synthetic override integrity fixture',
    inputs: [],
    ops: [{ op: 'snapshot' }],
    outputs: [],
  },
};

test('unresolved override target fails with the stable error code', () => {
  const result = checkOverrideRefIntegrity({ pack_id: 'missing-pack' }, [pack]);

  expect(!result.valid, 'expected unresolved target to fail').toBeTruthy();
  expect(result.errors.some((error) => error.message.includes('override-unresolved-target')), 'expected unresolved-target error code').toBeTruthy();
});
