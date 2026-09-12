
import { expect, test } from 'bun:test';
import type { PackInfo } from '../infrastructure/pack-registry';
import { checkRecipePackIdCollision } from '../infrastructure/recipe-validator';

function makePack(id: string): PackInfo {
  return {
    id,
    version: '1.0.0',
    description: 'Synthetic collision fixture',
    directoryPath: `.claude/browser-packs/${id}`,
    manifestPath: `.claude/browser-packs/${id}/pack.yaml`,
    docPath: `.claude/browser-packs/${id}/pack.md`,
    manifest: {
      id,
      version: '1.0.0',
      description: 'Synthetic collision fixture',
      inputs: [],
      ops: [{ op: 'snapshot' }],
      outputs: [],
    },
  };
}

test('duplicate recipe pack id fails with the stable error code', () => {
  const result = checkRecipePackIdCollision('foo-bar', [makePack('foo-bar')]);

  expect(!result.valid, 'expected collision to fail').toBeTruthy();
  expect(result.errors.some((error) => error.message.includes('recipe-pack-id-collision')), 'expected collision-specific error code').toBeTruthy();
});
