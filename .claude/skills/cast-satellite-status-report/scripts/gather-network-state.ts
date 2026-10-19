#!/usr/bin/env bun

import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020';
import { haltCodes, ArtifactJsonParseError, ArtifactValidationError, MissingRequiredFieldError, StatusHalt } from './lib/halt-codes';
import { skillDataPath } from './lib/paths';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { networkArtifactRoot, siteArtifactRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { parseReviewEnvelopeValue, parseSiteReviewValue, reviewFreshnessSync, siteReviewPath, ReviewRecordHalt, type RenderedReviewEnvelope } from '../../_shared/libraries/satellite-review-records';
import { readHandoff, readJson, resolvePaths, stateModelVersion, type NetworkLifecycleState, type NetworkState, type PartialRenderSite, type RiskEntry, type SiteLifecycleState, type SiteReviewBlock, type SiteState, type StatusHandoff } from './lib/state-types';

interface NetworkConfig {
  client: { industry: string };
  geography: { city: string; region: string };
  package: { size: number; tier: string };
  cross_link_mode: string;
}

interface Ledger {
  network_id: string;
  current_state: NetworkLifecycleState;
  tear_down_state?: string;
  sites: Array<{
    site_id: string;
    site_type: string;
    current_state: SiteLifecycleState;
    artifact_root: string;
    domain: null | { name: string; status: string };
    live_url?: string;
    deploy_log?: string;
  }>;
  phase_log: Array<{ site_id: string | null; error: string | null; phase: string; status: string }>;
}

interface PersonaArtifact {
  business_name: string;
  tone?: string;
  biography?: string;
}

interface DeployArtifact {
  deployment_id?: string;
  live_url?: string;
  cf_account_label?: string;
}

interface AuditArtifact {
  overall_status?: string;
  halt_code?: string;
}

interface DripProposalArtifact {
  sites?: Array<{ site_id?: string; new_articles?: Array<{ title?: string }>; refresh_without_rewrite?: unknown[] }>;
}

interface RiskDefaults {
  _rules_version: string;
  rules: RiskEntry[];
}

const personaSchema = {
  type: 'object',
  required: ['business_name'],
  additionalProperties: true,
  properties: {
    business_name: { type: 'string', minLength: 1 },
    tone: { type: 'string' },
    biography: { type: 'string' }
  }
};

const deploySchema = {
  type: 'object',
  additionalProperties: true,
  properties: {
    deployment_id: { type: 'string' },
    live_url: { type: 'string' },
    cf_account_label: { type: 'string' }
  }
};

const auditSchema = {
  type: 'object',
  additionalProperties: true,
  properties: {
    overall_status: { type: 'string' },
    halt_code: { type: 'string' }
  }
};

// The cadence engine writes one network-level proposal; the site summary comes
// from that site's entry, not a per-site suggestion file.
const dripSchema = {
  type: 'object',
  additionalProperties: true,
  properties: {
    sites: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: true,
        properties: {
          site_id: { type: 'string' },
          new_articles: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: true,
              properties: { title: { type: 'string' } }
            }
          }
        }
      }
    }
  }
};

const ajv = new Ajv2020({ strict: false, allErrors: true });

const artifactValidators = new Map<object, ValidateFunction>([
  [personaSchema, ajv.compile(personaSchema)],
  [deploySchema, ajv.compile(deploySchema)],
  [auditSchema, ajv.compile(auditSchema)],
  [dripSchema, ajv.compile(dripSchema)]
]);

const stateValidators = new Map<string, { mtimeMs: number; size: number; validate: ValidateFunction }>();

export function gatherNetworkState(handoff: StatusHandoff): NetworkState {
  const paths = resolvePaths(handoff);
  const config = readJson<NetworkConfig>(paths.networkConfigPath);
  const ledger = readJson<Ledger>(paths.ledgerPath);
  const envelope = readReviewEnvelope(networkArtifactRoot(ledger.network_id));
  const partials: PartialRenderSite[] = [];
  const proposal = readOptionalArtifact<DripProposalArtifact>(join(paths.networkRoot, 'drip-proposal.json'), dripSchema, ledger.network_id, partials);
  const generatedAt = handoff.inputs.frozen_time_iso || new Date().toISOString();
  const sites = ledger.sites.map((site): SiteState => {
    const siteRoot = resolveSiteRoot(paths.networkRoot, ledger.network_id, site);
    try {
      return gatherSite(site, ledger, siteRoot, envelope, partials, proposal);
    } catch (error) {
      if (error instanceof ArtifactJsonParseError || error instanceof ArtifactValidationError || error instanceof MissingRequiredFieldError) {
        partials.push({
          site_id: site.site_id,
          error_class: error.code,
          error_message: error.message,
          source_artifact: siteRoot,
          layer: 'gather'
        });
        return fallbackSite(site, siteRoot, error.message);
      }
      throw error;
    }
  });
  const state: NetworkState = {
    _state_model_version: stateModelVersion,
    network_id: ledger.network_id,
    network_state: ledger.current_state,
    teardown: ledger.tear_down_state ?? null,
    generated_at: generatedAt,
    config: {
      industry: config.client.industry,
      city: config.geography.city,
      region: config.geography.region,
      package_size: config.package.size,
      package_tier: config.package.tier,
      cross_link_mode: config.cross_link_mode
    },
    sites,
    risks: readRiskDefaults(),
    partial_render: { sites: partials }
  };
  validateState(state);
  return state;
}

