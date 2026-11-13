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

import { existsSync, readdirSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import {
  assertValidSatelliteConfig,
  createNetworkLedger,
  newLedgerHeader,
  readSatelliteConfig,
  type NetworkLedger,
  type PhaseLogEntry,
  type PlanConfig,
  type SatelliteHostingPoolEntry,
  type SiteLedger
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { networkConfigPath, networkControlRoot, networkLedgerPath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { effectiveSiteDomain } from '../../dev-cf-domain-purchase/libraries/domain-purchase-core';
import {
  checkEarlyDomains,
  earlyCheckProblemLines,
  type EarlyCheckInput,
  type EarlyCheckResult
} from '../../dev-cf-domain-purchase/libraries/early-check';
import {
  createHostingLedger,
  networkKeyForOrigin,
  resolveConsumerOrigin,
  type AccountRow,
  type ExcludedAccount,
  type HostingLedger
} from '../../_shared/libraries/hosting-ledger/index';
import {
  pickHostingAccount,
  type HostingAccountLedger,
  type HostingPoolConfig
} from '../../dev-cf-pages-deploy/subroutines/prep/pick-hosting-account';
import { workingTitleRefusal } from '../../arch-define-entity/scripts/generate-persona';

export interface InitCli {
  config: string;
  controlRoot: string;
  artifactRoot: string;
  now?: string;
  handoffNetworkId?: string;
}

// Injected seams for tests and fixture runs; production falls back to
// createHostingLedger() and a git-origin-derived key, both resolved only on
// the fresh-ledger path.
export interface InitDeps {
  hosting?: HostingLedger;
  networkKey?: string;
  // The fresh-path domain+token gate; production binds the real check, test
  // harnesses inject a stub or a replies-map binding.
  earlyCheck?: (input: EarlyCheckInput) => Promise<EarlyCheckResult>;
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

// Accounts sibling networks of the same repo already hold: every other
// configured network under the spec root resolves each of its sites through
// its own cf_hosting_pool exactly as deploy does (pick-hosting-account),
// skipping sites its ledger marks archived or aborted. Siblings without
// ledger.json count every config site (pre-ledger networks are invisible to
// the ledger prefix rule).
async function siblingHeldAccounts(networkId: string): Promise<ExcludedAccount[]> {
  const siblingsRoot = join(networkControlRoot(''));
  if (!existsSync(siblingsRoot)) return [];
  const held: ExcludedAccount[] = [];
  for (const entry of readdirSync(siblingsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === networkId) continue;
    const siblingId = entry.name;
    if (!existsSync(networkConfigPath(siblingId))) continue;
    const config = await readSatelliteConfig(siblingId);
    const ledgerSites = existsSync(networkLedgerPath(siblingId))
      ? (JSON.parse(await readFile(networkLedgerPath(siblingId), 'utf8')) as NetworkLedger).sites
      : [];
    const inLedger = new Set(ledgerSites.map((site) => site.site_id));
    const pickLedger: HostingAccountLedger = {
      sites: [
        ...ledgerSites,
        ...config.sites.filter((site) => !inLedger.has(site.site_id)).map((site) => ({ site_id: site.site_id }))
      ]
    };
    const pool = config.infrastructure?.cf_hosting_pool ?? [];
    const hostingConfig: HostingPoolConfig = {
      infrastructure: {
        cf_hosting_pool: pool,
        cf_deploy_rotation_strategy: config.infrastructure?.cf_deploy_rotation_strategy
      },
      per_site_overrides: config.per_site_overrides
    };
    const accountIds = new Set<string>();
    for (const site of config.sites) {
      const ledgerSite = ledgerSites.find((candidate) => candidate.site_id === site.site_id);
      if (ledgerSite?.current_state === 'archived' || ledgerSite?.current_state === 'aborted') continue;
      const accountId = pickHostingAccount(hostingConfig, pickLedger, site.site_id).account_id;
      accountIds.add(accountId);
    }
    for (const account_id of accountIds) held.push({ account_id, network_id: siblingId });
  }
  return held;
}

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

export async function runInit(cli: InitCli, deps?: InitDeps): Promise<string> {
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
    const cycles = (ledger.update_cycles as InitUpdateCycle[] | null | undefined) ?? [];
    const recordedHash = typeof ledger.config_hash === 'string' ? ledger.config_hash : '<missing>';
    // The ledger hash is the seed of record once cycle history exists; the
    // live-vs-ledger halt guards only the pre-cycle ledger it recorded.
    if (cycles.length === 0 && recordedHash !== configHash) {
      throw new Error('HALT: CONFIG_HASH_MISMATCH: ' + ledgerPath + ': recorded ' + recordedHash + ' != config ' + configHash);
    }
    if (cycles.length > 0 && typeof ledger.config_hash !== 'string') {
      throw new Error('HALT: LEDGER_CONFIG_HASH_INVALID: ' + ledgerPath + ': config_hash');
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
    const openCycle = cycles.length > 0 && cycles[cycles.length - 1].sites.some((site) => site.state === 'open');
    if (ledger._schema_version === '0.4.0' && allTerminal && !openCycle) {
      throw new Error('HALT: NO_UPDATE_TARGET: ' + networkId + ': every config site is live or handed_off and no update cycle is open');
    }
    return ledgerPath;
  }

  // A fresh network fixes each site's brand name now: the override when set,
  // else the working_title, which must pass the persona name rule and clear
  // every other site's fixed name. An overridden site's title is never read.
  // The validated config schema requires working_title; the config type predates it.
  const titledSites = config.sites as Array<(typeof config.sites)[number] & { working_title: string; business_name_override?: string }>;
  const fixedNames = titledSites.map((site) => ({ name: site.business_name_override ?? site.working_title, site_id: site.site_id }));
  for (const site of titledSites) {
    if (site.business_name_override !== undefined) continue;
    const refusal = workingTitleRefusal(site.site_id, site.working_title, fixedNames);
    if (refusal !== null) throw new Error('HALT: ' + refusal.code + ': ' + refusal.detail);
  }

  // Assign one distinct hosting account per site through the team hosting
  // ledger, then publish the labeled config before hashing so the ledger, the
  // phase-log input_hash and the persona seeds all hash the config every later
  // consumer reads back. The effective-domain check runs before any ledger
  // traffic so a deferred site costs zero requests.
  for (const site of config.sites) {
    const domain = effectiveSiteDomain(config, site.site_id);
    if (domain.mode === 'deferred' || domain.preferred_name === '') {
      throw new Error('HALT: PLANNED_DOMAIN_UNBUILDABLE: ' + site.site_id + ': effective domain is deferred or has no preferred_name');
    }
  }
  const hostingLedger: HostingLedger = deps?.hosting ?? await createHostingLedger();
  const networkKey = deps?.networkKey ?? networkKeyForOrigin(resolveConsumerOrigin(), networkId);

  // Pin resolution: each per_site_overrides cf_hosting_label must name an
  // enabled ledger account. Two sites pinning the same account halt naming
  // both sites before any D1 write.
  const accounts = await hostingLedger.listAccounts();
  const accountByLabel = new Map<string, AccountRow>(accounts.map((account) => [account.label, account]));
  const accountById = new Map<string, AccountRow>(accounts.map((account) => [account.account_id, account]));
  const pins = new Map<string, AccountRow>();
  for (const site of config.sites) {
    const label = config.per_site_overrides.find((override) => override.site_id === site.site_id)?.overrides.cf_hosting_label;
    if (label === undefined) continue;
    const account = accountByLabel.get(label);
    if (account === undefined || account.enabled !== 1) {
      throw new Error('HALT: INVALID_HOSTING_LABEL: ' + site.site_id + ': ' + label + ' names no enabled ledger account');
    }
    pins.set(site.site_id, account);
  }
  const pinGroups = groupByAccount([...pins.entries()].map(([site_id, account]) => ({ site_id, account_id: account.account_id, cf_hosting_label: account.label })));
  for (const [accountId, shared] of pinGroups) {
    if (shared.length < 2) continue;
    throw new Error('HALT: INIT_HOSTING_ACCOUNT_COLLISION: account ' + accountId + ': '
      + shared.map((assignment) => assignment.site_id + ' (' + assignment.cf_hosting_label + ')').join(', '));
  }

  const excluded = await siblingHeldAccounts(networkId);
  const { rows } = await hostingLedger.assign(
    networkKey,
    config.sites.map((site) => ({
      site_id: site.site_id,
      pinnedAccountId: pins.get(site.site_id)?.account_id ?? null,
      pinnedLabel: config.per_site_overrides.find((override) => override.site_id === site.site_id)?.overrides.cf_hosting_label
    })),
    excluded
  );

  const siteAccounts = new Map<string, AccountRow>(
    rows.map((row) => {
      const account = accountById.get(row.account_id);
      if (account === undefined) {
        throw new Error('HALT: INIT_HOSTING_ASSIGN_VERIFY: ' + networkKey + ': stored row for ' + row.site_id + ' names unknown account ' + row.account_id);
      }
      return [row.site_id, account];
    })
  );
  const hosting: HostingAssignment[] = config.sites.map((site) => {
    const account = siteAccounts.get(site.site_id);
    if (account === undefined) {
      throw new Error('HALT: INIT_HOSTING_ASSIGN_VERIFY: ' + networkKey + ': no stored row for ' + site.site_id);
    }
    return { site_id: site.site_id, cf_hosting_label: account.label, account_id: account.account_id };
  });

  // Each stored row becomes a cf_hosting_pool entry, upserted by label over
  // the declared pool so unassigned candidate entries stay declared and the
  // published config only changes where the ledger wrote.
  const labeledConfig = structuredClone(config);
  const poolByLabel = new Map<string, SatelliteHostingPoolEntry>(
    (labeledConfig.infrastructure?.cf_hosting_pool ?? []).map((entry) => [entry.cf_hosting_label, entry])
  );
  for (const assignment of hosting) {
    const account = siteAccounts.get(assignment.site_id);
    if (account === undefined) {
      throw new Error('HALT: INIT_HOSTING_ASSIGN_VERIFY: ' + networkKey + ': no account row for ' + assignment.site_id);
    }
    poolByLabel.set(account.label, {
      cf_hosting_label: account.label,
      account_id: account.account_id,
      account_id_env: account.account_id_env,
      api_token_env: account.api_token_env
    });
  }
  labeledConfig.infrastructure = { ...labeledConfig.infrastructure, cf_hosting_pool: [...poolByLabel.values()] };
  for (const assignment of hosting) {
    const override = labeledConfig.per_site_overrides.find((entry) => entry.site_id === assignment.site_id);
    if (override === undefined) {
      labeledConfig.per_site_overrides.push({ site_id: assignment.site_id, overrides: { cf_hosting_label: assignment.cf_hosting_label } });
    } else {
      override.overrides.cf_hosting_label = assignment.cf_hosting_label;
    }
  }
  assertValidSatelliteConfig(labeledConfig, cli.config);
  const writtenPool = labeledConfig.infrastructure?.cf_hosting_pool ?? [];
  const resolvedHosting: HostingAssignment[] = labeledConfig.sites.map((site): HostingAssignment => {
    const label: string | undefined = labeledConfig.per_site_overrides.find((override) => override.site_id === site.site_id)?.overrides.cf_hosting_label;
    if (label === undefined) {
      throw new Error('HALT: INIT_HOSTING_POOL_EXHAUSTED: ' + site.site_id + ': no cf_hosting_label assigned');
    }
    const entry: SatelliteHostingPoolEntry | undefined = writtenPool.find((candidate) => candidate.cf_hosting_label === label);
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

  const sites: SiteLedger[] = config.sites.map((site) => {
    const domain = effectiveSiteDomain(config, site.site_id);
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
  const earlyCheck = deps?.earlyCheck ?? ((input: EarlyCheckInput) => checkEarlyDomains(input));
  const early = await earlyCheck({ ledger: { network_id: networkId, sites }, config: labeledConfig, liveLogSiteIds: new Set<string>() });
  if (!early.ok) throw new Error('HALT: EARLY_CHECK_FAILED: ' + earlyCheckProblemLines(early.problems, 'init').join(' '));

  await writeJsonAtomic(cli.config, labeledConfig);
  configHash = sha256(stableJsonForHash(labeledConfig as never));
  // Publish the labeled config at the canonical control-root path every
  // later consumer (prepare-briefs planRun, the swap opener, the plan
  // preview's content redo) resolves through lib/network-paths.
  await writeJsonAtomic(networkConfigPath(networkId), labeledConfig);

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
    hosting_network_key: networkKey,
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
