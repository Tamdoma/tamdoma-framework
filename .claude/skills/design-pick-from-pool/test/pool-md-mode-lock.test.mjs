import { poolMdModeLock } from './cases.mjs';

export async function run() {
  await poolMdModeLock();
}