// The review envelope lives at <network_root>/08-review/repairs.json; the
// report reads it read-only through the domain-owned parser. Absent envelope
// means a 0.3.0-contract network: every site's review block renders null.
function readReviewEnvelope(networkRoot: string): RenderedReviewEnvelope | null {
  const envelopePath = join(networkRoot, '08-review', 'repairs.json');
  if (!existsSync(envelopePath)) return null;
  return parseReviewEnvelopeValue(JSON.parse(readFileSync(envelopePath, 'utf8')));
}

function gatherSiteReview(site: Ledger['sites'][number], siteRoot: string, envelope: RenderedReviewEnvelope | null, partials: PartialRenderSite[]): SiteReviewBlock | null {
  const result = envelope?.review_results.find((entry) => entry.site_id === site.site_id) ?? null;
  if (result === null) return null;
  const failures: string[] = [];
  if (existsSync(siteReviewPath(siteRoot))) {
    try {
      const review = parseSiteReviewValue(JSON.parse(readFileSync(siteReviewPath(siteRoot), 'utf8')));
      failures.push(...review.p1.filter((entry) => entry.result === 'fail').map((entry) => `p1 ${entry.url_path} @${entry.width}: ${entry.evidence.map((evidence) => evidence.note).join('; ') || 'no evidence'}`));
      failures.push(...review.p2.filter((entry) => entry.result === 'fail').map((entry) => `p2 ${entry.page_kind} ${entry.region}: ${entry.evidence.map((evidence) => evidence.note).join('; ') || 'no evidence'}`));
    } catch (error) {
      if (error instanceof ReviewRecordHalt || error instanceof SyntaxError) {
        partials.push({
          site_id: site.site_id,
          error_class: 'SITE_REVIEW_INVALID',
          error_message: error instanceof Error ? error.message : String(error),
          source_artifact: siteReviewPath(siteRoot),
          layer: 'gather'
        });
      } else {
        throw error;
      }
    }
  }
  return {
    result: result.result,
    evidence_path: result.evidence_path,
    freshness: reviewFreshnessSync(siteRoot, result),
    domain_name: site.domain?.name || null,
    failures
  };
}

function gatherSite(site: Ledger['sites'][number], ledger: Ledger, siteRoot: string, envelope: RenderedReviewEnvelope | null, partials: PartialRenderSite[], proposal: DripProposalArtifact | null): SiteState {
  const personaPath = join(siteRoot, '01-persona', 'persona.json');
  const persona = readArtifact<PersonaArtifact>(personaPath, personaSchema);
  const deploy = readOptionalArtifact<DeployArtifact>(join(siteRoot, '09-deploy', 'deploy_log.json'), deploySchema, site.site_id, partials);
  const audit = readOptionalArtifact<AuditArtifact>(join(siteRoot, '08-audit', 'deploy-readiness.json'), auditSchema, site.site_id, partials);
  const siteLog = ledger.phase_log.filter((entry) => entry.site_id === site.site_id);
  const latestByPhase = new Map<string, number>();
  siteLog.forEach((entry, index) => {
    latestByPhase.set(entry.phase, index);
  });
  const halt = siteLog.filter((entry, index) => entry.status === 'failed' && latestByPhase.get(entry.phase) === index).at(-1)?.error || null;
  return {
    site_id: site.site_id,
    site_type: site.site_type,
    current_state: site.current_state,
    domain_name: site.domain?.name || null,
    live_url: deploy?.live_url || site.live_url || null,
    artifact_root: siteRoot,
    business_name: persona.business_name,
    tone: persona.tone || 'not recorded',
    biography: persona.biography || 'not recorded',
    deploy_summary: deploy === null ? 'not yet deployed' : `${deploy.deployment_id || 'deployment'} on ${deploy.cf_account_label || 'account'}`,
    audit_status: audit?.overall_status || 'audit pending',
    drip_summary: dripSummary(proposal, site.site_id),
    next_recommended_action: nextAction(site.current_state, halt, audit?.overall_status || null, ledger.network_id, ledger.current_state, ledger.tear_down_state ?? null),
    halt_reason: halt,
    warnings: partials.filter((entry) => entry.site_id === site.site_id).map((entry) => entry.error_message),
    review: gatherSiteReview(site, siteRoot, envelope, partials)
  };
}

function fallbackSite(site: Ledger['sites'][number], siteRoot: string, message: string): SiteState {
  return {
    site_id: site.site_id,
    site_type: site.site_type,
    current_state: site.current_state,
    domain_name: site.domain?.name || null,
    live_url: null,
    artifact_root: siteRoot,
    business_name: 'partial render',
    tone: 'partial render',
    biography: 'partial render',
    deploy_summary: 'partial render',
    audit_status: 'partial render',
    drip_summary: 'partial render',
    next_recommended_action: 'Inspect malformed source artifact',
    halt_reason: message,
    warnings: [message],
    review: null
  };
}

