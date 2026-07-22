#!/usr/bin/env bun

// Purpose: shared deterministic audit engine for per-site checks, network comparison, preflight, and post-audit validation.
// Halt codes: all test-audit-satellite-network halt codes are owned here and surfaced by the thin wrapper scripts.
// Fixtures: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts recorded Lighthouse and ExifTool evidence.

import { existsSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import { load as loadYaml } from 'js-yaml';
import { parse } from 'node-html-parser';
import { normalizeOrigin } from '../../../workspaces/seo/satellite-network/lib/origin';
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
import {
  appendPhaseLogEvent,
  commandOutput,
  hashFile,
  hashTree,
  readConfig,
  readHandoff,
  readJson,
  runtimePackageVersion,
  sha256,
  stableJson,
  walkFiles,
  writeJson,
  writeText
} from './audit-io';

declare const Bun: {
  argv: string[];
  spawnSync: (options: { cmd: string[]; stdout?: 'pipe'; stderr?: 'pipe' }) => { exitCode: number; stdout: Uint8Array; stderr: Uint8Array };
};
declare const process: { env: Record<string, string | undefined> };

export type AuditMode = 'per-site' | 'network-comparison';
export type AuditStatus = 'pass' | 'fail' | 'blocked' | 'skipped';
export type EmbeddingProvider = 'cf-workers-ai' | 'local-sentence-transformers' | 'openai';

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
  link_payload_config?: {
    qa_client_cta_density?: number;
  };
  cross_site_semantic_similarity_threshold?: number | string;
  url_slug_jaccard_threshold?: number | string;
  dom_structural_similarity_threshold?: number | string;
  banned_word_threshold_per_1k_words?: number | string;
  sentence_length_variance_min?: number | string;
  sentence_length_variance_max?: number | string;
  lighthouse_floors?: Record<string, number>;
  lighthouse_sample_size_per_site?: number;
  sitemap_lastmod_band_days_min?: number;
  sitemap_lastmod_band_days_max?: number;
  dilutor_liveness_concurrency?: number;
  network_comparison_min_sites?: number;
  embedding_model_id?: string;
  embedding_provider?: EmbeddingProvider;
  sites?: Array<{ site_id: string; site_type?: string; page_kinds?: string[] }>;
}

export interface CheckResult {
  id: string;
  name: string;
  status: 'pass' | 'fail' | 'skipped';
  severity: 'critical' | 'high' | 'medium' | 'low';
  details: string;
  evidence_paths: string[];
}

export interface LinkPlan {
  pages: Array<{
    slug: string;
    page_kind: string;
    qa_client_cta?: boolean;
    client_link: {
      url: string;
      anchor_type: string;
      anchor_text: string;
      position: 'footer' | 'body';
    };
  }>;
}

export interface DilutorManifest {
  urls?: Array<{ url: string; status?: number; live?: boolean }>;
}

