import { readFileSync, renameSync } from 'node:fs';
import { link, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { stableJsonForHash } from '../../../../hooks/infrastructure/hash-canonical';
import { networkConfigPath, networkDeployReadinessPath, networkLedgerPath } from '../lib/network-paths';
import { normalizeOrigin } from '../lib/origin';
import { canTransitionSiteState, type SiteState } from '../lib/site-state';
import type { WithdrawnDilutor } from '../lib/update-cycle';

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

export interface PurchaseApprovalSite {
  site_id: string;
  name: string;
  mode: 'new' | 'existing';
  account_id: string;
}

// 0.4.0 only: the gate-recorded domain approval written by
// admin-satellite-approve's renderer branch (blueprint-route design.md,
// "Purchase approval"). Read back by dev-cf-domain-purchase's
// purchase-approval.ts; never present on a 0.3.0 ledger.
export interface PurchaseApproval {
  gate_handoff_id: string;
  approved_at: string;
  currency: 'USD';
  // Absent when the gate approved an existing-only pending surface: adoption
  // is free, so no spend caps were taken. Present (validated > 0) whenever a
  // pending new-mode site can bill.
  max_network_spend?: number;
  max_account_spend?: number;
  sites: PurchaseApprovalSite[];
}

// Legacy content-verify record: rows written by the retired per-page
// copy-repair limit. Kept so pre-removal ledgers stay valid; nothing reads
// or writes it now (copy-repair-limit).
export interface CopyRepairRecord {
  slug: string;
  finding: string;
  body_sha256: string;
}

export interface SiteLedger {
  site_id: string;
  current_state: string;
  domain: SiteLedgerDomain | null;
  cf_hosting_label?: string;
  cf_account_id?: string;
  cf_api_token_env?: string;
  halt_reason?: string;
  handed_off?: boolean;
  copy_repairs?: CopyRepairRecord[];
  [key: string]: string | number | boolean | null | object | undefined;
}

export interface NetworkLedger {
  network_id: string;
  // '<owner/repo>/<network_id>' key of this network's hosting-ledger
  // assignment rows. Absent on ledgers written before the D1 hosting ledger.
  hosting_network_key?: string;
  current_state: string;
  gate_opened_at?: string;
  purchase_approval?: PurchaseApproval;
  sites: SiteLedger[];
  phase_log: PhaseLogEntry[];
  // Dead dilutor URLs recorded by predeploy-dilutor-swap; optional so ledgers
  // written before the record stay valid.
  withdrawn_dilutors?: WithdrawnDilutor[];
  // Operator attestations written by attest-dilutor; optional so ledgers
  // written before the record stay valid.
  dilutor_attestations?: DilutorAttestation[];
  [key: string]: string | number | boolean | null | object | undefined;
}

export interface DilutorAttestation {
  url: string;
  attested_at: string;
  note: string;
}

export interface DeployReadiness {
  overall_status: 'pass' | 'blocked' | 'fail' | 'skipped';
  network_audit_completed_at: string;
  halt_code?: string;
  [key: string]: string | number | boolean | null | object | undefined;
}

export interface SiteDomainConfig {
  mode: 'new' | 'existing' | 'deferred';
  preferred_name: string;
}

export interface SatelliteHostingPoolEntry {
  cf_hosting_label: string;
  account_id: string;
  account_id_env: string;
  api_token_env: string;
}

export interface SatelliteNetworkConfig {
  _schema_version: string;
  network_id: string;
  client: {
    industry: string;
  };
  // Required by satellite-network-config.schema.json; optional in the type so
  // partial config fixtures keep compiling. Consumers treat a missing pool as
  // an assignment failure, not an absent account source.
  infrastructure?: {
    cf_hosting_pool?: SatelliteHostingPoolEntry[];
    cf_deploy_rotation_strategy?: 'round_robin' | 'sticky';
    [key: string]: unknown;
  };
  geography: {
    region: string;
    country: string;
    service_area?: string[];
  };
  picker_seed?: string;
  strategy: {
    // Optional with schema default 30: configs are read as raw JSON and no
    // Ajv useDefaults runs, so valid configs omit it. Readers must go through
    // auditEvidenceTtlDays, which resolves the nested schema default.
    audit_evidence_ttl_days?: number;
    [key: string]: string | number | boolean | null | object | undefined;
  };
  sites: Array<{
    site_id: string;
    site_type: string;
    target_city: string;
    region?: string;
    working_title?: string;
    persona_angle?: string;
    target_keywords?: string[];
    domain: SiteDomainConfig;
    client_target_url?: string;
  }>;
  per_site_overrides: Array<{
    site_id: string;
    overrides: {
      site_type?: string;
      target_city?: string;
      target_keywords?: string[];
      domain?: SiteDomainConfig;
      cf_hosting_label?: string;
    };
  }>;
  network_concurrency_cap?: number;
  [key: string]: string | number | boolean | null | object | undefined;
}

export type LedgerSchemaVersion = '0.3.0' | '0.4.0';

export function newLedgerHeader(): { _schema_version: '0.4.0' } {
  return { _schema_version: '0.4.0' };
}

async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, 'utf8')) as T;
}

