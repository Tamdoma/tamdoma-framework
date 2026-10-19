#!/usr/bin/env bun
// init.ts: satellite network init (plan D2). Validates the config, then on a
// fresh network writes 00-network/persona-seeds.json under the artifact root
// and creates the ledger via createNetworkLedger + newLedgerHeader. Seeds land
// first so a crash between the two self-heals on rerun: with no ledger the
// rerun stays in the create branch, rewrites the same seed bytes, and creates
// the ledger. A rerun with a matching config_hash exits with zero writes; a
// different config halts naming both hashes.
//
// Usage: bun init.ts --config <path> --control-root <dir> --artifact-root <dir> [--now <iso>] [--handoff-network-id <id>]

import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import {
  assertValidSatelliteConfig,
  createNetworkLedger,
  newLedgerHeader,
  type NetworkLedger,
  type PhaseLogEntry,
  type PlanConfig,
  type SatelliteHostingPoolEntry,
  type SiteLedger
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { effectiveSiteDomain } from '../../dev-cf-domain-purchase/libraries/domain-purchase-core';

export interface InitCli {
  config: string;
  controlRoot: string;
  artifactRoot: string;
  now?: string;
  handoffNetworkId?: string;
}

export function siteSeed(networkSeed: string, siteId: string): string {
  return networkSeed + '|' + siteId;
}

// Reads go to <control-root>/ledger.json but createNetworkLedger writes under
// the resolved network control root; a divergent --control-root would
// split-brain the two. network-plan applies the same guard.
export function assertControlRoot(controlRoot: string, networkId: string): void {
  const expected = networkControlRoot(networkId);
  if (resolve(controlRoot) !== resolve(expected)) {
    throw new Error('HALT: INIT_CONTROL_ROOT_MISMATCH: --control-root ' + controlRoot + ' != resolved ' + expected);
  }
}

// Local read of the ledger's update_cycles shape. update-cycle.ts lands in
// brief-8; init only needs to know whether the last cycle still has open sites.
interface InitCycleSite {
  site_id: string;
  state: string;
}

interface InitUpdateCycle {
  cycle_id: string;
  sites: InitCycleSite[];
}

// One hosting account frozen per site on the fresh path: the label pinned into
// the config and the pool account_id it resolves to.
interface HostingAssignment {
  site_id: string;
  cf_hosting_label: string;
  account_id: string;
}

function groupByAccount<T extends { site_id: string; account_id: string | undefined }>(assignments: T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const assignment of assignments) {
    if (assignment.account_id === undefined) continue;
    const group = groups.get(assignment.account_id);
    if (group === undefined) groups.set(assignment.account_id, [assignment]);
    else group.push(assignment);
  }
  return groups;
}

const USAGE = 'bun init.ts --config <path> --control-root <dir> --artifact-root <dir> [--now <iso>] [--handoff-network-id <id>]';

function parseFlags(args: string[]): Record<string, string> {
  const flags: Record<string, string> = {};
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i];
    if (!flag.startsWith('--') || i + 1 >= args.length) {
      throw new Error('HALT: INIT_CLI_USAGE: ' + USAGE);
    }
    flags[flag.slice(2)] = args[i + 1];
  }
  return flags;
}

function required(flags: Record<string, string>, name: string): string {
  const value = flags[name];
  if (value === undefined) throw new Error('HALT: INIT_CLI_MISSING_FLAG: --' + name);
  return value;
}

async function writeJsonAtomic(path: string, value: object): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const tempPath = path + '.' + process.pid + '.' + Date.now() + '.tmp';
  await writeFile(tempPath, stableJsonForHash(value as never), 'utf8');
  await rename(tempPath, path);
}

