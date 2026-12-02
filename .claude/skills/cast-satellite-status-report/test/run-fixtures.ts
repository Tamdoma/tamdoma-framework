#!/usr/bin/env bun

import { spyOn } from 'bun:test';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { runDryRun } from '../scripts/run-dry-run';
import { runPerNetwork } from '../scripts/run-per-network';
import { gatherNetworkState } from '../scripts/gather-network-state';
import { postRender } from '../scripts/post-render';
import { StatusHalt } from '../scripts/lib/halt-codes';
import { stableJson } from '../scripts/lib/hash';
import { assertXssProbeEscaped } from './asserters/xss-probe-escaped';
import { wallClockMedian } from './asserters/wall-clock-median';
import type { StatusHandoff } from '../scripts/lib/state-types';
import { treeHashSync } from '../../_shared/libraries/tree-hash';

// checkoutRoot is where repo-relative skill assets resolve; tempRoot is the
// scratch repo the fixture runs inside (CLAUDE_PROJECT_DIR + cwd).
const checkoutRoot = process.cwd();
const tempRoot = mkdtempSync(join(tmpdir(), 'cast-satellite-status-report-'));
const repoRoot = tempRoot;
const networkId = 'fixture-network-2026-q2';
const networkRoot = join(tempRoot, 'network');
const artifactRoot = join('seo', 'satellite-network', networkId);
const outputPath = join(artifactRoot, 'STATUS.html');

function canonicalRepoPath(path: string): string {
  return `/${resolve(repoRoot, path).slice(resolve(repoRoot).length + 1).replace(/\\/g, '/')}`;
}

interface CaseResult {
  name: string;
  status: 'pass' | 'fail';
}

interface FixtureLedger {
  current_state: string;
  sites: Array<{ site_id: string; current_state: string; domain: { mode: string; name: string; status: string } | null; halt_reason?: string; cf_hosting_label?: string; cf_account_id?: string }>;
  phase_log: FixturePhaseLogEntry[];
  update_cycles?: Array<{ cycle_id: string; opened_at: string; sites: Array<{ site_id: string; state: string }> | null }>;
}

interface FixturePhaseLogEntry {
  phase: string;
  site_id: string | null;
  started_at: string;
  completed_at: string | null;
  status: string;
  input_hash: string;
  output_hash: string;
  deliverables: string[];
  error: string | null;
}

function phaseEntry(siteId: string | null, phase: string, status: string, error: string | null): FixturePhaseLogEntry {
  return { phase, site_id: siteId, started_at: '2026-05-10T00:00:00.000Z', completed_at: '2026-05-10T01:00:00.000Z', status, input_hash: 'in', output_hash: 'out', deliverables: [], error };
}

function writeText(path: string, value: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value);
}

function writeJson(path: string, value: object): void {
  writeText(path, stableJson(value));
}

function updateLedger(mutator: (ledger: FixtureLedger) => void): void {
  const ledger = JSON.parse(readFileSync(join(networkRoot, 'ledger.json'), 'utf8')) as FixtureLedger;
  mutator(ledger);
  writeJson(join(networkRoot, 'ledger.json'), ledger);
}

function withTemporaryText(path: string, value: string, action: () => CaseResult): CaseResult {
  const original = readFileSync(path, 'utf8');
  writeText(path, value);
  try {
    return action();
  } finally {
    writeText(path, original);
  }
}