type LedgerCommit = (commit: () => void) => void;

async function writeJsonAtomic(path: string, value: object, commitWith?: LedgerCommit): Promise<void> {
  const tempPath = `${path}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    await writeFile(tempPath, stableJsonForHash(value as never), 'utf8');
    if (commitWith) {
      commitWith(() => renameSync(tempPath, path));
      return;
    }
    const waits = [100, 500, 2000];
    for (let attempt = 0; attempt <= waits.length; attempt += 1) {
      try {
        await rename(tempPath, path);
        return;
      } catch (error) {
        if (attempt === waits.length) throw error;
        await Bun.sleep(waits[attempt]);
      }
    }
  } finally {
    if (commitWith) await rm(tempPath, { force: true });
  }
}

async function withLedgerLock<T>(ledgerPath: string, work: () => Promise<T>): Promise<T> {
  const lockPath = `${ledgerPath}.lock`;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      await mkdir(lockPath, { recursive: false });
      try {
        return await work();
      } finally {
        await rm(lockPath, { recursive: true, force: true });
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      await Bun.sleep(50 * (attempt + 1));
    }
  }
  throw new Error(`HALT: LEDGER_LOCK_TIMEOUT: ${ledgerPath}: lock acquisition timed out`);
}

type LedgerValidator = ((data: unknown) => boolean) & { errors?: { instancePath: string; message?: string }[] | null };

const LEDGER_SCHEMA_ID = 'https://tamdoma.local/schemas/seo/satellite-network/ledger.schema.json';

let ledgerAjv: Ajv2020 | null = null;
let ledgerValidate: LedgerValidator | null = null;
let attestationsValidate: LedgerValidator | null = null;

function ledgerSchemaAjv(): Ajv2020 {
  if (!ledgerAjv) {
    const schemaPath = fileURLToPath(new URL('../schemas/ledger.schema.json', import.meta.url));
    const schema = JSON.parse(readFileSync(schemaPath, 'utf8')) as object;
    ledgerAjv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ledgerAjv);
    ledgerAjv.addSchema(schema);
  }
  return ledgerAjv;
}

function ledgerValidator(): LedgerValidator {
  if (!ledgerValidate) {
    ledgerValidate = ledgerSchemaAjv().compile({ $ref: LEDGER_SCHEMA_ID }) as LedgerValidator;
  }
  return ledgerValidate;
}

function attestationsValidator(): LedgerValidator {
  if (!attestationsValidate) {
    attestationsValidate = ledgerSchemaAjv().compile({
      type: 'array',
      items: { $ref: `${LEDGER_SCHEMA_ID}#/$defs/dilutor_attestation` }
    }) as LedgerValidator;
  }
  return attestationsValidate;
}

