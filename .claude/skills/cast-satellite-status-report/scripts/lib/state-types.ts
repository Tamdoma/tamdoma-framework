import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { resolveRepoPathField } from '../../../../hooks/infrastructure/paths';
import { stableJson } from './hash';
import { haltCodes, StatusHalt } from './halt-codes';

// Schema-as-truth: these interfaces manually mirror data/network-state.schema.json.
export const stateModelVersion = '1.0.0';
export const rendererSkillVersion = '1.0.0';

export type StatusMode = 'per-network' | 'dry-run';
export type PartialRenderLayer = 'gather' | 'render';
export type RiskSeverity = 'mitigated' | 'accepted' | 'attention';
export type NetworkLifecycleState = 'pending' | 'planning' | 'building' | 'audited' | 'awaiting_approval' | 'approved' | 'deploying' | 'live' | 'halted' | 'tearing_down' | 'cooldown' | 'archived' | 'aborted';
export type SiteLifecycleState = 'planned' | 'building' | 'built' | 'audited' | 'awaiting_approval' | 'approved' | 'domain_ready' | 'deploying' | 'live' | 'handed_off' | 'halted' | 'tearing_down' | 'archived' | 'aborted';

export interface StatusHandoff {
  $schema: 'handoff-v1';
  inputs: {
    mode?: StatusMode;
    network_id: string;
    network_root: string;
    network_config_path?: string;
    ledger_path?: string;
    operator_ds_root?: string;
    ds_root_override?: string;
    frozen_time_iso?: string;
    simulate_locked_write?: boolean;
  };
  outputs: {
    output_path?: string;
    log_path?: string;
  };
}

export interface ResolvedPaths {
  networkConfigPath: string;
  ledgerPath: string;
  outputPath: string;
  logPath?: string;
  dsRoot: string;
  tokensPath: string;
  designSystemPath: string;
}

export interface PartialRenderSite {
  site_id: string;
  error_class: string;
  error_message: string;
  source_artifact: string;
  layer: PartialRenderLayer;
}

export interface SiteState {
  site_id: string;
  site_type: string;
  current_state: SiteLifecycleState;
  domain_name: string | null;
  live_url: string | null;
  artifact_root: string;
  business_name: string;
  tone: string;
  biography: string;
  deploy_summary: string;
  audit_status: string;
  drip_summary: string;
  next_recommended_action: string;
  halt_reason: string | null;
  warnings: string[];
}

export interface RiskEvidenceLink {
  label: string;
  anchor: string;
}

export interface RiskEntry {
  class: string;
  severity: RiskSeverity;
  label: string;
  evidence: {
    summary: string;
    source_links: RiskEvidenceLink[];
  };
}

export interface NetworkState {
  _state_model_version: '1.0.0';
  network_id: string;
  network_state: NetworkLifecycleState;
  generated_at: string;
  config: {
    industry: string;
    city: string;
    region: string;
    package_size: number;
    package_tier: string;
    cross_link_mode: string;
  };
  sites: SiteState[];
  risks: RiskEntry[];
  partial_render: {
    sites: PartialRenderSite[];
  };
}

export interface RenderFragments {
  networkHeader: string;
  siteTable: string;
  perSiteCards: string;
  maintenance: string;
  riskRegister: string;
}

export interface WriteResult {
  written: boolean;
  output_path: string;
  reason: string;
  renderer_content_hash: string;
}

export function readHandoff(pathArg: string): StatusHandoff {
  if (pathArg.length === 0) throw new StatusHalt(haltCodes.missingInput, 'handoff_path');
  const handoff = readJson<StatusHandoff>(pathArg);
  if (handoff.$schema !== 'handoff-v1') throw new StatusHalt(haltCodes.invalidHandoff, pathArg);
  return handoff;
}

export function resolvePaths(handoff: StatusHandoff): ResolvedPaths {
  if (handoff.inputs.ds_root_override !== undefined && process.env.NODE_ENV !== 'test') {
    throw new StatusHalt(haltCodes.dsRootOverrideOutsideTestMode, handoff.inputs.ds_root_override);
  }
  if (handoff.inputs.simulate_locked_write === true && process.env.NODE_ENV !== 'test') {
    throw new StatusHalt(haltCodes.simulateLockedWriteOutsideTestMode, handoff.inputs.network_id);
  }
  const networkId = handoff.inputs.network_id;
  const networkRoot = resolveRepoPathField(handoff.inputs.network_root);
  const dsRoot = resolveRepoPathField(handoff.inputs.ds_root_override || handoff.inputs.operator_ds_root || join('.claude', 'shared', 'design-systems', '_operator'));
  return {
    networkConfigPath: handoff.inputs.network_config_path === undefined ? join(networkRoot, 'network-config.json') : resolveRepoPathField(handoff.inputs.network_config_path),
    ledgerPath: handoff.inputs.ledger_path === undefined ? join(networkRoot, 'ledger.json') : resolveRepoPathField(handoff.inputs.ledger_path),
    outputPath: handoff.outputs.output_path === undefined ? resolveRepoPathField(join('seo', 'satellite-network', networkId, 'STATUS.html')) : resolveRepoPathField(handoff.outputs.output_path),
    ...(handoff.outputs.log_path === undefined ? {} : { logPath: resolveRepoPathField(handoff.outputs.log_path) }),
    dsRoot,
    tokensPath: join(dsRoot, 'tokens.yaml'),
    designSystemPath: join(dsRoot, 'design-system.md')
  };
}

export function readJson<T>(path: string): T {
  if (!existsSync(path)) throw new StatusHalt(haltCodes.missingInput, path);
  const text = readFileSync(path, 'utf8');
  try {
    return JSON.parse(text) as T;
  } catch (error) {
    if (error instanceof SyntaxError) throw new StatusHalt(haltCodes.missingInput, `${path}:${error.message}`);
    throw error;
  }
}

export function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJson(value));
}

export function exists(path: string): boolean {
  return existsSync(path);
}