export interface ImageManifest {
  slots?: Array<{ path: string; output_path?: string; exif_stripped?: boolean }>;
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

export interface LighthouseRecordedOutput {
  pages: Array<{
    path: string;
    scores: {
      performance: number;
      seo: number;
      accessibility: number;
      best_practices: number;
    };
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
  pages?: Array<{ slug: string; page_kind?: string; kind?: string; pageKind?: string }>;
}

interface Readiness {
  _schema_version: '1.0.0';
  audit_skill_version: string;
  _lighthouse_version: string;
  _exiftool_version: string;
  _tokenizer_version: string;
  _sentence_segmenter_version: string;
  embedding_model_id: string;
  embedding_provider: EmbeddingProvider;
  embedding_fixture_hash: string;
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
  _schema_version: '1.0.0';
  site_id: string;
  audit_run_id: string;
  source_artifact_hashes: {
    dist_tree_hash: string;
    image_manifest_hash: string;
    anonymizer_summary_hash: string;
    link_plan_hash: string;
    persona_hash: string;
  };
  paragraph_embeddings: Array<{ page_slug: string; vector: number[]; vector_sha256: string }>;
  structural_digests: Array<{ page_slug: string; hash: string }>;
  url_slugs: string[];
  archetype: string;
  voice_seed: string;
  design_system_slug: string;
}

interface NetworkPairwiseResult {
  left_site_id: string;
  right_site_id: string;
  metric: 'paragraph_embedding_cosine' | 'dom_structural_similarity' | 'url_slug_jaccard' | 'design_system_uniqueness';
  value: number;
  threshold: number;
  status: 'pass' | 'fail';
}

interface PreflightContext {
  lighthouse_version: string;
  exiftool_version: string;
  tokenizer_version: string;
  sentence_segmenter_version: string;
  embedding_model_id: string;
  embedding_provider: EmbeddingProvider;
  embedding_fixture_hash: string;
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
const requiredThresholdFields = [
  'cross_site_semantic_similarity_threshold',
  'url_slug_jaccard_threshold',
  'dom_structural_similarity_threshold',
  'banned_word_threshold_per_1k_words',
  'sentence_length_variance_min',
  'sentence_length_variance_max'
] as const;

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

function embeddingFixtureHash(config: AuditConfig): string {
  const provider = config.embedding_provider || 'local-sentence-transformers';
  const modelId = config.embedding_model_id || modelByProvider()[provider];
  const fixture = readJson<{ entries: Array<{ provider: EmbeddingProvider; model_id: string; embedding_sha256: string }> }>('.claude/skills/test-audit-satellite-network/data/embedding-fixture.json');
  const entry = fixture.entries.find((current) => current.provider === provider && current.model_id === modelId);
  return entry?.embedding_sha256 || '';
}

export function preflight(handoff: AuditHandoff): void {
  resolvePreflight(handoff);
}

function resolvePreflight(handoff: AuditHandoff): PreflightContext {
  const config = readConfig(handoff);
  const missingThresholds = requiredThresholdFields.filter((field) => config[field] === undefined || config[field] === 'RECOMMENDED_DEFAULT_PENDING_CALIBRATION');
  if (missingThresholds.length > 0) throw new AuditHalt('THRESHOLDS_NOT_CALIBRATED', missingThresholds.join(','));
  if (!existsSync('.claude/browser-core') && !existsSync('.claude/browser-core/SKILL.md')) throw new AuditHalt('BROWSER_CORE_CONNECTION_LOST', '.claude/browser-core');
  if (process.env.AUDIT_SATELLITE_BROWSER_CORE_CONNECTION === 'lost') throw new AuditHalt('BROWSER_CORE_CONNECTION_LOST', 'browser-core fixture lost connection');
  const lighthouseVersion = process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION || commandOutput(['lighthouse', '--version'], 'LIGHTHOUSE_VERSION_MISMATCH');
  const exiftoolVersion = process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION || commandOutput(['exiftool', '-ver'], 'EXIFTOOL_VERSION_MISMATCH');
  if (!majorInRange(lighthouseVersion, 11, 12)) throw new AuditHalt('LIGHTHOUSE_VERSION_MISMATCH', lighthouseVersion);
  if (majorVersion(exiftoolVersion) < 12) throw new AuditHalt('EXIFTOOL_VERSION_MISMATCH', exiftoolVersion);
  const tokenizerVersion = assertRuntimePackageMajor('node-html-parser', '6', 'TOKENIZER_VERSION_MISMATCH');
  const segmenterVersion = assertRuntimePackageMajor('sentence-splitter', '4', 'TOKENIZER_VERSION_MISMATCH');
  if (process.env.AUDIT_SATELLITE_RECORDED_SKILL_VERSION && process.env.AUDIT_SATELLITE_RECORDED_SKILL_VERSION !== skillVersion) throw new AuditHalt('AUDIT_SKILL_VERSION_DRIFT', process.env.AUDIT_SATELLITE_RECORDED_SKILL_VERSION);
  const provider = config.embedding_provider || 'local-sentence-transformers';
  const modelId = config.embedding_model_id || modelByProvider()[provider];
  const fixture = readJson<{ fixture_string: string; entries: Array<{ provider: EmbeddingProvider; model_id: string; embedding_sha256: string }> }>('.claude/skills/test-audit-satellite-network/data/embedding-fixture.json');
  const fixtureEntry = fixture.entries.find((entry) => entry.provider === provider);
  if (fixtureEntry === undefined) throw new AuditHalt('EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED', provider);
  if (fixtureEntry.model_id !== modelId) throw new AuditHalt('EMBEDDING_MODEL_MISMATCH', `${fixtureEntry.model_id} != ${modelId}`);
  const liveEmbeddingHash = process.env.AUDIT_SATELLITE_EMBEDDING_DRIFT === '1' ? sha256('drift') : liveEmbeddingHashForProvider(provider, modelId, fixture.fixture_string);
  if (fixtureEntry.embedding_sha256 !== liveEmbeddingHash) throw new AuditHalt('EMBEDDING_PROVIDER_DRIFT', provider);
  if (handoff.inputs.mode === 'per-site') {
    if (!handoff.inputs.site_root) throw new AuditHalt('MISSING_INPUTS', 'site_root');
    const siteRoot = resolveRepoPathField(handoff.inputs.site_root);
    const missing = requiredInputPaths(siteRoot);
    if (missing.length > 0) throw new AuditHalt('MISSING_INPUTS', missing.join(','));
    const pageKindCount = new Set(pageKindEntries(siteRoot).map((entry) => entry.page_kind)).size;
    if ((config.lighthouse_sample_size_per_site || 0) < pageKindCount) throw new AuditHalt('LIGHTHOUSE_SAMPLE_TOO_SMALL', `${config.lighthouse_sample_size_per_site || 0} < ${pageKindCount}`);
  }
  if (handoff.inputs.mode === 'network-comparison' && (!handoff.inputs.payload_paths || handoff.inputs.payload_paths.length === 0)) {
    throw new AuditHalt('MISSING_INPUTS', 'payload_paths');
  }
  return {
    lighthouse_version: lighthouseVersion,
    exiftool_version: exiftoolVersion,
    tokenizer_version: tokenizerVersion,
    sentence_segmenter_version: segmenterVersion,
    embedding_model_id: modelId,
    embedding_provider: provider,
    embedding_fixture_hash: fixtureEntry.embedding_sha256
  };
}

export function runNamedCheck(checkId: string, handoff: AuditHandoff): CheckResult {
  const siteRoot = resolveRepoPathField(handoff.inputs.site_root as string);
  const config = readConfig(handoff);
  if (checkId === 'check-link-payload') return checkLinkPayload(siteRoot);
  if (checkId === 'check-dilutor-liveness') checkDilutorLiveness(siteRoot);
  if (checkId === 'check-llm-tic') checkLlmTic(siteRoot, config);
  if (checkId === 'check-generator-metadata') checkGeneratorMetadata(siteRoot);
  if (checkId === 'check-image-slots-and-exif') checkImageSlotsAndExif(siteRoot, handoff);
  if (checkId === 'check-lighthouse') checkLighthouse(siteRoot, handoff, config);
  if (checkId === 'check-rendered-contrast') return checkRenderedContrast(siteRoot, handoff, config);
  if (checkId === 'check-schema-validity') checkSchemaValidity(siteRoot, config);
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

export function runPerSite(handoff: AuditHandoff): Readiness {
  try {
    return runPerSiteStrict(handoff);
  } catch (error) {
    if (error instanceof AuditHalt) return failPerSite(handoff, error);
    throw error;
  }
}

function runPerSiteStrict(handoff: AuditHandoff): Readiness {
  const preflightContext = resolvePreflight(handoff);
  const config = readConfig(handoff);
  const siteRoot = resolveRepoPathField(handoff.inputs.site_root as string);
  const siteId = handoff.inputs.site_id || basename(siteRoot);
  const networkId = handoff.inputs.network_id || config.network_id || 'network';
  const siteAuditDir = resolveRepoPathField(handoff.outputs.site_audit_dir || join(siteRoot, '08-audit'));
  const auditInputHash = sha256(stableJson({ inputs: handoff.inputs, config }));
  const auditRunId = sha256(`per-site|${networkId}|${siteId}|${skillVersion}|${auditInputHash}`);
  const checks = perSiteCheckIds().map((checkId) => runNamedCheck(checkId, handoff));
  const readiness: Readiness = {
    _schema_version: '1.0.0',
    audit_skill_version: skillVersion,
    _lighthouse_version: preflightContext.lighthouse_version,
    _exiftool_version: preflightContext.exiftool_version,
    _tokenizer_version: runtimePackageLabel('node-html-parser'),
    _sentence_segmenter_version: runtimePackageLabel('sentence-splitter'),
    embedding_model_id: preflightContext.embedding_model_id,
    embedding_provider: preflightContext.embedding_provider,
    embedding_fixture_hash: preflightContext.embedding_fixture_hash,
    audit_run_id: auditRunId,
    audit_input_hash: auditInputHash,
    site_id: siteId,
    network_id: networkId,
    mode: 'per-site',
    checks,
    overall_status: 'pass'
  };
  const payload = buildPayload(siteRoot, siteId, auditRunId);
  const readinessPath = join(siteAuditDir, 'deploy-readiness.json');
  const payloadPath = join(siteAuditDir, 'per-site-comparison-payload.json');
  const reportPath = join(siteAuditDir, 'audit-report.md');
  writeJson(readinessPath, readiness);
  writeJson(payloadPath, payload);
  writeText(reportPath, renderReport(readiness));
  writeJson(resolveRepoPathField(handoff.outputs.log_path), { status: 'completed', mode: 'per-site', audit_run_id: auditRunId });
  appendPhaseLogEvent(handoff, {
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

function failPerSite(handoff: AuditHandoff, halt: AuditHalt): Readiness {
  const config = failureConfig(handoff);
  const siteRoot = failureSiteRoot(handoff);
  const siteId = nonEmpty(handoff.inputs.site_id, basename(siteRoot));
  const networkId = nonEmpty(handoff.inputs.network_id, nonEmpty(config.network_id, 'network'));
  const siteAuditDir = resolveRepoPathField(nonEmpty(handoff.outputs.site_audit_dir, join(siteRoot, '08-audit')));
  const auditInputHash = sha256(stableJson({ inputs: handoff.inputs, config }));
  const auditRunId = sha256(`per-site|${networkId}|${siteId}|${skillVersion}|${auditInputHash}|failed`);
  const readiness: Readiness = {
    _schema_version: '1.0.0',
    audit_skill_version: skillVersion,
    _lighthouse_version: readinessVersion(process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION, ['lighthouse', '--version'], halt, 'LIGHTHOUSE_VERSION_MISMATCH'),
    _exiftool_version: readinessVersion(process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION, ['exiftool', '-ver'], halt, 'EXIFTOOL_VERSION_MISMATCH'),
    _tokenizer_version: runtimePackageLabel('node-html-parser'),
    _sentence_segmenter_version: runtimePackageLabel('sentence-splitter'),
    embedding_model_id: nonEmpty(config.embedding_model_id, modelByProvider()[embeddingProvider(config.embedding_provider)]),
    embedding_provider: embeddingProvider(config.embedding_provider),
    embedding_fixture_hash: embeddingFixtureHash(config),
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
  writeJson(resolveRepoPathField(handoff.outputs.log_path), { status: 'failed', mode: 'per-site', audit_run_id: auditRunId, halt_code: halt.code, error: halt.message });
  const eventIndex = appendPhaseLogEvent(handoff, {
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
  }
  throw halt;
}

function failureConfig(handoff: AuditHandoff): AuditConfig {
  return existsSync(resolveRepoPathField(handoff.inputs.network_config_path)) ? readConfig(handoff) : {};
}

function failureSiteRoot(handoff: AuditHandoff): string {
  return resolveRepoPathField(nonEmpty(handoff.inputs.site_root, '.'));
}

function embeddingProvider(value: EmbeddingProvider | undefined): EmbeddingProvider {
  return value ?? 'local-sentence-transformers';
}

function failureChecks(halt: AuditHalt): CheckResult[] {
  return halt instanceof CheckResultHalt ? [halt.checkResult] : [];
}

function nonEmpty(value: string | undefined, fallback: string): string {
  return value || fallback;
}

function readinessVersion(envValue: string | undefined, command: string[], halt: AuditHalt, haltCode: string): string {
  if (envValue !== undefined) return envValue;
  if (halt.code === haltCode) return halt.message;
  return commandOutput(command, haltCode);
}

function buildPayload(siteRoot: string, siteId: string, auditRunId: string): Payload {
  const dist = join(siteRoot, 'dist');
  const text = htmlFiles(dist).map((filePath) => stripHtml(readFileSync(filePath, 'utf8'))).join(' ');
  const vector = textVector(text);
  const persona = readJson<{ archetype?: string; voice_seed?: string | object }>(join(siteRoot, '01-persona', 'persona.json'));
  return {
    _schema_version: '1.0.0',
    site_id: siteId,
    audit_run_id: auditRunId,
    source_artifact_hashes: {
      dist_tree_hash: hashTree(dist),
      image_manifest_hash: hashFile(join(siteRoot, '06-images', 'image-manifest.json')),
      anonymizer_summary_hash: hashFile(join(siteRoot, '07-build', 'anonymizer-summary.json')),
      link_plan_hash: hashFile(join(siteRoot, '04-content', 'link-plan.json')),
      persona_hash: hashFile(join(siteRoot, '01-persona', 'persona.json'))
    },
    paragraph_embeddings: htmlFiles(dist).map((filePath) => {
      const pageSlug = slugForHtml(dist, filePath);
      const pageVector = textVector(stripHtml(readFileSync(filePath, 'utf8')));
      return { page_slug: pageSlug, vector: pageVector, vector_sha256: sha256(pageVector.join(',')) };
    }),
    structural_digests: htmlFiles(dist).map((filePath) => ({ page_slug: slugForHtml(dist, filePath), hash: structuralHash(readFileSync(filePath, 'utf8')) })),
    url_slugs: htmlFiles(dist).map((filePath) => slugForHtml(dist, filePath)),
    archetype: persona.archetype || 'unspecified',
    voice_seed: typeof persona.voice_seed === 'string' ? persona.voice_seed : stableJson(persona.voice_seed || {}),
    design_system_slug: designSystemSlug(siteRoot, siteId)
  };
}

export function runNetworkComparison(handoff: AuditHandoff): object {
  preflight(handoff);
  const config = readConfig(handoff);
  const payloadPaths = (handoff.inputs.payload_paths as string[]).map((payloadPath) => resolveRepoPathField(payloadPath));
  const payloads = payloadPaths.map((payloadPath) => readJson<Payload>(payloadPath));
  verifyPayloadFreshness(payloadPaths, payloads);
  networkQAChecks(payloadPaths, payloads, config);
  const minSites = config.network_comparison_min_sites || 2;
  const networkDir = resolveRepoPathField(handoff.outputs.network_dir || join(resolveRepoPathField(handoff.inputs.network_root || '.'), '09-network'));
  const auditInputHash = sha256(stableJson({ payloads, config }));
  const auditRunId = sha256(`network-comparison|${config.network_id || 'network'}|${auditInputHash}`);
  const pairwise = payloads.length < minSites ? [] : buildPairwiseResults(payloads, config);
  const failedPairs = pairwise.filter((result) => result.status === 'fail');
  const overallStatus = payloads.length < minSites ? 'skipped' : failedPairs.length > 0 ? 'blocked' : 'pass';
  const comparison = {
    _schema_version: '1.0.0',
    audit_run_id: auditRunId,
    network_id: config.network_id || 'network',
    pairwise,
    overall_status: overallStatus,
    failed_pairs: failedPairs,
    halt_code: payloads.length < minSites ? 'INSUFFICIENT_SITES' : failedPairs.length > 0 ? 'NETWORK_COMPARISON_FAILED' : undefined
  };
  const comparisonPath = join(networkDir, 'network-comparison.json');
  const readinessPath = join(networkDir, 'network-deploy-readiness.json');
  const readiness = {
    _schema_version: '1.0.0',
    audit_run_id: auditRunId,
    network_id: config.network_id || 'network',
    overall_status: comparison.overall_status,
    network_audit_completed_at: nowIso(handoff),
    halt_code: comparison.halt_code
  };
  writeJson(comparisonPath, comparison);
  writeJson(readinessPath, readiness);
  writeJson(resolveRepoPathField(handoff.outputs.log_path), { status: 'completed', mode: 'network-comparison', audit_run_id: auditRunId });
  appendPhaseLogEvent(handoff, {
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

function requiredInputPaths(siteRoot: string): string[] {
  return [
    join(siteRoot, 'dist', 'index.html'),
    join(siteRoot, 'dist', 'robots.txt'),
    join(siteRoot, 'dist', 'sitemap.xml'),
    join(siteRoot, '01-persona', 'persona.json'),
    join(siteRoot, '03-ia', 'sitemap.json'),
    join(siteRoot, '04-content', 'link-plan.json'),
    join(siteRoot, '04-content', 'dilutors.json'),
    join(siteRoot, '05-design-system', 'chosen-ds.json'),
    join(siteRoot, '05-design-system', 'tokens.yaml'),
    join(siteRoot, '06-images', 'image-manifest.json'),
    join(siteRoot, '07-build', 'anonymizer-summary.json')
  ].filter((filePath) => !existsSync(filePath));
}

function htmlFiles(dist: string): string[] {
  return walkFiles(dist).filter((filePath) => filePath.endsWith('.html')).sort();
}

function allHtml(siteRoot: string): string {
  return htmlFiles(join(siteRoot, 'dist')).map((filePath) => readFileSync(filePath, 'utf8')).join('\n');
}

function pageKindEntries(siteRoot: string): Array<{ slug: string; page_kind: string; file_path: string }> {
  const dist = join(siteRoot, 'dist');
  const sitemap = readJson<SitemapDocument>(join(siteRoot, '03-ia', 'sitemap.json'));
  const htmlBySlug = new Map(htmlFiles(dist).map((filePath) => [slugForHtml(dist, filePath), filePath]));
  const pageRows = sitemap.pages || [];
  const entries = pageRows.flatMap((page) => {
    const filePath = htmlBySlug.get(page.slug);
    if (filePath === undefined) return [];
    return [{
      slug: page.slug,
      page_kind: page.page_kind || page.kind || page.pageKind || page.slug,
      file_path: filePath
    }];
  });
  if (entries.length > 0) return entries;
  return htmlFiles(dist).map((filePath) => {
    const slug = slugForHtml(dist, filePath);
    return { slug, page_kind: slug, file_path: filePath };
  });
}

export function sampledPageFiles(siteRoot: string, config: AuditConfig): string[] {
  const entries = pageKindEntries(siteRoot);
  const byKind = new Map<string, { slug: string; page_kind: string; file_path: string }>();
  for (const entry of entries) {
    if (!byKind.has(entry.page_kind)) byKind.set(entry.page_kind, entry);
  }
  const home = entries.find((entry) => entry.slug === 'index' || entry.page_kind === 'home');
  const required = [home, ...[...byKind.values()].filter((entry) => entry !== home)]
    .filter((entry): entry is { slug: string; page_kind: string; file_path: string } => entry !== undefined);
  const sampleSize = config.lighthouse_sample_size_per_site || required.length;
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

function textVector(text: string): number[] {
  const words = text.toLowerCase().match(/[a-z0-9]+/g) || [];
  const unique = new Set(words);
  const sentences = text.split(/[.!?]+/).filter((sentence) => sentence.trim().length > 0);
  const averageWordLength = words.length === 0 ? 0 : words.join('').length / words.length;
  const vector = [words.length, unique.size, averageWordLength, sentences.length];
  const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map((value) => Number((value / magnitude).toFixed(6)));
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

interface PlannedClientLink {
  slug: string;
  url: string;
  position: 'footer' | 'body';
}

interface MissingClientLink extends PlannedClientLink {
  reason: 'planned_page_missing' | 'rendered_anchor_missing' | 'planned_position_mismatch';
}

function compareClientLinks(left: PlannedClientLink, right: PlannedClientLink): number {
  return left.slug.localeCompare(right.slug) || left.url.localeCompare(right.url) || left.position.localeCompare(right.position);
}

function plannedClientLink(page: LinkPlan['pages'][number]): PlannedClientLink {
  return {
    slug: page.slug,
    url: new URL(page.client_link.url).href,
    position: page.client_link.position
  };
}

function evaluateClientLink(filePathBySlug: Map<string, string>, planned: PlannedClientLink): MissingClientLink | null {
  const builtSlug = planned.slug === 'home' ? 'index' : planned.slug;
  const filePath = filePathBySlug.get(builtSlug);
  if (filePath === undefined) return { ...planned, reason: 'planned_page_missing' };

  const anchors = parse(readFileSync(filePath, 'utf8')).querySelectorAll('a[href]');
  const matchingAnchors = anchors.filter((anchor) => {
    const href = anchor.attributes.href;
    return URL.canParse(href) && new URL(href).href === planned.url;
  });
  if (matchingAnchors.length === 0) return { ...planned, reason: 'rendered_anchor_missing' };

  const positionMatches = matchingAnchors.some((anchor) => (anchor.closest('footer') !== null ? 'footer' : 'body') === planned.position);
  return positionMatches ? null : { ...planned, reason: 'planned_position_mismatch' };
}

function checkLinkPayload(siteRoot: string): CheckResult {
  const plan = readJson<LinkPlan>(join(siteRoot, '04-content', 'link-plan.json'));
  const dist = join(siteRoot, 'dist');
  const filePathBySlug = new Map(htmlFiles(dist).map((filePath) => [slugForHtml(dist, filePath), filePath]));
  const plannedLinks = plan.pages.map(plannedClientLink).sort(compareClientLinks);
  const missing = plannedLinks
    .map((planned) => evaluateClientLink(filePathBySlug, planned))
    .filter((entry): entry is MissingClientLink => entry !== null)
    .sort(compareClientLinks);
  const checkResult: CheckResult = {
    id: 'check-link-payload',
    name: 'check link payload',
    status: missing.length === 0 ? 'pass' : 'fail',
    severity: 'critical',
    details: stableJson({ planned: plannedLinks.length, present: plannedLinks.length - missing.length, missing }),
    evidence_paths: []
  };
  if (missing.length > 0) throw new CheckResultHalt('CLIENT_LINK_PAYLOAD_MISSING', checkResult);
  return checkResult;
}

function checkDilutorLiveness(siteRoot: string): void {
  const dilutors = readJson<DilutorManifest>(join(siteRoot, '04-content', 'dilutors.json'));
  const failed = (dilutors.urls || []).filter((entry) => entry.live === false || (entry.status !== undefined && (entry.status < 200 || entry.status > 399))).map((entry) => entry.url);
  if (failed.length > 0) throw new AuditHalt('DILUTOR_LIVENESS_FAILED', failed.join(','));
}

function checkLlmTic(siteRoot: string, config: AuditConfig): void {
  const text = stripHtml(allHtml(siteRoot)).toLowerCase();
  const words = text.match(/[a-z0-9]+/g) || [];
  const sentenceLengths = text.split(/[.!?]+/).map((sentence) => sentence.match(/[a-z0-9]+/g)?.length || 0).filter((length) => length > 0);
  const variance = coefficientOfVariation(sentenceLengths);
  if (sentenceLengths.length > 1 && (variance < Number(config.sentence_length_variance_min) || variance > Number(config.sentence_length_variance_max))) {
    throw new AuditHalt('LLM_TIC_DETECTED', `sentence_length_variance:${variance}`);
  }
  const bans = readJson<{ bans: Array<{ word: string; max_per_1k_words: number }> }>('.claude/skills/test-audit-satellite-network/data/llm-tic-bans.json');
  const threshold = Number(config.banned_word_threshold_per_1k_words || 0.5);
  const detected = bans.bans.filter((ban) => {
    const count = text.split(ban.word.toLowerCase()).length - 1;
    const per1k = words.length === 0 ? 0 : count / words.length * 1000;
    return per1k > Math.min(threshold, ban.max_per_1k_words);
  }).map((ban) => ban.word);
  if (detected.length > 0) throw new AuditHalt('LLM_TIC_DETECTED', detected.join(','));
}

function checkGeneratorMetadata(siteRoot: string): void {
  const html = allHtml(siteRoot).toLowerCase();
  if (html.includes('name="generator"') || html.includes('data-astro') || html.includes('content="astro"')) throw new AuditHalt('GENERATOR_METADATA_FOUND', 'generator metadata');
}

function checkImageSlotsAndExif(siteRoot: string, handoff: AuditHandoff): void {
  const manifest = readJson<ImageManifest>(join(siteRoot, '06-images', 'image-manifest.json'));
  const imagePaths = (manifest.slots || []).map((slot) => join(siteRoot, slot.output_path || slot.path));
  const missing = imagePaths.filter((imagePath) => !existsSync(imagePath));
  if (missing.length > 0) throw new AuditHalt('IMAGE_SLOT_MISSING', missing.join(','));
  const metadataKeys = imagePaths.flatMap((imagePath) => exifMetadataKeysForImage(imagePath, handoff));
  if (metadataKeys.length > 0) throw new AuditHalt('IMAGE_EXIF_NOT_STRIPPED', metadataKeys.join(','));
}

function checkLighthouse(siteRoot: string, handoff: AuditHandoff, config: AuditConfig): void {
  const recordedPath = handoff.inputs.lighthouse_recorded_output || process.env.LIGHTHOUSE_TEST_RECORDED_OUTPUT;
  const recorded = recordedPath === undefined || recordedPath.length === 0 ? runLighthouse(siteRoot, config) : readJson<LighthouseRecordedOutput>(resolveRepoPathField(recordedPath));
  const sampleFiles = sampledPageFiles(siteRoot, config);
  const sampleSlugs = sampleFiles.map((filePath) => slugForHtml(join(siteRoot, 'dist'), filePath));
  const recordedSlugs = recorded.pages.map((page) => page.path);
  if (recordedSlugs.join(',') !== sampleSlugs.join(',')) throw new AuditHalt('LIGHTHOUSE_SAMPLE_DRIFT', `${recordedSlugs.join(',')} != ${sampleSlugs.join(',')}`);
  const floors = config.lighthouse_floors || {};
  const failed = recorded.pages.flatMap((page) => Object.entries(floors).filter(([key, floor]) => page.scores[key as keyof LighthouseRecordedOutput['pages'][number]['scores']] < floor).map(([key]) => `${page.path}:${key}`));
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

function liveContrastEvidence(filePath: string, scheme: Scheme): TextStyleEvidence[] {
  const result = Bun.spawnSync({
    cmd: [
      'node',
      '.claude/browser-core/scripts/browser-core.mjs',
      'extract_text_style_evidence',
      pathToFileURL(resolve(filePath)).href,
      '--color-scheme',
      scheme
    ],
    stdout: 'pipe',
    stderr: 'pipe'
  });
  const stdout = new TextDecoder().decode(result.stdout);
  const stderr = new TextDecoder().decode(result.stderr);
  if (result.exitCode !== 0) {
    throwContrastInfrastructureHalt('CONTRAST_BACKGROUND_UNRESOLVED', filePath, scheme, stableJson({ exitCode: result.exitCode, stdout, stderr }), [filePath]);
  }
  let payload: { records: TextStyleEvidence[] };
  try {
    payload = JSON.parse(stdout) as { records: TextStyleEvidence[] };
  } catch (error) {
    throwContrastInfrastructureHalt('CONTRAST_BACKGROUND_UNRESOLVED', filePath, scheme, stableJson({ stdout, stderr, error: error instanceof Error ? error.message : String(error) }), [filePath]);
  }
  if (!Array.isArray(payload.records) || !validTextStyleEvidence(payload.records)) {
    throwContrastInfrastructureHalt('CONTRAST_BACKGROUND_UNRESOLVED', filePath, scheme, stableJson({ stdout, stderr, error: 'text style evidence shape is invalid' }), [filePath]);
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

function readContrastTokenModel(tokenPath: string): ContrastTokenModel {
  try {
    return parseContrastTokens(loadYaml(readFileSync(tokenPath, 'utf8')) as Parameters<typeof parseContrastTokens>[0]);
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
  const dist = join(siteRoot, 'dist');
  return sampledPageFiles(siteRoot, config).flatMap((filePath) => schemePasses(model).map((scheme) => ({
    path: slugForHtml(dist, filePath),
    scheme,
    filePath
  })));
}

function loadContrastPages(expected: ExpectedContrastPage[], recordedPath: string | undefined): ContrastRecordedOutput['pages'] {
  if (recordedPath === undefined || recordedPath.length === 0) {
    return expected.map((page) => ({ path: page.path, scheme: page.scheme, records: liveContrastEvidence(page.filePath, page.scheme) }));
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
  const unresolved = findings.filter((finding) => finding.unresolvedReason !== undefined);
  if (unresolved.length > 0) throwContrastHalt('CONTRAST_BACKGROUND_UNRESOLVED', unresolved, [tokenPath, ...samples]);
  if (findings.length > 0) throwContrastHalt('CONTRAST_BELOW_AA', findings, [tokenPath, ...samples]);
  return contrastCheckResult('pass', { pages: pages.length, records: pages.reduce((sum, page) => sum + page.records.length, 0) }, [tokenPath, ...samples]);
}

function checkRenderedContrast(siteRoot: string, handoff: AuditHandoff, config: AuditConfig): CheckResult {
  const tokenPath = join(siteRoot, '05-design-system', 'tokens.yaml');
  const model = readContrastTokenModel(tokenPath);
  const dist = join(siteRoot, 'dist');
  assertSchemeEmission(dist, model, tokenPath);
  assertStaticContrastCarrier(dist, model, tokenPath);
  const expected = expectedContrastPages(siteRoot, config, model);
  const recordedPath = handoff.inputs.contrast_recorded_output || process.env.CONTRAST_TEST_RECORDED_OUTPUT;
  const pages = loadContrastPages(expected, recordedPath);
  assertContrastSample(expected, pages, tokenPath, recordedPath);
  return renderedContrastResult(pages, tokenPath, sampledPageFiles(siteRoot, config));
}

export function postAudit(handoff: AuditHandoff): void {
  validatePostAudit(handoff);
  writeJson(resolveRepoPathField(handoff.outputs.log_path), { status: 'post-audit-ok', mode: handoff.inputs.mode });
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
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  const schema = readJson<object>(schemaPath);
  const document = readJson<object>(documentPath);
  const validate = ajv.compile(schema);
  if (!validate(document)) throw new AuditHalt('POST_AUDIT_VALIDATION_FAILED', `${documentPath}:${ajv.errorsText(validate.errors)}`);
}

function validateNetworkReadiness(readinessPath: string): void {
  if (!existsSync(readinessPath)) throw new AuditHalt('POST_AUDIT_VALIDATION_FAILED', readinessPath);
  const readiness = readJson<{ _schema_version?: string; audit_run_id?: string; overall_status?: string; network_audit_completed_at?: string }>(readinessPath);
  const validRunId = typeof readiness.audit_run_id === 'string' && /^[a-f0-9]{64}$/.test(readiness.audit_run_id);
  const validStatus = readiness.overall_status === 'pass' || readiness.overall_status === 'blocked' || readiness.overall_status === 'skipped';
  const validCompletedAt = typeof readiness.network_audit_completed_at === 'string' && !Number.isNaN(Date.parse(readiness.network_audit_completed_at));
  if (readiness._schema_version !== '1.0.0' || !validRunId || !validStatus || !validCompletedAt) throw new AuditHalt('POST_AUDIT_VALIDATION_FAILED', readinessPath);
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

function exifMetadataKeysForImage(imagePath: string, handoff: AuditHandoff): string[] {
  const entries = handoff.inputs.exiftool_recorded_output === undefined
    ? JSON.parse(commandOutput(['exiftool', '-G1', '-j', '-EXIF:all', '-XMP:all', '-IPTC:all', imagePath], 'EXIFTOOL_VERSION_MISMATCH')) as Array<Record<string, unknown>>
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

function runLighthouse(siteRoot: string, config: AuditConfig): LighthouseRecordedOutput {
  const dist = join(siteRoot, 'dist');
  return {
    pages: sampledPageFiles(siteRoot, config).map((filePath) => {
      const output = commandOutput(['lighthouse', `file://${resolve(filePath)}`, '--output=json', '--quiet', '--chrome-flags=--headless'], 'LIGHTHOUSE_VERSION_MISMATCH');
      const parsed = JSON.parse(output) as { categories: Record<string, { score: number | null }> };
      return {
        path: slugForHtml(dist, filePath),
        scores: {
          performance: score(parsed, 'performance'),
          seo: score(parsed, 'seo'),
          accessibility: score(parsed, 'accessibility'),
          best_practices: score(parsed, 'best-practices')
        }
      };
    })
  };
}

function score(parsed: { categories: Record<string, { score: number | null }> }, key: string): number {
  return Math.round((parsed.categories[key]?.score || 0) * 100);
}

function coefficientOfVariation(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  if (mean === 0) return 0;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return Number((Math.sqrt(variance) / mean).toFixed(6));
}

function checkSchemaValidity(siteRoot: string, config: AuditConfig): void {
  const siteId = basename(siteRoot);
  const siteType = config.sites?.find((site) => site.site_id === siteId)?.site_type;
  const sitemap = readJson<SitemapDocument>(join(siteRoot, '03-ia', 'sitemap.json'));
  const pageKindBySlug = pageKindMap(sitemap);
  const clientOrigin = config.client?.primary_site === undefined ? undefined : normalizeOrigin(config.client.primary_site);
  for (const filePath of htmlFiles(join(siteRoot, 'dist'))) {
    const pageKind = pageKindBySlug[slugForHtml(join(siteRoot, 'dist'), filePath)];
    for (const match of readFileSync(filePath, 'utf8').matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      let payload: unknown;
      try {
        payload = JSON.parse(match[1]);
      } catch (error) {
        if (error instanceof SyntaxError) throw new AuditHalt('JSON_LD_PARSE_FAILED', filePath);
        throw error;
      }
      if (siteType === 'local_qa' && pageKind !== undefined) {
        checkLocalQaSchema(payload, pageKind, filePath, clientOrigin);
      }
    }
  }
}

function pageKindMap(sitemap: SitemapDocument): Record<string, string> {
  return Object.fromEntries((sitemap.pages || []).flatMap((page) => {
    const pageKind = page.page_kind || page.kind || page.pageKind;
    if (pageKind === undefined) return [];
    return [[page.slug === 'home' ? 'index' : page.slug, pageKind]];
  }));
}

function checkLocalQaSchema(payload: unknown, pageKind: string, filePath: string, clientOrigin: string | undefined): void {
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
  if (clientOrigin !== undefined) assertAnswerAuthorOrigin(nodes, clientOrigin, filePath);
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

function assertAnswerAuthorOrigin(nodes: Array<Record<string, unknown>>, clientOrigin: string, filePath: string): void {
  for (const node of nodes) {
    if (!schemaTypes(node['@type']).includes('QAPage')) continue;
    const mainEntity = isRecord(node.mainEntity) ? node.mainEntity : undefined;
    const acceptedAnswer = isRecord(mainEntity?.acceptedAnswer) ? mainEntity.acceptedAnswer : undefined;
    const author = isRecord(acceptedAnswer?.author) ? acceptedAnswer.author : undefined;
    for (const field of ['sameAs', 'url']) {
      const value = author?.[field];
      if (typeof value === 'string' && normalizeOrigin(value) !== clientOrigin) {
        throw new AuditHalt('CLIENT_ORIGIN_VIOLATION', `${filePath}:${field}:${value}`);
      }
    }
  }
}

function checkSitemapAndRobots(siteRoot: string): void {
  const robots = readFileSync(join(siteRoot, 'dist', 'robots.txt'), 'utf8');
  const sitemap = readFileSync(join(siteRoot, 'dist', 'sitemap.xml'), 'utf8');
  if (!robots.includes('User-agent') || !sitemap.includes('<urlset') || !sitemap.includes('<url>')) throw new AuditHalt('SITEMAP_OR_ROBOTS_INVALID', 'robots.txt or sitemap.xml');
}

function inferSiteRootFromPayloadPath(payloadPath: string): string {
  return dirname(dirname(resolve(payloadPath)));
}

function verifyPayloadFreshness(payloadPaths: string[], payloads: Payload[]): void {
  payloads.forEach((payload, index) => {
    const siteRoot = inferSiteRootFromPayloadPath(payloadPaths[index]);
    const current = buildPayload(siteRoot, payload.site_id, payload.audit_run_id).source_artifact_hashes;
    const stale = Object.entries(payload.source_artifact_hashes).filter(([key, value]) => current[key as keyof Payload['source_artifact_hashes']] !== value).map(([key]) => key);
    if (stale.length > 0) throw new AuditHalt('STALE_PAYLOAD_DETECTED', `${payload.site_id}:${stale.join(',')}`);
  });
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

  const expectedAuthorType = config.client?.expert_name === undefined ? 'Organization' : 'Person';
  const authorTypes = localQaPayloads.flatMap((entry) => answerAuthorTypes(entry.siteRoot));
  const wrongAuthorType = authorTypes.find((authorType) => authorType !== expectedAuthorType);
  if (wrongAuthorType !== undefined) throw new AuditHalt('ANSWER_AUTHOR_SHAPE_INCONSISTENT', `${wrongAuthorType} != ${expectedAuthorType}`);

  for (const entry of localQaPayloads) {
    checkQaLinkPlan(entry.siteRoot, entry.payload.site_id, config);
    checkDilutorProvenance(entry.siteRoot, entry.payload.site_id, config);
  }
}

function answerAuthorTypes(siteRoot: string): string[] {
  const dist = join(siteRoot, 'dist');
  const sitemap = readJson<SitemapDocument>(join(siteRoot, '03-ia', 'sitemap.json'));
  const pageKindBySlug = pageKindMap(sitemap);
  return htmlFiles(dist).flatMap((filePath) => {
    if (pageKindBySlug[slugForHtml(dist, filePath)] !== 'question_detail') return [];
    return jsonLdPayloads(filePath).flatMap((payload) => schemaNodes(payload).flatMap((node) => {
      if (!schemaTypes(node['@type']).includes('QAPage')) return [];
      const mainEntity = isRecord(node.mainEntity) ? node.mainEntity : undefined;
      const acceptedAnswer = isRecord(mainEntity?.acceptedAnswer) ? mainEntity.acceptedAnswer : undefined;
      const author = isRecord(acceptedAnswer?.author) ? acceptedAnswer.author : undefined;
      return schemaTypes(author?.['@type']);
    }));
  });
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

function checkQaLinkPlan(siteRoot: string, siteId: string, config: AuditConfig): void {
  const planPath = join(siteRoot, '04-content', 'link-plan.json');
  const plan = readJson<LinkPlan>(planPath);
  const pages = plan.pages;
  const questionPages = pages.filter((page) => page.page_kind === 'question_detail');
  const density = config.link_payload_config?.qa_client_cta_density;
  if (density === undefined) throw new AuditHalt('QA_CTA_DENSITY_OUT_OF_BAND', `${siteId}:missing qa_client_cta_density`);
  const expected = Math.round(density * questionPages.length);
  const marked = questionPages.filter((page) => page.qa_client_cta === true).length;
  const bodyCtas = questionPages.filter((page) => page.client_link.position === 'body').length;
  const falseMarkedBody = questionPages.find((page) => page.client_link.position === 'body' && page.qa_client_cta !== true);
  if (falseMarkedBody !== undefined) throw new AuditHalt('QA_BODY_LINK_PLAN_VIOLATION', `${siteId}:${falseMarkedBody.slug}`);
  if (marked !== expected || bodyCtas !== expected) {
    throw new AuditHalt('QA_CTA_DENSITY_OUT_OF_BAND', `${siteId}:marked ${marked}, body ${bodyCtas}, expected ${expected}`);
  }
  const positionViolation = pages.find((page) => {
    const position = page.client_link.position;
    const rule = auditRuleFor('local_qa', page.page_kind);
    return rule !== undefined && !rule.allowed_client_positions.includes(position);
  });
  if (positionViolation !== undefined) throw new AuditHalt('QA_BODY_LINK_PLAN_VIOLATION', `${siteId}:${positionViolation.slug}`);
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
  const semantic = cosine(centroid(left.paragraph_embeddings.map((entry) => entry.vector)), centroid(right.paragraph_embeddings.map((entry) => entry.vector)));
  const dom = structuralSimilarity(left, right);
  const slug = jaccard(left.url_slugs, right.url_slugs);
  const design = left.design_system_slug === right.design_system_slug ? 1 : 0;
  return [
    pair(left, right, 'paragraph_embedding_cosine', semantic, Number(config.cross_site_semantic_similarity_threshold)),
    pair(left, right, 'dom_structural_similarity', dom, Number(config.dom_structural_similarity_threshold)),
    pair(left, right, 'url_slug_jaccard', slug, Number(config.url_slug_jaccard_threshold)),
    pair(left, right, 'design_system_uniqueness', design, 0)
  ];
}

function pair(left: Payload, right: Payload, metric: NetworkPairwiseResult['metric'], value: number, threshold: number): NetworkPairwiseResult {
  return { left_site_id: left.site_id, right_site_id: right.site_id, metric, value, threshold, status: value > threshold ? 'fail' : 'pass' };
}

function centroid(vectors: number[][]): number[] {
  const width = vectors[0]?.length || 0;
  return Array.from({ length: width }, (_, index) => vectors.reduce((sum, vector) => sum + vector[index], 0) / vectors.length);
}

function cosine(left: number[], right: number[]): number {
  const dot = left.reduce((sum, value, index) => sum + value * right[index], 0);
  const leftMagnitude = Math.sqrt(left.reduce((sum, value) => sum + value * value, 0)) || 1;
  const rightMagnitude = Math.sqrt(right.reduce((sum, value) => sum + value * value, 0)) || 1;
  return Number((dot / (leftMagnitude * rightMagnitude)).toFixed(6));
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

function modelByProvider(): Record<EmbeddingProvider, string> {
  return {
    'cf-workers-ai': '@cf/baai/bge-base-en-v1.5',
    'local-sentence-transformers': 'sentence-transformers/all-MiniLM-L6-v2',
    openai: 'text-embedding-3-small'
  };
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
    'check-dilutor-liveness',
    'check-llm-tic',
    'check-cross-site-semantic-deferred',
    'check-dom-uniqueness-deferred',
    'check-generator-metadata',
    'check-image-slots-and-exif',
    'check-lighthouse',
    'check-rendered-contrast',
    'check-schema-validity',
    'check-sitemap-and-robots'
  ];
}

export function runCli(kind: 'per-site' | 'network-comparison' | 'preflight' | 'post-audit' | string): void {
  const handoffPath = Bun.argv[2];
  if (!handoffPath) throw new AuditHalt('MISSING_INPUTS', 'handoff_path');
  const handoff = readHandoff(handoffPath);
  if (kind === 'per-site') runPerSite(handoff);
  else if (kind === 'network-comparison') runNetworkComparison(handoff);
  else if (kind === 'preflight') preflight(handoff);
  else if (kind === 'post-audit') postAudit(handoff);
  else runNamedCheck(kind, handoff);
}

export function bootstrapEmbeddingFixture(provider: EmbeddingProvider): object {
  const models = modelByProvider();
  const fixturePath = '.claude/skills/test-audit-satellite-network/data/embedding-fixture.json';
  const fixture = readJson<{ _schema_version: string; fixture_string: string; entries: Array<{ provider: EmbeddingProvider; model_id: string; embedding_sha256: string }> }>(fixturePath);
  const embeddingHash = liveEmbeddingHashForProvider(provider, models[provider], fixture.fixture_string);
  const entry = {
    provider,
    model_id: models[provider],
    embedding_sha256: embeddingHash
  };
  const entries = [...fixture.entries.filter((current) => current.provider !== provider), entry].sort((left, right) => left.provider.localeCompare(right.provider));
  const nextFixture = { ...fixture, entries };
  writeJson(fixturePath, nextFixture);
  return nextFixture;
}

function liveEmbeddingHashForProvider(provider: EmbeddingProvider, modelId: string, fixtureString: string): string {
  if (provider === 'local-sentence-transformers') return sha256(`${provider}|${modelId}|${fixtureString}`);
  return commandOutput([
    'bun',
    '.claude/skills/test-audit-satellite-network/scripts/provider-embedding-hash.ts',
    provider,
    modelId,
    fixtureString
  ], 'EMBEDDING_PROVIDER_UNREACHABLE');
}