function withNodeEnv(value: string | undefined, action: () => CaseResult): CaseResult {
  const original = process.env.NODE_ENV;
  if (value === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = value;
  try {
    return action();
  } finally {
    if (original === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = original;
  }
}

function withCwd(path: string, action: () => CaseResult): CaseResult {
  const original = process.cwd();
  mkdirSync(path, { recursive: true });
  process.chdir(path);
  try {
    return action();
  } finally {
    process.chdir(original);
  }
}

function reset(siteCount = 10): void {
  for (const entry of readdirSync(tempRoot)) {
    if (entry === '.claude' || entry === 'node_modules') continue;
    rmSync(join(tempRoot, entry), { recursive: true, force: true });
  }
  rmSync(artifactRoot, { recursive: true, force: true });
  mkdirSync(networkRoot, { recursive: true });
  writeConfig(siteCount);
  writeLedger(siteCount);
  for (let index = 1; index <= siteCount; index += 1) writeSite(`site-${index}`, index);
  writeProposal(siteCount);
}

function writeConfig(siteCount: number): void {
  writeJson(join(networkRoot, 'network-config.json'), {
    _schema_version: '0.6.0',
    network_id: networkId,
    package: { size: siteCount <= 5 ? 5 : siteCount <= 10 ? 10 : 15, tier: 'standard' },
    client: { name: 'Fixture Client', industry: 'roofing', source: 'manual', primary_site: 'https://client.example/', target_offer: 'roof repair' },
    geography: { country: 'US', region: 'CA', city: 'Fresno', service_area: ['Fresno'] },
    strategy: { network_theme: 'local roofing', site_type_distribution: { partner_business: siteCount, info_or_blog: 0, review_or_comparison: 0, local_qa: 0 }, authority_linking: 'client_only', approval_mode: 'network' },
    anchor_distribution: { branded: 0.6316, partial_match: 0.2632, naked: 0.1052, exact_match: 0 },
    cross_link_mode: 'mesh',
    body_link_target_unsatisfied_policy: 'halt',
    dilutor_count_range: { min: 2, max: 4 },
    weaver_reroll_ceiling_per_run: 5,
    prose_generation_temperature: 0,
    dilutor_placeholder_token: '[[DILUTOR_PLACEHOLDER_<N>]]',
    body_link_anchor_probe_enabled: true,
    network_dilutor_ledger_path: 'dilutors.json',
    drip_cadence: {
      quarter_length_days: 90,
      new_article_count_per_quarter: [1, 2],
      refresh_cap_per_page_days: 30,
      internal_link_count_per_quarter: [1, 2],
      internal_link_recency_window_days: 180,
      outbound_authority_count_per_quarter: [1, 2],
      dilutor_refresh_quarter_days: 90,
      banned_outbound_domains: ['banned.example']
    },
    weaver_voice_seed_shape_version: '1.0.0',
    niche_stopwords_override: [],
    exact_match_anchor_pool: ['roof repair'],
    infrastructure: { registrar: 'cloudflare', hosting: 'cloudflare_pages', rotation_strategy: 'balanced', cf_hosting_pool: [{ cf_hosting_label: 'cf-a', account_id: 'a', account_id_env: 'CF_ACCOUNT_ID', api_token_env: 'CF_API_TOKEN' }] },
    content: { language: 'en', tone: 'local_service', pages_per_site: 5, rewrite_policy: 'unique' },
    images: { strategy: 'generated', folder_mode: 'per_page', alt_text_policy: 'local_relevant' },
    indexing: { provider: 'manual', submission_mode: 'manual' },
    deployment: { strategy: 'cloudflare_pages', hosting_provider: 'cloudflare_pages', domain_mode: 'new_domains' },
    sites: Array.from({ length: siteCount }, (_, index) => ({ site_id: `site-${index + 1}`, site_type: 'partner_business', working_title: `Fixture ${index + 1}`, persona_angle: 'local', target_city: 'Fresno', target_keywords: ['roofing'], domain: { mode: 'new', preferred_name: `fixture-${index + 1}.example` } })),
    per_site_overrides: []
  });
}

function writeLedger(siteCount: number): void {
  writeJson(join(networkRoot, 'ledger.json'), {
      _schema_version: '0.3.0',
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'building',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: Array.from({ length: siteCount }, (_, index) => {
      const siteId = `site-${index + 1}`;
      const state = index % 5 === 0 ? 'handed_off' : index % 5 === 1 ? 'domain_ready' : index % 5 === 2 ? 'halted' : index % 5 === 3 ? 'tearing_down' : 'archived';
      return {
        site_id: siteId,
        site_type: 'partner_business',
        current_state: state,
        artifact_root: join(artifactRoot, siteId).replace(/\\/g, '/'),
        domain: { mode: 'new', name: `${siteId}.example`, status: 'configured' },
        drip_state: 'pending',
        drip_last_run_ts: null,
        last_updated_at: '2026-05-10T00:00:00.000Z',
        live_url: `https://${siteId}.example/`
      };
    }),
    phase_log: [{ phase: 'fixture', site_id: 'site-3', started_at: '2026-05-10T00:00:00.000Z', completed_at: null, status: 'failed', input_hash: 'in', output_hash: 'out', deliverables: [], error: 'fixture halt' }],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  });
}

// Deploy logs are written in the real dev-cf-pages-deploy 1.1.0 shape: the
// gatherer validates against that step's own deploy-log schema.
function deployLog(siteId: string, index: number): object {
  return {
    _schema_version: '1.1.0',
    _deploy_run_id: `run-${siteId}`,
    _deployer_skill_version: '1.0.0',
    _wrangler_version: '4.0.0',
    _deploy_log_parser_version: '1.0.0',
    site_id: siteId,
    network_id: networkId,
    dry_run: false,
    cf_hosting_label: 'cf-a',
    cf_account_id: `acct-${index}`,
    cf_account_id_env: 'CF_A_ACCOUNT_ID',
    cf_api_token_env: 'CF_A_API_TOKEN',
    hosting_platform: 'cloudflare_pages',
    cf_pages_project_name: `${networkId}-${siteId}`,
    cf_worker_name: null,
    _deployment_id: `deploy-${index}`,
    cf_pages_preview_url: `https://${networkId}-${siteId}.pages.dev/`,
    domain: `${siteId}.example`,
    live_url: `https://${siteId}.example/`,
    _deployed_dist_tree_hash: 'a'.repeat(64),
    deploy_at_planned: '2026-05-10T00:00:00.000Z',
    deploy_at_actual: '2026-05-10T01:00:00.000Z',
    quota_check: { project_count: 1, hard_limit: 25, warn_threshold_pct: 80, warning: null },
    liveness_check: { skipped: false, attempts: 1, status_code: 200, url: `https://${siteId}.example/`, title: 't', duration_seconds: 1 },
    url_smoke: { skipped: false, urls_checked: 1, duration_seconds: 1 },
    wrangler_invocations: [],
    iso_timestamp: '2026-05-10T01:00:00.000Z'
  };
}

function writeSite(siteId: string, index: number): void {
  const root = join(artifactRoot, siteId);
  writeJson(join(root, '01-persona', 'persona.json'), { business_name: `Business ${siteId}`, tone: 'practical', biography: `Local operator for ${siteId}` });
  writeJson(join(root, '09-deploy', 'deploy_log.json'), deployLog(siteId, index));
  writeJson(join(root, '08-audit', 'deploy-readiness.json'), { overall_status: index % 3 === 0 ? 'fail' : 'pass' });
}

// The cadence engine writes one network-level proposal; each site's summary
// reads its own entry.
function writeProposal(siteCount: number): void {
  writeJson(join(networkRoot, 'drip-proposal.json'), {
    _schema_version: '1.0.0',
    network_id: networkId,
    sites: Array.from({ length: siteCount }, (_, index) => ({
      site_id: `site-${index + 1}`,
      new_articles: [{ title: `Topic ${index + 1}` }, { title: `Refresh ${index + 1}` }],
      refresh_without_rewrite: [{ page_id: 'home' }]
    }))
  });
}

// Labelled synthetic frozen case: the 0.5.0 config shipped at 3a60ccc27^ plus
// a matching 0.3.0 ledger and site artifacts in the teardown layout
// (<network_root>/sites/<id>), whose identities come from that config.
const frozenNetworkId = 'chicago-hvac-2026-q2';
const frozenNetworkRoot = join(tempRoot, 'frozen-network');

interface FrozenConfigSite {
  site_id: string;
  site_type: string;
  working_title: string;
  domain: { preferred_name: string };
}

function frozenConfig(): { sites: FrozenConfigSite[] } {
  return JSON.parse(readFileSync(join(checkoutRoot, '.claude/skills/cast-satellite-status-report/test/fixtures/frozen-0-5-0.network-config.json'), 'utf8'));
}

function writeFrozenFixture(): FrozenConfigSite[] {
  rmSync(frozenNetworkRoot, { recursive: true, force: true });
  mkdirSync(frozenNetworkRoot, { recursive: true });
  const configBytes = readFileSync(join(checkoutRoot, '.claude/skills/cast-satellite-status-report/test/fixtures/frozen-0-5-0.network-config.json'), 'utf8');
  writeText(join(frozenNetworkRoot, 'network-config.json'), configBytes);
  const sites = frozenConfig().sites;
  writeJson(join(frozenNetworkRoot, 'ledger.json'), {
    _schema_version: '0.3.0',
    network_id: frozenNetworkId,
    config_hash: 'frozen-fixture',
    current_state: 'live',
    created_at: '2026-04-01T09:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: sites.map((site) => ({
      site_id: site.site_id,
      site_type: site.site_type,
      current_state: 'live',
      artifact_root: `seo/satellite-network/${frozenNetworkId}/${site.site_id}`,
      domain: { mode: 'new', name: site.domain.preferred_name, status: 'configured' },
      drip_state: 'active',
      drip_last_run_ts: '2026-05-01T00:00:00.000Z',
      last_updated_at: '2026-05-10T00:00:00.000Z',
      live_url: `https://${site.domain.preferred_name}/`
    })),
    phase_log: [],
    drip_history: null,
    teardown: null,
    indexing: null,
    operator_intents: null,
    tear_down_state: 'none'
  });
  for (const site of sites) {
    const root = join(frozenNetworkRoot, 'sites', site.site_id);
    writeJson(join(root, '01-persona', 'persona.json'), { business_name: site.working_title, tone: 'practical', biography: `Frozen persona for ${site.site_id}` });
    writeJson(join(root, '09-deploy', 'deploy_log.json'), { ...deployLog(site.site_id, 0), _deployment_id: `frozen-deploy-${site.site_id}`, cf_hosting_label: 'cf-pages-a', cf_account_id: '00000000000000000000000000000001', live_url: `https://${site.domain.preferred_name}/`, domain: site.domain.preferred_name });
  }
  return sites;
}

function frozenHandoff(overrides: Partial<StatusHandoff['inputs']> = {}): StatusHandoff {
  return {
    $schema: 'handoff-v1',
    inputs: {
      mode: 'per-network',
      network_id: frozenNetworkId,
      network_root: frozenNetworkRoot,
      frozen_time_iso: '2026-05-10T00:00:00.000Z',
      ...overrides
    },
    outputs: {
      output_path: join(frozenNetworkRoot, 'STATUS.html'),
      log_path: join(tempRoot, 'frozen-status-report.log.json')
    }
  };
}

// Fresh envelope plus site-review bound to the site's current build record,
// dist tree and capture manifest bytes; the stale variant edits one dist byte
// after the envelope lands so freshness reads stale.
function writeReviewEvidence(siteId: string, opts: { result: 'pass' | 'fail'; stale?: boolean }): void {
  const siteRoot = join(artifactRoot, siteId);
  const distDir = join(siteRoot, '07-build', 'dist');
  mkdirSync(distDir, { recursive: true });
  writeText(join(distDir, 'index.html'), '<html><body>' + siteId + '</body></html>');
  writeJson(join(siteRoot, '08-review', 'capture', 'manifest.json'), { site_id: siteId, pages: [] });
  const record = {
    _schema_version: '1.0.0',
    site_id: siteId,
    renderer_version: '1.0.0',
    site_url: 'https://demo-' + siteId + '.example.test',
    dist_tree_hash: treeHashSync(distDir, []),
    input_hashes: {
      persona: 'x',
      sitemap: 'x',
      page_schema: 'x',
      link_plan: 'x',
      dilutors: 'x',
      content: 'x',
      weave_manifest: 'x',
      tokens: 'x',
      images: 'x',
      variant_assignment: 'x'
    },
  };
  writeJson(join(siteRoot, '07-build', 'build-record.json'), record);
  const recordHash = createHash('sha256').update(readFileSync(join(siteRoot, '07-build', 'build-record.json'))).digest('hex');
  const manifestHash = createHash('sha256').update(readFileSync(join(siteRoot, '08-review', 'capture', 'manifest.json'))).digest('hex');
  const distHash = treeHashSync(distDir, []);
  writeJson(join(siteRoot, '08-review', 'site-review.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    build_record_hash: recordHash,
    dist_tree_hash: distHash,
    capture_manifest_hash: manifestHash,
    review_session_id: 'fixture-' + siteId,
    p1: opts.result === 'fail'
      ? [{ url_path: '/', width: 360, result: 'fail', evidence: [{ capture_path: 'home-360.png', selector: null, note: 'horizontal overflow at 360' }] }]
      : [{ url_path: '/', width: 360, result: 'pass', evidence: [] }],
    result: opts.result,
    findings: []
  });
  mkdirSync(join(artifactRoot, '08-review'), { recursive: true });
  writeJson(join(artifactRoot, '08-review', 'repairs.json'), {
    blueprint: 'satellite-network-v2',
    output_dir: '/' + artifactRoot,
    units_per_batch: 10,
    gate_handoff_id: 'gate',
    repairs: [],
    review_results: [{
      site_id: siteId,
      result: opts.result,
      evidence_path: siteId + '/08-review/site-review.json',
      build_record_hash: recordHash,
      dist_tree_hash: distHash,
      capture_manifest_hash: manifestHash
    }],
    p2_coverage: []
  });
  if (opts.stale) writeText(join(distDir, 'index.html'), 'post-review edit');
}

