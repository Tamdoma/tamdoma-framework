import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { evaluatePhaseInputs } from '../../../../hooks/infrastructure/phase-precondition';
import { repoRoot } from '../../../../hooks/infrastructure/paths';
import { appendPhaseLog, readLatestLedgerPhaseHash, readNetworkLedger, readSatelliteConfig, writeSiteState, type NetworkLedger, type SatelliteNetworkConfig } from './satellite-ledger';
import { networkArtifactRoot, networkConfigPath, networkLedgerPath, siteArtifactRoot } from '../lib/network-paths';
import { skillPoolPaths, type PoolPaths } from '../lib/pool-paths';
import type { SiteState } from '../lib/site-state';

interface PhaseInputMap {
  [phase: string]: string[];
}

export interface PhaseDecision {
  phase: string;
  shouldRun: boolean;
  reason: string;
  inputHash: string;
}

export interface DevBuildAstroHandoffInputs {
  output_path: string;
  project_name: string;
  site_url: string;
  writer_content_path: string;
  design_system_path: string;
  image_slots_path: string;
}

export interface ImageBootstrapHandoffInputs {
  persona_path: string;
  page_schema_path: string;
  design_tokens_path: string;
  geography: string;
  output_path: string;
}

export interface ContentWeaveHandoffInputs {
  banned_token_path: string;
  universal_voice_bans_path: string;
  providers_path: string;
}

export interface IaHandoffInputs {
  site_type: string;
  niche: string;
  geography: { city: string; region: string; country: string };
  seed: string;
  persona_path: string;
  providers_path: string;
  pool_paths: PoolPaths;
}

export type StatusReportRunner = (networkId: string) => Promise<void>;

const PHASE_COMPLETION_SITE_STATE: Record<string, SiteState> = {
  'per-site-build': 'built',
  'per-site-audit': 'audited',
  'per-site-domain-purchase': 'domain_ready'
};

export class StatusDebouncer {
  private firstTransitionAt = 0;
  private lastTransitionAt = 0;

  constructor(
    private readonly stableWindowMs = 2000,
    private readonly hardCapMs = 30000,
  ) {}

  recordTransition(now: number): void {
    if (this.firstTransitionAt === 0) this.firstTransitionAt = now;
    this.lastTransitionAt = now;
  }

  shouldFlush(now: number): boolean {
    if (this.firstTransitionAt === 0) return false;
    return now - this.lastTransitionAt >= this.stableWindowMs || now - this.firstTransitionAt >= this.hardCapMs;
  }

  flush(): void {
    this.firstTransitionAt = 0;
    this.lastTransitionAt = 0;
  }
}

// phase-input-map.json is static within a process run: it has one reader
// (this module) and no writer anywhere in the tree, so the parsed map is
// cached after the first read instead of re-reading per phase decision.
let phaseInputMapCache: Promise<PhaseInputMap> | null = null;

function loadPhaseInputMap(): Promise<PhaseInputMap> {
  phaseInputMapCache ??= readFile(join('.claude', 'workspaces', 'seo', 'satellite-network', 'phase-input-map.json'), 'utf8')
    .then((content) => JSON.parse(content) as PhaseInputMap);
  return phaseInputMapCache;
}

export function resolvePhaseInputPath(networkId: string, siteRoot: string, input: string): string {
  return input.startsWith('.claude/')
    ? join(repoRoot(), input)
    : input === 'satellite-network-config.json'
      ? networkConfigPath(networkId)
      : input === 'ledger.json'
        ? networkLedgerPath(networkId)
        : input.startsWith('00-network/')
          ? join(networkArtifactRoot(networkId), input)
          : join(siteRoot, input);
}

export async function phaseInputPaths(networkId: string, phase: string, siteRoot: string): Promise<string[]> {
  const inputMap = await loadPhaseInputMap();
  return inputMap[phase].map((input) => resolvePhaseInputPath(networkId, siteRoot, input));
}

