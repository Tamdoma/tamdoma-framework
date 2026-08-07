#!/usr/bin/env bun

import { createNodeEffects } from './nudge/profile-installer';
import { runCli } from './nudge/profile-installer-runtime';

if (require.main === module) {
  void runCli(process.argv.slice(2), createNodeEffects(), process.cwd(), async (): Promise<void> =>
    (await import('./nudge/profile-installer-self-test')).runSelfTest()
  ).then((exitCode) => {
    process.exitCode = exitCode;
  });
}
