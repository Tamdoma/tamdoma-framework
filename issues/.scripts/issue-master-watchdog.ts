#!/usr/bin/env bun

import { main } from './issue-master/watchdog/cli';
export { pollWatchdogOnce } from './issue-master/watchdog/poll-cycle-api';

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
