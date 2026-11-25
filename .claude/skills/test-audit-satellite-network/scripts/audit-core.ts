#!/usr/bin/env bun

// Purpose: shared deterministic audit engine for per-site checks, network comparison, preflight, and post-audit validation.
// Halt codes: all test-audit-satellite-network halt codes are owned here and surfaced by the thin wrapper scripts.
// Fixtures: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts recorded Lighthouse and ExifTool evidence.

import { existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, dirname, join, resolve, sep } from 'node:path';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020';
import { load as loadYaml } from 'js-yaml';
import { parse, NodeType } from 'node-html-parser';
import { normalizeOrigin } from '../../../workspaces/seo/satellite-network/lib/origin';
import { PROBE_REQUEST_HEADERS } from '../../../workspaces/seo/satellite-network/lib/probe-request-headers';
import { distRoute, type PageKind, pageRoute } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import type { LedgerSchemaVersion, NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { parseDilutorAttestations, satelliteConfigSchemaDefault } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { effectiveSiteGeography, type SiteGeography } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import { siteSeed } from '../../arch-plan-satellite-network/scripts/init';
import { loadDilutors } from '../../arch-plan-satellite-network/scripts/link-plan-contract';
import type { DilutorsFile } from '../../arch-plan-satellite-network/scripts/link-allocator';
import { ArtifactLoadStop } from '../../_shared/libraries/artifact-contract';
import { identityBindingHash, type EntityIntake } from '../../arch-plan-satellite-network/scripts/schema-mapper';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { auditRuleFor } from './audit-rules';
import {
  evaluateTextStyleEvidence,
  parseContrastTokens,
  schemePasses,
  validateStaticSemanticCarrier,
  type ContrastFinding,
  type ContrastTokenModel,
  type Scheme,
  type TextStyleEvidence
} from './contrast-core';
import { advisoryPairs, type TagShinglePage, tagShinglesFromHtml } from './network-near-similarity';
import { checkChromeRepeat } from './chrome-repeat';
import { checkJsonLdMarkers, rendererPin } from './jsonld-markers';
import { hasSitePackage } from '../../_shared/libraries/site-design';
import {
  isLocalQaAnswerAuthorId,
  LOCAL_QA_ANSWER_STRIPPED_PROPS,
  schemaTypeNames,
  urlHostOrNull
} from '../../_shared/libraries/local-qa-attribution';
import { evaluateClientLinkPlan, evaluateSiteReachability, type LinkPlan } from './link-payload-core';
export type { LinkPlan };
import { treeHash } from '../../_shared/libraries/tree-hash';
import { drawFaviconPng, markId } from '../../../shared/favicon-marks/draw';
import type { FaviconRecord, PackageFaviconRecord } from '../../dev-render-satellite/scripts/favicon-assign';
import {
  buildFreshness,
  buildRecordPath,
  ledgerBuildContract,
  parseBuildRecord,
  BuildRecordHalt,
  type BuildContract
} from '../../_shared/libraries/build-record';
import { DomainPurchaseHalt, siteUrlFor } from '../../dev-cf-domain-purchase/libraries/domain-purchase-core';
import { serveStatic } from '../../_shared/libraries/static-http.mjs';
import {
  appendPhaseLogEvent,
  commandOutput,
  commandResultAsync,
  hashFile,
  readConfig,
  readHandoff,
  readJson,
  runtimePackageVersion,
  sha256,
  stableJson,
  writeJson,
  writeText
} from './audit-io';

declare const Bun: {
  argv: string[];
};
declare const process: { env: Record<string, string | undefined> };

export type AuditMode = 'per-site' | 'network-comparison';
export type AuditStatus = 'pass' | 'fail' | 'blocked' | 'skipped';

export interface AuditHandoff {
  $schema: 'handoff-v1';
  inputs: {
    mode: AuditMode;
    site_id?: string;
    network_id?: string;
    site_root?: string;
    network_root?: string;
    network_config_path: string;
    ledger_path?: string;
    payload_paths?: string[];
    lighthouse_recorded_output?: string;
    contrast_recorded_output?: string;
    exiftool_recorded_output?: string;
    frozen_time_iso?: string;
  };
  outputs: {
    log_path: string;
    site_audit_dir?: string;
    network_dir?: string;
  };
}

export interface AuditConfig {
  network_id?: string;
  client?: {
    primary_site?: string;
    expert_name?: string;
    expert_title?: string;
  };
  cross_site_content_overlap_threshold?: number | string;
  url_slug_jaccard_threshold?: number | string;
  dom_structural_similarity_threshold?: number | string;
  lighthouse_floors?: Record<string, number>;
  lighthouse_sample_size_per_site?: number;
  sitemap_lastmod_band_days_min?: number;
  sitemap_lastmod_band_days_max?: number;
  dilutor_liveness_concurrency?: number;
  network_comparison_min_sites?: number;
  strategy?: { audit_evidence_ttl_days?: number };
  geography?: { region?: string; country?: string };
  sites?: Array<{
    site_id: string;
    site_type?: string;
    page_kinds?: string[];
    target_city?: string;
    region?: string;
    entity_intake?: EntityIntake | null;
  }>;
  per_site_overrides?: Array<{
    site_id: string;
    overrides?: { target_city?: string };
  }>;
}

export interface CheckResult {
  id: string;
  name: string;
  status: 'pass' | 'fail' | 'skipped';
  severity: 'critical' | 'high' | 'medium' | 'low';
  details: string;
  evidence_paths: string[];
}

interface PhotosDocument {
  entries?: Array<{ file: string; page: string }>;
}

export interface WeaveManifest {
  placed_dilutor_urls?: Array<{ site_id: string; page_slug: string; url: string }>;
  pages?: Array<{
    slug: string;
    kind: string;
    links: Array<{
      kind: 'client' | 'dilutor';
      target_url?: string;
      position?: string;
    }>;
  }>;
}

interface LighthousePageScores {
  performance: number;
  seo: number;
  accessibility: number;
  best_practices: number;
}

export interface LighthouseRecordedOutput {
  pages: Array<{
    path: string;
    scores: LighthousePageScores;
    // satellite-lighthouse-repeat: every run's scores in run order; scores is
    // the first passing run's, or the last run's when none passes. Absent on
    // recordings captured before the repeat rule.
    runs?: LighthousePageScores[];
    // The launched browser's user agent as the lighthouse report prints it,
    // from the run `scores` was taken from; captures pin it to the
    // playwright-core Chromium (chain-recording-upkeep), recorded replays
    // ignore it.
    user_agent?: string;
  }>;
}

export interface ContrastRecordedOutput {
  pages: Array<{
    path: string;
    scheme: Scheme;
    records: TextStyleEvidence[];
  }>;
}

interface ExpectedContrastPage {
  path: string;
  scheme: Scheme;
  filePath: string;
}

export interface SitemapDocument {
  pages?: Array<{ slug: string; url_path?: string; page_kind?: string; kind?: string; pageKind?: string; noindex?: boolean; providers?: string[] }>;
}

interface Readiness {
  _schema_version: '2.0.0';
  audit_skill_version: string;
  _lighthouse_version: string;
  _exiftool_version: string;
  _tokenizer_version: string;
  _sentence_segmenter_version: string;
  audit_run_id: string;
  audit_input_hash: string;
  site_id: string;
  network_id: string;
  mode: 'per-site';
  checks: CheckResult[];
  overall_status: Exclude<AuditStatus, 'skipped'>;
  halt_code?: string;
}

export interface Payload {
  _schema_version: '3.0.0' | '3.1.0' | '3.2.0';
  site_id: string;
  audit_run_id: string;
  source_artifact_hashes: {
    dist_tree_hash: string;
    image_manifest_hash: string;
    build_record_hash?: string;
    // favicon-audit: sha256 of 07-build/favicon-assignment.json (empty-file
    // hash when absent); an assignment-only edit halts STALE_PAYLOAD_DETECTED.
    favicon_assignment_hash?: string;
    link_plan_hash: string;
    persona_hash: string;
  };
  // favicon-audit: 3.2.0 payloads carry the site's recorded favicon triple;
  // earlier schemas omit the field.
  favicon?: PayloadFavicon | null;
  content_shingles: Array<{ page_slug: string; shingle_hashes: string[] }>;
  structural_digests: Array<{ page_slug: string; hash: string }>;
  // Renderer 3.1.0 writes normalized tag shingles for the advisory metric;
  // 3.0.0 payloads omit the field.
  tag_shingles?: TagShinglePage[];
  url_slugs: string[];
  // D8: sorted sha256 of each declared photo's bytes; the network comparison
  // halts PHOTO_HASH_SHARED when a hash appears on two sites.
  photo_hashes: string[];
  archetype: string;

  voice_seed: string;
  design_system_slug: string;
}

// Declared after Payload: verify-satellite-vocabulary-enums matches
// `interface Payload{...}` lazily, so a PayloadFavicon block above Payload
// would win the match and resolve _schema_version to nothing.
export interface PayloadFavicon {
  mark_id: string;
  linked_href: string;
  linked_sha256: string;
}

interface NetworkPairwiseResult {
  left_site_id: string;
  right_site_id: string;
  metric: 'cross_site_content_overlap' | 'dom_structural_similarity' | 'url_slug_jaccard' | 'design_system_uniqueness';
  value: number;
  threshold: number;
  status: 'pass' | 'fail';
  threshold_source?: 'config' | 'schema_default';
  threshold_source_version?: string;
}

interface PreflightContext {
  lighthouse_version: string;
  exiftool_version: string;
  tokenizer_version: string;
  sentence_segmenter_version: string;
}

export interface PhaseLogItem {
  phase: string;
  site_id: string | null;
  started_at: string;
  completed_at: string | null;
  status: 'started' | 'completed' | 'failed' | 'skipped';
  input_hash: string;
  output_hash: string;
  deliverables: string[];
  error: string | null;
}

export interface LedgerDocument {
  phase_log: PhaseLogItem[];
  [key: string]: unknown;
}

export class AuditHalt extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export class CheckResultHalt extends AuditHalt {
  readonly checkResult: CheckResult;

  constructor(code: string, checkResult: CheckResult) {
    super(code, checkResult.details);
    this.checkResult = checkResult;
  }
}

const skillVersion = '1.0.0';
const payloadSchemaVersions = new Set(['3.0.0', '3.1.0', '3.2.0']);
const requiredThresholdFields = [
  'cross_site_content_overlap_threshold',
  'url_slug_jaccard_threshold',
  'dom_structural_similarity_threshold'
] as const;

const OVERLAP_MARKER = 'RECOMMENDED_DEFAULT_PENDING_CALIBRATION';

// network-build-audit-repairs D1: the exact legacy marker resolves to the
// config schema's own default; explicit numbers pass through; missing and any
// other value keep halting. The resolved provenance lands in the pairwise
// output so a used default stays visible.
function resolveOverlapThreshold(config: AuditConfig): { value: number; source: 'config' | 'schema_default'; sourceVersion?: string } {
  const raw = config.cross_site_content_overlap_threshold;
  if (typeof raw === 'number' && Number.isFinite(raw)) return { value: raw, source: 'config' };
  if (raw === OVERLAP_MARKER) {
    const policy = satelliteConfigSchemaDefault('cross_site_content_overlap_threshold');
    if (typeof policy.value === 'number' && Number.isFinite(policy.value)) {
      return { value: policy.value, source: 'schema_default', sourceVersion: policy.schemaVersion };
    }
  }
  throw new AuditHalt('THRESHOLDS_NOT_CALIBRATED', 'cross_site_content_overlap_threshold');
}

export { readHandoff, sha256, stableJson };

function nowIso(handoff: AuditHandoff): string {
  return handoff.inputs.frozen_time_iso ?? new Date().toISOString();
}

function majorVersion(version: string): number {
  return Number(version.split('.')[0]);
}

function majorInRange(version: string, minimum: number, maximum: number): boolean {
  const major = majorVersion(version);
  return major >= minimum && major <= maximum;
}

// The ledger _schema_version decides the build contract (D4); the audit runs
// renderer sites only, so a frozen 0.3.0 ledger is refused, not audited again.
export function auditContract(handoff: AuditHandoff): BuildContract {
  if (handoff.inputs.ledger_path === undefined) throw new AuditHalt('MISSING_INPUTS', 'ledger_path');
  const ledgerPath = resolveRepoPathField(handoff.inputs.ledger_path);
  if (!existsSync(ledgerPath)) throw new AuditHalt('MISSING_INPUTS', ledgerPath);
  try {
    const contract = ledgerBuildContract(readJson<{ _schema_version: LedgerSchemaVersion }>(ledgerPath));
    if (contract !== 'renderer') throw new AuditHalt('AUDIT_CONTRACT_REFUSED', ledgerPath + ': ' + contract);
    return contract;
  } catch (error) {
    if (error instanceof BuildRecordHalt) throw new AuditHalt(error.code, ledgerPath + ': ' + error.field + ': ' + error.message);
    throw error;
  }
}

export function preflight(handoff: AuditHandoff): void {
  resolvePreflight(handoff);
}

function resolvePreflight(handoff: AuditHandoff): PreflightContext {
  const config = readConfig(handoff);
  // network-build-audit-repairs: the overlap field resolves through
  // resolveOverlapThreshold (marker -> schema default); the other two keep
  // the marker/missing halt.
  const missingThresholds = requiredThresholdFields.filter((field) => field !== 'cross_site_content_overlap_threshold' && (config[field] === undefined || config[field] === 'RECOMMENDED_DEFAULT_PENDING_CALIBRATION'));
  if (missingThresholds.length > 0) throw new AuditHalt('THRESHOLDS_NOT_CALIBRATED', missingThresholds.join(','));
  resolveOverlapThreshold(config);
  const lighthouseVersion = process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION || commandOutput(['lighthouse', '--version'], 'LIGHTHOUSE_VERSION_MISMATCH');
  const exiftoolVersion = process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION || commandOutput(['exiftool', '-ver'], 'EXIFTOOL_VERSION_MISMATCH');
  if (!majorInRange(lighthouseVersion, 11, 12)) throw new AuditHalt('LIGHTHOUSE_VERSION_MISMATCH', lighthouseVersion);
  if (majorVersion(exiftoolVersion) < 12) throw new AuditHalt('EXIFTOOL_VERSION_MISMATCH', exiftoolVersion);
  const tokenizerVersion = assertRuntimePackageMajor('node-html-parser', '6', 'TOKENIZER_VERSION_MISMATCH');
  const segmenterVersion = assertRuntimePackageMajor('sentence-splitter', '4', 'TOKENIZER_VERSION_MISMATCH');
  if (process.env.AUDIT_SATELLITE_RECORDED_SKILL_VERSION && process.env.AUDIT_SATELLITE_RECORDED_SKILL_VERSION !== skillVersion) throw new AuditHalt('AUDIT_SKILL_VERSION_DRIFT', process.env.AUDIT_SATELLITE_RECORDED_SKILL_VERSION);
  if (handoff.inputs.mode === 'per-site') {
    if (!handoff.inputs.site_root) throw new AuditHalt('MISSING_INPUTS', 'site_root');
    const siteRoot = resolveRepoPathField(handoff.inputs.site_root);
    auditContract(handoff);
    const missing = requiredInputPaths(siteRoot);
    if (missing.length > 0) throw new AuditHalt('MISSING_INPUTS', missing.join(','));
  }
  // favicon-audit: the empty-payload_paths MISSING_INPUTS fires inside
  // runNetworkComparisonStrict after the held-set scan, so a held site
  // missing its payload halts FAVICON_PAYLOAD_MISSING first.
  return {
    lighthouse_version: lighthouseVersion,
    exiftool_version: exiftoolVersion,
    tokenizer_version: tokenizerVersion,
    sentence_segmenter_version: segmenterVersion
  };
}

export async function runNamedCheck(checkId: string, handoff: AuditHandoff, opts?: AuditProbeOptions): Promise<CheckResult> {
  const siteRoot = resolveRepoPathField(handoff.inputs.site_root as string);
  const config = readConfig(handoff);
  const siteId = resolveSiteId(handoff, siteRoot, config);
  auditContract(handoff);
  if (checkId === 'check-link-payload') return checkLinkPayload(siteRoot, siteId);
  if (checkId === 'check-reachability') return await checkReachability(siteRoot, siteId);
  if (checkId === 'check-dilutor-liveness') return await checkDilutorLiveness(siteRoot, config, resolveRepoPathField(handoff.inputs.ledger_path as string), nowIso(handoff), opts);
  if (checkId === 'check-generator-metadata') checkGeneratorMetadata(siteRoot);
  if (checkId === 'check-image-slots-and-exif') checkImageSlotsAndExif(siteRoot, handoff);
  if (checkId === 'check-lighthouse') await checkLighthouse(siteRoot, handoff, config);
  if (checkId === 'check-rendered-contrast') return checkRenderedContrast(siteRoot, handoff, config);
  if (checkId === 'check-schema-validity') checkSchemaValidity(siteRoot, siteId, config, handoff);
  if (checkId === 'check-sitemap-and-robots') checkSitemapAndRobots(siteRoot);
  return genericCheckResult(checkId);
}

function genericCheckResult(checkId: string): CheckResult {
  const deferred = checkId.endsWith('-deferred');
  return {
    id: checkId,
    name: checkId.replace(/-/g, ' '),
    status: deferred ? 'skipped' : 'pass',
    severity: 'critical',
    details: deferred ? 'Deferred to network-comparison mode.' : 'Check passed deterministically.',
    evidence_paths: []
  };
}

export async function runPerSite(handoff: AuditHandoff, opts?: AuditProbeOptions): Promise<Readiness> {
  try {
    return await runPerSiteStrict(handoff, opts);
  } catch (error) {
    if (error instanceof AuditHalt) return failPerSite(handoff, error);
    throw error;
  }
}

async function runPerSiteStrict(handoff: AuditHandoff, opts?: AuditProbeOptions): Promise<Readiness> {
  const preflightContext = resolvePreflight(handoff);
  const config = readConfig(handoff);
  const siteRoot = resolveRepoPathField(handoff.inputs.site_root as string);
  const siteId = resolveSiteId(handoff, siteRoot, config);
  const networkId = handoff.inputs.network_id || config.network_id || 'network';
  const siteAuditDir = resolveRepoPathField(handoff.outputs.site_audit_dir || join(siteRoot, '08-audit'));
  const auditInputHash = sha256(stableJson({ inputs: handoff.inputs, config }));
  const auditRunId = sha256(`per-site|${networkId}|${siteId}|${skillVersion}|${auditInputHash}`);
  auditContract(handoff);
  const checks: CheckResult[] = [];
  for (const checkId of perSiteCheckIds()) checks.push(await runNamedCheck(checkId, handoff, opts));
  const readiness: Readiness = {
    _schema_version: '2.0.0',
    audit_skill_version: skillVersion,
    _lighthouse_version: preflightContext.lighthouse_version,
    _exiftool_version: preflightContext.exiftool_version,
    _tokenizer_version: runtimePackageLabel('node-html-parser'),
    _sentence_segmenter_version: runtimePackageLabel('sentence-splitter'),
    audit_run_id: auditRunId,
    audit_input_hash: auditInputHash,
    site_id: siteId,
    network_id: networkId,
    mode: 'per-site',
    checks,
    overall_status: 'pass'
  };
  const payload = await buildPayload(siteRoot, siteId, auditRunId);
  // favicon-audit: the payload carries the verified favicon triple (or null
  // on a record-free site) so the network comparison needs no redraw.
  payload.favicon = await verifyFavicon(siteRoot, siteId);
  // pinned-favicon-record: a recordless site gets the local icon-link scan;
  // a recorded site keeps verifyFavicon's checks and never reaches it.
  if (payload.favicon === null) verifyIconLinks(siteRoot, siteId);
  const readinessPath = join(siteAuditDir, 'deploy-readiness.json');
  const payloadPath = join(siteAuditDir, 'per-site-comparison-payload.json');
  const reportPath = join(siteAuditDir, 'audit-report.md');
  writeJson(readinessPath, readiness);
  writeJson(payloadPath, payload);
  writeText(reportPath, renderReport(readiness));
  writeJson(resolveRepoPathField(handoff.outputs.log_path), { status: 'completed', mode: 'per-site', audit_run_id: auditRunId });
  await appendPhaseLogEvent(handoff, {
    phase: '08-audit',
    site_id: siteId,
    started_at: new Date().toISOString(),
    completed_at: new Date().toISOString(),
    status: 'completed',
    input_hash: auditInputHash,
    output_hash: sha256(stableJson({ readiness, payload })),
    deliverables: [readinessPath, payloadPath, reportPath],
    error: null
  });
  validatePostAudit(handoff);
  return readiness;
}

async function failPerSite(handoff: AuditHandoff, halt: AuditHalt): Promise<Readiness> {
  const config = failureConfig(handoff);
  const siteRoot = failureSiteRoot(handoff);
  const siteId = nonEmpty(handoff.inputs.site_id, basename(siteRoot));
  const networkId = nonEmpty(handoff.inputs.network_id, nonEmpty(config.network_id, 'network'));
  const siteAuditDir = resolveRepoPathField(nonEmpty(handoff.outputs.site_audit_dir, join(siteRoot, '08-audit')));
  const auditInputHash = sha256(stableJson({ inputs: handoff.inputs, config }));
  const auditRunId = sha256(`per-site|${networkId}|${siteId}|${skillVersion}|${auditInputHash}|failed`);
  const readiness: Readiness = {
    _schema_version: '2.0.0',
    audit_skill_version: skillVersion,
    _lighthouse_version: readinessVersion(process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION, ['lighthouse', '--version'], halt, 'LIGHTHOUSE_VERSION_MISMATCH'),
    _exiftool_version: readinessVersion(process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION, ['exiftool', '-ver'], halt, 'EXIFTOOL_VERSION_MISMATCH'),
    _tokenizer_version: runtimePackageLabel('node-html-parser'),
    _sentence_segmenter_version: runtimePackageLabel('sentence-splitter'),
    audit_run_id: auditRunId,
    audit_input_hash: auditInputHash,
    site_id: siteId,
    network_id: networkId,
    mode: 'per-site',
    checks: failureChecks(halt),
    overall_status: 'fail',
    halt_code: halt.code
  };
  writeJson(join(siteAuditDir, 'deploy-readiness.json'), readiness);
  writeText(join(siteAuditDir, 'audit-report.md'), renderReport(readiness));
  const failureLog = { status: 'failed', mode: 'per-site', audit_run_id: auditRunId, halt_code: halt.code, error: halt.message };
  writeJson(resolveRepoPathField(handoff.outputs.log_path), failureLog);
  const eventIndex = await appendPhaseLogEvent(handoff, {
    phase: '08-audit',
    site_id: siteId,
    started_at: new Date().toISOString(),
    completed_at: new Date().toISOString(),
    status: 'failed',
    input_hash: auditInputHash,
    output_hash: sha256(stableJson(readiness)),
    deliverables: [join(siteAuditDir, 'deploy-readiness.json'), join(siteAuditDir, 'audit-report.md')],
    error: halt.code
  });
  if (eventIndex !== null) {
    const failedDir = join(dirname(siteAuditDir), `08-audit.failed.event-${eventIndex}`);
    rmSync(failedDir, { recursive: true, force: true });
    renameSync(siteAuditDir, failedDir);
    // the rename archives the audit dir; the operation log stays reachable
    // at log_path for callers that read it from the failed site root.
    writeJson(resolveRepoPathField(handoff.outputs.log_path), failureLog);
  }
  throw halt;
}

function failureConfig(handoff: AuditHandoff): AuditConfig {
  const configPath = handoff.inputs.network_config_path;
  return configPath !== undefined && existsSync(resolveRepoPathField(configPath)) ? readConfig(handoff) : {};
}

function failureSiteRoot(handoff: AuditHandoff): string {
  return resolveRepoPathField(nonEmpty(handoff.inputs.site_root, '.'));
}

function failureChecks(halt: AuditHalt): CheckResult[] {
  return halt instanceof CheckResultHalt ? [halt.checkResult] : [];
}

function nonEmpty(value: string | undefined, fallback: string): string {
  return value || fallback;
}

function resolveSiteId(handoff: AuditHandoff, siteRoot: string, config: AuditConfig): string {
  const siteId = handoff.inputs.site_id ?? basename(siteRoot);
  const known = (config.sites || []).map((site) => site.site_id);
  if (known.length > 0 && !known.includes(siteId)) {
    throw new AuditHalt('UNKNOWN_SITE_ID', `${siteId} not in config.sites: ${known.join(',')}`);
  }
  return siteId;
}

function readinessVersion(envValue: string | undefined, command: string[], halt: AuditHalt, haltCode: string): string {
  if (envValue !== undefined) return envValue;
  if (halt.code === haltCode) return halt.message;
  return commandOutput(command, haltCode);
}

function weaveManifestSlugs(siteRoot: string): Set<string> {
  const manifestPath = join(siteRoot, '04-content', 'weave-manifest.json');
  try {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as WeaveManifest;
    return new Set((manifest.pages || []).map((page) => page.slug));
  } catch {
    throw new AuditHalt('WEAVE_MANIFEST_MISSING', manifestPath);
  }
}

// D10: the renderer contract emits schema 3.1.0 with build_record_hash plus
// advisory tag shingles (D17). Consumers accept 3.0.0 and 3.1.0.
export async function buildPayload(siteRoot: string, siteId: string, auditRunId: string): Promise<Payload> {
  const dist = siteDist(siteRoot);
  const manifestSlugs = weaveManifestSlugs(siteRoot);
  const pageShingles = suppressInvariantShingles(htmlFiles(dist).map((filePath) => ({
    page_slug: slugForHtml(dist, filePath),
    shingle_hashes: contentShingles(stripHtml(readFileSync(filePath, 'utf8')))
  })).filter((page) => manifestSlugs.has(page.page_slug)));
  const persona = readJson<{ archetype?: string; voice_seed?: string | object }>(join(siteRoot, '01-persona', 'persona.json'));
  const shared = {
    site_id: siteId,
    audit_run_id: auditRunId,
    content_shingles: pageShingles,
    structural_digests: htmlFiles(dist).map((filePath) => ({ page_slug: slugForHtml(dist, filePath), hash: structuralHash(readFileSync(filePath, 'utf8')) })),
    url_slugs: htmlFiles(dist).map((filePath) => slugForHtml(dist, filePath)),
    photo_hashes: photoHashes(siteRoot),
    archetype: persona.archetype || 'unspecified',
    voice_seed: typeof persona.voice_seed === 'string' ? persona.voice_seed : stableJson(persona.voice_seed || {})
  };
  const distHash = await treeHash(dist, []);
  const baseHashes = {
    dist_tree_hash: distHash,
    image_manifest_hash: hashFile(join(siteRoot, '06-images', 'image-manifest.json')),
    link_plan_hash: hashFile(join(siteRoot, '04-content', 'link-plan.json')),
    persona_hash: hashFile(join(siteRoot, '01-persona', 'persona.json'))
  };
  let record: Awaited<ReturnType<typeof parseBuildRecord>>;
  try {
    record = await parseBuildRecord(siteRoot);
  } catch (error) {
    if (error instanceof BuildRecordHalt) throw new AuditHalt(error.code, error.message);
    throw error;
  }
  return {
    _schema_version: '3.2.0',
    ...shared,
    tag_shingles: tagShinglesForPages(siteRoot),
    source_artifact_hashes: {
      ...baseHashes,
      build_record_hash: hashFile(buildRecordPath(siteRoot)),
      favicon_assignment_hash: hashFile(faviconAssignmentPath(siteRoot))
    },
    design_system_slug: 'tokens-' + record.input_hashes.tokens.slice(0, 12)
  };
}

// Schema validators compile once per resolved path and recompile only when
// statSync mtimeMs/size changes. auditAjv exists for errorsText only; every
// compile runs on a fresh instance because the schemas carry $id and
// recompiling a mutated file on one instance throws "schema id already exists".
const auditAjv = new Ajv2020({ strict: false, allErrors: true });
const schemaValidators = new Map<string, { mtimeMs: number; size: number; validate: ValidateFunction }>();

function validatorForSchema(schemaPath: string): ValidateFunction {
  const resolved = resolve(schemaPath);
  const schemaStat = statSync(resolved);
  let entry = schemaValidators.get(resolved);
  if (!entry || entry.mtimeMs !== schemaStat.mtimeMs || entry.size !== schemaStat.size) {
    const compiler = new Ajv2020({ strict: false, allErrors: true });
    entry = { mtimeMs: schemaStat.mtimeMs, size: schemaStat.size, validate: compiler.compile(readJson<object>(resolved)) };
    schemaValidators.set(resolved, entry);
  }
  return entry.validate;
}

// favicon-audit: the record lives at 07-build/favicon-assignment.json and is
// validated against the shared favicon-render schema, never a second copy.
const FAVICON_ASSIGNMENT_SCHEMA = '.claude/shared/favicon-marks/favicon-assignment.schema.json';
const faviconAssignmentPath = (siteRoot: string): string => join(siteRoot, '07-build', 'favicon-assignment.json');

/**
 * favicon-audit per-site check: null when no favicon-assignment.json exists.
 * Recorded sites keep every check below; a recordless site instead gets the
 * verifyIconLinks scan of local rel=icon hrefs (runPerSiteStrict calls it on
 * a null result). With a record present,
 * every claim is proven against dist: the mark id recomputed from the
 * record's shape/accent/letter, the recorded PNG bytes redrawn from the
 * recorded recipe, every dist HTML page carrying exactly one rel=icon link
 * with the record's png_href, and the linked file's bytes equal to the
 * redraw. Any deviation throws FAVICON_RECORD_MISMATCH naming site, page and
 * values. The letter is not re-derived from the persona: the record's letter
 * is the frozen identity.
 */
export async function verifyFavicon(siteRoot: string, siteId: string): Promise<PayloadFavicon | null> {
  const recordPath = faviconAssignmentPath(siteRoot);
  if (!existsSync(recordPath)) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(recordPath, 'utf8'));
  } catch (error) {
    throw new AuditHalt('FAVICON_RECORD_MISMATCH', `${siteId}: favicon-assignment.json unparseable: ${(error as Error).message}`);
  }
  const validate = validatorForSchema(FAVICON_ASSIGNMENT_SCHEMA);
  if (!validate(raw)) throw new AuditHalt('FAVICON_RECORD_MISMATCH', `${siteId}: favicon-assignment.json: ${auditAjv.errorsText(validate.errors)}`);
  const record = raw as FaviconRecord;
  if (record.site_id !== siteId) throw new AuditHalt('FAVICON_RECORD_MISMATCH', `${siteId}: favicon-assignment.json site_id ${record.site_id}`);
  const dist = siteDist(siteRoot);
  // The reference PNG bytes: a catalog record's draw re-derives them, a
  // package record points at the committed rasterization of mark.svg and the
  // audit re-reads those dist bytes instead.
  let pngSha256: string;
  if (record.source === 'package') {
    // AuditHalt keeps the code on .code, so package-branch details carry it:
    // the package-audit contract asserts the message names the code.
    const packageMismatch = (detail: string): AuditHalt =>
      new AuditHalt('FAVICON_RECORD_MISMATCH', `FAVICON_RECORD_MISMATCH: ${siteId}: ${detail}`);
    const pkgRecord = raw as PackageFaviconRecord;
    const svgPath = join(siteRoot, pkgRecord.mark_svg_path);
    if (!existsSync(svgPath)) throw packageMismatch(`${svgPath} missing`);
    const svgSha256 = createHash('sha256').update(readFileSync(svgPath)).digest('hex');
    if (svgSha256 !== pkgRecord.svg_sha256) throw packageMismatch(`svg_sha256 ${pkgRecord.svg_sha256} != ${pkgRecord.mark_svg_path} ${svgSha256}`);
    const expectedMark = 'pkg-' + svgSha256.slice(0, 16);
    if (pkgRecord.mark_id !== expectedMark) throw packageMismatch(`mark_id ${pkgRecord.mark_id} != ${expectedMark}`);
    const pkgFile = join(dist, record.png_href.replace(/^\/+/, ''));
    if (!existsSync(pkgFile)) throw packageMismatch(`${pkgFile} missing`);
    const pkgPng = readFileSync(pkgFile);
    pngSha256 = createHash('sha256').update(pkgPng).digest('hex');
    if (pngSha256 !== pkgRecord.png_sha256) throw packageMismatch(`png_sha256 ${pkgRecord.png_sha256} != ${pkgFile} ${pngSha256}`);
    if (pkgPng.length !== pkgRecord.png_size) throw packageMismatch(`png_size ${pkgRecord.png_size} != ${pkgFile} ${pkgPng.length}`);
  } else {
    const expectedMark = markId(record.shape, record.accent, record.letter);
    if (record.mark_id !== expectedMark) throw new AuditHalt('FAVICON_RECORD_MISMATCH', `${siteId}: mark_id ${record.mark_id} != ${expectedMark}`);
    let png: Buffer;
    try {
      png = await drawFaviconPng({ shape: record.shape, accent: record.accent, letter: record.letter, recipe: record.recipe });
    } catch (error) {
      throw new AuditHalt('FAVICON_RECORD_MISMATCH', `${siteId}: favicon redraw failed: ${(error as Error).message}`);
    }
    pngSha256 = createHash('sha256').update(png).digest('hex');
    if (pngSha256 !== record.png_sha256) throw new AuditHalt('FAVICON_RECORD_MISMATCH', `${siteId}: png_sha256 ${record.png_sha256} != redraw ${pngSha256}`);
  }
  const href = record.png_href;
  for (const filePath of htmlFiles(dist)) {
    const iconLinks = parse(readFileSync(filePath, 'utf8')).querySelectorAll('link[rel="icon"]');
    if (iconLinks.length !== 1) throw new AuditHalt('FAVICON_RECORD_MISMATCH', `${siteId}: ${filePath} has ${iconLinks.length} rel=icon links, expected 1`);
    const linked = iconLinks[0].getAttribute('href');
    if (linked !== href) throw new AuditHalt('FAVICON_RECORD_MISMATCH', `${siteId}: ${filePath} links ${linked ?? 'nothing'} != ${href}`);
  }
  const linkedFile = join(dist, href.replace(/^\/+/, ''));
  if (!existsSync(linkedFile)) throw new AuditHalt('FAVICON_RECORD_MISMATCH', `${siteId}: ${linkedFile} missing`);
  const linkedSha256 = createHash('sha256').update(readFileSync(linkedFile)).digest('hex');
  if (linkedSha256 !== pngSha256) throw new AuditHalt('FAVICON_RECORD_MISMATCH', `${siteId}: ${linkedFile} sha256 ${linkedSha256} != redraw ${pngSha256}`);
  return { mark_id: record.mark_id, linked_href: href, linked_sha256: linkedSha256 };
}

