#!/usr/bin/env bun

import type { PackInfo } from '../infrastructure/pack-registry';
import { checkRecipePackIdCollision } from '../infrastructure/recipe-validator';

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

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

const result = checkRecipePackIdCollision('foo-bar', [makePack('foo-bar')]);

assert(!result.valid, 'expected collision to fail');
assert(result.errors.some((error) => error.message.includes('recipe-pack-id-collision')), 'expected collision-specific error code');

console.log('Recipe Pack Id Collision Test: passed');
