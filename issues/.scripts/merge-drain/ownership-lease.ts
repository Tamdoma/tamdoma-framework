import { mergerOwnershipLossReason, workspaceOwnsMerger, type MergerOwnershipVerdict } from '../issue-master-liveness';
import type { LaneStopReason } from './herdr-boundaries';
import { idleWorkspaceMergerTabs } from './herdr-boundaries';
import { retryHerdr } from './herdr-retry';
import type { DrainExecutionRequest, MergeDrainEffects } from './merger-selection';

function ownershipLostReason(ownership: MergerOwnershipVerdict, workspaceId: string): LaneStopReason {
  return {
    kind: 'ownership-lost',
    workspaceId,
    ownerWorkspaceId: ownership.kind === 'owner' ? ownership.workspaceId : null,
    reason: mergerOwnershipLossReason(ownership)
  };
}

async function retireLocalMergers(effects: MergeDrainEffects): Promise<void> {
  const snapshot = await retryHerdr(() => effects.connector.snapshot(), effects);
  const tabs = idleWorkspaceMergerTabs(snapshot, effects.controlRoot, effects.connector.workspaceId);
  for (const tab of tabs) await retryHerdr(() => effects.connector.closeTab(tab.tabId), effects);
}

export async function resolveOwnershipLoss(effects: MergeDrainEffects): Promise<LaneStopReason | null> {
  const ownership = await retryHerdr(() => effects.mergerOwnership(), effects);
  if (workspaceOwnsMerger(ownership, effects.connector.workspaceId)) return null;
  await retireLocalMergers(effects);
  return ownershipLostReason(ownership, effects.connector.workspaceId);
}

export interface InitialOwnershipLoss {
  readonly reason: LaneStopReason;
  readonly unattempted: readonly string[];
}

export async function resolveInitialOwnershipLoss(
  request: Pick<DrainExecutionRequest, 'releaseId' | 'startedAt'>,
  effects: MergeDrainEffects
): Promise<InitialOwnershipLoss | null> {
  const reason = await resolveOwnershipLoss(effects);
  if (reason === null) return null;
  const snapshot = effects.discover(request.releaseId, request.startedAt);
  const unattempted = snapshot.entries.map((entry) => entry.target.identity);
  effects.narrate({ event: 'frozen-manifest', releaseId: request.releaseId, identities: unattempted });
  return { reason, unattempted };
}