/**
 * pinned-favicon-record icon-link check for recordless sites: every local
 * rel=icon href in every dist HTML page must resolve to a file under dist.
 * Empty, scheme (external, data:) and query/fragment-only hrefs are skipped;
 * leading '/' resolves against dist, anything else against the page's own
 * directory. A malformed percent sequence, a resolved path outside dist, or
 * a target that is missing or not a file halts ICON_LINK_TARGET_MISSING
 * naming site, page and href.
 */
export function verifyIconLinks(siteRoot: string, siteId: string): void {
  const dist = siteDist(siteRoot);
  const distPrefix = dist + sep;
  // index pages first: on a broken favicon the site's own index page is the
  // page the halt names; every dist HTML file is still scanned.
  const indexFirst = (a: string, b: string): number => Number(b.endsWith('index.html')) - Number(a.endsWith('index.html'));
  for (const filePath of htmlFiles(dist).sort(indexFirst)) {
    const iconLinks = parse(readFileSync(filePath, 'utf8')).querySelectorAll('link[rel="icon"]');
    for (const iconLink of iconLinks) {
      const href = iconLink.getAttribute('href');
      if (href === undefined || href === '' || href.startsWith('//') || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(href)) continue;
      const raw = href.replace(/[?#].*$/, '');
      if (raw === '') continue;
      let decoded: string;
      try {
        decoded = decodeURIComponent(raw);
      } catch {
        throw new AuditHalt('ICON_LINK_TARGET_MISSING', `${siteId}: ${filePath} links ${href}, unparseable href`);
      }
      const target = resolve(decoded.startsWith('/') ? dist + decoded : join(dirname(filePath), decoded));
      if (!target.startsWith(distPrefix)) throw new AuditHalt('ICON_LINK_TARGET_MISSING', `${siteId}: ${filePath} links ${href} resolved to ${target}, outside dist`);
      if (!existsSync(target) || !statSync(target).isFile()) throw new AuditHalt('ICON_LINK_TARGET_MISSING', `${siteId}: ${filePath} links ${href} resolved to ${target}, missing`);
    }
  }
}

// D17: normalized tag shingles per page kind and region for the advisory
// metric. Kinds come from the sitemap binding so chrome and main compare like
// page kinds across sites.
function tagShinglesForPages(siteRoot: string): TagShinglePage[] {
  return pageKindEntries(siteRoot).flatMap((entry) =>
    (['chrome', 'main'] as const).map((region) => ({
      page_slug: entry.slug,
      page_kind: entry.page_kind as PageKind,
      region,
      shingle_hashes: tagShinglesFromHtml(readFileSync(entry.file_path, 'utf8'), region)
    }))
  );
}

export async function runNetworkComparison(handoff: AuditHandoff): Promise<object> {
  try {
    return await runNetworkComparisonStrict(handoff);
  } catch (error) {
    if (error instanceof AuditHalt) return failNetworkComparison(handoff, error);
    throw error;
  }
}

// favicon-audit: the held set is every configured site minus ledger rows in
// state 'archived'; configured sites with no ledger row are live.
function heldSiteIds(config: AuditConfig, ledger: NetworkLedger): string[] {
  const archived = new Set((ledger.sites || []).filter((row) => row.current_state === 'archived').map((row) => row.site_id));
  return (config.sites || []).map((site) => site.site_id).filter((siteId) => !archived.has(siteId));
}

interface HeldSite {
  siteId: string;
  siteRoot: string;
  payloadPath: string;
}

/**
 * favicon-audit network-comparison order (design "Owned surfaces"):
 * resolve the held set first, then scan each held site for a listed,
 * existing payload and a favicon record before any payload is read. A held
 * site with no matching payload path, or whose file is missing, halts
 * FAVICON_PAYLOAD_MISSING; a held site without favicon-assignment.json halts
 * FAVICON_RECORD_MISSING. Payload paths of archived sites are dropped, so no
 * later step reads, refreshes or compares them.
 */
function heldSitesForComparison(handoff: AuditHandoff, config: AuditConfig): { sites: HeldSite[]; ledger: NetworkLedger } {
  if (handoff.inputs.network_root === undefined) throw new AuditHalt('MISSING_INPUTS', 'network_root');
  const networkRoot = resolveRepoPathField(handoff.inputs.network_root);
  const ledgerPath = resolveRepoPathField(handoff.inputs.ledger_path as string);
  const ledger = readJson<NetworkLedger>(ledgerPath);
  const held = heldSiteIds(config, ledger);
  const payloadPaths = (handoff.inputs.payload_paths || []).map((payloadPath) => resolveRepoPathField(payloadPath));
  const sites = held.map((siteId) => {
    const siteRoot = join(networkRoot, siteId);
    const payloadPath = payloadPaths.find((candidate) => inferSiteRootFromPayloadPath(candidate) === siteRoot);
    if (payloadPath === undefined || !existsSync(payloadPath)) throw new AuditHalt('FAVICON_PAYLOAD_MISSING', `${siteId}: ${payloadPath ?? join(siteRoot, '08-audit', 'per-site-comparison-payload.json')}`);
    if (!existsSync(faviconAssignmentPath(siteRoot))) throw new AuditHalt('FAVICON_RECORD_MISSING', `${siteId}: no 07-build/favicon-assignment.json`);
    return { siteId, siteRoot, payloadPath };
  });
  if (payloadPaths.length === 0) throw new AuditHalt('MISSING_INPUTS', 'payload_paths');
  return { sites, ledger };
}

// favicon-audit network checks, run before the minSites skip: a held payload
// without a 3.2.0 favicon record section halts FAVICON_RECORD_MISSING; two
// held payloads sharing a mark id halt FAVICON_MARK_SHARED; two sharing the
// linked PNG bytes halt FAVICON_HASH_SHARED.
function assertUniqueFavicons(sites: HeldSite[], payloads: Payload[]): void {
  const faviconOf = new Map<string, PayloadFavicon>();
  for (const site of sites) {
    const payload = payloads[sites.indexOf(site)];
    const favicon = payload.favicon;
    if (payload._schema_version !== '3.2.0' || favicon === undefined || favicon === null) {
      throw new AuditHalt('FAVICON_RECORD_MISSING', `${site.siteId}: payload ${site.payloadPath} carries no favicon record (schema ${payload._schema_version})`);
    }
    faviconOf.set(site.siteId, favicon);
  }
  const markOwner = new Map<string, string>();
  const hashOwner = new Map<string, string>();
  for (const [siteId, favicon] of faviconOf) {
    const markPeer = markOwner.get(favicon.mark_id);
    if (markPeer !== undefined) throw new AuditHalt('FAVICON_MARK_SHARED', `${markPeer}:${siteId}:${favicon.mark_id}`);
    markOwner.set(favicon.mark_id, siteId);
    const hashPeer = hashOwner.get(favicon.linked_sha256);
    if (hashPeer !== undefined) throw new AuditHalt('FAVICON_HASH_SHARED', `${hashPeer}:${siteId}:${favicon.linked_sha256}`);
    hashOwner.set(favicon.linked_sha256, siteId);
  }
}

async function runNetworkComparisonStrict(handoff: AuditHandoff): Promise<object> {
  preflight(handoff);
  auditContract(handoff);
  const config = readConfig(handoff);
  const { sites, ledger } = heldSitesForComparison(handoff, config);
  const payloadPaths = sites.map((site) => site.payloadPath);
  const payloads = payloadPaths.map((payloadPath) => {
    const payload = readJson<Payload>(payloadPath);
    if (!payloadSchemaVersions.has(payload._schema_version)) throw new AuditHalt('PAYLOAD_SCHEMA_VERSION_MISMATCH', payloadPath + ': expected 3.0.0, 3.1.0 or 3.2.0, received ' + payload._schema_version);
    return payload;
  });
  await verifyPayloadFreshness(sites, payloads, config, ledger);
  networkQAChecks(payloadPaths, payloads, config);
  assertUniquePhotoHashes(payloads);
  assertUniqueFavicons(sites, payloads);
  checkChromeRepeat(payloadPaths, payloads);
  const minSites = config.network_comparison_min_sites || 2;
  const networkDir = resolveRepoPathField(handoff.outputs.network_dir || join(resolveRepoPathField(handoff.inputs.network_root || '.'), '09-network'));
  const auditInputHash = sha256(stableJson({ payloads, config }));
  const auditRunId = sha256(`network-comparison|${config.network_id || 'network'}|${auditInputHash}`);
  const pairwise = payloads.length < minSites ? [] : buildPairwiseResults(payloads, config);
  const failedPairs = pairwise.filter((result) => result.status === 'fail');
  const overallStatus = payloads.length < minSites ? 'skipped' : failedPairs.length > 0 ? 'blocked' : 'pass';
  const comparison = {
    _schema_version: '2.1.0',
    audit_run_id: auditRunId,
    network_id: config.network_id || 'network',
    pairwise,
    advisory_near_similarity: advisoryPairs(payloads),
    overall_status: overallStatus,
    failed_pairs: failedPairs,
    halt_code: payloads.length < minSites ? 'INSUFFICIENT_SITES' : failedPairs.length > 0 ? 'NETWORK_COMPARISON_FAILED' : undefined
  };
  const comparisonPath = join(networkDir, 'network-comparison.json');
  const readinessPath = join(networkDir, 'network-deploy-readiness.json');
  const readiness = {
    _schema_version: '2.0.0',
    audit_run_id: auditRunId,
    network_id: config.network_id || 'network',
    overall_status: comparison.overall_status,
    network_audit_completed_at: nowIso(handoff),
    halt_code: comparison.halt_code
  };
  writeJson(comparisonPath, comparison);
  writeJson(readinessPath, readiness);
  writeJson(resolveRepoPathField(handoff.outputs.log_path), { status: 'completed', mode: 'network-comparison', audit_run_id: auditRunId });
  await appendPhaseLogEvent(handoff, {
    phase: '09-network-audit',
    site_id: null,
    started_at: new Date().toISOString(),
    completed_at: new Date().toISOString(),
    status: comparison.overall_status === 'skipped' ? 'skipped' : comparison.overall_status === 'blocked' ? 'failed' : 'completed',
    input_hash: auditInputHash,
    output_hash: sha256(stableJson({ comparison, readiness })),
    deliverables: [comparisonPath, readinessPath],
    error: comparison.halt_code || null
  });
  validatePostAudit(handoff);
  return comparison;
}

async function failNetworkComparison(handoff: AuditHandoff, halt: AuditHalt): Promise<object> {
  const config = failureConfig(handoff);
  const networkId = handoff.inputs.network_id ?? config.network_id ?? 'network';
  const auditInputHash = sha256(stableJson({ inputs: handoff.inputs, config }));
  const auditRunId = sha256('network-comparison|' + networkId + '|' + auditInputHash + '|failed');
  writeJson(resolveRepoPathField(handoff.outputs.log_path), { status: 'failed', mode: 'network-comparison', audit_run_id: auditRunId, halt_code: halt.code, error: halt.message });
  // one-build-freshness-rule: the comparison failure artifact is the blocked
  // readiness record; network-comparison.json stays unwritten on halt. The
  // readiness lands wherever the network dir resolves; with no resolvable
  // network dir there is no readiness destination, so nothing is written.
  const networkDir = handoff.outputs.network_dir !== undefined
    ? resolveRepoPathField(handoff.outputs.network_dir)
    : handoff.inputs.network_root !== undefined
      ? join(resolveRepoPathField(handoff.inputs.network_root), '09-network')
      : undefined;
  if (networkDir !== undefined) {
    writeJson(join(networkDir, 'network-deploy-readiness.json'), {
      _schema_version: '2.0.0',
      audit_run_id: auditRunId,
      network_id: networkId,
      overall_status: 'blocked',
      network_audit_completed_at: nowIso(handoff),
      halt_code: halt.code
    });
  }
  throw halt;
}

function siteDist(siteRoot: string): string {
  return join(siteRoot, '07-build', 'dist');
}

function requiredInputPaths(siteRoot: string): string[] {
  return [
    join(siteDist(siteRoot), 'index.html'),
    join(siteDist(siteRoot), 'robots.txt'),
    join(siteDist(siteRoot), 'sitemap.xml'),
    join(siteRoot, '01-persona', 'persona.json'),
    join(siteRoot, '03-ia', 'sitemap.json'),
    join(siteRoot, '04-content', 'link-plan.json'),
    join(siteRoot, '05-design-system', 'tokens.yaml'),
    buildRecordPath(siteRoot)
  ].filter((filePath) => !existsSync(filePath));
}

function walkFiles(rootPath: string): string[] {
  if (!existsSync(rootPath)) return [];
  return readdirSync(rootPath, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(rootPath, entry.name);
    if (entry.isDirectory()) return walkFiles(fullPath);
    return statSync(fullPath).isFile() ? [fullPath] : [];
  });
}

function htmlFiles(dist: string): string[] {
  return walkFiles(dist).filter((filePath) => filePath.endsWith('.html')).sort();
}

function allHtml(siteRoot: string): string {
  return htmlFiles(siteDist(siteRoot)).map((filePath) => readFileSync(filePath, 'utf8')).join('\n');
}

function pageKindEntries(siteRoot: string): Array<{ slug: string; page_kind: string; route: string; file_path: string; noindex: boolean }> {
  const dist = siteDist(siteRoot);
  const sitemap = readJson<SitemapDocument>(join(siteRoot, '03-ia', 'sitemap.json'));
  const htmlByRoute = new Map(htmlFiles(dist).map((filePath) => [distRoute(dist, filePath), filePath]));
  const pageRows = sitemap.pages || [];
  const entries = pageRows.flatMap((page) => {
    if (page.url_path === undefined) return [];
    const route = pageRoute({ url_path: page.url_path });
    const filePath = htmlByRoute.get(route);
    if (filePath === undefined) return [];
    return [{
      slug: page.slug,
      page_kind: page.page_kind || page.kind || page.pageKind || page.slug,
      route,
      file_path: filePath,
      noindex: page.noindex === true
    }];
  });
  if (entries.length > 0) return entries;
  return htmlFiles(dist).map((filePath) => {
    const route = distRoute(dist, filePath);
    return { slug: slugForHtml(dist, filePath), page_kind: route, route, file_path: filePath, noindex: false };
  });
}

export function sampledPageFiles(siteRoot: string, config: AuditConfig): string[] {
  const entries = pageKindEntries(siteRoot);
  const byKind = new Map<string, { slug: string; page_kind: string; route: string; file_path: string; noindex: boolean }>();
  for (const entry of entries) {
    if (!byKind.has(entry.page_kind)) byKind.set(entry.page_kind, entry);
  }
  const home = entries.find((entry) => entry.route === '/' || entry.slug === 'index' || entry.page_kind === 'home');
  const required = [home, ...[...byKind.values()].filter((entry) => entry !== home)]
    .filter((entry): entry is { slug: string; page_kind: string; route: string; file_path: string; noindex: boolean } => entry !== undefined);
  // The configured count is a minimum: required pages always enter the sample
  // and remaining pages fill up to it (network-build-audit-repairs D3).
  const sampleSize = Math.max(config.lighthouse_sample_size_per_site || 0, required.length);
  const remaining = entries
    .filter((entry) => !required.some((requiredEntry) => requiredEntry.file_path === entry.file_path))
    .sort((left, right) => sha256(left.file_path).localeCompare(sha256(right.file_path)));
  return [...required, ...remaining].slice(0, sampleSize).map((entry) => entry.file_path);
}

function stripHtml(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function slugForHtml(dist: string, filePath: string): string {
  const relative = filePath.slice(dist.length + 1).replace(/\\/g, '/').replace(/\/index\.html$/, '').replace(/\.html$/, '');
  return relative === 'index' || relative.length === 0 ? 'index' : relative;
}

function contentShingles(text: string): string[] {
  const words = text.toLowerCase().match(/[a-z0-9]+/g) || [];
  const hashes = Array.from({ length: Math.max(0, words.length - 4) }, (_, index) => sha256(words.slice(index, index + 5).join(' ')).slice(0, 16));
  return [...new Set(hashes)].sort();
}

function suppressInvariantShingles(pages: Array<{ page_slug: string; shingle_hashes: string[] }>): Array<{ page_slug: string; shingle_hashes: string[] }> {
  if (pages.length < 2) return pages;
  const invariant = new Set(pages[0].shingle_hashes.filter((hash) => pages.every((page) => page.shingle_hashes.includes(hash))));
  return pages.map((page) => ({ ...page, shingle_hashes: page.shingle_hashes.filter((hash) => !invariant.has(hash)) }));
}

function structuralHash(html: string): string {
  const tagShape = [...html.matchAll(/<\/?([a-z0-9-]+)(?:\s|>)/gi)].map((match) => match[1].toLowerCase()).join('/');
  return sha256(tagShape);
}

function designSystemSlug(siteRoot: string, siteId: string): string {
  const chosenPath = join(siteRoot, '05-design-system', 'chosen-ds.json');
  if (!existsSync(chosenPath)) return `ds-${siteId}`;
  const chosen = readJson<{ slug?: string; design_system_slug?: string }>(chosenPath);
  return chosen.design_system_slug || chosen.slug || `ds-${siteId}`;
}

// Adapter: reads the plan, sitemap and dist html, then hands the decision to
// the pure rule in link-payload-core.ts (D10 lives there).
function checkLinkPayload(siteRoot: string, siteId: string): CheckResult {
  const plan = readJson<LinkPlan>(join(siteRoot, '04-content', 'link-plan.json'));
  const sitemap = readJson<SitemapDocument>(join(siteRoot, '03-ia', 'sitemap.json'));
  const dist = siteDist(siteRoot);
  const htmlByRoute = new Map(htmlFiles(dist).map((filePath) => [distRoute(dist, filePath), readFileSync(filePath, 'utf8')]));
  const { routes, violations } = evaluateClientLinkPlan({ plan, sitemap, htmlByRoute });

  const checkResult: CheckResult = {
    id: 'check-link-payload',
    name: 'check link payload',
    status: violations.length === 0 ? 'pass' : 'fail',
    severity: 'critical',
    details: stableJson({ site_id: siteId, site_placement: plan.site_placement, routes_checked: routes.length, violations }),
    evidence_paths: []
  };
  if (violations.length > 0) throw new CheckResultHalt('CLIENT_LINK_PAYLOAD_MISSING', checkResult);
  return checkResult;
}

// rendered-reachability: same reads as checkLinkPayload plus the build
// record's site_url; the pure rule in link-payload-core.ts owns the BFS.
async function checkReachability(siteRoot: string, siteId: string): Promise<CheckResult> {
  const record = await parseBuildRecord(siteRoot);
  const sitemap = readJson<SitemapDocument>(join(siteRoot, '03-ia', 'sitemap.json'));
  const dist = siteDist(siteRoot);
  const htmlByRoute = new Map(htmlFiles(dist).map((filePath) => [distRoute(dist, filePath), readFileSync(filePath, 'utf8')]));
  const { unreached } = evaluateSiteReachability({ baseUrl: normalizeOrigin(record.site_url), sitemap, htmlByRoute });

  const checkResult: CheckResult = {
    id: 'check-reachability',
    name: 'check reachability',
    status: unreached.length === 0 ? 'pass' : 'fail',
    severity: 'critical',
    details: stableJson({ site_id: siteId, routes_checked: htmlByRoute.size, unreached }),
    evidence_paths: []
  };
  if (unreached.length > 0) throw new CheckResultHalt('UNREACHED_PAGE', checkResult);
  return checkResult;
}


// dilutor-liveness: every distinct pages[].dilutors[].url is probed over
// direct HTTP with the shared request identity in lib/probe-request-headers,
// the same request the sourcing probe sends. Redirects are followed by hand so a loop or a deep
// chain is evidence rather than a fetch error, and challenge detection is
// header-only.
// Exported so tests assert the real default while injecting a short bound
// through the optional parameter (satellite-test-waits).
export const DILUTOR_TIMEOUT_MS = 20000;
// Exported so tests assert the real waits while injecting shorter ones.
export const DILUTOR_RETRY_WAITS_MS: readonly number[] = [1000, 2000];
export interface AuditProbeOptions { dilutorTimeoutMs?: number; dilutorRetryWaitsMs?: readonly number[] }
const DILUTOR_MAX_HOPS = 5;
const DILUTOR_CHALLENGE_DETECTION = 'cf-mitigated header only; challenges served without the header are not detected';

type DilutorOutcome = 'live' | 'unverified' | 'challenge' | 'dead';

interface DilutorEvidenceRow {
  url: string;
  final_url: string;
  status: number | null;
  outcome: DilutorOutcome;
  reason: string | null;
  cited_by: string[];
  attempts: number;
  attested_at?: string;
  error_code?: string;
}

interface DilutorAttempt {
  kind: 'response' | 'challenge' | 'timeout' | 'connection_failure' | 'redirect_loop' | 'redirect_hop_limit' | 'redirect_invalid_location';
  status: number | null;
  final_url: string;
  error_code?: string;
}

function dilutorsManifest(filePath: string): DilutorsFile {
  try {
    return loadDilutors(filePath);
  } catch (error) {
    if (error instanceof ArtifactLoadStop) throw new AuditHalt(error.code, error.message);
    throw error;
  }
}

function citedDilutorUrls(manifest: DilutorsFile): Map<string, string[]> {
  const cited = new Map<string, Set<string>>();
  for (const page of manifest.pages) {
    for (const entry of page.dilutors) {
      const slugs = cited.get(entry.url) ?? new Set<string>();
      slugs.add(page.slug);
      cited.set(entry.url, slugs);
    }
  }
  return new Map([...cited].map(([url, slugs]) => [url, [...slugs]]));
}

async function fetchDilutorOnce(url: string, timeoutMs: number): Promise<DilutorAttempt> {
  const visited = new Set([url]);
  let current = url;
  let hops = 0;
  while (true) {
    let response: Response;
    try {
      response = await fetch(current, {
        headers: PROBE_REQUEST_HEADERS,
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      const fetchError: Error = error as Error;
      if (fetchError.name === 'TimeoutError') return { kind: 'timeout', status: null, final_url: current };
      const errorCode: string = 'code' in fetchError ? String(fetchError.code) : fetchError.name;
      return { kind: 'connection_failure', status: null, final_url: current, error_code: errorCode };
    }
    if ((response.headers.get('cf-mitigated') ?? '').includes('challenge')) {
      return { kind: 'challenge', status: response.status, final_url: current };
    }
    const location = response.headers.get('location');
    if (response.status < 300 || response.status >= 400 || location === null) {
      return { kind: 'response', status: response.status, final_url: current };
    }
    if (!URL.canParse(location, current)) return { kind: 'redirect_invalid_location', status: response.status, final_url: current };
    const next = new URL(location, current).href;
    if (visited.has(next)) return { kind: 'redirect_loop', status: response.status, final_url: current };
    if (hops >= DILUTOR_MAX_HOPS) return { kind: 'redirect_hop_limit', status: response.status, final_url: current };
    hops += 1;
    visited.add(next);
    current = next;
  }
}

function dilutorRetryable(attempt: DilutorAttempt): boolean {
  return attempt.kind === 'timeout' || attempt.kind === 'connection_failure' || (attempt.kind === 'response' && (attempt.status ?? 0) >= 500);
}

function dilutorOutcome(attempt: DilutorAttempt): { outcome: DilutorOutcome; reason: string | null } {
  if (attempt.kind === 'challenge') return { outcome: 'challenge', reason: 'challenge' };
  if (attempt.kind === 'timeout' || attempt.kind === 'connection_failure') return { outcome: 'unverified', reason: attempt.kind };
  if (attempt.kind !== 'response') return { outcome: 'dead', reason: attempt.kind };
  const status = attempt.status ?? 0;
  if (status >= 200 && status < 300) return { outcome: 'live', reason: null };
  const unverified = status === 401 || status === 403 || status === 429;
  return { outcome: unverified ? 'unverified' : 'dead', reason: `status-${status}` };
}

function sleepMs(milliseconds: number): Promise<void> {
  return new Promise((done) => setTimeout(done, milliseconds));
}

async function probeDilutorUrl(url: string, citedBy: string[], timeoutMs: number, waits: readonly number[]): Promise<DilutorEvidenceRow> {
  let attempt: DilutorAttempt = await fetchDilutorOnce(url, timeoutMs);
  let attempts: number = 1;
  for (const wait of waits) {
    if (!dilutorRetryable(attempt)) break;
    await sleepMs(wait);
    attempt = await fetchDilutorOnce(url, timeoutMs);
    attempts += 1;
  }
  const { outcome, reason } = dilutorOutcome(attempt);
  return {
    url, final_url: attempt.final_url, status: attempt.status, outcome, reason, cited_by: citedBy, attempts,
    ...(attempt.error_code === undefined ? {} : { error_code: attempt.error_code })
  };
}

async function probeDilutorUrls(cited: Map<string, string[]>, concurrency: number, timeoutMs: number, waits: readonly number[]): Promise<DilutorEvidenceRow[]> {
  const entries = [...cited];
  const rows: DilutorEvidenceRow[] = [];
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < entries.length) {
      const index = next;
      next += 1;
      const [url, slugs] = entries[index];
      rows[index] = await probeDilutorUrl(url, slugs, timeoutMs, waits);
    }
  };
  const workerCount = Math.min(Math.max(concurrency, 1), entries.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return rows;
}

export const DILUTOR_LIVENESS_REMEDY =
  'A challenge or unverified URL (DILUTOR_LIVENESS_UNVERIFIED): open the page yourself, then run ' +
  '`bun .claude/skills/write-satellite-content/scripts/attest-dilutor.ts <network_id> <url> "<what you saw>"`. ' +
  'The row records the operator\'s claim and covers the URL for strategy.audit_evidence_ttl_days. ' +
  'A dead URL (DILUTOR_LIVENESS_FAILED): run `bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <network_id> <url>`.';

function attestationTtlDays(config: AuditConfig): number {
  const configuredTtlDays: number | undefined = config.strategy?.audit_evidence_ttl_days;
  const ttlDays: unknown = configuredTtlDays === undefined
    ? satelliteConfigSchemaDefault('strategy.audit_evidence_ttl_days').value
    : configuredTtlDays;
  if (typeof ttlDays !== 'number' || !Number.isInteger(ttlDays) || ttlDays <= 0) throw new AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days');
  return ttlDays;
}

function attestedRows(rows: DilutorEvidenceRow[], config: AuditConfig, ledgerPath: string, now: string): DilutorEvidenceRow[] {
  const ledger = readJson<{ dilutor_attestations?: unknown }>(ledgerPath);
  const attestedAt = new Map(parseDilutorAttestations(ledger.dilutor_attestations, ledgerPath).map((row) => [row.url, row.attested_at]));
  if (!rows.some((row) => attestedAt.has(row.url))) return rows;
  const windowMs = attestationTtlDays(config) * 86_400_000;
  const nowMs = Date.parse(now);
  return rows.map((row) => {
    const at = attestedAt.get(row.url);
    return at !== undefined && nowMs - Date.parse(at) <= windowMs ? { ...row, attested_at: at } : row;
  });
}

function dilutorCovered(row: DilutorEvidenceRow): boolean {
  return row.outcome === 'live' || (row.attested_at !== undefined && (row.outcome === 'challenge' || row.outcome === 'unverified'));
}

async function checkDilutorLiveness(siteRoot: string, config: AuditConfig, ledgerPath: string, now: string, opts?: AuditProbeOptions): Promise<CheckResult> {
  const cited = citedDilutorUrls(dilutorsManifest(join(siteRoot, '04-content', 'dilutors.json')));
  const probed: DilutorEvidenceRow[] = await probeDilutorUrls(
    cited,
    config.dilutor_liveness_concurrency ?? 4,
    opts?.dilutorTimeoutMs ?? DILUTOR_TIMEOUT_MS,
    opts?.dilutorRetryWaitsMs ?? DILUTOR_RETRY_WAITS_MS
  );
  const rows = attestedRows(probed, config, ledgerPath, now);
  const uncovered = rows.filter((row) => !dilutorCovered(row));
  const pass = rows.length > 0 && uncovered.length === 0;
  const checkResult: CheckResult = {
    id: 'check-dilutor-liveness',
    name: 'check dilutor liveness',
    status: pass ? 'pass' : 'fail',
    severity: 'critical',
    // requests counts one probe request per attempt, excluding redirect hops.
    details: stableJson({
      urls: rows,
      distinct_urls: cited.size,
      requests: rows.reduce((total, row) => total + row.attempts, 0),
      challenge_detection: DILUTOR_CHALLENGE_DETECTION,
      not_covered: uncovered.map((row) => row.url),
      remedy: pass ? null : DILUTOR_LIVENESS_REMEDY
    }),
    evidence_paths: []
  };
  if (rows.length === 0) throw new CheckResultHalt('DILUTOR_LIVENESS_FAILED', checkResult);
  if (uncovered.some((row) => row.outcome === 'unverified' || row.outcome === 'challenge')) throw new CheckResultHalt('DILUTOR_LIVENESS_UNVERIFIED', checkResult);
  if (uncovered.length > 0) throw new CheckResultHalt('DILUTOR_LIVENESS_FAILED', checkResult);
  return checkResult;
}

function checkGeneratorMetadata(siteRoot: string): void {
  const html = allHtml(siteRoot).toLowerCase();
  if (html.includes('name="generator"') || html.includes('data-astro') || html.includes('content="astro"')) throw new AuditHalt('GENERATOR_METADATA_FOUND', 'generator metadata');
}

// D10: photos.json (06-images/photos.json) is the declared photo list; entry
// bytes resolve under 06-images/pages/<page>/<file>. A site with no photos.json
// declares no photos and passes.
function photosDocument(siteRoot: string): PhotosDocument | undefined {
  const photosPath = join(siteRoot, '06-images', 'photos.json');
  return existsSync(photosPath) ? readJson<PhotosDocument>(photosPath) : undefined;
}

function photoPaths(siteRoot: string): string[] {
  return (photosDocument(siteRoot)?.entries || []).map((entry) => join(siteRoot, '06-images', 'pages', entry.page, entry.file));
}

// Bytes, not utf8 text: hashFile decodes through utf8 which corrupts binary
// photo data before hashing.
function photoBytesHash(filePath: string): string {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

function photoHashes(siteRoot: string): string[] {
  return photoPaths(siteRoot).map((photoPath) => {
    if (!existsSync(photoPath)) throw new AuditHalt('IMAGE_SLOT_MISSING', photoPath);
    return photoBytesHash(photoPath);
  }).sort();
}

function assertUniquePhotoHashes(payloads: Payload[]): void {
  const siteByHash = new Map<string, string>();
  for (const payload of payloads) {
    for (const hash of new Set(payload.photo_hashes || [])) {
      const other = siteByHash.get(hash);
      if (other !== undefined && other !== payload.site_id) {
        throw new AuditHalt('PHOTO_HASH_SHARED', `${other}:${payload.site_id}:${hash}`);
      }
      siteByHash.set(hash, payload.site_id);
    }
  }
}

function checkImageSlotsAndExif(siteRoot: string, handoff: AuditHandoff): void {
  const imagePaths = photoPaths(siteRoot);
  const missing = imagePaths.filter((imagePath) => !existsSync(imagePath));
  if (missing.length > 0) throw new AuditHalt('IMAGE_SLOT_MISSING', missing.join(','));
  const metadataKeys = imagePaths.flatMap((imagePath) => exifMetadataKeysForImage(imagePath, handoff));
  if (metadataKeys.length > 0) throw new AuditHalt('IMAGE_EXIF_NOT_STRIPPED', metadataKeys.join(','));
}

// satellite-lighthouse-repeat D1: the single-run floor rule — the floor keys a
// run's scores violate, with seo exempt on a noindex page. runLighthouse
// (rerun verdict) and checkLighthouse (page verdict, failure naming) share it.
function missedLighthouseFloors(scores: LighthousePageScores, floors: Record<string, number>, noindex: boolean): string[] {
  return Object.entries(floors).filter(([key, floor]) => !(key === 'seo' && noindex) && scores[key as keyof LighthousePageScores] < floor).map(([key]) => key);
}

function lighthouseRunMeetsFloors(scores: LighthousePageScores, floors: Record<string, number>, noindex: boolean): boolean {
  return missedLighthouseFloors(scores, floors, noindex).length === 0;
}

// network-build-audit-repairs D4: only the sitemap noindex flag exempts the
// seo floor, keyed by the same slug the drift check uses; a flagged page must
// render the robots noindex meta (asserted in checkLighthouse) and every
// other floor still binds.
function lighthouseNoindexBySlug(siteRoot: string, dist: string): Map<string, boolean> {
  return new Map(pageKindEntries(siteRoot).map((entry) => [slugForHtml(dist, entry.file_path), entry.noindex]));
}

async function checkLighthouse(siteRoot: string, handoff: AuditHandoff, config: AuditConfig): Promise<void> {
  const recordedPath = handoff.inputs.lighthouse_recorded_output || process.env.LIGHTHOUSE_TEST_RECORDED_OUTPUT;
  const recorded = recordedPath === undefined || recordedPath.length === 0 ? await runLighthouse(siteRoot, config) : readJson<LighthouseRecordedOutput>(resolveRepoPathField(recordedPath));
  const dist = siteDist(siteRoot);
  const sampleFiles = sampledPageFiles(siteRoot, config);
  const sampleSlugs = sampleFiles.map((filePath) => slugForHtml(dist, filePath));
  const recordedSlugs = recorded.pages.map((page) => page.path);
  if (recordedSlugs.join(',') !== sampleSlugs.join(',')) throw new AuditHalt('LIGHTHOUSE_SAMPLE_DRIFT', `${recordedSlugs.join(',')} != ${sampleSlugs.join(',')}`);
  const noindexBySlug = lighthouseNoindexBySlug(siteRoot, dist);
  const floors = config.lighthouse_floors || {};
  for (const filePath of sampleFiles) {
    const slug = slugForHtml(dist, filePath);
    if (noindexBySlug.get(slug) === true && !readFileSync(filePath, 'utf8').includes('<meta name="robots" content="noindex">')) {
      throw new AuditHalt('LIGHTHOUSE_NOINDEX_META_MISSING', slug);
    }
  }
  // A page fails only when none of its runs meets every applicable floor;
  // the failure names every run's missed floors. Scores-only recordings carry
  // one implicit run and keep the historical path:key naming.
  const failed = recorded.pages.flatMap((page) => {
    const noindex = noindexBySlug.get(page.path) === true;
    const runScores = page.runs ?? [page.scores];
    if (runScores.some((entry) => lighthouseRunMeetsFloors(entry, floors, noindex))) return [];
    if (page.runs === undefined) return missedLighthouseFloors(page.scores, floors, noindex).map((key) => `${page.path}:${key}`);
    return runScores.flatMap((entry, index) => missedLighthouseFloors(entry, floors, noindex).map((key) => `${page.path}#${index + 1}:${key}`));
  });
  if (failed.length > 0) throw new AuditHalt('LIGHTHOUSE_FLOOR_FAILED', failed.join(','));
}

function isScheme(value: unknown): value is Scheme {
  return value === 'light' || value === 'dark';
}

function validBackgroundEvidence(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return typeof value.selector === 'string'
    && typeof value.color === 'string'
    && typeof value.image === 'string'
    && Number.isFinite(value.opacity);
}

function validUnresolvedReason(value: unknown): boolean {
  return value === undefined || typeof value === 'string';
}

function validTextStyleEvidenceRecord(value: unknown): value is TextStyleEvidence {
  if (!isRecord(value) || !Array.isArray(value.backgrounds)) return false;
  return typeof value.selector === 'string'
    && typeof value.excerpt === 'string'
    && typeof value.foreground === 'string'
    && Number.isFinite(value.fontSizePx)
    && Number.isFinite(value.fontWeight)
    && Number.isFinite(value.opacity)
    && validUnresolvedReason(value.unresolvedReason)
    && value.backgrounds.every(validBackgroundEvidence);
}

function validTextStyleEvidence(records: unknown[]): records is TextStyleEvidence[] {
  return records.every(validTextStyleEvidenceRecord);
}

function validContrastRecordedPage(value: unknown): value is ContrastRecordedOutput['pages'][number] {
  if (!isRecord(value) || !Array.isArray(value.records)) return false;
  return typeof value.path === 'string'
    && isScheme(value.scheme)
    && validTextStyleEvidence(value.records);
}

function contrastRecordedOutput(value: unknown, evidencePath: string): ContrastRecordedOutput {
  if (!isRecord(value) || !Array.isArray(value.pages)) {
    throwContrastInfrastructureHalt('CONTRAST_SAMPLE_DRIFT', evidencePath, 'light', 'contrast recorded output pages must be an array', [evidencePath]);
  }
  if (!value.pages.every(validContrastRecordedPage)) {
    throwContrastInfrastructureHalt('CONTRAST_SAMPLE_DRIFT', evidencePath, 'light', 'contrast recorded output page shape is invalid', [evidencePath]);
  }
  return { pages: value.pages };
}

async function liveContrastEvidence(pageUrl: string, route: string, scheme: Scheme): Promise<TextStyleEvidence[]> {
  const result = await commandResultAsync([
    'blepsis',
    'extract_text_style_evidence',
    pageUrl,
    '--color-scheme',
    scheme
  ], 'CONTRAST_BACKGROUND_UNRESOLVED');
  const stdout = result.stdout;
  const stderr = result.stderr;
  if (result.exitCode !== 0) {
    throwContrastInfrastructureHalt('CONTRAST_BACKGROUND_UNRESOLVED', route, scheme, stableJson({ exitCode: result.exitCode, stdout, stderr }), [route]);
  }
  let payload: { records: TextStyleEvidence[] };
  try {
    payload = JSON.parse(stdout) as { records: TextStyleEvidence[] };
  } catch (error) {
    throwContrastInfrastructureHalt('CONTRAST_BACKGROUND_UNRESOLVED', route, scheme, stableJson({ stdout, stderr, error: error instanceof Error ? error.message : String(error) }), [route]);
  }
  if (!Array.isArray(payload.records) || !validTextStyleEvidence(payload.records)) {
    throwContrastInfrastructureHalt('CONTRAST_BACKGROUND_UNRESOLVED', route, scheme, stableJson({ stdout, stderr, error: 'text style evidence shape is invalid' }), [route]);
  }
  return payload.records;
}

function contrastCheckResult(status: 'pass' | 'fail', details: object, evidencePaths: string[]): CheckResult {
  return {
    id: 'check-rendered-contrast',
    name: 'check rendered contrast',
    status,
    severity: 'critical',
    details: stableJson(details),
    evidence_paths: evidencePaths
  };
}

function throwContrastHalt(code: string, findings: Array<ContrastFinding & { route: string; scheme: Scheme }>, evidencePaths: string[]): never {
  throw new CheckResultHalt(code, contrastCheckResult('fail', { findings }, evidencePaths));
}

function throwContrastInfrastructureHalt(code: string, route: string, scheme: Scheme, unresolvedReason: string, evidencePaths: string[]): never {
  throwContrastHalt(code, [{
    route,
    scheme,
    selector: 'contrast-evidence-boundary',
    excerpt: '',
    foreground: 'unresolved',
    unresolvedReason
  }], evidencePaths);
}

// D11: renderer tokens parse strictly through parseContrastTokens plus the
// satellite pair table.
function readContrastTokenModel(tokenPath: string, tokensYaml: string): ContrastTokenModel {
  try {
    const parsed = parseContrastTokens(loadYaml(tokensYaml) as Parameters<typeof parseContrastTokens>[0]);
    return parsed;
  } catch (error) {
    throwContrastInfrastructureHalt('CONTRAST_BACKGROUND_UNRESOLVED', 'tokens.yaml', 'light', error instanceof Error ? error.message : String(error), [tokenPath]);
  }
}

function emittedCss(dist: string): string {
  const stylesheets = walkFiles(dist)
    .filter((filePath) => filePath.endsWith('.css'))
    .map((filePath) => readFileSync(filePath, 'utf8'));
  const inlineStyles = htmlFiles(dist).flatMap((filePath) => parse(readFileSync(filePath, 'utf8'))
    .querySelectorAll('style')
    .map((element) => element.innerHTML));
  return [...stylesheets, ...inlineStyles].join('\n');
}

function assertSchemeEmission(dist: string, model: ContrastTokenModel, tokenPath: string): void {
  const hasDarkMedia = /prefers-color-scheme\s*:\s*dark/i.test(emittedCss(dist));
  if ((model.themeMode === 'both' && !hasDarkMedia) || (model.themeMode !== 'both' && hasDarkMedia)) {
    throwContrastHalt('CONTRAST_DARK_SCHEME_INVALID', [{
      route: 'dist',
      scheme: model.themeMode === 'light' ? 'light' : 'dark',
      selector: '@media (prefers-color-scheme: dark)',
      excerpt: '',
      foreground: 'n/a',
      unresolvedReason: model.themeMode === 'both' ? 'dark media output is required' : `${model.themeMode}-only output must not emit a dark media block`
    }], [tokenPath]);
  }
}

function assertStaticContrastCarrier(dist: string, model: ContrastTokenModel, tokenPath: string): void {
  const pages = htmlFiles(dist);
  const staticFindings = pages.flatMap((filePath) => validateStaticSemanticCarrier(readFileSync(filePath, 'utf8')).map((finding) => ({
    ...finding,
    route: slugForHtml(dist, filePath),
    scheme: schemePasses(model)[0]
  })));
  if (staticFindings.length > 0) {
    throwContrastHalt('CONTRAST_BACKGROUND_UNRESOLVED', staticFindings, [tokenPath, ...pages]);
  }
}

function expectedContrastPages(siteRoot: string, config: AuditConfig, model: ContrastTokenModel): ExpectedContrastPage[] {
  const dist = siteDist(siteRoot);
  return sampledPageFiles(siteRoot, config).flatMap((filePath) => schemePasses(model).map((scheme) => ({
    path: slugForHtml(dist, filePath),
    scheme,
    filePath
  })));
}

async function loadContrastPages(siteRoot: string, dist: string, expected: ExpectedContrastPage[], recordedPath: string | undefined): Promise<ContrastRecordedOutput['pages']> {
  if (recordedPath === undefined || recordedPath.length === 0) {
    return withDistHttp(siteRoot, async (origin) => {
      const pages: ContrastRecordedOutput['pages'] = [];
      for (const page of expected) {
        pages.push({ path: page.path, scheme: page.scheme, records: await liveContrastEvidence(origin + distRoute(dist, page.filePath), page.path, page.scheme) });
      }
      return pages;
    });
  }
  const evidencePath = resolveRepoPathField(recordedPath);
  return contrastRecordedOutput(readJson<object>(evidencePath), evidencePath).pages;
}

function assertContrastSample(expected: ExpectedContrastPage[], pages: ContrastRecordedOutput['pages'], tokenPath: string, recordedPath: string | undefined): void {
  const expectedKeys = expected.map((page) => `${page.path}:${page.scheme}`);
  const actualKeys = pages.map((page) => `${page.path}:${page.scheme}`);
  if (expectedKeys.join(',') !== actualKeys.join(',')) {
    throwContrastHalt('CONTRAST_SAMPLE_DRIFT', [{
      route: 'sample',
      scheme: 'light',
      selector: 'sampledPageFiles',
      excerpt: '',
      foreground: 'n/a',
      unresolvedReason: `${actualKeys.join(',')} != ${expectedKeys.join(',')}`
    }], [tokenPath, ...(recordedPath === undefined ? [] : [recordedPath])]);
  }
}

function renderedContrastResult(pages: ContrastRecordedOutput['pages'], tokenPath: string, samples: string[]): CheckResult {
  const findings = pages.flatMap((page) => evaluateTextStyleEvidence(page.records).map((finding) => ({ ...finding, route: page.path, scheme: page.scheme })));
  const unmeasured = findings.filter((finding) => finding.unresolvedReason !== undefined);
  const belowAa = findings.filter((finding) => finding.unresolvedReason === undefined);
  if (belowAa.length > 0) throwContrastHalt('CONTRAST_BELOW_AA', belowAa, [tokenPath, ...samples]);
  return contrastCheckResult('pass', { pages: pages.length, records: pages.reduce((sum, page) => sum + page.records.length, 0), unmeasured }, [tokenPath, ...samples]);
}

async function checkRenderedContrast(siteRoot: string, handoff: AuditHandoff, config: AuditConfig): Promise<CheckResult> {
  const tokenPath = join(siteRoot, '05-design-system', 'tokens.yaml');
  const tokensYaml = readFileSync(tokenPath, 'utf8');
  const model = readContrastTokenModel(tokenPath, tokensYaml);
  const dist = siteDist(siteRoot);
  assertSchemeEmission(dist, model, tokenPath);
  assertStaticContrastCarrier(dist, model, tokenPath);
  const expected = expectedContrastPages(siteRoot, config, model);
  const recordedPath = handoff.inputs.contrast_recorded_output || process.env.CONTRAST_TEST_RECORDED_OUTPUT;
  const pages = await loadContrastPages(siteRoot, dist, expected, recordedPath);
  assertContrastSample(expected, pages, tokenPath, recordedPath);
  return renderedContrastResult(pages, tokenPath, sampledPageFiles(siteRoot, config));
}

export async function collectContrastEvidence(siteRoot: string, config: AuditConfig): Promise<ContrastRecordedOutput> {
  const tokenPath = join(siteRoot, '05-design-system', 'tokens.yaml');
  const model = readContrastTokenModel(tokenPath, readFileSync(tokenPath, 'utf8'));
  const expected = expectedContrastPages(siteRoot, config, model);
  return { pages: await loadContrastPages(siteRoot, siteDist(siteRoot), expected, undefined) };
}

function validatePostAudit(handoff: AuditHandoff): void {
  if (handoff.inputs.mode === 'per-site') {
    const siteRoot = resolveRepoPathField(handoff.inputs.site_root as string);
    const auditDir = resolveRepoPathField(handoff.outputs.site_audit_dir || join(siteRoot, '08-audit'));
    const readinessPath = join(auditDir, 'deploy-readiness.json');
    const payloadPath = join(auditDir, 'per-site-comparison-payload.json');
    const reportPath = join(auditDir, 'audit-report.md');
    validateJsonAgainstSchema(readinessPath, '.claude/skills/test-audit-satellite-network/data/audit-report.schema.json');
    validateJsonAgainstSchema(payloadPath, '.claude/skills/test-audit-satellite-network/data/per-site-comparison-payload.schema.json');
    validateLedgerDeliverables(handoff, [readinessPath, payloadPath, reportPath]);
  }
  if (handoff.inputs.mode === 'network-comparison') {
    const networkDir = resolveRepoPathField(handoff.outputs.network_dir || join(resolveRepoPathField(handoff.inputs.network_root || '.'), '09-network'));
    const comparisonPath = join(networkDir, 'network-comparison.json');
    const readinessPath = join(networkDir, 'network-deploy-readiness.json');
    validateJsonAgainstSchema(comparisonPath, '.claude/skills/test-audit-satellite-network/data/network-comparison.schema.json');
    validateNetworkReadiness(readinessPath);
    validateLedgerDeliverables(handoff, [comparisonPath, readinessPath]);
  }
}

function validateJsonAgainstSchema(documentPath: string, schemaPath: string): void {
  if (!existsSync(documentPath)) throw new AuditHalt('POST_AUDIT_VALIDATION_FAILED', documentPath);
  const document = readJson<object>(documentPath);
  const validate = validatorForSchema(schemaPath);
  if (!validate(document)) throw new AuditHalt('POST_AUDIT_VALIDATION_FAILED', `${documentPath}:${auditAjv.errorsText(validate.errors)}`);
}

function validateNetworkReadiness(readinessPath: string): void {
  if (!existsSync(readinessPath)) throw new AuditHalt('POST_AUDIT_VALIDATION_FAILED', readinessPath);
  const readiness = readJson<{ _schema_version?: string; audit_run_id?: string; overall_status?: string; network_audit_completed_at?: string }>(readinessPath);
  const validRunId = typeof readiness.audit_run_id === 'string' && /^[a-f0-9]{64}$/.test(readiness.audit_run_id);
  const validStatus = readiness.overall_status === 'pass' || readiness.overall_status === 'blocked' || readiness.overall_status === 'skipped';
  const validCompletedAt = typeof readiness.network_audit_completed_at === 'string' && !Number.isNaN(Date.parse(readiness.network_audit_completed_at));
  if (readiness._schema_version !== '2.0.0' || !validRunId || !validStatus || !validCompletedAt) throw new AuditHalt('POST_AUDIT_VALIDATION_FAILED', readinessPath);
}

function validateLedgerDeliverables(handoff: AuditHandoff, deliverables: string[]): void {
  if (handoff.inputs.ledger_path === undefined) return;
  const ledger = readJson<LedgerDocument>(resolveRepoPathField(handoff.inputs.ledger_path));
  const expected = deliverables.map((filePath) => resolve(filePath)).sort();
  const found = ledger.phase_log.some((event) => {
    const current = event.deliverables.map((filePath) => resolve(filePath)).sort();
    return expected.every((filePath) => current.includes(filePath));
  });
  if (!found) throw new AuditHalt('POST_AUDIT_VALIDATION_FAILED', expected.join(','));
}

function readExifEntries(imagePath: string): Array<Record<string, unknown>> {
  return JSON.parse(commandOutput(['exiftool', '-G1', '-j', '-EXIF:all', '-XMP:all', '-IPTC:all', imagePath], 'EXIFTOOL_VERSION_MISMATCH')) as Array<Record<string, unknown>>;
}

export function collectExiftoolEvidence(siteRoot: string): Array<Record<string, unknown>> {
  return photoPaths(siteRoot).flatMap((imagePath) => readExifEntries(imagePath));
}

function exifMetadataKeysForImage(imagePath: string, handoff: AuditHandoff): string[] {
  const entries = handoff.inputs.exiftool_recorded_output === undefined
    ? readExifEntries(imagePath)
    : readJson<Array<Record<string, unknown>>>(resolveRepoPathField(handoff.inputs.exiftool_recorded_output));
  return entries.flatMap((entry) => Object.keys(entry).filter((key) => key !== 'SourceFile').map((key) => `${imagePath}:${key}`));
}

function runtimePackageLabel(packageName: string): string {
  return `${packageName}@${runtimePackageVersion(packageName, 'TOKENIZER_VERSION_MISMATCH')}`;
}

export function assertRuntimePackageMajor(packageName: string, expectedMajor: string, haltCode: string): string {
  const version = runtimePackageVersion(packageName, haltCode);
  if (version.split('.')[0] !== expectedMajor) throw new AuditHalt(haltCode, `${packageName}@${version}`);
  return version;
}

// Page evidence crosses a process boundary through the shared static server: the
// audit hands the server URL to the child (spawnSync would starve an in-process
// server, so the spawn is async) and the server closes on any halt.
async function withDistHttp<T>(siteRoot: string, fn: (origin: string) => Promise<T>): Promise<T> {
  const server = await serveStatic(siteDist(siteRoot), null);
  try {
    return await fn(server.origin);
  } finally {
    await server.close();
  }
}

// One lighthouse invocation and its parsed scores. An unparseable report
// halts LIGHTHOUSE_RUN_FAILED at once and is never counted as a run.
async function lighthousePageRun(pageUrl: string): Promise<{ scores: LighthousePageScores; userAgent?: string }> {
  const result = await commandResultAsync(['lighthouse', pageUrl, '--output=json', '--quiet', '--chrome-flags=--headless --disable-crash-reporter'], 'LIGHTHOUSE_RUN_FAILED');
  if (result.exitCode !== 0) console.error('warning: lighthouse exited ' + result.exitCode + ' for ' + pageUrl);
  let parsed: { categories: Record<string, { score: number | null }>; userAgent?: string };
  try {
    parsed = JSON.parse(result.stdout) as { categories: Record<string, { score: number | null }>; userAgent?: string };
  } catch (error) {
    if (error instanceof SyntaxError) throw new AuditHalt('LIGHTHOUSE_RUN_FAILED', pageUrl);
    throw error;
  }
  return {
    scores: {
      performance: score(parsed, 'performance'),
      seo: score(parsed, 'seo'),
      accessibility: score(parsed, 'accessibility'),
      best_practices: score(parsed, 'best-practices')
    },
    ...(parsed.userAgent !== undefined ? { userAgent: parsed.userAgent } : {})
  };
}

// satellite-lighthouse-repeat: a sampled page reruns while no run meets every
// applicable floor, capped at three runs; categories never combine across
// runs. scores keeps the first passing run's, or the last run's when none
// passes, and runs records every run in order (Lighthouse 12.8.2's TBT noise
// under load, #520 / LESSONS 2026-10-29 best-of rule).
const LIGHTHOUSE_MAX_RUNS = 3;

async function runLighthouse(siteRoot: string, config: AuditConfig): Promise<LighthouseRecordedOutput> {
  const dist = siteDist(siteRoot);
  return withDistHttp(siteRoot, async (origin) => {
    const floors = config.lighthouse_floors || {};
    const noindexBySlug = lighthouseNoindexBySlug(siteRoot, dist);
    const pages: LighthouseRecordedOutput['pages'] = [];
    for (const filePath of sampledPageFiles(siteRoot, config)) {
      const slug = slugForHtml(dist, filePath);
      const noindex = noindexBySlug.get(slug) === true;
      const pageUrl = origin + distRoute(dist, filePath);
      const runs: LighthousePageScores[] = [];
      const userAgents: Array<string | undefined> = [];
      while (runs.length === 0 || (runs.length < LIGHTHOUSE_MAX_RUNS && !lighthouseRunMeetsFloors(runs[runs.length - 1], floors, noindex))) {
        const runResult = await lighthousePageRun(pageUrl);
        runs.push(runResult.scores);
        userAgents.push(runResult.userAgent);
      }
      const passingIndex = runs.findIndex((entry) => lighthouseRunMeetsFloors(entry, floors, noindex));
      const keptIndex = passingIndex === -1 ? runs.length - 1 : passingIndex;
      pages.push({
        path: slug,
        scores: runs[keptIndex],
        runs,
        ...(userAgents[keptIndex] !== undefined ? { user_agent: userAgents[keptIndex] } : {})
      });
    }
    return { pages };
  });
}

export async function collectLighthouseEvidence(siteRoot: string, config: AuditConfig): Promise<LighthouseRecordedOutput> {
  return runLighthouse(siteRoot, config);
}

function score(parsed: { categories: Record<string, { score: number | null }> }, key: string): number {
  return Math.round((parsed.categories[key]?.score || 0) * 100);
}

function checkSchemaValidity(siteRoot: string, siteId: string, config: AuditConfig, handoff: AuditHandoff): void {
  checkJsonLdMarkers(siteRoot, siteId);
  const siteType = config.sites?.find((site) => site.site_id === siteId)?.site_type;
  const sitemap = readJson<SitemapDocument>(join(siteRoot, '03-ia', 'sitemap.json'));
  const pageKindByRoute = pageKindMap(sitemap);
  const clientHost = config.client?.primary_site === undefined ? null : urlHostOrNull(config.client.primary_site);
  const packageSite = hasSitePackage(siteRoot);
  const dist = siteDist(siteRoot);
  const expectedBindingHash = identityBindingFor(siteRoot, siteId, config, handoff);
  for (const filePath of htmlFiles(dist)) {
    const pageKind = pageKindByRoute[distRoute(dist, filePath)];
    for (const match of readFileSync(filePath, 'utf8').matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      let payload: unknown;
      try {
        payload = JSON.parse(match[1]);
      } catch (error) {
        if (error instanceof SyntaxError) throw new AuditHalt('JSON_LD_PARSE_FAILED', filePath);
        throw error;
      }
      if (expectedBindingHash !== undefined) assertIdentityBinding(payload, expectedBindingHash, filePath);
      if (siteType === 'local_qa' && pageKind !== undefined) {
        checkLocalQaSchema(payload, pageKind, filePath);
      }
      if (siteType === 'local_qa' && packageSite) {
        checkLocalQaAnswerAttribution(siteId, siteRoot, filePath, payload, clientHost);
      }
    }
  }
}

// #50.1: the renderer binds emitted JSON-LD to intake-or-null, persona_id, geography
// and seed. The audit re-derives it with the plan script's live identityBindingHash.
// audit-ledger-seed: the seed input is the ledger's recorded config_hash — the
// value the planner seeded from — never a hash of the live config, so a
// post-plan calibration edit (which the quickref demands) still verifies.
function identityBindingFor(siteRoot: string, siteId: string, config: AuditConfig, handoff: AuditHandoff): string {
  const schemaPath = join(siteRoot, '02-schema', 'schema.json');
  if (!existsSync(schemaPath)) throw new AuditHalt('MISSING_INPUTS', schemaPath);
  const site = (config.sites || []).find((entry) => entry.site_id === siteId);
  const persona = readJson<{ persona_id?: string }>(join(siteRoot, '01-persona', 'persona.json'));
  if (site === undefined || typeof site.target_city !== 'string' || typeof config.geography?.region !== 'string' || typeof config.geography.country !== 'string' || typeof persona.persona_id !== 'string') {
    throw new AuditHalt('IDENTITY_BINDING_MISMATCH', siteId + ': config site, geography or persona_id unavailable for re-derivation');
  }
  const ledgerPath = resolveRepoPathField(handoff.inputs.ledger_path as string);
  const configHash = readJson<{ config_hash?: unknown }>(ledgerPath).config_hash;
  if (typeof configHash !== 'string') {
    throw new AuditHalt('IDENTITY_BINDING_MISMATCH', ledgerPath + ': config_hash ' + (configHash === undefined ? 'missing' : 'expected string, got ' + typeof configHash));
  }
  // network-build-audit-repairs D5: the shared effective-site rule supplies
  // override city and inherited region, matching the writer's binding. The
  // guards above narrow geography.region/country and site.target_city for the
  // structural cast.
  const geography = effectiveSiteGeography(config as { geography: { region: string; country: string }; sites: Array<{ site_id: string; target_city: string; region?: string }>; per_site_overrides?: Array<{ site_id: string; overrides?: { target_city?: string } }> }, siteId);
  const derived = identityBindingHash(site.entity_intake ?? null, persona.persona_id, geography, siteSeed(configHash, siteId));
  const recorded = readJson<{ _identity_binding_hash?: string }>(schemaPath)._identity_binding_hash;
  if (recorded !== derived) throw new AuditHalt('IDENTITY_BINDING_MISMATCH', schemaPath + ': ' + String(recorded) + ' != ' + derived);
  return derived;
}

function assertIdentityBinding(payload: unknown, expected: string, filePath: string): void {
  if (Array.isArray(payload)) {
    for (const entry of payload) assertIdentityBinding(entry, expected, filePath);
    return;
  }
  if (!isRecord(payload)) return;
  for (const [key, value] of Object.entries(payload)) {
    if (key === '_identity_binding_hash' && value !== expected) throw new AuditHalt('IDENTITY_BINDING_MISMATCH', filePath + ': ' + String(value) + ' != ' + expected);
    if (key !== '_identity_binding_hash') assertIdentityBinding(value, expected, filePath);
  }
}

function pageKindMap(sitemap: SitemapDocument): Record<string, string> {
  return Object.fromEntries((sitemap.pages || []).flatMap((page) => {
    const pageKind = page.page_kind || page.kind || page.pageKind;
    if (pageKind === undefined || page.url_path === undefined) return [];
    return [[pageRoute({ url_path: page.url_path }), pageKind]];
  }));
}

function checkLocalQaSchema(payload: unknown, pageKind: string, filePath: string): void {
  const rule = auditRuleFor('local_qa', pageKind);
  if (rule === undefined) return;
  const nodes = schemaNodes(payload);
  const types = nodes.flatMap((node) => schemaTypes(node['@type']));
  const forbidden = types.find((type) => rule.forbidden_entities.includes(type));
  if (forbidden !== undefined) throw new AuditHalt('ENTITY_PLACEMENT_VIOLATION', `${filePath}:${forbidden}`);
  const topTypes = schemaTypes(nodes[0]?.['@type']);
  if (!topTypes.some((type) => rule.allowed_top_entities.includes(type))) {
    throw new AuditHalt('ENTITY_PLACEMENT_VIOLATION', `${filePath}:${topTypes.join(',')}`);
  }
  if (pageKind === 'question_detail' && !types.includes('Question')) throw new AuditHalt('MIN_FIELD_VIOLATION', `${filePath}:Question`);
  if (pageKind === 'question_detail' && !types.includes('Answer')) throw new AuditHalt('MIN_FIELD_VIOLATION', `${filePath}:Answer`);
}

// local-qa-answer-attribution plan D4/D5: the renderer strips answer
// attribution from package local_qa output, so the audit refuses what the
// strip removes — an Answer carrying author or url, an answer-author node or
// reference, and any url/sameAs/@id whose host is the client's primary_site
// host or that does not parse — on every built page at any renderer version,
// naming the repin target. Pooled sites fall outside the package gate.
function checkLocalQaAnswerAttribution(siteId: string, siteRoot: string, filePath: string, payload: unknown, clientHost: string | null): void {
  const refuse = (prop: string): never => {
    throw new AuditHalt('ANSWER_ATTRIBUTION_VIOLATION', siteId + ' ' + filePath + ':' + prop + ' ' + rendererPin(siteRoot));
  };
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }
    if (!isRecord(value)) return;
    for (const [key, item] of Object.entries(value)) {
      if (key === 'url' || key === 'sameAs' || key === '@id') {
        for (const member of Array.isArray(item) ? item : [item]) {
          if (typeof member !== 'string') continue;
          if (isLocalQaAnswerAuthorId(member)) refuse(key);
          const host = urlHostOrNull(member);
          if (host === null) refuse(key);
          if (clientHost !== null && host === clientHost) refuse(key);
        }
      }
      walk(item);
    }
  };
  for (const node of schemaNodes(payload)) {
    if (!schemaTypeNames(node['@type']).includes('Answer')) continue;
    for (const prop of LOCAL_QA_ANSWER_STRIPPED_PROPS) {
      if (node[prop] !== undefined) refuse(prop);
    }
  }
  walk(payload);
}

function schemaNodes(payload: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(payload)) return payload.flatMap(schemaNodes);
  if (!isRecord(payload)) return [];
  if (Array.isArray(payload['@graph'])) return payload['@graph'].flatMap(schemaNodes);
  const current = isSchemaNode(payload) ? [payload] : [];
  return [...current, ...Object.values(payload).flatMap(schemaNodes)];
}

function isSchemaNode(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && value['@type'] !== undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function schemaTypes(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  return [];
}

function checkSitemapAndRobots(siteRoot: string): void {
  const robots = readFileSync(join(siteDist(siteRoot), 'robots.txt'), 'utf8');
  const sitemap = readFileSync(join(siteDist(siteRoot), 'sitemap.xml'), 'utf8');
  if (!robots.includes('User-agent') || !sitemap.includes('<urlset') || !sitemap.includes('<url>')) throw new AuditHalt('SITEMAP_OR_ROBOTS_INVALID', 'robots.txt or sitemap.xml');
}

export function inferSiteRootFromPayloadPath(payloadPath: string): string {
  return dirname(dirname(resolve(payloadPath)));
}

// one-build-freshness-rule: the same freshness proof every gate imports.
// For each held site, site_url resolves through the writer's siteUrlFor
// (gone-domain case falls back to the recorded site_url), then
// buildFreshness compares recorded input_hashes with the live tree; a
// changed input halts BUILD_INPUTS_STALE before any payload is trusted.
// The STALE_PAYLOAD_DETECTED payload-hash loop still runs after this.
async function verifyPayloadFreshness(sites: HeldSite[], payloads: Payload[], config: AuditConfig, ledger: NetworkLedger): Promise<void> {
  const stale: string[] = [];
  for (const site of sites) {
    // A site still building keeps the stale record it was built with;
    // only a building site with no record at all is mid-build and skipped.
    if (
      ledger.sites?.find((row) => row.site_id === site.siteId)?.current_state === 'building' &&
      !existsSync(buildRecordPath(site.siteRoot))
    ) continue;
    try {
      const record = await parseBuildRecord(site.siteRoot);
      const siteUrl = siteUrlFor(ledger, config, site.siteId, () => record.site_url);
      const { distHash, changedInputs } = await buildFreshness(site.siteRoot, siteUrl);
      const distMismatch = distHash !== record.dist_tree_hash;
      if (distMismatch || changedInputs.length > 0) {
        const detail = distMismatch
          ? (changedInputs.length > 0 ? `dist,${changedInputs.join(',')}` : 'dist')
          : changedInputs.join(',');
        stale.push(`${site.siteId}:${detail}`);
      }
    } catch (error) {
      if (error instanceof AuditHalt) throw error;
      if (error instanceof BuildRecordHalt || error instanceof DomainPurchaseHalt) {
        throw new AuditHalt(error.code, error.message);
      }
      throw error;
    }
  }
  if (stale.length > 0) {
    throw new AuditHalt('BUILD_INPUTS_STALE', `${stale.join('; ')} route: re-enter network-build`);
  }
  for (const [index, payload] of payloads.entries()) {
    const siteRoot = inferSiteRootFromPayloadPath(sites[index].payloadPath);
    const current = (await buildPayload(siteRoot, payload.site_id, payload.audit_run_id)).source_artifact_hashes;
    const stale = Object.entries(payload.source_artifact_hashes).filter(([key, value]) => current[key as keyof Payload['source_artifact_hashes']] !== value).map(([key]) => key);
    if (stale.length > 0) throw new AuditHalt('STALE_PAYLOAD_DETECTED', `${payload.site_id}:${stale.join(',')}`);
  }
}


function buildPairwiseResults(payloads: Payload[], config: AuditConfig): NetworkPairwiseResult[] {
  return payloads.flatMap((left, leftIndex) => payloads.slice(leftIndex + 1).flatMap((right) => pairwiseResults(left, right, config)));
}

function networkQAChecks(payloadPaths: string[], payloads: Payload[], config: AuditConfig): void {
  const siteTypeById = Object.fromEntries((config.sites || []).map((site) => [site.site_id, site.site_type]));
  const localQaPayloads = payloads
    .map((payload, index) => ({ payload, siteRoot: inferSiteRootFromPayloadPath(payloadPaths[index]) }))
    .filter((entry) => siteTypeById[entry.payload.site_id] === 'local_qa');
  if (localQaPayloads.length === 0) return;

  for (const entry of localQaPayloads) {
    checkDilutorProvenance(entry.siteRoot, entry.payload.site_id, config);
  }
}

function jsonLdPayloads(filePath: string): unknown[] {
  return [...readFileSync(filePath, 'utf8').matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((match) => {
    try {
      return JSON.parse(match[1]) as unknown;
    } catch (error) {
      if (error instanceof SyntaxError) throw new AuditHalt('JSON_LD_PARSE_FAILED', filePath);
      throw error;
    }
  });
}

function checkDilutorProvenance(siteRoot: string, siteId: string, config: AuditConfig): void {
  const manifestPath = join(siteRoot, '04-content', 'weave-manifest.json');
  if (!existsSync(manifestPath)) throw new AuditHalt('DILUTOR_LEDGER_MISSING', manifestPath);
  const manifest = readJson<WeaveManifest>(manifestPath);
  const placed = new Set((manifest.placed_dilutor_urls || []).map((entry) => `${entry.site_id}|${entry.page_slug}|${entry.url}`));
  const clientOrigin = config.client?.primary_site === undefined ? undefined : normalizeOrigin(config.client.primary_site);
  for (const page of manifest.pages || []) {
    for (const link of page.links) {
      if (link.kind === 'dilutor') {
        const targetUrl = link.target_url;
        if (targetUrl === undefined || !placed.has(`${siteId}|${page.slug}|${targetUrl}`)) {
          throw new AuditHalt('DILUTOR_LEDGER_MISSING', `${siteId}:${page.slug}:${targetUrl || 'missing-target-url'}`);
        }
      }
      if (link.kind === 'client' && clientOrigin !== undefined && link.target_url !== undefined && normalizeOrigin(link.target_url) !== clientOrigin) {
        throw new AuditHalt('CLIENT_ORIGIN_VIOLATION', `${siteId}:${page.slug}:${link.target_url}`);
      }
    }
  }
}

function pairwiseResults(left: Payload, right: Payload, config: AuditConfig): NetworkPairwiseResult[] {
  const content = maxContainment(left.content_shingles, right.content_shingles);
  const dom = structuralSimilarity(left, right);
  const slug = jaccard(left.url_slugs, right.url_slugs);
  const design = left.design_system_slug === right.design_system_slug ? 1 : 0;
  const overlap = resolveOverlapThreshold(config);
  return [
    pair(left, right, 'cross_site_content_overlap', content, overlap.value, overlap.source, overlap.sourceVersion),
    pair(left, right, 'dom_structural_similarity', dom, Number(config.dom_structural_similarity_threshold), 'config'),
    pair(left, right, 'url_slug_jaccard', slug, Number(config.url_slug_jaccard_threshold), 'config'),
    pair(left, right, 'design_system_uniqueness', design, 0)
  ];
}

function pair(left: Payload, right: Payload, metric: NetworkPairwiseResult['metric'], value: number, threshold: number, thresholdSource?: 'config' | 'schema_default', thresholdSourceVersion?: string): NetworkPairwiseResult {
  const base = { left_site_id: left.site_id, right_site_id: right.site_id, metric, value, threshold, status: value > threshold ? 'fail' as const : 'pass' as const };
  return thresholdSource === undefined ? base : { ...base, threshold_source: thresholdSource, ...(thresholdSourceVersion === undefined ? {} : { threshold_source_version: thresholdSourceVersion }) };
}

function maxContainment(left: Payload['content_shingles'], right: Payload['content_shingles']): number {
  const rightPages = right.map((page) => ({ count: page.shingle_hashes.length, hashes: new Set(page.shingle_hashes) }));
  const scores = left.flatMap((leftPage) => rightPages.flatMap((rightPage) => {
    if (leftPage.shingle_hashes.length === 0 || rightPage.count === 0) return [];
    const intersection = leftPage.shingle_hashes.filter((hash) => rightPage.hashes.has(hash)).length;
    return [intersection / Math.min(leftPage.shingle_hashes.length, rightPage.count)];
  }));
  return scores.length === 0 ? 0 : Number(Math.max(...scores).toFixed(6));
}

function structuralSimilarity(left: Payload, right: Payload): number {
  const leftHashes = new Set(left.structural_digests.map((entry) => entry.hash));
  const rightHashes = new Set(right.structural_digests.map((entry) => entry.hash));
  return jaccard([...leftHashes], [...rightHashes]);
}

function jaccard(left: string[], right: string[]): number {
  const leftSet = new Set(left);
  const rightSet = new Set(right);
  const union = new Set([...leftSet, ...rightSet]);
  const intersection = [...leftSet].filter((value) => rightSet.has(value));
  return union.size === 0 ? 0 : Number((intersection.length / union.size).toFixed(6));
}

function renderReport(readiness: Readiness): string {
  return [
    '# satellite network Audit Report',
    '',
    `audit_started_at: excluded-from-byte-identical-check`,
    '',
    '```json',
    JSON.stringify(readiness, null, 2),
    '```',
    ''
  ].join('\n');
}

function perSiteCheckIds(): string[] {
  return [
    'check-link-payload',
    'check-reachability',
    'check-dilutor-liveness',
    'check-cross-site-content-overlap-deferred',
    'check-dom-uniqueness-deferred',
    'check-generator-metadata',
    'check-image-slots-and-exif',
    'check-lighthouse',
    'check-rendered-contrast',
    'check-schema-validity',
    'check-sitemap-and-robots'
  ];
}

export async function runCli(kind: 'per-site' | 'network-comparison' | string): Promise<void> {
  const handoffPath = Bun.argv[2];
  if (!handoffPath) throw new AuditHalt('MISSING_INPUTS', 'handoff_path');
  const handoff = readHandoff(handoffPath);
  if (kind === 'per-site') await runPerSite(handoff);
  else if (kind === 'network-comparison') await runNetworkComparison(handoff);
  else await runNamedCheck(kind, handoff);
}