export function parseDilutorAttestations(value: unknown, ledgerPath: string): DilutorAttestation[] {
  const rows = value ?? [];
  const validate = attestationsValidator();
  if (!validate(rows)) {
    const firstError = validate.errors?.[0];
    const failingPath = firstError?.instancePath || '(root)';
    const message = firstError?.message ?? 'unknown schema violation';
    throw new Error(`HALT: DILUTOR_ATTESTATION_INVALID: ${ledgerPath}: ${failingPath}: ${message}`);
  }
  const attestations = rows as DilutorAttestation[];
  const invalidTimestampIndex = attestations.findIndex((row) => Number.isNaN(Date.parse(row.attested_at)));
  if (invalidTimestampIndex !== -1) {
    throw new Error(
      `HALT: DILUTOR_ATTESTATION_INVALID: ${ledgerPath}: /${invalidTimestampIndex}/attested_at: timestamp cannot be parsed`
    );
  }
  const duplicate = attestations.findIndex((row, index) => attestations.findIndex((other) => other.url === row.url) !== index);
  if (duplicate !== -1) {
    throw new Error(
      `HALT: DILUTOR_ATTESTATION_INVALID: ${ledgerPath}: /${duplicate}/url: duplicate attestation for ${attestations[duplicate].url}`
    );
  }
  return attestations;
}

function assertLedgerSchemaValid(ledger: unknown, ledgerPath: string): void {
  const validate = ledgerValidator();
  if (!validate(ledger)) {
    const firstError = validate.errors?.[0];
    const failingPath = firstError?.instancePath || '(root)';
    const message = firstError?.message ?? 'unknown schema violation';
    throw new Error(`HALT: LEDGER_SCHEMA_INVALID: ${ledgerPath}: ${failingPath}: ${message}`);
  }
}

// Writability probe for callers whose update would otherwise die inside
// updateNetworkLedger on rows written before a schema rule existed (fixture
// peers carry ids site_ledger's pattern never accepted).
export function isNetworkLedgerSchemaValid(ledger: unknown): boolean {
  return Boolean(ledgerValidator()(ledger));
}