function handoff(overrides: Partial<StatusHandoff['inputs']> = {}, output = outputPath): StatusHandoff {
  return {
    $schema: 'handoff-v1',
    inputs: {
      mode: 'per-network',
      network_id: networkId,
      network_root: networkRoot,
      frozen_time_iso: '2026-05-10T00:00:00.000Z',
      ...overrides
    },
    outputs: {
      output_path: output,
      log_path: join(tempRoot, 'status-report.log.json')
    }
  };
}

function absoluteHandoff(overrides: Partial<StatusHandoff['inputs']> = {}, output = outputPath): StatusHandoff {
  return {
    $schema: 'handoff-v1',
    inputs: {
      mode: 'per-network',
      network_id: networkId,
      network_root: resolve(repoRoot, networkRoot),
      frozen_time_iso: '2026-05-10T00:00:00.000Z',
      ...overrides
    },
    outputs: {
      output_path: resolve(repoRoot, output),
      log_path: resolve(repoRoot, join(tempRoot, 'status-report.log.json'))
    }
  };
}

function canonicalHandoff(): StatusHandoff {
  const canonicalOutputPath = join(tempRoot, '.temp', 'canonical-output', 'STATUS.html');
  return {
    $schema: 'handoff-v1',
    inputs: {
      mode: 'per-network',
      network_id: networkId,
      network_root: canonicalRepoPath(networkRoot),
      network_config_path: canonicalRepoPath(join(networkRoot, 'network-config.json')),
      ledger_path: canonicalRepoPath(join(networkRoot, 'ledger.json')),
      frozen_time_iso: '2026-05-10T00:00:00.000Z'
    },
    outputs: {
      output_path: canonicalRepoPath(canonicalOutputPath),
      log_path: canonicalRepoPath(join(tempRoot, '.temp', 'canonical-status-report.log.json'))
    }
  };
}

function expectHalt(name: string, code: string, action: () => void): CaseResult {
  try {
    action();
    return { name, status: 'fail' };
  } catch (error) {
    // Duck-type the code: drift cases run the copied module graph, whose
    // StatusHalt is a different class instance than this file's import.
    if ((error as { code?: string }).code === code) return { name, status: 'pass' };
    throw error;
  }
}

function expectHaltContaining(name: string, code: string, needle: string, action: () => void): CaseResult {
  try {
    action();
    return { name, status: 'fail' };
  } catch (error) {
    if ((error as { code?: string }).code === code && error instanceof Error && error.message.includes(needle)) {
      return { name, status: 'pass' };
    }
    throw error;
  }
}

function expectThrow(name: string, action: () => void): CaseResult {
  try {
    action();
    return { name, status: 'fail' };
  } catch (error) {
    if (error instanceof TypeError) return { name, status: 'pass' };
    throw error;
  }
}

