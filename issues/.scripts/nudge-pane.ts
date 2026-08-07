#!/usr/bin/env bun

import { runCli } from './nudge/pane-runner';

if (require.main === module) {
  void runCli(async (): Promise<void> => (await import('./nudge/pane-self-test')).runSelfTest()).then((exitCode) => {
    process.exitCode = exitCode;
  });
}
