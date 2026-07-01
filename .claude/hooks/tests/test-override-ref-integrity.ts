#!/usr/bin/env bun

import type { PackInfo } from '../infrastructure/pack-registry';
import { checkOverrideRefIntegrity } from '../infrastructure/override-validator';
import { assert } from './harness/asserts';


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

const result = checkOverrideRefIntegrity({ pack_id: 'missing-pack' }, [pack]);

assert(!result.valid, 'expected unresolved target to fail');
assert(result.errors.some((error) => error.message.includes('override-unresolved-target')), 'expected unresolved-target error code');

console.log('Override Ref Integrity Test: passed');
