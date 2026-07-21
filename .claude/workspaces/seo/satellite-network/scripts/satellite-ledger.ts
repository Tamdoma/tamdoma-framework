import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { stableJsonForHash } from '../../../../hooks/infrastructure/hash-canonical';
import { rootSpecDir } from '../../../../hooks/infrastructure/paths';

export interface PhaseLogEntry {
  phase: string;
  site_id: string | null;
  started_at: string;
  completed_at: string | null;
  status: 'started' | 'completed' | 'failed' | 'skipped';
  input_hash: string;
  output_hash: string;
  deliverables: string[];
  error: string | null;
  event_type?: string;
}

export interface SiteLedger {
  site_id: string;
  current_state: string;
  halt_reason?: string;
  handed_off?: boolean;
  [key: string]: string | number | boolean | null | object | undefined;
}

export interface NetworkLedger {
  network_id: string;
  current_state: string;
  gate_opened_at?: string;
  sites: SiteLedger[];
  phase_log: PhaseLogEntry[];
  [key: string]: string | number | boolean | null | object | undefined;
}

export interface DeployReadiness {
  overall_status: 'pass' | 'blocked' | 'fail' | 'skipped';
  network_audit_completed_at: string;
  halt_code?: string;
  [key: string]: string | number | boolean | null | object | undefined;
}

export interface SatelliteNetworkConfig {
  network_id: string;
  strategy: {
    audit_evidence_ttl_days: number;
    [key: string]: string | number | boolean | null | object;
  };
  sites: Array<{
    site_id: string;
    target_city: string;
  }>;
  network_concurrency_cap?: number;
  [key: string]: string | number | boolean | null | object | undefined;
}

function networkRoot(networkId: string): string {
  return join(rootSpecDir(), 'workspaces', 'seo', 'deliverables', 'seo', 'satellite-network', networkId);
}

async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, 'utf8')) as T;
}

async function writeJson(path: string, value: object): Promise<void> {
  await writeFile(path, stableJsonForHash(value as never), 'utf8');
}

function ledgerPath(networkId: string): string {
  return join(networkRoot(networkId), 'ledger.json');
}

export async function readNetworkLedger(networkId: string): Promise<NetworkLedger> {
  return readJson<NetworkLedger>(ledgerPath(networkId));
}

export async function readDeployReadiness(networkId: string): Promise<DeployReadiness> {
  return readJson<DeployReadiness>(join(networkRoot(networkId), '09-network', 'network-deploy-readiness.json'));
}

export async function readSatelliteConfig(networkId: string): Promise<SatelliteNetworkConfig> {
  return readJson<SatelliteNetworkConfig>(join(networkRoot(networkId), 'satellite-network-config.json'));
}

export async function writeGateOpenedAt(networkId: string, ts: string): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  if (!ledger.gate_opened_at) ledger.gate_opened_at = ts;
  await writeJson(ledgerPath(networkId), ledger);
}

export async function writeNetworkState(networkId: string, state: string): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  ledger.current_state = state;
  await writeJson(ledgerPath(networkId), ledger);
}

export async function writeHaltReason(networkId: string, siteId: string, reason: string): Promise<void> {
  await writeHaltReasons(networkId, [siteId], reason);
}

export async function writeHaltReasons(networkId: string, siteIds: string[], reason: string): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  const halted = new Set(siteIds);
  ledger.sites = ledger.sites.map((site) => halted.has(site.site_id)
    ? { ...site, current_state: 'halted', halt_reason: reason }
    : site);
  await writeJson(ledgerPath(networkId), ledger);
}

export async function writeHandoffState(networkId: string, siteId: string): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  ledger.sites = ledger.sites.map((site) => site.site_id === siteId
    ? { ...site, current_state: 'handed_off', handed_off: true }
    : site);
  await writeJson(ledgerPath(networkId), ledger);
}

export async function appendPhaseLog(networkId: string, entry: PhaseLogEntry): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  ledger.phase_log = [...ledger.phase_log, entry];
  await writeJson(ledgerPath(networkId), ledger);
}

export async function readLatestLedgerPhaseHash(networkId: string, siteId: string, phase: string): Promise<string | null> {
  const ledger = await readNetworkLedger(networkId);
  const matches = ledger.phase_log
    .filter((entry) => entry.site_id === siteId && entry.phase === phase && entry.status === 'completed')
    .map((entry) => entry.input_hash);
  return matches.length === 0 ? null : matches[matches.length - 1];
}

export async function readLedgerPhaseHashes(networkId: string, siteId: string, phase: string): Promise<string[]> {
  const latestHash = await readLatestLedgerPhaseHash(networkId, siteId, phase);
  return latestHash === null ? [] : [latestHash];
}