export async function createNetworkLedger(networkId: string, ledger: NetworkLedger): Promise<void> {
  const ledgerPath = networkLedgerPath(networkId);
  assertLedgerSchemaValid(ledger, ledgerPath);
  await mkdir(dirname(ledgerPath), { recursive: true });
  const tempPath = `${ledgerPath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  await writeFile(tempPath, stableJsonForHash(ledger as never), 'utf8');
  try {
    await link(tempPath, ledgerPath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    throw new Error(`HALT: LEDGER_ALREADY_EXISTS: ${ledgerPath}`);
  } finally {
    await rm(tempPath, { force: true });
  }
}

export async function updateNetworkLedger(
  ledgerPath: string,
  mutate: (ledger: NetworkLedger) => NetworkLedger,
  commitWith?: LedgerCommit
): Promise<NetworkLedger> {
  return withLedgerLock(ledgerPath, async () => {
    const current = await readJson<NetworkLedger>(ledgerPath);
    const next = mutate(current);
    if (next._schema_version !== current._schema_version) {
      throw new Error(`HALT: LEDGER_VERSION_CHANGED: ${ledgerPath}: ${String(current._schema_version)} -> ${String(next._schema_version)}`);
    }
    assertLedgerSchemaValid(next, ledgerPath);
    await writeJsonAtomic(ledgerPath, next, commitWith);
    return next;
  });
}

export async function readNetworkLedger(networkId: string): Promise<NetworkLedger> {
  return readJson<NetworkLedger>(networkLedgerPath(networkId));
}

export async function readDeployReadiness(networkId: string): Promise<DeployReadiness> {
  return readJson<DeployReadiness>(networkDeployReadinessPath(networkId));
}

type SatelliteConfigValidator = ((data: unknown) => boolean) & { errors?: { instancePath: string; message?: string }[] | null };

let satelliteConfigValidate: SatelliteConfigValidator | null = null;

const satelliteConfigSchemaPath = fileURLToPath(new URL('../schemas/satellite-network-config.schema.json', import.meta.url));

function satelliteConfigValidator(): SatelliteConfigValidator {
  if (!satelliteConfigValidate) {
    const schema = JSON.parse(readFileSync(satelliteConfigSchemaPath, 'utf8')) as object;
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    satelliteConfigValidate = ajv.compile(schema) as SatelliteConfigValidator;
  }
  return satelliteConfigValidate;
}

// One default definition (network-build-audit-repairs D1): the schema's own
// `default` is the policy the audit resolves a legacy marker to; callers get
// the value plus the schema's _schema_version for policy provenance, never a
// copy of the rule.
export function satelliteConfigSchemaDefault(field: string): { value: unknown; schemaVersion: string } {
  type SchemaNode = { properties?: Record<string, SchemaNode>; default?: unknown; const?: unknown };
  const schema = JSON.parse(readFileSync(satelliteConfigSchemaPath, 'utf8')) as SchemaNode;
  const version = schema.properties?._schema_version?.const;
  const node = field.split('.').reduce<SchemaNode | undefined>((current, segment) => current?.properties?.[segment], schema);
  return { value: node?.default, schemaVersion: typeof version === 'string' ? version : '' };
}

// The one reader of strategy.audit_evidence_ttl_days (audit-ttl-default Q2a):
// the configured value, else the schema's nested default, refusing anything
// that is not a positive integer — raw configs carry no applied default and a
// hand-edited value can be any JSON, so the field is validated here whatever
// the static types say. Callers schema-validated first (readSatelliteConfig)
// only ever resolve an absent value.
export function auditEvidenceTtlDays(config: { strategy?: { audit_evidence_ttl_days?: unknown } }): number {
  const configured = config.strategy?.audit_evidence_ttl_days;
  const ttlDays: unknown = configured === undefined
    ? satelliteConfigSchemaDefault('strategy.audit_evidence_ttl_days').value
    : configured;
  if (typeof ttlDays !== 'number' || !Number.isInteger(ttlDays) || ttlDays <= 0) {
    throw new Error('strategy.audit_evidence_ttl_days: not a positive integer: ' + JSON.stringify(ttlDays));
  }
  return ttlDays;
}

export type PlanConfig = SatelliteNetworkConfig;

// sites[].client_target_url must share an origin with client.primary_site
// (site-client-target D1/D2). The schema cannot express the cross-field rule,
// so both shared readers run this check after ajv validation; readers never
// materialize the field.
function assertClientTargetOrigins(config: { client: { primary_site?: unknown }; sites?: unknown }, configPath: string): void {
  const primary = config.client.primary_site as string;
  const sites = (config.sites ?? []) as Array<{ site_id: string; client_target_url?: unknown }>;
  for (const site of sites) {
    if (typeof site.client_target_url !== 'string') continue;
    if (normalizeOrigin(site.client_target_url) !== normalizeOrigin(primary)) {
      throw new Error('HALT: SATELLITE_CONFIG_INVALID: ' + configPath + ': site ' + site.site_id + ': client_target_url "' + site.client_target_url + '" shares no origin with client.primary_site "' + primary + '"');
    }
  }
}

export function assertValidSatelliteConfig(config: unknown, configPath: string): asserts config is PlanConfig {
  const validate = satelliteConfigValidator();
  if (!validate(config)) {
    const firstError = validate.errors?.[0];
    const failingPath = firstError?.instancePath || '(root)';
    const message = firstError?.message ?? 'unknown schema violation';
    throw new Error('HALT: SATELLITE_CONFIG_INVALID: ' + configPath + ': ' + failingPath + ': ' + message);
  }
  assertClientTargetOrigins(config as { client: { primary_site?: unknown }; sites?: unknown }, configPath);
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
  assertClientTargetOrigins(parsed as unknown as { client: { primary_site?: unknown }; sites?: unknown }, configPath);
  return parsed;
}

export async function writeGateOpenedAt(networkId: string, ts: string): Promise<void> {
  await updateNetworkLedger(networkLedgerPath(networkId), (ledger) => {
    if (!ledger.gate_opened_at) ledger.gate_opened_at = ts;
    return ledger;
  });
}

export async function writeNetworkState(networkId: string, state: string): Promise<void> {
  await updateNetworkLedger(networkLedgerPath(networkId), (ledger) => {
    ledger.current_state = state;
    return ledger;
  });
}

export async function writeHaltReason(networkId: string, siteId: string, reason: string): Promise<void> {
  await writeHaltReasons(networkId, [siteId], reason);
}

export async function writeSiteState(networkId: string, siteId: string, state: SiteState, nowIso = new Date().toISOString()): Promise<void> {
  await writeSiteStateAt(networkLedgerPath(networkId), siteId, state, nowIso);
}

export async function writeSiteStateAt(ledgerPath: string, siteId: string, state: SiteState, nowIso = new Date().toISOString()): Promise<void> {
  await updateNetworkLedger(ledgerPath, (ledger) => {
    const site = ledger.sites.find((entry) => entry.site_id === siteId);
    if (!site) throw new Error(`HALT: SATELLITE_SITE_NOT_FOUND: [${siteId}]`);
    if (site.current_state === state) return ledger;
    if (!canTransitionSiteState(site.current_state, state)) {
      throw new Error(`HALT: SATELLITE_ILLEGAL_SITE_TRANSITION: [${site.current_state} -> ${state}] network_id=${ledger.network_id} site_id=${siteId}`);
    }
    site.current_state = state;
    site.last_updated_at = nowIso;
    ledger.updated_at = nowIso;
    return ledger;
  });
}

export interface SiteDomainRecord {
  mode: 'new' | 'existing' | 'deferred';
  name: string;
  status: 'planned' | 'purchased' | 'configured' | 'deferred';
}

export async function writeSiteDomain(networkId: string, siteId: string, domain: SiteDomainRecord, nowIso = new Date().toISOString()): Promise<void> {
  await writeSiteDomainAt(networkLedgerPath(networkId), siteId, domain, nowIso);
}

export async function writeSiteDomainAt(ledgerPath: string, siteId: string, domain: SiteDomainRecord, nowIso = new Date().toISOString()): Promise<void> {
  await updateNetworkLedger(ledgerPath, (ledger) => {
    const site = ledger.sites.find((entry) => entry.site_id === siteId);
    if (!site) throw new Error('HALT: SATELLITE_SITE_NOT_FOUND: [' + siteId + ']');
    site.domain = domain;
    site.last_updated_at = nowIso;
    ledger.updated_at = nowIso;
    return ledger;
  });
}

export async function writeHaltReasons(networkId: string, siteIds: string[], reason: string, commitWith?: LedgerCommit): Promise<void> {
  await updateNetworkLedger(networkLedgerPath(networkId), (ledger) => {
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
    return ledger;
  }, commitWith);
}

export async function writeHandoffState(networkId: string, siteId: string): Promise<void> {
  await updateNetworkLedger(networkLedgerPath(networkId), (ledger) => {
    const site = ledger.sites.find((entry) => entry.site_id === siteId);
    if (!site) throw new Error(`HALT: SATELLITE_SITE_NOT_FOUND: [${siteId}]`);
    if (!canTransitionSiteState(site.current_state, 'handed_off')) {
      throw new Error(`HALT: SATELLITE_ILLEGAL_SITE_TRANSITION: [${site.current_state} -> handed_off] network_id=${networkId} site_id=${siteId}`);
    }
    ledger.sites = ledger.sites.map((entry) => entry.site_id === siteId
      ? { ...entry, current_state: 'handed_off', handed_off: true }
      : entry);
    return ledger;
  });
}

export async function appendPhaseLog(networkId: string, entry: PhaseLogEntry): Promise<void> {
  await updateNetworkLedger(networkLedgerPath(networkId), (ledger) => {
    ledger.phase_log = [...ledger.phase_log, entry];
    return ledger;
  });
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