export async function runInit(cli: InitCli): Promise<string> {
  const now = cli.now ?? new Date().toISOString();
  const config = JSON.parse(await readFile(cli.config, 'utf8')) as unknown;
  assertValidSatelliteConfig(config, cli.config);
  let configHash = sha256(stableJsonForHash(config as never));
  const networkId = config.network_id;

  if (cli.handoffNetworkId !== undefined && cli.handoffNetworkId !== networkId) {
    throw new Error('HALT: NETWORK_BINDING_MISMATCH: handoff network_id ' + cli.handoffNetworkId + ' != config network_id ' + networkId);
  }

  assertControlRoot(cli.controlRoot, networkId);

  const ledgerPath = join(cli.controlRoot, 'ledger.json');
  if (existsSync(ledgerPath)) {
    const ledger = JSON.parse(await readFile(ledgerPath, 'utf8')) as NetworkLedger;
    const recordedHash = typeof ledger.config_hash === 'string' ? ledger.config_hash : '<missing>';
    if (recordedHash !== configHash) {
      throw new Error('HALT: CONFIG_HASH_MISMATCH: ' + ledgerPath + ': recorded ' + recordedHash + ' != config ' + configHash);
    }
    // Non-blocking: an existing ledger may already share accounts across sites.
    // Surface it on stderr and leave the write path alone.
    const pool = config.infrastructure?.cf_hosting_pool ?? [];
    const ledgerAssignments = ledger.sites.map((site) => {
      const pooled = site.cf_hosting_label === undefined
        ? undefined
        : pool.find((entry) => entry.cf_hosting_label === site.cf_hosting_label);
      return { site_id: site.site_id, account_id: pooled?.account_id ?? site.cf_account_id };
    });
    for (const [accountId, shared] of groupByAccount(ledgerAssignments)) {
      if (shared.length >= 2) {
        process.stderr.write('INIT_HOSTING_SHARING: account ' + accountId + ': ' + shared.map((site) => site.site_id).join(',') + '\n');
      }
    }
    const configSiteIds = new Set(config.sites.map((site) => site.site_id));
    const tracked = ledger.sites.filter((site) => configSiteIds.has(site.site_id));
    const allTerminal = tracked.length === config.sites.length
      && tracked.every((site) => site.current_state === 'live' || site.current_state === 'handed_off');
    const cycles = (ledger.update_cycles as InitUpdateCycle[] | null | undefined) ?? [];
    const openCycle = cycles.length > 0 && cycles[cycles.length - 1].sites.some((site) => site.state === 'open');
    if (ledger._schema_version === '0.4.0' && allTerminal && !openCycle) {
      throw new Error('HALT: NO_UPDATE_TARGET: ' + networkId + ': every config site is live or handed_off and no update cycle is open');
    }
    return ledgerPath;
  }

  // Freeze one distinct hosting account per site into the config before hashing,
  // so the ledger, the phase-log input_hash and the persona seeds all hash the
  // labeled config every later consumer reads back.
  const pool = config.infrastructure?.cf_hosting_pool ?? [];
  const distinctPoolAccounts = new Set(pool.map((entry) => entry.account_id));
  if (distinctPoolAccounts.size < config.sites.length) {
    throw new Error('HALT: INIT_HOSTING_POOL_EXHAUSTED: ' + networkId + ': infrastructure.cf_hosting_pool has '
      + distinctPoolAccounts.size + ' distinct account_id for ' + config.sites.length + ' sites');
  }
  const pinned = new Map<string, SatelliteHostingPoolEntry>();
  const reservedAccounts = new Set<string>();
  for (const site of config.sites) {
    const label = config.per_site_overrides.find((override) => override.site_id === site.site_id)?.overrides.cf_hosting_label;
    if (label === undefined) continue;
    const entry = pool.find((candidate) => candidate.cf_hosting_label === label);
    if (entry === undefined) {
      throw new Error('HALT: INVALID_HOSTING_LABEL: ' + site.site_id + ': ' + label + ' is not in infrastructure.cf_hosting_pool');
    }
    pinned.set(site.site_id, entry);
    reservedAccounts.add(entry.account_id);
  }
  const hosting: HostingAssignment[] = config.sites.map((site) => {
    const explicit = pinned.get(site.site_id);
    if (explicit !== undefined) {
      return { site_id: site.site_id, cf_hosting_label: explicit.cf_hosting_label, account_id: explicit.account_id };
    }
    const fresh = pool.find((entry) => !reservedAccounts.has(entry.account_id));
    if (fresh === undefined) {
      throw new Error('HALT: INIT_HOSTING_POOL_EXHAUSTED: ' + site.site_id + ': no unreserved account_id left in infrastructure.cf_hosting_pool');
    }
    reservedAccounts.add(fresh.account_id);
    return { site_id: site.site_id, cf_hosting_label: fresh.cf_hosting_label, account_id: fresh.account_id };
  });
  const labeledConfig = structuredClone(config);
  for (const assignment of hosting) {
    const override = labeledConfig.per_site_overrides.find((entry) => entry.site_id === assignment.site_id);
    if (override === undefined) {
      labeledConfig.per_site_overrides.push({ site_id: assignment.site_id, overrides: { cf_hosting_label: assignment.cf_hosting_label } });
    } else {
      override.overrides.cf_hosting_label = assignment.cf_hosting_label;
    }
  }
  assertValidSatelliteConfig(labeledConfig, cli.config);
  const resolvedHosting: HostingAssignment[] = labeledConfig.sites.map((site): HostingAssignment => {
    const label: string | undefined = labeledConfig.per_site_overrides.find((override) => override.site_id === site.site_id)?.overrides.cf_hosting_label;
    if (label === undefined) {
      throw new Error('HALT: INIT_HOSTING_POOL_EXHAUSTED: ' + site.site_id + ': no cf_hosting_label assigned');
    }
    const entry: SatelliteHostingPoolEntry | undefined = pool.find((candidate) => candidate.cf_hosting_label === label);
    if (entry === undefined) {
      throw new Error('HALT: INVALID_HOSTING_LABEL: ' + site.site_id + ': ' + label + ' is not in infrastructure.cf_hosting_pool');
    }
    return { site_id: site.site_id, cf_hosting_label: label, account_id: entry.account_id };
  });
  for (const [accountId, shared] of groupByAccount(resolvedHosting)) {
    if (shared.length < 2) continue;
    throw new Error('HALT: INIT_HOSTING_ACCOUNT_COLLISION: account ' + accountId + ': '
      + shared.map((assignment) => assignment.site_id + ' (' + assignment.cf_hosting_label + ')').join(', '));
  }
  await writeJsonAtomic(cli.config, labeledConfig);
  configHash = sha256(stableJsonForHash(labeledConfig as never));

  const sites: SiteLedger[] = config.sites.map((site) => {
    const domain = effectiveSiteDomain(config, site.site_id);
    if (domain.mode === 'deferred' || domain.preferred_name === '') {
      throw new Error('HALT: PLANNED_DOMAIN_UNBUILDABLE: ' + site.site_id + ': effective domain is deferred or has no preferred_name');
    }
    return {
      site_id: site.site_id,
      site_type: site.site_type,
      current_state: 'planned',
      artifact_root: 'seo/satellite-network/' + networkId + '/' + site.site_id,
      domain: { mode: domain.mode, name: domain.preferred_name, status: 'planned' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: now
    };
  });

  const initEntry: PhaseLogEntry = {
    phase: 'network-init',
    site_id: null,
    started_at: now,
    completed_at: now,
    status: 'completed',
    input_hash: configHash,
    output_hash: '',
    deliverables: [ledgerPath, join(cli.artifactRoot, '00-network', 'persona-seeds.json')],
    error: null
  };

  const ledger: NetworkLedger = {
    ...newLedgerHeader(),
    network_id: networkId,
    config_hash: configHash,
    current_state: 'building',
    created_at: now,
    updated_at: now,
    sites,
    phase_log: [initEntry],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  };

  // Seeds land before the ledger: a crash between the two leaves seeds
  // present with no ledger, and the rerun's create branch rewrites the same
  // bytes (identical config) before creating the ledger. No reader consumes
  // seeds without a ledger.
  await writeJsonAtomic(join(cli.artifactRoot, '00-network', 'persona-seeds.json'), {
    seed: configHash,
    sites: config.sites.map((site) => site.site_id)
  });

  await createNetworkLedger(networkId, ledger);

  return ledgerPath;
}

async function main(): Promise<void> {
  try {
    const flags = parseFlags(process.argv.slice(2));
    const ledgerPath = await runInit({
      config: required(flags, 'config'),
      controlRoot: required(flags, 'control-root'),
      artifactRoot: required(flags, 'artifact-root'),
      now: flags['now'],
      handoffNetworkId: flags['handoff-network-id']
    });
    process.stdout.write(ledgerPath + '\n');
  } catch (error) {
    process.stderr.write(((error as Error).message ?? String(error)) + '\nargs: ' + process.argv.slice(2).join(' ') + '\n');
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  await main();
}
