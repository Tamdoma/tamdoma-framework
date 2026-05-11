#!/usr/bin/env bun

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  AuditHalt,
  assertRuntimePackageMajor,
  postAudit,
  preflight,
  runNetworkComparison,
  runPerSite,
  stableJson,
  type AuditHandoff
} from '../scripts/audit-core';
import { assertByteIdentical } from './asserters/byte-identical';

declare const process: { env: Record<string, string | undefined>; exit: (code?: number) => never };
declare const Bun: {
  argv: string[];
  spawnSync: (options: { cmd: string[]; stdout?: 'pipe'; stderr?: 'pipe' }) => { exitCode: number };
};

const tempRoot = Bun.argv.includes('--integration') ? '.temp/test-audit-pbn-network-integration' : '.temp/test-audit-pbn-network';
const configPath = join(tempRoot, 'pbn-network-config.json');
const ledgerPath = join(tempRoot, 'ledger.json');
const realLighthouseMode = Bun.argv.includes('--integration');

if (realLighthouseMode && !commandAvailable('lighthouse')) {
  console.log('SKIP real Lighthouse integration: lighthouse CLI is not installed');
  process.exit(0);
}

process.env.AUDIT_PBN_LIGHTHOUSE_VERSION = process.env.AUDIT_PBN_LIGHTHOUSE_VERSION || '12.0.0';
process.env.AUDIT_PBN_EXIFTOOL_VERSION = process.env.AUDIT_PBN_EXIFTOOL_VERSION || '12.0';

interface CaseResult {
  name: string;
  status: 'pass' | 'fail';
}

interface SiteOptions {
  omitImageManifest?: boolean;
  missingClientLink?: boolean;
  deadDilutor?: boolean;
  llmTic?: boolean;
  missingImageSlot?: boolean;
  invalidSchema?: boolean;
  invalidSitemap?: boolean;
  generatorMetadata?: boolean;
  exifLeak?: boolean;
  pages?: number;
  pageKinds?: string[];
  designSystemSlug?: string;
  bodyText?: string;
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJson(value));
}

function writeText(path: string, value: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value);
}

function reset(): void {
  rmSync(tempRoot, { recursive: true, force: true });
  mkdirSync(tempRoot, { recursive: true });
  writeBaseConfig({});
  writeJson(ledgerPath, { phase_log: [] });
}

function writeBaseConfig(overrides: object): void {
  writeJson(configPath, {
    _schema_version: '0.3.0',
    network_id: 'fixture-network-2026-q2',
    cross_site_semantic_similarity_threshold: 1,
    url_slug_jaccard_threshold: 1,
    dom_structural_similarity_threshold: 1,
    banned_word_threshold_per_1k_words: 0.5,
    sentence_length_variance_min: 0.35,
    sentence_length_variance_max: 0.85,
    lighthouse_floors: {
      performance: 85,
      seo: 90,
      accessibility: 90,
      best_practices: 90
    },
    lighthouse_sample_size_per_site: 8,
    sitemap_lastmod_band_days_min: 30,
    sitemap_lastmod_band_days_max: 90,
    dilutor_liveness_concurrency: 4,
    network_comparison_min_sites: 2,
    embedding_model_id: 'sentence-transformers/all-MiniLM-L6-v2',
    embedding_provider: 'local-sentence-transformers',
    sites: [{ site_id: 'site-1' }, { site_id: 'site-2' }],
    ...overrides
  });
}

