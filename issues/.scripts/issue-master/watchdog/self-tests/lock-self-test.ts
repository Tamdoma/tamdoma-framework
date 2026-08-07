import { acquireLock, releaseLock } from '../watchdog-infrastructure';
import { assert } from '../watchdog-contract';
import type { WatchdogSelfTestContext } from './self-test-context';

export function runWatchdogLockSelfTests(context: WatchdogSelfTestContext): void {
  const fixture = context.createLockFixture({
    existingOwnerRaw: null,
    processStartedAtByPid: new Map([[process.pid, 'self-started']])
  });
  const handle = acquireLock(context.scope, fixture.dependencies);
  assert(handle.directory.includes('watchdog.lock'), 'expected watchdog lock');
  releaseLock(handle, fixture.dependencies);
}