export async function decidePhaseRun(networkId: string, siteId: string, phase: string, siteRoot: string): Promise<PhaseDecision> {
  const phaseInputs = await phaseInputPaths(networkId, phase, siteRoot);
  const lastInputHash = await readLatestLedgerPhaseHash(networkId, siteId, phase);
  const evaluation = await evaluatePhaseInputs(phaseInputs, lastInputHash);
  return {
    phase,
    shouldRun: evaluation.shouldRun,
    reason: evaluation.shouldRun ? 'input changed' : 'skipped: already complete',
    inputHash: evaluation.inputHash
  };
}

export function buildDevBuildAstroHandoffInputs(ledger: NetworkLedger, siteId: string, siteRoot: string): DevBuildAstroHandoffInputs {
  const site = ledger.sites.find((entry) => entry.site_id === siteId);
  if (!site) throw new Error(`HALT: SATELLITE_SITE_NOT_FOUND: [${siteId}]`);
  if (!site.domain || site.domain.name === '' || site.domain.mode === 'deferred') {
    throw new Error(`HALT: SATELLITE_SITE_DOMAIN_MISSING: [${siteId}]`);
  }
  return {
    output_path: join(siteRoot, '07-build'),
    project_name: siteId,
    site_url: `https://${site.domain.name}`,
    writer_content_path: join(siteRoot, '04-content', 'pages'),
    design_system_path: join(siteRoot, '05-design-system', 'tokens.yaml'),
    image_slots_path: join(siteRoot, '06-images')
  };
}

export async function resolveDevBuildAstroHandoffInputs(
  networkId: string,
  siteId: string,
  siteRoot: string,
): Promise<DevBuildAstroHandoffInputs> {
  return buildDevBuildAstroHandoffInputs(await readNetworkLedger(networkId), siteId, siteRoot);
}

export function buildImageBootstrapHandoffInputs(
  config: SatelliteNetworkConfig,
  siteId: string,
  siteRoot: string,
): ImageBootstrapHandoffInputs {
  const site = config.sites.find((entry) => entry.site_id === siteId);
  if (!site) throw new Error(`HALT: SATELLITE_SITE_NOT_FOUND: [${siteId}]`);
  return {
    persona_path: join(siteRoot, '01-persona', 'persona.json'),
    page_schema_path: join(siteRoot, '02-schema', 'schema.json'),
    design_tokens_path: join(siteRoot, '05-design-system', 'tokens.yaml'),
    geography: site.target_city,
    output_path: siteRoot
  };
}

export async function resolveImageBootstrapHandoffInputs(
  networkId: string,
  siteId: string,
  siteRoot: string,
): Promise<ImageBootstrapHandoffInputs> {
  return buildImageBootstrapHandoffInputs(await readSatelliteConfig(networkId), siteId, siteRoot);
}

export function buildContentWeaveHandoffInputs(networkId: string, siteId: string, siteRoot: string): ContentWeaveHandoffInputs {
  return {
    banned_token_path: join(repoRoot(), '.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json'),
    universal_voice_bans_path: join(repoRoot(), '.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json'),
    providers_path: join(networkArtifactRoot(networkId), "00-network/providers.json")
  };
}

export async function resolveContentWeaveHandoffInputs(
  networkId: string,
  siteId: string,
  siteRoot: string,
): Promise<ContentWeaveHandoffInputs> {
  return buildContentWeaveHandoffInputs(networkId, siteId, siteRoot);
}

export function buildIaHandoffInputs(
  config: SatelliteNetworkConfig,
  siteId: string,
  siteRoot: string,
  networkId: string,
): IaHandoffInputs {
  const site = config.sites.find((entry) => entry.site_id === siteId);
  if (!site) throw new Error(`HALT: SATELLITE_SITE_NOT_FOUND: [${siteId}]`);
  return {
    site_type: site.site_type,
    niche: config.client.industry.toLowerCase(),
    geography: {
      city: site.target_city,
      region: config.geography.region,
      country: config.geography.country
    },
    seed: config.picker_seed ?? config.network_id,
    persona_path: join(siteRoot, '01-persona', 'persona.json'),
    providers_path: join(networkArtifactRoot(networkId), '00-network', 'providers.json'),
    pool_paths: skillPoolPaths(config.client.industry.toLowerCase(), {
      city: site.target_city,
      region: config.geography.region,
      country: config.geography.country
    })
  };
}