function readArtifact<T>(path: string, schema: object): T {
  if (!existsSync(path)) throw new MissingRequiredFieldError('ARTIFACT_MISSING', path);
  try {
    const artifact = JSON.parse(readFileSync(path, 'utf8')) as T;
    validateArtifact(path, artifact as object, schema);
    return artifact;
  } catch (error) {
    if (error instanceof SyntaxError) throw new ArtifactJsonParseError('ARTIFACT_JSON_PARSE_FAILED', `${path}:${error.message}`);
    throw error;
  }
}

function readOptionalArtifact<T>(path: string, schema: object, siteId: string, partials: PartialRenderSite[]): T | null {
  if (!existsSync(path)) return null;
  try {
    return readArtifact<T>(path, schema);
  } catch (error) {
    if (error instanceof ArtifactJsonParseError || error instanceof ArtifactValidationError || error instanceof MissingRequiredFieldError) {
      partials.push({
        site_id: siteId,
        error_class: error.code,
        error_message: error.message,
        source_artifact: path,
        layer: 'gather'
      });
      return null;
    }
    throw error;
  }
}

function validateArtifact(path: string, artifact: object, schema: object): void {
  const validate = artifactValidators.get(schema);
  if (validate === undefined || !validate(artifact)) throw new ArtifactValidationError('ARTIFACT_VALIDATION_FAILED', `${path}:${ajv.errorsText(validate?.errors ?? null)}`);
}

function dripSummary(proposal: DripProposalArtifact | null, siteId: string): string {
  const entry = proposal?.sites?.find((site) => site.site_id === siteId);
  if (entry === undefined) return 'drip pending';
  const titles = (entry.new_articles ?? []).map((idea) => idea.title ?? '').filter((title) => title.length > 0);
  const refreshes = (entry.refresh_without_rewrite ?? []).length;
  return titles.slice(0, 3).join(', ') || (refreshes > 0 ? `${refreshes} refresh ideas` : 'drip scheduled');
}

// Teardown owns the site's next move while it is in flight, so lifecycle
// recommendations would send the operator into a torn-down site.
const teardownStatesInFlight: ReadonlySet<string> = new Set(['stage_1_running', 'cooldown', 'stage_2_running', 'stage_2_failed', 'archived']);

function resolveSiteRoot(networkRoot: string, networkId: string, site: Ledger['sites'][number]): string {
  const canonical = siteArtifactRoot(networkId, site.site_id);
  return [
    canonical,
    resolveRepoPathField(site.artifact_root),
    join(networkRoot, 'sites', site.site_id)
  ].find(existsSync) ?? canonical;
}

function nextAction(siteState: string, haltReason: string | null, auditStatus: string | null, networkId: string, networkState: NetworkLifecycleState, teardown: string | null): string {
  if (teardown !== null && teardownStatesInFlight.has(teardown)) return `Teardown ${teardown}`;
  if (haltReason !== null || siteState === 'halted' || siteState === 'aborted') return 'Resolve halt reason';
  if (auditStatus === 'fail' || auditStatus === 'blocked') return 'Review audit failure';
  if (auditStatus === 'pass' && (siteState === 'audited' || siteState === 'awaiting_approval' || siteState === 'approved')) {
    return networkState === 'approved' || networkState === 'deploying' || networkState === 'live' ? 'Proceed to domain purchase and deploy' : `Await operator approval: /admin-satellite-approve ${networkId}`;
  }
  if (siteState === 'domain_ready') return 'Deploy site';
  if (siteState === 'handed_off' || siteState === 'live') return 'Monitor maintenance cadence';
  return 'Continue build sequence';
}

function readRiskDefaults(): RiskEntry[] {
  const defaults = readJson<RiskDefaults>(skillDataPath('risk-register-defaults.json'));
  if (defaults._rules_version !== '1.0.0') throw new StatusHalt(haltCodes.rulesVersionDrift, defaults._rules_version);
  return defaults.rules;
}

function validateState(state: NetworkState): void {
  const path = skillDataPath('network-state.schema.json');
  const { mtimeMs, size } = statSync(path);
  const cached = stateValidators.get(path);
  const entry = cached !== undefined && cached.mtimeMs === mtimeMs && cached.size === size
    ? cached
    : { mtimeMs, size, validate: new Ajv2020({ strict: false, allErrors: true }).compile(readJson<object>(path)) };
  if (entry !== cached) stateValidators.set(path, entry);
  if (!entry.validate(state)) throw new StatusHalt(haltCodes.networkStateModelVersionDrift, ajv.errorsText(entry.validate.errors));
}

if (import.meta.main) {
  console.log(JSON.stringify(gatherNetworkState(readHandoff(Bun.argv[2] || '')), null, 2));
}
