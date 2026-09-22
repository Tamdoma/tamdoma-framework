import { readFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { stableJsonForHash } from '../../../../hooks/infrastructure/hash-canonical';
import { networkConfigPath, networkDeployReadinessPath, networkLedgerPath } from '../lib/network-paths';
import { canTransitionSiteState, type SiteState } from '../lib/site-state';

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

export interface SiteLedgerDomain {
  mode: 'new' | 'existing' | 'deferred';
  name: string;
  status: 'planned' | 'purchased' | 'configured' | 'deferred';
}

export interface SiteLedger {
  site_id: string;
  current_state: string;
  domain: SiteLedgerDomain | null;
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
  _schema_version: string;
  network_id: string;
  client: {
    industry: string;
  };
  geography: {
    region: string;
    country: string;
  };
  picker_seed?: string;
  strategy: {
    audit_evidence_ttl_days: number;
    [key: string]: string | number | boolean | null | object;
  };
  sites: Array<{
    site_id: string;
    site_type: string;
    target_city: string;
  }>;
  network_concurrency_cap?: number;
  [key: string]: string | number | boolean | null | object | undefined;
}

async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, 'utf8')) as T;
}

async function writeJson(path: string, value: object): Promise<void> {
  await writeFile(path, stableJsonForHash(value as never), 'utf8');
}

export async function readNetworkLedger(networkId: string): Promise<NetworkLedger> {
  return readJson<NetworkLedger>(networkLedgerPath(networkId));
}

export async function readDeployReadiness(networkId: string): Promise<DeployReadiness> {
  return readJson<DeployReadiness>(networkDeployReadinessPath(networkId));
}

type SatelliteConfigValidator = ((data: unknown) => boolean) & { errors?: { instancePath: string; message?: string }[] | null };

let satelliteConfigValidate: SatelliteConfigValidator | null = null;

function satelliteConfigValidator(): SatelliteConfigValidator {
  if (!satelliteConfigValidate) {
    const schemaPath = fileURLToPath(new URL('../schemas/satellite-network-config.schema.json', import.meta.url));
    const schema = JSON.parse(readFileSync(schemaPath, 'utf8')) as object;
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    satelliteConfigValidate = ajv.compile(schema) as SatelliteConfigValidator;
  }
  return satelliteConfigValidate;
}

export async function readSatelliteConfig(networkId: string): Promise<SatelliteNetworkConfig> {
  const configPath = networkConfigPath(networkId);
  const parsed = await readJson<SatelliteNetworkConfig>(configPath);
  const validate = satelliteConfigValidator();
  if (!validate(parsed)) {
    const firstError = validate.errors?.[0];
    const stamped = typeof parsed?._schema_version === 'string' ? parsed._schema_version : '<missing>';
    const failingPath = firstError?.instancePath || '(root)';
    const message = firstError?.message ?? 'unknown schema violation';
    throw new Error(
      'HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: ' + configPath + ': _schema_version=' + stamped + ': first failing path ' + failingPath + ': ' + message
    );
  }
  return parsed;
}

export async function writeGateOpenedAt(networkId: string, ts: string): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  if (!ledger.gate_opened_at) ledger.gate_opened_at = ts;
  await writeJson(networkLedgerPath(networkId), ledger);
}

export async function writeNetworkState(networkId: string, state: string): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  ledger.current_state = state;
  await writeJson(networkLedgerPath(networkId), ledger);
}

export async function writeHaltReason(networkId: string, siteId: string, reason: string): Promise<void> {
  await writeHaltReasons(networkId, [siteId], reason);
}

export async function writeSiteState(networkId: string, siteId: string, state: SiteState, nowIso = new Date().toISOString()): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  const site = ledger.sites.find((entry) => entry.site_id === siteId);
  if (!site) throw new Error(`HALT: SATELLITE_SITE_NOT_FOUND: [${siteId}]`);
  if (site.current_state === state) return;
  if (!canTransitionSiteState(site.current_state, state)) {
    throw new Error(`HALT: SATELLITE_ILLEGAL_SITE_TRANSITION: [${site.current_state} -> ${state}] network_id=${networkId} site_id=${siteId}`);
  }
  site.current_state = state;
  site.last_updated_at = nowIso;
  ledger.updated_at = nowIso;
  await writeJson(networkLedgerPath(networkId), ledger);
}

export interface SiteDomainRecord {
  mode: 'new' | 'existing' | 'deferred';
  name: string;
  status: 'planned' | 'purchased' | 'configured' | 'deferred';
}

export async function writeSiteDomain(networkId: string, siteId: string, domain: SiteDomainRecord, nowIso = new Date().toISOString()): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  const site = ledger.sites.find((entry) => entry.site_id === siteId);
  if (!site) throw new Error('HALT: SATELLITE_SITE_NOT_FOUND: [' + siteId + ']');
  site.domain = domain;
  site.last_updated_at = nowIso;
  ledger.updated_at = nowIso;
  await writeJson(networkLedgerPath(networkId), ledger);
}

export async function writeHaltReasons(networkId: string, siteIds: string[], reason: string): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  const halted = new Set(siteIds);
  for (const siteId of siteIds) {
    const site = ledger.sites.find((entry) => entry.site_id === siteId);
    if (!site) throw new Error(`HALT: SATELLITE_SITE_NOT_FOUND: [${siteId}]`);
    if (site.current_state !== 'halted' && !canTransitionSiteState(site.current_state, 'halted')) {
      throw new Error(`HALT: SATELLITE_ILLEGAL_SITE_TRANSITION: [${site.current_state} -> halted] network_id=${networkId} site_id=${siteId}`);
    }
  }
  ledger.sites = ledger.sites.map((site) => halted.has(site.site_id)
    ? { ...site, current_state: 'halted', halt_reason: reason }
    : site);
  await writeJson(networkLedgerPath(networkId), ledger);
}

export async function writeHandoffState(networkId: string, siteId: string): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  const site = ledger.sites.find((entry) => entry.site_id === siteId);
  if (!site) throw new Error(`HALT: SATELLITE_SITE_NOT_FOUND: [${siteId}]`);
  if (!canTransitionSiteState(site.current_state, 'handed_off')) {
    throw new Error(`HALT: SATELLITE_ILLEGAL_SITE_TRANSITION: [${site.current_state} -> handed_off] network_id=${networkId} site_id=${siteId}`);
  }
  ledger.sites = ledger.sites.map((entry) => entry.site_id === siteId
    ? { ...entry, current_state: 'handed_off', handed_off: true }
    : entry);
  await writeJson(networkLedgerPath(networkId), ledger);
}

export async function appendPhaseLog(networkId: string, entry: PhaseLogEntry): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  ledger.phase_log = [...ledger.phase_log, entry];
  await writeJson(networkLedgerPath(networkId), ledger);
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
