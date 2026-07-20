import { getCheckpointGate, resolveCheckpointGate } from '../../../hooks/infrastructure/hook-state';
import { readDeployReadiness, readSatelliteConfig, writeGateOpenedAt, writeNetworkState } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

export async function approveSatelliteGate(networkId: string, nowIso = new Date().toISOString()): Promise<void> {
  const readiness = await readDeployReadiness(networkId);
  if (readiness.overall_status !== 'pass') {
    throw new Error(`SATELLITE_APPROVAL_BLOCKED: expected overall_status pass, got ${readiness.overall_status}`);
  }

  const config = await readSatelliteConfig(networkId);
  const completedAt = Date.parse(readiness.network_audit_completed_at);
  const now = Date.parse(nowIso);
  const ttlMs = config.strategy.audit_evidence_ttl_days * 24 * 60 * 60 * 1000;
  if (now - completedAt > ttlMs) {
    throw new Error(`SATELLITE_APPROVAL_STALE_AUDIT: network_id=${networkId} completed_at=${readiness.network_audit_completed_at} ttl_days=${config.strategy.audit_evidence_ttl_days}`);
  }

  const gate = getCheckpointGate();
  if (!gate || gate.phase !== 'network-human-gate') {
    throw new Error(`SATELLITE_APPROVAL_GATE_MISSING: network_id=${networkId}`);
  }

  await writeGateOpenedAt(networkId, nowIso);
  resolveCheckpointGate({ action: 'approve' });
  await writeNetworkState(networkId, 'approved');
}

if (require.main === module) {
  const networkId = process.argv[2];
  if (!networkId) throw new Error('MISSING_INPUT: network_id');
  approveSatelliteGate(networkId).then(() => {
    process.stdout.write('DONE\n');
  });
}
