#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { parseUserRenderer } from '../../issue-master-context-statusline';
import { POLL_MS } from '../../issue-master-liveness';
import type { WatchdogScope } from './watchdog-contract';
import { acquireLock, defaultDependencies, releaseLock } from './watchdog-infrastructure';
import { pollWatchdogOnce } from './poll-cycle-runtime';

export async function runLoop(scope: WatchdogScope, once: boolean): Promise<void> {
  const home = process.env.HOME ?? process.env.USERPROFILE;
  if (home === undefined || home.trim().length === 0)
    throw new Error('Issue-master watchdog requires HOME or USERPROFILE to validate the user statusline renderer');
  parseUserRenderer(fs.readFileSync(path.join(home, '.claude', 'settings.json'), 'utf8'));
  const dependencies = defaultDependencies();
  const lock = acquireLock(scope);
  let running = true;
  try {
    while (running) {
      await pollWatchdogOnce(scope, dependencies);
      running = !once;
      if (running) await dependencies.sleep(POLL_MS);
    }
  } finally {
    releaseLock(lock);
  }
}
