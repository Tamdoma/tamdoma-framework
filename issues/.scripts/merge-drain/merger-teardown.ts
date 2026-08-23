import { MERGER_EXIT_COMMAND, mergerTab } from './herdr-boundaries';
import { retryHerdr } from './herdr-retry';
import type { MergeDrainEffects } from './merger-selection';

export type MergerTeardownResult = 'idle' | 'deferred';

// The on-demand steady state: no merge staged or in flight means no merger host. Only a settled
// agent is exited (a working or blocked merger is a pass in flight — defer); the exit command ends
// the host process while the MERGER tab keeps its pane and shell. Deregistration is awaited so a
// reported 'idle' is an observed absence, not a submitted command.
export async function teardownIdleMergerHost(
  controlRoot: string,
  effects: MergeDrainEffects,
  timeoutMs: number
): Promise<MergerTeardownResult> {
  const connector = effects.connector;
  const snapshot = await retryHerdr(() => connector.snapshot(), effects);
  const tab = mergerTab(snapshot, connector.workspaceId, controlRoot);
  if (tab === null) return 'idle';
  const agents = snapshot.agents.filter((agent) => agent.tabId === tab.tabId);
  if (agents.length === 0) return 'idle';
  if (agents.length > 1 || (agents[0].status !== 'idle' && agents[0].status !== 'done')) return 'deferred';
  await retryHerdr(() => connector.prompt(agents[0].paneId, MERGER_EXIT_COMMAND, timeoutMs), effects);
  const deadline = effects.now() + timeoutMs;
  while (true) {
    const current = await retryHerdr(() => connector.snapshot(), effects);
    if (!current.agents.some((agent) => agent.tabId === tab.tabId)) return 'idle';
    if (effects.now() >= deadline) return 'deferred';
    await effects.sleep(Math.min(500, Math.max(1, deadline - effects.now())));
  }
}
