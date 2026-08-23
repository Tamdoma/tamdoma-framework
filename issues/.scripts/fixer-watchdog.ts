#!/usr/bin/env bun

import { runCli } from './fixer/host';

if (require.main === module) {
  void runCli(async (): Promise<void> => (await import('./fixer/self-tests/fixer-self-test')).runSelfTest()).then(
    (exitCode) => {
      process.exitCode = exitCode;
    }
  );
}
