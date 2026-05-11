import { resolveCheckpointGate } from '../../../hooks/infrastructure/hook-state';
import { writeHaltReasons } from '../../../workspaces/seo/satellite-network/scripts/pbn-ledger';

export async function rejectPbnGate(networkId: string, siteIds: string[], reason: string): Promise<void> {
  await writeHaltReasons(networkId, siteIds, reason);
  resolveCheckpointGate({ action: siteIds.length === 0 ? 'stop' : 'approve' });
}

if (require.main === module) {
  const [, , networkId, reason, ...siteIds] = process.argv;
  if (!networkId) throw new Error('MISSING_INPUT: network_id');
  if (!reason) throw new Error('MISSING_INPUT: reason');
  rejectPbnGate(networkId, siteIds, reason).then(() => {
    process.stdout.write('DONE\n');
  });
}
