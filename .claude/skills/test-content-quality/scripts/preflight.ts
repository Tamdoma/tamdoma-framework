#!/usr/bin/env bun

import { readHandoff, resolveContentRoot } from './content-quality-core';
import { ValidatorHalt } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';

try {
  const handoff = readHandoff(Bun.argv[2]);
  resolveContentRoot(handoff);
  console.log('PASS content-quality preflight');
} catch (error) {
  if (error instanceof ValidatorHalt) {
    process.stderr.write(`${error.code}: ${error.message}\n`);
    process.exit(2);
  }
  throw error;
}
