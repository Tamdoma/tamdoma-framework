#!/usr/bin/env bun
/**
 * release-session-lease.ts - unauthenticated release of the checkout's
 * session lease. Any caller may run it; taking the lease lock, deleting the
 * lease file, and printing the previous owner is the whole release. Runs of
 * admission or progression against the freed lease then serialize on the
 * same lock.
 *
 *   release-session-lease.ts
 *
 * Exit 0 after the delete, whether a lease was held or not; exit 2 on
 * unexpected args.
 */

import * as fs from 'fs';
import { leasePath, readLeaseFile, withLeaseLock } from '../../hooks/infrastructure/session-lease';

const USAGE = 'usage: release-session-lease.ts';

function main(): void {
  if (process.argv.length > 2) {
    process.stderr.write(USAGE + '\n');
    process.exit(2);
  }

  const previous = withLeaseLock(null, () => {
    const lease = readLeaseFile();
    if (fs.existsSync(leasePath())) {
      fs.unlinkSync(leasePath());
    }
    return lease;
  });

  if (previous === null) {
    process.stdout.write('No session lease held\n');
  } else {
    process.stdout.write(
      `Released session lease held by ${previous.session_id} (last seen ${new Date(previous.last_seen).toISOString()})\n`
    );
  }
  process.exit(0);
}

if (import.meta.main) {
  main();
}
