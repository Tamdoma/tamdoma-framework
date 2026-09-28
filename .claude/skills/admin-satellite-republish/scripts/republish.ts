import { appendPhaseLog, readNetworkLedger, writeSiteState } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

export async function republishSite(networkId: string, siteId: string, nowIso = new Date().toISOString()): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  const site = ledger.sites.find((entry) => entry.site_id === siteId);
  if (!site) throw new Error(`HALT: SATELLITE_SITE_NOT_FOUND: [${siteId}]`);
  if (ledger._schema_version === '0.3.0') {
    throw new Error(`HALT: SATELLITE_REPUBLISH_REFUSED: frozen ledger_version=0.3.0 network_id=${networkId} site_id=${siteId}`);
  }
  if (site.current_state !== 'live') {
    throw new Error(`HALT: SATELLITE_REPUBLISH_REFUSED: [${site.current_state} -> built] network_id=${networkId} site_id=${siteId}`);
  }
  await writeSiteState(networkId, siteId, 'built', nowIso);
  await appendPhaseLog(networkId, {
    phase: 'republish',
    site_id: siteId,
    started_at: nowIso,
    completed_at: nowIso,
    status: 'completed',
    input_hash: 'republish',
    output_hash: '',
    deliverables: [],
    error: null,
    event_type: 'republish'
  });
}

if (require.main === module) {
  const [, , networkId, siteId, confirm] = process.argv;
  if (!networkId) throw new Error('MISSING_INPUT: network_id');
  if (!siteId) throw new Error('MISSING_INPUT: site_id');
  if (confirm !== '--confirm') throw new Error('MISSING_CONFIRM: --confirm');
  republishSite(networkId, siteId).then(() => {
    process.stdout.write(`republished ${siteId} -> built\n`);
  });
}