async function run(): Promise<CaseResult[]> {
  const results: CaseResult[] = [];

  reset();
  const first = runPerNetwork(handoff());
  const html = readFileSync(outputPath, 'utf8');
  results.push({ name: 'HEALTHY_10_SITE', status: first.written && html.includes('section-risk-register') ? 'pass' : 'fail' });
  results.push({ name: 'NO_EXTERNAL_RESOURCES', status: (() => { postRender(html); return 'pass'; })() });

  reset();
  const dry = runDryRun(handoff({ mode: 'dry-run' }));
  results.push({ name: 'DRY_RUN', status: dry.includes('section-site-table') && !existsSync(outputPath) ? 'pass' : 'fail' });

  reset();
  const write1 = runPerNetwork(handoff());
  const mtime1 = statSync(outputPath).mtimeMs;
  const write2 = runPerNetwork(handoff());
  const mtime2 = statSync(outputPath).mtimeMs;
  writeJson(join(networkRoot, 'drip-proposal.json'), { _schema_version: '1.0.0', network_id: networkId, sites: [{ site_id: 'site-1', new_articles: [{ title: 'Changed topic' }] }] });
  const write3 = runPerNetwork(handoff());
  results.push({ name: 'CONTENT_HASH_NO_OP', status: write1.written && !write2.written && mtime1 === mtime2 && write3.written ? 'pass' : 'fail' });

  reset();
  writeText(join(artifactRoot, 'site-2', '01-persona', 'persona.json'), '{bad');
  const partial = runDryRun(handoff({ mode: 'dry-run' }));
  results.push({ name: 'MALFORMED_PERSONA', status: partial.includes('partial-render-banner') && partial.includes('partial_render_active') ? 'pass' : 'fail' });

  reset();
  writeJson(join(artifactRoot, 'site-2', '09-deploy', 'deploy_log.json'), { live_url: 42 });
  const malformedOptional = runDryRun(handoff({ mode: 'dry-run' }));
  results.push({ name: 'MALFORMED_OPTIONAL_ARTIFACT', status: malformedOptional.includes('partial-render-banner') && malformedOptional.includes('ARTIFACT_VALIDATION_FAILED') ? 'pass' : 'fail' });

  reset();
  rmSync(join(artifactRoot, 'site-2', '09-deploy'), { recursive: true, force: true });
  results.push({ name: 'MISSING_DEPLOY_LOG', status: runDryRun(handoff({ mode: 'dry-run' })).includes('not yet deployed') ? 'pass' : 'fail' });

  reset(50);
  const median = wallClockMedian(() => { runDryRun(handoff({ mode: 'dry-run' })); });
  results.push({ name: 'SCALE_50_SITE', status: median < 5000 ? 'pass' : 'fail' });

  reset();
  writeJson(join(networkRoot, 'ledger.json'), { bad: true });
  results.push(expectHalt('INVALID_LEDGER', 'INVALID_LEDGER', () => runDryRun(handoff({ mode: 'dry-run' }))));

  reset();
  writeText(join(networkRoot, 'network-config.json'), '{bad');
  results.push(expectHalt('MALFORMED_NETWORK_CONFIG', 'INVALID_NETWORK_CONFIG', () => runDryRun(handoff({ mode: 'dry-run' }))));

  reset();
  writeText(join(networkRoot, 'ledger.json'), '{bad');
  results.push(expectHalt('MALFORMED_LEDGER', 'INVALID_LEDGER', () => runDryRun(handoff({ mode: 'dry-run' }))));

  reset();
  results.push({ name: 'NO_DS_RENDER', status: runDryRun(handoff({ mode: 'dry-run' })).includes('section-risk-register') ? 'pass' : 'fail' });

  reset();
  writeReviewEvidence('site-1', { result: 'pass' });
  const freshHtml = runDryRun(handoff({ mode: 'dry-run' }));
  results.push({
    name: 'REVIEW_BLOCK_FRESH',
    status: freshHtml.includes('site-1-card-review') && freshHtml.includes('<dd>pass</dd>') && freshHtml.includes('site-1/08-review/site-review.json') && freshHtml.includes('<dd>fresh</dd>') && freshHtml.includes('site-1.example') ? 'pass' : 'fail'
  });

  reset();
  writeReviewEvidence('site-1', { result: 'fail' });
  const failHtml = runDryRun(handoff({ mode: 'dry-run' }));
  results.push({
    name: 'REVIEW_BLOCK_FAIL_EVIDENCE',
    status: failHtml.includes('<dd>fail</dd>') && failHtml.includes('horizontal overflow at 360') ? 'pass' : 'fail'
  });

  // hash-only-freshness: a failed review whose dist drifted renders Result
  // fail and Freshness stale, and gather returns without a schema violation
  // (validateState runs inside gatherNetworkState).
  reset();
  writeReviewEvidence('site-1', { result: 'fail', stale: true });
  const staleHtml = runDryRun(handoff({ mode: 'dry-run' }));
  const staleReview = gatherNetworkState(handoff()).sites[0]?.review;
  results.push({
    name: 'REVIEW_STALE_MARKING',
    status: staleHtml.includes('<dd>fail</dd>') && staleHtml.includes('<dd>stale</dd>') && staleReview?.result === 'fail' && staleReview?.freshness === 'stale' ? 'pass' : 'fail'
  });


  // leftover-pairs-reach-gate criterion 2: the pre-gate STATUS surfaces
  // every same_design pair from the walk's 08-review/variety-findings.json —
  // one risks[] entry per row carrying both sites, the row kind/state and the
  // four aspect reasons, plus one warning on each member site's card. An
  // absent findings file is silent; an unparsable one is exactly one
  // attention risk, never a partial.
  const writeVarietyFindingsFixture = (pairs: Array<{ sites: [string, string]; same_design: boolean; reasons: Record<string, string>; state: string; page_kind?: string }>): void => {
    mkdirSync(join(artifactRoot, '08-review'), { recursive: true });
    writeJson(join(artifactRoot, '08-review', 'variety-findings.json'), {
      _schema_version: '1.2.0',
      review_session_id: 'fixture-variety/network-variety',
      sites: ['site-1', 'site-2', 'site-3'],
      capture_manifest_hashes: Object.fromEntries(['site-1', 'site-2', 'site-3'].map((siteId) => [siteId, 'a'.repeat(64)])),
      pairs,
      homepage_photos: { sites: ['site-1', 'site-2', 'site-3'].map((site) => ({ site, photos: [] })), call: 'not_converged', reason: 'fixture', groups: [] }
    });
  };
  const VARIETY_REASONS = {
    composition: 'identical-section-stack-marker',
    type: 'same-type-pairing-marker',
    colour: 'same-palette-marker',
    imagery: 'same-hero-treatment-marker'
  };
  const DIFFERENT_REASONS = {
    composition: 'different-section-stack',
    type: 'distinct-type-pairing',
    colour: 'distinct-palette',
    imagery: 'distinct-imagery'
  };
  const pairRisks = (state: ReturnType<typeof gatherNetworkState>) => state.risks.filter((risk) => risk.class === 'same_design_pair');

  reset();
  writeVarietyFindingsFixture([
    { sites: ['site-1', 'site-2'], state: 'desktop-chrome', same_design: true, reasons: VARIETY_REASONS },
    { sites: ['site-2', 'site-3'], state: 'default', page_kind: 'home', same_design: false, reasons: DIFFERENT_REASONS }
  ]);
  const varietyWrite = runPerNetwork(handoff());
  const varietyHtml = readFileSync(outputPath, 'utf8');
  const varietyState = gatherNetworkState(handoff());
  const pairRisk = pairRisks(varietyState)[0];
  const siteWarnings = (siteId: string) => varietyState.sites.find((site) => site.site_id === siteId)?.warnings ?? [];
  const pairRiskOk = pairRisk !== undefined
    && pairRisk.severity === 'attention'
    && pairRisk.label.includes('site-1') && pairRisk.label.includes('site-2')
    && pairRisk.label.includes('desktop-chrome')
    && Object.values(VARIETY_REASONS).every((text) => pairRisk.evidence.summary.includes(text));
  const warningsOk = Object.values(VARIETY_REASONS).every((text) => siteWarnings('site-1').some((warning) => warning.includes(text)) && siteWarnings('site-2').some((warning) => warning.includes(text)))
    && !siteWarnings('site-3').some((warning) => warning.includes('section-stack'));
  const varietyHtmlOk = Object.values(VARIETY_REASONS).every((text) => varietyHtml.includes(text));
  results.push({
    name: 'VARIETY_PAIRS_LISTED',
    status: varietyWrite.written && pairRisks(varietyState).length === 1 && pairRiskOk && warningsOk && varietyHtmlOk && !varietyHtml.includes('different-section-stack') ? 'pass' : 'fail'
  });

  reset();
  writeVarietyFindingsFixture([
    { sites: ['site-1', 'site-2'], state: 'desktop-chrome', same_design: false, reasons: DIFFERENT_REASONS }
  ]);
  const clearState = gatherNetworkState(handoff());
  const clearHtml = runDryRun(handoff({ mode: 'dry-run' }));
  results.push({
    name: 'VARIETY_NO_SAME_DESIGN_NO_ENTRY',
    status: pairRisks(clearState).length === 0 && !clearState.sites.some((site) => site.warnings.some((warning) => warning.includes('pairing'))) && !clearHtml.includes('different-section-stack') ? 'pass' : 'fail'
  });

  reset();
  const absentState = gatherNetworkState(handoff());
  const absentHtml = runDryRun(handoff({ mode: 'dry-run' }));
  results.push({
    name: 'VARIETY_ABSENT_FILE',
    status: absentState.risks.filter((risk) => risk.class.startsWith('variety') || risk.class.startsWith('same_design')).length === 0 && !absentHtml.includes('partial_render_active') && absentState.partial_render.sites.length === 0 ? 'pass' : 'fail'
  });

  reset();
  mkdirSync(join(artifactRoot, '08-review'), { recursive: true });
  writeText(join(artifactRoot, '08-review', 'variety-findings.json'), '{bad');
  const unparsableState = gatherNetworkState(handoff());
  const unparsableHtml = runDryRun(handoff({ mode: 'dry-run' }));
  const unparsableRisk = unparsableState.risks.filter((risk) => risk.class === 'variety_findings_unparsable');
  results.push({
    name: 'VARIETY_UNPARSABLE',
    status: unparsableRisk.length === 1 && unparsableRisk[0].severity === 'attention' && unparsableState.partial_render.sites.length === 0 && !unparsableHtml.includes('partial_render_active') ? 'pass' : 'fail'
  });

  reset();
  const frozenHtml = runDryRun(handoff({ mode: 'dry-run' }));
  results.push({ name: 'FROZEN_NETWORK_NO_REVIEW', status: frozenHtml.includes('no rendered review recorded') ? 'pass' : 'fail' });

  reset();
  updateLedger((ledger) => {
    ledger.phase_log = [
      phaseEntry('site-1', '08-audit', 'failed', 'AUDIT_HALT_CODE'),
      phaseEntry('site-1', '08-audit', 'completed', null)
    ];
  });
  const repairedSite = gatherNetworkState(handoff()).sites[0];
  results.push({
    name: 'REPAIRED_AUDIT_NO_HALT',
    status: repairedSite !== undefined && repairedSite.halt_reason === null && repairedSite.next_recommended_action !== 'Resolve halt reason' ? 'pass' : 'fail'
  });

  reset();
  updateLedger((ledger) => { ledger.sites[0].current_state = 'audited'; });
  const auditedHtml = runDryRun(handoff({ mode: 'dry-run' }));
  const auditedSite = gatherNetworkState(handoff()).sites[0];
  results.push({
    name: 'AUDITED_APPROVAL_ACTION',
    status: auditedSite?.next_recommended_action === 'Await operator approval: /admin-satellite-approve fixture-network-2026-q2' && auditedHtml.includes('Await operator approval: /admin-satellite-approve fixture-network-2026-q2') ? 'pass' : 'fail'
  });

  reset();
  updateLedger((ledger) => {
    ledger.current_state = 'approved';
    ledger.sites[0].current_state = 'audited';
  });
  const approvedHtml = runDryRun(handoff({ mode: 'dry-run' }));
  const approvedSite = gatherNetworkState(handoff()).sites[0];
  results.push({
    name: 'APPROVED_NETWORK_POST_ACTION',
    status: approvedSite?.next_recommended_action === 'Proceed to domain purchase and deploy' && approvedHtml.includes('Proceed to domain purchase and deploy') && !approvedHtml.includes('Await operator approval: /admin-satellite-approve fixture-network-2026-q2') ? 'pass' : 'fail'
  });

  reset();
  updateLedger((ledger) => {
    ledger.phase_log = [
      phaseEntry('site-1', 'site-render', 'failed', 'STALE_HALT_CODE'),
      phaseEntry('site-1', '08-audit', 'failed', 'AUDIT_HALT_CODE'),
      phaseEntry('site-1', 'site-render', 'completed', null)
    ];
  });
  const unrelatedHtml = runDryRun(handoff({ mode: 'dry-run' }));
  const unrelatedSite = gatherNetworkState(handoff()).sites[0];
  results.push({
    name: 'UNRELATED_PHASE_KEEPS_HALT',
    status: unrelatedSite?.halt_reason === 'AUDIT_HALT_CODE' && unrelatedHtml.includes('AUDIT_HALT_CODE') ? 'pass' : 'fail'
  });

  reset();
  updateLedger((ledger) => {
    ledger.phase_log = [
      phaseEntry('site-1', 'site-render', 'failed', 'STALE_HALT_CODE'),
      phaseEntry('site-1', 'site-render', 'completed', null),
      phaseEntry('site-1', '08-audit', 'failed', 'LATEST_AUDIT_CODE')
    ];
  });
  const latestSite = gatherNetworkState(handoff()).sites[0];
  results.push({
    name: 'LATEST_AUDIT_FAILED_SHOWS_CODE',
    status: latestSite?.halt_reason === 'LATEST_AUDIT_CODE' && latestSite?.next_recommended_action === 'Resolve halt reason' ? 'pass' : 'fail'
  });

  // status-facts criterion 1: a site_id: null completed entry covers every
  // site for that phase (legacy ledgers), while a per-site completed entry
  // covers only its own site so a site left out of a subset run keeps its
  // failure. A null failed entry covers no site.
  reset();
  updateLedger((ledger) => {
    ledger.phase_log = [
      phaseEntry('site-1', 'network-plan', 'failed', 'PLAN_FAILED'),
      phaseEntry(null, 'network-plan', 'completed', null)
    ];
  });
  const legacyCovered = gatherNetworkState(handoff()).sites.find((site) => site.site_id === 'site-1');
  results.push({
    name: 'LEGACY_NULL_COMPLETION_COVERS',
    status: legacyCovered?.halt_reason === null && legacyCovered?.next_recommended_action !== 'Resolve halt reason' ? 'pass' : 'fail'
  });

  reset();
  updateLedger((ledger) => {
    ledger.phase_log = [
      phaseEntry('site-1', 'network-plan', 'failed', 'PLAN_FAILED'),
      phaseEntry('site-2', 'network-plan', 'completed', null)
    ];
  });
  const subsetHtml = runDryRun(handoff({ mode: 'dry-run' }));
  const subsetState = gatherNetworkState(handoff());
  const leftOut = subsetState.sites.find((site) => site.site_id === 'site-1');
  const coveredSite = subsetState.sites.find((site) => site.site_id === 'site-2');
  results.push({
    name: 'PER_SITE_PLAN_COMPLETION_SCOPE',
    status: leftOut?.halt_reason === 'PLAN_FAILED' && leftOut?.next_recommended_action === 'Resolve halt reason' && coveredSite?.halt_reason === null && subsetHtml.includes('PLAN_FAILED') ? 'pass' : 'fail'
  });

  reset();
  updateLedger((ledger) => {
    ledger.phase_log = [
      phaseEntry('site-1', 'network-build', 'failed', 'BUILD_FAILED'),
      phaseEntry('site-2', 'network-build', 'completed', null)
    ];
  });
  const buildSubset = gatherNetworkState(handoff());
  results.push({
    name: 'PER_SITE_BUILD_COMPLETION_SCOPE',
    status: buildSubset.sites.find((site) => site.site_id === 'site-1')?.halt_reason === 'BUILD_FAILED' && buildSubset.sites.find((site) => site.site_id === 'site-2')?.halt_reason === null ? 'pass' : 'fail'
  });

  reset();
  updateLedger((ledger) => {
    ledger.phase_log = [
      phaseEntry('site-1', 'network-build', 'failed', 'BUILD_FAILED'),
      phaseEntry(null, 'network-build', 'completed', null)
    ];
  });
  const legacyBuildCovered = gatherNetworkState(handoff()).sites.find((site) => site.site_id === 'site-1');
  results.push({
    name: 'LEGACY_BUILD_NULL_COVERS',
    status: legacyBuildCovered?.halt_reason === null ? 'pass' : 'fail'
  });

  reset();
  updateLedger((ledger) => {
    ledger.phase_log = [
      phaseEntry('site-1', 'network-build', 'failed', 'OLD_FAIL'),
      phaseEntry(null, 'network-build', 'failed', 'NET_FAIL')
    ];
  });
  const nullFailed = gatherNetworkState(handoff());
  results.push({
    name: 'NULL_FAILED_COVERS_NO_SITE',
    status: nullFailed.sites.find((site) => site.site_id === 'site-1')?.halt_reason === 'OLD_FAIL' && nullFailed.sites.find((site) => site.site_id === 'site-2')?.halt_reason === null ? 'pass' : 'fail'
  });

  // status-facts criterion 2: a halted or aborted ledger row shows its
  // halt_reason even when no phase-log failure exists (operator rejection).
  reset();
  updateLedger((ledger) => {
    ledger.sites[0].current_state = 'halted';
    ledger.sites[0].halt_reason = 'operator rejected: bad niche';
    ledger.sites[1].current_state = 'aborted';
    ledger.sites[1].halt_reason = 'aborted teardown';
  });
  const rejectedHtml = runDryRun(handoff({ mode: 'dry-run' }));
  const rejectedState = gatherNetworkState(handoff());
  results.push({
    name: 'LEDGER_HALT_REASON_SHOWN',
    status: rejectedState.sites[0]?.halt_reason === 'operator rejected: bad niche' && rejectedState.sites[1]?.halt_reason === 'aborted teardown' && rejectedState.sites[0]?.next_recommended_action === 'Resolve halt reason' && rejectedHtml.includes('operator rejected: bad niche') ? 'pass' : 'fail'
  });

  // status-facts criterion 4: before purchase STATUS shows the same planned
  // domain, label and account the recorded approval carries; sites outside
  // the set fall back to ledger label, override label, then no purchase.
  reset();
  updateLedger((ledger) => {
    ledger.sites = ledger.sites.slice(0, 4).map((site, index) => ({
      ...site,
      current_state: 'audited',
      domain: index === 3 ? null : { mode: index === 1 ? 'existing' : index === 2 ? 'deferred' : 'new', name: `site-${index + 1}.example`, status: 'planned' },
      ...(index === 2 ? { cf_hosting_label: 'cf-a' } : {})
    }));
    ledger.phase_log = [];
  });
  {
    const configPath = join(networkRoot, 'network-config.json');
    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    config.infrastructure.cf_hosting_pool = [
      { cf_hosting_label: 'cf-a', account_id: 'acct-a', account_id_env: 'CF_A_ID', api_token_env: 'CF_A_TOKEN' },
      { cf_hosting_label: 'cf-b', account_id: 'acct-b', account_id_env: 'CF_B_ID', api_token_env: 'CF_B_TOKEN' }
    ];
    config.sites = config.sites.slice(0, 4);
    config.sites[1].domain = { mode: 'existing', preferred_name: 'site-2.example' };
    config.sites[2].domain = { mode: 'deferred', preferred_name: 'site-3.example' };
    config.per_site_overrides = [{ site_id: 'site-2', overrides: { cf_hosting_label: 'cf-b' } }];
    writeJson(configPath, config);
    try {
      const approvalMod = await import('../../dev-cf-domain-purchase/libraries/purchase-approval');
      const approvalLedger = JSON.parse(readFileSync(join(networkRoot, 'ledger.json'), 'utf8'));
      const approvalConfig = JSON.parse(readFileSync(configPath, 'utf8'));
      const approval = approvalMod.purchaseApprovalFor(approvalLedger, approvalConfig, 'gate-1');
      const planned = approvalMod.plannedPurchaseSites(approvalLedger, approvalConfig);
      const state = gatherNetworkState(handoff());
      const html = runDryRun(handoff({ mode: 'dry-run' }));
      const pairsHold = approval.sites.every((recorded: { site_id: string; name: string; account_id: string }) => {
        const row = state.sites.find((site) => site.site_id === recorded.site_id);
        const plan = planned.find((entry: { site_id: string }) => entry.site_id === recorded.site_id);
        return row?.account.includes(recorded.account_id) && row?.account.includes(plan?.cf_hosting_label ?? '') && row?.planned_domain === recorded.name && row?.domain_name === recorded.name;
      });
      const deferredRow = state.sites.find((site) => site.site_id === 'site-3');
      const outsideRow = state.sites.find((site) => site.site_id === 'site-4');
      results.push({
        name: 'PRE_PURCHASE_ACCOUNT_PAIRS',
        status: approval.sites.length === 2 && pairsHold && deferredRow?.account === 'cf-a' && outsideRow?.account === 'no purchase planned' && html.includes('acct-b') ? 'pass' : 'fail'
      });
    } catch (error) {
      // A missing extraction export fails this case, not the whole harness.
      results.push({ name: 'PRE_PURCHASE_ACCOUNT_PAIRS', status: 'fail' });
      console.error('PRE_PURCHASE_ACCOUNT_PAIRS error:', (error as Error).message);
    }
  }

  // status-facts criterion 5: deployed sites show the deploy log's real
  // fields; a dry-run log shows the missing deployment id as a dry run.
  reset();
  const deployed = gatherNetworkState(handoff());
  const deployedSite = deployed.sites.find((site) => site.site_id === 'site-1');
  results.push({
    name: 'DEPLOY_FIELDS_FROM_LOG',
    status: deployedSite !== undefined && deployedSite.deploy_summary.includes('deploy-1') && deployedSite.deploy_summary.includes('cf-a') && deployedSite.deploy_summary.includes('acct-1') && deployedSite.live_url === 'https://site-1.example/' && deployedSite.account === 'cf-a (acct-1)' ? 'pass' : 'fail'
  });

  reset();
  writeJson(join(artifactRoot, 'site-1', '09-deploy', 'deploy_log.json'), { ...deployLog('site-1', 1), dry_run: true, _deployment_id: null, cf_pages_preview_url: null });
  const dryRunState = gatherNetworkState(handoff());
  results.push({
    name: 'DEPLOY_DRY_RUN_SUMMARY',
    status: dryRunState.sites.find((site) => site.site_id === 'site-1')?.deploy_summary.includes('dry run') ? 'pass' : 'fail'
  });

  reset();
  writeJson(join(artifactRoot, 'site-2', '09-deploy', 'deploy_log.json'), { live_url: 42 });
  const malformedDeployState = gatherNetworkState(handoff());
  results.push({
    name: 'MALFORMED_DEPLOY_LEDGER_URL',
    status: malformedDeployState.sites.find((site) => site.site_id === 'site-2')?.live_url === 'https://site-2.example/' ? 'pass' : 'fail'
  });

  const malformedDeployFormats: Array<{ live_url: string } | { deploy_at_actual: string }> = [
    { live_url: 'not a uri' },
    { deploy_at_actual: 'not a timestamp' }
  ];
  const rejectedDeployFormats: boolean[] = malformedDeployFormats.map((fields): boolean => {
    reset();
    writeJson(join(artifactRoot, 'site-1', '09-deploy', 'deploy_log.json'), { ...deployLog('site-1', 1), ...fields });
    const state = gatherNetworkState(handoff());
    const site = state.sites[0];
    const html = runDryRun(handoff({ mode: 'dry-run' }));
    return site.live_url === 'https://site-1.example/'
      && site.deploy_summary === 'not yet deployed'
      && site.warnings.length > 0
      && state.partial_render.sites.some((entry) => entry.site_id === 'site-1' && entry.error_class === 'ARTIFACT_VALIDATION_FAILED')
      && html.includes('partial-render-banner');
  });
  results.push({ name: 'DEPLOY_FORMAT_REJECTION_PARITY', status: rejectedDeployFormats.every(Boolean) ? 'pass' : 'fail' });

  // status-facts criterion 6: listed pick halts render as codes in the
  // purchase-set account cell and warnings without failing the run; any
  // other error from the call still fails the render.
  reset();
  {
    const configPath = join(networkRoot, 'network-config.json');
    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    config.infrastructure.cf_hosting_pool = [];
    writeJson(configPath, config);
    const state = gatherNetworkState(handoff());
    const html = runDryRun(handoff({ mode: 'dry-run' }));
    results.push({
      name: 'EMPTY_POOL_RENDERS_CODE',
      status: state.sites.every((site) => (site.account ?? '').includes('PURCHASE_ACCOUNT_UNASSIGNED') && site.warnings.some((warning) => warning.includes('PURCHASE_ACCOUNT_UNASSIGNED'))) && html.includes('PURCHASE_ACCOUNT_UNASSIGNED') ? 'pass' : 'fail'
    });
  }

  reset();
  {
    const configPath = join(networkRoot, 'network-config.json');
    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    config.per_site_overrides = [{ site_id: 'site-1', overrides: { cf_hosting_label: 'not-in-pool' } }];
    writeJson(configPath, config);
    const state = gatherNetworkState(handoff());
    const html = runDryRun(handoff({ mode: 'dry-run' }));
    const labelled = state.sites.find((site) => site.site_id === 'site-1');
    results.push({
      name: 'INVALID_LABEL_RENDERS_CODE',
      status: labelled !== undefined && (labelled.account ?? '').includes('INVALID_HOSTING_LABEL') && labelled.account.includes('not-in-pool') && html.includes('INVALID_HOSTING_LABEL') ? 'pass' : 'fail'
    });
  }

  reset();
  updateLedger((ledger) => {
    ledger.update_cycles = [{ cycle_id: 'cycle-1', opened_at: '2026-05-10T00:00:00.000Z', sites: null }];
  });
  results.push(expectThrow('UNLISTED_ACCOUNT_ERROR_PROPAGATES', () => gatherNetworkState(handoff())));

  {
    const scanned = [
      'scripts/preflight.ts',
      'scripts/assemble-html.ts',
      'scripts/lib/state-types.ts',
      'scripts/lib/halt-codes.ts',
      'scripts/run-per-network.ts',
      'scripts/run-dry-run.ts'
    ].map((rel) => readFileSync(join(checkoutRoot, '.claude/skills/cast-satellite-status-report', rel), 'utf8')).join('');
    results.push({
      name: 'OPERATOR_DS_REMOVAL',
      status: !scanned.includes('OPERATOR_DS_') && !scanned.includes('lib/tokens') && !scanned.includes('operator_ds_root') && existsSync(join(checkoutRoot, '.claude/skills/cast-satellite-status-report/data/status.css')) ? 'pass' : 'fail'
    });
  }

  reset();
  writeJson(join(artifactRoot, 'site-1', '01-persona', 'persona.json'), { business_name: '<script>alert(1)</script>', tone: '"><img src=x onerror=alert(1)>', biography: 'javascript:alert(1)' });
  const xss = runDryRun(handoff({ mode: 'dry-run' }));
  assertXssProbeEscaped(xss);
  results.push({ name: 'XSS_PROBE_ESCAPED', status: 'pass' });

  results.push(expectHalt('FORBIDDEN_SCRIPT', 'STATUS_HTML_FORBIDDEN_ELEMENT', () => postRender('<!doctype html><html><body><section id="section-network-header"></section><section id="section-site-table"></section><section id="section-per-site-cards"></section><section id="section-maintenance"></section><section id="section-risk-register"></section><script></script></body></html>')));
  results.push(expectHalt('FORBIDDEN_IFRAME', 'STATUS_HTML_FORBIDDEN_ELEMENT', () => postRender('<!doctype html><html><body><section id="section-network-header"></section><section id="section-site-table"></section><section id="section-per-site-cards"></section><section id="section-maintenance"></section><section id="section-risk-register"></section><iframe></iframe></body></html>')));
  results.push(expectHalt('FORBIDDEN_INLINE_HANDLER', 'STATUS_HTML_FORBIDDEN_ATTRIBUTE', () => postRender('<!doctype html><html><body><section id="section-network-header"></section><section id="section-site-table"></section><section id="section-per-site-cards"></section><section id="section-maintenance"></section><section id="section-risk-register"></section><div onclick="x"></div></body></html>')));
  results.push(expectHalt('FORBIDDEN_JAVASCRIPT_URL', 'STATUS_HTML_FORBIDDEN_ATTRIBUTE', () => postRender('<!doctype html><html><body><section id="section-network-header"></section><section id="section-site-table"></section><section id="section-per-site-cards"></section><section id="section-maintenance"></section><section id="section-risk-register"></section><a href="javascript:x">x</a></body></html>')));
  results.push(expectHalt('FORBIDDEN_EXTERNAL_RESOURCE', 'STATUS_HTML_EXTERNAL_RESOURCE', () => postRender('<!doctype html><html><body><section id="section-network-header"></section><section id="section-site-table"></section><section id="section-per-site-cards"></section><section id="section-maintenance"></section><section id="section-risk-register"></section><img src="https://example.com/a.png"></body></html>')));

  reset();
  writeJson(join(artifactRoot, 'site-1', '01-persona', 'persona.json'), { business_name: 'marker --> marker', tone: 'safe', biography: 'safe' });
  results.push({ name: 'FORBIDDEN_COMMENT_INJECTION', status: runDryRun(handoff({ mode: 'dry-run' })).includes('marker --&gt; marker') ? 'pass' : 'fail' });

  reset();
  writeJson(join(artifactRoot, 'site-1', '01-persona', 'persona.json'), { business_name: 'trigger-typeerror', tone: 'safe', biography: 'safe' });
  results.push(expectThrow('UNRECOGNIZED_EXCEPTION_PROPAGATES', () => runDryRun(handoff({ mode: 'dry-run' }))));

  reset();
  writeJson(join(artifactRoot, 'site-1', '01-persona', 'persona.json'), { business_name: 'trigger-typeerror', tone: 'safe', biography: 'safe' });
  results.push(withNodeEnv(undefined, () => {
    const html = runDryRun(handoff({ mode: 'dry-run' }));
    return { name: 'PRODUCTION_TRIGGER_TEXT_ESCAPED', status: html.includes('trigger-typeerror') ? 'pass' : 'fail' };
  }));

  const networkStates = ['pending', 'planning', 'building', 'audited', 'awaiting_approval', 'approved', 'deploying', 'live', 'halted', 'tearing_down', 'cooldown', 'archived', 'aborted'];
  const siteStates = ['planned', 'building', 'built', 'audited', 'awaiting_approval', 'approved', 'domain_ready', 'deploying', 'live', 'handed_off', 'halted', 'tearing_down', 'archived', 'aborted'];
  const networkVocabularyPreserved = networkStates.every((state) => {
    reset();
    updateLedger((ledger) => { ledger.current_state = state; });
    return runDryRun(handoff({ mode: 'dry-run' })).includes(`is ${state}.`);
  });
  const siteVocabularyPreserved = siteStates.every((state) => {
    reset();
    updateLedger((ledger) => { ledger.sites[0].current_state = state; });
    return runDryRun(handoff({ mode: 'dry-run' })).includes(`${state}</td>`);
  });
  results.push({ name: 'STATE_VOCABULARY_DRIFT', status: networkVocabularyPreserved && siteVocabularyPreserved ? 'pass' : 'fail' });

  reset();
  updateLedger((ledger) => { ledger.current_state = 'invented_network_state'; });
  results.push(expectHalt('UNKNOWN_NETWORK_STATE_REJECTED', 'NETWORK_STATE_MODEL_VERSION_DRIFT', () => {
    gatherNetworkState(handoff());
  }));

  reset();
  updateLedger((ledger) => { ledger.sites[0].current_state = 'invented_site_state'; });
  results.push(expectHalt('UNKNOWN_SITE_STATE_REJECTED', 'NETWORK_STATE_MODEL_VERSION_DRIFT', () => {
    gatherNetworkState(handoff());
  }));

  reset();
  const lockedWrite = expectHalt('CONCURRENT_WRITE', 'STATUS_HTML_LOCKED', () => runPerNetwork(handoff({ simulate_locked_write: true })));
  const tempFiles = readdirSync(artifactRoot).filter((entry) => entry.startsWith('STATUS.html.tmp.'));
  results.push({ name: 'CONCURRENT_WRITE', status: lockedWrite.status === 'pass' && tempFiles.length === 0 ? 'pass' : 'fail' });

  reset();
  results.push(withNodeEnv(undefined, () => (
    expectHalt('SIMULATE_LOCKED_WRITE_OUTSIDE_TEST_MODE', 'SIMULATE_LOCKED_WRITE_OUTSIDE_TEST_MODE', () => (
      runPerNetwork(handoff({ simulate_locked_write: true }))
    ))
  )));

  reset();
  writeText(join(tempRoot, 'not-a-directory'), 'file blocks output directory');
  results.push(expectHalt('OUTPUT_DIR_NOT_WRITABLE', 'OUTPUT_DIR_NOT_WRITABLE', () => (
    runPerNetwork(handoff({}, join(tempRoot, 'not-a-directory', 'STATUS.html')))
  )));

  reset();
  results.push(withCwd(join(tempRoot, 'cwd-subdir'), () => {
    const html = runDryRun(absoluteHandoff({ mode: 'dry-run' }));
    return { name: 'NON_ROOT_CWD_DATA_PATHS', status: html.includes('section-risk-register') ? 'pass' : 'fail' };
  }));

  reset();
  const canonical = runPerNetwork(canonicalHandoff());
  results.push({ name: 'CANONICAL_HANDOFF_PATH_FIELDS', status: canonical.written && existsSync(join(tempRoot, '.temp', 'canonical-output', 'STATUS.html')) && existsSync(join(tempRoot, '.temp', 'canonical-status-report.log.json')) ? 'pass' : 'fail' });

  reset();
  const compileSpy = spyOn(Ajv2020.prototype, 'compile');
  runDryRun(handoff({ mode: 'dry-run' }));
  const recompiles = compileSpy.mock.calls.length;
  compileSpy.mockRestore();
  results.push({ name: 'VALIDATOR_COMPILE_ONCE', status: recompiles === 0 ? 'pass' : 'fail' });

  results.push((() => {
    const frozenSites = writeFrozenFixture();
    const configPath = join(frozenNetworkRoot, 'network-config.json');
    const before = createHash('sha256').update(readFileSync(configPath)).digest('hex');
    try {
      const frozenResult = runPerNetwork(frozenHandoff());
      const after = createHash('sha256').update(readFileSync(configPath)).digest('hex');
      const frozenHtml = readFileSync(join(frozenNetworkRoot, 'STATUS.html'), 'utf8');
      return {
        name: 'FROZEN_0_5_0_NETWORK',
        status: frozenResult.written && before === after
          && frozenSites.every((site) => {
            const cardStart = frozenHtml.indexOf(`id="${site.site_id}-card"`);
            const card = cardStart === -1 ? '' : frozenHtml.slice(cardStart, frozenHtml.indexOf('</details>', cardStart));
            return card.includes(site.working_title) && card.includes(`frozen-deploy-${site.site_id}`);
          })
          && !frozenHtml.includes('partial render') ? 'pass' as const : 'fail' as const
      };
    } catch {
      return { name: 'FROZEN_0_5_0_NETWORK', status: 'fail' as const };
    }
  })());

  results.push((() => {
    writeFrozenFixture();
    rmSync(join(frozenNetworkRoot, 'sites', 'site-2', '01-persona', 'persona.json'));
    try {
      const missingPersona = runDryRun(frozenHandoff({ mode: 'dry-run' }));
      return {
        name: 'FROZEN_REMOVED_PERSONA_PARTIAL',
        status: missingPersona.includes('partial-render-banner') && missingPersona.includes('partial render') ? 'pass' as const : 'fail' as const
      };
    } catch {
      return { name: 'FROZEN_REMOVED_PERSONA_PARTIAL', status: 'fail' as const };
    }
  })());

  // A mutation that passes the writer schema but violates the read schema
  // must come from a versioned valid base. Each case drops/nulls one read
  // field while every other writer property stays intact.
  const frozenNegatives: readonly { name: string; needle: string; mutate: (config: Record<string, unknown>) => void }[] = [
    { name: 'MISSING_CLIENT_INDUSTRY', needle: 'industry', mutate: (config) => { delete (config.client as Record<string, unknown>).industry; } },
    { name: 'MISSING_GEOGRAPHY_CITY', needle: 'city', mutate: (config) => { delete (config.geography as Record<string, unknown>).city; } },
    { name: 'MISSING_GEOGRAPHY_REGION', needle: 'region', mutate: (config) => { delete (config.geography as Record<string, unknown>).region; } },
    { name: 'MISSING_PACKAGE_SIZE', needle: 'size', mutate: (config) => { delete (config.package as Record<string, unknown>).size; } },
    { name: 'MISSING_PACKAGE_TIER', needle: 'tier', mutate: (config) => { delete (config.package as Record<string, unknown>).tier; } },
    { name: 'MISSING_CROSS_LINK_MODE', needle: 'cross_link_mode', mutate: (config) => { delete config.cross_link_mode; } },
    { name: 'NULL_PACKAGE_TIER', needle: 'tier', mutate: (config) => { (config.package as Record<string, unknown>).tier = null; } }
  ];
  for (const negative of frozenNegatives) {
    writeFrozenFixture();
    const config = JSON.parse(readFileSync(join(frozenNetworkRoot, 'network-config.json'), 'utf8')) as Record<string, unknown>;
    config._schema_version = '0.6.0';
    negative.mutate(config);
    writeJson(join(frozenNetworkRoot, 'network-config.json'), config);
    results.push(expectHaltContaining(negative.name, 'INVALID_NETWORK_CONFIG', negative.needle, () => runDryRun(frozenHandoff({ mode: 'dry-run' }))));
  }

  // The drift cases need the whole module graph anchored at a private skill
  // copy: skillDataPath resolves import.meta.dir, so swapping live data/ races
  // parallel siblings while a copied graph reads the swapped copy instead.
  const driftRoot: string = mkdtempSync(join(tmpdir(), 'cast-drift-'));
  mkdirSync(join(driftRoot, '.claude'), { recursive: true });
  cpSync(join(checkoutRoot, '.claude', 'skills', 'cast-satellite-status-report'),
    join(driftRoot, '.claude', 'skills', 'cast-satellite-status-report'), { recursive: true });
  mkdirSync(join(driftRoot, '.claude', 'skills', '_shared'), { recursive: true });
  symlinkSync(join(checkoutRoot, '.claude', 'skills', '_shared', 'libraries'),
    join(driftRoot, '.claude', 'skills', '_shared', 'libraries'), 'dir');
  // The copied module graph imports the account derivation and the deploy
  // contract, so both skills link whole beside _shared.
  symlinkSync(join(checkoutRoot, '.claude', 'skills', 'dev-cf-domain-purchase'),
    join(driftRoot, '.claude', 'skills', 'dev-cf-domain-purchase'), 'dir');
  symlinkSync(join(checkoutRoot, '.claude', 'skills', 'dev-cf-pages-deploy'),
    join(driftRoot, '.claude', 'skills', 'dev-cf-pages-deploy'), 'dir');
  symlinkSync(join(checkoutRoot, '.claude', 'workspaces'), join(driftRoot, '.claude', 'workspaces'), 'dir');
  symlinkSync(join(checkoutRoot, '.claude', 'hooks'), join(driftRoot, '.claude', 'hooks'), 'dir');
  symlinkSync(join(checkoutRoot, 'node_modules'), join(driftRoot, 'node_modules'), 'dir');
  const copyModule = await import(join(driftRoot, '.claude', 'skills', 'cast-satellite-status-report', 'scripts', 'run-dry-run.ts'));
  const copyRunDryRun = copyModule.runDryRun as typeof runDryRun;
  try {
    // Warm the copied module's validator cache: the drift mutations below must
    // still be seen on a second call keyed to the same schema path.
    copyRunDryRun(handoff({ mode: 'dry-run' }));
    const rulesPath = join(driftRoot, '.claude', 'skills', 'cast-satellite-status-report', 'data', 'risk-register-defaults.json');
    const rules = readFileSync(rulesPath, 'utf8');
    results.push(withTemporaryText(rulesPath, rules.replace('"_rules_version": "1.0.0"', '"_rules_version": "2.0.0"'), () => (
      expectHalt('RULES_VERSION_DRIFT', 'RULES_VERSION_DRIFT', () => copyRunDryRun(handoff({ mode: 'dry-run' })))
    )));
    const stateSchemaPath = join(driftRoot, '.claude', 'skills', 'cast-satellite-status-report', 'data', 'network-state.schema.json');
    const stateSchema = readFileSync(stateSchemaPath, 'utf8');
    results.push(withTemporaryText(stateSchemaPath, stateSchema.replace('"_state_model_version": { "const": "1.0.0" }', '"_state_model_version": { "const": "2.0.0" }'), () => (
      expectHalt('STATE_MODEL_VERSION_DRIFT', 'NETWORK_STATE_MODEL_VERSION_DRIFT', () => copyRunDryRun(handoff({ mode: 'dry-run' })))
    )));
  } finally {
    rmSync(driftRoot, { recursive: true, force: true });
  }

  return results;
}

