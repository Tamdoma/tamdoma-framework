#!/usr/bin/env bun

import { quarantineRunDirectory, readHandoff, runContentQuality, type ContentQualityHandoff } from './content-quality-core';
import { UnmappableFinding } from '../../_shared/scripts/gate-repairs';
import { ValidatorHalt } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';

let handoff: ContentQualityHandoff | null = null;

try {
  handoff = readHandoff(Bun.argv[2]);
  const run = runContentQuality(handoff);
  console.log(`DONE ${run.status} ${run.report_md_path}`);
  process.exit(run.status === 'pass' ? 0 : 1);
} catch (error) {
  if (error instanceof UnmappableFinding) {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }
  if (error instanceof ValidatorHalt) {
    if (handoff) {
      const quarantine = quarantineRunDirectory(handoff);
      if (quarantine.status === 'quarantined') process.stderr.write(`QUARANTINED: ${quarantine.path}\n`);
    }
    process.stderr.write(`${error.code}: ${error.message}\n`);
    process.exit(2);
  }
  throw error;
}