function makeSite(siteId: string, options: SiteOptions = {}): string {
  const siteRoot = join(tempRoot, siteId);
  const pageCount = options.pages || 1;
  const bodyText = options.bodyText || `Distinct fixture paragraph for ${siteId}.`;
  const sitemapPages: Array<{ slug: string; page_kind: string }> = [];
  for (let index = 0; index < pageCount; index += 1) {
    const slug = index === 0 ? 'index' : `page-${index + 1}`;
    const pageKind = options.pageKinds?.[index] || (index === 0 ? 'home' : `kind-${index + 1}`);
    const pagePath = index === 0 ? join(siteRoot, 'dist', 'index.html') : join(siteRoot, 'dist', slug, 'index.html');
    const clientLink = options.missingClientLink ? '' : '<a href="https://client.example/">Client</a>';
    const tic = options.llmTic ? ' delve delve delve delve delve delve delve delve delve delve' : '';
    const schema = options.invalidSchema ? '{"@context":' : '{"@context":"https://schema.org","@type":"WebPage","name":"Fixture"}';
    const generator = options.generatorMetadata ? '<meta name="generator" content="Astro">' : '';
    writeText(pagePath, `<html><head>${generator}<script type="application/ld+json">${schema}</script></head><body><main><p>${bodyText}${tic}</p>${clientLink}<img src="/logo.jpg"></main></body></html>`);
    sitemapPages.push({ slug, page_kind: pageKind });
  }
  writeText(join(siteRoot, 'dist', 'robots.txt'), options.invalidSitemap ? 'bad robots' : 'User-agent: *\nAllow: /\n');
  writeText(join(siteRoot, 'dist', 'sitemap.xml'), options.invalidSitemap ? '<bad />' : '<urlset><url><loc>/</loc></url></urlset>');
  writeText(join(siteRoot, 'dist', 'logo.jpg'), 'fixture image');
  if (!realLighthouseMode) {
    writeJson(join(siteRoot, 'lighthouse-recorded.json'), {
      pages: Array.from({ length: pageCount }, (_, index) => ({
        path: index === 0 ? 'index' : `page-${index + 1}`,
        scores: { performance: 100, seo: 100, accessibility: 100, best_practices: 100 }
      }))
    });
  }
  writeJson(join(siteRoot, 'exiftool-recorded.json'), [{
    SourceFile: join(siteRoot, 'dist', 'logo.jpg'),
    ...(options.exifLeak ? { 'EXIF:Make': 'FixtureCam' } : {})
  }]);
  writeJson(join(siteRoot, '01-persona', 'persona.json'), { site_id: siteId, archetype: `archetype-${siteId}`, voice_seed: `voice-${siteId}` });
  writeJson(join(siteRoot, '03-ia', 'sitemap.json'), { pages: sitemapPages });
  writeJson(join(siteRoot, '04-content', 'link-plan.json'), { links: [{ url: 'https://client.example/', required: true }] });
  writeJson(join(siteRoot, '04-content', 'dilutors.json'), { urls: [{ url: 'https://dilutor.example/', status: options.deadDilutor ? 500 : 200, live: !options.deadDilutor }] });
  writeJson(join(siteRoot, '05-design-system', 'chosen-ds.json'), { design_system_slug: options.designSystemSlug || `ds-${siteId}` });
  if (!options.omitImageManifest) {
    writeJson(join(siteRoot, '06-images', 'image-manifest.json'), { slots: [{ path: options.missingImageSlot ? 'dist/missing.jpg' : 'dist/logo.jpg', exif_stripped: true }] });
  }
  writeJson(join(siteRoot, '07-build', 'anonymizer-summary.json'), { generator_metadata_found: false });
  return siteRoot;
}

function perSiteHandoff(siteId: string, siteRoot: string, lighthouseRecordedOutput?: string): AuditHandoff {
  return {
    $schema: 'handoff-v1',
    inputs: {
      mode: 'per-site',
      site_id: siteId,
      network_id: 'fixture-network-2026-q2',
      site_root: siteRoot,
      network_config_path: configPath,
      ledger_path: ledgerPath,
      lighthouse_recorded_output: lighthouseRecordedOutput || (realLighthouseMode ? undefined : join(siteRoot, 'lighthouse-recorded.json')),
      exiftool_recorded_output: join(siteRoot, 'exiftool-recorded.json')
    },
    outputs: {
      log_path: join(siteRoot, '08-audit.log.json')
    }
  };
}

