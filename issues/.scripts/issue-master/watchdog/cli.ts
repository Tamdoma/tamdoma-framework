#!/usr/bin/env bun

import { readConfig, resolveControlRoot } from '../../lifecycle';
import { runLoop } from './watchdog-loop-api';

export async function main(): Promise<void> {
  if (process.argv.includes('--self-test')) {
    const { runSelfTest } = await import('./watchdog-self-test');
    await runSelfTest();
    return;
  }
  const workspaceId = (process.env.HERDR_WORKSPACE_ID ?? '').trim();
  if (workspaceId.length === 0)
    throw new Error('Issue-master watchdog requires HERDR_WORKSPACE_ID; launch it from inside a Herdr pane');
  const execRoot = process.cwd();
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  await runLoop({ controlRoot, workspaceId }, process.argv.includes('--once'));
}