export async function resolveIaHandoffInputs(
  networkId: string,
  siteId: string,
  siteRoot: string,
): Promise<IaHandoffInputs> {
  return buildIaHandoffInputs(await readSatelliteConfig(networkId), siteId, siteRoot, networkId);
}

export class SatelliteNetworkOrchestratorWrapper {
  constructor(
    private readonly statusReportRunner: StatusReportRunner,
    private readonly debouncer = new StatusDebouncer(),
  ) {}

  recordLedgerTransition(now: number): void {
    this.debouncer.recordTransition(now);
  }

  async decideAndRecordPhaseRun(
    networkId: string,
    siteId: string,
    phase: string,
    siteRoot: string,
    nowIso = new Date().toISOString(),
  ): Promise<PhaseDecision> {
    const decision = await decidePhaseRun(networkId, siteId, phase, siteRoot);
    if (!decision.shouldRun) {
      await appendPhaseLog(networkId, {
        phase,
        site_id: siteId,
        started_at: nowIso,
        completed_at: nowIso,
        status: 'skipped',
        input_hash: decision.inputHash,
        output_hash: '',
        deliverables: [],
        error: null
      });
      this.recordLedgerTransition(Date.parse(nowIso));
    }
    return decision;
  }

  async recordPhaseCompletion(
    networkId: string,
    siteId: string | null,
    phase: string,
    entry: { inputHash: string; outputHash: string; deliverables: string[] },
    nowIso = new Date().toISOString(),
  ): Promise<void> {
    await appendPhaseLog(networkId, {
      phase,
      site_id: siteId,
      started_at: nowIso,
      completed_at: nowIso,
      status: 'completed',
      input_hash: entry.inputHash,
      output_hash: entry.outputHash,
      deliverables: entry.deliverables,
      error: null
    });
    const siteState = siteId === null ? undefined : PHASE_COMPLETION_SITE_STATE[phase];
    if (siteId !== null && siteState !== undefined) {
      await writeSiteState(networkId, siteId, siteState, nowIso);
    }
    this.recordLedgerTransition(Date.parse(nowIso));
  }

  async flushStatusReportIfDue(networkId: string, now: number): Promise<boolean> {
    if (!this.debouncer.shouldFlush(now)) return false;
    await this.statusReportRunner(networkId);
    this.debouncer.flush();
    return true;
  }
}

export async function readNetworkConcurrencyCap(networkId: string): Promise<number> {
  const config = await readSatelliteConfig(networkId);
  return config.network_concurrency_cap ?? 4;
}

const handoffInputResolvers: Record<string, (networkId: string, siteId: string, siteRoot: string) => Promise<unknown>> = {
  'image-bootstrap-handoff-inputs': resolveImageBootstrapHandoffInputs,
  'dev-build-astro-handoff-inputs': resolveDevBuildAstroHandoffInputs,
  'content-weave-handoff-inputs': resolveContentWeaveHandoffInputs,
  'ia-handoff-inputs': resolveIaHandoffInputs
};

async function main(): Promise<void> {
  const [command, networkId, siteId] = process.argv.slice(2);
  const resolver = handoffInputResolvers[command];
  if (!resolver || !networkId || !siteId) {
    throw new Error('Usage: orchestrator-wrapper.ts <image-bootstrap-handoff-inputs|dev-build-astro-handoff-inputs|content-weave-handoff-inputs|ia-handoff-inputs> <network-id> <site-id>');
  }
  process.stdout.write(`${JSON.stringify(await resolver(networkId, siteId, siteArtifactRoot(networkId, siteId)))}\n`);
}

if (require.main === module) {
  void main();
}
