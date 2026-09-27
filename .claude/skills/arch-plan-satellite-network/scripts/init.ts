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
  const configHash = sha256(stableJsonForHash(config as never));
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