function networkHandoff(payloads: string[], suffix: string): AuditHandoff {
  return {
    $schema: 'handoff-v1',
    inputs: {
      mode: 'network-comparison',
      network_config_path: configPath,
      ledger_path: ledgerPath,
      payload_paths: payloads,
      frozen_time_iso: '2026-05-10T00:00:00.000Z'
    },
    outputs: {
      network_dir: join(tempRoot, `network-${suffix}`),
      log_path: join(tempRoot, `network-${suffix}.log.json`)
    }
  };
}

function expectHalt(name: string, expectedCode: string, action: () => void): CaseResult {
  try {
    action();
    return { name, status: 'fail' };
  } catch (error) {
    if (error instanceof AuditHalt && error.code === expectedCode) return { name, status: 'pass' };
    throw error;
  }
}

function withEnv(values: Record<string, string>, action: () => CaseResult): CaseResult {
  const previous = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  for (const [key, value] of Object.entries(values)) process.env[key] = value;
  try {
    return action();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

function commandAvailable(command: string): boolean {
  try {
    return Bun.spawnSync({ cmd: [command, '--version'], stdout: 'pipe', stderr: 'pipe' }).exitCode === 0;
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return false;
    throw error;
  }
}

function runPassingNetwork(): { site1: string; site2: string; payload1: string; payload2: string } {
  reset();
  const site1 = makeSite('site-1', { bodyText: 'Alpha service text with local examples.' });
  const site2 = makeSite('site-2', { bodyText: 'Beta directory copy with separate phrasing.', pages: 2 });
  runPerSite(perSiteHandoff('site-1', site1));
  runPerSite(perSiteHandoff('site-2', site2));
  const payload1 = join(site1, '08-audit', 'per-site-comparison-payload.json');
  const payload2 = join(site2, '08-audit', 'per-site-comparison-payload.json');
  runNetworkComparison(networkHandoff([payload1, payload2], 'pass'));
  return { site1, site2, payload1, payload2 };
}

function deterministicCase(): CaseResult {
  const first = runPassingNetwork();
  const snapshotPaths = [
    join(tempRoot, 'snapshot', 'deploy-readiness.json'),
    join(tempRoot, 'snapshot', 'per-site-comparison-payload.json'),
    join(tempRoot, 'snapshot', 'network-deploy-readiness.json'),
    join(tempRoot, 'snapshot', 'network-comparison.json')
  ];
  [
    join(first.site1, '08-audit', 'deploy-readiness.json'),
    first.payload1,
    join(tempRoot, 'network-pass', 'network-deploy-readiness.json'),
    join(tempRoot, 'network-pass', 'network-comparison.json')
  ].forEach((path, index) => writeText(snapshotPaths[index], readFileSync(path, 'utf8')));
  runPerSite(perSiteHandoff('site-1', first.site1));
  runNetworkComparison(networkHandoff([first.payload1, first.payload2], 'pass'));
  assertByteIdentical(snapshotPaths, [
    join(first.site1, '08-audit', 'deploy-readiness.json'),
    first.payload1,
    join(tempRoot, 'network-pass', 'network-deploy-readiness.json'),
    join(tempRoot, 'network-pass', 'network-comparison.json')
  ]);
  return { name: 'byte-identical', status: 'pass' };
}

function lighthouseRecorded(scores: object, pages: string[]): string {
  const path = join(tempRoot, 'lighthouse-recorded.json');
  writeJson(path, { pages: pages.map((page) => ({ path: page, scores })) });
  return path;
}

function run(): CaseResult[] {
  const results: CaseResult[] = [deterministicCase()];

  results.push(expectHalt('STALE_PAYLOAD_DETECTED', 'STALE_PAYLOAD_DETECTED', () => {
    const fixture = runPassingNetwork();
    writeText(join(fixture.site1, 'dist', 'index.html'), '<html><body><main><p>Mutated paragraph after audit.</p><a href="https://client.example/">Client</a></main></body></html>');
    runNetworkComparison(networkHandoff([fixture.payload1, fixture.payload2], 'stale'));
  }));

  results.push({
    name: 'network semantic similarity fails',
    status: (() => {
      reset();
      writeBaseConfig({ cross_site_semantic_similarity_threshold: 0.1 });
      const site1 = makeSite('site-1', { bodyText: 'Same paragraph shape for semantic comparison.' });
      const site2 = makeSite('site-2', { bodyText: 'Same paragraph shape for semantic comparison.' });
      runPerSite(perSiteHandoff('site-1', site1));
      runPerSite(perSiteHandoff('site-2', site2));
      const result = runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'semantic-fail')) as { overall_status: string; failed_pairs: Array<{ metric: string }> };
      return result.overall_status === 'blocked' && result.failed_pairs.some((pair) => pair.metric === 'paragraph_embedding_cosine') ? 'pass' : 'fail';
    })()
  });

  results.push({
    name: 'network DOM similarity fails',
    status: (() => {
      reset();
      writeBaseConfig({ dom_structural_similarity_threshold: 0 });
      const site1 = makeSite('site-1');
      const site2 = makeSite('site-2');
      runPerSite(perSiteHandoff('site-1', site1));
      runPerSite(perSiteHandoff('site-2', site2));
      const result = runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'dom-fail')) as { overall_status: string; failed_pairs: Array<{ metric: string }> };
      return result.overall_status === 'blocked' && result.failed_pairs.some((pair) => pair.metric === 'dom_structural_similarity') ? 'pass' : 'fail';
    })()
  });

  results.push({
    name: 'network URL slug Jaccard fails',
    status: (() => {
      reset();
      writeBaseConfig({ url_slug_jaccard_threshold: 0.1 });
      const site1 = makeSite('site-1');
      const site2 = makeSite('site-2');
      runPerSite(perSiteHandoff('site-1', site1));
      runPerSite(perSiteHandoff('site-2', site2));
      const result = runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'slug-fail')) as { overall_status: string; failed_pairs: Array<{ metric: string }> };
      return result.overall_status === 'blocked' && result.failed_pairs.some((pair) => pair.metric === 'url_slug_jaccard') ? 'pass' : 'fail';
    })()
  });

  results.push({
    name: 'network design-system uniqueness fails',
    status: (() => {
      reset();
      const site1 = makeSite('site-1', { designSystemSlug: 'same-ds' });
      const site2 = makeSite('site-2', { designSystemSlug: 'same-ds', pages: 2 });
      runPerSite(perSiteHandoff('site-1', site1));
      runPerSite(perSiteHandoff('site-2', site2));
      const result = runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'design-fail')) as { overall_status: string; failed_pairs: Array<{ metric: string }> };
      return result.overall_status === 'blocked' && result.failed_pairs.some((pair) => pair.metric === 'design_system_uniqueness') ? 'pass' : 'fail';
    })()
  });

  results.push(expectHalt('THRESHOLDS_NOT_CALIBRATED', 'THRESHOLDS_NOT_CALIBRATED', () => {
    reset();
    writeBaseConfig({ cross_site_semantic_similarity_threshold: 'RECOMMENDED_DEFAULT_PENDING_CALIBRATION' });
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  }));

  results.push(withEnv({ AUDIT_PBN_EMBEDDING_DRIFT: '1' }, () => expectHalt('EMBEDDING_PROVIDER_DRIFT', 'EMBEDDING_PROVIDER_DRIFT', () => {
    reset();
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  })));

  results.push(expectHalt('EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED', 'EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED', () => {
    reset();
    writeBaseConfig({ embedding_provider: 'openai', embedding_model_id: 'text-embedding-3-small' });
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  }));

  results.push(expectHalt('MISSING_INPUTS', 'MISSING_INPUTS', () => {
    reset();
    runPerSite(perSiteHandoff('site-1', makeSite('site-1', { omitImageManifest: true })));
  }));

  results.push({
    name: 'readiness records resolved peer versions and fixture hash',
    status: (() => {
      reset();
      const site = makeSite('site-1');
      runPerSite(perSiteHandoff('site-1', site));
      const readiness = JSON.parse(readFileSync(join(site, '08-audit', 'deploy-readiness.json'), 'utf8')) as {
        _lighthouse_version: string;
        _exiftool_version: string;
        embedding_fixture_hash: string;
      };
      return readiness._lighthouse_version === process.env.AUDIT_PBN_LIGHTHOUSE_VERSION
        && readiness._exiftool_version === process.env.AUDIT_PBN_EXIFTOOL_VERSION
        && readiness.embedding_fixture_hash.length === 64
        ? 'pass'
        : 'fail';
    })()
  });

  results.push(expectHalt('LIGHTHOUSE_SAMPLE_TOO_SMALL', 'LIGHTHOUSE_SAMPLE_TOO_SMALL', () => {
    reset();
    writeBaseConfig({ lighthouse_sample_size_per_site: 5 });
    runPerSite(perSiteHandoff('site-1', makeSite('site-1', { pages: 8 })));
  }));

  results.push({
    name: 'Lighthouse sample covers page kinds',
    status: (() => {
      reset();
      writeBaseConfig({ lighthouse_sample_size_per_site: 3, sentence_length_variance_min: 0.2 });
      const site = makeSite('site-1', {
        pages: 8,
        pageKinds: ['home', 'service', 'service', 'service', 'service', 'article', 'article', 'article']
      });
      runPerSite(perSiteHandoff('site-1', site, lighthouseRecorded({ performance: 100, seo: 100, accessibility: 100, best_practices: 100 }, ['index', 'page-2', 'page-6'])));
      return 'pass';
    })()
  });

  results.push(expectHalt('LIGHTHOUSE_SAMPLE_DRIFT', 'LIGHTHOUSE_SAMPLE_DRIFT', () => {
    reset();
    const site = makeSite('site-1', { pages: 2 });
    runPerSite(perSiteHandoff('site-1', site, lighthouseRecorded({ performance: 100, seo: 100, accessibility: 100, best_practices: 100 }, ['index'])));
  }));

  results.push(expectHalt('LIGHTHOUSE_FLOOR_FAILED', 'LIGHTHOUSE_FLOOR_FAILED', () => {
    reset();
    const site = makeSite('site-1');
    runPerSite(perSiteHandoff('site-1', site, lighthouseRecorded({ performance: 70, seo: 100, accessibility: 100, best_practices: 100 }, ['index'])));
  }));

  results.push(withEnv({ AUDIT_PBN_RECORDED_SKILL_VERSION: '0.9.0' }, () => expectHalt('AUDIT_SKILL_VERSION_DRIFT', 'AUDIT_SKILL_VERSION_DRIFT', () => {
    reset();
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  })));

  results.push(withEnv({ AUDIT_PBN_LIGHTHOUSE_VERSION: '10.0.0' }, () => expectHalt('LIGHTHOUSE_VERSION_MISMATCH', 'LIGHTHOUSE_VERSION_MISMATCH', () => {
    reset();
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  })));

  results.push(withEnv({ AUDIT_PBN_EXIFTOOL_VERSION: '11.0' }, () => expectHalt('EXIFTOOL_VERSION_MISMATCH', 'EXIFTOOL_VERSION_MISMATCH', () => {
    reset();
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  })));

  results.push(expectHalt('EMBEDDING_MODEL_MISMATCH', 'EMBEDDING_MODEL_MISMATCH', () => {
    reset();
    writeBaseConfig({ embedding_model_id: 'sentence-transformers/other-model' });
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  }));

  results.push(expectHalt('TOKENIZER_VERSION_MISMATCH', 'TOKENIZER_VERSION_MISMATCH', () => {
    assertRuntimePackageMajor('node-html-parser', '5', 'TOKENIZER_VERSION_MISMATCH');
  }));

  results.push(withEnv({ AUDIT_PBN_BROWSER_CORE_CONNECTION: 'lost' }, () => expectHalt('BROWSER_CORE_CONNECTION_LOST', 'BROWSER_CORE_CONNECTION_LOST', () => {
    reset();
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  })));

  results.push(expectHalt('CLIENT_LINK_PAYLOAD_MISSING', 'CLIENT_LINK_PAYLOAD_MISSING', () => {
    reset();
    runPerSite(perSiteHandoff('site-1', makeSite('site-1', { missingClientLink: true })));
  }));

  results.push(expectHalt('DILUTOR_LIVENESS_FAILED', 'DILUTOR_LIVENESS_FAILED', () => {
    reset();
    runPerSite(perSiteHandoff('site-1', makeSite('site-1', { deadDilutor: true })));
  }));

  results.push(expectHalt('LLM_TIC_DETECTED', 'LLM_TIC_DETECTED', () => {
    reset();
    runPerSite(perSiteHandoff('site-1', makeSite('site-1', { llmTic: true })));
  }));

  results.push(expectHalt('SENTENCE_LENGTH_VARIANCE', 'LLM_TIC_DETECTED', () => {
    reset();
    writeBaseConfig({ sentence_length_variance_min: 0.9 });
    runPerSite(perSiteHandoff('site-1', makeSite('site-1', { bodyText: 'One two three. Four five six.' })));
  }));

  results.push(expectHalt('IMAGE_SLOT_MISSING', 'IMAGE_SLOT_MISSING', () => {
    reset();
    runPerSite(perSiteHandoff('site-1', makeSite('site-1', { missingImageSlot: true })));
  }));

  results.push(expectHalt('IMAGE_EXIF_NOT_STRIPPED', 'IMAGE_EXIF_NOT_STRIPPED', () => {
    reset();
    runPerSite(perSiteHandoff('site-1', makeSite('site-1', { exifLeak: true })));
  }));

  results.push(expectHalt('GENERATOR_METADATA_FOUND', 'GENERATOR_METADATA_FOUND', () => {
    reset();
    runPerSite(perSiteHandoff('site-1', makeSite('site-1', { generatorMetadata: true })));
  }));

  results.push(expectHalt('SCHEMA_VALIDITY_FAILED', 'SCHEMA_VALIDITY_FAILED', () => {
    reset();
    runPerSite(perSiteHandoff('site-1', makeSite('site-1', { invalidSchema: true })));
  }));

  results.push(expectHalt('SITEMAP_OR_ROBOTS_INVALID', 'SITEMAP_OR_ROBOTS_INVALID', () => {
    reset();
    runPerSite(perSiteHandoff('site-1', makeSite('site-1', { invalidSitemap: true })));
  }));

  results.push({
    name: 'INSUFFICIENT_SITES',
    status: (() => {
      reset();
      const site = makeSite('site-1');
      runPerSite(perSiteHandoff('site-1', site));
      const result = runNetworkComparison(networkHandoff([join(site, '08-audit', 'per-site-comparison-payload.json')], 'one-site')) as { overall_status: string; halt_code: string };
      return result.overall_status === 'skipped' && result.halt_code === 'INSUFFICIENT_SITES' ? 'pass' : 'fail';
    })()
  });

  results.push(expectHalt('POST_AUDIT_VALIDATION_FAILED', 'POST_AUDIT_VALIDATION_FAILED', () => {
    reset();
    const site = makeSite('site-1');
    const handoff = perSiteHandoff('site-1', site);
    runPerSite(handoff);
    writeJson(join(site, '08-audit', 'deploy-readiness.json'), {});
    postAudit(handoff);
  }));

  return results;
}

const results = run();
const failed = results.filter((result) => result.status === 'fail');
for (const result of results) {
  console.log(`${result.status.toUpperCase()} ${result.name}`);
}
if (failed.length > 0) {
  throw new Error(`fixture failures: ${failed.map((result) => result.name).join(', ')}`);
}