const previousNodeEnv = process.env.NODE_ENV;
const previousProjectDir = process.env.CLAUDE_PROJECT_DIR;
const previousSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
process.env.NODE_ENV = 'test';
// Resolve handoff path fields against the scratch root; the .claude symlink
// keeps file-relative skill lookups working for schema/template reads.
process.env.CLAUDE_PROJECT_DIR = tempRoot;
process.env.TAMDOMA_TEST_SPEC_ROOT = join(tempRoot, '.spec');
let results: CaseResult[];
let runCompleted = false;
let cleanupFailure: unknown;
try {
  if (!relative(checkoutRoot, tempRoot).startsWith('..')) {
    throw new Error(`fixture scratch ${tempRoot} is inside the checkout ${checkoutRoot}`);
  }
  // Partial .claude mirror: siblings resolve the live tree through symlinks,
  // while the two files withTemporaryText rewrites sit on real copies so a
  // parallel reader never sees the drift mutation in the checkout.
  mkdirSync(join(tempRoot, '.claude'), { recursive: true });
  for (const entry of readdirSync(join(checkoutRoot, '.claude'))) {
    if (entry === 'skills') continue;
    symlinkSync(join(checkoutRoot, '.claude', entry), join(tempRoot, '.claude', entry), 'dir');
  }
  mkdirSync(join(tempRoot, '.claude', 'skills'), { recursive: true });
  for (const entry of readdirSync(join(checkoutRoot, '.claude', 'skills'))) {
    if (entry === 'cast-satellite-status-report') continue;
    symlinkSync(join(checkoutRoot, '.claude', 'skills', entry), join(tempRoot, '.claude', 'skills', entry), 'dir');
  }
  mkdirSync(join(tempRoot, '.claude', 'skills', 'cast-satellite-status-report'), { recursive: true });
  for (const entry of readdirSync(join(checkoutRoot, '.claude', 'skills', 'cast-satellite-status-report'))) {
    const live = join(checkoutRoot, '.claude', 'skills', 'cast-satellite-status-report', entry);
    const mirror = join(tempRoot, '.claude', 'skills', 'cast-satellite-status-report', entry);
    if (entry === 'data') {
      mkdirSync(mirror, { recursive: true });
      for (const f of readdirSync(live)) writeFileSync(join(mirror, f), readFileSync(join(live, f)));
    } else {
      symlinkSync(live, mirror, statSync(live).isDirectory() ? 'dir' : 'file');
    }
  }
  resetRepoRootCache();
  process.chdir(tempRoot);
  results = await run();
  runCompleted = true;
} finally {
  if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = previousNodeEnv;
  if (previousProjectDir === undefined) delete process.env.CLAUDE_PROJECT_DIR;
  else process.env.CLAUDE_PROJECT_DIR = previousProjectDir;
  if (previousSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  else process.env.TAMDOMA_TEST_SPEC_ROOT = previousSpecRoot;
  resetRepoRootCache();
  process.chdir(checkoutRoot);
  try {
    rmSync(tempRoot, { recursive: true, force: true });
  } catch (cleanupError) {
    // A cleanup failure must not mask the test error already propagating.
    if (runCompleted) {
      cleanupFailure = cleanupError;
    } else {
      console.error('fixture cleanup failed:', cleanupError);
    }
  }
}

if (cleanupFailure !== undefined) throw cleanupFailure;
const failed = results.filter((result) => result.status === 'fail');
for (const result of results) console.log(`${result.status.toUpperCase()} ${result.name}`);
if (failed.length > 0) throw new Error(`fixture failures: ${failed.map((result) => result.name).join(', ')}`);
