#!/usr/bin/env bun

import { readConfig, resolveControlRoot } from '../../lifecycle';
import type { LaunchOwnerBinding } from '../../pair-orchestrator';
import { observeSessionRegistryVerdict } from '../session-registry-process';
import { runLoop } from './watchdog-loop-api';

export function parseWatchdogOwnershipMode(argv: readonly string[]): 'operator-shell-owned' | 'session-owned' {
  const allowed = new Set(['--once', '--session-owner', '--operator-shell-owner']);
  const unexpected = argv.filter((value) => !allowed.has(value));
  const sessionCount = argv.filter((value) => value === '--session-owner').length;
  const operatorCount = argv.filter((value) => value === '--operator-shell-owner').length;
  if (unexpected.length > 0 || sessionCount > 1 || operatorCount > 1 || (sessionCount === 1 && operatorCount === 1)) {
    throw new Error(
      `Expected [--once] with at most one of --session-owner or --operator-shell-owner: ${JSON.stringify(argv)}`
    );
  }
  return sessionCount === 1 ? 'session-owned' : 'operator-shell-owned';
}

export function selectedWatchdogSessionOwner(
  controlRoot: string,
  workspaceId: string,
  paneId: string
): LaunchOwnerBinding {
  const verdict = observeSessionRegistryVerdict(controlRoot, { workspaceId, paneId });
  if (verdict.kind !== 'selected') {
    throw new Error(
      `Issue-master watchdog could not resolve session ownership: ${JSON.stringify({ controlRoot, workspaceId, paneId, verdict })}`
    );
  }
  return { kind: 'session-owned', sessionId: verdict.declaration.sessionId };
}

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
  const paneId = (process.env.HERDR_PANE_ID ?? '').trim();
  if (paneId.length === 0)
    throw new Error('Issue-master watchdog requires HERDR_PANE_ID; launch it from inside a Herdr pane');
  const argv = process.argv.slice(2);
  const mode = parseWatchdogOwnershipMode(argv);
  const launchOwner =
    mode === 'session-owned'
      ? selectedWatchdogSessionOwner(controlRoot, workspaceId, paneId)
      : { kind: 'operator-shell-owned' as const };
  await runLoop({ controlRoot, workspaceId, paneId, launchOwner }, argv.includes('--once'));
}
