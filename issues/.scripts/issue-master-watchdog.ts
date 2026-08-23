#!/usr/bin/env bun

import { main } from './issue-master/watchdog/cli';
import { WatchdogLockRefusalError } from './issue-master/watchdog/infrastructure/lock-delivery';
export { pollWatchdogOnce } from './issue-master/watchdog/poll-cycle-api';

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  // A refused duplicate launch is success evidence against a live owner, not a failure.
  process.exit(error instanceof WatchdogLockRefusalError ? 0 : 1);
});
