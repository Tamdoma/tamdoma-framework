import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

export function satelliteConfigFixture(overrides?: {
  network_id?: string;
  network_concurrency_cap?: number;
  audit_evidence_ttl_days?: number;
  sites?: SatelliteNetworkConfig['sites'];
}): SatelliteNetworkConfig {
  const examplePath = join(
    import.meta.dir,
    '../../../workspaces/seo/satellite-network/examples/satellite-network-config.example.json'
  );
  const config = JSON.parse(readFileSync(examplePath, 'utf8')) as SatelliteNetworkConfig;
  if (overrides?.network_id !== undefined) config.network_id = overrides.network_id;
  if (overrides?.network_concurrency_cap !== undefined) {
    config.network_concurrency_cap = overrides.network_concurrency_cap;
  }
  if (overrides?.audit_evidence_ttl_days !== undefined) {
    config.strategy.audit_evidence_ttl_days = overrides.audit_evidence_ttl_days;
  }
  if (overrides?.sites !== undefined) config.sites = overrides.sites;
  return config;
}
