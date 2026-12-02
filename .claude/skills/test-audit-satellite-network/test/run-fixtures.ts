#!/usr/bin/env bun

import { appendFileSync, chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { resetRepoRootCache, setRepoRootOverride } from '../../_shared/libraries/repo-paths';
import { dump as dumpYaml, load as loadYaml } from 'js-yaml';
import {
  AuditHalt,
  CheckResultHalt,
  assertRuntimePackageMajor,
  buildPayload,
  collectLighthouseEvidence,
  preflight,
  runNetworkComparison,
  runNamedCheck,
  runPerSite,
  sampledPageFiles,
  sha256,
  stableJson,
  type AuditConfig,
  type AuditHandoff,
  type ContrastRecordedOutput,
  type Payload
} from '../scripts/audit-core';
import {
  compositeColor,
  contrastRatio,
  evaluateTextStyleEvidence,
  isLargeText,
  parseColor,
  parseContrastTokens,
  validateStaticSemanticCarrier,
  type Scheme,
  type TextStyleEvidence
} from '../scripts/contrast-core';
import { evaluateSiteReachability } from '../scripts/link-payload-core';
import { AUDIT_RULES } from '../scripts/audit-rules';
import { assertByteIdentical } from './asserters/byte-identical';
import { readFileTolerant, walkFiles } from './transient-fs';
import { normalizeOrigin } from '../../../workspaces/seo/satellite-network/lib/origin';
import { satelliteConfigFixture } from '../../../hooks/tests/harness/satellite-config-fixture';
import { networkArtifactRoot, networkControlRoot, networkLedgerPath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { readNetworkLedger, readSatelliteConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { assertReviewedBuilds } from '../../admin-satellite-approve/scripts/resolve-gate';
import { publishSnapshot } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { repoRoot, resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { PHOTO_RELEVANCE_RULE_VERSION, parseReviewEnvelopeValue, parseSiteReview, photoCarryPath, photoInputKey, photoKeyInputs, writeSiteReview, VARIETY_FINDINGS_SCHEMA_VERSION, type HomepagePhotos, type RenderedReviewEnvelope, type ReviewFinding, type SiteReview } from '../../_shared/libraries/satellite-review-records';
import { type CaptureState, captureSite } from '../../_shared/libraries/satellite-site-capture';
import { sitePackageHash } from '../../_shared/libraries/site-design';
import { currentBuildInputHashes, currentBuildInputHashesSync, parseBuildRecord, staleBuildInputs, writeBuildRecord } from '../../_shared/libraries/build-record';
import { treeHash, treeHashSync } from '../../_shared/libraries/tree-hash';
import { resolveBrowserBinary } from '../../_shared/libraries/page-measure.mjs';
import { evaluateAttempt, unfinishedUnits } from '../../_shared/scripts/unit-outcomes';
import { fitRegroup, prepareRenderedReview } from '../scripts/prepare-rendered-review';
import { markdownBodyToHtml } from '../../dev-render-satellite/scripts/render-page';
import { advisoryPairs, nearSimilarity, tagRegions } from '../scripts/network-near-similarity';
import { calibrateCandidates } from '../scripts/calibrate-similarity';
import { verifyRenderedReview } from '../scripts/verify-rendered-review';
import { contextFromHandoff, readLogFacts, renderLogFactsContract } from '../../../hooks/infrastructure/log-facts';
import { matchHaltSignal } from '../../../hooks/infrastructure/halt-signal';
import { obligationSatisfied } from '../../../hooks/infrastructure/deliverable-verification';
import { removeFrontmatter } from '../../../hooks/infrastructure/frontmatter-utils';
import type { ParsedHandoff } from '../../../hooks/types';
import { stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { siteSeed } from '../../arch-plan-satellite-network/scripts/init';
import { identityBindingHash, type EntityIntake } from '../../arch-plan-satellite-network/scripts/schema-mapper';
import type { SiteGeography } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import { drawFaviconPng, drawFaviconSvg, faviconFontSha256, faviconToolVersions, markId, SHAPES, type AccentName } from '../../../shared/favicon-marks/draw';
import type { FaviconRecord } from '../../dev-render-satellite/scripts/favicon-assign';

declare const process: { env: Record<string, string | undefined>; exit: (code?: number) => never; execPath: string; cwd: () => string; chdir: (path: string) => void };
declare const Bun: {
  argv: string[];
  spawnSync: (options: { cmd: string[]; stdout?: 'pipe'; stderr?: 'pipe' }) => { exitCode: number };
  serve: (options: { port: number; hostname: string; idleTimeout?: number; fetch: (req: Request) => Response | Promise<Response> }) => { port: number; stop: (closeActive?: boolean) => void };
};

// checkoutRoot holds the real .claude; scratchRoot is the scratch repo the
// fixture runs inside (CLAUDE_PROJECT_DIR + cwd) so .temp, seo/ and .spec
// writes never touch the checkout. Per-entry .claude links keep file-relative
// skill asset reads working while keeping writes inside the scratch.
const checkoutRoot = process.cwd();
const tempRootName = Bun.argv.includes('--selfcheck') ? 'test-audit-satellite-network-selfcheck'
  : Bun.argv.includes('--integration') ? 'test-audit-satellite-network-integration' : 'test-audit-satellite-network';
const scratchRoot = mkdtempSync(join(tmpdir(), tempRootName + '-'));
const tempRoot = join('.temp', tempRootName);
process.env.CLAUDE_PROJECT_DIR = scratchRoot;
process.env.TAMDOMA_TEST_SPEC_ROOT = join(scratchRoot, '.spec');
// .claude and .claude/skills are real dirs so the synthetic
// _enum-inventory-synthetic write lands in the scratch, not through a
// whole-dir symlink into the checkout. Every other committed .claude child is
// linked individually to preserve the read surface.
const scratchClaude = join(scratchRoot, '.claude');
mkdirSync(join(scratchClaude, 'skills'), { recursive: true });
for (const entry of readdirSync(join(checkoutRoot, '.claude'), { withFileTypes: true })) {
  if (entry.name === 'skills') continue;
  symlinkSync(join(checkoutRoot, '.claude', entry.name), join(scratchClaude, entry.name), entry.isDirectory() ? 'dir' : 'file');
}
for (const entry of readdirSync(join(checkoutRoot, '.claude', 'skills'), { withFileTypes: true })) {
  symlinkSync(join(checkoutRoot, '.claude', 'skills', entry.name), join(scratchClaude, 'skills', entry.name), entry.isDirectory() ? 'dir' : 'file');
}
symlinkSync(join(checkoutRoot, 'node_modules'), join(scratchRoot, 'node_modules'), 'dir');
execFileSync('git', ['init', '-q'], { cwd: scratchRoot });
resetRepoRootCache();
process.chdir(scratchRoot);

const configPath = join(tempRoot, 'satellite-network-config.json');
const ledgerPath = join(tempRoot, 'ledger.json');
const realLighthouseMode = Bun.argv.includes('--integration');

if (realLighthouseMode && !commandAvailable('lighthouse')) {
  console.log('SKIP real Lighthouse integration: lighthouse CLI is not installed');
  process.exit(0);
}

process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION || '12.0.0';
process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION || '12.0';

interface CaseResult {
  name: string;
  status: 'pass' | 'fail' | 'skip';
  detail?: string;
}

class FixtureFail extends Error {}

function fail(label: string): never {
  throw new FixtureFail(label);
}

function errorDetail(error: unknown): string {
  if (error instanceof FixtureFail) return 'condition failed: ' + error.message + '\n' + error.stack;
  if (error instanceof Error) return 'error: ' + error.message + '\n' + error.stack;
  return 'error: ' + String(error);
}

async function capture(name: string, fn: () => unknown | Promise<unknown>): Promise<CaseResult> {
  try {
    await fn();
    return { name, status: 'pass' };
  } catch (error) {
    return { name, status: 'fail', detail: errorDetail(error) };
  }
}

const ONLY = (() => { const i = Bun.argv.indexOf('--only'); return i === -1 ? null : (Bun.argv[i + 1] ?? ''); })();
const captureCase = (name: string, fn: () => unknown | Promise<unknown>): Promise<CaseResult> =>
  ONLY !== null && !name.includes(ONLY)
    ? Promise.resolve({ name, status: 'skip' })
    : capture(name, fn);

function printResults(results: CaseResult[]): void {
  for (const result of results) {
    console.log(result.status.toUpperCase() + ' ' + result.name);
    if (result.status === 'fail' && result.detail) {
      for (const line of result.detail.split('\n')) console.log('  ' + line);
    }
  }
}

// dilutor-liveness: every dilutor URL in fixtures is a live route on this
// in-process server; runPerSite is awaited, so the single event loop answers.
// `dilutorRequests` logs request order for dedup and retry assertions.
const dilutorRequests: string[] = [];
const dilutorServer = Bun.serve({
  port: 0,
  hostname: '127.0.0.1',
  // Bun.serve defaults idleTimeout to 10 s; /hang must hold the socket past
  // the probe bound each case injects so the timeout outcome is observable.
  idleTimeout: 60,
  fetch(req: Request): Response | Promise<Response> {
    const path = new URL(req.url).pathname;
    if (path !== '/hang') dilutorRequests.push(path);
    if (path === '/live' || path === '/live-2' || path === '/new-authority') return new Response('ok', { status: 200 });
    if (path === '/redirect') return Response.redirect(dilutorBase + '/live', 302);
    if (path.startsWith('/hop')) return Response.redirect(dilutorBase + '/hop' + String(Number(path.slice(4)) + 1), 302);
    if (path === '/hop7') return new Response('deep ok', { status: 200 });
    if (path === '/loop-a') return Response.redirect(dilutorBase + '/loop-b', 302);
    if (path === '/loop-b') return Response.redirect(dilutorBase + '/loop-a', 302);
    if (path === '/challenge') return new Response('ok', { status: 200, headers: { 'cf-mitigated': 'challenge' } });
    if (path === '/forbidden') return new Response('no', { status: 403 });
    if (path === '/ratelimited') return new Response('slow', { status: 429 });
    if (path === '/missing') return new Response('gone', { status: 404 });
    if (path === '/down') return new Response('boom', { status: 500 });
    if (path === '/flaky') {
      const hits = dilutorRequests.filter((entry) => entry === '/flaky').length;
      return hits < 2 ? new Response('boom', { status: 500 }) : new Response('ok', { status: 200 });
    }
    return new Promise<Response>(() => {});
  }
});
const dilutorBase = `http://127.0.0.1:${dilutorServer.port}`;

// Real write-network-link-plan 0.1.0 shape: a page carrying no dilutors is
// absent, so fixture sites cite a URL on every page, or use perPageUrls
// overrides for the outcome matrix.
function writeDilutorsManifest(siteRoot: string, siteId: string, slugs: string[], perPageUrls?: (slug: string) => string): void {
  writeJson(join(siteRoot, '04-content', 'dilutors.json'), {
    schema_version: '0.1.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-05-09T00:00:00.000Z',
    dilutor_count_range: { min: 1, max: 1 },
    pages: slugs.map((slug) => ({
      slug,
      dilutors: [{ url: perPageUrls ? perPageUrls(slug) : dilutorBase + '/live', title: 'Fixture Authority', source: 'fresh', verified_at: '2026-05-09T00:00:00.000Z' }]
    }))
  });
}

interface SiteOptions {
  deadDilutor?: boolean;
  omitImageManifest?: boolean;
  photos?: Array<{ file: string; page: string; bytes?: string; present?: boolean }>;
  invalidSchema?: boolean;
  invalidSitemap?: boolean;
  generatorMetadata?: boolean;
  exifLeak?: boolean;
  pages?: number;
  pageKinds?: string[];
  designSystemSlug?: string;
  bodyText?: string;
  pageBodyTexts?: string[];
  themeMode?: 'light' | 'dark' | 'both';
  malformedDarkTokens?: boolean;
  forceDarkMedia?: boolean;
  tamperBindingHash?: boolean;
  // audit-ledger-seed: embed the site binding hash into each page's JSON-LD so
  // check-schema-validity's ld+json assertion exercises both binding surfaces.
  ldBinding?: boolean;
  city?: string;
  region?: string;
  entityIntake?: EntityIntake;
  sitemapNoindex?: string[];
  noindexMeta?: string[];
}

interface SiteFixturePage {
  slug: string;
  page_kind: string;
  output_path: string;
  bodyText?: string;
}

interface LocalQaSiteOptions {
  manifestDilutorUrl?: string;
  manifestClientUrl?: string;
  topicQuestion?: boolean;
  answerAuthor?: boolean;
  answerUrl?: boolean;
  authorNode?: boolean;
  authorRef?: boolean;
  clientSameAs?: boolean;
  unparseableUrl?: boolean;
  clientInText?: boolean;
  pooled?: boolean;
  missingAnswer?: boolean;
}

interface LocalQaFixturePage {
  slug: string;
  page_kind: string;
  schema: string;
}

interface ClientLinkPlanPage {
  slug: string;
  page_kind: string;
  client_link?: {
    url: string;
    anchor_type: 'branded' | 'partial_match' | 'naked' | 'exact_match';
    anchor_text: string;
    position: 'footer' | 'body';
  };
  cross_links: Array<{
    target_site_id: string;
    target_slug: string;
    anchor_type: 'branded' | 'partial_match' | 'naked' | 'exact_match';
    anchor_text: string;
    position: 'body' | 'inline';
  }>;
}

interface EnumInventory {
  expected_site_types: string[];
  surfaces: Array<{
    path: string;
    location: string;
    current_enum_or_keys: string[];
  }>;
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJson(value));
}

function writeText(path: string, value: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value);
}

function readJsonFile<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function canonicalFixturePath(path: string): string {
  return `/${path.replace(/\\/g, '/').replace(/^\/+/, '')}`;
}

function pointerValue(document: object, pointer: string): unknown {
  return pointer.split('/').slice(1).reduce((current: unknown, segment) => {
    const key = segment.replace(/~1/g, '/').replace(/~0/g, '~');
    return (current as Record<string, unknown>)[key];
  }, document);
}

function enumValuesForSurface(surface: EnumInventory['surfaces'][number]): string[] {
  if (surface.location.startsWith('/')) {
    const value = pointerValue(readJsonFile<object>(surface.path), surface.location);
    return Array.isArray(value) ? value as string[] : Object.keys(value as Record<string, unknown>);
  }
  const source = readFileSync(surface.path, 'utf8');
  return surface.current_enum_or_keys.filter((siteType) => source.includes(siteType));
}

async function validateCrossLeafEnumInventory(): Promise<CaseResult> {
  return captureCase('cross-leaf enum inventory', () => {
    const inventory = readJsonFile<EnumInventory>('.claude/skills/test-audit-satellite-network/test/fixtures/cross-leaf-enum-inventory.json');
    const manifestPaths = Array.from(new Set(inventory.surfaces.map((surface) => surface.path))).sort();
    const discoveredPaths = discoveredClosedSetSurfacePaths().sort();
    if (JSON.stringify(manifestPaths) !== JSON.stringify(discoveredPaths)) fail('discovery coverage: manifestPaths === discoveredPaths');
    for (const surface of inventory.surfaces) {
      const actual = enumValuesForSurface(surface).slice().sort();
      const expected = inventory.expected_site_types.slice().sort();
      if (JSON.stringify(actual) !== JSON.stringify(expected)) fail(`${surface.path}:${surface.location} enum values match expected`);
    }
  });
}

function discoveredClosedSetSurfacePaths(): string[] {
  const roots = ['.claude/skills', '.claude/workspaces/seo/satellite-network'];
  return Array.from(new Set(roots.flatMap((root) => walkFiles(root))
    .map((path) => path.replace(/\\/g, '/'))
    .filter((path) => {
      const source = readFileTolerant(path);
      return source !== null && isClosedSetSurface(path, source);
    })));
}

function isClosedSetSurface(path: string, source: string): boolean {
  // Frozen renderer assets are byte-copies of registered live surfaces
  // (pinned by closure.json), not independent surfaces. Without this,
  // every freeze re-breaks discovery coverage on the copied files.
  if (path.includes('/test/') || path.includes('/examples/') || path.includes('/fixtures/') || path.includes('/renderers/')) return false;
  return ['partner_business', 'review_or_comparison', 'info_or_blog', 'local_qa'].every((siteType) => source.includes(siteType));
}

async function validateSyntheticEnumDiscovery(): Promise<CaseResult> {
  return captureCase('cross-leaf enum inventory synthetic discovery', async () => {
    const syntheticPath = '.claude/skills/_enum-inventory-synthetic/unfamiliar.surface.txt';
    writeText(syntheticPath, 'partner_business review_or_comparison info_or_blog local_qa');
    try {
      const result = await validateCrossLeafEnumInventory();
      if (result.status !== 'fail') fail('result.status === "fail" (synthetic surface discovered)');
    } finally {
      rmSync('.claude/skills/_enum-inventory-synthetic', { recursive: true, force: true });
    }
  });
}

async function validateAuditRuleCoverage(): Promise<CaseResult> {
  return captureCase('audit rule coverage', () => {
  const expectedPairs = [
    'partner_business/home',
    'partner_business/service',
    'partner_business/service_city',
    'partner_business/about',
    'partner_business/contact',
    'partner_business/blog_post',
    'review_or_comparison/home',
    'review_or_comparison/topn_list',
    'review_or_comparison/provider_review',
    'review_or_comparison/comparison',
    'review_or_comparison/about',
    'info_or_blog/home',
    'info_or_blog/article',
    'info_or_blog/topic_hub',
    'info_or_blog/about',
    'local_qa/home',
    'local_qa/question_detail',
    'local_qa/topic_cluster',
    'local_qa/geo_cluster',
    'local_qa/about'
  ];
  const actualPairs = AUDIT_RULES.map((rule) => `${rule.site_type}/${rule.page_kind}`).sort();
  if (JSON.stringify(actualPairs) !== JSON.stringify(expectedPairs.sort())) fail('actualPairs === expectedPairs');
  const localQaClusterRules = AUDIT_RULES.filter((rule) => rule.site_type === 'local_qa' && (rule.page_kind === 'topic_cluster' || rule.page_kind === 'geo_cluster'));
  const footerOnly = localQaClusterRules.every((rule) => JSON.stringify(rule.allowed_client_positions) === JSON.stringify(['footer']));
  const allRulesHavePositions = AUDIT_RULES.every((rule) => rule.allowed_client_positions.length > 0);
  if (!(footerOnly && allRulesHavePositions)) fail('footerOnly && allRulesHavePositions');
  });
}

function reset(): void {
  rmSync(tempRoot, { recursive: true, force: true });
  mkdirSync(tempRoot, { recursive: true });
  writeBaseConfig({});
  writeLedger('0.4.0');
}

function ledgerSiteRow(siteId: string, currentState: string): { site_id: string; current_state: string; [key: string]: unknown } {
  return {
    site_id: siteId,
    site_type: 'partner_business',
    current_state: currentState,
    artifact_root: 'seo/satellite-network/fixture-network-2026-q2/' + siteId,
    domain: null,
    drip_state: 'pending',
    drip_last_run_ts: null,
    last_updated_at: '2026-05-09T00:00:00.000Z'
  };
}

function writeLedger(schemaVersion: '0.3.0' | '0.4.0', sites?: Array<{ site_id: string; current_state: string }>): void {
  writeJson(ledgerPath, {
    _schema_version: schemaVersion,
    network_id: 'fixture-network-2026-q2',
    config_hash: 'hash',
    current_state: 'building',
    created_at: '2026-05-09T00:00:00.000Z',
    updated_at: '2026-05-09T00:00:00.000Z',
    sites: sites ?? [ledgerSiteRow('site-1', 'built')],
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  });
}

function archiveLedgerSite(siteId: string): void {
  const ledger = readJsonFile<{ sites: Array<{ site_id: string; current_state: string }> }>(ledgerPath);
  const row = ledger.sites.find((site) => site.site_id === siteId);
  if (row === undefined) {
    writeJson(ledgerPath, { ...ledger, sites: [...ledger.sites, ledgerSiteRow(siteId, 'archived')] });
  } else {
    row.current_state = 'archived';
    writeJson(ledgerPath, ledger);
  }
}

function writeBaseConfig(overrides: object): void {
  writeJson(configPath, {
    _schema_version: '0.3.0',
    network_id: 'fixture-network-2026-q2',
    cross_site_content_overlap_threshold: 1,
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
    geography: { region: 'AZ', country: 'US' },
    sites: [
      { site_id: 'site-1', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ' },
      { site_id: 'site-2', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ' }
    ],
    ...overrides
  });
}

// Anonymizer pipeline config for the #59 legacy dist repair path.
function anonymizerConfigFor(): AnonymizerNetworkConfig {
  return {
    structural_similarity_threshold: 0.6,
    class_hash_length: 8,
    asset_dir_prefix_format: '_a-<site-hash>',
    reversibility_map_emit: false,
    dom_permutation_enabled: false,
    network_filename_ledger_path: join(tempRoot, 'network-filename-ledger.json'),
    idempotency_exclusion_extra: []
  };
}

// 0.2.0 fixture link plan: one site placement, optional per-page client_link.
function writeLinkPlan(siteRoot: string, siteId: string, pages: ClientLinkPlanPage[], placement: 'footer' | 'rank' | 'home', rankTopnSlug?: string): void {
  writeJson(join(siteRoot, '04-content', 'link-plan.json'), {
    schema_version: '0.2.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-05-10T00:00:00.000Z',
    client_url: 'https://client.example/',
    site_placement: placement,
    ...(placement === 'rank' ? { rank_topn_slug: rankTopnSlug } : {}),
    total_pages: pages.length,
    anchor_summary: {
      branded: pages.filter((page) => page.client_link?.anchor_type === 'branded').length,
      partial_match: pages.filter((page) => page.client_link?.anchor_type === 'partial_match').length,
      naked: pages.filter((page) => page.client_link?.anchor_type === 'naked').length,
      exact_match: pages.filter((page) => page.client_link?.anchor_type === 'exact_match').length
    },
    pages
  });
}

function siteFixturePages(siteRoot: string, options: SiteOptions): SiteFixturePage[] {
  return Array.from({ length: options.pages ?? 1 }, (_, index) => {
    const slug = index === 0 ? 'index' : `page-${index + 1}`;
    return {
      slug,
      page_kind: options.pageKinds?.[index] ?? (index === 0 ? 'home' : `kind-${index + 1}`),
      output_path: index === 0 ? join(siteRoot, '07-build', 'dist', 'index.html') : join(siteRoot, '07-build', 'dist', slug, 'index.html'),
      bodyText: options.pageBodyTexts?.[index]
    };
  });
}

const secondSentence = 'The second sentence runs considerably longer than the first and keeps the prose variance healthy.';

// rendered-reachability D5: every generated dist page links every sitemap
// route so check-reachability only halts when a case strips the links.
function siteNav(routes: string[]): string {
  return `<nav aria-label="Site"><ul>${routes.map((route) => `<li><a class="text-role-link" href="${route}">${route}</a></li>`).join('')}</ul></nav>`;
}

function siteFixtureHtml(siteId: string, options: SiteOptions, bodyText: string = options.bodyText ?? `Distinct fixture paragraph for ${siteId}. ${secondSentence}`, robotsNoindex = false, routes: string[] = []): string {
  const schema = options.invalidSchema ? '{"@context":' : '{"@context":"https://schema.org","@type":"WebPage","name":"Fixture"}';
  const generator = options.generatorMetadata ? '<meta name="generator" content="Astro">' : '';
  const noindex = robotsNoindex ? '<meta name="robots" content="noindex">' : '';
  const darkMedia = options.themeMode === 'both' || options.forceDarkMedia ? '<style>@media (prefers-color-scheme: dark) { body { background:#111; color:#fff; } }</style>' : '';
  const tintStyle = options.legacyTint ? '<style>.bg-surface-tint { background: #F8EEE1; }</style>' : '';
  const tintSection = options.legacyTint ? '<section class="bg-surface-tint"><h2 class="text-role-heading">Hero</h2><p class="text-role-body">Hero copy</p></section>' : '';
  return `<html><head>${generator}${darkMedia}${tintStyle}${noindex}<link rel="icon" type="image/png" sizes="96x96" href="/favicon.png"><script type="application/ld+json">${schema}</script></head><body class="bg-surface-base"><main>${siteNav(routes)}${tintSection}<p class="text-role-body">${bodyText}</p><img src="/logo.jpg"></main><footer class="site-footer"><a class="text-role-link" href="https://client.example/">Client</a></footer></body></html>`;
}

// rendered-reachability: a dist page whose only site-internal anchors are the
// extras argument; the footer client anchor keeps check-link-payload green so
// check-reachability is the halting check. Written by hand, not via
// siteFixtureHtml, so a later nav addition there cannot fake reachability.
function reachabilityPage(route: string, links: string[] = []): string {
  const anchors = links.map((href) => `<a class="text-role-link" href="${href}">${href}</a>`).join('');
  return `<html><head><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"${route}"}</script></head><body class="bg-surface-base"><main><p class="text-role-body">Fixture paragraph for ${route}. ${secondSentence}</p>${anchors}</main><footer><a class="text-role-link" href="https://client.example/">Client</a></footer><img src="/logo.jpg"></body></html>`;
}

// Overwrite the generated dist pages (and optionally the sitemap) so each
// route's link set is exactly what the case states.
function rewriteDistPages(siteRoot: string, pages: Array<{ route: string; links: string[]; noindex?: boolean }>, extraSitemapRoutes: Array<{ slug: string; url_path: string; page_kind?: string; noindex?: boolean }> = []): void {
  const dist = join(siteRoot, '07-build', 'dist');
  for (const page of pages) {
    writeText(page.route === '/' ? join(dist, 'index.html') : join(dist, page.route.slice(1), 'index.html'), reachabilityPage(page.route, page.links));
  }
  const sitemapPath = join(siteRoot, '03-ia', 'sitemap.json');
  const sitemap = readJsonFile<{ pages: Array<{ slug: string; url_path: string; page_kind?: string; noindex?: boolean }> }>(sitemapPath);
  for (const page of pages) {
    if (page.noindex === true) {
      const row = sitemap.pages.find((entry) => entry.url_path === page.route);
      if (row !== undefined) row.noindex = true;
    }
  }
  sitemap.pages.push(...extraSitemapRoutes);
  writeJson(sitemapPath, sitemap);
}

function writeSiteDist(siteRoot: string, siteId: string, options: SiteOptions): SiteFixturePage[] {
  const pages = siteFixturePages(siteRoot, options);
  const routes = pages.map((page) => page.slug === 'index' ? '/' : `/${page.slug}`);
  pages.forEach((page) => { writeText(page.output_path, siteFixtureHtml(siteId, options, page.bodyText ?? options.bodyText, options.noindexMeta?.includes(page.slug) === true, routes)); });
  writeText(join(siteRoot, '07-build', 'dist', 'robots.txt'), options.invalidSitemap ? 'bad robots' : 'User-agent: *\nAllow: /\n');
  writeText(join(siteRoot, '07-build', 'dist', 'sitemap.xml'), options.invalidSitemap ? '<bad />' : '<urlset><url><loc>/</loc></url></urlset>');
  writeText(join(siteRoot, '07-build', 'dist', 'logo.jpg'), 'fixture image');
  // pinned-favicon-record: fixture pages link /favicon.png, so the dist must
  // carry the file for recordless sites to pass the icon-link check;
  // faviconize() overwrites it with the recorded PNG for recorded sites.
  writeText(join(siteRoot, '07-build', 'dist', 'favicon.png'), 'fixture favicon png');
  return pages;
}

function writeLighthouseFixture(siteRoot: string, pages: SiteFixturePage[]): void {
  if (!realLighthouseMode) {
    writeJson(join(siteRoot, 'lighthouse-recorded.json'), {
      pages: pages.map((page) => ({
        path: page.slug,
        scores: { performance: 100, seo: 100, accessibility: 100, best_practices: 100 }
      }))
    });
  }
}

function writeImageFixture(siteRoot: string, options: SiteOptions): void {
  const photos = options.photos ?? [];
  writeJson(join(siteRoot, 'exiftool-recorded.json'), [{
    SourceFile: join(siteRoot, '06-images', 'pages', photos[0]?.page ?? 'index', photos[0]?.file ?? 'logo.jpg'),
    ...(options.exifLeak ? { 'EXIF:Make': 'FixtureCam' } : {})
  }]);
  if (!options.omitImageManifest) {
    writeJson(join(siteRoot, '06-images', 'image-manifest.json'), { slots: [{ path: '07-build/dist/logo.jpg', exif_stripped: true }] });
  }
  if (options.photos !== undefined) {
    for (const photo of photos) {
      if (photo.present !== false) writeText(join(siteRoot, '06-images', 'pages', photo.page, photo.file), photo.bytes ?? `bytes-for-${photo.file}`);
    }
    writeJson(join(siteRoot, '06-images', 'photos.json'), {
      _schema_version: '1.0.0',
      entries: photos.map((photo) => ({ file: photo.file, page: photo.page, placement: 'inline', target: '0:after', decorative: true, alt: '' })),
      _content_hashes: {}
    });
  }
}

const schemePalettes: Record<Scheme, { surfaces: [string, string, string]; text: [string, string, string]; brand: [string, string, string]; border: string }> = {
  light: { surfaces: ['#ffffff', '#f5f5f5', '#eeeeee'], text: ['#111111', '#222222', '#444444'], brand: ['#005577', '#003344', '#ffffff'], border: '#5f5f5f' },
  dark: { surfaces: ['#111111', '#222222', '#333333'], text: ['#ffffff', '#eeeeee', '#dddddd'], brand: ['#99ddff', '#bbecff', '#111111'], border: '#9a9a9a' }
};

function schemeYaml(scheme: Scheme): string {
  const palette = schemePalettes[scheme];
  return `    ${scheme}:\n      surface:\n        base: "${palette.surfaces[0]}"\n        card: "${palette.surfaces[1]}"\n        elevated: "${palette.surfaces[2]}"\n      text:\n        primary: "${palette.text[0]}"\n        secondary: "${palette.text[1]}"\n        muted: "${palette.text[2]}"\n        inverse: "${palette.text[0]}"\n      border:\n        default: "${palette.border}"\n      brand:\n        accent: "${palette.brand[0]}"\n        accentHover: "${palette.brand[1]}"\n        onAccent: "${palette.brand[2]}"\n      surface_foreground:\n        base: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }\n        card: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }\n        elevated: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }\n`;
}

// Tokens carry meta.site_id so renderer design_system_slug (tokens-<hash12>) differs per site;
// designSystemSlug forces a shared file so two sites collide on the slug.
function chromeJsonFixture(siteId: string): Record<string, unknown> {
  return {
    _schema_version: '1.0.0',
    site_id: siteId,
    nav_labels: { '/services': `Services for ${siteId}` },
    menu_label: `Menu ${siteId}`,
    not_found: { heading: `Not found ${siteId}`, body: `Missing page copy for ${siteId}.`, return_link: `Return ${siteId}` },
    footer_line: `Footer line for ${siteId}.`
  };
}

// Schema-complete sitemap rows: loadSitemap validates sitemap.schema.json,
// which the network-text collector reads for required sites.
function sitemapFixture(siteId: string, pages: Array<Record<string, unknown>>): Record<string, unknown> {
  return {
    _schema_version: '0.1.0',
    site_id: siteId,
    site_type: 'info_or_blog',
    niche: 'fixture niche',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: 'seed-' + siteId,
    pages: pages.map((page) => ({
      parent_url_path: page.page_kind === 'home' ? null : '/',
      display_title: siteId + ' ' + String(page.url_path ?? page.slug),
      depth: page.page_kind === 'home' ? 0 : 1,
      ...page
    }))
  };
}

function writeContrastTokens(siteRoot: string, siteId: string, options: SiteOptions): void {
  const mode = options.themeMode ?? 'light';
  const schemes = mode === 'both' ? ['light', 'dark'] as const : [mode];
  const emitted = options.malformedDarkTokens && mode !== 'light' ? schemes.filter((scheme) => scheme !== 'dark') : schemes;
  writeText(join(siteRoot, '05-design-system', 'tokens.yaml'), `meta:\n  theme_mode: "${mode}"\n  site_id: "${options.designSystemSlug ?? siteId}"\nsemantic:\n  colors:\n${emitted.map((scheme) => schemeYaml(scheme)).join('')}`);
}

function passingEvidence(): TextStyleEvidence[] {
  return [{
    selector: 'p',
    excerpt: 'Fixture text',
    foreground: 'rgb(17, 17, 17)',
    fontSizePx: 16,
    fontWeight: 400,
    opacity: 1,
    backgrounds: [{ selector: 'body', color: 'rgb(255, 255, 255)', image: 'none', opacity: 1 }]
  }];
}

function writeContrastFixture(siteRoot: string, paths: string[], schemes: Scheme[], records = passingEvidence()): string {
  const path = join(siteRoot, 'contrast-recorded.json');
  writeJson(path, { pages: paths.flatMap((pagePath) => schemes.map((scheme) => ({ path: pagePath, scheme, records }))) });
  return path;
}

function makeSite(siteId: string, options: SiteOptions = {}): string {
  const siteRoot = join(tempRoot, siteId);
  const pages = writeSiteDist(siteRoot, siteId, options);
  writeLighthouseFixture(siteRoot, pages);
  writeImageFixture(siteRoot, options);
  writeJson(join(siteRoot, '01-persona', 'persona.json'), { site_id: siteId, persona_id: `persona-${siteId}`, archetype: `archetype-${siteId}`, voice_seed: `voice-${siteId}` });
  writeJson(join(siteRoot, '03-ia', 'sitemap.json'), sitemapFixture(siteId, pages.map(({ slug, page_kind }) => ({ slug: slug === 'index' ? 'home' : slug, url_path: slug === 'index' ? '/' : `/${slug}`, page_kind, ...(options.sitemapNoindex?.includes(slug) ? { noindex: true } : {}) }))));
  writeLinkPlan(siteRoot, siteId, pages.map((page) => ({
    slug: page.slug === 'index' ? 'home' : page.slug,
    page_kind: page.page_kind,
    client_link: {
      url: 'https://client.example/',
      anchor_type: 'branded',
      anchor_text: 'Client',
      position: 'footer'
    },
    cross_links: []
  })), 'footer');
  writeDilutorsManifest(siteRoot, siteId, pages.map((page) => page.slug), options.deadDilutor ? () => dilutorBase + '/missing' : undefined);
  writeJson(join(siteRoot, '04-content', 'weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    placed_dilutor_urls: [],
    pages: pages.map((page) => ({ slug: page.slug, kind: page.page_kind, links: [] }))
  });
  writeJson(join(siteRoot, '04-content', 'chrome.json'), chromeJsonFixture(siteId));
  writeContrastTokens(siteRoot, siteId, options);
  writeRendererArtifacts(siteRoot, siteId, options);
  return siteRoot;
}

export interface FaviconTriple {
  mark_id: string;
  linked_href: string;
  linked_sha256: string;
}

// favicon-audit: a site the audit compares needs a real recorded mark. Draws
// the mark with the shared library so record/png/link all agree, writes
// 07-build/favicon-assignment.json + dist/favicon.png, and injects the icon
// link into any dist page that lacks one (404 fallbacks and overwritten
// pages included). Returns the payload favicon triple for direct buildPayload
// callers. Inert to today's engine; required once records are audited.
async function faviconize(siteRoot: string, siteId: string, mark?: string, colors?: { bg: string; ink: string; accent: string }): Promise<FaviconTriple> {
  const index = Number((/site-(\d+)/.exec(siteId) ?? [])[1] ?? 0);
  const mark_id = mark ?? markId(SHAPES[index % SHAPES.length] ?? 'roundel', 'ring', 'F');
  const [shape, accent, letter] = mark_id.split(':') as [FaviconRecord['shape'], AccentName, string];
  const recipe: FaviconRecord['recipe'] = {
    catalog_version: '1.0.0',
    library_version: '1.0.0',
    size: 96,
    colors: colors ?? { bg: '#f4f6f8', ink: '#36414c', accent: '#376103' },
    font_file: '.claude/shared/favicon-marks/fonts/LiberationSans-Bold.ttf',
    font_sha256: faviconFontSha256(),
    sharp_version: faviconToolVersions().sharp,
    libvips_version: faviconToolVersions().libvips
  };
  const svg = drawFaviconSvg({ shape, accent, letter, recipe });
  const png = await drawFaviconPng({ shape, accent, letter, recipe });
  const pngSha = createHash('sha256').update(png).digest('hex');
  const record: FaviconRecord = {
    schema_version: '1.0.0',
    site_id: siteId,
    shape,
    accent,
    letter,
    mark_id,
    recipe,
    svg_sha256: sha256(svg),
    png_href: '/favicon.png',
    png_sha256: pngSha,
    png_size: 96
  };
  writeJson(join(siteRoot, '07-build', 'favicon-assignment.json'), record);
  const dist = join(siteRoot, '07-build', 'dist');
  writeFileSync(join(dist, 'favicon.png'), png);
  for (const filePath of walkFiles(dist).filter((name) => name.endsWith('.html'))) {
    const html = readFileSync(filePath, 'utf8');
    if (html.includes('rel="icon"')) continue;
    const link = '<link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">';
    writeText(filePath, html.includes('</head>')
      ? html.replace('</head>', link + '</head>')
      : html.replace('<body>', '<head>' + link + '</head><body>'));
  }
  // build-freshness: favicon bytes land inside dist during the build the
  // fixture models, so an existing record re-pins dist_tree_hash over the
  // post-favicon tree.
  const recordPath = join(siteRoot, '07-build', 'build-record.json');
  if (existsSync(recordPath)) {
    const record = readJsonFile<Record<string, unknown>>(recordPath);
    record.dist_tree_hash = treeHashSync(dist, []);
    writeJson(recordPath, record);
  }
  return { mark_id, linked_href: '/favicon.png', linked_sha256: pngSha };
}

// Renderer-contract inputs (ledger 0.4.0): schema.json carries the binding hash the
// plan script wrote, and 07-build/build-record.json records the build.
function writeRendererArtifacts(siteRoot: string, siteId: string, options: SiteOptions): void {
  const config = readJsonFile<{ geography?: { region?: string; country?: string }; sites?: Array<{ site_id: string; region?: string; target_city?: string; entity_intake?: EntityIntake | null }>; per_site_overrides?: Array<{ site_id: string; overrides?: { target_city?: string } }> }>(configPath);
  const site = (config.sites || []).find((entry) => entry.site_id === siteId);
  // Mirrors the shared effective-site rule literally so the fixture is an
  // independent expectation: override city, site region else network region.
  const override = (config.per_site_overrides || []).find((entry) => entry.site_id === siteId)?.overrides;
  const city = options.city ?? override?.target_city ?? site?.target_city ?? 'Tucson';
  const geography: SiteGeography = { city, region: options.region ?? site?.region ?? config.geography?.region ?? 'AZ', country: config.geography?.country ?? 'US' };
  const intake = options.entityIntake ?? site?.entity_intake ?? null;
  // audit-ledger-seed D5: the fixture's plan-time seed is the ledger's recorded
  // config_hash, the value the planner seeded from — never a hash of the live
  // config — so expectations stay independent of the code under test.
  const seed = siteSeed(readJsonFile<{ config_hash?: string }>(ledgerPath).config_hash as string, siteId);
  const bindingHash = options.tamperBindingHash
    ? sha256('tampered')
    : identityBindingHash(intake, `persona-${siteId}`, geography, seed);
  writeJson(join(siteRoot, '02-schema', 'schema.json'), {
    _schema_version: '0.1.0',
    _identity_binding_hash: bindingHash,
    site_id: siteId,
    site_type: 'partner_business',
    pages: []
  });
  const distRoot = join(siteRoot, '07-build', 'dist');
  if (options.ldBinding) {
    for (const filePath of walkFiles(distRoot).filter((name) => name.endsWith('.html'))) {
      writeText(filePath, readFileSync(filePath, 'utf8')
        .replaceAll('<script type="application/ld+json">{', `<script type="application/ld+json">{"_identity_binding_hash":"${bindingHash}",`));
    }
  }
  const distHash = treeHashSync(distRoot, []);
  // one-build-freshness-rule: the record carries the real input hashes the
  // gates recompute, so a seeded site is fresh until a case mutates an input.
  writeJson(join(siteRoot, '07-build', 'build-record.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    renderer_version: '1.0.0',
    site_url: `https://${siteId}.fixture.test`,
    dist_tree_hash: distHash,
    input_hashes: currentBuildInputHashesSync(siteRoot),
  });
}

function localQaFixturePages(options: Required<LocalQaSiteOptions>): LocalQaFixturePage[] {
  return [
    { slug: 'index', page_kind: 'home', schema: '{"@context":"https://schema.org","@type":"Organization","name":"QA Publisher"}' },
    { slug: 'page-2', page_kind: 'question_detail', schema: qaSchema('Why does the unit short cycle?', !options.missingAnswer, options) },
    { slug: 'page-3', page_kind: 'question_detail', schema: qaSchema('When should filters be changed?', true, options) },
    { slug: 'page-4', page_kind: 'question_detail', schema: qaSchema('How loud should startup be?', true, options) },
    { slug: 'page-5', page_kind: 'topic_cluster', schema: options.topicQuestion ? '{"@context":"https://schema.org","@graph":[{"@type":"CollectionPage","name":"Airflow basics"},{"@type":"Question","name":"Out of place question","acceptedAnswer":{"@type":"Answer","text":"Out of place answer"}}]}' : '{"@context":"https://schema.org","@type":"CollectionPage","name":"Airflow basics"}' },
    { slug: 'page-6', page_kind: 'geo_cluster', schema: '{"@context":"https://schema.org","@type":"CollectionPage","name":"Phoenix service area"}' }
  ];
}

function localQaPlannedPages(pages: LocalQaFixturePage[]): ClientLinkPlanPage[] {
  return pages.map((page): ClientLinkPlanPage => ({
    slug: page.slug === 'index' ? 'home' : page.slug,
    page_kind: page.page_kind,
    client_link: {
      url: 'https://client.example/',
      anchor_type: 'branded',
      anchor_text: 'Client',
      position: 'footer'
    },
    cross_links: []
  }));
}

function writeLocalQaPages(siteRoot: string, siteId: string, pages: LocalQaFixturePage[]): void {
  const nav = siteNav(pages.map((page) => page.slug === 'index' ? '/' : `/${page.slug}`));
  for (const page of pages) {
    const pagePath = page.slug === 'index' ? join(siteRoot, '07-build', 'dist', 'index.html') : join(siteRoot, '07-build', 'dist', page.slug, 'index.html');
    const clientLink = '<a class="text-role-link" href="https://client.example/">Client</a>';
    writeText(pagePath, `<html><head><script type="application/ld+json">${page.schema}</script></head><body class="bg-surface-base"><main>${nav}<p class="text-role-body">Local QA answer text for ${siteId}. ${secondSentence}</p><img src="/logo.jpg"></main><footer>${clientLink}</footer></body></html>`);
  }
}

function writeLocalQaLighthouseFixture(siteRoot: string): void {
  if (!realLighthouseMode) {
    const remainingQuestionPages = ['page-3', 'page-4'].sort((left, right) => {
      const pageHash = (slug: string): string => sha256(resolve(join(siteRoot, '07-build', 'dist', slug, 'index.html')));
      return pageHash(left).localeCompare(pageHash(right));
    });
    writeJson(join(siteRoot, 'lighthouse-recorded.json'), {
      pages: ['index', 'page-2', 'page-5', 'page-6', ...remainingQuestionPages].map((path) => ({
        path,
        scores: { performance: 100, seo: 100, accessibility: 100, best_practices: 100 }
      }))
    });
  }
}

async function makeLocalQaSite(siteId: string, input: LocalQaSiteOptions = {}): Promise<string> {
  const options: Required<LocalQaSiteOptions> = {
    manifestDilutorUrl: input.manifestDilutorUrl ?? 'https://dilutor.example/',
    manifestClientUrl: input.manifestClientUrl ?? 'https://client.example/',
    topicQuestion: input.topicQuestion ?? false,
    answerAuthor: input.answerAuthor ?? false,
    answerUrl: input.answerUrl ?? false,
    authorNode: input.authorNode ?? false,
    authorRef: input.authorRef ?? false,
    clientSameAs: input.clientSameAs ?? false,
    unparseableUrl: input.unparseableUrl ?? false,
    clientInText: input.clientInText ?? false,
    pooled: input.pooled ?? false,
    missingAnswer: input.missingAnswer ?? false
  };
  const siteRoot = makeSite(siteId, {
    pages: 6,
    pageKinds: ['home', 'question_detail', 'question_detail', 'question_detail', 'topic_cluster', 'geo_cluster'],
    bodyText: `Local QA answer for ${siteId}. ${secondSentence}`
  });
  const pages = localQaFixturePages(options);
  writeLocalQaPages(siteRoot, siteId, pages);
  writeLocalQaLighthouseFixture(siteRoot);
  writeLinkPlan(siteRoot, siteId, localQaPlannedPages(pages), 'footer');
  writeJson(join(siteRoot, '04-content', 'weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    placed_dilutor_urls: [{ site_id: siteId, page_slug: 'page-2', url: options.manifestDilutorUrl }],
    pages: pages.map((page) => ({
      slug: page.slug,
      kind: page.page_kind,
      links: page.slug === 'page-2' ? [
        { kind: 'client', target_url: options.manifestClientUrl, position: 'body' },
        { kind: 'dilutor', target_url: 'https://dilutor.example/', position: 'dilutor' }
      ] : []
    }))
  });
  // Package marker: the answer-attribution rule is package-gated; a pooled
  // variant writes no manifest and stays out of scope.
  if (!options.pooled) {
    writeJson(join(siteRoot, '05-design-system', 'site-design', 'manifest.json'), {
      manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0,
      theme_mode: 'light', direction: 'fixture direction ' + siteId,
      palette: {}, fonts: [], acceptance: null,
      templates: {}, chrome: 'chrome.html', stylesheet: 'site.css', logo: 'logo.svg', mark: 'mark.svg'
    });
    // package sites need the declared files present for sitePackageHash.
    const packageRoot = join(siteRoot, '05-design-system', 'site-design');
    writeText(join(packageRoot, 'chrome.html'), '<html data-fixture-chrome></html>');
    writeText(join(packageRoot, 'site.css'), ':root{--fixture:#000}');
    writeText(join(packageRoot, 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    writeText(join(packageRoot, 'mark.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  }
  // build-freshness: every write above lands inside hashed build inputs, so the
  // record written inside makeSite must be re-seeded over the final tree.
  await refreshRecordedInputs(siteRoot);
  return siteRoot;
}

// build-freshness: model a rebuild that rewrote only dist — the record's
// dist_tree_hash re-pins over the edited tree while input_hashes and the
// payload stay bound to the pre-change audit (the STALE_PAYLOAD_DETECTED
// and SITEMAP_PAGE_MISSING cases' intended trigger).
function rebindRecordDist(siteRoot: string): void {
  const recordPath = join(siteRoot, '07-build', 'build-record.json');
  const record = readJsonFile<Record<string, unknown>>(recordPath);
  record.dist_tree_hash = treeHashSync(join(siteRoot, '07-build', 'dist'), []);
  writeJson(recordPath, record);
}

// build-freshness: model a site re-render after fixture writes mutated hashed
// build inputs — the record's input_hashes re-pin over the edited tree so the
// freshness gate sees a rebuilt site, not a stale one. A rebuild re-runs the
// site audit too, so the payload's source_artifact_hashes re-pin with it.
async function refreshRecordedInputs(siteRoot: string): Promise<void> {
  const recordPath = join(siteRoot, '07-build', 'build-record.json');
  const record = readJsonFile<Record<string, unknown>>(recordPath);
  record.input_hashes = currentBuildInputHashesSync(siteRoot);
  // A rebuild also rewrites dist: the record re-pins the tree it models.
  record.dist_tree_hash = treeHashSync(join(siteRoot, '07-build', 'dist'), []);
  writeJson(recordPath, record);
  const payloadPath = join(siteRoot, '08-audit', 'per-site-comparison-payload.json');
  if (existsSync(payloadPath)) {
    const payload = readJsonFile<Record<string, unknown>>(payloadPath);
    const rebuilt = await buildPayload(siteRoot, payload.site_id as string, payload.audit_run_id as string);
    writeJson(payloadPath, { ...payload, source_artifact_hashes: rebuilt.source_artifact_hashes });
  }
  const reviewPath = join(siteRoot, '08-review', 'site-review.json');
  if (existsSync(reviewPath)) {
    // An unparseable review is a fixture state, not a rebuild artifact:
    // leave its bytes untouched so no-carry paths keep their trigger.
    let review: Record<string, unknown> | null = null;
    try {
      review = readJsonFile<Record<string, unknown>>(reviewPath);
    } catch {
      review = null;
    }
    if (review !== null) {
      review.build_record_hash = sha256(readFileSync(recordPath, 'utf8'));
      review.dist_tree_hash = treeHashSync(join(siteRoot, '07-build', 'dist'), []);
      writeJson(reviewPath, review);
    }
  }
}

type ClientLinkScenario = 'clean' | 'subdomain' | 'wrong-target' | 'missing-anchor' | 'extra-route-link' | 'duplicate-footer' | 'footer-text-mismatch' | 'body-position' | 'route-page-missing' | 'unplanned-page-link' | 'planned-link-missing' | 'footer-position-in-plan' | 'link-off-route';
type ClientLinkFailureScenario = Exclude<ClientLinkScenario, 'clean'>;

interface ClientLinkViolationRow {
  slug: string;
  route: string | null;
  reason: string;
  expected?: string;
  actual?: string;
}

// Footer-placement site: both routes plan the same footer client link. The
// audit requires exactly one client-domain anchor inside <footer> on every
// sitemap route and zero anywhere else.
const expectedFooterViolations: Record<ClientLinkFailureScenario, ClientLinkViolationRow[]> = {
  'subdomain': [{ slug: 'home', route: '/', reason: 'link_target_mismatch', expected: 'https://client.example/', actual: 'https://app.client.example/offer' }],
  'wrong-target': [
    { slug: 'home', route: '/', reason: 'link_target_mismatch', expected: 'https://client.example/', actual: 'https://client.example/locations/other/' },
    { slug: 'page-2', route: '/page-2', reason: 'link_target_mismatch', expected: 'https://client.example/', actual: 'https://client.example/locations/other/' }
  ],
  'missing-anchor': [{ slug: 'page-2', route: '/page-2', reason: 'link_missing' }],
  'extra-route-link': [{ slug: 'home', route: '/', reason: 'extra_link' }],
  'duplicate-footer': [{ slug: 'home', route: '/', reason: 'extra_link' }],
  'footer-text-mismatch': [{ slug: 'home', route: '/', reason: 'anchor_text_mismatch', expected: 'Client', actual: 'Wrong text' }],
  'body-position': [{ slug: 'home', route: '/', reason: 'position_mismatch' }],
  'route-page-missing': [{ slug: 'page-2', route: '/page-2', reason: 'route_page_missing' }],
  'unplanned-page-link': [{ slug: 'ghost', route: null, reason: 'planned_page_missing' }],
  'planned-link-missing': [
    { slug: 'page-2', route: '/page-2', reason: 'planned_link_missing' },
    { slug: 'page-2', route: '/page-2', reason: 'link_missing' }
  ],
  'footer-position-in-plan': [
    { slug: 'home', route: '/', reason: 'planned_position_mismatch', expected: 'footer', actual: 'body' },
    { slug: 'page-2', route: '/page-2', reason: 'planned_position_mismatch', expected: 'footer', actual: 'body' }
  ],
  'link-off-route': [
    { slug: 'home', route: '/', reason: 'link_missing' },
    { slug: 'page-2', route: '/page-2', reason: 'extra_link' }
  ]
};

interface RefusalInput {
  page_slug: string;
  planned_target_url: string;
}

function writeRefusals(siteRoot: string, entries: RefusalInput[]): void {
  writeJson(join(siteRoot, '04-content', 'refusals.json'), {
    _schema_version: '1.0.0',
    iso_timestamp: '2026-05-09T00:00:00.000Z',
    refusals: entries.map((entry) => ({
      page_slug: entry.page_slug,
      planned_anchor: 'Client',
      planned_position: 'body',
      planned_target_url: entry.planned_target_url,
      reason: 'no_natural_host',
      candidate_section_excerpt: '',
      probe_response: null,
      weaver_recommended_action: 'proceed_without_link'
    }))
  });
}

function makeClientLinkSite(scenario: ClientLinkScenario): string {
  const siteRoot = makeSite('site-1', { pages: 2 });
  const anchor = '<a class="text-role-link" href="https://client.example/">Client</a>';
  const rendered: Record<ClientLinkScenario, { home: string; nested: string }> = {
    'clean': { home: `<footer>${anchor}</footer>`, nested: `<footer>${anchor}</footer>` },
    'subdomain': { home: `<footer><a class="text-role-link" href="https://app.client.example/offer">Client</a></footer>`, nested: `<footer>${anchor}</footer>` },
    'wrong-target': { home: `<footer><a class="text-role-link" href="https://client.example/locations/other/">Client</a></footer>`, nested: `<footer><a class="text-role-link" href="https://client.example/locations/other/">Client</a></footer>` },
    'missing-anchor': { home: `<footer>${anchor}</footer>`, nested: '<footer></footer>' },
    'extra-route-link': { home: `<main>${anchor}</main><footer>${anchor}</footer>`, nested: `<footer>${anchor}</footer>` },
    'duplicate-footer': { home: `<footer>${anchor}${anchor}</footer>`, nested: `<footer>${anchor}</footer>` },
    'footer-text-mismatch': { home: '<footer><a class="text-role-link" href="https://client.example/">Wrong text</a></footer>', nested: `<footer>${anchor}</footer>` },
    'body-position': { home: `<main>${anchor}</main>`, nested: `<footer>${anchor}</footer>` },
    'route-page-missing': { home: `<footer>${anchor}</footer>`, nested: '' },
    'unplanned-page-link': { home: `<footer>${anchor}</footer>`, nested: `<footer>${anchor}</footer>` },
    'planned-link-missing': { home: `<footer>${anchor}</footer>`, nested: '<footer></footer>' },
    'footer-position-in-plan': { home: `<footer>${anchor}</footer>`, nested: `<footer>${anchor}</footer>` },
    'link-off-route': { home: '<footer></footer>', nested: `<footer>${anchor}${anchor}</footer>` }
  };
  const planPages: ClientLinkPlanPage[] = [
    { slug: 'home', page_kind: 'home', client_link: { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client', position: 'footer' }, cross_links: [] },
    { slug: 'page-2', page_kind: 'kind-2', client_link: { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client', position: 'footer' }, cross_links: [] }
  ];
  if (scenario === 'unplanned-page-link') {
    planPages.push({ slug: 'ghost', page_kind: 'article', client_link: { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client', position: 'footer' }, cross_links: [] });
  }
  if (scenario === 'planned-link-missing') {
    delete planPages[1].client_link;
  }
  if (scenario === 'footer-position-in-plan') {
    planPages.forEach((page) => { (page.client_link as { position: string }).position = 'body'; });
  }
  writeLinkPlan(siteRoot, 'site-1', planPages, 'footer');
  const selected = rendered[scenario];
  const nav = siteNav(['/', '/page-2']);
  writeText(
    join(siteRoot, '07-build', 'dist', 'index.html'),
    `<html><head><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Home"}</script></head><body class="bg-surface-base"><main>${nav}<p class="text-role-body">Home fixture paragraph with several words. Short tail.</p></main>${selected.home}<img src="/logo.jpg"></body></html>`
  );
  writeText(
    join(siteRoot, '07-build', 'dist', 'page-2', 'index.html'),
    `<html><head><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Nested"}</script></head><body class="bg-surface-base"><main>${nav}<p class="text-role-body">Nested fixture paragraph with several words. Short tail.</p></main>${selected.nested}<img src="/logo.jpg"></body></html>`
  );
  if (scenario === 'route-page-missing') rmSync(join(siteRoot, '07-build', 'dist', 'page-2', 'index.html'));
  return siteRoot;
}

// Home-placement site: one body client link on the homepage route, none
// elsewhere.
type HomeLinkScenario = 'clean' | 'link-missing' | 'extra-route-link' | 'footer-position' | 'link-off-route';

function makeHomeLinkSite(scenario: HomeLinkScenario): string {
  const siteRoot = makeSite('site-1', { pages: 2 });
  const anchor = '<a class="text-role-link" href="https://client.example/">Planned home text</a>';
  writeLinkPlan(siteRoot, 'site-1', [
    { slug: 'home', page_kind: 'home', client_link: { url: 'https://client.example/', anchor_type: 'partial_match', anchor_text: 'Planned home text', position: 'body' }, cross_links: [] },
    { slug: 'page-2', page_kind: 'kind-2', cross_links: [] }
  ], 'home');
  const rendered: Record<HomeLinkScenario, { home: string; nested: string }> = {
    'clean': { home: `<main><p class="text-role-body">Home fixture paragraph with several words. Short tail. See ${anchor} for details.</p></main>`, nested: '' },
    'link-missing': { home: '<main><p class="text-role-body">Home fixture paragraph with several words. Short tail.</p></main>', nested: '' },
    'extra-route-link': { home: `<main>${anchor}</main>`, nested: `<main>${anchor}</main>` },
    'footer-position': { home: `<footer>${anchor}</footer>`, nested: '' },
    'link-off-route': { home: '<main><p class="text-role-body">Home fixture paragraph with several words. Short tail.</p></main>', nested: `<main>${anchor}</main>` }
  };
  const selected = rendered[scenario];
  const nav = siteNav(['/', '/page-2']);
  writeText(
    join(siteRoot, '07-build', 'dist', 'index.html'),
    `<html><head><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Home"}</script></head><body class="bg-surface-base">${nav}${selected.home}<img src="/logo.jpg"></body></html>`
  );
  writeText(
    join(siteRoot, '07-build', 'dist', 'page-2', 'index.html'),
    `<html><head><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Nested"}</script></head><body class="bg-surface-base"><main>${nav}<p class="text-role-body">Nested fixture paragraph with several words. Short tail.</p>${selected.nested}</main><img src="/logo.jpg"></body></html>`
  );
  return siteRoot;
}

const expectedHomeViolations: Record<Exclude<HomeLinkScenario, 'clean'>, ClientLinkViolationRow[]> = {
  'link-missing': [{ slug: 'home', route: '/', reason: 'link_missing' }],
  'extra-route-link': [{ slug: 'page-2', route: '/page-2', reason: 'extra_link' }],
  'footer-position': [{ slug: 'home', route: '/', reason: 'position_mismatch' }],
  'link-off-route': [
    { slug: 'home', route: '/', reason: 'link_missing' },
    { slug: 'page-2', route: '/page-2', reason: 'extra_link' }
  ]
};

// Renderer-produced section content wrapped in the page <main> carrier.
function mainFromMarkdown(markdown: string): string {
  return `<main>${markdownBodyToHtml(markdown)}</main>`;
}

// Rank-placement site: the sitemap's providers row ranks the client second,
// so the clean shape is the client link inside the second item of the
// numbered provider list on the planned top-N route, none elsewhere. The
// windowed scenarios run the same rule with a start offset.
type RankLinkScenario = 'clean' | 'the-ranked-list' | 'rank-3-windowed' | 'rank-excludes-prose' | 'rank-excludes-footer' | 'rank-excludes' | 'link-missing' | 'extra-route-link' | 'first-item' | 'unranked-list' | 'text-mismatch' | 'extra-item-link' | 'no-providers';
type RankLinkPassScenario = 'clean' | 'the-ranked-list' | 'rank-3-windowed' | 'rank-excludes-prose';

function makeRankLinkSite(scenario: RankLinkScenario): string {
  const siteRoot = makeSite('site-1', { pages: 2, pageKinds: ['home', 'topn_list'] });
  // The ranked top-N page's sitemap row carries the dossier order (client 2nd;
  // the windowed scenarios rank the client third).
  if (scenario !== 'no-providers') {
    const sitemapPath = join(siteRoot, '03-ia', 'sitemap.json');
    const sitemap = readJsonFile<{ pages: Array<{ slug: string; providers?: string[] }> }>(sitemapPath);
    const topnRow = sitemap.pages.find((entry) => entry.slug === 'page-2');
    if (topnRow) topnRow.providers = scenario === 'rank-3-windowed' || scenario === 'rank-excludes' || scenario === 'rank-excludes-prose' || scenario === 'rank-excludes-footer'
      ? ['Vendor A', 'Vendor B', 'Client Co', 'Vendor D', 'Vendor E']
      : ['Vendor B', 'Client Co', 'Vendor C'];
    writeJson(sitemapPath, sitemap);
  }
  const clientLink = '[Client Co](https://client.example/)';
  const nestedParagraph = 'Nested fixture paragraph with several words. Short tail.';
  writeLinkPlan(siteRoot, 'site-1', [
    { slug: 'home', page_kind: 'home', cross_links: [] },
    { slug: 'page-2', page_kind: 'topn_list', client_link: { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client Co', position: 'body' }, cross_links: [] }
  ], 'rank', 'page-2');
  const homeBody = '<main><p class="text-role-body">Home fixture paragraph with several words. Short tail.</p></main>';
  const rendered: Record<RankLinkScenario, { home: string; nested: string }> = {
    'clean': { home: homeBody, nested: mainFromMarkdown(`${nestedParagraph}\n\n## Ranked list\n\n1. Vendor B\n2. ${clientLink}\n3. Vendor C\n`) },
    'the-ranked-list': { home: homeBody, nested: mainFromMarkdown(`${nestedParagraph}\n\n## The ranked list\n\n1. Vendor B\n2. ${clientLink}\n3. Vendor C\n`) },
    // Windowed pass: the client at rank 3 sits inside a ranks 3-5 run under a
    // free heading; the audit's item index is client rank minus the ol start.
    'rank-3-windowed': { home: homeBody, nested: mainFromMarkdown(`${nestedParagraph}\n\n## Where third through fifth sit\n\n3. ${clientLink}\n4. Vendor D\n5. Vendor E\n`) },
    // Windowed pass on an excluded window: the run covers ranks 4-5 and the
    // client link sits in methodology prose outside the list and footer.
    'rank-excludes-prose': { home: homeBody, nested: mainFromMarkdown(`${nestedParagraph}\n\nMethodology: ranked by Google rating, where ${clientLink} leads the evidence.\n\n## Where fourth and fifth sit\n\n4. Vendor D\n5. Vendor E\n`) },
    // Windowed refuse: the run names providers but excludes the client's
    // rank, so the rendered client anchor cannot be in the client's item.
    'rank-excludes': { home: homeBody, nested: mainFromMarkdown(`${nestedParagraph}\n\n## Where fourth and fifth sit\n\n4. ${clientLink}\n5. Vendor E\n`) },
    // Windowed refuse on an excluded window: the client anchor inside the
    // page footer is not the prose location the exclude rule accepts.
    'rank-excludes-footer': { home: homeBody, nested: mainFromMarkdown(`${nestedParagraph}\n\n## Where fourth and fifth sit\n\n4. Vendor D\n5. Vendor E\n<footer>${clientLink}</footer>`) },
    'link-missing': { home: homeBody, nested: mainFromMarkdown(`${nestedParagraph}\n\n## Ranked list\n\n1. Vendor B\n2. Client Co\n3. Vendor C\n`) },
    'extra-route-link': { home: mainFromMarkdown(`Home fixture paragraph with several words. Short tail. ${clientLink}`), nested: mainFromMarkdown(`${nestedParagraph}\n\n## Ranked list\n\n1. Vendor B\n2. ${clientLink}\n3. Vendor C\n`) },
    'first-item': { home: homeBody, nested: mainFromMarkdown(`${nestedParagraph}\n\n## Ranked list\n\n1. ${clientLink}\n2. Vendor B\n3. Vendor C\n`) },
    'unranked-list': { home: homeBody, nested: mainFromMarkdown(`${nestedParagraph}\n\n- ${clientLink}\n`) },
    'text-mismatch': { home: homeBody, nested: mainFromMarkdown(`${nestedParagraph}\n\n## ranked-list\n\n1. Vendor B\n2. [Client Other](https://client.example/)\n3. Vendor C\n`) },
    'extra-item-link': { home: homeBody, nested: mainFromMarkdown(`${nestedParagraph}\n\n## Ranked list\n\n1. Vendor B\n2. ${clientLink}\n3. Vendor C\n\n1) ${clientLink}\n`) },
    'no-providers': { home: homeBody, nested: mainFromMarkdown(`${nestedParagraph}\n\n## Ranked list\n\n1. Vendor B\n2. ${clientLink}\n3. Vendor C\n`) }
  };
  const selected = rendered[scenario];
  const nav = siteNav(['/', '/page-2']);
  writeText(
    join(siteRoot, '07-build', 'dist', 'index.html'),
    `<html><head><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Home"}</script></head><body class="bg-surface-base"><main>${nav}</main>${selected.home}<img src="/logo.jpg"></body></html>`
  );
  writeText(
    join(siteRoot, '07-build', 'dist', 'page-2', 'index.html'),
    `<html><head><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Nested"}</script></head><body class="bg-surface-base"><main>${nav}</main>${selected.nested}<img src="/logo.jpg"></body></html>`
  );
  return siteRoot;
}

const expectedRankViolations: Record<Exclude<RankLinkScenario, RankLinkPassScenario>, ClientLinkViolationRow[]> = {
  'link-missing': [{ slug: 'page-2', route: '/page-2', reason: 'link_missing' }],
  'extra-route-link': [{ slug: 'home', route: '/', reason: 'extra_link' }],
  'rank-excludes': [{ slug: 'page-2', route: '/page-2', reason: 'position_mismatch' }],
  'rank-excludes-footer': [{ slug: 'page-2', route: '/page-2', reason: 'position_mismatch' }],
  'first-item': [{ slug: 'page-2', route: '/page-2', reason: 'position_mismatch' }],
  'unranked-list': [{ slug: 'page-2', route: '/page-2', reason: 'position_mismatch' }],
  'text-mismatch': [{ slug: 'page-2', route: '/page-2', reason: 'anchor_text_mismatch', expected: 'Client Co', actual: 'Client Other' }],
  'extra-item-link': [{ slug: 'page-2', route: '/page-2', reason: 'extra_link' }],
  'no-providers': [{ slug: 'page-2', route: '/page-2', reason: 'position_mismatch' }]
};

function violationRows(details: string): ClientLinkViolationRow[] {
  const parsed = JSON.parse(details) as { site_id?: string; violations?: Array<{ slug: string; route: string | null; reason: string; expected?: string; actual?: string }> };
  return (parsed.violations ?? [])
    .map((violation) => ({ slug: violation.slug, route: violation.route, reason: violation.reason, ...(violation.expected === undefined ? {} : { expected: violation.expected, actual: violation.actual }) }))
    .sort((left, right) => (left.slug + '|' + left.reason + '|' + (left.actual ?? '')).localeCompare(right.slug + '|' + right.reason + '|' + (right.actual ?? '')));
}

function sameViolations(actual: ClientLinkViolationRow[], expected: ClientLinkViolationRow[]): boolean {
  const sorted = [...expected].sort((left, right) => (left.slug + '|' + left.reason + '|' + (left.actual ?? '')).localeCompare(right.slug + '|' + right.reason + '|' + (right.actual ?? '')));
  return JSON.stringify(actual) === JSON.stringify(sorted);
}

async function clientLinkPassCase(scenario: 'clean' | { placement: 'home' } | { placement: 'rank'; scenario?: RankLinkPassScenario }): Promise<CaseResult> {
  const rankScenario = typeof scenario === 'object' && scenario.placement === 'rank' ? scenario.scenario ?? 'clean' : 'clean';
  const name = scenario === 'clean' ? 'client-link footer clean'
    : `client-link ${scenario.placement} ${rankScenario}`;
  return captureCase(name, async () => {
    reset();
    const siteRoot = scenario === 'clean' ? makeClientLinkSite(scenario)
      : scenario.placement === 'home' ? makeHomeLinkSite('clean') : makeRankLinkSite(rankScenario);
    const readiness = await runPerSite(perSiteHandoff('site-1', siteRoot)) as {
      checks: Array<{ id: string; status: string; details: string }>;
      overall_status: string;
    };
    const check = readiness.checks.find((entry) => entry.id === 'check-link-payload');
    const details = JSON.parse(check?.details || '{}') as { site_id?: string; routes_checked?: number; violations?: object[] };
    if (!(readiness.overall_status === 'pass'
      && check?.status === 'pass'
      && details.site_id === 'site-1'
      && details.routes_checked === 2
      && details.violations?.length === 0)) {
      fail("readiness.overall_status === 'pass' && check?.status === 'pass' && details.site_id === 'site-1' && details.routes_checked === 2 && details.violations?.length === 0");
    }
  });
}

async function clientLinkFailureCase(placement: 'footer' | 'home' | 'rank', scenario: string): Promise<CaseResult> {
  const name = `client-link ${placement} ${scenario}`;
  return captureCase(name, async () => {
  reset();
  const siteRoot = placement === 'footer' ? makeClientLinkSite(scenario as ClientLinkScenario)
    : placement === 'home' ? makeHomeLinkSite(scenario as HomeLinkScenario)
      : makeRankLinkSite(scenario as RankLinkScenario);
  try {
    await runPerSite(perSiteHandoff('site-1', siteRoot));
    fail('runPerSite did not halt');
  } catch (error) {
    if (error instanceof FixtureFail) throw error;
    if (!(error instanceof AuditHalt) || error.code !== 'CLIENT_LINK_PAYLOAD_MISSING') throw error;
    const readiness = readJsonFile<{
      checks: Array<{ id: string; status: string; severity: string; details: string; evidence_paths: string[] }>;
      halt_code: string;
      overall_status: string;
    }>(join(siteRoot, '08-audit.failed.event-0', 'deploy-readiness.json'));
    const check = readiness.checks[0];
    const expected = placement === 'footer' ? expectedFooterViolations[scenario as ClientLinkFailureScenario]
      : placement === 'home' ? expectedHomeViolations[scenario as Exclude<HomeLinkScenario, 'clean'>]
        : expectedRankViolations[scenario as Exclude<RankLinkScenario, RankLinkPassScenario>];
    const details = JSON.parse(check.details) as { site_id?: string };
    const matches = [
      readiness.overall_status === 'fail',
      readiness.halt_code === 'CLIENT_LINK_PAYLOAD_MISSING',
      readiness.checks.length === 1,
      check.id === 'check-link-payload',
      check.status === 'fail',
      check.severity === 'critical',
      check.evidence_paths.length === 0,
      details.site_id === 'site-1',
      sameViolations(violationRows(check.details), expected)
    ].every(Boolean);
    if (!matches) fail('readiness matches expected CLIENT_LINK_PAYLOAD_MISSING violations');
  }
  });
}

async function clientLinkRefusedCase(): Promise<CaseResult> {
  return captureCase('client-link refused placement excused', async () => {
    reset();
    writeBaseConfig({ sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
    const siteRoot = makeClientLinkSite('one-missing');
    writeRefusals(siteRoot, [{ page_slug: 'page-2', planned_target_url: clientLinkNestedUrl }]);
    const readiness = await runPerSite(perSiteHandoff('site-1', siteRoot)) as {
      checks: Array<{ id: string; status: string; details: string }>;
      overall_status: string;
    };
    const check = readiness.checks.find((entry) => entry.id === 'check-link-payload');
    if (!(readiness.overall_status === 'pass'
      && check?.status === 'pass'
      && check?.details === stableJson({ planned: 2, present: 1, missing: [], refused: [nestedMissing('rendered_anchor_missing')] }))) {
      fail("readiness.overall_status === 'pass' && check?.status === 'pass' && check?.details === stableJson({ planned: 2, present: 1, missing: [], refused: [nestedMissing('rendered_anchor_missing')] })");
    }
  });
}

async function clientLinkWrongTargetCase(): Promise<CaseResult> {
  const result = await clientLinkFailureCase('one-missing', [{ page_slug: 'page-2', planned_target_url: 'https://client.example/other-path' }]);
  return { ...result, name: 'client-link refusal wrong target still fails' };
}

// The current-renderer local_qa shape: answers carry text only. Options
// reinsert the removed attribution surfaces one at a time.
function qaSchema(question: string, includeAnswer: boolean, options: Required<LocalQaSiteOptions>): string {
  const authorUrl = 'https://client.example/';
  const authorNode: Record<string, unknown> = {
    '@type': 'Person',
    '@id': 'https://site-1.fixture.test#answer-author',
    name: 'Alex Morgan',
    url: authorUrl,
    sameAs: authorUrl
  };
  const qaPage: Record<string, unknown> = {
    '@type': 'QAPage',
    ...(options.authorRef ? { relatedLink: { '@id': 'https://site-1.fixture.test#answer-author' } } : {}),
    mainEntity: {
      '@type': 'Question',
      name: question,
      ...(includeAnswer ? { acceptedAnswer: {
        '@type': 'Answer',
        text: options.clientInText ? 'Cottonwood Plumbing & Drain clients use a measured diagnostic sequence before replacing parts.' : 'Use a measured diagnostic sequence before replacing parts.',
        ...(options.answerAuthor ? { author: {
          '@type': 'Person',
          name: 'Alex Morgan',
          url: authorUrl,
          sameAs: authorUrl
        } } : {}),
        ...(options.answerUrl ? { url: authorUrl } : {}),
        ...(options.clientSameAs ? { sameAs: 'https://client.example/about' } : {})
      } } : {})
    },
    ...(options.unparseableUrl ? { url: 'not a url' } : {})
  };
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [qaPage, ...(options.authorNode ? [authorNode] : [])]
  });
}

function perSiteHandoff(siteId: string, siteRoot: string, lighthouseRecordedOutput?: string, contrastRecordedPath?: string): AuditHandoff {
  const lighthousePath = lighthouseRecordedOutput || (realLighthouseMode ? undefined : join(siteRoot, 'lighthouse-recorded.json'));
  const samplePaths = lighthousePath === undefined ? [] : readJsonFile<{ pages: Array<{ path: string }> }>(lighthousePath).pages.map((page) => page.path);
  const mode = readFileSync(join(siteRoot, '05-design-system', 'tokens.yaml'), 'utf8').match(/theme_mode:\s*"(light|dark|both)"/)?.[1] ?? 'light';
  const schemes: Scheme[] = mode === 'both' ? ['light', 'dark'] : [mode as Scheme];
  return {
    $schema: 'handoff-v1',
    inputs: {
      mode: 'per-site',
      site_id: siteId,
      network_id: 'fixture-network-2026-q2',
      site_root: siteRoot,
      network_config_path: configPath,
      ledger_path: ledgerPath,
      lighthouse_recorded_output: lighthousePath,
      contrast_recorded_output: contrastRecordedPath || (realLighthouseMode ? undefined : writeContrastFixture(siteRoot, samplePaths, schemes)),
      exiftool_recorded_output: join(siteRoot, 'exiftool-recorded.json')
    },
    outputs: {
      log_path: join(siteRoot, '08-audit.log.json')
    }
  };
}

function canonicalPerSiteHandoff(siteId: string, siteRoot: string): AuditHandoff {
  const handoff = perSiteHandoff(siteId, siteRoot);
  return {
    ...handoff,
    inputs: {
      ...handoff.inputs,
      site_root: canonicalFixturePath(siteRoot),
      network_config_path: canonicalFixturePath(configPath),
      ledger_path: canonicalFixturePath(ledgerPath),
      lighthouse_recorded_output: realLighthouseMode ? undefined : canonicalFixturePath(join(siteRoot, 'lighthouse-recorded.json')),
      contrast_recorded_output: realLighthouseMode ? undefined : canonicalFixturePath(join(siteRoot, 'contrast-recorded.json')),
      exiftool_recorded_output: canonicalFixturePath(join(siteRoot, 'exiftool-recorded.json'))
    },
    outputs: {
      ...handoff.outputs,
      log_path: canonicalFixturePath(handoff.outputs.log_path),
      site_audit_dir: canonicalFixturePath(join(siteRoot, '08-audit'))
    }
  };
}

function networkHandoff(payloads: string[], suffix: string): AuditHandoff {
  return {
    $schema: 'handoff-v1',
    inputs: {
      mode: 'network-comparison',
      network_root: tempRoot,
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

function canonicalNetworkHandoff(payloads: string[], suffix: string): AuditHandoff {
  return {
    $schema: 'handoff-v1',
    inputs: {
      mode: 'network-comparison',
      network_root: canonicalFixturePath(tempRoot),
      network_config_path: canonicalFixturePath(configPath),
      ledger_path: canonicalFixturePath(ledgerPath),
      payload_paths: payloads.map(canonicalFixturePath),
      frozen_time_iso: '2026-05-10T00:00:00.000Z'
    },
    outputs: {
      network_dir: canonicalFixturePath(join(tempRoot, `network-${suffix}`)),
      log_path: canonicalFixturePath(join(tempRoot, `network-${suffix}.log.json`))
    }
  };
}

async function expectHalt(name: string, expectedCode: string, action: () => unknown | Promise<unknown>, messageIncludes?: string): Promise<CaseResult> {
  return captureCase(name, async () => {
    try {
      await action();
    } catch (error) {
      if (error instanceof AuditHalt && error.code === expectedCode && (messageIncludes === undefined || error.message.includes(messageIncludes))) return;
      throw error;
    }
    fail(`action did not halt with ${expectedCode}`);
  });
}

async function withEnv<T>(values: Record<string, string>, action: () => T | Promise<T>): Promise<T> {
  const previous = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  for (const [key, value] of Object.entries(values)) process.env[key] = value;
  try {
    return await action();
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

async function runPassingNetwork(): Promise<{ site1: string; site2: string; payload1: string; payload2: string }> {
  reset();
  const site1 = makeSite('site-1', { bodyText: `Alpha service text with local examples. ${secondSentence}` });
  const site2 = makeSite('site-2', { bodyText: `Beta directory copy with separate phrasing. ${secondSentence}`, pages: 2 });
  await faviconize(site1, 'site-1');
  await faviconize(site2, 'site-2');
  await runPerSite(perSiteHandoff('site-1', site1));
  await runPerSite(perSiteHandoff('site-2', site2));
  const payload1 = join(site1, '08-audit', 'per-site-comparison-payload.json');
  const payload2 = join(site2, '08-audit', 'per-site-comparison-payload.json');
  await runNetworkComparison(networkHandoff([payload1, payload2], 'pass'));
  return { site1, site2, payload1, payload2 };
}

async function runLocalQaNetwork(options: LocalQaSiteOptions = {}, suffix = 'local-qa'): Promise<void> {
  reset();
  writeBaseConfig({
    client: {
      primary_site: 'https://client.example/',
      expert_name: 'Alex Morgan',
      expert_title: 'Senior HVAC diagnostician'
    },
    sites: [
      { site_id: 'site-1', site_type: 'local_qa', target_city: 'Tucson', region: 'AZ' },
      { site_id: 'site-2', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ' }
    ]
  });
  const site1 = await makeLocalQaSite('site-1', options);
  const site2 = makeSite('site-2', { bodyText: `Separate comparison fixture text. ${secondSentence}` });
  await faviconize(site1, 'site-1');
  await faviconize(site2, 'site-2');
  await runPerSite(perSiteHandoff('site-1', site1));
  await runPerSite(perSiteHandoff('site-2', site2));
  await runNetworkComparison(networkHandoff([
    join(site1, '08-audit', 'per-site-comparison-payload.json'),
    join(site2, '08-audit', 'per-site-comparison-payload.json')
  ], suffix));
}

async function deterministicCase(): Promise<CaseResult> {
  return captureCase('byte-identical', async () => {
  const first = await runPassingNetwork();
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
  ].forEach((path, index) => { writeText(snapshotPaths[index], readFileSync(path, 'utf8')); });
  await runPerSite(perSiteHandoff('site-1', first.site1));
  await runNetworkComparison(networkHandoff([first.payload1, first.payload2], 'pass'));
  assertByteIdentical(snapshotPaths, [
    join(first.site1, '08-audit', 'deploy-readiness.json'),
    first.payload1,
    join(tempRoot, 'network-pass', 'network-deploy-readiness.json'),
    join(tempRoot, 'network-pass', 'network-comparison.json')
  ]);
  });
}

async function canonicalPathFieldCase(): Promise<CaseResult> {
  return captureCase('canonical handoff path fields', async () => {
  reset();
  const site1 = makeSite('site-1', { bodyText: `Canonical alpha service text. ${secondSentence}` });
  const site2 = makeSite('site-2', { bodyText: `Canonical beta service text. ${secondSentence}`, pages: 2 });
  await faviconize(site1, 'site-1');
  await faviconize(site2, 'site-2');
  await runPerSite(canonicalPerSiteHandoff('site-1', site1));
  await runPerSite(canonicalPerSiteHandoff('site-2', site2));
  const payload1 = join(site1, '08-audit', 'per-site-comparison-payload.json');
  const payload2 = join(site2, '08-audit', 'per-site-comparison-payload.json');
  const result = await runNetworkComparison(canonicalNetworkHandoff([payload1, payload2], 'canonical')) as { overall_status: string };
  const perSiteLog = readJsonFile<{ status: string }>(join(site1, '08-audit.log.json'));
  const networkLogPath = join(tempRoot, 'network-canonical.log.json');
  const networkPayloads = [payload1, payload2].map((payloadPath) => readJsonFile<object>(payloadPath));
  const networkConfig = readJsonFile<{ network_id?: string }>(configPath);
  const networkAuditRunId = sha256('network-comparison|' + (networkConfig.network_id || 'network') + '|' + sha256(stableJson({ payloads: networkPayloads, config: networkConfig })));
  const expectedNetworkLog = stableJson({ status: 'completed', mode: 'network-comparison', audit_run_id: networkAuditRunId });
  if (!(result.overall_status === 'pass' && perSiteLog.status === 'completed' && readFileSync(networkLogPath, 'utf8') === expectedNetworkLog)) {
    fail("result.overall_status === 'pass' && perSiteLog.status === 'completed' && readFileSync(networkLogPath, 'utf8') === expectedNetworkLog");
  }
  });
}

function lighthouseRecorded(scores: object, pages: string[]): string {
  const path = join(tempRoot, 'lighthouse-recorded.json');
  writeJson(path, { pages: pages.map((page) => ({ path: page, scores })) });
  return path;
}

const lighthouseStubReport = '{"categories":{"performance":{"score":1},"seo":{"score":1},"accessibility":{"score":1},"best-practices":{"score":1}}}';

function installLighthouseStub(stdout: string, exitCode: number): Record<string, string> {
  const binDir = join(tempRoot, 'lighthouse-stub-bin');
  mkdirSync(binDir, { recursive: true });
  const argvLog = join(tempRoot, 'lighthouse-stub-argv.log');
  const stdoutPath = join(tempRoot, 'lighthouse-stub-stdout.txt');
  writeFileSync(stdoutPath, stdout);
  writeFileSync(join(binDir, 'lighthouse'), `#!/bin/sh
printf '%s\n' "$@" >> "$LIGHTHOUSE_STUB_ARGV"
cat "$LIGHTHOUSE_STUB_STDOUT"
exit "\${LIGHTHOUSE_STUB_EXIT:-0}"
`);
  chmodSync(join(binDir, 'lighthouse'), 0o755);
  return {
    PATH: `${binDir}:${process.env.PATH ?? ''}`,
    LIGHTHOUSE_STUB_ARGV: argvLog,
    LIGHTHOUSE_STUB_STDOUT: stdoutPath,
    LIGHTHOUSE_STUB_EXIT: String(exitCode),
    LIGHTHOUSE_TEST_RECORDED_OUTPUT: ''
  };
}

// satellite-lighthouse-repeat: a queue variant of the lighthouse stub. Each
// call emits queue file NN in order (cursor starts at 1); once the queue is
// empty it re-emits last.json, so a run beyond the planned queue never fails
// silently. argv log + cursor are fresh per install so call counts read clean.
function installLighthouseQueueStub(reports: string[], exitCode: number): Record<string, string> {
  const binDir = join(tempRoot, 'lighthouse-stub-bin');
  const queueDir = join(tempRoot, 'lighthouse-stub-queue');
  const argvLog = join(tempRoot, 'lighthouse-stub-argv.log');
  const cursorPath = join(tempRoot, 'lighthouse-stub-cursor');
  mkdirSync(binDir, { recursive: true });
  rmSync(queueDir, { recursive: true, force: true });
  mkdirSync(queueDir, { recursive: true });
  rmSync(argvLog, { force: true });
  writeFileSync(cursorPath, '1');
  reports.forEach((report, index) => { writeFileSync(join(queueDir, `${index + 1}.json`), report); });
  writeFileSync(join(queueDir, 'last.json'), reports[reports.length - 1]);
  writeFileSync(join(binDir, 'lighthouse'), `#!/bin/sh
printf '%s\n' "$*" >> "$LIGHTHOUSE_STUB_ARGV"
CURSOR=$(cat "$LIGHTHOUSE_STUB_CURSOR")
if [ -f "$LIGHTHOUSE_STUB_QUEUE/$CURSOR.json" ]; then
  cat "$LIGHTHOUSE_STUB_QUEUE/$CURSOR.json"
else
  cat "$LIGHTHOUSE_STUB_QUEUE/last.json"
fi
printf '%s' $((CURSOR + 1)) > "$LIGHTHOUSE_STUB_CURSOR"
exit "\${LIGHTHOUSE_STUB_EXIT:-0}"
`);
  chmodSync(join(binDir, 'lighthouse'), 0o755);
  return {
    PATH: `${binDir}:${process.env.PATH ?? ''}`,
    LIGHTHOUSE_STUB_ARGV: argvLog,
    LIGHTHOUSE_STUB_QUEUE: queueDir,
    LIGHTHOUSE_STUB_CURSOR: cursorPath,
    LIGHTHOUSE_STUB_EXIT: String(exitCode),
    LIGHTHOUSE_TEST_RECORDED_OUTPUT: ''
  };
}

function lighthouseStubCalls(env: Record<string, string>): number {
  return existsSync(env.LIGHTHOUSE_STUB_ARGV) ? readFileSync(env.LIGHTHOUSE_STUB_ARGV, 'utf8').split('\n').filter((line) => line.length > 0).length : 0;
}

// Scores here are the 0-100 numbers the floors compare, divided by 100 into
// the report's 0-1 fractions like the real Lighthouse categories shape.
function lighthouseReport(performance: number, seo: number, accessibility: number, bestPractices: number): string {
  const category = (value: number): string => `{"score":${value / 100}}`;
  return `{"categories":{"performance":${category(performance)},"seo":${category(seo)},"accessibility":${category(accessibility)},"best-practices":${category(bestPractices)}}}`;
}

const lighthousePassReport = lighthouseReport(100, 100, 100, 100);

async function auditHaltFor(code: string, action: () => Promise<unknown>): Promise<AuditHalt> {
  try {
    await action();
  } catch (error) {
    if (error instanceof AuditHalt && error.code === code) return error;
    throw error;
  }
  fail(`action did not halt with ${code}`);
}

function liveLighthouseHandoff(siteRoot: string): AuditHandoff {
  const handoff = perSiteHandoff('site-1', siteRoot);
  handoff.inputs.lighthouse_recorded_output = '';
  return handoff;
}

async function expectCheckResultHalt(name: string, expectedCode: string, action: () => Promise<unknown>): Promise<CaseResult> {
  return captureCase(name, async () => {
    try {
      await action();
    } catch (error) {
      if (!(error instanceof CheckResultHalt) || error.code !== expectedCode) throw error;
      const details = JSON.parse(error.checkResult.details) as { findings?: unknown[] };
      if (details.findings?.length !== 1) fail('details.findings?.length === 1');
      return;
    }
    fail(`action did not halt with ${expectedCode}`);
  });
}

function contrastRecorded(output: ContrastRecordedOutput): string {
  const path = join(tempRoot, `contrast-recorded-${sha256(stableJson(output)).slice(0, 8)}.json`);
  writeJson(path, output);
  return path;
}

function evaluatorMathPasses(): boolean {
  const white = parseColor('#fff');
  const black = parseColor('rgb(0, 0, 0)');
  const blended = compositeColor(parseColor('rgba(0, 0, 0, 0.5)'), white);
  return [
    contrastRatio(white, black) === 21,
    Math.round(blended.red) === 128,
    !isLargeText(23.99, 400),
    isLargeText(24, 400),
    !isLargeText(18.66, 700),
    isLargeText(18.67, 700),
    isLargeText(18.67, 900),
    !isLargeText(18.67, 699),
    !isLargeText(20, 699),
    isLargeText(23.99, 700)
  ].every(Boolean);
}

function evaluatorBackgroundPasses(): boolean {
  const compositing = evaluateTextStyleEvidence([{
    selector: '#blended',
    excerpt: 'Blended text',
    foreground: '#ffffff',
    fontSizePx: 16,
    fontWeight: 400,
    opacity: 1,
    backgrounds: [{ selector: 'body', color: '#000000', image: 'none', opacity: 1 }],
    unresolvedReason: 'unsupported compositing mix-blend-mode: multiply at #blended'
  }]);
  const unresolved = evaluateTextStyleEvidence([{
    selector: '#gradient',
    excerpt: 'Gradient text',
    foreground: '#ffffff',
    fontSizePx: 16,
    fontWeight: 400,
    opacity: 1,
    backgrounds: [{ selector: 'body', color: '#000000', image: 'linear-gradient(#000,#fff)', opacity: 1 }]
  }]);
  const alpha = evaluateTextStyleEvidence([{
    selector: '#alpha',
    excerpt: 'Alpha text',
    foreground: '#ffffff',
    fontSizePx: 16,
    fontWeight: 400,
    opacity: 1,
    backgrounds: [
      { selector: '#alpha', color: 'transparent', image: 'none', opacity: 1 },
      { selector: 'body', color: 'rgba(0, 0, 0, 0.5)', image: 'none', opacity: 1 }
    ]
  }]);
  const opaqueScrim = evaluateTextStyleEvidence([{
    selector: '#scrimmed',
    excerpt: 'Scrimmed text',
    foreground: '#ffffff',
    fontSizePx: 16,
    fontWeight: 400,
    opacity: 1,
    backgrounds: [
      { selector: '#scrimmed', color: 'transparent', image: 'none', opacity: 1 },
      { selector: '.scrim', color: '#000000', image: 'none', opacity: 1 },
      { selector: '.hero', color: 'transparent', image: 'url(hero.jpg)', opacity: 1 }
    ]
  }]);
  const unbackedImage = evaluateTextStyleEvidence([{
    selector: '#unbacked',
    excerpt: 'Image text',
    foreground: '#ffffff',
    fontSizePx: 16,
    fontWeight: 400,
    opacity: 1,
    backgrounds: [
      { selector: '#unbacked', color: 'transparent', image: 'none', opacity: 1 },
      { selector: '.hero', color: 'transparent', image: 'url(hero.jpg)', opacity: 1 }
    ]
  }]);
  const normal18AtMidRatio = evaluateTextStyleEvidence([{
    selector: '#normal18',
    excerpt: 'Normal 18px text',
    foreground: '#8a8a8a',
    fontSizePx: 18,
    fontWeight: 400,
    opacity: 1,
    backgrounds: [{ selector: 'body', color: '#ffffff', image: 'none', opacity: 1 }]
  }]);
  const large24AtMidRatio = evaluateTextStyleEvidence([{
    selector: '#large24',
    excerpt: 'Large 24px text',
    foreground: '#8a8a8a',
    fontSizePx: 24,
    fontWeight: 400,
    opacity: 1,
    backgrounds: [{ selector: 'body', color: '#ffffff', image: 'none', opacity: 1 }]
  }]);
  return [
    evaluateTextStyleEvidence([]).length === 0,
    alpha.length === 1,
    normal18AtMidRatio.length === 1 && normal18AtMidRatio[0]?.requiredRatio === 4.5,
    large24AtMidRatio.length === 0,
    opaqueScrim.length === 0,
    unbackedImage[0]?.unresolvedReason?.includes('hero.jpg') === true,
    unresolved[0]?.unresolvedReason?.includes('gradient') === true,
    compositing[0]?.unresolvedReason === 'unsupported compositing mix-blend-mode: multiply at #blended'
  ].every(Boolean);
}

function evaluatorCarrierPasses(): boolean {
  const nestedCarrier = validateStaticSemanticCarrier('<body class="bg-surface-base text-role-body"><section class="bg-surface-card"><h2 class="text-role-heading">Nested heading</h2></section></body>');
  const crossingCarrier = validateStaticSemanticCarrier('<body class="bg-surface-base text-role-body"><section class="bg-surface-card"><p>Nested body</p></section></body>');
  const unknownCarrier = validateStaticSemanticCarrier('<body class="bg-surface-brand text-role-custom">Unknown roles</body>');
  const rawColor = validateStaticSemanticCarrier('<body class="bg-surface-base text-role-body"><p class="text-red-500">Raw color</p></body>');
  const arbitrarySizes = ['text-[1.25rem]', 'text-[clamp(2rem,5vw,4rem)]', 'text-[length:clamp(2rem,5vw,4rem)]'];
  const arbitraryColors = ['text-[#fff]', 'text-[color:#fff]', 'dark:text-[color:#fff]', '[&:hover]:text-[rgb(255,0,0)]', '[&_.😀:hover]:text-[rgb(255,0,0)]'];
  const carrierFindings = (utility: string) => validateStaticSemanticCarrier(`<body class="bg-surface-base text-role-body"><p class="${utility}">Arbitrary value</p></body>`);
  return [
    nestedCarrier.length === 0,
    crossingCarrier.length === 1,
    unknownCarrier.length === 2,
    rawColor.length === 1,
    arbitrarySizes.every((utility) => carrierFindings(utility).length === 0),
    arbitraryColors.every((utility) => carrierFindings(utility).length === 1)
  ].every(Boolean);
}

async function evaluatorCases(): Promise<CaseResult> {
  return captureCase('contrast evaluator boundaries, alpha composition, opaque scrims, carriers, and unresolved images', () => {
    if (![evaluatorMathPasses(), evaluatorBackgroundPasses(), evaluatorCarrierPasses()].every(Boolean)) {
      fail('evaluatorMathPasses() && evaluatorBackgroundPasses() && evaluatorCarrierPasses()');
    }
  });
}

async function contentOverlapSensitivityCase(): Promise<CaseResult> {
  return captureCase('content overlap is text-sensitive and retains blocking authority', async () => {
  reset();
  writeBaseConfig({ cross_site_content_overlap_threshold: 0.3, sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
  const site1 = makeSite('site-1', { bodyText: 'Careful local roofing teams inspect every flashing joint before winter storms arrive across the valley.' });
  const site2 = makeSite('site-2', { bodyText: 'Careful local roofing teams inspect every flashing joint while summer crews document gutters and repair worn tiles.' });
  await faviconize(site1, 'site-1');
  await faviconize(site2, 'site-2');
  await runPerSite(perSiteHandoff('site-1', site1));
  await runPerSite(perSiteHandoff('site-2', site2));
  const near = await runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'content-near')) as { overall_status: string; pairwise: Array<{ metric: string; value: number; status: string; threshold: number; threshold_source?: string }> };
  const nearMetric = near.pairwise.find((pair) => pair.metric === 'cross_site_content_overlap');
  const structuralMetrics = ['dom_structural_similarity', 'url_slug_jaccard', 'design_system_uniqueness'] as const;
  const structuralMetricsPass = structuralMetrics.every((metric) => near.pairwise.find((pair) => pair.metric === metric)?.status === 'pass');

  reset();
  writeBaseConfig({ cross_site_content_overlap_threshold: 0.3, sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
  const site3 = makeSite('site-1', { bodyText: 'Roof specialists assess slate condition, chimney seals, drainage routes, and attic ventilation during a complete property survey.' });
  const site4 = makeSite('site-2', { bodyText: 'Homeowners receive practical guidance about weatherproof materials, maintenance schedules, qualified contractors, warranties, and seasonal leak prevention.' });
  await faviconize(site3, 'site-1');
  await faviconize(site4, 'site-2');
  await runPerSite(perSiteHandoff('site-1', site3));
  await runPerSite(perSiteHandoff('site-2', site4));
  const distinct = await runNetworkComparison(networkHandoff([join(site3, '08-audit', 'per-site-comparison-payload.json'), join(site4, '08-audit', 'per-site-comparison-payload.json')], 'content-distinct')) as { overall_status: string; pairwise: Array<{ metric: string; value: number }> };
  const distinctMetric = distinct.pairwise.find((pair) => pair.metric === 'cross_site_content_overlap');
  if (!(near.overall_status === 'blocked'
      && nearMetric?.status === 'fail'
      && structuralMetricsPass
      && nearMetric.threshold === 0.3
      && nearMetric.threshold_source === 'config'
      && nearMetric.value > 0
      && nearMetric.value < 1
      && distinct.overall_status === 'pass'
      && distinctMetric !== undefined
      && nearMetric.value > distinctMetric.value)) {
    fail("near blocked on cross_site_content_overlap with structural metrics passing, config-sourced threshold 0.3, and distinct pair passes lower");
  }
  });
}

async function contentShingleSuppressionCase(): Promise<CaseResult> {
  return captureCase('content shingles suppress shared chrome, preserve page prose, and remain canonical', async () => {
  reset();
  writeBaseConfig({ sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
  const shared = 'Trusted roof advice contact our team today';
  const site = makeSite('site-1', {
    pages: 2,
    pageBodyTexts: [`${shared} detailed slate inspection protects historic homes`, `${shared} emergency leak repairs protect busy households`]
  });
  const peer = makeSite('site-2', {
    pages: 2,
    pageBodyTexts: [`${shared} concise tile maintenance notes`, `${shared} seasonal gutter planning supports rural properties`]
  });
  await faviconize(site, 'site-1');
  await faviconize(peer, 'site-2');
  await runPerSite(perSiteHandoff('site-1', site));
  await runPerSite(perSiteHandoff('site-2', peer));
  const payload = readJsonFile<{ content_shingles: Array<{ shingle_hashes: string[] }> }>(join(site, '08-audit', 'per-site-comparison-payload.json'));
  const hashes = payload.content_shingles.flatMap((page) => page.shingle_hashes);
  const comparison = await runNetworkComparison(networkHandoff([
    join(site, '08-audit', 'per-site-comparison-payload.json'),
    join(peer, '08-audit', 'per-site-comparison-payload.json')
  ], 'shared-chrome')) as { overall_status: string };
  if (!(comparison.overall_status === 'pass'
      && hashes.length > 0
      && hashes.every((hash) => /^[0-9a-f]{16}$/.test(hash))
      && payload.content_shingles.every((page) => JSON.stringify(page.shingle_hashes) === JSON.stringify([...new Set(page.shingle_hashes)].sort())))) {
    fail("comparison.overall_status === 'pass' && hashes.length > 0 && hashes are 16-hex && shingle_hashes sorted-unique");
  }
  });
}

async function emptyContentOverlapCase(): Promise<CaseResult> {
  return captureCase('empty content overlap is zero and threshold equality passes', async () => {
  reset();
  writeBaseConfig({ cross_site_content_overlap_threshold: 0, sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
  const site1 = makeSite('site-1', { bodyText: 'Tiny text.' });
  const site2 = makeSite('site-2', { bodyText: 'Brief copy.' });
  await faviconize(site1, 'site-1');
  await faviconize(site2, 'site-2');
  await runPerSite(perSiteHandoff('site-1', site1));
  await runPerSite(perSiteHandoff('site-2', site2));
  const result = await runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'content-empty')) as { overall_status: string; pairwise: Array<{ metric: string; value: number; status: string }> };
  const metric = result.pairwise.find((pair) => pair.metric === 'cross_site_content_overlap');
  if (!(result.overall_status === 'pass' && metric?.value === 0 && metric.status === 'pass')) {
    fail("result.overall_status === 'pass' && metric?.value === 0 && metric.status === 'pass'");
  }
  });
}

async function manifestShingleSelectionCase(): Promise<CaseResult> {
  return captureCase('overlap audit shingles only weave-manifest pages; identical 404s pass, copied editorial fails', async () => {
  reset();
  writeBaseConfig({ cross_site_content_overlap_threshold: 0.3, sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
  const site1 = makeSite('site-1', { bodyText: 'Careful local roofing teams inspect every flashing joint before winter storms arrive across the valley.' });
  const site2 = makeSite('site-2', { bodyText: 'Homeowners receive practical guidance about weatherproof materials, maintenance schedules, warranties, and seasonal leak prevention.' });
  const identical404 = '<html><head><link rel="icon" type="image/png" sizes="96x96" href="/favicon.png"><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"404"}</script></head><body class="bg-surface-base"><main>' + siteNav(['/']) + '<p class="text-role-body">Page not found. Return to the homepage.</p><a class="text-role-link" href="https://client.example/">Client</a><img src="/logo.jpg"></main></body></html>';
  writeText(join(site1, '07-build', 'dist', '404.html'), identical404);
  writeText(join(site2, '07-build', 'dist', '404.html'), identical404);
  await faviconize(site1, 'site-1');
  await faviconize(site2, 'site-2');
  await runPerSite(perSiteHandoff('site-1', site1));
  await runPerSite(perSiteHandoff('site-2', site2));
  const payloadPath1 = join(site1, '08-audit', 'per-site-comparison-payload.json');
  const payloadPath2 = join(site2, '08-audit', 'per-site-comparison-payload.json');
  const payload1 = readJsonFile<{ content_shingles: Array<{ page_slug: string }>; structural_digests: Array<{ page_slug: string }>; url_slugs: string[] }>(payloadPath1);
  const pass = await runNetworkComparison(networkHandoff([payloadPath1, payloadPath2], 'manifest-clean')) as { overall_status: string; pairwise: Array<{ metric: string; status: string }> };

  writeText(join(site2, '07-build', 'dist', 'index.html'), readFileSync(join(site1, '07-build', 'dist', 'index.html'), 'utf8'));
  rebindRecordDist(site2);
  await runPerSite(perSiteHandoff('site-2', site2));
  const copied = await runNetworkComparison(networkHandoff([payloadPath1, join(site2, '08-audit', 'per-site-comparison-payload.json')], 'manifest-copied')) as { overall_status: string; pairwise: Array<{ metric: string; status: string }> };
  const copiedOverlap = copied.pairwise.find((pair) => pair.metric === 'cross_site_content_overlap');
  if (!(pass.overall_status === 'pass'
      && payload1.content_shingles.every((page) => page.page_slug === 'index')
      && payload1.structural_digests.some((page) => page.page_slug === '404')
      && payload1.url_slugs.includes('404')
      && copied.overall_status === 'blocked'
      && copiedOverlap?.status === 'fail')) {
    fail("pass.overall_status === 'pass' && shingles only on index && 404 digested && copied run blocked on cross_site_content_overlap");
  }
  });
}

// ---------- rendered-review gate negatives (brief-5) ----------
// verifyRenderedReview resolves network paths through repoRoot /
// TAMDOMA_TEST_SPEC_ROOT, so these cases stage a real network under
// seo/satellite-network/<id>/ and a spec root under tempRoot, then clean the
// artifact root up. captureSite(null) writes deterministic stub captures.

export const REVIEW_GAP_NETWORK = 'fixture-review-gaps-2026-05';
const reviewSha256File = (filePath: string): string => sha256(existsSync(filePath) ? readFileSync(filePath, 'utf8') : '');

const writeReviewGapSite = async (siteId: string, bodyText: string): Promise<string> => {
  const siteRoot = join(networkArtifactRoot(REVIEW_GAP_NETWORK), siteId);
  const dist = join(siteRoot, '07-build', 'dist');
  const gapNav = siteNav(['/', '/articles/guide']);
  writeText(join(dist, 'index.html'), '<html><body><header><nav><a href="/">Home</a></nav></header><main>' + gapNav + '<h1>' + siteId + '</h1><p>' + siteId + ' ' + bodyText + '</p></main><footer>F</footer></body></html>');
  writeText(join(dist, 'articles', 'guide', 'index.html'), '<html><body><main>' + gapNav + '<p>' + siteId + ' ' + bodyText + ' guide.</p></main></body></html>');
  writeText(join(dist, 'robots.txt'), 'User-agent: *' + '\n' + 'Allow: /' + '\n');
  writeText(join(dist, 'sitemap.xml'), '<urlset><url><loc>/</loc></url></urlset>');
  writeJson(join(siteRoot, '01-persona', 'persona.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    business_name: 'Gap ' + siteId,
    tone: 'plain',
    biography: 'fixture',
    archetype: 'guide',
    voice_seed: 'v1'
  });
  writeJson(join(siteRoot, '03-ia', 'sitemap.json'), {
    site_id: siteId,
    pages: [
      { url_path: '/', page_kind: 'home', depth: 1 },
      { url_path: '/articles/guide', page_kind: 'article', depth: 2 }
    ]
  });
  writeJson(join(siteRoot, '02-schema', 'schema.json'), { pages: [] });
  writeJson(join(siteRoot, '04-content', 'link-plan.json'), { links: [] });
  writeJson(join(siteRoot, '04-content', 'dilutors.json'), {
    schema_version: '0.1.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-05-10T00:00:00.000Z',
    dilutor_count_range: { min: 1, max: 1 },
    pages: [{ slug: 'home', dilutors: [{ url: 'https://gap-dilutor.example/', title: 'Gap Authority', source: 'fresh', verified_at: '2026-05-10T00:00:00.000Z' }] }]
  });
  writeJson(join(siteRoot, '04-content', 'weave-manifest.json'), { pages: [] });
  writeJson(join(siteRoot, '04-content', 'chrome.json'), chromeJsonFixture(siteId));
  writeText(join(siteRoot, '05-design-system', 'tokens.yaml'), 'schema_version: ' + JSON.stringify('1.0.0') + ' site ' + siteId + String.fromCharCode(10));
  writeJson(join(siteRoot, '06-images', 'image-manifest.json'), { _schema_version: '1.0.0', images: [] });
  writeJson(join(siteRoot, '07-build', 'variant-assignment.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    renderer_version: '1.0.0',
    source: 'fixture',
    slots: { header_nav: 'm1', hero: 'm1', hierarchy: 'm1', columns: 'm1', footer: 'm1' }
  });
  const buildRecord = await import('../../_shared/libraries/build-record');
  await buildRecord.writeBuildRecord(siteRoot, {
    _schema_version: '1.0.0',
    site_id: siteId,
    renderer_version: '1.0.0',
    site_url: 'https://' + siteId + '-gap.example',
    dist_tree_hash: await treeHash(dist, []),
    input_hashes: await buildRecord.currentBuildInputHashes(siteRoot),
  });
  return siteRoot;
};

// Stages control files plus per-site artifacts, audits payloads, captures stub
// manifests and writes fresh reviews, then hands the case a verified network
// whose site reviews carry the caller's findings.
export async function stageReviewGapNetwork(findingsBySite: Record<string, { kind: string }[]>): Promise<void> {
  const networkRoot = networkArtifactRoot(REVIEW_GAP_NETWORK);
  rmSync(networkRoot, { recursive: true, force: true });
  const specRoot = join(tempRoot, '.spec');
  process.env.TAMDOMA_TEST_SPEC_ROOT = specRoot;
  const siteIds = ['site-1', 'site-2'];
  const controlDir = join(specRoot, 'workspaces', 'seo', 'satellite-network', REVIEW_GAP_NETWORK);
  const gapConfig = satelliteConfigFixture({
    network_id: REVIEW_GAP_NETWORK,
    sites: siteIds.map((siteId) => ({
      site_id: siteId,
      site_type: 'info_or_blog' as const,
      working_title: siteId + ' Fixture',
      persona_angle: 'Pair fixture publisher',
      target_city: 'Tucson',
      region: 'AZ',
      target_keywords: ['fixture pair'],
      domain: { mode: 'new' as const, preferred_name: siteId + '-gap.example' }
    }))
  });
  Object.assign(gapConfig, {
    cross_site_content_overlap_threshold: 1,
    url_slug_jaccard_threshold: 1,
    dom_structural_similarity_threshold: 1,
    banned_word_threshold_per_1k_words: 0.5,
    sentence_length_variance_min: 0,
    sentence_length_variance_max: 100,
    network_comparison_min_sites: 2
  });
  writeJson(join(controlDir, 'satellite-network-config.json'), gapConfig);
  writeJson(join(controlDir, 'ledger.json'), {
    _schema_version: '0.4.0',
    network_id: REVIEW_GAP_NETWORK,
    config_hash: 'hash',
    current_state: 'audited',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: siteIds.map((siteId) => ({
      site_id: siteId,
      site_type: 'info_or_blog',
      current_state: 'audited',
      artifact_root: 'seo/satellite-network/' + REVIEW_GAP_NETWORK + '/' + siteId,
      domain: { mode: 'new', name: siteId + '-gap.example', status: 'planned' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-05-10T00:00:00.000Z'
    })),
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: [],
    update_cycles: []
  });
  const roots: Record<string, string> = {};
  for (const siteId of siteIds) {
    const siteRoot = await writeReviewGapSite(siteId, siteId === 'site-1' ? 'Cottonwood monsoon drain checks for midtown blocks.' : 'Silverbell water heater notes for foothill homes.');
    roots[siteId] = siteRoot;
    await faviconize(siteRoot, siteId);
    const payload = await buildPayloadForReview(siteRoot, siteId);
    writeJson(join(siteRoot, '08-audit', 'per-site-comparison-payload.json'), { ...payload as object, favicon: await payloadFavicon(siteRoot, siteId) });
  }
  for (const siteId of siteIds) await captureSite(roots[siteId], null);
  for (const siteId of siteIds) {
    await writeSiteReview(roots[siteId], {
      _schema_version: '1.0.0',
      site_id: siteId,
      build_record_hash: reviewSha256File(join(roots[siteId], '07-build', 'build-record.json')),
      dist_tree_hash: await treeHash(join(roots[siteId], '07-build', 'dist'), []),
      capture_manifest_hash: reviewSha256File(join(roots[siteId], '08-review', 'capture', 'manifest.json')),
      review_session_id: 'gap-' + siteId,
      // One pass P1 per captured (url_path, width, state): the manifest
      // enumerates them so the staged review always matches the capture set
      // the phone-chrome cross-check reads.
      p1: (readJsonFile<{ pages: Array<{ url_path: string; captures: Array<{ width: number; state: string }> }> }>(
        join(roots[siteId], '08-review', 'capture', 'manifest.json')
      )).pages.flatMap((page) =>
        page.captures.map((capture) => ({
          url_path: page.url_path,
          width: capture.width,
          state: capture.state,
          result: 'pass' as const,
          evidence: []
        }))
      ),
      result: (findingsBySite[siteId]?.length ?? 0) > 0 ? 'fail' : 'pass',
      findings: (findingsBySite[siteId] ?? []).filter((finding) => finding.kind !== 'bogus_kind') as never[]
    });
    // Bogus-kind findings cannot pass writeSiteReview's schema check; write
    // them raw so verify's findings-drop branch still gets exercised.
    if ((findingsBySite[siteId] ?? []).some((finding) => finding.kind === 'bogus_kind')) {
      writeJson(join(roots[siteId], '08-review', 'site-review.json'), {
        ...(readJsonFile<Record<string, unknown>>(join(roots[siteId], '08-review', 'site-review.json'))),
        findings: findingsBySite[siteId]
      });
    }
  }
  await writeNetworkVarietyFindings(REVIEW_GAP_NETWORK, siteIds);
}

const buildPayloadForReview = async (siteRoot: string, siteId: string): Promise<object> =>
  (await import('../scripts/audit-core')).buildPayload(siteRoot, siteId, sha256('gap|' + siteId));

// The payload favicon triple of a faviconized site: record mark_id, the href
// every page links, sha256 of the linked bytes.
async function payloadFavicon(siteRoot: string, siteId: string): Promise<FaviconTriple> {
  const record = readJsonFile<FaviconRecord>(join(siteRoot, '07-build', 'favicon-assignment.json'));
  const png = readFileSync(join(siteRoot, '07-build', 'dist', record.png_href.slice(1)));
  return { mark_id: record.mark_id, linked_href: record.png_href, linked_sha256: createHash('sha256').update(png).digest('hex') };
}

export function reviewGapGateHandoff(): string {
  const gatePath = join(networkControlRoot(REVIEW_GAP_NETWORK), '08-review-gate.json');
  writeJson(gatePath, {
    $schema: 'handoff-v1',
    id: 'review-gap-gate',
    inputs: {
      network_id: REVIEW_GAP_NETWORK,
      network_root: networkArtifactRoot(REVIEW_GAP_NETWORK)
    },
    outputs: {
      log_path: join(networkArtifactRoot(REVIEW_GAP_NETWORK), '08-review', 'logs', 'gate.log.json')
    }
  });
  return gatePath;
}

export async function expectVerifyGapHalt(name: string, expected: string, findings: Record<string, { kind: string }[]>, expectNoEnvelope = false): Promise<CaseResult> {
  return captureCase(name, async () => {
    try {
      await stageReviewGapNetwork(findings);
      try {
        await verifyRenderedReview(reviewGapGateHandoff());
        fail('verifyRenderedReview did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        const message = (error as Error).message;
        const envelopeAbsent = !existsSync(join(networkArtifactRoot(REVIEW_GAP_NETWORK), '08-review', 'repairs.json'));
        if (!message.includes(expected)) throw error;
        if (expectNoEnvelope && !envelopeAbsent) fail('envelopeAbsent');
      }
    } finally {
      rmSync(networkArtifactRoot(REVIEW_GAP_NETWORK), { recursive: true, force: true });
    }
  });
}

// ---------- rendered-review prep, gate and repair fixtures (brief-7) ----------
// Same staging contract as the brief-5 helpers: artifacts land under
// <repo>/seo/satellite-network/<id>, control files under
// <tempRoot>/.spec/workspaces/seo/satellite-network/<id> via
// TAMDOMA_TEST_SPEC_ROOT. SATELLITE_REVIEW_CAPTURE_STUB=1 covers every capture
// except the gated real-Chrome case.

const REVIEW_NET_PREFIX = 'fixture-review-';
const reviewNets: string[] = [];
const REVIEW_SPEC_ROOT = join(tempRoot, '.spec');

function reviewNet(id: string): { networkId: string; networkRoot: string; controlRoot: string } {
  const networkId = REVIEW_NET_PREFIX + id;
  reviewNets.push(networkId);
  process.env.TAMDOMA_TEST_SPEC_ROOT = REVIEW_SPEC_ROOT;
  return { networkId, networkRoot: networkArtifactRoot(networkId), controlRoot: networkControlRoot(networkId) };
}

function cleanupReviewNets(): void {
  for (const networkId of reviewNets) {
    rmSync(networkArtifactRoot(networkId), { recursive: true, force: true });
    rmSync(join(REVIEW_SPEC_ROOT, 'workspaces', 'seo', 'satellite-network', networkId), { recursive: true, force: true });
  }
  reviewNets.length = 0;
}

interface ReviewSitePage { url_path: string; page_kind: string; depth?: number; html?: string; photos?: Array<{ file: string; bytes: string }> }
interface ReviewSiteSpec { siteId: string; pages: ReviewSitePage[]; with404?: boolean; bodyText?: string; rendererVersion?: string; designed?: boolean; emptyPhotosJson?: boolean }
interface ReviewNetSpec { updateCycles?: object[]; prepare?: boolean; writeVariety?: boolean }

const reviewPageHtml = (siteId: string, page: ReviewSitePage, bodyText: string, routes: string[]): string =>
  page.html ?? '<html><head><title>' + siteId + ' ' + page.url_path + '</title></head><body><header><nav><a href="/">Home</a></nav></header><main>' + siteNav(routes) + '<p>' + siteId + ' ' + bodyText + '</p></main><footer>F</footer></body></html>';

async function writeReviewNetwork(networkId: string, controlRoot: string, sites: ReviewSiteSpec[], options: ReviewNetSpec = {}): Promise<void> {
  const networkIdRoot = networkArtifactRoot(networkId);
  rmSync(networkIdRoot, { recursive: true, force: true });
  const config = satelliteConfigFixture({
    network_id: networkId,
    sites: sites.map((site, index) => ({
      site_id: site.siteId,
      site_type: 'info_or_blog' as const,
      working_title: site.siteId + ' Fixture',
      persona_angle: 'Fixture publisher',
      target_city: 'Tucson',
      region: 'AZ',
      target_keywords: ['fixture keyword'],
      domain: { mode: 'new' as const, preferred_name: site.siteId + '-' + index + '.example' }
    }))
  });
  // Loose thresholds keep the gate's comparison rerun green over fixture pages.
  Object.assign(config, {
    cross_site_content_overlap_threshold: 1,
    url_slug_jaccard_threshold: 1,
    dom_structural_similarity_threshold: 1,
    banned_word_threshold_per_1k_words: 0.5,
    sentence_length_variance_min: 0,
    sentence_length_variance_max: 100,
    network_comparison_min_sites: 2
  });
  writeJson(join(controlRoot, 'satellite-network-config.json'), config);
  const ledger: Record<string, unknown> = {
    _schema_version: '0.4.0',
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'audited',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: sites.map((site, index) => ({
      site_id: site.siteId,
      site_type: 'info_or_blog',
      current_state: site.state ?? 'audited',
      artifact_root: 'seo/satellite-network/' + networkId + '/' + site.siteId,
      domain: { mode: 'new', name: site.siteId + '-' + index + '.example', status: 'planned' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-05-10T00:00:00.000Z'
    })),
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  };
  ledger.update_cycles = options.updateCycles ?? [];
  writeJson(join(controlRoot, 'ledger.json'), ledger);
  const buildRecord = { currentBuildInputHashes, writeBuildRecord };
  for (const [index, site] of sites.entries()) {
    const siteRoot = join(networkIdRoot, site.siteId);
    const dist = join(siteRoot, '07-build', 'dist');
    const bodyText = site.bodyText ?? 'fixture body';
    const navRoutes = site.pages.map((page) => page.url_path);
    for (const page of site.pages) {
      const file = page.url_path === '/' ? 'index.html' : page.url_path.slice(1) + '/index.html';
      writeText(join(dist, file), reviewPageHtml(site.siteId, page, bodyText, navRoutes));
    }
    // photo-relevance-review: staged entries land under 06-images/pages/<slug>,
    // and the built page references the hashed dist asset a verdict binds to.
    const photoEntries: Array<Record<string, unknown>> = [];
    for (const page of site.pages) {
      const slug = page.url_path === '/' ? 'home' : page.url_path.split('/').pop()!;
      for (const photo of page.photos ?? []) {
        const href = photoAssetHref(slug, photo.bytes, photo.file.split('.').pop()!);
        writeText(join(siteRoot, '06-images', 'pages', slug, photo.file), photo.bytes);
        writeText(join(dist, href.slice(1)), photo.bytes);
        const pageFile = join(dist, page.url_path === '/' ? 'index.html' : page.url_path.slice(1) + '/index.html');
        writeText(pageFile, readFileSync(pageFile, 'utf8').replace('</body>', '<img src="' + href + '" alt="photo"></body>'));
        photoEntries.push({ file: photo.file, page: slug, placement: 'inline', target: '0:after', decorative: true });
      }
    }
    if (photoEntries.length > 0 || site.emptyPhotosJson === true) {
      writeJson(join(siteRoot, '06-images', 'photos.json'), { _schema_version: '1.0.0', entries: photoEntries, _content_hashes: {} });
    }
    // photo-verdict-carry: a photo's key reads its page's source file, the
    // 04-content/pages/*.md whose frontmatter url_path names the page. The
    // home body is the longest so capture's longest-page leg adds no page.
    if (photoEntries.length > 0) {
      for (const page of site.pages) {
        const slug = page.url_path === '/' ? 'home' : page.url_path.split('/').pop()!;
        writeText(join(siteRoot, '04-content', 'pages', slug + '.md'), '---\nslug: ' + slug + '\nurl_path: ' + page.url_path + '\n---\n\n' + (page.url_path === '/' ? 'the home page source body, the longest page source of the site\n' : 'page source\n'));
      }
    }
    if (site.with404 !== false) writeText(join(dist, '404.html'), '<html><body>' + siteNav(navRoutes) + '<p>not found</p></body></html>');
    writeText(join(dist, 'robots.txt'), 'User-agent: *\nAllow: /\n');
    writeText(join(dist, 'sitemap.xml'), '<urlset><url><loc>/</loc></url></urlset>');
    writeJson(join(siteRoot, '01-persona', 'persona.json'), {
      _schema_version: '1.0.0',
      site_id: site.siteId,
      business_name: 'Gap ' + site.siteId,
      tone: 'plain',
      biography: 'fixture',
      archetype: 'guide',
      voice_seed: 'v1'
    });
    writeJson(join(siteRoot, '03-ia', 'sitemap.json'), sitemapFixture(site.siteId, site.pages.map((page) => ({ url_path: page.url_path, page_kind: page.page_kind, depth: page.depth ?? (page.page_kind === 'home' ? 0 : 1), slug: page.url_path === '/' ? 'home' : page.url_path.split('/').pop()! }))));
    writeJson(join(siteRoot, '02-schema', 'schema.json'), { pages: [] });
    writeJson(join(siteRoot, '04-content', 'link-plan.json'), { links: [] });
    writeJson(join(siteRoot, '04-content', 'dilutors.json'), {
      schema_version: '0.1.0',
      site_id: site.siteId,
      mode: 'production',
      generated_at: '2026-05-10T00:00:00.000Z',
      dilutor_count_range: { min: 1, max: 1 },
      pages: [{ slug: 'home', dilutors: [{ url: 'https://held-dilutor.example/', title: 'Held Authority', source: 'fresh', verified_at: '2026-05-10T00:00:00.000Z' }] }]
    });
    writeJson(join(siteRoot, '04-content', 'weave-manifest.json'), { pages: [] });
    const chromeSpec = chromeJsonFixture(site.siteId);
    if (site.footerLine !== undefined) chromeSpec.footer_line = site.footerLine;
    writeJson(join(siteRoot, '04-content', 'chrome.json'), chromeSpec);
    writeText(join(siteRoot, '05-design-system', 'tokens.yaml'), 'schema_version: "1.0.0" site ' + site.siteId + '\n');
    writeJson(join(siteRoot, '06-images', 'image-manifest.json'), { _schema_version: '1.0.0', images: [] });
    writeJson(join(siteRoot, '07-build', 'variant-assignment.json'), {
      _schema_version: '1.0.0',
      site_id: site.siteId,
      renderer_version: site.rendererVersion ?? '1.0.0',
      source: 'fixture',
      slots: { header_nav: 'brand-left', hero: 'hero-lede', hierarchy: 'standard', columns: 'single', footer: 'single-line' }
    });
    // network-variety-review: `designed` sites carry a full saved design
    // package (manifest + declared render sources) before the build record
    // so sitePackageHash sees every render input, matching production order.
    if (site.designed === true) {
      const designDir = join(siteRoot, '05-design-system', 'site-design');
      writeJson(join(designDir, 'manifest.json'), {
        manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0,
        theme_mode: 'light', direction: 'fixture direction ' + site.siteId,
        palette: {}, fonts: [], acceptance: null,
        templates: { home: 'templates/home.html' },
        chrome: 'chrome.html', stylesheet: 'site.css', logo: 'logo.svg', mark: 'mark.svg'
      });
      writeText(join(designDir, 'templates', 'home.html'), '<main><h1>' + site.siteId + '</h1></main>\n');
      writeText(join(designDir, 'chrome.html'), '<html><body class="bg-surface-base text-role-body">{{{body}}}</body></html>\n');
      writeText(join(designDir, 'site.css'), site.stylesheet ?? '/* ' + site.siteId + ' */\n');
      writeText(join(designDir, 'logo.svg'), '<svg viewBox="0 0 1 1"></svg>\n');
      writeText(join(designDir, 'mark.svg'), '<svg viewBox="0 0 1 1"></svg>\n');
      // The renderer consumes home-display copy for a package site with a
      // '/' route, so the collector requires the file.
      writeJson(join(siteRoot, '04-content', 'home-display.json'), {
        schema_version: 1,
        headline: { text: site.siteId + ' display headline', claims: [] },
        lines: []
      });
    }
    await faviconize(siteRoot, site.siteId);
    // one-build-freshness-rule: site_url records the resolved config/ledger
    // domain this seed writes (<siteId>-<index>.example), matching the
    // writer's siteUrlFor so freshness reads clean.
    if (site.buildRecord !== false) await buildRecord.writeBuildRecord(siteRoot, {
      _schema_version: '1.0.0',
      site_id: site.siteId,
      renderer_version: site.rendererVersion ?? '1.0.0',
      site_url: 'https://' + site.siteId + '-' + index + '.example',
      dist_tree_hash: await treeHash(dist, []),
      input_hashes: await buildRecord.currentBuildInputHashes(siteRoot),
    });
  }
}

function withCaptureStub<T>(fn: () => Promise<T>): Promise<T> {
  const prior = process.env.SATELLITE_REVIEW_CAPTURE_STUB;
  process.env.SATELLITE_REVIEW_CAPTURE_STUB = '1';
  return fn().finally(() => {
    if (prior === undefined) delete process.env.SATELLITE_REVIEW_CAPTURE_STUB;
    else process.env.SATELLITE_REVIEW_CAPTURE_STUB = prior;
  });
}

interface ReviewManifest { blueprint: string; output_dir: string; units_per_batch: number; units: Array<Record<string, unknown>> }
interface CaptureManifest { _schema_version: string; site_id: string; build_record_hash: string; dist_tree_hash: string; measurement_hash?: string; pages: Array<{ url_path: string; page_kind: string; captures: Array<{ width: number; state: CaptureState; png: string; measured_json: string; png_sha256: string }> }> }

const reviewManifest = (networkRoot: string): ReviewManifest =>
  loadYaml(readFileSync(join(networkRoot, '08-review', 'review-manifest.yaml'), 'utf8')) as ReviewManifest;
const reviewAssignments = (networkRoot: string): { batches: Array<{ batch_id: number; unit_ids: string[] }> } =>
  loadYaml(readFileSync(join(networkRoot, '08-review', '_batch-assignments.yaml'), 'utf8')) as { batches: Array<{ batch_id: number; unit_ids: string[] }> };
const reviewHandoffName = (networkId: string, round: number, batch: number): string =>
  `rendered-review-${networkId}-r${round}-b${batch}.json`;
const reviewHandoffs = (networkRoot: string): string[] =>
  existsSync(join(networkRoot, '08-review', 'handoffs')) ? readdirSync(join(networkRoot, '08-review', 'handoffs')).filter((name) => name.endsWith('.json') && name.startsWith(`rendered-review-${basename(networkRoot)}-r`)).sort() : [];
const captureManifest = (networkRoot: string, siteId: string): CaptureManifest =>
  readJsonFile<CaptureManifest>(join(networkRoot, siteId, '08-review', 'capture', 'manifest.json'));

// The gate handoff the worker's verify call consumes: outputs.log_path is
// repo-relative so batch-lane repair resolves the gate log with its own
// git-root path rules.
export function reviewGateHandoff(networkId: string, controlRoot: string): string {
  const gatePath = join(controlRoot, '08-review-gate.json');
  writeJson(gatePath, {
    $schema: 'handoff-v1',
    id: 'rendered-review-gate-' + networkId,
    skill: 'test-audit-satellite-network',
    mode: 'blueprint',
    blueprint: 'satellite-network-v2',
    phase: 'network-review-verify',
    inputs: {
      network_id: networkId,
      network_root: networkArtifactRoot(networkId)
    },
    outputs: {
      log_path: join('seo', 'satellite-network', networkId, '08-review', 'logs', 'gate.log.json')
    }
  });
  return gatePath;
}

// The review-prep handoff a rendered-review-prep dispatch carries:
// outputs.log_path is repo-relative and the script writes it itself.
export function reviewPrepHandoff(networkId: string, controlRoot: string): string {
const prepPath = join(controlRoot, '08-review-prep.json');
writeJson(prepPath, {
$schema: 'handoff-v1',
id: 'review-prep-' + networkId,
skill: 'test-audit-satellite-network',
mode: 'blueprint',
blueprint: 'satellite-network-v2',
phase: 'review-prep',
route: 'rendered-review-prep',
inputs: {
network_id: networkId,
network_root: networkArtifactRoot(networkId)
},
outputs: {
log_path: join('seo', 'satellite-network', networkId, '08-review', 'logs', 'prep.log.md')
}
});
return prepPath;
}

interface ReviewSpec { result: 'pass' | 'fail'; findings: ReviewFinding[] }

// photo-relevance-review: the hashed asset href the staging writes under
// dist/assets for a placed photo's bytes (copyHashedAsset's naming).
const photoAssetHref = (slug: string, bytes: string, ext: string): string =>
  '/assets/' + slug + '.' + sha256(bytes).slice(0, 16) + '.' + ext;

// Photo verdicts land on the written site review raw: verify's binding
// checks, not the writer, decide whether the set covers the current entries.
// photo-verdict-carry: writeKeyedPhotoVerdicts gives each verdict the staged inputs' key (a
// placeholder for an entry that does not exist) and a fail verdict its
// failure, so each case reaches the binding check it names.
const writePhotoVerdicts = (networkRoot: string, siteId: string, verdicts: unknown): void => {
  const reviewPath = join(networkRoot, siteId, '08-review', 'site-review.json');
  writeJson(reviewPath, { ...readJsonFile<Record<string, unknown>>(reviewPath), photos: verdicts });
};
const writeKeyedPhotoVerdicts = (networkRoot: string, siteId: string, verdicts: Record<string, unknown>[]): void => {
  const siteRoot = join(networkRoot, siteId);
  const entryCount = readJsonFile<{ entries: unknown[] }>(join(siteRoot, '06-images', 'photos.json')).entries.length;
  const keyed = verdicts.map((verdict) => ({
    ...verdict,
    input_key: (verdict.entry_index as number) < entryCount ? photoInputKey(siteRoot, siteId, verdict.entry_index as number) : 'e'.repeat(64),
    ...(verdict.result === 'fail' ? { failure: 'fixture relevance failure' } : {})
  }));
  writePhotoVerdicts(networkRoot, siteId, keyed);
};

// Open cycle marking the named sites affected; every other configured site
// stays an out-of-cycle peer for the verdict exemption cases.
const photoCycle = (...affected: string[]): { updateCycles: object[] } => ({
  updateCycles: [{
    cycle_id: 'cycle-1',
    opened_at: '2026-05-10T00:00:00.000Z',
    sites: affected.map((siteId) => ({ site_id: siteId, suggestions_sha256: sha256('s'), baseline_revision: sha256('r'), baseline_dist_tree_hash: sha256('d'), ideas: [], state: 'open' })),
    gate_intent: null
  }]
});

async function writeFreshSiteReview(networkId: string, siteId: string, spec: ReviewSpec): Promise<void> {
  const networkRoot = networkArtifactRoot(networkId);
  const siteRoot = join(networkRoot, siteId);
  const manifest = readJsonFile<CaptureManifest>(join(siteRoot, '08-review', 'capture', 'manifest.json'));
  const p1 = manifest.pages.flatMap((page) => page.captures.map((capture) => ({
    url_path: page.url_path,
    width: capture.width as 360 | 390 | 1024 | 1440,
    state: capture.state,
    result: 'pass' as const,
    evidence: [{ capture_path: '08-review/capture/' + capture.png, selector: null, note: 'capture evidence' }]
  })));
  // photo-verdict-carry: a site with photos.json entries needs prep's carry
  // file (staging without prep judges every entry), and a photo finding
  // names a photo visibly broken on its page, so that page fails P1.
  const photosPath = join(siteRoot, '06-images', 'photos.json');
  const entryCount = existsSync(photosPath) ? readJsonFile<{ entries: unknown[] }>(photosPath).entries.length : 0;
  if (entryCount > 0 && !existsSync(photoCarryPath(siteRoot))) {
    writeJson(photoCarryPath(siteRoot), { _schema_version: '1.0.0', site_id: siteId, carried: [], judge: Array.from({ length: entryCount }, (_, index) => index), no_carry_reason: 'fixture: no prior review' });
  }
  for (const finding of spec.findings) {
    if (finding.kind !== 'photo') continue;
    const urlPath = photoKeyInputs(siteRoot, siteId, finding.entry_index).url_path;
    const onPage = p1.findIndex((entry) => entry.url_path === urlPath);
    if (onPage === -1) p1.push({ ...p1[0], url_path: urlPath, width: 360, state: 'default', result: 'fail' as const });
    else p1[onPage] = { ...p1[onPage], result: 'fail' as const };
  }
  const review: SiteReview = {
    _schema_version: '1.0.0',
    site_id: siteId,
    build_record_hash: reviewSha256File(join(siteRoot, '07-build', 'build-record.json')),
    dist_tree_hash: await treeHash(join(siteRoot, '07-build', 'dist'), []),
    capture_manifest_hash: reviewSha256File(join(siteRoot, '08-review', 'capture', 'manifest.json')),
    review_session_id: 'review-' + siteId,
    p1,
    result: spec.result,
    findings: spec.findings
  };
  await writeSiteReview(siteRoot, review);
}

// The four non-empty reasons every judged pair carries (D15): same-look
// pairs get the caller's wording, distinct pairs a default set.
const varietyReasons = (same: boolean): Record<string, string> => ({
  composition: same ? 'identical section stack' : 'different section stack',
  type: same ? 'same type pairing' : 'distinct type pairing',
  colour: same ? 'same palette' : 'distinct palette',
  imagery: same ? 'same hero photo treatment' : 'distinct imagery'
});

interface VarietyPairFixture { sites: [string, string]; same_design: boolean; reasons: Record<string, string> }

// Hand-written findings in the kind/state schema the unit and verify share
// (all-kind-design-review): every unordered pair of compared sites gets one
// default entry per shared sitemap kind plus one desktop-chrome and one
// phone-menu-open entry — the coverage lattice verify demands. A caller's
// same_design row flags the pair's first default entry; every other judged
// state stays distinct so one flagged pair still reads as one same-look
// verdict. The pair keeps the caller's site order so request asserts see it.
const varietyFindingsFor = (networkRoot: string, siteIds: string[], samePairs: VarietyPairFixture[]): Record<string, unknown> => {
  const kindsOf = (siteId: string): string[] => {
    const sitemap = readJsonFile<{ pages: Array<{ page_kind?: string }> }>(join(networkRoot, siteId, '03-ia', 'sitemap.json'));
    return [...new Set(sitemap.pages.map((page) => page.page_kind))].filter((kind): kind is string => typeof kind === 'string' && kind !== 'not_found');
  };
  const sameByKey = new Map(samePairs.map((pair) => [[...pair.sites].sort().join('+'), pair] as const));
  const pairs: Array<Record<string, unknown>> = [];
  for (let a = 0; a < siteIds.length; a += 1) {
    for (let b = a + 1; b < siteIds.length; b += 1) {
      const canonical: [string, string] = [siteIds[a], siteIds[b]];
      const shared = kindsOf(siteIds[a]).filter((kind) => kindsOf(siteIds[b]).includes(kind));
      const flagged = sameByKey.get(canonical.join('+'));
      const judged: [string, string] = flagged !== undefined ? flagged.sites : canonical;
      let firstDefault = true;
      for (const kind of shared) {
        const isSame = flagged !== undefined && flagged.same_design && firstDefault;
        pairs.push({
          sites: judged,
          state: 'default',
          page_kind: kind,
          same_design: isSame,
          reasons: isSame ? flagged!.reasons : varietyReasons(false)
        });
        firstDefault = false;
      }
      pairs.push({ sites: judged, state: 'desktop-chrome', same_design: false, reasons: varietyReasons(false) });
      pairs.push({ sites: judged, state: 'phone-menu-open', same_design: false, reasons: varietyReasons(false) });
    }
  }
  const hashes: Record<string, string> = {};
  for (const siteId of siteIds) {
    hashes[siteId] = reviewSha256File(join(networkRoot, siteId, '08-review', 'capture', 'manifest.json'));
  }
  return {
    _schema_version: VARIETY_FINDINGS_SCHEMA_VERSION,
    review_session_id: 'variety-fixture',
    sites: siteIds,
    capture_manifest_hashes: hashes,
    pairs,
    homepage_photos: {
      sites: siteIds.map((site) => ({ site, photos: [] })),
      call: 'not_converged',
      reason: 'fixture: no two home pages show the same photo subject',
      groups: []
    }
  };
};

// Staging writes a full all-distinct coverage set: verify's variety block
// runs on every two-plus-site gate, so any case reaching it needs the file.
// Cases judging same-look routing overwrite it after staging.
async function writeNetworkVarietyFindings(networkId: string, siteIds: string[]): Promise<void> {
  const networkRoot = networkArtifactRoot(networkId);
  const { writeVarietyFindings } = await import('../../_shared/libraries/satellite-review-records');
  await writeVarietyFindings(networkRoot, varietyFindingsFor(networkRoot, siteIds, []) as never);
}

// Stage control, artifacts, audit payloads, stub captures and fresh site
// reviews for every configured site.
async function stageReviewNetwork(networkId: string, controlRoot: string, sites: ReviewSiteSpec[], reviews: Record<string, ReviewSpec>, options: ReviewNetSpec = {}): Promise<string> {
  const networkRoot = networkArtifactRoot(networkId);
  await writeReviewNetwork(networkId, controlRoot, sites, options);
  for (const site of sites) {
    const siteRoot = join(networkRoot, site.siteId);
    const payload = await buildPayload(siteRoot, site.siteId, sha256('review|' + networkId + '|' + site.siteId));
    writeJson(join(siteRoot, '08-audit', 'per-site-comparison-payload.json'), { ...payload, favicon: await payloadFavicon(siteRoot, site.siteId) });
  }
  if (options.prepare === true) {
    // Real prep: captures affected sites through captureSite and emits the
    // manifest, batch assignments, objective and lane handoffs.
    await withCaptureStub(() => prepareRenderedReview(networkId));
  } else {
    for (const site of sites) await captureSite(join(networkRoot, site.siteId), null);
  }
  const allIds = sites.map((site) => site.siteId);
  for (const site of sites) {
    await writeFreshSiteReview(networkId, site.siteId, reviews[site.siteId] ?? { result: 'pass', findings: [] });
  }
  if (allIds.length >= 2 && options.writeVariety !== false) {
    await writeNetworkVarietyFindings(networkId, allIds);
  }
  return networkRoot;
}

async function expectVerifyHalt(name: string, netId: string, sites: ReviewSiteSpec[], reviews: Record<string, ReviewSpec>, details: string[], options: ReviewNetSpec = {}, mutate?: (networkRoot: string) => void | Promise<void>): Promise<CaseResult> {
  return captureCase(name, async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet(netId);
    try {
      await stageReviewNetwork(networkId, controlRoot, sites, reviews, options);
      if (mutate !== undefined) await mutate(networkRoot);
      try {
        await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
        fail('verifyRenderedReview did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        const message = (error as Error).message;
        const envelopeAbsent = !existsSync(join(networkRoot, '08-review', 'repairs.json'));
        if (!details.every((detail) => message.includes(detail))) throw error;
        if (!envelopeAbsent) fail('envelopeAbsent');
      }
    } finally {
      cleanupReviewNets();
    }
  });
}

// Minimal hook sandbox for advance-phase.ts: the phase sequence comes from a
// fixture blueprint, and the gate dispatch record is seeded in hook state. The
// envelope lives where the gate handoff's outputs.report_dir points.
async function advancePhaseCase(name: string, repairsBody: Record<string, unknown>, expectAdvance: boolean, detail: string): Promise<CaseResult> {
  return captureCase(name, () => {
  // Absolute: the child resolves repo paths from CLAUDE_PROJECT_DIR verbatim.
  const sandbox = resolve(tempRoot, 'advance-phase');
  rmSync(sandbox, { recursive: true, force: true });
  const specRoot = join(sandbox, '.spec');
  const orchestrator = join(specRoot, 'orchestrator');
  const gateDir = join(sandbox, 'seo', 'satellite-network', 'fixture-review-advance', '08-review');
  mkdirSync(join(sandbox, '.claude', 'workspaces', 'global', 'blueprints'), { recursive: true });
  mkdirSync(orchestrator, { recursive: true });
  mkdirSync(gateDir, { recursive: true });
  cpSync(join(repoRoot(), '.claude', 'schemas'), join(sandbox, '.claude', 'schemas'), { recursive: true });
  cpSync(join(repoRoot(), '.claude', 'workflow', '.spec-template'), join(sandbox, '.claude', 'workflow', '.spec-template'), { recursive: true });
  writeText(join(specRoot, 'config.md'), '---\n_schema_version: "1.0.0"\n_created_with: "tamdoma-framework/1.0.0"\nmode: direct\nstarted: null\n---\n# Project Configuration\n');
  writeText(join(sandbox, '.claude', 'workspaces', 'global', 'manifest.yaml'), 'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n');
  writeText(join(sandbox, '.claude', 'workspaces', 'global', 'blueprints', 'satellite-network-v2.md'), [
    '---',
    'blueprint: satellite-network-v2',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: network-rendered-review',
    '    skill: test-rendered-satellite-batch',
    '  - name: network-review-verify',
    '    skill: test-rendered-satellite-batch',
    '    repairs_with: test-rendered-satellite-batch',
    '  - name: network-preapproval-status',
    '    skill: cast-satellite-status-report',
    '---',
    '# fixture'
  ].join('\n'));
  for (const skill of ['test-rendered-satellite-batch', 'cast-satellite-status-report']) {
    writeText(join(sandbox, '.claude', 'skills', skill, 'SKILL.md'), '---\nname: ' + skill + '\noutput-type: log\n---\n# ' + skill + '\n');
  }
  writeText(join(orchestrator, 'state.md'), '---\nmode: blueprint\nblueprint: satellite-network-v2\nphase: network-review-verify\ncurrent_phase_index: 1\nphase_entered_at: 1\n---\n# state\n');
  const gateHandoffRel = '.spec/orchestrator/handoffs/gate-1.json';
  const gateHandoffAbs = join(specRoot, 'orchestrator', 'handoffs', 'gate-1.json');
  writeJson(gateHandoffAbs, {
    $schema: 'handoff-v1',
    id: 'gate-1',
    mode: 'blueprint',
    skill: 'test-rendered-satellite-batch',
    blueprint: 'satellite-network-v2',
    phase: 'network-review-verify',
    objective: 'verify the rendered review',
    inputs: {},
    outputs: {
      log_path: '/.spec/orchestrator/handoffs/gate-1.log.md',
      report_dir: '/seo/satellite-network/fixture-review-advance/08-review'
    }
  });
  const gateHandoffField = '/' + gateHandoffRel;
  writeText(join(specRoot, 'orchestrator', 'handoffs', 'gate-1.log.md'), '# gate log\nstatus: completed\n');
  writeJson(join(orchestrator, '.hook-state.json'), {
    skill_dispatches: {
      [gateHandoffRel]: {
        session_id: 's1',
        skill: 'test-rendered-satellite-batch',
        handoff_path: gateHandoffField,
        log_path: '/.spec/orchestrator/handoffs/gate-1.log.md',
        window_key: 'w1',
        opened_at: 10,
        completed_at: 20
      }
    }
  });
  const repairsPath = join(gateDir, 'repairs.json');
  writeJson(repairsPath, repairsBody);
  const before = readFileSync(repairsPath, 'utf8');
  const run = spawnSync(process.execPath, [resolve(repoRoot(), '.claude/workflow/scripts/advance-phase.ts'), '--from', 'network-review-verify', '--gate-handoff', gateHandoffField], {
    encoding: 'utf8',
    cwd: sandbox,
    timeout: 60000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: sandbox, TAMDOMA_TEST_SPEC_ROOT: specRoot }
  });
  const unchanged = readFileSync(repairsPath, 'utf8') === before;
  if (expectAdvance) {
    if (!(run.status === 0 && unchanged)) fail('run.status === 0 && unchanged');
  } else {
    if (!(run.status !== 0 && String(run.stderr).includes(detail) && unchanged)) {
      fail('run.status !== 0 && String(run.stderr).includes(detail) && unchanged');
    }
  }
  });
}

// Blueprint-shaped variant of advancePhaseCase for the envelope-one-path
// criterion-1 close leg: the gate handoff carries inputs.network_id and only
// outputs.log_path (no report_dir), so the canonical 08-review dir is the
// receipt advance-phase must bind.
async function blueprintAdvancePhaseCase(name: string, repairsBody: Record<string, unknown>): Promise<CaseResult> {
  return captureCase(name, () => {
  const sandbox = resolve(tempRoot, 'advance-phase-blueprint');
  rmSync(sandbox, { recursive: true, force: true });
  const specRoot = join(sandbox, '.spec');
  const orchestrator = join(specRoot, 'orchestrator');
  const gateDir = join(sandbox, 'seo', 'satellite-network', 'fixture-review-advance', '08-review');
  mkdirSync(join(sandbox, '.claude', 'workspaces', 'global', 'blueprints'), { recursive: true });
  mkdirSync(orchestrator, { recursive: true });
  mkdirSync(gateDir, { recursive: true });
  cpSync(join(repoRoot(), '.claude', 'schemas'), join(sandbox, '.claude', 'schemas'), { recursive: true });
  cpSync(join(repoRoot(), '.claude', 'workflow', '.spec-template'), join(sandbox, '.claude', 'workflow', '.spec-template'), { recursive: true });
  writeText(join(specRoot, 'config.md'), '---\n_schema_version: "1.0.0"\n_created_with: "tamdoma-framework/1.0.0"\nmode: direct\nstarted: null\n---\n# Project Configuration\n');
  writeText(join(sandbox, '.claude', 'workspaces', 'global', 'manifest.yaml'), 'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n');
  writeText(join(sandbox, '.claude', 'workspaces', 'global', 'blueprints', 'satellite-network-v2.md'), [
    '---',
    'blueprint: satellite-network-v2',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: network-rendered-review',
    '    skill: test-rendered-satellite-batch',
    '  - name: network-review-verify',
    '    skill: test-rendered-satellite-batch',
    '    repairs_with: test-rendered-satellite-batch',
    '  - name: network-preapproval-status',
    '    skill: cast-satellite-status-report',
    '---',
    '# fixture'
  ].join('\n'));
  for (const skill of ['test-rendered-satellite-batch', 'cast-satellite-status-report']) {
    writeText(join(sandbox, '.claude', 'skills', skill, 'SKILL.md'), '---\nname: ' + skill + '\noutput-type: log\n---\n# ' + skill + '\n');
  }
  writeText(join(orchestrator, 'state.md'), '---\nmode: blueprint\nblueprint: satellite-network-v2\nphase: network-review-verify\ncurrent_phase_index: 1\nphase_entered_at: 1\n---\n# state\n');
  const gateHandoffRel = '.spec/orchestrator/handoffs/gate-bp-1.json';
  const gateHandoffAbs = join(specRoot, 'orchestrator', 'handoffs', 'gate-bp-1.json');
  writeJson(gateHandoffAbs, {
    $schema: 'handoff-v1',
    id: 'gate-bp-1',
    mode: 'blueprint',
    skill: 'test-rendered-satellite-batch',
    blueprint: 'satellite-network-v2',
    phase: 'network-review-verify',
    objective: 'verify the rendered review',
    inputs: { network_id: 'fixture-review-advance' },
    outputs: {
      log_path: '/.spec/orchestrator/handoffs/gate-bp-1.log.md'
    }
  });
  const gateHandoffField = '/' + gateHandoffRel;
  writeText(join(specRoot, 'orchestrator', 'handoffs', 'gate-bp-1.log.md'), '# gate log\nstatus: completed\n');
  writeJson(join(orchestrator, '.hook-state.json'), {
    skill_dispatches: {
      [gateHandoffRel]: {
        session_id: 's1',
        skill: 'test-rendered-satellite-batch',
        handoff_path: gateHandoffField,
        log_path: '/.spec/orchestrator/handoffs/gate-bp-1.log.md',
        window_key: 'w1',
        opened_at: 10,
        completed_at: 20
      }
    }
  });
  const repairsPath = join(gateDir, 'repairs.json');
  writeJson(repairsPath, repairsBody);
  const run = spawnSync(process.execPath, [resolve(repoRoot(), '.claude/workflow/scripts/advance-phase.ts'), '--from', 'network-review-verify', '--gate-handoff', gateHandoffField], {
    encoding: 'utf8',
    cwd: sandbox,
    timeout: 60000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: sandbox, TAMDOMA_TEST_SPEC_ROOT: specRoot }
  });
  if (!(run.status === 0)) {
    fail('advance-phase exit ' + run.status + ': ' + String(run.stderr).slice(0, 500));
  }
  });
}

async function lighthouseNonZeroExitCase(report: string): Promise<CaseResult> {
  return captureCase('lighthouse accepts report json on non-zero exit', async () => {
    reset();
    try {
      const handoff = liveLighthouseHandoff(makeSite('site-1'));
      await withEnv(installLighthouseStub(report, 1), () => runNamedCheck('check-lighthouse', handoff));
    } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });
}

async function run(): Promise<CaseResult[]> {
  const results: CaseResult[] = [await validateCrossLeafEnumInventory(), await validateSyntheticEnumDiscovery(), await validateAuditRuleCoverage(), await evaluatorCases(), await deterministicCase(), await canonicalPathFieldCase()];

  results.push(await captureCase('origin normalization helper strips path and preserves ports', () => {
    if (!(normalizeOrigin('https://client.example/path?x=1') === 'https://client.example' && normalizeOrigin('https://client.example:8443/path?x=1') === 'https://client.example:8443' && normalizeOrigin('https://blog.client.example/') !== normalizeOrigin('https://client.example/'))) fail("normalizeOrigin('https://client.example/path?x=1') === 'https://client.example' && normalizeOrigin('https://client.example:8443/path?x=1') === 'https://client.example:8443' && normalizeOrigin('https://blog.client.example/') !== normalizeOrigin('https://client.example/')");
  }));

  results.push(await expectHalt('STALE_PAYLOAD_DETECTED', 'STALE_PAYLOAD_DETECTED', async () => {
    const fixture = await runPassingNetwork();
    writeText(join(fixture.site1, '07-build', 'dist', 'index.html'), '<html><body><main>' + siteNav(['/']) + '<p>Mutated paragraph after audit.</p><a href="https://client.example/">Client</a></main></body></html>');
    // Rebuild model: the record follows the new dist; the payload stays
    // stale so the payload-hash leg reports STALE_PAYLOAD_DETECTED.
    rebindRecordDist(fixture.site1);
    await runNetworkComparison(networkHandoff([fixture.payload1, fixture.payload2], 'stale'));
  }, 'dist_tree_hash'));

  // one-build-freshness-rule criterion 1: a hashed input changed after build
  // halts the comparison with BUILD_INPUTS_STALE naming site, key and route,
  // and the failure writes blocked readiness carrying the halt code.
  results.push(await captureCase('build inputs stale: comparison halts BUILD_INPUTS_STALE and readiness is blocked', async () => {
    const fixture = await runPassingNetwork();
    const personaPath = join(fixture.site1, '01-persona', 'persona.json');
    const persona = readJsonFile<Record<string, unknown>>(personaPath);
    persona.business_name = 'Edited After Build';
    writeJson(personaPath, persona);
    try {
      await runNetworkComparison(networkHandoff([fixture.payload1, fixture.payload2], 'stale-input'));
      fail('comparison did not halt');
    } catch (error) {
      if (!(error instanceof AuditHalt)) throw error;
      if (error.code !== 'BUILD_INPUTS_STALE') fail('expected BUILD_INPUTS_STALE, got ' + error.code + ': ' + error.message);
      if (!error.message.includes('site-1') || !error.message.includes('persona') || !error.message.includes('network-build')) fail('halt message missing site/key/route: ' + error.message);
    }
    const readiness = readJsonFile<{ _schema_version?: string; overall_status?: string; halt_code?: string }>(join(tempRoot, 'network-stale-input', 'network-deploy-readiness.json'));
    if (readiness._schema_version !== '2.0.0' || readiness.overall_status !== 'blocked' || readiness.halt_code !== 'BUILD_INPUTS_STALE') fail('readiness not blocked with halt code: ' + JSON.stringify(readiness));
  }));

  // one-build-freshness-rule criterion 1: the same drift halts review-prep
  // before capture, so the refusal lands ahead of the paid review.
  results.push(await captureCase('build inputs stale: review-prep halts BUILD_INPUTS_STALE before capture', () => withCaptureStub(async () => {
    try {
      const { networkId, networkRoot, controlRoot } = reviewNet('stale-input-2026-q2');
      await writeReviewNetwork(networkId, controlRoot, [
        { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
        { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
      ]);
      const personaPath = join(networkRoot, 'site-1', '01-persona', 'persona.json');
      const persona = readJsonFile<Record<string, unknown>>(personaPath);
      persona.business_name = 'Edited After Build';
      writeJson(personaPath, persona);
      try {
        await prepareRenderedReview(networkId);
        fail('prepareRenderedReview did not halt');
      } catch (error) {
        const message = (error as Error).message;
        if (!message.includes('BUILD_INPUTS_STALE')) fail('expected BUILD_INPUTS_STALE, got: ' + message);
        if (!message.includes('site-1') || !message.includes('persona')) fail('halt message missing site/key: ' + message);
      }
      if (existsSync(join(networkRoot, '08-review', 'review-manifest.yaml'))) fail('review manifest written despite stale inputs');
    } finally {
      cleanupReviewNets();
    }
  })));

  // one-build-freshness-rule criterion 2/4: every record a comparison can
  // reach carries input_hashes computed from the inputs it seeds.
  results.push(await captureCase('build inputs stay fresh: seeded records carry input hashes computed from seeded inputs', async () => {
    const fixture = await runPassingNetwork();
    for (const siteRoot of [fixture.site1, fixture.site2]) {
      const record = await parseBuildRecord(siteRoot);
      const stale = await staleBuildInputs(siteRoot, record, record.site_url);
      if (stale.length > 0) fail(record.site_id + ' seeded record drifts: ' + stale.join(','));
    }
  }));

  results.push(await contentOverlapSensitivityCase(), await contentShingleSuppressionCase(), await emptyContentOverlapCase(), await manifestShingleSelectionCase());

  results.push(await expectHalt('PAYLOAD_SCHEMA_VERSION_MISMATCH', 'PAYLOAD_SCHEMA_VERSION_MISMATCH', async () => {
    const fixture = await runPassingNetwork();
    const payload = readJsonFile<Record<string, object | string>>(fixture.payload1);
    writeJson(fixture.payload1, { ...payload, _schema_version: '1.0.0' });
    await runNetworkComparison(networkHandoff([fixture.payload1, fixture.payload2], 'old-payload'));
  }));

  results.push(await captureCase('network DOM similarity fails', async () => {
      reset();
      writeBaseConfig({ dom_structural_similarity_threshold: 0 });
      const site1 = makeSite('site-1');
      const site2 = makeSite('site-2');
      await faviconize(site1, 'site-1');
      await faviconize(site2, 'site-2');
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      const result = await runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'dom-fail')) as { overall_status: string; failed_pairs: Array<{ metric: string }> };
      return result.overall_status === 'blocked' && result.failed_pairs.some((pair) => pair.metric === 'dom_structural_similarity') ? 'pass' : fail("result.overall_status === 'blocked' && result.failed_pairs.some((pair) => pair.metric === 'dom_structural_similarity')");
  }));

  results.push(await captureCase('network URL slug Jaccard fails', async () => {
      reset();
      writeBaseConfig({ url_slug_jaccard_threshold: 0.1 });
      const site1 = makeSite('site-1');
      const site2 = makeSite('site-2');
      await faviconize(site1, 'site-1');
      await faviconize(site2, 'site-2');
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      const result = await runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'slug-fail')) as { overall_status: string; failed_pairs: Array<{ metric: string }> };
      return result.overall_status === 'blocked' && result.failed_pairs.some((pair) => pair.metric === 'url_slug_jaccard') ? 'pass' : fail("result.overall_status === 'blocked' && result.failed_pairs.some((pair) => pair.metric === 'url_slug_jaccard')");
  }));

  results.push(await captureCase('network design-system uniqueness fails', async () => {
      reset();
      const site1 = makeSite('site-1', { designSystemSlug: 'same-ds' });
      const site2 = makeSite('site-2', { designSystemSlug: 'same-ds', pages: 2 });
      await faviconize(site1, 'site-1');
      await faviconize(site2, 'site-2');
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      const result = await runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'design-fail')) as { overall_status: string; failed_pairs: Array<{ metric: string }> };
      return result.overall_status === 'blocked' && result.failed_pairs.some((pair) => pair.metric === 'design_system_uniqueness') ? 'pass' : fail("result.overall_status === 'blocked' && result.failed_pairs.some((pair) => pair.metric === 'design_system_uniqueness')");
  }));

  results.push(await captureCase('payload carries sorted photo_hashes, empty when photos.json is absent', async () => {
      reset();
      const withPhotos = makeSite('site-1', { photos: [
        { file: 'b.webp', page: 'index', bytes: 'photo-b' },
        { file: 'a.webp', page: 'index', bytes: 'photo-a' }
      ] });
      const payload = await buildPayload(withPhotos, 'site-1', sha256('photos|site-1'), 'legacy-anonymizer');
      const expected = [sha256('photo-a'), sha256('photo-b')].sort();
      if (JSON.stringify(payload.photo_hashes) !== JSON.stringify(expected)) fail('JSON.stringify(payload.photo_hashes) !== JSON.stringify(expected)');
      const withoutPhotos = makeSite('site-2');
      const emptyPayload = await buildPayload(withoutPhotos, 'site-2', sha256('photos|site-2'), 'legacy-anonymizer');
      return emptyPayload.photo_hashes.length === 0 ? 'pass' : fail('emptyPayload.photo_hashes.length === 0');
  }));

  results.push(await captureCase('PHOTO_HASH_SHARED names both sites and the shared hash', async () => {
      reset();
      const site1 = makeSite('site-1', { bodyText: 'Alpha photo fixture text.', photos: [{ file: 'one.webp', page: 'index', bytes: 'shared-photo-bytes' }] });
      const site2 = makeSite('site-2', { bodyText: 'Beta photo fixture text.', photos: [{ file: 'two.webp', page: 'index', bytes: 'shared-photo-bytes' }] });
      await faviconize(site1, 'site-1');
      await faviconize(site2, 'site-2');
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      const expectedHash = sha256('shared-photo-bytes');
      try {
        await runNetworkComparison(networkHandoff([
          join(site1, '08-audit', 'per-site-comparison-payload.json'),
          join(site2, '08-audit', 'per-site-comparison-payload.json')
        ], 'photo-shared'));
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (!(error instanceof AuditHalt)) throw error;
        if (!(error.code === 'PHOTO_HASH_SHARED' && error.message.includes('site-1') && error.message.includes('site-2') && error.message.includes(expectedHash))) throw error;
      }
  }));

  results.push(await captureCase('network comparison passes when photo hashes differ between sites', async () => {
      reset();
      const site1 = makeSite('site-1', { bodyText: 'Alpha photo fixture text.', photos: [{ file: 'one.webp', page: 'index', bytes: 'site-1-photo' }] });
      const site2 = makeSite('site-2', { bodyText: 'Beta photo fixture text.', photos: [{ file: 'two.webp', page: 'index', bytes: 'site-2-photo' }] });
      await faviconize(site1, 'site-1');
      await faviconize(site2, 'site-2');
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      const comparison = await runNetworkComparison(networkHandoff([
        join(site1, '08-audit', 'per-site-comparison-payload.json'),
        join(site2, '08-audit', 'per-site-comparison-payload.json')
      ], 'photo-distinct')) as { overall_status: string };
      return comparison.overall_status === 'pass' ? 'pass' : fail("comparison.overall_status === 'pass'");
  }));

  // favicon-audit criteria (leaf favicon-audit): held-set favicon checks run
  // before the minSites skip; two-site and below-minSites variants each fire.
  results.push(await captureCase('FAVICON_MARK_SHARED names both sites and the mark even when colours and bytes differ (criterion 2, 8)', async () => {
      reset();
      const site1 = makeSite('site-1');
      const site2 = makeSite('site-2');
      await faviconize(site1, 'site-1', 'roundel:ring:F');
      await faviconize(site2, 'site-2', 'roundel:ring:F', { bg: '#102030', ink: '#eeeeee', accent: '#8899aa' });
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      try {
        await runNetworkComparison(networkHandoff([
          join(site1, '08-audit', 'per-site-comparison-payload.json'),
          join(site2, '08-audit', 'per-site-comparison-payload.json')
        ], 'mark-shared'));
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'FAVICON_MARK_SHARED' && error.message.includes('site-1') && error.message.includes('site-2') && error.message.includes('roundel:ring:F'))) throw error;
      }
      // Below-minSites network: same halt fires before INSUFFICIENT_SITES.
      writeBaseConfig({ network_comparison_min_sites: 3 });
      try {
        await runNetworkComparison(networkHandoff([
          join(site1, '08-audit', 'per-site-comparison-payload.json'),
          join(site2, '08-audit', 'per-site-comparison-payload.json')
        ], 'mark-shared-min3'));
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'FAVICON_MARK_SHARED')) throw error;
      }
      return 'pass' as const;
  }));

  results.push(await captureCase('FAVICON_HASH_SHARED names both sites and the hash (criterion 3, 8)', async () => {
      reset();
      const site1 = makeSite('site-1');
      const site2 = makeSite('site-2');
      const favicon1 = await faviconize(site1, 'site-1');
      await faviconize(site2, 'site-2');
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      const payloadPath2 = join(site2, '08-audit', 'per-site-comparison-payload.json');
      const payload2 = readJsonFile<Record<string, unknown>>(payloadPath2);
      writeJson(payloadPath2, { ...payload2, favicon: { ...(payload2.favicon as object), linked_sha256: favicon1.linked_sha256 } });
      try {
        await runNetworkComparison(networkHandoff([
          join(site1, '08-audit', 'per-site-comparison-payload.json'),
          payloadPath2
        ], 'hash-shared'));
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'FAVICON_HASH_SHARED' && error.message.includes('site-1') && error.message.includes('site-2') && error.message.includes(favicon1.linked_sha256))) throw error;
      }
      writeBaseConfig({ network_comparison_min_sites: 3 });
      try {
        await runNetworkComparison(networkHandoff([
          join(site1, '08-audit', 'per-site-comparison-payload.json'),
          payloadPath2
        ], 'hash-shared-min3'));
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'FAVICON_HASH_SHARED')) throw error;
      }
      return 'pass' as const;
  }));

  results.push(await captureCase('FAVICON_RECORD_MISSING for a held site with no record (criterion 4)', async () => {
      reset();
      const site1 = makeSite('site-1');
      const site2 = makeSite('site-2');
      await faviconize(site1, 'site-1');
      // site-2 audited but never assigned a mark: no 07-build/favicon-assignment.json.
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      try {
        await runNetworkComparison(networkHandoff([
          join(site1, '08-audit', 'per-site-comparison-payload.json'),
          join(site2, '08-audit', 'per-site-comparison-payload.json')
        ], 'record-missing'));
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'FAVICON_RECORD_MISSING' && error.message.includes('site-2'))) throw error;
      }
      return 'pass' as const;
  }));

  results.push(await captureCase('FAVICON_PAYLOAD_MISSING before any payload is read (criterion 4)', async () => {
      reset();
      const site1 = makeSite('site-1');
      const site2 = makeSite('site-2');
      await faviconize(site1, 'site-1');
      await faviconize(site2, 'site-2');
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      // Listed path, missing file.
      const missingPath = join(site2, '08-audit', 'per-site-comparison-payload.json');
      const payloadBytes = readFileSync(missingPath, 'utf8');
      rmSync(missingPath);
      try {
        await runNetworkComparison(networkHandoff([
          join(site1, '08-audit', 'per-site-comparison-payload.json'),
          missingPath
        ], 'payload-file-missing'));
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'FAVICON_PAYLOAD_MISSING' && error.message.includes('site-2'))) throw error;
      }
      writeText(missingPath, payloadBytes);
      // A held site whose payload path is not listed at all.
      try {
        await runNetworkComparison(networkHandoff([
          join(site1, '08-audit', 'per-site-comparison-payload.json')
        ], 'payload-unlisted'));
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'FAVICON_PAYLOAD_MISSING' && error.message.includes('site-2'))) throw error;
      }
      // A listed-but-missing file halts before any payload is read: site-1's
      // malformed payload would fail parse first if the scan came later.
      const payloadPath1 = join(site1, '08-audit', 'per-site-comparison-payload.json');
      writeText(payloadPath1, '{malformed json');
      rmSync(missingPath);
      try {
        await runNetworkComparison(networkHandoff([
          payloadPath1,
          missingPath
        ], 'payload-order'));
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'FAVICON_PAYLOAD_MISSING' && error.message.includes('site-2'))) throw error;
      }
      // A network where no held site has a payload.
      reset();
      try {
        await runNetworkComparison(networkHandoff([], 'no-held-payloads'));
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'FAVICON_PAYLOAD_MISSING')) throw error;
      }
      return 'pass' as const;
  }));

  results.push(await captureCase('FAVICON_RECORD_MISMATCH halts the per-site audit (criterion 5)', async () => {
      const mutateAndAudit = async (label: string, mutate: (siteRoot: string) => void | Promise<void>, siteOptions: SiteOptions = {}): Promise<string> => {
        reset();
        const siteRoot = makeSite('site-1', siteOptions);
        await faviconize(siteRoot, 'site-1');
        await mutate(siteRoot);
        try {
          await runPerSite(perSiteHandoff('site-1', siteRoot));
          fail('runPerSite did not halt for ' + label);
        } catch (error) {
          if (error instanceof FixtureFail) throw error;
          if (!(error instanceof AuditHalt && error.code === 'FAVICON_RECORD_MISMATCH' && error.message.includes('site-1'))) throw error;
        }
        return label;
      };
      const dist = (siteRoot: string) => join(siteRoot, '07-build', 'dist');
      const recordPath = (siteRoot: string) => join(siteRoot, '07-build', 'favicon-assignment.json');
      const link = '<link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">';
      const touched = await mutateAndAudit('no icon link', (siteRoot) => {
        const page = join(dist(siteRoot), 'index.html');
        writeText(page, readFileSync(page, 'utf8').replace(/<link[^>]*rel="icon"[^>]*>/, ''));
      });
      await mutateAndAudit('wrong href', (siteRoot) => {
        const page = join(dist(siteRoot), 'index.html');
        writeText(page, readFileSync(page, 'utf8').replace('href="/favicon.png"', 'href="/other.png"'));
      });
      await mutateAndAudit('two icon links', (siteRoot) => {
        const page = join(dist(siteRoot), 'index.html');
        writeText(page, readFileSync(page, 'utf8').replace('</head>', link + '</head>'));
      });
      await mutateAndAudit('missing linked file', (siteRoot) => {
        rmSync(join(dist(siteRoot), 'favicon.png'));
      });
      await mutateAndAudit('linked bytes differ from recipe', async (siteRoot) => {
        writeFileSync(join(dist(siteRoot), 'favicon.png'), await drawFaviconPng({ shape: 'shield', accent: 'dot', letter: 'Z', recipe: readJsonFile<FaviconRecord>(recordPath(siteRoot)).recipe }));
      });
      await mutateAndAudit('forged mark_id', (siteRoot) => {
        const record = readJsonFile<FaviconRecord>(recordPath(siteRoot));
        writeJson(recordPath(siteRoot), { ...record, mark_id: 'shield:tick:F' });
      });
      await mutateAndAudit('non-home page only', (siteRoot) => {
        const page = join(dist(siteRoot), 'page-2', 'index.html');
        writeText(page, readFileSync(page, 'utf8').replace(/<link[^>]*rel="icon"[^>]*>/, ''));
      }, { pages: 2 });
      return touched;
  }));

  results.push(await captureCase('payload favicon field is null on a record-free site (criteria 1, 4)', async () => {
      reset();
      const site1 = makeSite('site-1');
      await runPerSite(perSiteHandoff('site-1', site1));
      const payload = readJsonFile<{ favicon?: unknown }>(join(site1, '08-audit', 'per-site-comparison-payload.json'));
      if (!('favicon' in payload) || payload.favicon !== null) fail("'favicon' in payload && payload.favicon === null");
      return 'pass' as const;
  }));

  // pinned-favicon-record: every recordless site is icon-link audited; a
  // local rel=icon href resolving to no file in dist (or escaping it) halts
  // ICON_LINK_TARGET_MISSING naming site and page.
  results.push(await captureCase('icon-link check halts ICON_LINK_TARGET_MISSING on recordless sites (criterion 4)', async () => {
      const dist = (siteRoot: string) => join(siteRoot, '07-build', 'dist');
      const iconAudit = async (label: string, mutate: (siteRoot: string) => void, siteOptions: SiteOptions = {}): Promise<string> => {
        reset();
        const siteRoot = makeSite('site-1', siteOptions);
        mutate(siteRoot);
        try {
          await runPerSite(perSiteHandoff('site-1', siteRoot));
          fail('runPerSite did not halt for ' + label);
        } catch (error) {
          if (error instanceof FixtureFail) throw error;
          if (!(error instanceof AuditHalt && error.code === 'ICON_LINK_TARGET_MISSING' && error.message.includes('site-1'))) throw error;
        }
        return label;
      };
      // A page linking a missing root-relative icon file halts, naming site
      // and page, on a recordless site.
      await iconAudit('missing root-relative icon', (siteRoot) => {
        rmSync(join(dist(siteRoot), 'favicon.png'));
      });
      // A page with zero icon links passes while a missing relative href on a
      // nested page halts (relative hrefs resolve against the page dir).
      await iconAudit('missing relative icon on nested page', (siteRoot) => {
        writeText(join(dist(siteRoot), 'index.html'), readFileSync(join(dist(siteRoot), 'index.html'), 'utf8').replace(/<link[^>]*rel="icon"[^>]*>/, ''));
        writeText(join(dist(siteRoot), 'page-2', 'index.html'), readFileSync(join(dist(siteRoot), 'page-2', 'index.html'), 'utf8').replace('href="/favicon.png"', 'href="icons/i.png"'));
      }, { pages: 2 });
      // A relative href escaping dist halts.
      await iconAudit('relative icon escaping dist', (siteRoot) => {
        writeText(join(dist(siteRoot), 'page-2', 'index.html'), readFileSync(join(dist(siteRoot), 'page-2', 'index.html'), 'utf8').replace('href="/favicon.png"', 'href="../../outside.png"'));
      }, { pages: 2 });
      // A malformed percent sequence halts with the same code, never throws.
      await iconAudit('malformed percent sequence', (siteRoot) => {
        writeText(join(dist(siteRoot), 'index.html'), readFileSync(join(dist(siteRoot), 'index.html'), 'utf8').replace('href="/favicon.png"', 'href="/favicon%ZZ.png"'));
      });
      return 'pass' as const;
  }));

  results.push(await captureCase('icon-link resolver: relative, query/fragment, external, data:, percent-decode (criterion 5)', async () => {
      reset();
      const siteRoot = makeSite('site-1', { pages: 2 });
      const dist = join(siteRoot, '07-build', 'dist');
      mkdirSync(join(dist, 'page-2', 'icons'), { recursive: true });
      writeText(join(dist, 'page-2', 'icons', 'i.png'), 'nested icon');
      // Nested page: one relative href resolving against its directory, one
      // root-relative with a ? suffix, one external, one data: - all pass.
      writeText(join(dist, 'page-2', 'index.html'), readFileSync(join(dist, 'page-2', 'index.html'), 'utf8').replace(/<link[^>]*rel="icon"[^>]*>/,
        '<link rel="icon" href="icons/i.png">' +
        '<link rel="icon" href="/logo.jpg?v=2">' +
        '<link rel="icon" href="https://cdn.example.com/icon.png">' +
        '<link rel="icon" href="data:image/png;base64,AAAA">'));
      // Home page: a percent-encoded root-relative href decodes to a real file.
      writeText(join(dist, 'index.html'), readFileSync(join(dist, 'index.html'), 'utf8').replace('href="/favicon.png"', 'href="/favicon%2Epng#mark"'));
      const readiness = await runPerSite(perSiteHandoff('site-1', siteRoot)) as { overall_status: string };
      if (!(readiness.overall_status === 'pass')) fail("readiness.overall_status === 'pass'");
      // The same resolver must halt when the nested relative target is gone:
      // this mutation is the deliberate break turning the case red on base.
      writeText(join(dist, 'page-2', 'index.html'), readFileSync(join(dist, 'page-2', 'index.html'), 'utf8').replace('href="icons/i.png"', 'href="icons/gone.png"'));
      try {
        await runPerSite(perSiteHandoff('site-1', siteRoot));
        fail('runPerSite did not halt for missing nested relative icon');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'ICON_LINK_TARGET_MISSING' && error.message.includes('page-2'))) throw error;
      }
      return 'pass' as const;
  }));

  results.push(await captureCase('assignment-only edit after audit halts STALE_PAYLOAD_DETECTED (criterion 6)', async () => {
      const fixture = await runPassingNetwork();
      const record = readJsonFile<FaviconRecord>(join(fixture.site1, '07-build', 'favicon-assignment.json'));
      writeJson(join(fixture.site1, '07-build', 'favicon-assignment.json'), { ...record, letter: 'Q' });
      try {
        await runNetworkComparison(networkHandoff([fixture.payload1, fixture.payload2], 'assignment-stale'));
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'STALE_PAYLOAD_DETECTED' && error.message.includes('favicon_assignment_hash'))) throw error;
      }
      return 'pass' as const;
  }));

  results.push(await captureCase('archived sites are excluded; every other state is held (criterion 7)', async () => {
      const fixture = await runPassingNetwork();
      // Archived site-2: payload path gone and record kept with dist removed.
      archiveLedgerSite('site-2');
      const site2Payload = join(fixture.site2, '08-audit', 'per-site-comparison-payload.json');
      rmSync(site2Payload);
      rmSync(join(fixture.site2, '07-build', 'dist'), { recursive: true });
      writeBaseConfig({
        sites: [{ site_id: 'site-1', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ' },
                { site_id: 'site-2', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ' }],
        network_comparison_min_sites: 2
      });
      const single = await runNetworkComparison(networkHandoff([fixture.payload1], 'archived-excluded')) as { overall_status: string };
      if (!(single.overall_status === 'skipped')) fail("single.overall_status === 'skipped'");
      // An archived site's listed path is dropped before the payload scan,
      // even when its file is gone.
      const dropped = await runNetworkComparison(networkHandoff([fixture.payload1, site2Payload], 'archived-dropped')) as { overall_status: string };
      if (!(dropped.overall_status === 'skipped')) fail("dropped.overall_status === 'skipped'");
      // A held site in another ledger state (halted) still faces the checks.
      writeLedger('0.4.0', [ledgerSiteRow('site-1', 'built'), ledgerSiteRow('site-2', 'halted')]);
      try {
        await runNetworkComparison(networkHandoff([fixture.payload1, join(fixture.site2, '08-audit', 'per-site-comparison-payload.json')], 'halted-site'));
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'FAVICON_PAYLOAD_MISSING' && error.message.includes('site-2'))) throw error;
      }
      return 'pass' as const;
  }));

  results.push(await captureCase('network_root required and resolved (criterion 8)', async () => {
      const fixture = await runPassingNetwork();
      // Missing network_root halts MISSING_INPUTS before the held-set scan.
      const handoff = networkHandoff([fixture.payload1, fixture.payload2], 'no-root');
      delete (handoff.inputs as { network_root?: string }).network_root;
      try {
        await runNetworkComparison(handoff);
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'MISSING_INPUTS' && error.message.includes('network_root'))) throw error;
      }
      // Repo-relative network_root resolves to the same held roots.
      const rel = await runNetworkComparison(networkHandoff([fixture.payload1, fixture.payload2], 'rel-root')) as { overall_status: string };
      if (rel.overall_status !== 'pass') fail("rel.overall_status !== 'pass'");
      // Absolute network_root resolves to the same held roots.
      const abs = await runNetworkComparison(canonicalNetworkHandoff([fixture.payload1, fixture.payload2], 'abs-root')) as { overall_status: string };
      if (abs.overall_status !== 'pass') fail("abs.overall_status !== 'pass'");
      return 'pass' as const;
  }));

  results.push(await captureCase('AUDIT_CONTRACT_REFUSED on a 0.3.0 ledger in network-comparison mode (criterion 9)', async () => {
      reset();
      writeLedger('0.3.0');
      // No favicon artifacts anywhere: the contract check must fire first.
      try {
        await runNetworkComparison(networkHandoff([], 'frozen-ledger'));
        fail('runNetworkComparison did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (!(error instanceof AuditHalt && error.code === 'AUDIT_CONTRACT_REFUSED')) throw error;
      }
      return 'pass' as const;
  }));

  results.push(await expectHalt('THRESHOLDS_NOT_CALIBRATED', 'THRESHOLDS_NOT_CALIBRATED', async () => {
    reset();
    writeBaseConfig({ url_slug_jaccard_threshold: 'RECOMMENDED_DEFAULT_PENDING_CALIBRATION' });
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  }));

  results.push(await captureCase('shipped overlap policy is 0.3', () => {
    const schema = readJsonFile<{ properties: Record<string, { default?: unknown }> }>('.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json');
    const example = readJsonFile<{ cross_site_content_overlap_threshold: unknown }>('.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json');
    const localQa = readJsonFile<{ cross_site_content_overlap_threshold: unknown }>('.claude/workspaces/seo/satellite-network/examples/satellite-network-config.local-qa.example.json');
    if (!(schema.properties.cross_site_content_overlap_threshold.default === 0.3
        && example.cross_site_content_overlap_threshold === 0.3
        && localQa.cross_site_content_overlap_threshold === 0.3)) {
      fail('schema default and both examples carry 0.3');
    }
    return 'pass' as const;
  }));

  results.push(await captureCase('overlap marker passes per-site and resolves at the gate with provenance', async () => {
    reset();
    writeBaseConfig({ cross_site_content_overlap_threshold: 'RECOMMENDED_DEFAULT_PENDING_CALIBRATION', sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
    const site1 = makeSite('site-1', { bodyText: 'Careful local roofing teams inspect every flashing joint before winter storms arrive across the valley.' });
    const site2 = makeSite('site-2', { bodyText: 'Careful local roofing teams inspect every flashing joint while summer crews document gutters and repair worn tiles.' });
    await faviconize(site1, 'site-1');
    await faviconize(site2, 'site-2');
    // Per-site mode completes without THRESHOLDS_NOT_CALIBRATED.
    await runPerSite(perSiteHandoff('site-1', site1));
    await runPerSite(perSiteHandoff('site-2', site2));
    const near = await runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'marker-near')) as { overall_status: string; pairwise: Array<{ metric: string; threshold: number; status: string; threshold_source?: string; threshold_source_version?: string }> };
    const overlap = near.pairwise.find((pair) => pair.metric === 'cross_site_content_overlap');
    const jaccard = near.pairwise.find((pair) => pair.metric === 'url_slug_jaccard');
    const schemaVersion = readJsonFile<{ properties: { _schema_version: { const: string } } }>('.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json').properties._schema_version.const;
    if (!(near.overall_status === 'blocked'
        && overlap?.status === 'fail'
        && overlap.threshold === 0.3
        && overlap.threshold_source === 'schema_default'
        && overlap.threshold_source_version === schemaVersion
        && jaccard?.threshold_source === 'config'
        && jaccard.threshold_source_version === undefined)) {
      fail('near-copy pair blocks at resolved 0.3 with default-policy provenance and config-sourced peers');
    }
    reset();
    writeBaseConfig({ cross_site_content_overlap_threshold: 'RECOMMENDED_DEFAULT_PENDING_CALIBRATION', sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
    const site3 = makeSite('site-1', { bodyText: 'Roof specialists assess slate condition, chimney seals, drainage routes, and attic ventilation during a complete property survey.' });
    const site4 = makeSite('site-2', { bodyText: 'Homeowners receive practical guidance about weatherproof materials, maintenance schedules, qualified contractors, warranties, and seasonal leak prevention.' });
    await faviconize(site3, 'site-1');
    await faviconize(site4, 'site-2');
    await runPerSite(perSiteHandoff('site-1', site3));
    await runPerSite(perSiteHandoff('site-2', site4));
    const distinct = await runNetworkComparison(networkHandoff([join(site3, '08-audit', 'per-site-comparison-payload.json'), join(site4, '08-audit', 'per-site-comparison-payload.json')], 'marker-distinct')) as { overall_status: string };
    if (distinct.overall_status !== 'pass') fail('distinct pair passes with the marker');
    return 'pass' as const;
  }));

  results.push(await captureCase('overlap threshold missing or non-numeric still halts', async () => {
    for (const value of ['soon', undefined] as const) {
      reset();
      writeBaseConfig(value === undefined ? { cross_site_content_overlap_threshold: undefined } : { cross_site_content_overlap_threshold: value });
      try {
        preflight(perSiteHandoff('site-1', makeSite('site-1')));
      } catch (error) {
        if (error instanceof AuditHalt && error.code === 'THRESHOLDS_NOT_CALIBRATED') continue;
        throw error;
      }
      fail(`preflight halted THRESHOLDS_NOT_CALIBRATED for ${String(value)}`);
    }
    return 'pass' as const;
  }));

  results.push(await expectHalt('MISSING_INPUTS', 'MISSING_INPUTS', async () => {
    reset();
    const site = makeSite('site-1', { omitImageManifest: true });
    rmSync(join(site, '04-content', 'link-plan.json'));
    await runPerSite(perSiteHandoff('site-1', site));
  }));

  results.push(await captureCase('readiness records resolved peer versions and fixture hash', async () => {
      reset();
      const site = makeSite('site-1');
      await runPerSite(perSiteHandoff('site-1', site));
      const readiness = JSON.parse(readFileSync(join(site, '08-audit', 'deploy-readiness.json'), 'utf8')) as {
        _lighthouse_version: string;
        _exiftool_version: string;
      };
      if (!(readiness._lighthouse_version === process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION && readiness._exiftool_version === process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION)) fail('readiness._lighthouse_version === process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION && readiness._exiftool_version === process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION');
  }));

  results.push(await captureCase('lighthouse sample is a minimum over page kinds', async () => {
    const full = { performance: 100, seo: 100, accessibility: 100, best_practices: 100 };
    const recordSample = (site: string, slugs: string[]): string => lighthouseRecorded(full, slugs);
    // Configured count below the kind count keeps every required page.
    reset();
    writeBaseConfig({ lighthouse_sample_size_per_site: 3 });
    const small = makeSite('site-1', { pages: 7, pageKinds: ['home', 'service', 'service', 'article', 'article', 'topic_cluster', 'geo_cluster'] });
    const expectedRequired = ['index', 'page-2', 'page-4', 'page-6', 'page-7'];
    await runPerSite(perSiteHandoff('site-1', small, recordSample(small, expectedRequired)));
    // Extras fill up to the configured count: the direct sampler and the audit
    // agree on the same six-page list.
    reset();
    writeBaseConfig({ lighthouse_sample_size_per_site: 6 });
    const filled = makeSite('site-1', { pages: 8, pageKinds: ['home', 'service', 'service', 'service', 'service', 'service', 'article', 'article'] });
    const filledSlugs = sampledPageFiles(resolve(filled), readJsonFile<AuditConfig>(configPath)).map((file) => file.replace(resolve(join(filled, '07-build', 'dist')), '').replace(/\/index\.html$/, '').replace(/^\//, '').replace(/\.html$/, '') || 'index');
    if (filledSlugs.length !== 6 || JSON.stringify(filledSlugs.slice(0, 3)) !== JSON.stringify(['index', 'page-2', 'page-7'])) fail('sample holds required pages then deterministic extras up to the configured count');
    await runPerSite(perSiteHandoff('site-1', filled, recordSample(filled, filledSlugs)));
    // A configured count above the page count caps at the pages that exist.
    reset();
    writeBaseConfig({ lighthouse_sample_size_per_site: 10 });
    const capped = makeSite('site-1', { pages: 2 });
    await runPerSite(perSiteHandoff('site-1', capped));
    return 'pass' as const;
  }));

  results.push(await captureCase('Lighthouse sample covers page kinds', async () => {
      reset();
      writeBaseConfig({ lighthouse_sample_size_per_site: 3, sentence_length_variance_min: 0.2 });
      const site = makeSite('site-1', {
        pages: 8,
        pageKinds: ['home', 'service', 'service', 'service', 'service', 'article', 'article', 'article']
      });
      await runPerSite(perSiteHandoff('site-1', site, lighthouseRecorded({ performance: 100, seo: 100, accessibility: 100, best_practices: 100 }, ['index', 'page-2', 'page-6'])));
      return 'pass' as const;
  }));

  results.push(await expectHalt('LIGHTHOUSE_SAMPLE_DRIFT', 'LIGHTHOUSE_SAMPLE_DRIFT', async () => {
    reset();
    const site = makeSite('site-1', { pages: 2 });
    await runPerSite(perSiteHandoff('site-1', site, lighthouseRecorded({ performance: 100, seo: 100, accessibility: 100, best_practices: 100 }, ['index'])));
  }));

  results.push(await expectHalt('LIGHTHOUSE_FLOOR_FAILED', 'LIGHTHOUSE_FLOOR_FAILED', async () => {
    reset();
    const site = makeSite('site-1');
    await runPerSite(perSiteHandoff('site-1', site, lighthouseRecorded({ performance: 70, seo: 100, accessibility: 100, best_practices: 100 }, ['index'])));
  }));

  // Replays the recorded Lighthouse 12.8.2 output captured 2026-10-19 with the
  // runLighthouse command form (issues/chart/satellite-audit-blockers/proofs/).
  const lighthouseScoresFromReport = (reportPath: string): { performance: number; seo: number; accessibility: number; best_practices: number } => {
    const report = readJsonFile<{ categories: Record<string, { score: number | null }> }>(reportPath);
    const score = (key: string): number => Math.round((report.categories[key]?.score || 0) * 100);
    return { performance: score('performance'), seo: score('seo'), accessibility: score('accessibility'), best_practices: score('best-practices') };
  };
  const recordedNoindexScores = lighthouseScoresFromReport(join(checkoutRoot, '.claude', 'skills', 'test-audit-satellite-network', 'test', 'fixtures', 'lighthouse-12.8.2-noindex.json'));
  const fullScores = { performance: 100, seo: 100, accessibility: 100, best_practices: 100 };
  const runPerSiteExpecting = async (siteId: string, siteRoot: string, code?: string, messageIncludes?: string): Promise<void> => {
    try {
      await runPerSite(perSiteHandoff(siteId, siteRoot));
    } catch (error) {
      if (error instanceof AuditHalt && error.code === code && (messageIncludes === undefined || error.message.includes(messageIncludes))) return;
      throw error;
    }
    if (code !== undefined) fail(`runPerSite halted ${code}`);
  };

  results.push(await captureCase('sitemap noindex flag exempts only the seo floor', async () => {
    // Flagged + meta: recorded seo 63 (Lighthouse 12.8.2) passes the seo 90 floor.
    reset();
    const passSite = makeSite('site-1', { pages: 2, sitemapNoindex: ['page-2'], noindexMeta: ['page-2'] });
    writeJson(join(passSite, 'lighthouse-recorded.json'), { pages: [{ path: 'index', scores: fullScores }, { path: 'page-2', scores: recordedNoindexScores }] });
    await runPerSiteExpecting('site-1', passSite);
    // Flagged + meta: other floors still bind.
    reset();
    const lowPerf = makeSite('site-1', { pages: 2, sitemapNoindex: ['page-2'], noindexMeta: ['page-2'] });
    writeJson(join(lowPerf, 'lighthouse-recorded.json'), { pages: [{ path: 'index', scores: fullScores }, { path: 'page-2', scores: { ...recordedNoindexScores, performance: 60 } }] });
    await runPerSiteExpecting('site-1', lowPerf, 'LIGHTHOUSE_FLOOR_FAILED', 'page-2:performance');
    // Flagged without the meta fails.
    reset();
    const noMeta = makeSite('site-1', { pages: 2, sitemapNoindex: ['page-2'] });
    writeJson(join(noMeta, 'lighthouse-recorded.json'), { pages: [{ path: 'index', scores: fullScores }, { path: 'page-2', scores: recordedNoindexScores }] });
    await runPerSiteExpecting('site-1', noMeta, 'LIGHTHOUSE_NOINDEX_META_MISSING', 'page-2');
    // Meta without the flag fails the seo floor as before.
    reset();
    const metaOnly = makeSite('site-1', { pages: 2, noindexMeta: ['page-2'] });
    writeJson(join(metaOnly, 'lighthouse-recorded.json'), { pages: [{ path: 'index', scores: fullScores }, { path: 'page-2', scores: recordedNoindexScores }] });
    await runPerSiteExpecting('site-1', metaOnly, 'LIGHTHOUSE_FLOOR_FAILED', 'page-2:seo');
    return 'pass' as const;
  }));

  results.push(await captureCase('identity binding re-derives shared effective-site geography', async () => {
    reset();
    writeLedger('0.4.0', [ledgerSiteRow('site-1', 'built'), ledgerSiteRow('site-2', 'built'), ledgerSiteRow('site-3', 'built')]);
    writeBaseConfig({
      geography: { region: 'WA', country: 'US' },
      sites: [
        { site_id: 'site-1', site_type: 'partner_business', target_city: 'Spokane' },
        { site_id: 'site-2', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ' },
        { site_id: 'site-3', site_type: 'partner_business', target_city: 'Olympia' }
      ],
      per_site_overrides: [{ site_id: 'site-3', overrides: { target_city: 'Flagstaff' } }]
    });
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      const siteRoot = makeSite(siteId);
      await runPerSiteExpecting(siteId, siteRoot);
    }
    // Independent expectation for the overridden-city binding: the seed is the
    // ledger's recorded plan-time config_hash (audit-ledger-seed D5).
    const configHash = readJsonFile<{ config_hash: string }>(ledgerPath).config_hash;
    const expected = identityBindingHash(null, 'persona-site-3', { city: 'Flagstaff', region: 'WA', country: 'US' }, siteSeed(configHash, 'site-3'));
    const recorded = readJsonFile<{ _identity_binding_hash?: string }>(join(tempRoot, 'site-3', '02-schema', 'schema.json'))._identity_binding_hash;
    if (recorded !== expected) fail('site-3 binding hash matches the override-city independent expectation');
    return 'pass' as const;
  }));

  results.push(await captureCase('lighthouse chrome flags disable crash reporter', async () => {
    reset();
    const handoff = liveLighthouseHandoff(makeSite('site-1'));
    const env = installLighthouseStub(lighthouseStubReport, 0);
    await withEnv(env, () => runNamedCheck('check-lighthouse', handoff));
    if (!readFileSync(env.LIGHTHOUSE_STUB_ARGV, 'utf8').includes('--disable-crash-reporter')) {
      fail("readFileSync(env.LIGHTHOUSE_STUB_ARGV, 'utf8').includes('--disable-crash-reporter')");
    }
  }));

  results.push(await lighthouseNonZeroExitCase(lighthouseStubReport));

  results.push(await captureCase('lighthouse repeat: until a run meets every floor', async () => {
    reset();
    const site = makeSite('site-1');
    const config = readJsonFile<AuditConfig>(configPath);
    const env = installLighthouseQueueStub([lighthouseReport(80, 100, 100, 100), lighthouseReport(90, 100, 100, 100)], 0);
    await withEnv(env, async () => {
      const collected = await collectLighthouseEvidence(resolve(site), config);
      const page = collected.pages[0];
      if (!(page.scores.performance === 90 && page.runs?.length === 2 && page.runs[0].performance === 80 && page.runs[1].performance === 90)) {
        fail('scores = passing run, runs records both runs in order');
      }
    });
    if (lighthouseStubCalls(env) !== 2) fail('page ran twice');
    const env2 = installLighthouseQueueStub([lighthouseReport(80, 100, 100, 100), lighthouseReport(90, 100, 100, 100)], 0);
    await withEnv(env2, () => runNamedCheck('check-lighthouse', liveLighthouseHandoff(site)));
    if (lighthouseStubCalls(env2) !== 2) fail('audit passed after two runs');
  }));

  results.push(await captureCase('lighthouse repeat: fails after three runs and names every run', async () => {
    reset();
    const site = makeSite('site-1');
    const env = installLighthouseQueueStub([lighthouseReport(80, 100, 100, 100), lighthouseReport(80, 100, 100, 100), lighthouseReport(80, 100, 100, 100)], 0);
    const halt = await withEnv(env, () => auditHaltFor('LIGHTHOUSE_FLOOR_FAILED', () => runNamedCheck('check-lighthouse', liveLighthouseHandoff(site))));
    const named = ['index#1:performance', 'index#2:performance', 'index#3:performance'].every((entry) => halt.message.includes(entry));
    if (!named) fail('failure names every run');
    if (lighthouseStubCalls(env) !== 3) fail('page ran exactly three times');
  }));

  results.push(await captureCase('lighthouse repeat: never combines categories across runs', async () => {
    reset();
    const site = makeSite('site-1');
    const env = installLighthouseQueueStub([
      lighthouseReport(100, 80, 100, 100),
      lighthouseReport(80, 100, 100, 100),
      lighthouseReport(80, 80, 100, 100)
    ], 0);
    const halt = await withEnv(env, () => auditHaltFor('LIGHTHOUSE_FLOOR_FAILED', () => runNamedCheck('check-lighthouse', liveLighthouseHandoff(site))));
    const named = ['index#1:seo', 'index#2:performance'].every((entry) => halt.message.includes(entry));
    if (!named) fail('failure names every run');
    if (lighthouseStubCalls(env) !== 3) fail('combined categories never pass: three runs');
  }));

  results.push(await captureCase('lighthouse repeat: noindex page exempts seo on every run', async () => {
    reset();
    const site = makeSite('site-1', { pages: 2, sitemapNoindex: ['page-2'], noindexMeta: ['page-2'] });
    const env = installLighthouseQueueStub([lighthousePassReport, lighthouseReport(100, 30, 100, 100)], 0);
    await withEnv(env, () => runNamedCheck('check-lighthouse', liveLighthouseHandoff(site)));
    if (lighthouseStubCalls(env) !== 2) fail('noindex page passes in one run with only seo below floor');
    reset();
    const failSite = makeSite('site-1', { pages: 2, sitemapNoindex: ['page-2'], noindexMeta: ['page-2'] });
    const env2 = installLighthouseQueueStub([
      lighthousePassReport,
      lighthouseReport(80, 30, 100, 100),
      lighthouseReport(80, 30, 100, 100),
      lighthouseReport(80, 30, 100, 100)
    ], 0);
    const halt = await withEnv(env2, () => auditHaltFor('LIGHTHOUSE_FLOOR_FAILED', () => runNamedCheck('check-lighthouse', liveLighthouseHandoff(failSite))));
    const named = ['page-2#1:performance', 'page-2#2:performance', 'page-2#3:performance'].every((entry) => halt.message.includes(entry));
    if (!named) fail('failure names every run');
    if (halt.message.includes('page-2#') && /page-2#\d:seo/.test(halt.message)) fail('noindex seo never named');
    if (lighthouseStubCalls(env2) !== 4) fail('four calls: index once, page-2 capped at three runs');
  }));

  results.push(await captureCase('lighthouse repeat: page meeting every floor runs once', async () => {
    reset();
    const site = makeSite('site-1');
    const env = installLighthouseQueueStub([lighthousePassReport], 0);
    await withEnv(env, () => runNamedCheck('check-lighthouse', liveLighthouseHandoff(site)));
    if (lighthouseStubCalls(env) !== 1) fail('passing page ran exactly once');
  }));

  results.push(await captureCase('lighthouse repeat: unparseable second run halts LIGHTHOUSE_RUN_FAILED', async () => {
    reset();
    const site = makeSite('site-1');
    const env = installLighthouseQueueStub([lighthouseReport(80, 100, 100, 100), 'not json'], 0);
    await withEnv(env, () => auditHaltFor('LIGHTHOUSE_RUN_FAILED', () => runNamedCheck('check-lighthouse', liveLighthouseHandoff(site))));
    if (lighthouseStubCalls(env) !== 2) fail('unparseable run halts at once and counts no rerun');
  }));

  results.push(await captureCase('lighthouse repeat: recorded runs replay names every run', async () => {
    reset();
    const site = makeSite('site-1');
    writeJson(join(site, 'lighthouse-recorded.json'), { pages: [{
      path: 'index',
      scores: { performance: 80, seo: 100, accessibility: 100, best_practices: 100 },
      runs: [
        { performance: 80, seo: 100, accessibility: 100, best_practices: 100 },
        { performance: 80, seo: 100, accessibility: 100, best_practices: 100 }
      ]
    }] });
    const halt = await auditHaltFor('LIGHTHOUSE_FLOOR_FAILED', () => runNamedCheck('check-lighthouse', perSiteHandoff('site-1', site)));
    if (!['index#1:performance', 'index#2:performance'].every((entry) => halt.message.includes(entry))) fail('replay names every run');
  }));

  results.push(await captureCase('LIGHTHOUSE_RUN_FAILED', async () => {
    reset();
    const handoff = liveLighthouseHandoff(makeSite('site-1'));
    const result = await withEnv(installLighthouseStub('not json', 1), () => expectHalt('LIGHTHOUSE_RUN_FAILED', 'LIGHTHOUSE_RUN_FAILED', () => runNamedCheck('check-lighthouse', handoff)));
    if (result.status !== 'pass') fail(result.detail ?? 'expectHalt returned fail');
  }));

  results.push(await captureCase('CONTRAST_BELOW_AA dark foreground/background desync names the element', async () => {
    reset();
    const site = makeSite('site-1');
    const recorded = contrastRecorded({ pages: [{
      path: 'index',
      scheme: 'light',
      records: [{
        selector: 'p', excerpt: 'Invisible text', foreground: '#111111', fontSizePx: 16, fontWeight: 400, opacity: 1,
        backgrounds: [{ selector: 'body', color: '#000000', image: 'none', opacity: 1 }]
      }]
    }] });
    try {
      await runPerSite(perSiteHandoff('site-1', site, undefined, recorded));
      fail('runPerSite did not halt');
    } catch (error) {
      if (!(error instanceof CheckResultHalt) || error.code !== 'CONTRAST_BELOW_AA') throw error;
      const findings = (JSON.parse(error.checkResult.details) as { findings: Array<{ selector: string; measuredRatio?: number }> }).findings;
      const finding = findings.find((entry) => entry.selector === 'p');
      if (finding === undefined || finding.measuredRatio === undefined || finding.measuredRatio >= 4.5) {
        fail('findings name selector p with a measuredRatio below 4.5');
      }
    }
  }));

  results.push(await expectHalt('CONTRAST_BELOW_AA link on dark section', 'CONTRAST_BELOW_AA', async () => {
    reset();
    const site = makeSite('site-1');
    const recorded = contrastRecorded({ pages: [{
      path: 'index',
      scheme: 'light',
      records: [{
        selector: 'a', excerpt: 'Client', foreground: '#333333', fontSizePx: 16, fontWeight: 400, opacity: 1,
        backgrounds: [{ selector: 'section', color: '#222222', image: 'none', opacity: 1 }]
      }]
    }] });
    await runPerSite(perSiteHandoff('site-1', site, undefined, recorded));
  }));

  results.push(await captureCase('contrast passes and lists unmeasured text over unsupported compositing', async () => {
    reset();
    const site = makeSite('site-1');
    const recorded = contrastRecorded({ pages: [{
      path: 'index',
      scheme: 'light',
      records: [{
        ...passingEvidence()[0],
        unresolvedReason: 'unsupported compositing mix-blend-mode: multiply at p'
      }]
    }] });
    const readiness = await runPerSite(perSiteHandoff('site-1', site, undefined, recorded)) as { checks: Array<{ id: string; status: string; details: string }> };
    const check = readiness.checks.find((row) => row.id === 'check-rendered-contrast');
    const details = JSON.parse(check?.details || '{}') as { unmeasured?: unknown[] };
    return check?.status === 'pass' && details.unmeasured?.length === 1 ? 'pass' : fail('contrast pass with one unmeasured record');
  }));

  results.push(await expectHalt('CONTRAST_SAMPLE_DRIFT', 'CONTRAST_SAMPLE_DRIFT', async () => {
    reset();
    const site = makeSite('site-1');
    const recorded = contrastRecorded({ pages: [{ path: 'wrong-route', scheme: 'light', records: passingEvidence() }] });
    await runPerSite(perSiteHandoff('site-1', site, undefined, recorded));
  }));

  results.push(await expectCheckResultHalt('malformed contrast evidence retains a structured check row', 'CONTRAST_SAMPLE_DRIFT', async () => {
    reset();
    const site = makeSite('site-1');
    const malformed = join(tempRoot, 'contrast-recorded-malformed.json');
    writeJson(malformed, { pages: 'invalid' });
    await runNamedCheck('check-rendered-contrast', perSiteHandoff('site-1', site, undefined, malformed));
  }));

  results.push(await expectCheckResultHalt('non-string contrast unresolved reason is rejected at the boundary', 'CONTRAST_SAMPLE_DRIFT', async () => {
    reset();
    const site = makeSite('site-1');
    const malformed = join(tempRoot, 'contrast-recorded-invalid-unresolved-reason.json');
    writeJson(malformed, { pages: [{ path: 'index', scheme: 'light', records: [{ ...passingEvidence()[0], unresolvedReason: 42 }] }] });
    await runNamedCheck('check-rendered-contrast', perSiteHandoff('site-1', site, undefined, malformed));
  }));

  // The declared surface x role pair gate is gone (homepage-chain-recording,
  // operator G8): an unsampled page's unreadable muted pair no longer halts;
  // only measured sampled evidence does. The run completes.
  results.push(await captureCase('unsampled page role with a 1:1 declared pair passes the audit', async () => {
    reset();
    writeBaseConfig({ lighthouse_sample_size_per_site: 1, sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
    const site = makeSite('site-1', { pages: 2, pageKinds: ['home', 'home'] });
    writeText(join(site, '07-build', 'dist', 'page-2', 'index.html'), '<html><body class="bg-surface-base">' + siteNav(['/', '/page-2']) + '<p class="text-role-muted">Unsampled unreadable text</p><footer><a class="text-role-link" href="https://client.example/">Client</a></footer></body></html>');
    const tokenPath = join(site, '05-design-system', 'tokens.yaml');
    writeText(tokenPath, readFileSync(tokenPath, 'utf8').replace('muted: "#444444"', 'muted: "#ffffff"'));
    const lighthouse = lighthouseRecorded({ performance: 100, seo: 100, accessibility: 100, best_practices: 100 }, ['index']);
    const contrast = contrastRecorded({ pages: [{ path: 'index', scheme: 'light', records: passingEvidence() }] });
    await runPerSite(perSiteHandoff('site-1', site, lighthouse, contrast));
    return 'pass' as const;
  }));

  results.push(await captureCase('contrast light-only performs one light pass', async () => {
      reset();
      const site = makeSite('site-1', { themeMode: 'light' });
      const readiness = await runPerSite(perSiteHandoff('site-1', site)) as { checks: Array<{ id: string; details: string }> };
      const details = JSON.parse(readiness.checks.find((check) => check.id === 'check-rendered-contrast')?.details || '{}') as { pages?: number };
      return details.pages === 1 ? 'pass' : fail('details.pages === 1');
  }));

  results.push(await captureCase('contrast light-only ignores dark-media text outside CSS', async () => {
      reset();
      const site = makeSite('site-1', { themeMode: 'light', bodyText: 'The phrase prefers-color-scheme: dark is prose, not CSS. This trailing clause keeps the fixture page prose long enough to exercise the sentence length variance check during a normal deterministic audit run.' });
      await runPerSite(perSiteHandoff('site-1', site));
      return 'pass' as const;
  }));

  results.push(await captureCase('contrast dark-only performs one dark base pass', async () => {
      reset();
      const site = makeSite('site-1', { themeMode: 'dark' });
      const readiness = await runPerSite(perSiteHandoff('site-1', site)) as { checks: Array<{ id: string; details: string }> };
      const details = JSON.parse(readiness.checks.find((check) => check.id === 'check-rendered-contrast')?.details || '{}') as { pages?: number };
      return details.pages === 1 ? 'pass' : fail('details.pages === 1');
  }));

  results.push(await expectHalt('dark-only output rejects duplicate dark media pass', 'CONTRAST_DARK_SCHEME_INVALID', async () => {
    reset();
    const site = makeSite('site-1', { themeMode: 'dark', forceDarkMedia: true });
    await runPerSite(perSiteHandoff('site-1', site));
  }));

  results.push(await captureCase('contrast both performs light and forced-dark passes', async () => {
      reset();
      const site = makeSite('site-1', { themeMode: 'both' });
      const readiness = await runPerSite(perSiteHandoff('site-1', site)) as { checks: Array<{ id: string; details: string }> };
      const details = JSON.parse(readiness.checks.find((check) => check.id === 'check-rendered-contrast')?.details || '{}') as { pages?: number };
      return details.pages === 2 ? 'pass' : fail('details.pages === 2');
  }));

  results.push(await expectHalt('malformed dark token structure', 'CONTRAST_BACKGROUND_UNRESOLVED', async () => {
    reset();
    const site = makeSite('site-1', { themeMode: 'both', malformedDarkTokens: true });
    await runPerSite(perSiteHandoff('site-1', site));
  }));

  // A declared surface x role pair below 4.5 no longer halts anywhere in the
  // audit (homepage-chain-recording, operator G8): the parse still carries
  // the colours through, and the sampled measured evidence decides.
  results.push(await captureCase('token parse accepts a declared pair below 4.5 and the audit completes', async () => {
    const belowAaSchemes: Array<{ siteId: string; mode: 'light' | 'dark'; scheme: Scheme; secondary: [string, string]; foreground: string; background: string }> = [
      { siteId: 'site-1', mode: 'light', scheme: 'light', secondary: ['#222222', '#9a9a9a'], foreground: '#9a9a9a', background: '#eeeeee' },
      { siteId: 'site-2', mode: 'dark', scheme: 'dark', secondary: ['#eeeeee', '#7a7a7a'], foreground: '#7a7a7a', background: '#333333' }
    ];
    for (const variant of belowAaSchemes) {
      reset();
      const site = makeSite(variant.siteId, { themeMode: variant.mode });
      const tokenPath = join(site, '05-design-system', 'tokens.yaml');
      const yaml = readFileSync(tokenPath, 'utf8')
        .replace(`secondary: "${variant.secondary[0]}"`, `secondary: "${variant.secondary[1]}"`)
        .replace('elevated: { body: "text.primary", heading: "text.primary", muted: "text.muted"', 'elevated: { body: "text.primary", heading: "text.primary", muted: "text.secondary"');
      writeText(tokenPath, yaml);
      const parsed = parseContrastTokens(loadYaml(yaml) as Parameters<typeof parseContrastTokens>[0]);
      const parsedMuted = parsed.schemes[variant.scheme]?.foregroundBySurface.elevated.muted;
      const expectedMuted = parseColor(variant.foreground);
      if (parsedMuted === undefined
          || parsedMuted.red !== expectedMuted.red
          || parsedMuted.green !== expectedMuted.green
          || parsedMuted.blue !== expectedMuted.blue
          || parsedMuted.alpha !== expectedMuted.alpha) {
        fail(`${variant.scheme}: model carries the declared muted colour unchanged`);
      }
      try {
        await runPerSite(perSiteHandoff(variant.siteId, site));
      } catch (error) {
        // The declared pair must never halt; a CONTRAST_BELOW_AA is allowed
        // only from measured rendered evidence, whose rows carry a route.
        if (!(error instanceof CheckResultHalt) || error.code !== 'CONTRAST_BELOW_AA') throw error;
        const findings = (JSON.parse(error.checkResult.details) as { findings: Array<{ route?: string; selector: string; measuredRatio?: number }> }).findings;
        if (findings.some((finding) => finding.route === undefined)) {
          fail(`${variant.scheme}: declared-pair findings halted without measured evidence`);
        }
      }
    }
    return 'pass' as const;
  }));

  // Shape, reference and colour failures keep the same CONTRAST_BACKGROUND_UNRESOLVED
  // route through readContrastTokenModel after the ratio throw is gone.
  results.push(await captureCase('token parse keeps opaque surface, reference and colour throws', async () => {
    reset();
    const site = makeSite('site-1');
    const tokenPath = join(site, '05-design-system', 'tokens.yaml');
    const original = readFileSync(tokenPath, 'utf8');
    writeText(tokenPath, original.replace('base: "#ffffff"', 'base: "rgba(255, 255, 255, 0.5)"'));
    try {
      await runPerSite(perSiteHandoff('site-1', site));
      fail('runPerSite did not halt');
    } catch (error) {
      if (!(error instanceof AuditHalt) || error.code !== 'CONTRAST_BACKGROUND_UNRESOLVED') throw error;
    }
    writeText(tokenPath, original);
    const mutations: Array<{ name: string; edit: (text: string) => string; message: string }> = [
      { name: 'translucent surface', edit: (text) => text.replace('base: "#ffffff"', 'base: "rgba(255, 255, 255, 0.5)"'), message: 'must be opaque' },
      { name: 'missing role key', edit: (text) => text.replace(' inverse: "text.inverse" }', ' }'), message: 'keys body,heading,inverse,link,muted' },
      { name: 'unknown role reference', edit: (text) => text.replace('elevated: { body: "text.primary"', 'elevated: { body: "text.ghost"'), message: 'non-empty string' },
      { name: 'unparsable colour', edit: (text) => text.replace('muted: "#444444"', 'muted: "not-a-colour"'), message: 'Unsupported color' }
    ];
    for (const mutation of mutations) {
      const yaml = mutation.edit(original);
      writeText(tokenPath, yaml);
      let parseThrown = false;
      try {
        parseContrastTokens(loadYaml(yaml) as Parameters<typeof parseContrastTokens>[0]);
      } catch (error) {
        parseThrown = true;
        if (!(error instanceof Error && error.message.includes(mutation.message))) fail(`${mutation.name}: ${error instanceof Error ? error.message : String(error)}`);
      }
      if (!parseThrown) fail(`${mutation.name}: parseContrastTokens accepted the malformed tokens`);
    }
  }));

  results.push(await withEnv({ AUDIT_SATELLITE_RECORDED_SKILL_VERSION: '0.9.0' }, () => expectHalt('AUDIT_SKILL_VERSION_DRIFT', 'AUDIT_SKILL_VERSION_DRIFT', async () => {
    reset();
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  })));

  results.push(await withEnv({ AUDIT_SATELLITE_LIGHTHOUSE_VERSION: '10.0.0' }, () => expectHalt('LIGHTHOUSE_VERSION_MISMATCH', 'LIGHTHOUSE_VERSION_MISMATCH', async () => {
    reset();
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  })));

  results.push(await withEnv({ AUDIT_SATELLITE_EXIFTOOL_VERSION: '11.0' }, () => expectHalt('EXIFTOOL_VERSION_MISMATCH', 'EXIFTOOL_VERSION_MISMATCH', async () => {
    reset();
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  })));

  results.push(await expectHalt('TOKENIZER_VERSION_MISMATCH', 'TOKENIZER_VERSION_MISMATCH', async () => {
    assertRuntimePackageMajor('node-html-parser', '5', 'TOKENIZER_VERSION_MISMATCH');
  }));

  results.push(await clientLinkPassCase('clean'));
  results.push(await clientLinkFailureCase('footer', 'subdomain'));
  results.push(await clientLinkFailureCase('footer', 'wrong-target'));
  results.push(await clientLinkPassCase({ placement: 'home' }));
  results.push(await clientLinkPassCase({ placement: 'rank' }));
  results.push(await clientLinkPassCase({ placement: 'rank', scenario: 'the-ranked-list' }));
  results.push(await clientLinkPassCase({ placement: 'rank', scenario: 'rank-3-windowed' }));
  results.push(await clientLinkPassCase({ placement: 'rank', scenario: 'rank-excludes-prose' }));
  results.push(await clientLinkFailureCase('rank', 'rank-excludes-footer'));
  results.push(await clientLinkFailureCase('footer', 'missing-anchor'));
  results.push(await clientLinkFailureCase('footer', 'extra-route-link'));
  results.push(await clientLinkFailureCase('footer', 'duplicate-footer'));
  results.push(await clientLinkFailureCase('footer', 'footer-text-mismatch'));
  results.push(await clientLinkFailureCase('footer', 'body-position'));
  results.push(await clientLinkFailureCase('footer', 'route-page-missing'));
  results.push(await clientLinkFailureCase('footer', 'unplanned-page-link'));
  results.push(await clientLinkFailureCase('footer', 'planned-link-missing'));
  results.push(await clientLinkFailureCase('footer', 'footer-position-in-plan'));
  results.push(await clientLinkFailureCase('footer', 'link-off-route'));
  results.push(await clientLinkFailureCase('home', 'link-missing'));
  results.push(await clientLinkFailureCase('home', 'extra-route-link'));
  results.push(await clientLinkFailureCase('home', 'footer-position'));
  results.push(await clientLinkFailureCase('home', 'link-off-route'));
  results.push(await clientLinkFailureCase('rank', 'link-missing'));
  results.push(await clientLinkFailureCase('rank', 'extra-route-link'));
  results.push(await clientLinkFailureCase('rank', 'rank-excludes'));
  results.push(await clientLinkFailureCase('rank', 'first-item'));
  results.push(await clientLinkFailureCase('rank', 'unranked-list'));
  results.push(await clientLinkFailureCase('rank', 'text-mismatch'));
  results.push(await clientLinkFailureCase('rank', 'extra-item-link'));
  results.push(await clientLinkFailureCase('rank', 'no-providers'));

  // rendered-reachability criteria 2 and 3: the audit walks rendered
  // same-origin anchors from home over every dist route and refuses each
  // indexable sitemap route it cannot reach.
  results.push(await captureCase('rendered reachability reports an unlinked indexable route by route and passes once linked', async () => {
    reset();
    const site = makeSite('site-1', { pages: 3 });
    rewriteDistPages(site, [
      { route: '/', links: ['/page-2'] },
      { route: '/page-2', links: [] },
      { route: '/page-3', links: [] }
    ]);
    try {
      await runPerSite(perSiteHandoff('site-1', site));
      fail('unlinked /page-3 passed the audit');
    } catch (error) {
      if (!(error instanceof CheckResultHalt && error.code === 'UNREACHED_PAGE' && error.checkResult.id === 'check-reachability' && error.checkResult.details.includes('/page-3'))) throw error;
    }
    rewriteDistPages(site, [
      { route: '/', links: ['/page-2', '/page-3'] },
      { route: '/page-2', links: [] },
      { route: '/page-3', links: [] }
    ]);
    const readiness = await runPerSite(perSiteHandoff('site-1', site));
    if (!(readiness.overall_status === 'pass' && readiness.checks.every((check) => check.status === 'pass' || check.status === 'skipped'))) fail('linked site passes');
  }));

  results.push(await expectHalt('rendered reachability reports a pair linked only to each other', 'UNREACHED_PAGE', async () => {
    reset();
    const site = makeSite('site-1', { pages: 3 });
    rewriteDistPages(site, [
      { route: '/', links: [] },
      { route: '/page-2', links: ['/page-3'] },
      { route: '/page-3', links: ['/page-2'] }
    ]);
    await runNamedCheck('check-reachability', perSiteHandoff('site-1', site));
  }, '/page-2'));

  results.push(await captureCase('rendered reachability walks noindex and 404 intermediates without requiring them', async () => {
    reset();
    const site = makeSite('site-1', { pages: 4 });
    rewriteDistPages(site, [
      { route: '/', links: ['/page-2', '/404'] },
      { route: '/page-2', links: [] },
      { route: '/page-3', links: ['/page-4'], noindex: true },
      { route: '/page-4', links: [] }
    ]);
    writeText(join(site, '07-build', 'dist', '404.html'), reachabilityPage('/404', ['/page-3']));
    const result = await runNamedCheck('check-reachability', perSiteHandoff('site-1', site));
    const details = JSON.parse(result.details) as { unreached: string[] };
    if (!(result.status === 'pass' && details.unreached.length === 0)) fail('noindex and 404 walked, only indexable required: ' + result.details);
  }));

  results.push(await captureCase('reachability evaluator keeps path spellings equivalent and foreign origins out', () => {
    const sitemap = {
      pages: [
        { slug: 'home', url_path: '/', page_kind: 'home' },
        { slug: 'contact', url_path: '/contact', page_kind: 'contact' },
        { slug: 'about', url_path: '/about', page_kind: 'about' },
        { slug: 'ghost', url_path: '/missing-html', page_kind: 'article' },
        { slug: 'client-only', url_path: '/client-only', page_kind: 'article' },
        { slug: 'unlinked', url_path: '/unlinked', page_kind: 'article' }
      ]
    };
    const htmlByRoute = new Map<string, string>([
      // satellite-body-routes: a trailing-slash body link no longer counts as
      // reaching the route; this case uses the route's exact spelling.
      ['/', '<main><a href="contact">c</a><a href="/contact">c2</a><a href="/about?utm=1">a</a><a href="/about#team">a2</a><a href="/missing-html">m</a><a href="https://client.example/client-only">client</a></main>'],
      ['/contact', '<main></main>'],
      ['/about', '<main></main>'],
      ['/unlinked', '<main></main>']
    ]);
    const { unreached } = evaluateSiteReachability({ baseUrl: 'https://site-1.fixture.test', sitemap, htmlByRoute });
    if (JSON.stringify(unreached) !== JSON.stringify(['/client-only', '/unlinked'])) fail('unreached: ' + JSON.stringify(unreached));
  }));

  results.push(await captureCase('reachability evaluator resolves nested relative links from every reached source spelling', () => {
    const sourceRoutes: string[] = ['/guides/', '/guides/index.html'];
    for (const sourceRoute of sourceRoutes) {
      const sitemap: { pages: Array<{ slug: string; url_path: string }> } = {
        pages: [
          { slug: 'home', url_path: '/' },
          { slug: 'guides', url_path: '/guides' },
          { slug: 'contact', url_path: '/guides/contact' }
        ]
      };
      const htmlByRoute: Map<string, string> = new Map([
        ['/', `<a href="/guides">Guides</a><a href="${sourceRoute}?from=home#top">Guides again</a>`],
        [sourceRoute, '<a href="contact">Contact</a>'],
        ['/guides/contact', '<p>Contact</p>']
      ]);
      const { unreached }: { unreached: string[] } = evaluateSiteReachability({ baseUrl: 'https://site-1.fixture.test', sitemap, htmlByRoute });
      if (unreached.length !== 0) fail(sourceRoute + ' unreached: ' + JSON.stringify(unreached));
    }
  }));

  results.push(await captureCase('reachability evaluator reports a page pair linked only to each other', () => {
    const sitemap = {
      pages: [
        { slug: 'home', url_path: '/', page_kind: 'home' },
        { slug: 'pair-a', url_path: '/pair-a', page_kind: 'article' },
        { slug: 'pair-b', url_path: '/pair-b', page_kind: 'article' }
      ]
    };
    const htmlByRoute = new Map<string, string>([
      ['/', '<main></main>'],
      ['/pair-a', '<main><a href="/pair-b">b</a></main>'],
      ['/pair-b', '<main><a href="/pair-a">a</a></main>']
    ]);
    const { unreached } = evaluateSiteReachability({ baseUrl: 'https://site-1.fixture.test', sitemap, htmlByRoute });
    if (JSON.stringify(unreached) !== JSON.stringify(['/pair-a', '/pair-b'])) fail('unreached: ' + JSON.stringify(unreached));
  }));

  results.push(await captureCase('reachability evaluator never requires home, noindex or 404', () => {
    const sitemap = {
      pages: [
        { slug: 'home', url_path: '/', page_kind: 'home' },
        { slug: 'page-2', url_path: '/page-2', page_kind: 'article' },
        { slug: 'thanks', url_path: '/thanks', page_kind: 'thank_you', noindex: true },
        { slug: 'not-found', url_path: '/404', page_kind: 'not_found' }
      ]
    };
    const htmlByRoute = new Map<string, string>([['/', '<main></main>'], ['/page-2', '<main></main>'], ['/thanks', '<main></main>'], ['/404', '<main></main>']]);
    const { unreached } = evaluateSiteReachability({ baseUrl: 'https://site-1.fixture.test', sitemap, htmlByRoute });
    if (JSON.stringify(unreached) !== JSON.stringify(['/page-2'])) fail('unreached: ' + JSON.stringify(unreached));
  }));

  results.push(await expectHalt('dilutor liveness dead URL halts DILUTOR_LIVENESS_FAILED', 'DILUTOR_LIVENESS_FAILED', async () => {
    reset();
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { deadDilutor: true })));
  }));

  results.push(await captureCase('dilutor liveness pass dedups one URL cited by every page', async () => {
      reset();
      dilutorRequests.length = 0;
      const site = makeSite('site-1');
      const readiness = await runPerSite(perSiteHandoff('site-1', site));
      const row = readiness.checks.find((check) => check.id === 'check-dilutor-liveness');
      if (!row || row.status !== 'pass') fail('row.status pass');
      const details = JSON.parse(row.details) as { urls: Array<{ url: string; final_url: string; status: number; outcome: string; cited_by: string[]; attempts: number }>; distinct_urls: number; requests: number };
      const pageCount = (JSON.parse(readFileSync(join(site, '04-content', 'dilutors.json'), 'utf8')) as { pages: unknown[] }).pages.length;
      const one = details.urls.find((entry) => entry.url === dilutorBase + '/live');
      if (!(one && details.distinct_urls === 1 && one.cited_by.length === pageCount && one.attempts === 1 && details.requests === 1 && dilutorRequests.filter((path) => path === '/live').length === 1)) fail('one request, all pages cited, one attempt');
      return 'pass' as const;
  }));

  results.push(await captureCase('dilutor liveness redirect to 200 keeps original and final urls', async () => {
      reset();
      const site = makeSite('site-1');
      writeDilutorsManifest(site, 'site-1', ['home'], () => dilutorBase + '/redirect');
      try {
        const readiness = await runPerSite(perSiteHandoff('site-1', site));
        const row = readiness.checks.find((check) => check.id === 'check-dilutor-liveness');
        const one = row === undefined ? undefined : (JSON.parse(row.details) as { urls: Array<{ url: string; final_url: string; status: number; outcome: string }> }).urls[0];
        if (!(one && one.outcome === 'live' && one.url === dilutorBase + '/redirect' && one.final_url === dilutorBase + '/live' && one.status === 200)) fail('original and final urls kept');
        return 'pass' as const;
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (error instanceof AuditHalt) fail('halted: ' + error.code + ' ' + error.message);
        throw error;
      }
  }));

  results.push(await captureCase('dilutor liveness retried 5xx passes on second attempt', async () => {
      reset();
      dilutorRequests.length = 0;
      const site = makeSite('site-1');
      writeDilutorsManifest(site, 'site-1', ['home'], () => dilutorBase + '/flaky');
      try {
        const readiness = await runPerSite(perSiteHandoff('site-1', site), { dilutorRetryWaitsMs: [1, 1] });
        const row = readiness.checks.find((check) => check.id === 'check-dilutor-liveness');
        const one = row === undefined ? undefined : (JSON.parse(row.details) as { urls: Array<{ outcome: string; attempts: number }> }).urls[0];
        if (!(one && one.outcome === 'live' && one.attempts === 2 && dilutorRequests.filter((path) => path === '/flaky').length === 2)) fail('retry then pass, two requests');
        return 'pass' as const;
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        if (error instanceof AuditHalt) fail('halted: ' + error.code);
        throw error;
      }
  }));

  results.push(await captureCase('dilutor liveness challenge and 4xx halt unverified naming each url', async () => {
      reset();
      const site = makeSite('site-1', { pages: 4 });
      const challenged = ['/challenge', '/forbidden', '/ratelimited', '/live'];
      writeDilutorsManifest(site, 'site-1', ['p1', 'p2', 'p3', 'p4'], (slug) => dilutorBase + challenged[Number(slug.slice(1)) - 1]);
      try {
        await runPerSite(perSiteHandoff('site-1', site));
        fail('runPerSite did not halt');
      } catch (error) {
        if (!(error instanceof CheckResultHalt && error.code === 'DILUTOR_LIVENESS_UNVERIFIED')) throw error;
        const details = JSON.parse(error.checkResult.details) as { urls: Array<{ url: string; status: number; outcome: string; attempts: number }> };
        const byUrl = new Map(details.urls.map((entry) => [entry.url, entry]));
        const challenge = byUrl.get(dilutorBase + '/challenge');
        const forbidden = byUrl.get(dilutorBase + '/forbidden');
        const ratelimited = byUrl.get(dilutorBase + '/ratelimited');
        const live = byUrl.get(dilutorBase + '/live');
        if (!(challenge && challenge.outcome === 'challenge' && challenge.status === 200 && challenge.attempts === 1
          && forbidden && forbidden.status === 403 && forbidden.outcome === 'unverified' && forbidden.attempts === 1
          && ratelimited && ratelimited.status === 429 && ratelimited.outcome === 'unverified' && ratelimited.attempts === 1
          && live && live.outcome === 'live' && live.attempts === 1)) fail('unverified urls named with status, one attempt each, live url still probed');
        return 'pass' as const;
      }
  }));

  results.push(await captureCase('dilutor liveness 404 and persistent 5xx halt dead with reasons', async () => {
      reset();
      dilutorRequests.length = 0;
      const site = makeSite('site-1', { pages: 2 });
      writeDilutorsManifest(site, 'site-1', ['p1', 'p2'], (slug) => dilutorBase + (slug === 'p1' ? '/missing' : '/down'));
      try {
        await runPerSite(perSiteHandoff('site-1', site), { dilutorRetryWaitsMs: [1, 1] });
        fail('runPerSite did not halt');
      } catch (error) {
        if (!(error instanceof CheckResultHalt && error.code === 'DILUTOR_LIVENESS_FAILED')) throw error;
        const details = JSON.parse(error.checkResult.details) as { urls: Array<{ url: string; outcome: string; reason: string; attempts: number }> };
        const missing = details.urls.find((entry) => entry.url === dilutorBase + '/missing');
        const down = details.urls.find((entry) => entry.url === dilutorBase + '/down');
        if (!(missing && missing.outcome === 'dead' && missing.reason === 'status-404' && missing.attempts === 1
          && down && down.outcome === 'dead' && down.reason === 'status-500' && down.attempts === 3
          && dilutorRequests.filter((path) => path === '/missing').length === 1
          && dilutorRequests.filter((path) => path === '/down').length === 3)) fail('dead reasons and attempt counts');
        return 'pass' as const;
      }
  }));

  results.push(await captureCase('dilutor liveness redirect loop and hop limit halt dead', async () => {
      reset();
      const site = makeSite('site-1', { pages: 2 });
      writeDilutorsManifest(site, 'site-1', ['p1', 'p2'], (slug) => dilutorBase + (slug === 'p1' ? '/loop-a' : '/hop1'));
      try {
        await runPerSite(perSiteHandoff('site-1', site));
        fail('runPerSite did not halt');
      } catch (error) {
        if (!(error instanceof CheckResultHalt && error.code === 'DILUTOR_LIVENESS_FAILED')) throw error;
        const details = JSON.parse(error.checkResult.details) as { urls: Array<{ url: string; reason: string; attempts: number }> };
        const loop = details.urls.find((entry) => entry.url === dilutorBase + '/loop-a');
        const deep = details.urls.find((entry) => entry.url === dilutorBase + '/hop1');
        if (!(loop && loop.reason === 'redirect_loop' && loop.attempts === 1
          && deep && deep.reason === 'redirect_hop_limit' && deep.attempts === 1)) fail('loop and hop-limit reasons, no retries');
        return 'pass' as const;
      }
  }));

  results.push(await captureCase('dilutor liveness connection failure retries with spaced waits then halts unverified', async () => {
      reset();
      const dead = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: () => new Response('x') });
      const deadPort = dead.port;
      dead.stop(true);
      const site = makeSite('site-1', { pages: 1 });
      writeDilutorsManifest(site, 'site-1', ['p1'], () => 'http://127.0.0.1:' + String(deadPort) + '/gone');
      try {
        await runPerSite(perSiteHandoff('site-1', site), { dilutorRetryWaitsMs: [1, 1] });
        fail('runPerSite did not halt');
      } catch (error) {
        if (!(error instanceof CheckResultHalt && error.code === 'DILUTOR_LIVENESS_UNVERIFIED')) throw error;
        const details = JSON.parse(error.checkResult.details) as { urls: Array<{ outcome: string; reason: string; attempts: number; error_code?: string }> };
        const row = details.urls[0];
        if (!(row && row.outcome === 'unverified' && row.reason === 'connection_failure' && row.attempts === 3 && row.error_code === 'ECONNREFUSED')) fail('connection failure retried to unverified with error_code, three attempts');
        return 'pass' as const;
      }
  }));

  results.push(await captureCase('dilutor liveness timeout retries with spaced waits then halts unverified', async () => {
      reset();
      const site = makeSite('site-1', { pages: 1 });
      writeDilutorsManifest(site, 'site-1', ['p1'], () => dilutorBase + '/hang');
      // Injected probe bound (satellite-test-waits): each fetch aborts after
      // 250 ms instead of the exported DILUTOR_TIMEOUT_MS default, and the
      // injected waits stand in for the real 1 s/2 s spacing. The elapsed
      // check fails when the bound never reaches the probe.
      const t0 = Date.now();
      try {
        await runPerSite(perSiteHandoff('site-1', site), { dilutorTimeoutMs: 250, dilutorRetryWaitsMs: [1, 1] });
        fail('runPerSite did not halt');
      } catch (error) {
        if (!(error instanceof CheckResultHalt && error.code === 'DILUTOR_LIVENESS_UNVERIFIED')) throw error;
        if (Date.now() - t0 >= 15000) fail('injected probe bound applied');
        const details = JSON.parse(error.checkResult.details) as { urls: Array<{ outcome: string; reason: string; attempts: number }> };
        const row = details.urls[0];
        if (!(row && row.outcome === 'unverified' && row.reason === 'timeout' && row.attempts === 3)) fail('timeout retried to unverified, three attempts');
        return 'pass' as const;
      }
  }));

  results.push(await captureCase('dilutor liveness missing manifest halts through failure path with loader code', async () => {
      reset();
      const site = makeSite('site-1');
      rmSync(join(site, '04-content', 'dilutors.json'));
      try {
        await runPerSite(perSiteHandoff('site-1', site));
        fail('runPerSite did not halt');
      } catch (error) {
        if (!(error instanceof AuditHalt && error.code === 'DILUTORS_MISSING' && error.message.includes('dilutors.json'))) throw error;
        const failedDir = readdirSync(site).find((entry) => entry.startsWith('08-audit.failed.event-'));
        if (failedDir === undefined) fail('failed audit dir rename');
        const readiness = readJsonFile<{ overall_status: string; halt_code: string }>(join(site, failedDir, 'deploy-readiness.json'));
        if (!(readiness.overall_status === 'fail' && readiness.halt_code === 'DILUTORS_MISSING')) fail('failed readiness readable post-rename');
        return 'pass' as const;
      }
  }));

  results.push(await captureCase('dilutor liveness invalid manifest halts naming file and field', async () => {
      reset();
      const site = makeSite('site-1');
      writeJson(join(site, '04-content', 'dilutors.json'), { urls: [] });
      try {
        await runPerSite(perSiteHandoff('site-1', site));
        fail('runPerSite did not halt');
      } catch (error) {
        if (!(error instanceof AuditHalt && error.code === 'DILUTORS_INVALID' && error.message.includes('dilutors.json') && error.message.includes('pages'))) throw error;
        return 'pass' as const;
      }
  }));

  results.push(await captureCase('dilutor liveness mixed pass and dead writes per-url evidence post-rename', async () => {
      reset();
      const site = makeSite('site-1', { pages: 2 });
      writeDilutorsManifest(site, 'site-1', ['p1', 'p2'], (slug) => dilutorBase + (slug === 'p1' ? '/live' : '/missing'));
      try {
        await runPerSite(perSiteHandoff('site-1', site));
        fail('runPerSite did not halt');
      } catch (error) {
        if (!(error instanceof CheckResultHalt && error.code === 'DILUTOR_LIVENESS_FAILED')) throw error;
        const failedDir = readdirSync(site).find((entry) => entry.startsWith('08-audit.failed.event-'));
        if (failedDir === undefined) fail('failed audit dir rename');
        const readiness = readJsonFile<{ checks: Array<{ id: string; status: string; details: string }> }>(join(site, failedDir, 'deploy-readiness.json'));
        const row = readiness.checks.find((check) => check.id === 'check-dilutor-liveness');
        const details = row === undefined ? undefined : (JSON.parse(row.details) as { urls: Array<{ url: string; outcome: string }> });
        const live = details === undefined ? undefined : details.urls.find((entry) => entry.url === dilutorBase + '/live');
        const missing = details === undefined ? undefined : details.urls.find((entry) => entry.url === dilutorBase + '/missing');
        if (!(row && row.status === 'fail' && live && live.outcome === 'live' && missing && missing.outcome === 'dead')) fail('per-url evidence inside failed readiness');
        return 'pass' as const;
      }
  }));

  results.push(await captureCase('check-image-slots-and-exif passes with no photos.json', async () => {
      reset();
      const site = makeSite('site-1');
      const result = await runNamedCheck('check-image-slots-and-exif', perSiteHandoff('site-1', site));
      return result.id === 'check-image-slots-and-exif' && result.status === 'pass' ? 'pass' : fail("result.id === 'check-image-slots-and-exif' && result.status === 'pass'");
  }));

  results.push(await captureCase('IMAGE_SLOT_MISSING names the absent declared photo file', async () => {
      reset();
      const site = makeSite('site-1', { photos: [{ file: 'missing-photo.webp', page: 'index', present: false }] });
      try {
        await runPerSite(perSiteHandoff('site-1', site));
        fail('runPerSite did not halt');
      } catch (error) {
        if (!(error instanceof AuditHalt && error.code === 'IMAGE_SLOT_MISSING' && error.message.includes('missing-photo.webp'))) throw error;
      }
  }));

  results.push(await captureCase('IMAGE_EXIF_NOT_STRIPPED names the photos.json file fed to recorded exiftool', async () => {
      reset();
      const site = makeSite('site-1', { exifLeak: true, photos: [{ file: 'hero.webp', page: 'index' }] });
      try {
        await runPerSite(perSiteHandoff('site-1', site));
        fail('runPerSite did not halt');
      } catch (error) {
        if (!(error instanceof AuditHalt && error.code === 'IMAGE_EXIF_NOT_STRIPPED' && error.message.includes('hero.webp'))) throw error;
      }
  }));

  results.push(await expectHalt('GENERATOR_METADATA_FOUND', 'GENERATOR_METADATA_FOUND', async () => {
    reset();
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { generatorMetadata: true })));
  }));

  results.push(await expectHalt('JSON_LD_PARSE_FAILED', 'JSON_LD_PARSE_FAILED', async () => {
    reset();
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { invalidSchema: true })));
  }));

  results.push(await captureCase('local QA network checks pass', async () => {
      await runLocalQaNetwork();
      return 'pass' as const;
  }));

  results.push(await captureCase('network missing payload_paths halt writes failed log', async () => {
      reset();
      // Every configured site archived: the held set is empty, so the legacy
      // empty-payload_paths MISSING_INPUTS still stands.
      writeLedger('0.4.0', [ledgerSiteRow('site-1', 'archived'), ledgerSiteRow('site-2', 'archived')]);
      try {
        await runNetworkComparison(networkHandoff([], 'missing-inputs'));
      } catch (error) {
        if (!(error instanceof AuditHalt) || error.code !== 'MISSING_INPUTS') throw error;
        const logPath = join(tempRoot, 'network-missing-inputs.log.json');
        if (!existsSync(logPath)) fail('!existsSync(logPath)');
        const log = readJsonFile<{ status?: string; mode?: string; halt_code?: string }>(logPath);
        return log.status === 'failed' && log.mode === 'network-comparison' && log.halt_code === 'MISSING_INPUTS' ? 'pass' : fail("log.status === 'failed' && log.mode === 'network-comparison' && log.halt_code === 'MISSING_INPUTS'");
      }
      fail('runNetworkComparison did not halt');
  }));


  results.push(await expectHalt('local QA Question/Answer placement rule', 'ENTITY_PLACEMENT_VIOLATION', async () => {
    await runLocalQaNetwork({ topicQuestion: true });
  }));

  results.push(await expectHalt('local QA missing Answer min field', 'MIN_FIELD_VIOLATION', async () => {
    await runLocalQaNetwork({ missingAnswer: true });
  }));

  results.push(await captureCase('local QA package refuses a reinserted Answer.author naming site, page, property and repin', async () => {
    try {
      await runLocalQaNetwork({ answerAuthor: true });
      return fail('runLocalQaNetwork did not halt');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const messageOk = error instanceof AuditHalt && error.code === 'ANSWER_ATTRIBUTION_VIOLATION'
        && message.includes('site-1') && message.includes('page-2') && message.includes('author') && /repin to (renderer )?\d+\.\d+\.\d+/.test(message);
      return messageOk ? 'pass' : fail('halt message lacks site/page/property/repin: ' + message);
    }
  }));

  results.push(await expectHalt('reinserted Answer.url', 'ANSWER_ATTRIBUTION_VIOLATION', async () => {
    await runLocalQaNetwork({ answerUrl: true });
  }));

  results.push(await expectHalt('reinserted answer-author node', 'ANSWER_ATTRIBUTION_VIOLATION', async () => {
    await runLocalQaNetwork({ authorNode: true });
  }));

  results.push(await expectHalt('reinserted answer-author reference', 'ANSWER_ATTRIBUTION_VIOLATION', async () => {
    await runLocalQaNetwork({ authorRef: true });
  }));

  results.push(await expectHalt('client-host sameAs on any node', 'ANSWER_ATTRIBUTION_VIOLATION', async () => {
    await runLocalQaNetwork({ clientSameAs: true });
  }));

  results.push(await expectHalt('unparseable url value', 'ANSWER_ATTRIBUTION_VIOLATION', async () => {
    await runLocalQaNetwork({ unparseableUrl: true });
  }));

  results.push(await captureCase('client named in answer text still passes', async () => {
    await runLocalQaNetwork({ clientInText: true });
    return 'pass' as const;
  }));

  results.push(await captureCase('pooled local_qa site is out of the rule scope', async () => {
    await runLocalQaNetwork({ pooled: true, answerAuthor: true, answerUrl: true, authorNode: true, authorRef: true, clientSameAs: true, unparseableUrl: true });
    return 'pass' as const;
  }));

  results.push(await expectHalt('dilutor manifest client link to another origin', 'CLIENT_ORIGIN_VIOLATION', async () => {
    await runLocalQaNetwork({ manifestClientUrl: 'https://blog.client.example/' });
  }));

  results.push(await expectHalt('DILUTOR_LEDGER_MISSING', 'DILUTOR_LEDGER_MISSING', async () => {
    await runLocalQaNetwork({ manifestDilutorUrl: 'https://other-dilutor.example/' });
  }));

  results.push(await expectHalt('SITEMAP_OR_ROBOTS_INVALID', 'SITEMAP_OR_ROBOTS_INVALID', async () => {
    reset();
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { invalidSitemap: true })));
  }));

  results.push(await captureCase('INSUFFICIENT_SITES', async () => {
      reset();
      writeBaseConfig({
        sites: [{ site_id: 'site-1', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ' }]
      });
      const site = makeSite('site-1');
      await faviconize(site, 'site-1');
      await runPerSite(perSiteHandoff('site-1', site));
      const result = await runNetworkComparison(networkHandoff([join(site, '08-audit', 'per-site-comparison-payload.json')], 'one-site')) as { overall_status: string; halt_code: string };
      return result.overall_status === 'skipped' && result.halt_code === 'INSUFFICIENT_SITES' ? 'pass' : fail("result.overall_status === 'skipped' && result.halt_code === 'INSUFFICIENT_SITES'");
  }));

  results.push(await expectHalt('WEAVE_MANIFEST_MISSING', 'WEAVE_MANIFEST_MISSING', async () => {
    reset();
    const site = makeSite('site-1');
    rmSync(join(site, '04-content', 'weave-manifest.json'));
    await runPerSite(perSiteHandoff('site-1', site));
  }));

  // audit-route-steps: validatePostAudit runs after the runner writes
  // outputs.log_path, so a log_path colliding with deploy-readiness.json
  // leaves a schema-invalid emitted artifact and the real run halts
  // POST_AUDIT_VALIDATION_FAILED without any removed entry point.
  results.push(await expectHalt('POST_AUDIT_VALIDATION_FAILED', 'POST_AUDIT_VALIDATION_FAILED', async () => {
    reset();
    const site = makeSite('site-1');
    const handoff = perSiteHandoff('site-1', site);
    handoff.outputs.site_audit_dir = join(site, '08-audit');
    handoff.outputs.log_path = join(site, '08-audit', 'deploy-readiness.json');
    await runPerSite(handoff);
  }));

  // audit-route-steps criterion 2: an absent network_config_path must halt
  // MISSING_INPUTS naming the field, not resolve to the repo root and crash
  // EISDIR inside readConfig; the runner still writes its failure log at
  // outputs.log_path.
  results.push(await captureCase('MISSING_INPUTS when network_config_path absent (per-site)', async () => {
      reset();
      const site = makeSite('site-1');
      const handoff = perSiteHandoff('site-1', site);
      delete (handoff.inputs as { network_config_path?: string }).network_config_path;
      try {
        await runPerSite(handoff);
      } catch (error) {
        if (!(error instanceof AuditHalt) || error.code !== 'MISSING_INPUTS' || !error.message.includes('network_config_path')) throw error;
        const log = readJsonFile<{ status?: string; halt_code?: string }>(join(site, '08-audit.log.json'));
        return log.status === 'failed' && log.halt_code === 'MISSING_INPUTS' ? 'pass' : fail("log.status === 'failed' && log.halt_code === 'MISSING_INPUTS'");
      }
      fail('runPerSite did not halt');
  }));

  results.push(await captureCase('MISSING_INPUTS when network_config_path absent (network-comparison)', async () => {
      reset();
      const handoff = networkHandoff([], 'missing-config');
      delete (handoff.inputs as { network_config_path?: string }).network_config_path;
      try {
        await runNetworkComparison(handoff);
      } catch (error) {
        if (!(error instanceof AuditHalt) || error.code !== 'MISSING_INPUTS' || !error.message.includes('network_config_path')) throw error;
        const log = readJsonFile<{ status?: string; halt_code?: string }>(join(tempRoot, 'network-missing-config.log.json'));
        return log.status === 'failed' && log.halt_code === 'MISSING_INPUTS' ? 'pass' : fail("log.status === 'failed' && log.halt_code === 'MISSING_INPUTS'");
      }
      fail('runNetworkComparison did not halt');
  }));

  // audit-route-steps criterion 3 (review F1): the same emitted-artifact schema
  // refusal must hold through the network-comparison runner. Its runner writes
  // outputs.log_path after network-comparison.json and before validatePostAudit,
  // so colliding log_path leaves a schema-invalid comparison document.
  results.push(await expectHalt('POST_AUDIT_VALIDATION_FAILED network-comparison', 'POST_AUDIT_VALIDATION_FAILED', async () => {
    reset();
    const site1 = makeSite('site-1');
    const site2 = makeSite('site-2', { pages: 2 });
    await faviconize(site1, 'site-1');
    await faviconize(site2, 'site-2');
    await runPerSite(perSiteHandoff('site-1', site1));
    await runPerSite(perSiteHandoff('site-2', site2));
    const handoff = networkHandoff([
      join(site1, '08-audit', 'per-site-comparison-payload.json'),
      join(site2, '08-audit', 'per-site-comparison-payload.json')
    ], 'post-audit-collision');
    handoff.outputs.log_path = join(tempRoot, 'network-post-audit-collision', 'network-comparison.json');
    await runNetworkComparison(handoff);
  }));

  // audit-route-steps criterion 3 (review F1): an uncalibrated threshold halts
  // through each public runner before any check runs. Per-site proves it with
  // the archived failure readiness carrying zero check results; the network
  // runner proves it with no network-comparison.json emitted.
  results.push(await captureCase('THRESHOLDS_NOT_CALIBRATED before checks (per-site)', async () => {
      reset();
      writeBaseConfig({ url_slug_jaccard_threshold: 'RECOMMENDED_DEFAULT_PENDING_CALIBRATION' });
      const site = makeSite('site-1');
      try {
        await runPerSite(perSiteHandoff('site-1', site));
      } catch (error) {
        if (!(error instanceof AuditHalt) || error.code !== 'THRESHOLDS_NOT_CALIBRATED') throw error;
        const readiness = readJsonFile<{ overall_status?: string; checks?: unknown[] }>(join(site, '08-audit.failed.event-0', 'deploy-readiness.json'));
        return readiness.overall_status === 'fail' && Array.isArray(readiness.checks) && readiness.checks.length === 0 ? 'pass' : fail("readiness.overall_status === 'fail' && checks === []");
      }
      fail('runPerSite did not halt');
  }));

  results.push(await captureCase('THRESHOLDS_NOT_CALIBRATED before checks (network-comparison)', async () => {
      reset();
      writeBaseConfig({ url_slug_jaccard_threshold: 'RECOMMENDED_DEFAULT_PENDING_CALIBRATION' });
      const handoff = networkHandoff([], 'uncalibrated');
      try {
        await runNetworkComparison(handoff);
      } catch (error) {
        if (!(error instanceof AuditHalt) || error.code !== 'THRESHOLDS_NOT_CALIBRATED') throw error;
        const log = readJsonFile<{ status?: string; halt_code?: string }>(join(tempRoot, 'network-uncalibrated.log.json'));
        return log.status === 'failed' && log.halt_code === 'THRESHOLDS_NOT_CALIBRATED' && !existsSync(join(tempRoot, 'network-uncalibrated', 'network-comparison.json')) ? 'pass' : fail('failed log halt_code and no emitted comparison');
      }
      fail('runNetworkComparison did not halt');
  }));

  // D8: a frozen 0.3.0 ledger is refused before any check runs.
  results.push(await expectHalt('AUDIT_CONTRACT_REFUSED on a frozen 0.3.0 ledger', 'AUDIT_CONTRACT_REFUSED', async () => {
    reset();
    writeLedger('0.3.0');
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1')));
  }));

  // C18/D10: renderer contract end to end: 0.4.0 ledger, build record required,
  // payload 3.1.0 with build_record_hash, tokens-<hash> slug, identity binding pass.
  results.push(await captureCase('renderer contract payload and identity binding', async () => {
      reset();
      writeBaseConfig({
        geography: { region: 'AZ', country: 'US' },
        sites: [
          { site_id: 'site-1', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ', entity_intake: { streetAddress: '4411 E Speedway Blvd', addressLocality: 'Tucson', addressRegion: 'AZ', addressCountry: 'US', postalCode: '85712', telephone: '+15205550117', relationship_to_client: 'authorized_partner' } },
          { site_id: 'site-2', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ' }
        ]
      });
      const site1 = makeSite('site-1');
      const site2 = makeSite('site-2', { pages: 2 });
      const favicon1 = await faviconize(site1, 'site-1');
      await faviconize(site2, 'site-2');
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      const payload = readJsonFile<Payload>(join(site1, '08-audit', 'per-site-comparison-payload.json'));
      const record = readJsonFile<{ input_hashes: { tokens: string } }>(join(site1, '07-build', 'build-record.json'));
      const recordHash = sha256(readFileSync(join(site1, '07-build', 'build-record.json'), 'utf8'));
      const comparison = await runNetworkComparison(networkHandoff([
        join(site1, '08-audit', 'per-site-comparison-payload.json'),
        join(site2, '08-audit', 'per-site-comparison-payload.json')
      ], 'renderer-pass')) as { overall_status: string };
      const favicon = (payload as unknown as { favicon?: { mark_id: string; linked_href: string; linked_sha256: string } | null }).favicon;
      if (!(payload._schema_version === '3.2.0'
        && payload.source_artifact_hashes.build_record_hash === recordHash
        && payload.source_artifact_hashes.favicon_assignment_hash === sha256(readFileSync(join(site1, '07-build', 'favicon-assignment.json'), 'utf8'))
        && payload.design_system_slug === 'tokens-' + record.input_hashes.tokens.slice(0, 12)
        && favicon !== null && favicon !== undefined
        && favicon.mark_id === favicon1.mark_id
        && favicon.linked_href === '/favicon.png'
        && favicon.linked_sha256 === favicon1.linked_sha256
        && comparison.overall_status === 'pass')) {
        fail("payload._schema_version === '3.2.0' && build_record_hash && favicon_assignment_hash && design_system_slug && favicon triple && comparison pass");
      }
  }));

  results.push(await expectHalt('IDENTITY_BINDING_MISMATCH', 'IDENTITY_BINDING_MISMATCH', async () => {
    reset();
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { tamperBindingHash: true })));
  }));

  // audit-ledger-seed C1: a network calibrated after planning differs from the
  // plan-time config only in non-identity fields; each site's schema and
  // JSON-LD binding still verify because the audit re-derives from the ledger's
  // recorded config_hash, not the live hash (#384).
  results.push(await captureCase('identity binding passes after non-identity config edit', async () => {
    reset();
    writeLedger('0.4.0', [ledgerSiteRow('site-1', 'built'), ledgerSiteRow('site-2', 'built')]);
    const site1 = makeSite('site-1', { ldBinding: true });
    const site2 = makeSite('site-2', { pages: 2, ldBinding: true });
    await faviconize(site1, 'site-1');
    await faviconize(site2, 'site-2');
    const config = readJsonFile<Record<string, unknown>>(configPath);
    writeJson(configPath, {
      ...config,
      lighthouse_sample_size_per_site: 12,
      sitemap_lastmod_band_days_min: 45,
      drip_cadence: { min_days_between_sends: 3 }
    });
    const first = await runPerSite(perSiteHandoff('site-1', site1)) as { overall_status: string };
    const second = await runPerSite(perSiteHandoff('site-2', site2)) as { overall_status: string };
    const comparison = await runNetworkComparison(networkHandoff([
      join(site1, '08-audit', 'per-site-comparison-payload.json'),
      join(site2, '08-audit', 'per-site-comparison-payload.json')
    ], 'drifted-config')) as { overall_status: string };
    if (!(first.overall_status === 'pass' && second.overall_status === 'pass' && comparison.overall_status === 'pass')) {
      fail('drifted network audit passes for every site');
    }
  }));

  // audit-ledger-seed C2: identity inputs stay live — a post-plan edit to
  // target_city, a region override, entity intake or persona_id still halts
  // IDENTITY_BINDING_MISMATCH naming the site.
  results.push(await captureCase('identity binding halts on identity edits', async () => {
    const edits: Array<{ name: string; apply: (siteRoot: string) => void }> = [
      { name: 'target_city', apply: () => {
        const config = readJsonFile<{ sites: Array<Record<string, unknown>> }>(configPath);
        config.sites[0].target_city = 'Sierra Vista';
        writeJson(configPath, config);
      } },
      { name: 'region override', apply: () => {
        const config = readJsonFile<{ sites: Array<Record<string, unknown>> }>(configPath);
        config.sites[0].region = 'WA';
        writeJson(configPath, config);
      } },
      { name: 'entity_intake', apply: () => {
        const config = readJsonFile<{ sites: Array<Record<string, unknown>> }>(configPath);
        config.sites[0].entity_intake = { streetAddress: '4411 E Speedway Blvd', addressLocality: 'Tucson', addressRegion: 'AZ', addressCountry: 'US', postalCode: '85712', telephone: '+15205550117', relationship_to_client: 'authorized_partner' };
        writeJson(configPath, config);
      } },
      { name: 'persona_id', apply: (siteRoot) => {
        const personaPath = join(siteRoot, '01-persona', 'persona.json');
        writeJson(personaPath, { ...readJsonFile<Record<string, unknown>>(personaPath), persona_id: 'persona-renamed' });
      } }
    ];
    for (const edit of edits) {
      reset();
      const siteRoot = makeSite('site-1');
      edit.apply(siteRoot);
      try {
        await runNamedCheck('check-schema-validity', perSiteHandoff('site-1', siteRoot));
      } catch (error) {
        if (error instanceof AuditHalt && error.code === 'IDENTITY_BINDING_MISMATCH' && error.message.includes('site-1')) continue;
        throw error;
      }
      fail(`identity binding held after ${edit.name} edit`);
    }
  }));

  // audit-ledger-seed C3: the seed source is the ledger's config_hash; a
  // missing or non-string field halts naming it, with no live-config fallback.
  results.push(await expectHalt('missing config_hash halts naming the field', 'IDENTITY_BINDING_MISMATCH', async () => {
    reset();
    const siteRoot = makeSite('site-1');
    const ledger = readJsonFile<Record<string, unknown>>(ledgerPath);
    delete ledger.config_hash;
    writeJson(ledgerPath, ledger);
    await runNamedCheck('check-schema-validity', perSiteHandoff('site-1', siteRoot));
  }, 'config_hash'));

  results.push(await expectHalt('non-string config_hash halts naming the field even when the live hash would match', 'IDENTITY_BINDING_MISMATCH', async () => {
    reset();
    // The site is bound under the live config hash, so a live-hash audit would
    // accept it; only the ledger-seed rule reaches the field check.
    const liveHash = sha256(stableJsonForHash(readJsonFile<object>(configPath) as never));
    writeJson(ledgerPath, { ...readJsonFile<Record<string, unknown>>(ledgerPath), config_hash: liveHash });
    const siteRoot = makeSite('site-1');
    writeJson(ledgerPath, { ...readJsonFile<Record<string, unknown>>(ledgerPath), config_hash: 42 });
    await runNamedCheck('check-schema-validity', perSiteHandoff('site-1', siteRoot));
  }, 'config_hash'));

  // audit-ledger-seed C4: the binding check reads only — config, ledger and
  // schema bytes are identical across a drifted-config run.
  results.push(await captureCase('identity binding audit writes no config, ledger or schema bytes', async () => {
    reset();
    const siteRoot = makeSite('site-1');
    const config = readJsonFile<Record<string, unknown>>(configPath);
    writeJson(configPath, { ...config, drip_cadence: { min_days_between_sends: 3 } });
    const schemaPath = join(siteRoot, '02-schema', 'schema.json');
    const before = [configPath, ledgerPath, schemaPath].map((path) => readFileSync(path, 'utf8'));
    const check = await runNamedCheck('check-schema-validity', perSiteHandoff('site-1', siteRoot)) as { status: string };
    const after = [configPath, ledgerPath, schemaPath].map((path) => readFileSync(path, 'utf8'));
    if (!(check.status === 'pass' && JSON.stringify(before) === JSON.stringify(after))) {
      fail('drifted-config check passed with ledger, config and schema byte-identical');
    }
  }));

  results.push(await expectHalt('MISSING_INPUTS renderer build record', 'MISSING_INPUTS', async () => {
    reset();
    const site = makeSite('site-1');
    rmSync(join(site, '07-build', 'build-record.json'));
    await runPerSite(perSiteHandoff('site-1', site));
  }));

  results.push(await captureCase('audit source serves pages over http, no file urls', () => {
    if (readFileSync(join('.', '.claude', 'skills', 'test-audit-satellite-network', 'scripts', 'audit-core.ts'), 'utf8').includes('file://')) fail("readFileSync(join('.', '.claude', 'skills', 'test-audit-satellite-network', 'scripts', 'audit-core.ts'), 'utf8').includes('file://')");
  }));

  // brief-5 negative gaps for the rendered-review gate and batch lane.
  results.push(await captureCase('site review without evidence rejected by its parser', async () => {
      try {
        const mod = await import('../../_shared/libraries/satellite-review-records');
        mod.parseSiteReviewValue({
          _schema_version: '1.0.0',
          site_id: 'site-1',
          build_record_hash: sha256('x'),
          dist_tree_hash: sha256('y'),
          capture_manifest_hash: sha256('z'),
          review_session_id: 's1',
          p1: [{ url_path: '/', width: 360, result: 'fail', evidence: [] }],
          result: 'fail',
          findings: []
        });
        fail('parseSiteReviewValue did not throw');
      } catch (error) {
        if (!(error instanceof Error && error.message.includes('SITE_REVIEW_INVALID'))) throw error;
      }
  }));

  // A handoff with 11 site units must be refused before judgment: the
  // batch-lane cap validation fails create, and the worker skill documents
  // the same refusal.
  results.push(await captureCase('eleven-site handoff refused', () => {
      const dir = join(tempRoot, 'batch-cap');
      mkdirSync(dir, { recursive: true });
      const manifestPath = join(dir, 'review-manifest.yaml');
      const assignmentsPath = join(dir, 'batch-assignments.yaml');
      const ids = Array.from({ length: 11 }, (_, i) => 'site-' + (i + 1));
      const nl = String.fromCharCode(10);
      writeText(manifestPath, [
        'blueprint: satellite-network-v2',
        'output_dir: /seo/satellite-network/' + REVIEW_GAP_NETWORK,
        'units_per_batch: 10',
        'units:',
        ...ids.map((id) => '  - unit_id: ' + id + nl + '    unit_type: site' + nl + '    path: ' + id + '/08-review/site-review.json'),
        ''
      ].join(nl));
      writeText(assignmentsPath, 'batches:' + nl + '  - batch_id: 1' + nl + '    unit_ids: [' + ids.join(', ') + ']' + nl);
      writeText(join(dir, 'objective.md'), '# review' + nl);
      const proc = Bun.spawnSync({
        cmd: [
          'bun',
          '.claude/skills/_shared/scripts/batch-lane.ts',
          'create',
          '/' + '.temp/test-audit-satellite-network/batch-cap/review-manifest.yaml',
          '/' + '.temp/test-audit-satellite-network/batch-cap/batch-assignments.yaml',
          '/' + '.temp/test-audit-satellite-network/batch-cap/handoffs',
          'rendered-review',
          '1',
          '/' + '.temp/test-audit-satellite-network/batch-cap/objective.md',
          '/.spec/testing/logs/test-rendered-satellite-batch',
          'network-rendered-review',
          'test-rendered-satellite-batch'
        ],
        stdout: 'pipe',
        stderr: 'pipe'
      });
      return proc.exitCode !== 0 ? 'pass' : fail('proc.exitCode !== 0');
  }));

  results.push(await expectVerifyGapHalt('page_content finding leaves no envelope', 'PAGE_CONTENT_REPAIR_REQUIRED', {
    'site-1': [{ kind: 'page_content', url_path: '/', failure: 'thin hero copy' }]
  }, true));

  results.push(await expectVerifyGapHalt('unknown finding kind leaves no envelope', 'SITE_REVIEW_INVALID', {
    'site-1': [{ kind: 'bogus_kind' }]
  }, true));

  // ---------- rendered-review prep (brief-2, recovered by brief-7) ----------

  results.push(await captureCase('rendered-review prep captures page set and writes manifests plus handoffs', () => withCaptureStub(async () => {
      try {
        const { networkId, networkRoot, controlRoot } = reviewNet('capture-2026-q2');
        await writeReviewNetwork(networkId, controlRoot, [
          {
            siteId: 'site-1',
            pages: [
              { url_path: '/', page_kind: 'home' },
              { url_path: '/about', page_kind: 'about' },
              { url_path: '/posts/a', page_kind: 'article', depth: 2 },
              { url_path: '/posts/b', page_kind: 'article', depth: 2 }
            ]
          },
          {
            siteId: 'site-2',
            pages: [{ url_path: '/', page_kind: 'home' }],
            with404: false
          }
        ]);
        const outcome = await prepareRenderedReview(networkId);
        if (outcome.units !== 3 || outcome.handoffs.length !== 1) fail('outcome.units !== 3 || outcome.handoffs.length !== 1');

        const m1 = captureManifest(networkRoot, 'site-1');
        if (m1._schema_version !== '1.0.0' || m1.site_id !== 'site-1') fail("m1._schema_version !== '1.0.0' || m1.site_id !== 'site-1'");
        if (!/^[0-9a-f]{64}$/.test(m1.build_record_hash) || !/^[0-9a-f]{64}$/.test(m1.dist_tree_hash)) fail('!/^[0-9a-f]{64}$/.test(m1.build_record_hash) || !/^[0-9a-f]{64}$/.test(m1.dist_tree_hash)');
        const paths = m1.pages.map((page) => page.url_path);
        const expected = ['/', '/about', '/posts/a', '/404'];
        if (JSON.stringify(paths) !== JSON.stringify(expected)) fail('JSON.stringify(paths) !== JSON.stringify(expected)');
        for (const page of m1.pages) {
          const slug = page.url_path === '/' ? 'home' : page.url_path === '/404' ? '404' : page.url_path.slice(1).replace(/\//g, '-');
          for (const capture of page.captures) {
            const stem = slug + '-' + capture.width + (capture.state === 'default' ? '' : '-' + capture.state);
            if (capture.png !== stem + '.png') fail("capture.png !== stem + '.png'");
            if (capture.measured_json !== stem + '.json') fail("capture.measured_json !== stem + '.json'");
            const capDir = join(networkRoot, 'site-1', '08-review', 'capture');
            if (!existsSync(join(capDir, capture.png)) || !existsSync(join(capDir, capture.measured_json))) fail('!existsSync(join(capDir, capture.png)) || !existsSync(join(capDir, capture.measured_json))');
            if (capture.png_sha256 !== sha256(readFileSync(join(capDir, capture.png)))) fail('capture.png_sha256 !== sha256(readFileSync(join(capDir, capture.png)))');
          }
        }
        if (m1.pages[2].page_kind !== 'article' || m1.pages[3].page_kind !== 'not_found') fail("m1.pages[2].page_kind !== 'article' || m1.pages[3].page_kind !== 'not_found'");

        const m2 = captureManifest(networkRoot, 'site-2');
        if (JSON.stringify(m2.pages.map((page) => page.url_path)) !== JSON.stringify(['/'])) fail("JSON.stringify(m2.pages.map((page) => page.url_path)) !== JSON.stringify(['/'])");

        const manifest = reviewManifest(networkRoot);
        if (manifest.blueprint !== 'satellite-network-v2' || manifest.units_per_batch !== 10) fail("manifest.blueprint !== 'satellite-network-v2' || manifest.units_per_batch !== 10");
        if (manifest.output_dir !== '/seo/satellite-network/' + networkId) fail("manifest.output_dir !== '/seo/satellite-network/' + networkId");
        if (manifest.units.map((unit) => unit.unit_id).join(',') !== 'site-1,site-2,network-variety') fail("manifest.units.map((unit) => unit.unit_id).join(',') !== 'site-1,site-2,network-variety'");
        if (manifest.units.slice(0, 2).some((unit) => 'review_only' in unit || unit.unit_type !== 'site') || manifest.units[2].unit_type !== 'network-variety') fail('site units lost unit_type or gained review_only');
        if (manifest.units[0].path !== 'site-1/08-review/site-review.json') fail("manifest.units[0].path !== 'site-1/08-review/site-review.json'");
        if (manifest.units[0].spec_path !== 'seo/satellite-network/' + networkId + '/site-1/08-review/capture/manifest.json') fail("manifest.units[0].spec_path !== 'seo/satellite-network/' + networkId + '/site-1/08-review/capture/manifest.json'");

        const assignments = reviewAssignments(networkRoot);
        if (assignments.batches.length !== 1 || JSON.stringify(assignments.batches[0].unit_ids) !== JSON.stringify(['site-1', 'site-2', 'network-variety'])) fail('assignments batch units: ' + JSON.stringify(assignments.batches[0]?.unit_ids));
        if (!existsSync(join(networkRoot, '08-review', 'review-objective.md'))) fail("!existsSync(join(networkRoot, '08-review', 'review-objective.md'))");

        const handoffFiles = reviewHandoffs(networkRoot);
        if (handoffFiles.length !== 1) fail('handoffFiles.length !== 1');
        const handoff = readJsonFile<Record<string, unknown>>(join(networkRoot, '08-review', 'handoffs', handoffFiles[0]));
        if (handoff.phase !== 'network-rendered-review' || handoff.skill !== 'test-rendered-satellite-batch' || `${String(handoff.id)}.json` !== reviewHandoffName(networkId, 1, 1)) fail('wrong rendered-review phase, skill or first-round ID');
        const items = ((handoff.work as Record<string, unknown>).items ?? []) as Array<Record<string, unknown>>;
        if (items.length !== 3) fail('items.length !== 3');
        if (!String(items[0].output_path).endsWith('site-1/08-review/site-review.json')) fail("!String(items[0].output_path).endsWith('site-1/08-review/site-review.json')");
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  })));

  results.push(await captureCase('rendered-review prep isolates scratch across networks', () => withCaptureStub(async () => {
    try {
      const scratchPaths: string[] = [];
      for (const label of ['scratch-one-2026-q2', 'scratch-two-2026-q2']) {
        const { networkId, controlRoot } = reviewNet(label);
        await writeReviewNetwork(networkId, controlRoot, [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }]);
        const { handoffs } = await prepareRenderedReview(networkId);
        if (handoffs.length !== 1) fail('expected one rendered-review handoff for ' + networkId);
        const handoff = readJsonFile<ParsedHandoff>(resolveRepoPathField(handoffs[0]));
        const scratchDir = handoff.outputs?.scratch_dir;
        if (scratchDir !== `.temp/batch-scratch/${handoff.id}/`) fail('scratch does not match the emitted id: ' + handoff.id);
        scratchPaths.push(scratchDir);
      }
      if (new Set(scratchPaths).size !== scratchPaths.length) fail('distinct networks share scratch: ' + scratchPaths.join(', '));
    } finally {
      cleanupReviewNets();
    }
  })));

  results.push(await captureCase('rendered-review prep captures / when another page precedes it', () => withCaptureStub(async () => {
      try {
        const { networkId, networkRoot, controlRoot } = reviewNet('home-order-2026-q2');
        await writeReviewNetwork(networkId, controlRoot, [
          {
            siteId: 'site-1',
            pages: [
              { url_path: '/later', page_kind: 'about' },
              { url_path: '/', page_kind: 'home' }
            ]
          },
          {
            siteId: 'site-2',
            pages: [{ url_path: '/', page_kind: 'home' }]
          }
        ]);
        const outcome = await prepareRenderedReview(networkId);
        if (outcome.units !== 3) fail('outcome.units !== 3');
        const m1 = captureManifest(networkRoot, 'site-1');
        if (m1.pages[0].url_path !== '/' || m1.pages[0].page_kind !== 'home') fail("m1.pages[0].url_path !== '/' || m1.pages[0].page_kind !== 'home'");
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  })));

  results.push(await captureCase('rendered-review prep splits 23 sites into 3 handoffs and reprep reviews afresh', () => withCaptureStub(async () => {
      try {
        const { networkId, networkRoot, controlRoot } = reviewNet('batch23-2026-q2');
        await writeReviewNetwork(networkId, controlRoot, Array.from({ length: 23 }, (_, index) => ({
          siteId: 'site-' + (index + 1),
          pages: [{ url_path: '/', page_kind: 'home' }]
        })));
        const first = await prepareRenderedReview(networkId);
        if (first.handoffs.length !== 3 || first.units !== 24) fail('first.handoffs.length !== 3 || first.units !== 24');
        const assignments = reviewAssignments(networkRoot);
        const counts = assignments.batches.map((batch) => batch.unit_ids.length);
        if (JSON.stringify(counts) !== JSON.stringify([10, 10, 4])) fail('JSON.stringify(counts) !== JSON.stringify([10, 10, 4])');
        if (assignments.batches[0].unit_ids[0] !== 'site-1' || assignments.batches[2].unit_ids[2] !== 'site-23') fail("assignments.batches[0].unit_ids[0] !== 'site-1' || assignments.batches[2].unit_ids[2] !== 'site-23'");
        const expectedIds = [1, 2, 3].map((batch) => reviewHandoffName(networkId, 1, batch));
        if (JSON.stringify(reviewHandoffs(networkRoot)) !== JSON.stringify(expectedIds)) fail('JSON.stringify(reviewHandoffs(networkRoot)) !== JSON.stringify(expectedIds)');

        // Mark one review done, change another site's dist, reprep: every
        // affected site is emitted again (existing reviews never suppress).
        writeJson(join(networkRoot, 'site-1', '08-review', 'site-review.json'), { marker: 'reviewed' });
        const hashBefore = captureManifest(networkRoot, 'site-2').dist_tree_hash;
        appendFileSync(join(networkRoot, 'site-2', '07-build', 'dist', 'index.html'), '<!--rebuilt-->');
        rebindRecordDist(join(networkRoot, 'site-2'));
        const second = await prepareRenderedReview(networkId);
        if (second.handoffs.length !== 3 || second.units !== 24) fail('second.handoffs.length !== 3 || second.units !== 24');
        if (second.handoffs.some((file, index) => basename(file) !== reviewHandoffName(networkId, 2, index + 1))) fail('second prep did not emit the three round-2 handoffs');
        const units2 = reviewManifest(networkRoot).units;
        if (units2.length !== 24) fail('units2.length !== 24');
        if (units2.find((unit) => unit.unit_id === 'site-1')?.review_only !== true) fail("units2.find((unit) => unit.unit_id === 'site-1')?.review_only !== true");
        if (units2.some((unit) => unit.unit_id !== 'site-1' && 'review_only' in unit)) fail("units2.some((unit) => unit.unit_id !== 'site-1' && 'review_only' in unit)");
        const items = second.handoffs
          .flatMap((file) => readJsonFile<{ work: { items: Array<Record<string, unknown>> } }>(file).work.items);
        if (items.length !== 24) fail('items.length !== 24');
        if (!items.some((item) => item.unit_id === 'site-1' && item.review_only === true)) fail("!items.some((item) => item.unit_id === 'site-1' && item.review_only === true)");
        if (captureManifest(networkRoot, 'site-2').dist_tree_hash === hashBefore) fail("captureManifest(networkRoot, 'site-2').dist_tree_hash === hashBefore");
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  })));

  results.push(await captureCase('rendered-review prep resumes on a matching fingerprint, skips capture and emits r2 handoffs only for unfinished units', () => withCaptureStub(async () => {
      try {
        const { networkId, networkRoot, controlRoot } = reviewNet('resume-2026-q2');
        await writeReviewNetwork(networkId, controlRoot, [
          { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
          { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
        ]);
        const first = await prepareRenderedReview(networkId);
        if (first.units !== 3 || first.handoffs.length !== 1) fail('first.units/handoffs: ' + first.units + '/' + first.handoffs.length);
        const requestPath = join(networkRoot, '08-review', 'request.json');
        if (!existsSync(requestPath)) fail('!existsSync(requestPath)');
        const request1 = readJsonFile<{ request_id: string; requirements_fingerprint: string }>(requestPath);
        if (!/^sha256:[0-9a-f]{64}$/.test(request1.request_id)) fail('!/^sha256:[0-9a-f]{64}$/.test(request1.request_id)');
        if (!/^[0-9a-f]{64}$/.test(request1.requirements_fingerprint)) fail('!/^[0-9a-f]{64}$/.test(request1.requirements_fingerprint)');
        const manifestBytes = readFileSync(join(networkRoot, '08-review', 'review-manifest.yaml'));

        // Emulated round-1 workers: site-1 passes its review (complete),
        // site-2 writes a review but never reports (unfinished-with-file).
        await writeFreshSiteReview(networkId, 'site-1', { result: 'pass', findings: [] });
        await writeFreshSiteReview(networkId, 'site-2', { result: 'pass', findings: [] });
        const handoff1 = join(networkRoot, '08-review', 'handoffs', reviewHandoffName(networkId, 1, 1));
        const log1 = join(networkRoot, '08-review', 'resume-log-1.md');
        writeText(log1, [
          '---',
          'skill: test-rendered-satellite-batch',
          'result: PARTIAL',
          'coverage:',
          '  residue:',
          '    - unfinished units remain',
          'units:',
          '  - unit_id: site-1',
          '    result: done',
          '    outputs: ["/seo/satellite-network/' + networkId + '/site-1/08-review/site-review.json"]',
          '    findings: []',
          '  - unit_id: site-2',
          '    result: not_run',
          '    outputs: []',
          '    findings: []',
          '  - unit_id: network-variety',
          '    result: not_run',
          '    outputs: []',
          '    findings: []',
          '---',
          '',
          '# log body',
        ].join('\n'));
        evaluateAttempt(handoff1, log1);

        const manifestMtimes = new Map(['site-1', 'site-2'].map((siteId) => [
          siteId,
          statSync(join(networkRoot, siteId, '08-review', 'capture', 'manifest.json')).mtimeMs
        ]));
        const second = await prepareRenderedReview(networkId);
        if (second.units !== 2 || second.handoffs.length !== 1) fail('second.units/handoffs: ' + second.units + '/' + second.handoffs.length);
        const r2 = reviewHandoffs(networkRoot);
        const expectedHandoffs = [reviewHandoffName(networkId, 1, 1), reviewHandoffName(networkId, 2, 1)];
        if (JSON.stringify(r2) !== JSON.stringify(expectedHandoffs)) fail('resume must preserve round 1 and append round 2');
        const items = readJsonFile<{ work: { items: Array<Record<string, unknown>> } }>(
          join(networkRoot, '08-review', 'handoffs', reviewHandoffName(networkId, 2, 1))).work.items;
        if (items.length !== 2 || items[0].unit_id !== 'site-2' || items[0].review_only !== true || items[1].unit_id !== 'network-variety') fail('r2 items are not site-2 + network-variety');
        // Resume must not recapture: the stub would rewrite manifest.json.
        for (const siteId of ['site-1', 'site-2']) {
          if (statSync(join(networkRoot, siteId, '08-review', 'capture', 'manifest.json')).mtimeMs !== manifestMtimes.get(siteId)) fail("statSync(join(networkRoot, siteId, '08-review', 'capture', 'manifest.json')).mtimeMs !== manifestMtimes.get(siteId)");
        }
        // The request manifest is the frozen request record: review_only flags
        // stay as first written while the dispatch manifest narrows per round.
        const manifest2 = reviewManifest(networkRoot);
        if (!readFileSync(join(networkRoot, '08-review', 'review-manifest.yaml')).equals(manifestBytes)) fail("!readFileSync(join(networkRoot, '08-review', 'review-manifest.yaml')).equals(manifestBytes)");
        if (manifest2.units.some((unit) => 'review_only' in unit)) fail("manifest2.units.some((unit) => 'review_only' in unit)");
        const request2 = readJsonFile<{ request_id: string; requirements_fingerprint: string }>(requestPath);
        if (request2.request_id !== request1.request_id || request2.requirements_fingerprint !== request1.requirements_fingerprint) fail('request2.request_id !== request1.request_id || request2.requirements_fingerprint !== request1.requirements_fingerprint');

        // Completing site-2 plus the variety unit drains the request: the
        // third prep emits nothing.
        await writeNetworkVarietyFindings(networkId, ['site-1', 'site-2']);
        const log2 = join(networkRoot, '08-review', 'resume-log-2.md');
        writeText(log2, [
          '---',
          'skill: test-rendered-satellite-batch',
          'result: DONE',
          'coverage: complete',
          'units:',
          '  - unit_id: site-2',
          '    result: done',
          '    outputs: ["/seo/satellite-network/' + networkId + '/site-2/08-review/site-review.json"]',
          '    findings: []',
          '  - unit_id: network-variety',
          '    result: done',
          '    outputs: ["/seo/satellite-network/' + networkId + '/08-review/variety-findings.json"]',
          '    findings: []',
          '---',
          '',
          '# log body',
        ].join('\n'));
        evaluateAttempt(join(networkRoot, '08-review', 'handoffs', reviewHandoffName(networkId, 2, 1)), log2);
        const third = await prepareRenderedReview(networkId);
        if (third.units !== 0 || third.handoffs.length !== 0) fail('third.units !== 0 || third.handoffs.length !== 0');
        if (JSON.stringify(reviewHandoffs(networkRoot)) !== JSON.stringify(expectedHandoffs)) fail('drained request created or removed a handoff');
        appendFileSync(join(networkRoot, 'site-1', '08-review', 'site-review.json'), ' ');
        const fourth = await prepareRenderedReview(networkId);
        if (fourth.units !== 1 || fourth.handoffs.length !== 1) fail('fourth.units !== 1 || fourth.handoffs.length !== 1');
        const retry = readJsonFile<{ work: { items: Array<{ unit_id: string }> } }>(fourth.handoffs[0]);
        if (retry.work.items.length !== 1 || retry.work.items[0].unit_id !== 'site-1') fail("retry.work.items.length !== 1 || retry.work.items[0].unit_id !== 'site-1'");
        const store = readJsonFile<{ requests: Record<string, { units: Record<string, { disposition: string }> }> }>(join(networkRoot, '08-review', 'unit-outcomes.json'));
        if (Object.keys(store.requests).length !== 1 || store.requests[request1.request_id].units['site-2'].disposition !== 'complete') fail("Object.keys(store.requests).length !== 1 || store.requests[request1.request_id].units['site-2'].disposition !== 'complete'");
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  })));

  // Criterion 3/F1: the script's fixed-key units (~1KB serialized each) cannot
  // overflow a 10-page batch from real inputs, so the regroup loop is driven
  // at the function boundary with the manifest/assignment shape the script
  // itself writes plus a bulk payload field. Baseline prep publishes the
  // canonical assignments first; fitRegroup then bisects the oversized
  // candidate through the real fit CLI and rewrites only the candidate.
  results.push(await captureCase('rendered-review fit regroups an over-budget candidate batch and leaves the published assignments untouched', () => withCaptureStub(async () => {
      try {
        // Prep-only staging: stageReviewNetwork also writes site reviews,
        // which would mark every unit emitted-skip and void the fit drive.
        const { networkId, networkRoot, controlRoot } = reviewNet('fitregroup-2026-q2');
        // 9 sites + the unconditional network-variety unit = 10 units = one
        // handoff under the batch cap.
        await writeReviewNetwork(networkId, controlRoot, Array.from({ length: 9 }, (_, i) => ({
          siteId: 'site-' + (i + 1),
          pages: [{ url_path: '/', page_kind: 'home' }]
        })));
        await prepareRenderedReview(networkId);
        const canonical = join(networkRoot, '08-review', '_batch-assignments.yaml');
        const published = readFileSync(canonical, 'utf8');
        if (!published.includes('unit_ids:')) fail("!published.includes('unit_ids:')");
        if (reviewHandoffs(networkRoot).length !== 1) fail('reviewHandoffs(networkRoot).length !== 1');

        const probeDir = join(networkRoot, '08-review', 'fit-probe');
        const manifestPath = join(probeDir, 'manifest.yaml');
        const candidatePath = join(probeDir, '_batch-assignments.candidate.yaml');
        const notes = Array.from({ length: 26 }, () => 'n'.repeat(1000));
        const units = Array.from({ length: 10 }, (_, i) => ({
          unit_id: 'site-' + (i + 1),
          unit_type: 'site',
          path: 'site-' + (i + 1) + '/08-review/site-review.json',
          spec_path: 'seo/satellite-network/' + networkId + '/site-' + (i + 1) + '/08-review/capture/manifest.json',
          notes
        }));
        writeText(manifestPath, dumpYaml({
          blueprint: 'satellite-network-v2',
          output_dir: '/seo/satellite-network/' + networkId,
          units_per_batch: 10,
          units
        }, { lineWidth: 160, noRefs: true }));
        writeText(candidatePath, dumpYaml({
          batches: [{ batch_id: 1, unit_ids: units.map((unit) => unit.unit_id) }]
        }, { lineWidth: 160, noRefs: true }));

        const regrouped = fitRegroup(
          [
            resolve(repoRoot(), '.claude/skills/_shared/scripts/batch-lane.ts'),
            'fit',
            canonicalFixturePath(manifestPath),
            canonicalFixturePath(candidatePath),
            'test-rendered-satellite-batch',
            '--objective',
            canonicalFixturePath(join(networkRoot, '08-review', 'review-objective.md')),
            '--log-dir',
            '.spec/testing/logs/test-rendered-satellite-batch',
            '--phase',
            'network-rendered-review',
            '--id-prefix',
            'rendered-review',
            '--round',
            '1'
          ],
          [{ batch_id: 1, unit_ids: units.map((unit) => unit.unit_id) }],
          candidatePath
        );
        if (regrouped.length <= 1) fail('regrouped.length <= 1');
        const flat = regrouped.flatMap((batch) => batch.unit_ids);
        if (JSON.stringify(flat) !== JSON.stringify(units.map((unit) => unit.unit_id))) fail('JSON.stringify(flat) !== JSON.stringify(units.map((unit) => unit.unit_id))');
        if (regrouped.some((batch) => batch.unit_ids.length > 10)) fail('regrouped.some((batch) => batch.unit_ids.length > 10)');
        if (regrouped.map((batch) => batch.batch_id).join(',') !== regrouped.map((_, i) => i + 1).join(',')) fail("regrouped.map((batch) => batch.batch_id).join(',') !== regrouped.map((_, i) => i + 1).join(',')");
        // The candidate the loop leaves behind is the accepted partition; the
        // canonical file and its handoffs stay exactly as the earlier publish.
        const candidate = loadYaml(readFileSync(candidatePath, 'utf8')) as { batches: Array<{ unit_ids: string[] }> };
        if (JSON.stringify(candidate.batches.map((batch) => batch.unit_ids)) !== JSON.stringify(regrouped.map((batch) => batch.unit_ids))) fail('JSON.stringify(candidate.batches.map((batch) => batch.unit_ids)) !== JSON.stringify(regrouped.map((batch) => batch.unit_ids))');
        if (readFileSync(canonical, 'utf8') !== published) fail("readFileSync(canonical, 'utf8') !== published");
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  })));

  // Criterion 4/F1: a duplicated config site produces duplicate manifest
  // unit_ids, so the real prep run's fit refuses the candidate partition.
  // PrepHalt propagates, the candidate is removed, the published assignments
  // stay byte-identical and no new handoffs are emitted.
  results.push(await captureCase('rendered-review prep refusal removes the candidate and preserves the published assignments', () => withCaptureStub(async () => {
      try {
        const { networkId, networkRoot, controlRoot } = reviewNet('fitrefuse-2026-q2');
        await stageReviewNetwork(networkId, controlRoot, [
          { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
          { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
        ], {}, { prepare: true });
        const canonical = join(networkRoot, '08-review', '_batch-assignments.yaml');
        const published = readFileSync(canonical, 'utf8');
        const handoffsBefore = reviewHandoffs(networkRoot);

        const configFile = join(controlRoot, 'satellite-network-config.json');
        const config = readJsonFile<{ sites: Array<Record<string, unknown>> }>(configFile);
        config.sites.push(config.sites[0]);
        writeJson(configFile, config);
        try {
          await prepareRenderedReview(networkId);
          fail('prepareRenderedReview did not halt');
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          if (!message.includes('HALT: BATCH_FIT_REFUSED')) throw error;
        }
        if (existsSync(join(networkRoot, '08-review', '_batch-assignments.candidate.yaml'))) fail("existsSync(join(networkRoot, '08-review', '_batch-assignments.candidate.yaml'))");
        if (readFileSync(canonical, 'utf8') !== published) fail("readFileSync(canonical, 'utf8') !== published");
        if (JSON.stringify(reviewHandoffs(networkRoot)) !== JSON.stringify(handoffsBefore)) fail('JSON.stringify(reviewHandoffs(networkRoot)) !== JSON.stringify(handoffsBefore)');
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  })));

  results.push(await captureCase('rendered-review prep halts naming site and path when sitemap page is missing from dist', () => withCaptureStub(async () => {
      try {
        const { networkId, networkRoot, controlRoot } = reviewNet('missing-2026-q2');
        await writeReviewNetwork(networkId, controlRoot, [{
          siteId: 'site-1',
          pages: [{ url_path: '/', page_kind: 'home' }, { url_path: '/gone', page_kind: 'about' }]
        }]);
        rmSync(join(networkRoot, 'site-1', '07-build', 'dist', 'gone'), { recursive: true, force: true });
        rebindRecordDist(join(networkRoot, 'site-1'));
        try {
          await prepareRenderedReview(networkId);
          fail('prepareRenderedReview did not halt');
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          if (!(message.includes('SITEMAP_PAGE_MISSING') && message.includes('site-1') && message.includes('/gone'))) throw error;
        }
      } finally {
        cleanupReviewNets();
      }
  })));

  // Criterion 1: a dispatched prep run writes the handoff's outputs.log_path
  // itself as a DONE log whose inventory is literal repo paths, each accepted
  // by obligationSatisfied. Red on main: prepareRenderedReview takes no
  // handoff argument and writes no log.
  results.push(await captureCase('rendered-review prep writes the handoff log-facts log with literal-path inventory', () => withCaptureStub(async () => {
      try {
        const { networkId, networkRoot, controlRoot } = reviewNet('preplog-2026-q2');
        await writeReviewNetwork(networkId, controlRoot, [
          { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
          { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
        ]);
        const handoffPath = reviewPrepHandoff(networkId, controlRoot);
        const outcome = await prepareRenderedReview(networkId, handoffPath);
        if (outcome.units !== 3 || outcome.handoffs.length !== 1) fail('outcome.units !== 3 || outcome.handoffs.length !== 1');
        const logField = (readJsonFile<ParsedHandoff>(handoffPath).outputs as { log_path: string }).log_path;
        const logAbs = resolveRepoPathField(logField);
        if (!existsSync(logAbs)) fail('prep log missing at ' + logField);
        const facts = readLogFacts(logAbs, contextFromHandoff(readJsonFile<ParsedHandoff>(handoffPath), 'test-audit-satellite-network'));
        if (facts.outcome !== 'DONE' || facts.coverage.kind !== 'complete') fail("facts.outcome !== 'DONE' || facts.coverage.kind !== 'complete'");
        if (facts.inventory.some((entry) => !entry.startsWith('/') || entry.includes('*'))) fail('inventory entries must be literal repo paths: ' + facts.inventory.join(','));
        const expected = [
          '/seo/satellite-network/' + networkId + '/site-1/08-review/capture/manifest.json',
          '/seo/satellite-network/' + networkId + '/site-2/08-review/capture/manifest.json',
          '/seo/satellite-network/' + networkId + '/08-review/variety-spec.json',
          '/seo/satellite-network/' + networkId + '/08-review/variety-carry.json',
          '/seo/satellite-network/' + networkId + '/08-review/review-manifest.yaml',
          '/seo/satellite-network/' + networkId + '/08-review/request.json',
          '/seo/satellite-network/' + networkId + '/08-review/_batch-assignments.yaml',
          '/seo/satellite-network/' + networkId + '/08-review/review-objective.md',
          ...outcome.handoffs.map((file) => file.replace(scratchRoot + '/', '/'))
        ].sort();
        if (JSON.stringify([...facts.inventory].sort()) !== JSON.stringify(expected)) fail('inventory mismatch: ' + JSON.stringify(facts.inventory));
        for (const entry of facts.inventory) {
          if (!obligationSatisfied({ path: entry, source: 'log inventory', directory: false })) fail('obligationSatisfied refused ' + entry);
        }
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  })));

  // Criterion 2: resumed preps write the same log; the all-finished early
  // return lists the existing request artifacts and no new handoff, while a
  // re-opened unit's run lists the narrowed dispatch manifest it produced.
  results.push(await captureCase('rendered-review prep resume logs cover the finished, partial and drained states', () => withCaptureStub(async () => {
      try {
        const { networkId, networkRoot, controlRoot } = reviewNet('preplog-resume-2026-q2');
        await writeReviewNetwork(networkId, controlRoot, [
          { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
          { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
        ]);
        await prepareRenderedReview(networkId, reviewPrepHandoff(networkId, controlRoot));
        const logPath = join(networkRoot, '08-review', 'logs', 'prep.log.md');
        await writeFreshSiteReview(networkId, 'site-1', { result: 'pass', findings: [] });
        await writeFreshSiteReview(networkId, 'site-2', { result: 'pass', findings: [] });
        const log1 = join(networkRoot, '08-review', 'resume-log-1.md');
        writeText(log1, [
          '---', 'skill: test-rendered-satellite-batch', 'result: PARTIAL', 'coverage:',
          '  residue:', '    - unfinished units remain', 'units:',
          '  - unit_id: site-1',
          '    result: done',
          '    outputs: ["/seo/satellite-network/' + networkId + '/site-1/08-review/site-review.json"]',
          '    findings: []',
          '  - unit_id: site-2',
          '    result: not_run',
          '    outputs: []',
          '    findings: []',
          '  - unit_id: network-variety',
          '    result: not_run',
          '    outputs: []',
          '    findings: []',
          '---', '', '# log body'
        ].join('\n'));
        evaluateAttempt(join(networkRoot, '08-review', 'handoffs', reviewHandoffName(networkId, 1, 1)), log1);

        // Partial resume: site-2 and network-variety re-dispatch under r2;
        // the log names every existing artifact including the narrowed
        // _dispatch-manifest.yaml.
        const second = await prepareRenderedReview(networkId, reviewPrepHandoff(networkId, controlRoot));
        if (second.units !== 2 || second.handoffs.length !== 1) fail('second.units/handoffs: ' + second.units + '/' + second.handoffs.length);
        const facts2 = readLogFacts(logPath, contextFromHandoff(readJsonFile<ParsedHandoff>(join(controlRoot, '08-review-prep.json')), 'test-audit-satellite-network'));
        if (facts2.outcome !== 'DONE' || facts2.coverage.kind !== 'complete') fail('resume log not DONE/complete');
        for (const needed of [
          '/seo/satellite-network/' + networkId + '/08-review/_dispatch-manifest.yaml',
          second.handoffs[0].replace(scratchRoot + '/', '/')
        ]) {
          if (!facts2.inventory.includes(needed)) fail('resume inventory missing ' + needed);
        }
        if (facts2.inventory.some((entry) => entry.includes('*') || !existsSync(join(repoRoot(), entry.replace(/^\/+/, ''))))) fail('resume inventory names a pattern or a missing path');

        // Drained resume: every unit complete, emitUnits empty, log still DONE
        // with the surviving request artifacts and no handoff entry.
        await writeNetworkVarietyFindings(networkId, ['site-1', 'site-2']);
        const log2 = join(networkRoot, '08-review', 'resume-log-2.md');
        writeText(log2, [
          '---', 'skill: test-rendered-satellite-batch', 'result: DONE', 'coverage: complete', 'units:',
          '  - unit_id: site-2',
          '    result: done',
          '    outputs: ["/seo/satellite-network/' + networkId + '/site-2/08-review/site-review.json"]',
          '    findings: []',
          '  - unit_id: network-variety',
          '    result: done',
          '    outputs: ["/seo/satellite-network/' + networkId + '/08-review/variety-findings.json"]',
          '    findings: []',
          '---', '', '# log body'
        ].join('\n'));
        evaluateAttempt(join(networkRoot, '08-review', 'handoffs', reviewHandoffName(networkId, 2, 1)), log2);
        const third = await prepareRenderedReview(networkId, reviewPrepHandoff(networkId, controlRoot));
        if (third.units !== 0 || third.handoffs.length !== 0) fail('third.units !== 0 || third.handoffs.length !== 0');
        const facts3 = readLogFacts(logPath, contextFromHandoff(readJsonFile<ParsedHandoff>(join(controlRoot, '08-review-prep.json')), 'test-audit-satellite-network'));
        if (facts3.outcome !== 'DONE' || facts3.coverage.kind !== 'complete') fail('drained log not DONE/complete');
        const expected3 = [
          '/seo/satellite-network/' + networkId + '/site-1/08-review/capture/manifest.json',
          '/seo/satellite-network/' + networkId + '/site-2/08-review/capture/manifest.json',
          '/seo/satellite-network/' + networkId + '/08-review/variety-spec.json',
          '/seo/satellite-network/' + networkId + '/08-review/variety-carry.json',
          '/seo/satellite-network/' + networkId + '/08-review/variety-findings.json',
          '/seo/satellite-network/' + networkId + '/08-review/review-manifest.yaml',
          '/seo/satellite-network/' + networkId + '/08-review/request.json',
          '/seo/satellite-network/' + networkId + '/08-review/_batch-assignments.yaml',
          '/seo/satellite-network/' + networkId + '/08-review/review-objective.md',
          '/seo/satellite-network/' + networkId + '/08-review/_dispatch-manifest.yaml'
        ].sort();
        if (JSON.stringify([...facts3.inventory].sort()) !== JSON.stringify(expected3)) fail('drained inventory mismatch: ' + JSON.stringify(facts3.inventory));
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  })));

  // Criterion 3: a halted run writes no DONE log; a bare <network_id> call
  // (the replay harnesses' shape) writes no log at all and prints the same
  // units/handoffs line main prints today.
  // halt-record: a halted prep now writes FAILED + halt through
  // writeLogFacts (the stale-log delete in initializePrepLog clears a
  // prior DONE log first); a bare run without a handoff still writes none.
  results.push(await captureCase('rendered-review prep writes a FAILED halt log on halt and no log without a handoff', () => withCaptureStub(async () => {
      try {
        const { networkId, networkRoot, controlRoot } = reviewNet('preplog-halt-2026-q2');
        await writeReviewNetwork(networkId, controlRoot, [{
          siteId: 'site-1',
          pages: [{ url_path: '/', page_kind: 'home' }, { url_path: '/gone', page_kind: 'about' }]
        }]);
        rmSync(join(networkRoot, 'site-1', '07-build', 'dist', 'gone'), { recursive: true, force: true });
        rebindRecordDist(join(networkRoot, 'site-1'));
        const handoffPath = reviewPrepHandoff(networkId, controlRoot);
        let haltMessage = '';
        try {
          await prepareRenderedReview(networkId, handoffPath);
          fail('prepareRenderedReview did not halt');
        } catch (error) {
          haltMessage = error instanceof Error ? error.message : String(error);
          if (!haltMessage.includes('SITEMAP_PAGE_MISSING')) throw error;
        }
        const logAbs = resolveRepoPathField((readJsonFile<ParsedHandoff>(handoffPath).outputs as { log_path: string }).log_path);
        if (!existsSync(logAbs)) fail('halted prep wrote no log');
        const logContent = readFileSync(logAbs, 'utf8');
        const facts = readLogFacts(logAbs, contextFromHandoff(readJsonFile<ParsedHandoff>(handoffPath), 'test-audit-satellite-network'));
        if (facts.outcome !== 'FAILED') fail('halt log outcome ' + String(facts.outcome));
        if (facts.coverage.kind !== 'complete') fail('halt log coverage');
        if (facts.halt !== 'SITEMAP_PAGE_MISSING') fail('halt log halt ' + String(facts.halt));
        if (!logContent.includes(haltMessage)) fail('halt log body misses the halt message');

        const { networkId: bareId, controlRoot: bareControl } = reviewNet('preplog-bare-2026-q2');
        await writeReviewNetwork(bareId, bareControl, [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }]);
        const run = spawnSync(process.execPath, [
          resolve(repoRoot(), '.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts'),
          bareId
        ], { encoding: 'utf8', env: { ...process.env, SATELLITE_REVIEW_CAPTURE_STUB: '1', TAMDOMA_TEST_SPEC_ROOT: REVIEW_SPEC_ROOT } });
        const lines = run.stdout.trimEnd().split('\n');
        if (run.status !== 0 || lines.length !== 2 || lines[0] !== 'units=1 handoffs=1' || basename(lines[1]) !== reviewHandoffName(bareId, 1, 1)) fail('bare run shape changed: status=' + String(run.status) + ' stdout=' + JSON.stringify(run.stdout));
        const bareLog = join(networkArtifactRoot(bareId), '08-review', 'logs');
        if (existsSync(bareLog) && readdirSync(bareLog).length !== 0) fail('bare run wrote a log');
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  })));

  results.push(await captureCase('rendered-review prep clears an earlier DONE log when a rerun halts', () => withCaptureStub(async () => {
      try {
        const { networkId, networkRoot, controlRoot } = reviewNet('preplog-retry-halt-2026-q2');
        await writeReviewNetwork(networkId, controlRoot, [{
          siteId: 'site-1',
          pages: [{ url_path: '/', page_kind: 'home' }, { url_path: '/gone', page_kind: 'about' }]
        }]);
        const handoffPath: string = reviewPrepHandoff(networkId, controlRoot);
        await prepareRenderedReview(networkId, handoffPath);
        const logAbs: string = resolveRepoPathField((readJsonFile<ParsedHandoff>(handoffPath).outputs as { log_path: string }).log_path);
        if (readLogFacts(logAbs, contextFromHandoff(readJsonFile<ParsedHandoff>(handoffPath), 'test-audit-satellite-network')).outcome !== 'DONE') fail('initial run did not write DONE');
        rmSync(join(networkRoot, 'site-1', '07-build', 'dist', 'gone'), { recursive: true, force: true });
        rebindRecordDist(join(networkRoot, 'site-1'));
        let haltMessage = '';
        try {
          await prepareRenderedReview(networkId, handoffPath);
          fail('rerun did not halt');
        } catch (error) {
          haltMessage = error instanceof Error ? error.message : String(error);
          if (!haltMessage.includes('SITEMAP_PAGE_MISSING')) throw error;
        }
        // halt-record planner correction: the rerun's halt writes a FAILED
        // log at the same path — initializePrepLog clears the DONE log, the
        // exit path writes the halt log — so the file exists carrying
        // outcome FAILED and halt SITEMAP_PAGE_MISSING, never the stale DONE.
        const rerunFacts = readLogFacts(logAbs, contextFromHandoff(readJsonFile<ParsedHandoff>(handoffPath), 'test-audit-satellite-network'));
        if (rerunFacts.outcome !== 'FAILED') fail('halted rerun log outcome ' + String(rerunFacts.outcome));
        if (rerunFacts.halt !== 'SITEMAP_PAGE_MISSING') fail('halted rerun log halt ' + String(rerunFacts.halt));
        if (!readFileSync(logAbs, 'utf8').includes(haltMessage)) fail('halted rerun log body misses the halt message');
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  })));

  // halt-record check.fix round 2 F4: the read-only sibling of the retry
  // case. When the log directory and the prior DONE file are both read-only
  // to the runner, cleanup and the halt write both fail — the rerun must
  // still halt with its own code and message, and completion must never take
  // the retained DONE as this run's outcome (that half lives in
  // dispatch-outcome.test.ts: a log older than the dispatch reads as no log).
  results.push(await captureCase('halt-record: a halted prep rerun over a read-only prior DONE log keeps its own code and message', () => withCaptureStub(async () => {
      const { networkId, networkRoot, controlRoot } = reviewNet('preplog-readonly-2026-q2');
      try {
        await writeReviewNetwork(networkId, controlRoot, [{
          siteId: 'site-1',
          pages: [{ url_path: '/', page_kind: 'home' }, { url_path: '/gone', page_kind: 'about' }]
        }]);
        const handoffPath: string = reviewPrepHandoff(networkId, controlRoot);
        await prepareRenderedReview(networkId, handoffPath);
        const logAbs: string = resolveRepoPathField((readJsonFile<ParsedHandoff>(handoffPath).outputs as { log_path: string }).log_path);
        if (readLogFacts(logAbs, contextFromHandoff(readJsonFile<ParsedHandoff>(handoffPath), 'test-audit-satellite-network')).outcome !== 'DONE') fail('initial run did not write DONE');
        rmSync(join(networkRoot, 'site-1', '07-build', 'dist', 'gone'), { recursive: true, force: true });
        rebindRecordDist(join(networkRoot, 'site-1'));
        const logDir = dirname(logAbs);
        chmodSync(logAbs, 0o444);
        chmodSync(logDir, 0o555);
        try {
          await prepareRenderedReview(networkId, handoffPath);
          fail('rerun did not halt');
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          if (!message.includes('HALT: SITEMAP_PAGE_MISSING')) fail('rerun masks the halt: ' + message);
        } finally {
          chmodSync(logDir, 0o755);
          chmodSync(logAbs, 0o644);
        }
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  })));

  // Criterion 4: the inventory contract names literal repo paths in the
  // renderer and in both committed copies.
  results.push(await captureCase('log-facts inventory contract requires literal repo paths in every copy', () => {
    const sentence = 'literal repo path';
    if (!renderLogFactsContract().includes(sentence)) fail('renderLogFactsContract lacks the literal-path rule');
    if (!readFileSync(resolve(repoRoot(), '.claude/skills/_shared/log-facts-contract.md'), 'utf8').includes(sentence)) fail('log-facts-contract.md lacks the literal-path rule');
    if (!readFileSync(resolve(repoRoot(), '.claude/workflow/templates/skill-log-template.md'), 'utf8').includes(sentence)) fail('skill-log-template.md lacks the literal-path rule');
    return 'pass' as const;
  }));

  results.push(await captureCase('rendered-review prep halts BROWSER_UNAVAILABLE with no browser', async () => {
      const { networkId, controlRoot } = reviewNet('nobrowser-2026-q2');
      try {
        await writeReviewNetwork(networkId, controlRoot, [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }]);
        const env = { ...process.env, PATH: '', CDP_BROWSER_BINARY: '', CHROME_PATH: '', PLAYWRIGHT_BROWSERS_PATH: join(tmpdir(), 'ms-playwright-absent-e2e'), TAMDOMA_TEST_SPEC_ROOT: REVIEW_SPEC_ROOT };
        delete env.SATELLITE_REVIEW_CAPTURE_STUB;
        const run = spawnSync(process.execPath, [
          resolve(repoRoot(), '.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts'),
          networkId
        ], { encoding: 'utf8', timeout: 120000, env });
        return run.status !== 0 && String(run.stderr).includes('BROWSER_UNAVAILABLE') ? 'pass' : fail("run.status !== 0 && String(run.stderr).includes('BROWSER_UNAVAILABLE')");
      } finally {
        cleanupReviewNets();
      }
  }));

  results.push(await captureCase('rendered-review prep captures real pages through headless chrome', async () => {
      const chromeBinary = resolveBrowserBinary(process.env);
      if (chromeBinary === null) fail('MISSING_PREREQ(headless Chrome): browser binary not found via CDP_BROWSER_BINARY or CHROME_PATH env, then the Playwright-managed Chromium from @playwright/test. Provide it: set CHROME_PATH to a Chrome binary path or run bun playwright install chromium');
      try {
        const { networkId, networkRoot, controlRoot } = reviewNet('chrome-2026-q2');
        await writeReviewNetwork(networkId, controlRoot, [{
          siteId: 'site-1',
          pages: [{
            url_path: '/',
            page_kind: 'home',
            html: '<html><head><title>site-1 /</title></head><body><header><details class="site-menu"><summary>Menu</summary><nav><a href="/">Home</a></nav></details></header><main><p>site-1 fixture body</p></main><footer>F</footer></body></html>'
          }]
        }]);
        await prepareRenderedReview(networkId);
        const manifest = captureManifest(networkRoot, 'site-1');
        const capDir = join(networkRoot, 'site-1', '08-review', 'capture');
        const png = readFileSync(join(capDir, 'home-360.png'));
        const measured = readJsonFile<Record<string, unknown>>(join(capDir, 'home-360.json'));
        if (!(manifest.pages.length === 2
          && png.length > 8 && png.readUInt32BE(0) === 0x89504e47
          && typeof measured.overflow_x_px === 'number'
          && Array.isArray(measured.focus_order))) {
          fail('manifest.pages.length === 2 && png is a PNG && measured.overflow_x_px is a number && measured.focus_order is an array');
        }
      } finally {
        cleanupReviewNets();
      }
  }));

  results.push(await captureCase('rendered-review worker maps site and variety units and batch lane refuses 11-plus batches', async () => {
      try {
        const { networkId, networkRoot, controlRoot } = reviewNet('inject-2026-q2');
        await writeReviewNetwork(networkId, controlRoot, [
          { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
          { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
        ]);
        await withCaptureStub(() => prepareRenderedReview(networkId));
        const handoffFile = join(networkRoot, '08-review', 'handoffs', reviewHandoffs(networkRoot)[0]);
        const injected = execFileSync(process.execPath, [
          resolve(repoRoot(), '.claude/skills/_shared/scripts/inject-context.ts'), 'test-rendered-satellite-batch', handoffFile
        ], { encoding: 'utf8' });
        if (!injected.includes('Subroutine: phases/rendered-satellite-review') || !injected.includes('Subroutine: phases/rendered-satellite-variety')) fail("!injected.includes('Subroutine: phases/rendered-satellite-review') || !injected.includes('Subroutine: phases/rendered-satellite-variety')");

        const skillMd = readFileSync('.claude/skills/test-rendered-satellite-batch/SKILL.md', 'utf8');
        for (const pin of ['model: claude-opus-5-5', 'effort: medium', 'parent: test-audit-design-impeccable', 'site: phases/rendered-satellite-review', 'network-variety: phases/rendered-satellite-variety', 'create: [spec_path]', 'review: [path, spec_path, carry_path]']) {
          if (!skillMd.includes(pin)) fail('!skillMd.includes(pin)');
        }

        // batch-lane create refuses a batch over the 10-unit cap before reads.
        const overRoot = join(tempRoot, 'over-cap');
        writeText(join(overRoot, 'manifest.yaml'), 'blueprint: test-blueprint\noutput_dir: /.temp/test-audit-satellite-network/over-cap/out\nunits_per_batch: 10\nunits:\n' + Array.from({ length: 11 }, (_, index) => '  - unit_id: u' + (index + 1) + '\n    unit_type: site\n    path: u' + (index + 1) + '.json\n    spec_path: .temp/test-audit-satellite-network/over-cap/spec.yaml\n').join(''));
        writeText(join(overRoot, 'spec.yaml'), 'spec: true\n');
        writeText(join(overRoot, 'assignments.yaml'), 'batches:\n  - batch_id: 1\n    unit_ids: [u1, u2, u3, u4, u5, u6, u7, u8, u9, u10, u11]\n');
        writeText(join(overRoot, 'objective.md'), 'cap test\n');
        const over = spawnSync(process.execPath, [
          resolve(repoRoot(), '.claude/skills/_shared/scripts/batch-lane.ts'), 'create',
          '/.temp/test-audit-satellite-network/over-cap/manifest.yaml',
          '/.temp/test-audit-satellite-network/over-cap/assignments.yaml',
          '/.temp/test-audit-satellite-network/over-cap/handoffs',
          'captest', '1',
          '/.temp/test-audit-satellite-network/over-cap/objective.md',
          '.spec/testing/logs/test-rendered-satellite-batch',
          'network-rendered-review', 'test-rendered-satellite-batch'
        ], { encoding: 'utf8' });
        return over.status !== 0 && String(over.stderr).includes('over cap') ? 'pass' : fail("over.status !== 0 && String(over.stderr).includes('over cap')");
      } finally {
        cleanupReviewNets();
      }
  }));

  // ---------- rendered-review gate (brief-3, recovered) ----------

  results.push(await captureCase('rendered-review gate accepts failing reviews into one repair entry per site', async () => {
      const { networkId, networkRoot, controlRoot } = reviewNet('gate-accept-2026-q2');
      try {
        const finding = (site: string, field: string): ReviewFinding => ({ kind: 'chrome', field, failure: site + ' shares chrome with a peer' });
        await stageReviewNetwork(networkId, controlRoot, [
          { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }, { url_path: '/articles/guide', page_kind: 'article', depth: 2 }] },
          { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }, { url_path: '/articles/guide', page_kind: 'article', depth: 2 }] }
        ], {
          'site-1': { result: 'fail', findings: [finding('site-1', 'nav.font_family')] },
          'site-2': { result: 'fail', findings: [finding('site-2', 'footer.alignment')] }
        });
        const gatePath = reviewGateHandoff(networkId, controlRoot);
        const envelope = await verifyRenderedReview(gatePath);
        if (envelope.repairs.length !== 2) fail('envelope.repairs.length !== 2');
        if (envelope.repairs.some((entry) => entry.kind !== 'chrome' || entry.items.length !== 1)) fail("envelope.repairs.some((entry) => entry.kind !== 'chrome' || entry.items.length !== 1)");
        const byUnit = Object.fromEntries(envelope.repairs.map((entry) => [entry.unit_id, entry.items[0].field]));
        if (byUnit['site-1/chrome'] !== 'nav.font_family' || byUnit['site-2/chrome'] !== 'footer.alignment') fail('chrome entries not keyed per site: ' + JSON.stringify(byUnit));
        if (envelope.review_results.length !== 2 || envelope.review_results.some((result) => result.result !== 'fail')) fail("envelope.review_results.length !== 2 || envelope.review_results.some((result) => result.result !== 'fail')");
        if (envelope.p2_coverage.length !== 4) fail('envelope.p2_coverage.length !== 4');
        if (!existsSync(join(networkRoot, '08-review', 'repairs.json'))) fail("!existsSync(join(networkRoot, '08-review', 'repairs.json'))");
        if (!existsSync(join(networkRoot, 'STATUS.html'))) fail("!existsSync(join(networkRoot, 'STATUS.html'))");
        const gateLogContent = readFileSync(join(networkRoot, '08-review', 'logs', 'gate.log.json'), 'utf8');
        const gateHandoff = readJsonFile<ParsedHandoff>(gatePath);
        // Brief criterion 1: the written log parses as DONE with complete
        // coverage under the real dispatch context built from this handoff.
        const facts = readLogFacts(join(networkRoot, '08-review', 'logs', 'gate.log.json'), contextFromHandoff(gateHandoff, gateHandoff.skill));
        if (facts.outcome !== 'DONE' || facts.coverage.kind !== 'complete') fail("facts.outcome !== 'DONE' || facts.coverage.kind !== 'complete'");
        // Brief criterion 2: the stamp line stays as the body carrying
        // gate_handoff_id and the repairs count; no HALT or failed text.
        const stamp = JSON.parse(removeFrontmatter(gateLogContent)) as { gate_handoff_id?: string; repairs?: number };
        if (stamp.gate_handoff_id !== 'rendered-review-gate-' + networkId || stamp.repairs !== 2) fail("stamp.gate_handoff_id !== 'rendered-review-gate-' + networkId || stamp.repairs !== 2");
        if (matchHaltSignal(gateLogContent) !== null) fail('matchHaltSignal(gateLogContent) !== null');
        const written = readJsonFile<RenderedReviewEnvelope>(join(networkRoot, '08-review', 'repairs.json'));
        return written.gate_handoff_id === 'rendered-review-gate-' + networkId && written.repairs.length === 2 ? 'pass' : fail("written.gate_handoff_id === 'rendered-review-gate-' + networkId && written.repairs.length === 2");
      } finally {
        cleanupReviewNets();
      }
  }));

  results.push(await expectVerifyHalt('gate halts SITE_REVIEW_STALE on capture drift for an affected site', 'gate-stale-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
    {}, ['SITE_REVIEW_STALE', 'site-1'], {},
    (root) => appendFileSync(join(root, 'site-1', '08-review', 'capture', 'manifest.json'), ' ')));

  // hash-only-freshness: a failed affected review drifting on capture must
  // halt stale, not merge its findings (issue #349).
  results.push(await expectVerifyHalt('gate halts SITE_REVIEW_STALE on capture drift for an affected site with a failed review', 'gate-stale-fail-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
    { 'site-1': { result: 'fail', findings: [{ kind: 'page_content', url_path: '/', failure: 'rebuilt defect' }] } },
    ['SITE_REVIEW_STALE', 'site-1'], {},
    (root) => appendFileSync(join(root, 'site-1', '08-review', 'capture', 'manifest.json'), ' ')));

  // hash-only-freshness B-F1 (issue #349's real shape): site-1 was rebuilt
  // after its failed review — new dist bytes, build record, capture manifest
  // and comparison payloads — so the gate reaches review freshness and halts
  // SITE_REVIEW_STALE on the old review rather than STALE_PAYLOAD_DETECTED.
  results.push(await expectVerifyHalt('gate halts SITE_REVIEW_STALE for an affected site whose failed review predates a rebuild', 'gate-rebuilt-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
    { 'site-1': { result: 'fail', findings: [{ kind: 'page_content', url_path: '/', failure: 'fixed in rebuild' }] } },
    ['SITE_REVIEW_STALE', 'site-1'], {},
    async (root) => {
      const siteRoot = join(root, 'site-1');
      appendFileSync(join(siteRoot, '07-build', 'dist', 'index.html'), '<!-- rebuilt -->');
      await writeBuildRecord(siteRoot, {
        _schema_version: '1.0.0',
        site_id: 'site-1',
        renderer_version: '1.0.1',
        site_url: 'https://site-1-0.example',
        dist_tree_hash: await treeHash(join(siteRoot, '07-build', 'dist'), []),
        input_hashes: await currentBuildInputHashes(siteRoot),
      });
      await captureSite(siteRoot, null);
      const payload = await buildPayload(siteRoot, 'site-1', sha256('review|fixture-review-gate-rebuilt-2026-q2|site-1'));
      writeJson(join(siteRoot, '08-audit', 'per-site-comparison-payload.json'), { ...payload, favicon: await payloadFavicon(siteRoot, 'site-1') });
    }));

  // hash-only-freshness: under an open cycle site-2 is an out-of-cycle peer;
  // a current failed peer halts with the verdict word, a drifted failed peer
  // with the freshness word. The stale case omits peers from site-1's review,
  // so site-2's capture-manifest edit leaves site-1 fresh.
  const failPeerCycle = { updateCycles: [{
    cycle_id: 'cycle-1',
    opened_at: '2026-05-10T00:00:00.000Z',
    sites: [{ site_id: 'site-1', suggestions_sha256: sha256('s'), baseline_revision: sha256('r'), baseline_dist_tree_hash: sha256('d'), ideas: [], state: 'open' }],
    gate_intent: null
  }] };
  results.push(await expectVerifyHalt('peer with a current failed review halts PEER_REVIEW_STALE naming failed', 'cycle-peer-fail-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
    { 'site-2': { result: 'fail', findings: [{ kind: 'chrome', field: 'nav.font_family', failure: 'peer defect' }] } },
    ['PEER_REVIEW_STALE', 'site-2', 'peer review failed'], failPeerCycle));

  results.push(await expectVerifyHalt('peer with a stale failed review halts PEER_REVIEW_STALE naming stale', 'cycle-peer-stale-fail-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
    {
      'site-2': { result: 'fail', findings: [{ kind: 'chrome', field: 'nav.font_family', failure: 'peer defect' }] }
    },
    ['PEER_REVIEW_STALE', 'site-2', 'peer review stale'], failPeerCycle,
    // Drifting site-2's own capture manifest marks its review stale while
    // site-1's hash binding stays fresh.
    (root) => appendFileSync(join(root, 'site-2', '08-review', 'capture', 'manifest.json'), ' ')));

  results.push(await expectVerifyHalt('gate halts SITE_REVIEW_MISSING when the review file is absent', 'gate-missing-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
    {}, ['SITE_REVIEW_MISSING', 'site-1'], {},
    (root) => rmSync(join(root, 'site-1', '08-review', 'site-review.json'))));

  results.push(await expectVerifyHalt('gate halts REVIEW_FINDINGS_MISSING on a bare failed review', 'gate-findings-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
    { 'site-1': { result: 'fail', findings: [] } },
    ['REVIEW_FINDINGS_MISSING', 'site-1']));

  results.push(await expectVerifyHalt('gate halts REVIEW_MENU_EVIDENCE_MISSING when an affected review lacks a menu-open P1 entry', 'gate-menu-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
    {}, ['REVIEW_MENU_EVIDENCE_MISSING', 'site-1'], {},
    (root) => {
      const reviewPath = join(root, 'site-1', '08-review', 'site-review.json');
      const review = readJsonFile<SiteReview>(reviewPath);
      review.p1 = review.p1.filter((entry) => entry.state !== 'menu-open');
      writeJson(reviewPath, review);
    }));

  results.push(await captureCase('gate exempts a peer review with no menu-open P1 entry', async () => {
      const { networkId, networkRoot, controlRoot } = reviewNet('gate-menu-peer-2026-q2');
      try {
        await stageReviewNetwork(networkId, controlRoot,
          [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
          {},
          { updateCycles: [{
            cycle_id: 'cycle-1',
            opened_at: '2026-05-10T00:00:00.000Z',
            sites: [{ site_id: 'site-1', suggestions_sha256: sha256('s'), baseline_revision: sha256('r'), baseline_dist_tree_hash: sha256('d'), ideas: [], state: 'open' }],
            gate_intent: null
          }] });
        const peerReviewPath = join(networkRoot, 'site-2', '08-review', 'site-review.json');
        const peerReview = readJsonFile<SiteReview>(peerReviewPath);
        peerReview.p1 = peerReview.p1.filter((entry) => entry.state !== 'menu-open');
        writeJson(peerReviewPath, peerReview);
        const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
        return envelope.repairs.length === 0 && envelope.review_results.every((entry) => entry.result === 'pass') ? 'pass' : fail("envelope.repairs.length === 0 && envelope.review_results.every((entry) => entry.result === 'pass')");
      } finally {
        cleanupReviewNets();
      }
  }));

  // ---------- phone-chrome-fit: measured-evidence cross-check ----------

  results.push(await captureCase('phone header capture contract requires both home tuples', async () => {
    for (const width of [360, 390]) {
      const netId = 'gate-phone-tuples-2026-q2';
      const result = await expectVerifyHalt('phone header capture contract requires ' + width, netId,
        [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
        {}, ['REVIEW_CAPTURE_RECAPTURE', 'site-1', '/|' + width + '|header'], {},
        async (root) => {
          const manifestPath = join(root, 'site-1', '08-review', 'capture', 'manifest.json');
          const manifest = readJsonFile<CaptureManifest>(manifestPath);
          writeJson(manifestPath, {
            ...manifest,
            pages: manifest.pages.map((page) => ({
              ...page,
              captures: page.captures.filter((capture) => !(page.url_path === '/' && capture.state === 'header' && capture.width === width)),
            })),
          });
          await writeFreshSiteReview(REVIEW_NET_PREFIX + netId, 'site-1', { result: 'pass', findings: [] });
          await writeFreshSiteReview(REVIEW_NET_PREFIX + netId, 'site-2', { result: 'pass', findings: [] });
        });
      if (result.status !== 'pass') fail(JSON.stringify(result));
    }
  }));

  results.push(await captureCase('phone header measured contract requires every phone field', async () => {
    const cases: Array<{ headerFit: Record<string, unknown>; missing: string }> = [
      { headerFit: { brand_clipped: false, broken_labels: 0, clip_ancestors: [], overflow_x_px: 0, toggle_visible: true }, missing: 'brand_text' },
      { headerFit: { brand_clipped: false, brand_text: 'Business Name', broken_labels: 0, overflow_x_px: 0, toggle_visible: true }, missing: 'clip_ancestors' },
      { headerFit: { rows: 1, broken_labels: 0, overflow_px: 0 }, missing: 'brand_clipped' },
    ];
    for (const { headerFit, missing } of cases) {
      const result = await expectVerifyHalt('phone header measured contract requires ' + missing, 'gate-phone-fields-2026-q2',
        [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
        {}, ['REVIEW_CAPTURE_RECAPTURE', 'site-1', 'home-360-header.json', missing], {},
        (root) => {
          writeJson(join(root, 'site-1', '08-review', 'capture', 'home-360-header.json'), {
            url_path: '/', width: 360, height: 800, state: 'header', header_fit: headerFit, failed_requests: [],
          });
        });
      if (result.status !== 'pass') fail(JSON.stringify(result));
    }
  }));

  results.push(await expectVerifyHalt('gate halts REVIEW_MEASURED_UNJUDGED on a measured phone header failure', 'gate-measured-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
    {}, ['REVIEW_MEASURED_UNJUDGED', '/', '360', 'header'], {},
    (root) => {
      writeJson(join(root, 'site-1', '08-review', 'capture', 'home-360-header.json'), {
        url_path: '/', width: 360, height: 800, state: 'header',
        header_fit: { brand_clipped: true, brand_text: 'Long Business Name', broken_labels: 0, clip_ancestors: ['A'], overflow_x_px: 0, toggle_visible: true },
        failed_requests: [],
      });
    }));

  results.push(await expectVerifyHalt('gate halts REVIEW_MEASURED_UNJUDGED on a measured menu close failure the review passed', 'gate-menufail-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
    {}, ['REVIEW_MEASURED_UNJUDGED', '/', '390', 'menu-open'], {},
    (root) => {
      writeJson(join(root, 'site-1', '08-review', 'capture', 'home-390-menu-open.json'), {
        url_path: '/', width: 390, height: 844, state: 'menu-open',
        menu_open: {
          open: true, controls: 2, last_link_visible: true,
          closes: { tap: { closed: false, focus_on_toggle: true } },
          js_off: { opens: true, closes: true },
        },
        failed_requests: [],
      });
    }));

  results.push(await expectVerifyHalt('gate halts REVIEW_CAPTURE_RECAPTURE when a phone header measured capture is missing', 'gate-missing-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
    {}, ['REVIEW_CAPTURE_RECAPTURE', 'site-1'], {},
    (root) => {
      rmSync(join(root, 'site-1', '08-review', 'capture', 'home-360-header.json'), { force: true });
    }));

  results.push(await expectVerifyHalt('gate halts REVIEW_CAPTURE_RECAPTURE when a new measured field is absent', 'gate-oldfield-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
    {}, ['REVIEW_CAPTURE_RECAPTURE', 'site-1', 'closes'], {},
    (root) => {
      // Pre-leaf menu-open shape: no closes / js_off keys.
      writeJson(join(root, 'site-1', '08-review', 'capture', 'home-390-menu-open.json'), {
        url_path: '/', width: 390, height: 844, state: 'menu-open',
        menu_open: { open: true, controls: 1, last_link_visible: true },
        failed_requests: [],
      });
    }));

  results.push(await expectVerifyHalt('gate halts REVIEW_CAPTURE_RECAPTURE on a pre-nav-contract desktop header capture', 'gate-desktop-oldshape-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
    {}, ['REVIEW_CAPTURE_RECAPTURE', 'site-1', 'home-1440-header.json', 'missing field: form'], {},
    (root) => {
      // package-desktop-nav: {rows, overflow_px} is the pre-contract desktop
      // header_fit shape; the form fields it lacks force a recapture.
      writeJson(join(root, 'site-1', '08-review', 'capture', 'home-1440-header.json'), {
        url_path: '/', width: 1440, height: 800, state: 'header',
        header_fit: { rows: 1, overflow_px: 0 },
        failed_requests: [],
      });
    }));

  results.push(await captureCase('gate accepts a review that fails the measured defect', async () => {
      const { networkId, networkRoot, controlRoot } = reviewNet('gate-judged-2026-q2');
      try {
        await stageReviewNetwork(networkId, controlRoot,
          [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
          { 'site-1': { result: 'fail', findings: [{ kind: 'chrome', field: 'header.rows', failure: 'brand_clipped on the phone header' }] } },
          {});
        writeJson(join(networkRoot, 'site-1', '08-review', 'capture', 'home-360-header.json'), {
          url_path: '/', width: 360, height: 800, state: 'header',
          header_fit: { brand_clipped: true, brand_text: 'Long Business Name', broken_labels: 0, clip_ancestors: ['A'], overflow_x_px: 0, toggle_visible: true },
          failed_requests: [],
        });
        const reviewPath = join(networkRoot, 'site-1', '08-review', 'site-review.json');
        const review = readJsonFile<SiteReview>(reviewPath);
        const entry = review.p1.find((p) => p.url_path === '/' && p.width === 360 && p.state === 'header');
        if (!entry) fail('no P1 header entry at (/,360,header)');
        (entry as { result: string }).result = 'fail';
        entry.evidence = [{ capture_path: '08-review/capture/home-360-header.json', selector: null, note: 'brand_clipped' }];
        writeJson(reviewPath, review);
        const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
        return envelope.repairs.length === 1 && envelope.repairs[0].kind === 'chrome' ? 'pass' : fail('envelope.repairs.length === 1 chrome');
      } finally {
        cleanupReviewNets();
      }
  }));

  // ---------- dispatch and envelope passthrough (brief-3, recovered) ----------

  results.push(await captureCase('seeded chrome fail flows gate1 envelope through batch-lane repair as an undispatched operator disposition to gate2 accepted-empty', async () => {
      const { networkId, networkRoot, controlRoot } = reviewNet('dispatch-2026-q2');
      try {
        await stageReviewNetwork(networkId, controlRoot, [
          { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
          { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
        ], {
          'site-1': { result: 'fail', findings: [{ kind: 'chrome', field: 'nav.font_family', failure: 'nav font identical to site-2' }] }
        }, { prepare: true });
        const gatePath = reviewGateHandoff(networkId, controlRoot);
        const envelope = await verifyRenderedReview(gatePath);
        if (envelope.repairs.length !== 1 || envelope.repairs[0].unit_id !== 'site-1/chrome' || envelope.repairs[0].kind !== 'chrome') {
          fail("envelope.repairs.length === 1 && envelope.repairs[0].unit_id === 'site-1/chrome' && envelope.repairs[0].kind === 'chrome'");
        }
        // all-kind-design-review check.review A-F2: chrome repairs are
        // undispatched operator dispositions — the review batch repairs
        // entries whose units it may edit, and 04-content/chrome.json is
        // written outside this batch (the design lane owns it). The entry
        // surfaces through OPERATOR_DISPOSITION, never a worker handoff.
        const chromeEntry = envelope.repairs[0] as { producer?: string; judgment?: string; path?: string };
        if (chromeEntry.producer !== 'operator' || chromeEntry.judgment !== 'chrome-repair') fail('chrome entry is not an operator disposition: ' + JSON.stringify(chromeEntry));
        if (chromeEntry.path !== 'site-1/04-content/chrome.json') fail('chrome entry path names the chrome.json: ' + JSON.stringify(chromeEntry));

        const repair = spawnSync(process.execPath, [
          resolve(repoRoot(), '.claude/skills/_shared/scripts/batch-lane.ts'), 'repair',
          join(networkRoot, '08-review', 'repairs.json'),
          join(networkRoot, '08-review', 'repair-handoffs'),
          'rendered-review-repair', '1',
          join(networkRoot, '08-review', 'review-objective.md'),
          '.spec/testing/logs/test-rendered-satellite-batch',
          'network-rendered-review', 'test-rendered-satellite-batch',
          gatePath
        ], { encoding: 'utf8', timeout: 60000 });
        if (repair.status !== 0) { fail('repair.status !== 0'); }
        if (!String(repair.stdout).includes('OPERATOR_DISPOSITION:site-1/chrome:chrome-repair')) fail('no OPERATOR_DISPOSITION for the chrome entry: ' + repair.stdout);
        if (!existsSync(join(networkRoot, '08-review', 'repair-handoffs')) || readdirSync(join(networkRoot, '08-review', 'repair-handoffs')).filter((name) => name.endsWith('.json')).length !== 0) fail('an undispatched entry must emit no worker handoff');

        // Emulated operator repair: recapture the repaired site, re-review both
        // sites passing, and rewrite the variety findings — site-1's capture
        // manifest changed, so the recorded hash is stale.
        await captureSite(join(networkRoot, 'site-1'), null);
        await writeFreshSiteReview(networkId, 'site-1', { result: 'pass', findings: [] });
        // site-1 recapture rewrote its manifest, so the variety findings
        // hash goes stale; the repair round re-judges the pair.
        await writeFreshSiteReview(networkId, 'site-2', { result: 'pass', findings: [] });
        await writeNetworkVarietyFindings(networkId, ['site-1', 'site-2']);

        const second = await verifyRenderedReview(gatePath);
        if (second.repairs.length !== 0) { fail('second.repairs.length !== 0'); }
        if (second.review_results.some((entry) => entry.result !== 'pass')) fail("second.review_results.some((entry) => entry.result !== 'pass')");
        return second.p2_coverage.length === 2 ? 'pass' : fail('second.p2_coverage.length === 2');
      } finally {
        cleanupReviewNets();
      }
  }));

  // envelope-one-path criterion 1, write leg: a blueprint-shaped gate
  // handoff (no report_dir/run_dir; deliverable_dir is NOT 08-review) still
  // lands the envelope at the canonical <network_root>/08-review/repairs.json.
  results.push(await captureCase('blueprint-shaped handoff writes the canonical repairs envelope', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('envelope-canonical-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
        { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
      ], {});
      const gatePath = join(controlRoot, '08-review-gate-blueprint.json');
      writeJson(gatePath, {
        $schema: 'handoff-v1',
        id: 'rendered-review-gate-blueprint-' + networkId,
        skill: 'test-audit-satellite-network',
        mode: 'blueprint',
        blueprint: 'satellite-network-v2',
        phase: 'network-review-verify',
        inputs: {
          network_id: networkId,
          network_root: networkArtifactRoot(networkId)
        },
        outputs: {
          log_path: join('seo', 'satellite-network', networkId, '08-review', 'logs', 'gate.log.json'),
          deliverable_dir: join('seo', 'satellite-network', networkId, 'deliverables')
        }
      });
      await verifyRenderedReview(gatePath);
      if (!existsSync(join(networkRoot, '08-review', 'repairs.json'))) fail('canonical repairs.json not written');
      if (existsSync(join(networkRoot, 'deliverables', '_variant-review', 'repairs.json'))) fail('envelope written under _variant-review');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // envelope-one-path criterion 2: after an accepted round, a rerun that
  // halts before its envelope write leaves no file at the canonical path, so
  // approval cannot read the older envelope.
  results.push(await captureCase('halted rerun leaves no repairs envelope', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('envelope-halt-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
        { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
      ], {});
      const gatePath = reviewGateHandoff(networkId, controlRoot);
      await verifyRenderedReview(gatePath);
      if (!existsSync(join(networkRoot, '08-review', 'repairs.json'))) fail('accepted run wrote no envelope');
      appendFileSync(join(networkRoot, 'site-1', '08-review', 'capture', 'manifest.json'), ' ');
      try {
        await verifyRenderedReview(gatePath);
        fail('verifyRenderedReview did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        const message = (error as Error).message;
        if (!message.includes('SITE_REVIEW_STALE')) throw error;
      }
      if (existsSync(join(networkRoot, '08-review', 'repairs.json'))) fail('stale envelope survives a halted rerun');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('parseReviewEnvelope rejects malformed domain keys', async () => {
      const { networkId, networkRoot, controlRoot } = reviewNet('envelope-2026-q2');
      try {
        await stageReviewNetwork(networkId, controlRoot, [
          { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
          { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
        ], {});
        await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
        const envelopePath = join(networkRoot, '08-review', 'repairs.json');
        const base = readJsonFile<Record<string, unknown>>(envelopePath);
        const badResults = { ...base, review_results: [{ site_id: 'site-1' }] };
        const badCoverage = { ...base, p2_coverage: [{ sites: ['site-1', 'site-2'], page_kind: 'home', region: 'chrome' }] };
        writeJson(envelopePath, badResults);
        try {
          parseReviewEnvelopeValue(JSON.parse(readFileSync(envelopePath, 'utf8')));
          fail('parseReviewEnvelopeValue did not throw');
        } catch (error) {
          if (!(error as Error).message.includes('REVIEW_ENVELOPE_INVALID')) throw error;
        }
        writeJson(envelopePath, badCoverage);
        try {
          parseReviewEnvelopeValue(JSON.parse(readFileSync(envelopePath, 'utf8')));
          fail('parseReviewEnvelopeValue did not throw');
        } catch (error) {
          if (!((error as Error).message.includes('REVIEW_ENVELOPE_INVALID'))) throw error;
        }
      } finally {
        cleanupReviewNets();
      }
  }));

  results.push(await advancePhaseCase('advance-phase keeps domain keys byte-identical on a failed envelope and refuses close', {
    blueprint: 'satellite-network-v2',
    output_dir: '/seo/satellite-network/fixture-review-advance',
    units_per_batch: 10,
    gate_handoff_id: 'gate-1',
    repairs: [{ unit_id: 'site-1/chrome', path: 'site-1/04-content/chrome.json', kind: 'chrome', items: [{ kind: 'chrome', field: 'nav.font_family', failure: 'x' }], spec_path: 'site-1/08-review/site-review.json' }],
    review_results: [{ site_id: 'site-1', result: 'fail', evidence_path: 'site-1/08-review/site-review.json', build_record_hash: sha256('a'), dist_tree_hash: sha256('b'), capture_manifest_hash: sha256('c') }],
    p2_coverage: [{ sites: ['site-1', 'site-2'], page_kind: 'home', region: 'chrome', covered_by: 'site-1' }]
  }, false, 'did not accept'));

  // envelope-one-path criterion 1, close leg: a blueprint-shaped
  // network-review-verify gate handoff (no report_dir/run_dir/deliverable_dir,
  // inputs.network_id only) closes through the canonical 08-review receipt dir
  // bound by gate_handoff_id. Before the change that dir is not a receipt
  // candidate at all, so this run refuses.
  results.push(await blueprintAdvancePhaseCase('advance-phase closes network-review-verify from the canonical envelope dir', {
    blueprint: 'satellite-network-v2',
    output_dir: '/seo/satellite-network/fixture-review-advance',
    units_per_batch: 10,
    gate_handoff_id: 'gate-bp-1',
    repairs: [],
    review_results: [
      { site_id: 'site-1', result: 'pass', evidence_path: 'site-1/08-review/site-review.json', build_record_hash: sha256('a'), dist_tree_hash: sha256('b'), capture_manifest_hash: sha256('c') },
      { site_id: 'site-2', result: 'pass', evidence_path: 'site-2/08-review/site-review.json', build_record_hash: sha256('d'), dist_tree_hash: sha256('e'), capture_manifest_hash: sha256('f') }
    ],
    p2_coverage: [{ sites: ['site-1', 'site-2'], page_kind: 'home', region: 'main', covered_by: 'site-2' }]
  }));

  results.push(await advancePhaseCase('advance-phase accepts the empty envelope keeping domain keys byte-identical', {
    blueprint: 'satellite-network-v2',
    output_dir: '/seo/satellite-network/fixture-review-advance',
    units_per_batch: 10,
    gate_handoff_id: 'gate-1',
    repairs: [],
    review_results: [
      { site_id: 'site-1', result: 'pass', evidence_path: 'site-1/08-review/site-review.json', build_record_hash: sha256('a'), dist_tree_hash: sha256('b'), capture_manifest_hash: sha256('c') },
      { site_id: 'site-2', result: 'pass', evidence_path: 'site-2/08-review/site-review.json', build_record_hash: sha256('d'), dist_tree_hash: sha256('e'), capture_manifest_hash: sha256('f') }
    ],
    p2_coverage: [{ sites: ['site-1', 'site-2'], page_kind: 'home', region: 'main', covered_by: 'site-2' }]
  }, true, ''));

  results.push(await advancePhaseCase('advance-phase refuses a malformed C3 envelope naming the field', {
    blueprint: 'satellite-network-v2',
    output_dir: '/seo/satellite-network/fixture-review-advance',
    units_per_batch: 10,
    gate_handoff_id: 'gate-1',
    repairs: [{ path: 'site-1/04-content/chrome.json', kind: 'chrome', items: [] }],
    review_results: [],
    p2_coverage: []
  }, false, 'repairs.json'));

  // ---------- advisory metric plus calibration (brief-4, recovered) ----------

  results.push(await captureCase('near similarity scores identical DOMs 1 and disjoint tags 0 per region', () => {
      const html = '<html><body><header><nav><a>Home</a></nav></header><main><article><h1>T</h1><p>text</p></article></main><footer><span>F</span></footer></body></html>';
      const regions = tagRegions(html);
      if (regions.chrome.length === 0 || regions.main.length === 0) fail('regions.chrome.length === 0 || regions.main.length === 0');
      if (nearSimilarity(regions.chrome, regions.chrome, 'jaccard', 3) !== 1) fail("nearSimilarity(regions.chrome, regions.chrome, 'jaccard', 3) !== 1");
      if (nearSimilarity(regions.main, regions.main, 'containment', 3) !== 1) fail("nearSimilarity(regions.main, regions.main, 'containment', 3) !== 1");
      if (nearSimilarity(regions.chrome, regions.main, 'jaccard', 1) >= 1) fail("nearSimilarity(regions.chrome, regions.main, 'jaccard', 1) >= 1");
      if (nearSimilarity(['a', 'b'], ['c', 'd'], 'jaccard', 1) !== 0) fail("nearSimilarity(['a', 'b'], ['c', 'd'], 'jaccard', 1) !== 0");
      if (nearSimilarity(['a', 'b'], ['c', 'd'], 'containment', 1) !== 0) fail("nearSimilarity(['a', 'b'], ['c', 'd'], 'containment', 1) !== 0");
      return 'pass' as const;
  }));

  results.push(await captureCase('advisory pairs score duplicated skeletons 1 and differentiated below 1', async () => {
      const { networkId, networkRoot, controlRoot } = reviewNet('advisory-2026-q2');
      try {
        const skeletonA = (title: string, text: string): string =>
          '<html><head><title>' + title + '</title></head><body><header><nav><a href="/">Home</a><a href="/articles/guide">Guide</a></nav></header>' +
          '<main><article><h1>' + title + '</h1><p>' + text + '</p><ul><li>one</li><li>two</li></ul></article></main>' +
          '<footer><span>Footer</span></footer></body></html>';
        const skeletonB = (title: string, text: string): string =>
          '<html><head><title>' + title + '</title></head><body><header><div><a href="/">Home</a></div></header>' +
          '<article><h2>' + title + '</h2><p>' + text + '</p><img src="/logo.svg"></article><aside><ul><li>side</li></ul></aside>' +
          '<footer><a href="/">Back</a></footer></body></html>';
        const pagesFor = (title: string, prose: string, alt: boolean): ReviewSitePage[] => [
          { url_path: '/', page_kind: 'home', html: skeletonA(title, prose) },
          { url_path: alt ? '/guides/checklist' : '/articles/guide', page_kind: 'article', depth: 2, html: (alt ? skeletonB : skeletonA)(title + ' guide', prose) }
        ];
        const sites: ReviewSiteSpec[] = [
          { siteId: 'site-1', pages: pagesFor('site-1 home', 'Cottonwood monsoon drain checks for midtown blocks.', false) },
          { siteId: 'site-2', pages: pagesFor('site-2 home', 'Silverbell water heater notes for foothill homes.', false) },
          { siteId: 'site-3', pages: pagesFor('site-3 home', 'Sabino canyon fixture care reminders.', false) },
          { siteId: 'site-4', pages: pagesFor('site-4 home', 'Rincon ridge shutoff valve checklist.', true) }
        ];
        // Only the shared home kind intersects across both skeletons; the
        // article kind intersects inside the A-skeleton sites only.
        for (const site of sites) {
          site.pages = [
            { url_path: '/', page_kind: 'home', html: (site.siteId === 'site-4' ? skeletonB : skeletonA)(site.siteId + ' home', site.siteId + ' prose body words.') },
            { url_path: site.siteId === 'site-4' ? '/guides/checklist' : '/articles/guide', page_kind: 'article', depth: 2, html: (site.siteId === 'site-4' ? skeletonB : skeletonA)(site.siteId + ' guide', site.siteId + ' article body words.') }
          ];
        }
        await writeReviewNetwork(networkId, controlRoot, sites);
        const payloadPaths: string[] = [];
        for (const site of sites) {
          const siteRoot = join(networkRoot, site.siteId);
          const payload = await buildPayload(siteRoot, site.siteId, sha256('advisory|' + site.siteId));
          writeJson(join(siteRoot, '08-audit', 'per-site-comparison-payload.json'), { ...payload, favicon: await payloadFavicon(siteRoot, site.siteId) });
          payloadPaths.push(join(siteRoot, '08-audit', 'per-site-comparison-payload.json'));
        }
        const comparison = await runNetworkComparison({
          $schema: 'handoff-v1',
          inputs: {
            mode: 'network-comparison',
            network_id: networkId,
            network_root: networkRoot,
            network_config_path: join(controlRoot, 'satellite-network-config.json'),
            ledger_path: join(controlRoot, 'ledger.json'),
            payload_paths: payloadPaths
          },
          outputs: {
            network_dir: join(networkRoot, '09-network'),
            log_path: join(networkRoot, '09-network', 'network-audit.log.json')
          }
        }) as { overall_status: string; pairwise: Array<{ left_site_id: string; right_site_id: string; metric: string; value: number }>; advisory_near_similarity: ReturnType<typeof advisoryPairs> };
        if (comparison.overall_status !== 'pass') fail("comparison.overall_status !== 'pass'");
        const exactFor = (left: string, right: string): number | undefined =>
          comparison.pairwise.find((row) => row.left_site_id === left && row.right_site_id === right && row.metric === 'dom_structural_similarity')?.value;
        const advisoryFor = (left: string, right: string, kind: string, region: string): number | undefined =>
          comparison.advisory_near_similarity.find((row) => row.left_site_id === left && row.right_site_id === right && row.page_kind === kind && row.region === region)?.jaccard;
        if (exactFor('site-1', 'site-2') !== 1) fail("exactFor('site-1', 'site-2') !== 1");
        if (advisoryFor('site-1', 'site-2', 'home', 'chrome') !== 1 || advisoryFor('site-1', 'site-2', 'home', 'main') !== 1) fail("advisoryFor('site-1', 'site-2', 'home', 'chrome') !== 1 || advisoryFor('site-1', 'site-2', 'home', 'main') !== 1");
        if (advisoryFor('site-1', 'site-2', 'article', 'main') !== 1) fail("advisoryFor('site-1', 'site-2', 'article', 'main') !== 1");
        const diffExact = exactFor('site-3', 'site-4');
        if (diffExact === undefined || diffExact === 1) fail('diffExact === undefined || diffExact === 1');
        const diffChrome = advisoryFor('site-3', 'site-4', 'home', 'chrome');
        const diffMain = advisoryFor('site-3', 'site-4', 'home', 'main');
        if (diffChrome === undefined || diffChrome === 1 || diffMain === undefined || diffMain === 1) fail('diffChrome === undefined || diffChrome === 1 || diffMain === undefined || diffMain === 1');
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  }));

  results.push(await captureCase('held 3.0.0 payload halts FAVICON_RECORD_MISSING (criterion 4)', async () => {
      // favicon-audit: a pre-3.2.0 held payload carries no favicon record
      // section; the comparison refuses it even though schema-reader tolerance
      // for 3.0.0/3.1.0 stays for the parse.
      const { networkId, networkRoot, controlRoot } = reviewNet('downgrade-2026-q2');
      try {
        const sites = [
          { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
          { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
        ];
        await writeReviewNetwork(networkId, controlRoot, sites);
        const payloadPaths: string[] = [];
        for (const site of sites) {
          const siteRoot = join(networkRoot, site.siteId);
          const payload = await buildPayload(siteRoot, site.siteId, sha256('downgrade|' + site.siteId)) as unknown as Record<string, unknown>;
          delete payload.tag_shingles;
          payload._schema_version = '3.0.0';
          payload.favicon = await payloadFavicon(siteRoot, site.siteId);
          writeJson(join(siteRoot, '08-audit', 'per-site-comparison-payload.json'), payload);
          payloadPaths.push(join(siteRoot, '08-audit', 'per-site-comparison-payload.json'));
        }
        try {
          await runNetworkComparison({
            $schema: 'handoff-v1',
            inputs: {
              mode: 'network-comparison',
              network_id: networkId,
              network_root: networkRoot,
              network_config_path: join(controlRoot, 'satellite-network-config.json'),
              ledger_path: join(controlRoot, 'ledger.json'),
              payload_paths: payloadPaths
            },
            outputs: {
              network_dir: join(networkRoot, '09-network'),
              log_path: join(networkRoot, '09-network', 'network-audit.log.json')
            }
          });
          fail('runNetworkComparison did not halt');
        } catch (error) {
          if (error instanceof FixtureFail) throw error;
          if (!(error instanceof AuditHalt && error.code === 'FAVICON_RECORD_MISSING' && error.message.includes('site-1'))) throw error;
        }
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  }));

  results.push(await captureCase('calibration reports per-candidate false rates on a labelled set', () => {
      // P4 flags every containment cut (all left shingles inside right) but no
      // jaccard cut; P5 is identical-1-token: only size-1 cuts flag it.
      const pairs = [
        { left: ['html', 'body', 'header', 'nav'], right: ['html', 'body', 'header', 'nav'], label: 'similar' as const },
        { left: ['main', 'article', 'p'], right: ['main', 'article', 'p'], label: 'similar' as const },
        { left: ['x', 'y'], right: ['p', 'q'], label: 'different' as const },
        { left: ['a', 'b', 'c', 'd'], right: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], label: 'different' as const },
        { left: ['div'], right: ['div'], label: 'different' as const }
      ];
      const report = calibrateCandidates(pairs);
      if (report.length !== 6) fail('report.length !== 6');
      const find = (method: string, size: number) => report.find((candidate) => candidate.method === method && candidate.shingle_size === size);
      const j1 = find('jaccard', 1);
      const j2 = find('jaccard', 2);
      const j3 = find('jaccard', 3);
      const c1 = find('containment', 1);
      const c2 = find('containment', 2);
      const c3 = find('containment', 3);
      if ([j1, j2, j3, c1, c2, c3].some((candidate) => candidate === undefined)) fail('[j1, j2, j3, c1, c2, c3].some((candidate) => candidate === undefined)');
      // Both similar pairs score 1 everywhere: no false negatives.
      if (report.some((candidate) => candidate.false_negative_rate !== 0)) fail('report.some((candidate) => candidate.false_negative_rate !== 0)');
      const near = (value: number, target: number): boolean => Math.abs(value - target) < 0.001;
      // j1: 4/8=0.5 not >0.5, P5 flags -> 1/3. j2: 3/7=0.43, P5 empty -> 0.
      // j3: 2/6=0.33, P5 empty -> 0. c1: 1 + P5 -> 2/3. c2/c3: P4 only -> 1/3.
      if (!near(j1!.false_positive_rate, 1 / 3) || j2!.false_positive_rate !== 0 || j3!.false_positive_rate !== 0) fail('!near(j1!.false_positive_rate, 1 / 3) || j2!.false_positive_rate !== 0 || j3!.false_positive_rate !== 0');
      if (!near(c1!.false_positive_rate, 2 / 3) || !near(c2!.false_positive_rate, 1 / 3) || !near(c3!.false_positive_rate, 1 / 3)) fail('!near(c1!.false_positive_rate, 2 / 3) || !near(c2!.false_positive_rate, 1 / 3) || !near(c3!.false_positive_rate, 1 / 3)');
      return 'pass' as const;
  }));

  // ---------- cycle scoping (brief-3, recovered) ----------

  results.push(await captureCase('open cycle scopes prep to the affected site and covers every pair', async () => {
      const { networkId, networkRoot, controlRoot } = reviewNet('cycle-2026-q2');
      try {
        const sites = [
          { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
          { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] },
          { siteId: 'site-3', pages: [{ url_path: '/', page_kind: 'home' }] }
        ];
        const cycle = {
          cycle_id: 'cycle-1',
          opened_at: '2026-05-10T00:00:00.000Z',
          sites: [{
            site_id: 'site-1',
            suggestions_sha256: sha256('suggestions'),
            baseline_revision: sha256('revision'),
            baseline_dist_tree_hash: sha256('dist'),
            ideas: [],
            state: 'open'
          }],
          gate_intent: null
        };
        await stageReviewNetwork(networkId, controlRoot, sites, {}, { updateCycles: [cycle] });
        const peerRoots = ['site-2', 'site-3'].map((siteId) => join(networkRoot, siteId));
        const peerBefore = await Promise.all(peerRoots.map((root) => treeHash(root, [])));
        const peerManifestBytes = peerRoots.map((root) => readFileSync(join(root, '08-review', 'capture', 'manifest.json')));

        await withCaptureStub(() => prepareRenderedReview(networkId));
        const manifest = reviewManifest(networkRoot);
        if (manifest.units.map((unit) => unit.unit_id).join(',') !== 'site-1,network-variety') fail("manifest.units.map((unit) => unit.unit_id).join(',') !== 'site-1,network-variety'");
        if (reviewHandoffs(networkRoot).length !== 1) fail('reviewHandoffs(networkRoot).length !== 1');
        // site-1's recapture rewrote its manifest: the staged findings carry
        // the pre-prep hash, so they are rewritten before the gate runs.
        await writeNetworkVarietyFindings(networkId, ['site-1', 'site-2', 'site-3']);
        // Peers untouched: capture tree hashes and manifest bytes identical.
        const peerAfter = await Promise.all(peerRoots.map((root) => treeHash(root, [])));
        if (JSON.stringify(peerBefore) !== JSON.stringify(peerAfter)) fail('JSON.stringify(peerBefore) !== JSON.stringify(peerAfter)');
        for (const [index, root] of peerRoots.entries()) {
          if (!readFileSync(join(root, '08-review', 'capture', 'manifest.json')).equals(peerManifestBytes[index])) fail("!readFileSync(join(root, '08-review', 'capture', 'manifest.json')).equals(peerManifestBytes[index])");
        }

        const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
        if (envelope.repairs.length !== 0) fail('envelope.repairs.length !== 0');
        if (envelope.p2_coverage.length !== 6) fail('envelope.p2_coverage.length !== 6'); // 3 pairs x chrome/main
        const coverageKeys = envelope.p2_coverage.map((row) => row.sites.join('+') + ':' + row.region).sort();
        if (JSON.stringify(coverageKeys) !== JSON.stringify(['site-1+site-2:chrome', 'site-1+site-2:main', 'site-1+site-3:chrome', 'site-1+site-3:main', 'site-2+site-3:chrome', 'site-2+site-3:main'])) fail("JSON.stringify(coverageKeys) !== JSON.stringify(['site-1+site-2:chrome', 'site-1+site-2:main', 'site-1+site-3:chrome', 'site-1+site-3:main', 'site-2+site-3:chrome', 'site-2+site-3:main'])");
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  }));

  results.push(await expectVerifyHalt('peer capture drift under an open cycle halts PEER_REVIEW_STALE', 'cycle-stale-2026-q2',
    [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-3', pages: [{ url_path: '/', page_kind: 'home' }] }],
    // A review hashes its own capture manifest: appending to site-3's
    // manifest marks only the peer's review stale.
    {}, ['PEER_REVIEW_STALE', 'site-3'],
    {
    updateCycles: [{
      cycle_id: 'cycle-1',
      opened_at: '2026-05-10T00:00:00.000Z',
      sites: [{ site_id: 'site-1', suggestions_sha256: sha256('s'), baseline_revision: sha256('r'), baseline_dist_tree_hash: sha256('d'), ideas: [], state: 'open' }],
      gate_intent: null
    }] },
    (root) => appendFileSync(join(root, 'site-3', '08-review', 'capture', 'manifest.json'), ' ')));

  results.push(await captureCase('rendered-review prep emits full handoff paths at a spaced repo root', async () => {
    // A second scratch repo whose path contains a space, bound for this case
    // only: the shared module root stays unspaced so the binding is local to
    // the code under test, not a global every case pays for.
    const spacedRoot = mkdtempSync(join(tmpdir(), 'test-audit-satellite-network spaced-'));
    const spacedSpec = join(spacedRoot, '.spec');
    const priorCwd = process.cwd();
    const priorProject = process.env.CLAUDE_PROJECT_DIR;
    const priorSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
    try {
      const spacedClaude = join(spacedRoot, '.claude');
      mkdirSync(join(spacedClaude, 'skills'), { recursive: true });
      for (const entry of readdirSync(join(checkoutRoot, '.claude'), { withFileTypes: true })) {
        if (entry.name === 'skills') continue;
        symlinkSync(join(checkoutRoot, '.claude', entry.name), join(spacedClaude, entry.name), entry.isDirectory() ? 'dir' : 'file');
      }
      for (const entry of readdirSync(join(checkoutRoot, '.claude', 'skills'), { withFileTypes: true })) {
        symlinkSync(join(checkoutRoot, '.claude', 'skills', entry.name), join(spacedClaude, 'skills', entry.name), entry.isDirectory() ? 'dir' : 'file');
      }
      symlinkSync(join(checkoutRoot, 'node_modules'), join(spacedRoot, 'node_modules'), 'dir');
      execFileSync('git', ['init', '-q'], { cwd: spacedRoot });
      process.env.CLAUDE_PROJECT_DIR = spacedRoot;
      process.env.TAMDOMA_TEST_SPEC_ROOT = spacedSpec;
      process.chdir(spacedRoot);
      resetRepoRootCache();
      setRepoRootOverride(spacedRoot);

      // prepareRenderedReview returns each emitted handoff's full path.
      const fnId = REVIEW_NET_PREFIX + 'spaced-fn-2026-q2';
      const fnNetwork = networkArtifactRoot(fnId);
      await writeReviewNetwork(fnId, networkControlRoot(fnId), [
        { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
        { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
      ]);
      const outcome = await withCaptureStub(() => prepareRenderedReview(fnId));
      if (outcome.units !== 3) fail('outcome.units !== 3');
      if (outcome.handoffs.length === 0) fail('no handoffs emitted');
      const fnHandoffRoot = join(fnNetwork, '08-review', 'handoffs');
      for (const handoff of outcome.handoffs) {
        if (!handoff.startsWith(spacedRoot + '/')) fail('handoff path truncated at the space: ' + handoff);
        if (!handoff.endsWith('.json')) fail('handoff line is not a bare .json path: ' + handoff);
        if (dirname(handoff) !== fnHandoffRoot || !existsSync(handoff)) fail('handoff path does not name an emitted file under 08-review/handoffs: ' + handoff);
      }

      // main prints units=<n> handoffs=<n> then this invocation's full paths.
      const mainId = REVIEW_NET_PREFIX + 'spaced-main-2026-q2';
      const mainNetwork = networkArtifactRoot(mainId);
      await writeReviewNetwork(mainId, networkControlRoot(mainId), [
        { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
        { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
      ]);
      const proc = spawnSync(process.execPath, [resolve(checkoutRoot, '.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts'), mainId], {
        cwd: spacedRoot,
        env: { ...process.env, CLAUDE_PROJECT_DIR: spacedRoot, TAMDOMA_TEST_SPEC_ROOT: spacedSpec, SATELLITE_REVIEW_CAPTURE_STUB: '1' },
        stdout: 'pipe',
        stderr: 'pipe'
      });
      if (proc.status !== 0) fail('prepare-rendered-review.ts exited ' + proc.status + ': ' + proc.stderr.toString());
      const lines = proc.stdout.toString().split('\n').map((line) => line.trim()).filter(Boolean);
      if (!/^units=3 handoffs=\d+$/.test(lines[0] ?? '')) fail('first stdout line is not the units= count: ' + JSON.stringify(lines[0]));
      const mainHandoffs = lines.slice(1);
      if (mainHandoffs.length === 0) fail('main printed no handoff paths');
      const mainHandoffRoot = join(mainNetwork, '08-review', 'handoffs');
      for (const line of mainHandoffs) {
        if (!line.startsWith(spacedRoot + '/')) fail('printed path truncated at the space: ' + line);
        if (dirname(line) !== mainHandoffRoot || !existsSync(line)) fail('printed path does not name an emitted file under 08-review/handoffs: ' + line);
      }
      // Every handoffs/*.json under this network came from this invocation,
      // so an equal printed set proves nothing from an earlier emit leaks in.
      const emitted = readdirSync(mainHandoffRoot).filter((name) => name.endsWith('.json')).map((name) => join(mainHandoffRoot, name)).sort();
      if (JSON.stringify([...mainHandoffs].sort()) !== JSON.stringify(emitted)) fail('printed set differs from emitted set: ' + JSON.stringify(mainHandoffs));
      return 'pass' as const;
    } finally {
      process.chdir(priorCwd);
      if (priorProject === undefined) delete process.env.CLAUDE_PROJECT_DIR; else process.env.CLAUDE_PROJECT_DIR = priorProject;
      if (priorSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT; else process.env.TAMDOMA_TEST_SPEC_ROOT = priorSpecRoot;
      resetRepoRootCache();
      rmSync(spacedRoot, { recursive: true, force: true });
    }
  }));

  results.push(await captureCase('no-cycle network prep reviews every site', async () => {
      const { networkId, networkRoot, controlRoot } = reviewNet('nocycle-2026-q2');
      try {
        // Prep-only: staging reviews first would mark every unit review_only.
        await writeReviewNetwork(networkId, controlRoot, [
          { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] },
          { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] },
          { siteId: 'site-3', pages: [{ url_path: '/', page_kind: 'home' }] }
        ]);
        await withCaptureStub(() => prepareRenderedReview(networkId));
        const manifest = reviewManifest(networkRoot);
        if (manifest.units.length !== 4) { fail('manifest.units.length !== 4'); }
        if (manifest.units.map((unit) => unit.unit_id).join(',') !== 'site-1,site-2,site-3,network-variety') fail("manifest.units.map((unit) => unit.unit_id).join(',') !== 'site-1,site-2,site-3,network-variety'");
        if (manifest.units.some((unit) => 'review_only' in unit)) fail("manifest.units.some((unit) => 'review_only' in unit)");
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
  }));

  // -----------------------------------------------------------------------
  // network-variety-review: the network-variety unit (criterion 1), the
  // shared finding schema (2), verify's repair-request / blocked writes
  // (3), the acceptance record (4) and the report scope statement (5).
  // -----------------------------------------------------------------------

  const varietyReviewSite = (siteId: string, designed: boolean): ReviewSiteSpec =>
    ({ siteId, pages: [{ url_path: '/', page_kind: 'home' }], designed });

  const varietyCycleId: string = '2026-q2';
  const varietyCycle = (...openSiteIds: string[]) => ({
    cycle_id: varietyCycleId,
    opened_at: '2026-05-10T00:00:00.000Z',
    sites: openSiteIds.map((siteId) => ({
      site_id: siteId,
      suggestions_sha256: sha256('var-s-' + siteId),
      baseline_revision: sha256('var-r-' + siteId),
      baseline_dist_tree_hash: sha256('var-d-' + siteId),
      ideas: [],
      state: 'open'
    })),
    gate_intent: null
  });

  const allPairs = (siteIds: string[]): [string, string][] => {
    const pairs: [string, string][] = [];
    for (let a = 0; a < siteIds.length; a += 1) {
      for (let b = a + 1; b < siteIds.length; b += 1) pairs.push([siteIds[a], siteIds[b]]);
    }
    return pairs;
  };

  // Caller-supplied same-look verdicts expanded to the full judged lattice
  // by varietyFindingsFor (defined beside writeNetworkVarietyFindings).
  const varietyFindingsFixture = (networkRoot: string, siteIds: string[], pairs: VarietyPairFixture[]): Record<string, unknown> =>
    varietyFindingsFor(networkRoot, siteIds, pairs);

  results.push(await captureCase('variety-prep emits the network-variety unit and captures every network homepage when a site is designed', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-prep-2026-q2');
    try {
      await writeReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true),
        varietyReviewSite('site-2', false),
        varietyReviewSite('site-3', false)
      ], { updateCycles: [varietyCycle('site-1', 'site-2')] });
      const outcome = await withCaptureStub(() => prepareRenderedReview(networkId));
      const manifest = reviewManifest(networkRoot);
      const unitIds = manifest.units.map((unit) => unit.unit_id);
      if (unitIds.join(',') !== 'site-1,site-2,network-variety') fail('unit_ids ' + unitIds.join(','));
      const variety = manifest.units[2];
      if (variety.unit_type !== 'network-variety') fail('variety.unit_type');
      if (variety.path !== '08-review/variety-findings.json') fail('variety.path');
      // The request manifest carries the repo-rooted spec_path the emitted
      // handoff carries: unit-outcomes fingerprints inputs under the repo
      // root, so an outdir-relative path resolves to nothing on read-back.
      if (variety.spec_path !== 'seo/satellite-network/fixture-review-variety-prep-2026-q2/08-review/variety-spec.json') fail('variety.spec_path ' + variety.spec_path);
      if (outcome.units !== 3) fail('outcome.units !== 3');
      const spec = readJsonFile<{ sites: Array<{ site_id: string; capture_manifest_path: string }> }>(join(networkRoot, '08-review', 'variety-spec.json'));
      if (spec.sites.map((site) => site.site_id).join(',') !== 'site-1,site-2,site-3') fail('spec sites');
      if (spec.sites[2].capture_manifest_path !== 'site-3/08-review/capture/manifest.json') fail('spec capture_manifest_path');
      const peerHome = captureManifest(networkRoot, 'site-3').pages.find((page) => page.url_path === '/');
      if (peerHome === undefined) fail('peer home page missing');
      const defaultWidths = peerHome.captures.filter((capture) => capture.state === 'default').map((capture) => capture.width).join(',');
      if (defaultWidths !== '360,1440') fail('peer default widths ' + defaultWidths);
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('variety-prep recaptures a rebuilt peer while a fresh peer keeps its capture bytes', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-peer-2026-q2');
    try {
      await writeReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true),
        varietyReviewSite('site-2', false),
        varietyReviewSite('site-3', false),
        varietyReviewSite('site-4', false)
      ], { updateCycles: [varietyCycle('site-1', 'site-2')] });
      await withCaptureStub(() => prepareRenderedReview(networkId));
      const peer3Path = join(networkRoot, 'site-3', '08-review', 'capture', 'manifest.json');
      const peer4Path = join(networkRoot, 'site-4', '08-review', 'capture', 'manifest.json');
      const peer4Before = readFileSync(peer4Path);
      // Peer rebuild: dist drift makes the stored capture stale for site-3.
      writeText(join(networkRoot, 'site-3', '07-build', 'dist', 'rebuilt.txt'), 'rebuilt\n');
      rebindRecordDist(join(networkRoot, 'site-3'));
      await withCaptureStub(() => prepareRenderedReview(networkId));
      const peer3 = captureManifest(networkRoot, 'site-3');
      if (peer3.dist_tree_hash !== await treeHash(join(networkRoot, 'site-3', '07-build', 'dist'), [])) fail('stale peer not recaptured');
      if (!readFileSync(peer4Path).equals(peer4Before)) fail('fresh peer recaptured');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('variety-prep recaptures peers with independent build-record and package drift', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-peer-bindings-2026-q2');
    try {
      await writeReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', false),
        varietyReviewSite('site-2', false),
        varietyReviewSite('site-3', true)
      ], { updateCycles: [varietyCycle('site-1')] });
      await withCaptureStub(() => prepareRenderedReview(networkId));

      const recordSite = join(networkRoot, 'site-2');
      const recordHash = await writeBuildRecord(recordSite, {
        ...await parseBuildRecord(recordSite),
        renderer_version: '1.0.1'
      });

      const packageSite = join(networkRoot, 'site-3');
      const packageCapturePath = join(packageSite, '08-review', 'capture', 'manifest.json');
      const packageCapture = readJsonFile<CaptureManifest & { site_package_hash: string }>(packageCapturePath);
      const stylesheet = join(packageSite, '05-design-system', 'site-design', 'site.css');
      writeText(stylesheet, readFileSync(stylesheet, 'utf8') + '/* updated package source */\n');
      const packageRecordHash = await writeBuildRecord(packageSite, {
        ...await parseBuildRecord(packageSite),
        input_hashes: await currentBuildInputHashes(packageSite)
      });
      // Bind the capture to the fresh build record so only its package hash is stale.
      writeJson(packageCapturePath, { ...packageCapture, build_record_hash: packageRecordHash });

      await withCaptureStub(() => prepareRenderedReview(networkId));

      if (captureManifest(networkRoot, 'site-2').build_record_hash !== recordHash) {
        fail('peer with build-record-only drift was not recaptured');
      }
      const recapturedPackage = readJsonFile<{ site_package_hash: string }>(packageCapturePath);
      if (recapturedPackage.site_package_hash !== await sitePackageHash(packageSite)) {
        fail('peer with package-binding drift was not recaptured');
      }
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('variety-prep resumes without recapture when the requirements fingerprint matches', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-resume-2026-q2');
    try {
      await writeReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true),
        varietyReviewSite('site-2', false),
        varietyReviewSite('site-3', false)
      ], { updateCycles: [varietyCycle('site-1', 'site-2')] });
      await withCaptureStub(() => prepareRenderedReview(networkId));
      const peer3Path = join(networkRoot, 'site-3', '08-review', 'capture', 'manifest.json');
      const peer3Before = readFileSync(peer3Path);
      const second = await withCaptureStub(() => prepareRenderedReview(networkId));
      if (!readFileSync(peer3Path).equals(peer3Before)) fail('peer recaptured on resume');
      if (second.units !== 3) fail('second.units !== 3, got ' + second.units);
      const manifest = reviewManifest(networkRoot);
      if (manifest.units.length !== 3 || manifest.units[2].unit_id !== 'network-variety') fail('resumed manifest lost the variety unit');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('variety-prep completes its variety unit and invalidates changed peer captures', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-outcome-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true), varietyReviewSite('site-2', false)
      ], {}, {});
      const prep: { handoffs: string[] } = await withCaptureStub(() => prepareRenderedReview(networkId));
      const findingsPath: string = join(networkRoot, '08-review', 'variety-findings.json');
      writeJson(findingsPath, varietyFindingsFixture(networkRoot, ['site-1', 'site-2'], [
        { sites: ['site-1', 'site-2'], same_design: false, reasons: varietyReasons(false) }
      ]));
      const logPath: string = join(networkRoot, '08-review', 'variety-worker.md');
      writeText(logPath, '---\n' + dumpYaml({
        skill: 'test-rendered-satellite-batch', result: 'DONE', coverage: 'complete',
        units: ['site-1', 'site-2', 'network-variety'].map((siteId: string) => ({
          unit_id: siteId, result: 'done', findings: [],
          outputs: [siteId === 'network-variety' ? findingsPath : join(networkRoot, siteId, '08-review', 'site-review.json')]
        }))
      }) + '---\n');
      const outcomes: ReturnType<typeof evaluateAttempt> = evaluateAttempt(prep.handoffs[0], logPath);
      if (outcomes.some((outcome) => outcome.disposition !== 'complete')) fail('valid worker artifacts did not complete every unit');
      const reviewDir: string = join(networkRoot, '08-review');
      if (unfinishedUnits(reviewDir, reviewManifest(networkRoot)).has('network-variety')) fail('completed variety unit remains unfinished');
      appendFileSync(join(networkRoot, 'site-2', '08-review', 'capture', 'manifest.json'), ' ');
      if (!unfinishedUnits(reviewDir, reviewManifest(networkRoot)).has('network-variety')) fail('changed peer capture retained variety completion');
      const retry: ReturnType<typeof evaluateAttempt> = evaluateAttempt(prep.handoffs[0], logPath);
      if (retry.find((outcome) => outcome.unit_id === 'network-variety')!.disposition !== 'unresolved') fail('stale variety findings completed on retry');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('variety-prep preserves the request after captures first appear', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-resume-request-2026-q2');
    try {
      await writeReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true), varietyReviewSite('site-2', false)
      ]);
      await withCaptureStub(() => prepareRenderedReview(networkId));
      const requestPath: string = join(networkRoot, '08-review', 'request.json');
      const before: string = readFileSync(requestPath, 'utf8');
      await withCaptureStub(() => prepareRenderedReview(networkId));
      if (readFileSync(requestPath, 'utf8') !== before) fail('unchanged capture inputs replaced the request fingerprint');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // peer-capture-freshness criterion 1: appending bytes to a measurement
  // source (build, dist and package untouched) still invalidates the request
  // fingerprint, so the next prep recaptures the affected sites — but a
  // peer's capture is no longer bound to measurement drift, so peer bytes
  // stay identical and verify accepts the round with no PEER_REVIEW_STALE;
  // a rerun with nothing changed resumes. The mutation lands on a copy of
  // the measurement sources under os.tmpdir(); SATELLITE_MEASUREMENT_SOURCE_DIR
  // points the real prep/capture code at that copy so the checkout is never
  // written. Verify runs before the byte assertions so it executes in every
  // world: before the fix it halts PEER_REVIEW_STALE here, the #924 shape.
  results.push(await captureCase('measurement drift recaptures affected sites only, peers byte-identical, verify accepts', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('measure-src-2026-q2');
    const libDir = join(checkoutRoot, '.claude', 'skills', '_shared', 'libraries');
    const srcDir = mkdtempSync(join(tmpdir(), 'measure-src-'));
    const copiedLib = join(srcDir, '_shared', 'libraries');
    const copiedPrepDir = join(srcDir, 'test-audit-satellite-network', 'scripts');
    mkdirSync(copiedLib, { recursive: true });
    mkdirSync(copiedPrepDir, { recursive: true });
    copyFileSync(join(libDir, 'page-measure.mjs'), join(copiedLib, 'page-measure.mjs'));
    copyFileSync(join(libDir, 'satellite-site-capture.ts'), join(copiedLib, 'satellite-site-capture.ts'));
    copyFileSync(
      join(checkoutRoot, '.claude', 'skills', 'test-audit-satellite-network', 'scripts', 'prepare-rendered-review.ts'),
      join(copiedPrepDir, 'prepare-rendered-review.ts'),
    );
    const measureFile = join(copiedLib, 'page-measure.mjs');
    const priorEnv = process.env.SATELLITE_MEASUREMENT_SOURCE_DIR;
    process.env.SATELLITE_MEASUREMENT_SOURCE_DIR = copiedLib;
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true),
        varietyReviewSite('site-2', false),
        varietyReviewSite('site-3', false),
        varietyReviewSite('site-4', false)
      ], {}, { updateCycles: [varietyCycle('site-1', 'site-2')] });
      // Establish the completed round's request record; stub captures are
      // byte-deterministic, so the staged reviews and findings stay fresh.
      await withCaptureStub(() => prepareRenderedReview(networkId));
      const manifestPath = (siteId: string): string =>
        join(networkRoot, siteId, '08-review', 'capture', 'manifest.json');
      const ids = ['site-1', 'site-2', 'site-3', 'site-4'];
      const peerIds = ['site-3', 'site-4'];
      const manifestsBefore = new Map(ids.map((siteId) => [siteId, readFileSync(manifestPath(siteId))]));
      const peerRoots = peerIds.map((siteId) => join(networkRoot, siteId));
      const peerTreesBefore = await Promise.all(peerRoots.map((root) => treeHash(root, [])));
      const requestPath = join(networkRoot, '08-review', 'request.json');
      const requestBefore = readFileSync(requestPath);

      writeFileSync(measureFile, readFileSync(measureFile) + '\n// measurement-source mutation\n');
      await withCaptureStub(() => prepareRenderedReview(networkId));

      // The mutation forces a fresh request: the affected sites recapture
      // (their manifests carry the new measurement hash), the request
      // fingerprint changes.
      for (const siteId of ['site-1', 'site-2']) {
        const after = readFileSync(manifestPath(siteId));
        if (after.equals(manifestsBefore.get(siteId) as Buffer)) {
          fail(siteId + ' capture not recaptured after the measurement-source change');
        }
      }
      if (readFileSync(requestPath).equals(requestBefore)) {
        fail('request fingerprint did not change when the measurement source did');
      }

      // The round's reviews catch up to the affected recapture; peers keep
      // the reviews bound to their untouched captures.
      for (const siteId of ['site-1', 'site-2']) {
        await writeFreshSiteReview(networkId, siteId, { result: 'pass', findings: [] });
      }
      await writeNetworkVarietyFindings(networkId, ids);

      // Verify accepts the round with no PEER_REVIEW_STALE: a measurement
      // edit alone never invalidates a peer review again.
      const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      if (envelope.repairs.length !== 0) fail('envelope.repairs.length !== 0');

      // Peers byte-identical: manifest bytes and whole capture trees.
      for (const siteId of peerIds) {
        if (!readFileSync(manifestPath(siteId)).equals(manifestsBefore.get(siteId) as Buffer)) {
          fail(siteId + ' peer manifest recaptured after a measurement-only change');
        }
      }
      const peerTreesAfter = await Promise.all(peerRoots.map((root) => treeHash(root, [])));
      if (JSON.stringify(peerTreesBefore) !== JSON.stringify(peerTreesAfter)) {
        fail('peer capture trees changed after a measurement-only change');
      }

      // Nothing changed since the recapture — the mutation is still in
      // place, so the third run must resume, not recapture.
      const manifestsRecaptured = new Map(ids.map((siteId) => [siteId, readFileSync(manifestPath(siteId))]));
      const requestAfter = readFileSync(requestPath);
      await withCaptureStub(() => prepareRenderedReview(networkId));
      for (const siteId of ids) {
        if (!readFileSync(manifestPath(siteId)).equals(manifestsRecaptured.get(siteId) as Buffer)) {
          fail(siteId + ' recaptured on an unchanged rerun');
        }
      }
      if (!readFileSync(requestPath).equals(requestAfter)) {
        fail('request fingerprint changed on an unchanged rerun');
      }
      return 'pass' as const;
    } finally {
      if (priorEnv === undefined) delete process.env.SATELLITE_MEASUREMENT_SOURCE_DIR;
      else process.env.SATELLITE_MEASUREMENT_SOURCE_DIR = priorEnv;
      rmSync(srcDir, { recursive: true, force: true });
      cleanupReviewNets();
    }
  }));

  // peer-capture-freshness criterion 2: a peer whose capture manifest lacks
  // a state the variety unit reads (menu-open, header — stripped here) is
  // recaptured through the same route a rebuilt peer takes, and verify then
  // halts PEER_REVIEW_STALE naming it instead of passing on incomplete
  // variety evidence. A second stripped peer loses only its home default
  // captures — the default evidence the variety unit reads per judged kind.
  // The control peer loses only nav-groups entries —
  // never variety evidence — and must stay byte-identical. Verify runs
  // before the recapture assertions so the pre-fix world fails at its own
  // observable: verify passing silently.
  results.push(await captureCase('a peer missing a variety-read state is recaptured and verify halts PEER_REVIEW_STALE naming it', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('peer-state-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true),
        varietyReviewSite('site-2', false),
        varietyReviewSite('site-3', false),
        varietyReviewSite('site-4', false),
        varietyReviewSite('site-5', false)
      ], {}, { updateCycles: [varietyCycle('site-1', 'site-2')] });
      await withCaptureStub(() => prepareRenderedReview(networkId));
      const manifestPath = (siteId: string): string =>
        join(networkRoot, siteId, '08-review', 'capture', 'manifest.json');
      const ids = ['site-1', 'site-2', 'site-3', 'site-4', 'site-5'];
      // The manifest is the only surface prep's peer freshness reads, so the
      // strip edits the entries alone — a capture directory from before the
      // state captures existed. Reviews and findings rebind to the mutated
      // bytes: the pre-fix world is one where everything reads fresh and
      // verify passes on incomplete evidence.
      const stripCaptureStates = (siteId: string, states: CaptureState[]): void => {
        const filePath = manifestPath(siteId);
        const manifest = readJsonFile<CaptureManifest>(filePath);
        for (const page of manifest.pages) {
          page.captures = page.captures.filter((capture) => !states.includes(capture.state));
        }
        writeFileSync(filePath, JSON.stringify(manifest, null, 2) + '\n');
      };
      stripCaptureStates('site-3', ['menu-open', 'header']);
      stripCaptureStates('site-4', ['nav-groups']);
      // site-5 keeps every shell state and loses only its home default
      // captures — the default-evidence-per-judged-kind omission of
      // review-B F1.
      const site5Path = manifestPath('site-5');
      const site5Manifest = readJsonFile<CaptureManifest>(site5Path);
      for (const page of site5Manifest.pages) {
        if (page.url_path === '/') page.captures = page.captures.filter((capture) => capture.state !== 'default');
      }
      writeFileSync(site5Path, JSON.stringify(site5Manifest, null, 2) + '\n');
      for (const siteId of ['site-3', 'site-4', 'site-5']) {
        await writeFreshSiteReview(networkId, siteId, { result: 'pass', findings: [] });
      }
      await writeNetworkVarietyFindings(networkId, ids);
      const controlBefore = readFileSync(manifestPath('site-4'));
      const controlTreeBefore = await treeHash(join(networkRoot, 'site-4'), []);

      await withCaptureStub(() => prepareRenderedReview(networkId));

      // The round's reviews catch up to the affected recapture; the variety
      // findings rebind to the current manifests.
      for (const siteId of ['site-1', 'site-2']) {
        await writeFreshSiteReview(networkId, siteId, { result: 'pass', findings: [] });
      }
      await writeNetworkVarietyFindings(networkId, ids);

      // Verify first: the recaptured peer's review is bound to the mutated
      // manifest, so the standing freshness rule halts naming the peer —
      // the route a rebuilt peer takes today.
      let haltMessage: string | null = null;
      try {
        await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      } catch (error) {
        haltMessage = (error as Error).message;
      }
      if (haltMessage === null) fail('verify passed silently on incomplete variety evidence');
      if (!haltMessage.includes('PEER_REVIEW_STALE')) fail('halt is not PEER_REVIEW_STALE: ' + haltMessage);
      if (!haltMessage.includes('site-3')) fail('halt does not name site-3: ' + haltMessage);

      // The stripped peer was recaptured: its manifest changed and carries
      // the variety states again.
      const recaptured = captureManifest(networkRoot, 'site-3');
      const recapturedStates = recaptured.pages.flatMap((page) => page.captures.map((capture) => capture.state + '@' + capture.width));
      for (const needed of ['menu-open@390', 'header@1024', 'header@1440']) {
        if (!recapturedStates.includes(needed)) fail('recaptured manifest missing ' + needed);
      }
      // The control peer — missing only nav-groups, which the variety unit
      // never reads — is byte-identical, capture tree included.
      if (!readFileSync(manifestPath('site-4')).equals(controlBefore)) {
        fail('control peer recaptured over a non-variety state');
      }
      if (await treeHash(join(networkRoot, 'site-4'), []) !== controlTreeBefore) {
        fail('control peer capture tree changed');
      }
      // The peer missing only its home default captures is recaptured too:
      // the variety unit judges a default per shared kind at both widths.
      const recapturedDefaults = captureManifest(networkRoot, 'site-5');
      const recapturedHome = recapturedDefaults.pages.find((page) => page.url_path === '/');
      const recapturedDefaultWidths = new Set(
        (recapturedHome?.captures ?? []).filter((capture) => capture.state === 'default').map((capture) => capture.width)
      );
      for (const width of [360, 1440]) {
        if (!recapturedDefaultWidths.has(width)) fail('recaptured manifest missing default@' + width);
      }
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // peer-capture-freshness criterion 2, review-B F3: the variety unit judges
  // a default at both widths on the same captured page, so widths split
  // across two pages of one kind are incomplete evidence. The layout is the
  // real capture shape: one page per kind plus the depth-two sample, which
  // here shares the article kind. The split peer keeps its shell states, so
  // only the width-pair requirement can recapture it — and verify then
  // halts PEER_REVIEW_STALE naming it.
  results.push(await captureCase('a peer with default captures split across same-kind pages is recaptured and verify halts PEER_REVIEW_STALE naming it', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('peer-split-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true),
        { siteId: 'site-2', pages: [
          { url_path: '/', page_kind: 'home' },
          { url_path: '/guides', page_kind: 'article', depth: 1 },
          { url_path: '/guides/drains', page_kind: 'article', depth: 2 }
        ], designed: false },
        varietyReviewSite('site-3', false)
      ], {}, { updateCycles: [varietyCycle('site-1')] });
      await withCaptureStub(() => prepareRenderedReview(networkId));
      const manifestPath = (siteId: string): string =>
        join(networkRoot, siteId, '08-review', 'capture', 'manifest.json');
      const ids = ['site-1', 'site-2', 'site-3'];
      // Split site-2's article widths: /guides keeps only 1440, the
      // depth-two /guides/drains keeps only 360. Every shell state stays.
      const splitWidths = new Map<string, number>([['/guides', 1440], ['/guides/drains', 360]]);
      const site2Path = manifestPath('site-2');
      const site2Manifest = readJsonFile<CaptureManifest>(site2Path);
      for (const page of site2Manifest.pages) {
        const keptWidth = splitWidths.get(page.url_path);
        if (keptWidth === undefined) continue;
        page.captures = page.captures.filter((capture) => capture.state !== 'default' || capture.width === keptWidth);
      }
      writeFileSync(site2Path, JSON.stringify(site2Manifest, null, 2) + '\n');
      await writeFreshSiteReview(networkId, 'site-2', { result: 'pass', findings: [] });
      await writeNetworkVarietyFindings(networkId, ids);

      await withCaptureStub(() => prepareRenderedReview(networkId));

      // The round's reviews catch up to the affected recapture.
      await writeFreshSiteReview(networkId, 'site-1', { result: 'pass', findings: [] });
      await writeNetworkVarietyFindings(networkId, ids);

      let haltMessage: string | null = null;
      try {
        await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      } catch (error) {
        haltMessage = (error as Error).message;
      }
      if (haltMessage === null) fail('verify passed silently on split-width variety evidence');
      if (!haltMessage.includes('PEER_REVIEW_STALE')) fail('halt is not PEER_REVIEW_STALE: ' + haltMessage);
      if (!haltMessage.includes('site-2')) fail('halt does not name site-2: ' + haltMessage);

      // The recaptured manifest holds a complete width pair on one page of
      // the article kind.
      const recaptured = captureManifest(networkRoot, 'site-2');
      const articlePages = recaptured.pages.filter((page) => page.page_kind === 'article');
      const pairPage = articlePages.find((page) => {
        const widths = new Set(page.captures.filter((capture) => capture.state === 'default').map((capture) => capture.width));
        return widths.has(360) && widths.has(1440);
      });
      if (pairPage === undefined) fail('recaptured manifest has no article page with both default widths');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('variety-prep halts naming the peer whose sitemap is missing', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-peersitemap-2026-q2');
    try {
      await writeReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true),
        varietyReviewSite('site-2', false),
        varietyReviewSite('site-3', false)
      ], { updateCycles: [varietyCycle('site-1', 'site-2')] });
      rmSync(join(networkRoot, 'site-3', '03-ia', 'sitemap.json'));
      try {
        await withCaptureStub(() => prepareRenderedReview(networkId));
        fail('prepareRenderedReview did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        const message = (error as Error).message;
        if (!message.includes('site-3')) fail('halt did not name site-3: ' + message);
      }
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('variety-prep emits the network-variety unit even when no site is designed', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-off-2026-q2');
    try {
      await writeReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', false),
        varietyReviewSite('site-2', false),
        varietyReviewSite('site-3', false)
      ], { updateCycles: [varietyCycle('site-1', 'site-2')] });
      await withCaptureStub(() => prepareRenderedReview(networkId));
      const manifest = reviewManifest(networkRoot);
      // Pair coverage exists on pooled networks too: the variety unit is
      // unconditional at two or more config sites.
      if (manifest.units.map((unit) => unit.unit_id).join(',') !== 'site-1,site-2,network-variety') fail('unexpected units');
      if (!existsSync(join(networkRoot, 'site-3', '08-review', 'capture', 'manifest.json'))) fail('peer not captured for the lattice');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // -----------------------------------------------------------------------
  // variety-pair-carry: 08-review/variety-carry.json — prep carries the
  // lattice positions whose two sites' design keys stand since the findings
  // that judged them, writeVarietyFindings merges the carried verdicts,
  // stamps fresh capture hashes and records the keys for the next round.
  // -----------------------------------------------------------------------

  // Shape of the carry file prep writes: `carried` holds prior verdicts
  // verbatim, `judge` lattice positions, `design_keys` per packaged site.
  interface VarietyCarryFile {
    carried: Array<{ sites: string[]; state: string; page_kind?: string; same_design: boolean; reasons: Record<string, string> }>;
    judge: Array<{ sites: string[]; state: string; page_kind?: string }>;
    design_keys: Record<string, { site_package_hash: string; chrome_sha256: string; renderer_version: string; photo_layout_sha256: string }>;
  }
  const carryKey = (sites: string[], state: string, kind: string): string => JSON.stringify([[...sites].sort(), state, kind]);
  // The lattice the test computes itself — every unordered pair, one
  // desktop-chrome, one phone-menu-open and one default entry per shared
  // kind. The carry fixtures below are all single-kind 'home' networks.
  const carryLatticeKeys = (siteIds: string[]): Set<string> => {
    const keys = new Set<string>();
    for (let a = 0; a < siteIds.length; a++) {
      for (let b = a + 1; b < siteIds.length; b++) {
        const pair = [siteIds[a], siteIds[b]];
        keys.add(carryKey(pair, 'desktop-chrome', ''));
        keys.add(carryKey(pair, 'phone-menu-open', ''));
        keys.add(carryKey(pair, 'default', 'home'));
      }
    }
    return keys;
  };
  const readVarietyCarry = (networkRoot: string): VarietyCarryFile => {
    const carryFile = join(networkRoot, '08-review', 'variety-carry.json');
    if (!existsSync(carryFile)) fail('variety-carry.json missing at ' + carryFile);
    return readJsonFile<VarietyCarryFile>(carryFile);
  };
  const carryKeysOf = (positions: Array<{ sites: string[]; state: string; page_kind?: string }>): Set<string> =>
    new Set(positions.map((position) => carryKey(position.sites, position.state, position.state === 'default' ? position.page_kind as string : '')));
  const assertCarryDesignKeys = (carry: VarietyCarryFile, siteIds: string[], label: string): void => {
    for (const siteId of siteIds) {
      const key = carry.design_keys[siteId];
      if (key === undefined) fail(label + ': no design key recorded for ' + siteId);
      if (!/^[0-9a-f]{64}$/.test(key.site_package_hash) || !/^[0-9a-f]{64}$/.test(key.chrome_sha256) || !/^[0-9a-f]{64}$/.test(key.photo_layout_sha256) || key.renderer_version.length === 0) {
        fail(label + ': malformed design key for ' + siteId + ': ' + JSON.stringify(key));
      }
    }
  };
  const carryHomeSite = (siteId: string, designed: boolean, bytes: string): ReviewSiteSpec =>
    ({ siteId, pages: [{ url_path: '/', page_kind: 'home', photos: [{ file: 'hero.webp', bytes }] }], designed });
  const CARRY_NETWORK_SITES: ReviewSiteSpec[] = [
    carryHomeSite('site-1', true, 'hero-bytes-one'),
    carryHomeSite('site-2', true, 'hero-bytes-two'),
    carryHomeSite('site-3', true, 'hero-bytes-three')
  ];
  // Round-one findings with a unique reason marker per lattice position, so
  // the merged file proves each carried verdict round-tripped verbatim.
  const writeCarryRoundOneFindings = async (networkRoot: string, siteIds: string[]): Promise<void> => {
    const findings = varietyFindingsFor(networkRoot, siteIds, []);
    const subject = 'an empty treatment room';
    const homepagePhotos: HomepagePhotos = {
      sites: siteIds.map((site, index) => ({ site, photos: [index < 2 ? subject : 'a reception desk'] })),
      call: 'converged',
      reason: 'The first two sites show an empty treatment room.',
      groups: [{ sites: siteIds.slice(0, 2), subject }]
    };
    findings.homepage_photos = homepagePhotos;
    findings.pairs = (findings.pairs as Array<Record<string, unknown>>).map((pair) => ({
      ...pair,
      reasons: Object.fromEntries(Object.entries(pair.reasons as Record<string, string>).map(([aspect]) => [
        aspect,
        'r1 ' + aspect + ' ' + [...(pair.sites as string[])].sort().join('+') + ' ' + (pair.state as string) + ' ' + ((pair.page_kind as string | undefined) ?? '')
      ]))
    }));
    const { writeVarietyFindings } = await import('../../_shared/libraries/satellite-review-records');
    await writeVarietyFindings(networkRoot, findings as never);
  };
  // Round-one staging shared by the carry cases: audit payloads, capture,
  // findings, reviews and a pass verdict for the one photo every fixture
  // site carries. Round-one audit bytes stay fixed: every mutation lands in
  // round two and their staleness is irrelevant.
  const stageCarryRoundOne = async (
    networkId: string,
    controlRoot: string,
    sites: ReviewSiteSpec[]
  ): Promise<void> => {
    const networkRoot = networkArtifactRoot(networkId);
    await writeReviewNetwork(networkId, controlRoot, sites, { updateCycles: [varietyCycle('site-1', 'site-2', 'site-3')] });
    for (const site of sites) {
      const siteRoot = join(networkRoot, site.siteId);
      const payload = await buildPayload(siteRoot, site.siteId, sha256('review|' + networkId + '|' + site.siteId));
      writeJson(join(siteRoot, '08-audit', 'per-site-comparison-payload.json'), { ...payload, favicon: await payloadFavicon(siteRoot, site.siteId) });
    }
    await withCaptureStub(() => prepareRenderedReview(networkId));
    // Round-one prep already wrote the carry file, before any findings
    // exist: nothing carries and every lattice position is judged.
    const firstCarry = readVarietyCarry(networkRoot);
    if (firstCarry.carried.length !== 0) fail('round-one prep carried verdicts without findings');
    if (carryKeysOf(firstCarry.judge).size !== carryLatticeKeys(sites.map((site) => site.siteId)).size) fail('round-one prep does not judge the full lattice');
    await writeCarryRoundOneFindings(networkRoot, sites.map((site) => site.siteId));
    for (const site of sites) {
      await writeFreshSiteReview(networkId, site.siteId, { result: 'pass', findings: [] });
      writeKeyedPhotoVerdicts(networkRoot, site.siteId, [{
        entry_index: 0,
        url_path: '/',
        asset_href: photoAssetHref('home', (site.pages[0].photos ?? [])[0].bytes, 'webp'),
        rule_version: PHOTO_RELEVANCE_RULE_VERSION,
        result: 'pass',
        shows: 'an empty treatment room'
      }]);
    }
  };
  // #918's run: a photo swap on every site — same page, placement and
  // target, new bytes and file — and the rebuild the changed inputs model:
  // the dist asset and the built page's img src re-render to the new bytes
  // before the record re-pins.
  const swapCarryPhotos = async (networkRoot: string, siteIds: string[]): Promise<void> => {
    for (const siteId of siteIds) {
      const siteRoot = join(networkRoot, siteId);
      const photosPath = join(siteRoot, '06-images', 'photos.json');
      const photos = readJsonFile<{ entries: Array<Record<string, unknown>> }>(photosPath);
      photos.entries[0].file = 'hero-r2.webp';
      writeJson(photosPath, photos);
      const bytes = 'hero-bytes-r2-' + siteId;
      writeText(join(siteRoot, '06-images', 'pages', 'home', 'hero-r2.webp'), bytes);
      writeText(join(siteRoot, '07-build', 'dist', photoAssetHref('home', bytes, 'webp').slice(1)), bytes);
      const indexPath = join(siteRoot, '07-build', 'dist', 'index.html');
      writeText(indexPath, readFileSync(indexPath, 'utf8').replace(/\/assets\/home\.[0-9a-f]+\.webp/, photoAssetHref('home', bytes, 'webp')));
      await refreshRecordedInputs(siteRoot);
    }
  };

  results.push(await captureCase('variety-pair-carry criterion 1: a photo swap alone carries the lattice; the writer merges, replaces strays and stamps fresh capture hashes', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-carry-swap-2026-q2');
    try {
      await stageCarryRoundOne(networkId, controlRoot, CARRY_NETWORK_SITES);
      await swapCarryPhotos(networkRoot, ['site-1', 'site-2', 'site-3']);
      await withCaptureStub(() => prepareRenderedReview(networkId));
      const lattice = carryLatticeKeys(['site-1', 'site-2', 'site-3']);
      const carry = readVarietyCarry(networkRoot);
      if (carryKeysOf(carry.judge).size !== 0) fail('positions listed to judge under a photo swap: ' + JSON.stringify(carry.judge));
      if (carryKeysOf(carry.carried).size !== lattice.size) fail('carried positions do not cover the lattice: ' + carryKeysOf(carry.carried).size + ' of ' + lattice.size);
      assertCarryDesignKeys(carry, ['site-1', 'site-2', 'site-3'], 'swap');
      // The round-two worker judges only the carry file's judge list — here
      // none — and writes no verdict for a carried position. Malice proof:
      // write one anyway; the writer must replace it with the carried one.
      const workerFindings = varietyFindingsFor(networkRoot, ['site-1', 'site-2', 'site-3'], []);
      const homepagePhotos: HomepagePhotos = {
        sites: [
          { site: 'site-1', photos: ['a practitioner working with a patient'] },
          { site: 'site-2', photos: ['a row of exercise equipment'] },
          { site: 'site-3', photos: ['the clinic entrance'] }
        ],
        call: 'not_converged',
        reason: 'The new home photos show three different subjects.',
        groups: []
      };
      workerFindings.homepage_photos = homepagePhotos;
      workerFindings.pairs = [{
        ...(workerFindings.pairs as Array<Record<string, unknown>>)[0],
        same_design: true,
        reasons: { composition: 'r2 wrong', type: 'r2 wrong', colour: 'r2 wrong', imagery: 'r2 wrong' }
      }];
      const { writeVarietyFindings } = await import('../../_shared/libraries/satellite-review-records');
      await writeVarietyFindings(networkRoot, workerFindings as never);
      const written = readJsonFile<{
        pairs: Array<{ sites: string[]; state: string; page_kind?: string; same_design: boolean; reasons: Record<string, string> }>;
        capture_manifest_hashes: Record<string, string>;
        design_keys?: Record<string, { site_package_hash: string }>;
        homepage_photos: HomepagePhotos;
      }>(join(networkRoot, '08-review', 'variety-findings.json'));
      // Every lattice position lands exactly once; carried positions read
      // the round-one verdicts verbatim; the stray is replaced.
      if (written.pairs.length !== lattice.size) fail('merged lattice size ' + written.pairs.length + ' != ' + lattice.size);
      const positions = new Set<string>();
      for (const pair of written.pairs) {
        const key = carryKey(pair.sites, pair.state, pair.state === 'default' ? pair.page_kind as string : '');
        if (!lattice.has(key)) fail('merged verdict outside the lattice: ' + key);
        if (positions.has(key)) fail('position written twice: ' + key);
        positions.add(key);
        if (!Object.values(pair.reasons).every((reason) => reason.startsWith('r1 '))) fail('carried verdict not verbatim at ' + key + ': ' + JSON.stringify(pair.reasons));
        if (pair.same_design !== false) fail('carried verdict replaced by the round-two stray at ' + key);
      }
      if (positions.size !== lattice.size) fail('merged lattice positions ' + positions.size + ' != ' + lattice.size);
      // Capture hashes read fresh against the round-two manifests even
      // though every verdict was judged on the round-one capture.
      for (const siteId of ['site-1', 'site-2', 'site-3']) {
        const expected = reviewSha256File(join(networkRoot, siteId, '08-review', 'capture', 'manifest.json'));
        if (written.capture_manifest_hashes[siteId] !== expected) fail('capture hash for ' + siteId + ' not stamped from the current manifest');
      }
      // The findings record the round-two keys for the next round.
      if (written.design_keys === undefined) fail('design_keys unrecorded');
      for (const siteId of ['site-1', 'site-2', 'site-3']) {
        if (!/^[0-9a-f]{64}$/.test(written.design_keys[siteId]?.site_package_hash ?? '')) fail('no design key recorded for ' + siteId);
      }
      // The full review pass goes through with every pair carried: the
      // variety unit is rerun (its fingerprint holds no carry verdicts) and
      // the merge converges without a single pair judged this round.
      for (const siteId of ['site-1', 'site-2', 'site-3']) {
        await writeFreshSiteReview(networkId, siteId, { result: 'pass', findings: [] });
        writeKeyedPhotoVerdicts(networkRoot, siteId, [{
          entry_index: 0,
          url_path: '/',
          asset_href: photoAssetHref('home', 'hero-bytes-r2-' + siteId, 'webp'),
          rule_version: PHOTO_RELEVANCE_RULE_VERSION,
          result: 'pass',
          shows: 'an empty treatment room'
        }]);
      }
      const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      if (!envelope.review_results.every((entry) => entry.result === 'pass')) fail('review pass failed under full carry: ' + JSON.stringify(envelope.review_results));
      if (stableJson(written.homepage_photos) !== stableJson(homepagePhotos)) fail('merged findings did not preserve the current homepage-photo record');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // criterion 4 mutations: each key leg's change on site-2 re-judges
  // exactly the pairs touching site-2 and carries the rest.
  const carryMutationCases: Array<{ name: string; mutate: (networkRoot: string) => void | Promise<void> }> = [
    {
      name: 'site-package',
      mutate: async (networkRoot) => {
        appendFileSync(join(networkRoot, 'site-2', '05-design-system', 'site-design', 'site.css'), '/* round-two package change */\n');
        await refreshRecordedInputs(join(networkRoot, 'site-2'));
      }
    },
    {
      name: 'chrome',
      mutate: async (networkRoot) => {
        const chromePath = join(networkRoot, 'site-2', '04-content', 'chrome.json');
        const chrome = readJsonFile<Record<string, unknown>>(chromePath);
        writeJson(chromePath, { ...chrome, footer_line: 'Round-two footer line' });
        await refreshRecordedInputs(join(networkRoot, 'site-2'));
      }
    },
    {
      name: 'renderer-version',
      mutate: async (networkRoot) => {
        const siteRoot = join(networkRoot, 'site-2');
        await writeBuildRecord(siteRoot, { ...await parseBuildRecord(siteRoot), renderer_version: '1.0.1' });
      }
    },
    {
      name: 'photo-layout',
      mutate: async (networkRoot) => {
        const photosPath = join(networkRoot, 'site-2', '06-images', 'photos.json');
        const photos = readJsonFile<{ entries: Array<Record<string, unknown>> }>(photosPath);
        photos.entries[0].placement = 'hero-image';
        writeJson(photosPath, photos);
        await refreshRecordedInputs(join(networkRoot, 'site-2'));
      }
    }
  ];
  for (const mutationCase of carryMutationCases) {
    results.push(await captureCase('variety-pair-carry criterion 4: a changed ' + mutationCase.name + ' re-judges the pairs touching the site and carries the rest', async () => {
      const { networkId, networkRoot, controlRoot } = reviewNet('variety-carry-' + mutationCase.name + '-2026-q2');
      try {
        await stageCarryRoundOne(networkId, controlRoot, CARRY_NETWORK_SITES);
        await mutationCase.mutate(networkRoot);
        await withCaptureStub(() => prepareRenderedReview(networkId));
        const carry = readVarietyCarry(networkRoot);
        const lattice = carryLatticeKeys(['site-1', 'site-2', 'site-3']);
        const touches = (key: string): boolean => (JSON.parse(key) as [string[], string, string])[0].includes('site-2');
        const touching = new Set([...lattice].filter(touches));
        const untouched = new Set([...lattice].filter((key) => !touches(key)));
        if (touching.size === 0 || untouched.size === 0) fail('fixture lattice degenerate');
        const judged = carryKeysOf(carry.judge);
        const carried = carryKeysOf(carry.carried);
        if (judged.size !== touching.size || ![...touching].every((key) => judged.has(key))) {
          fail('judged positions are not exactly the pairs touching site-2: ' + JSON.stringify([...judged]));
        }
        if (carried.size !== untouched.size || ![...untouched].every((key) => carried.has(key))) {
          fail('carried positions are not exactly the untouched pairs: ' + JSON.stringify([...carried]));
        }
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
    }));
  }

  results.push(await captureCase('variety-pair-carry criterion 2: a pair involving a site without a package is judged every round', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-carry-unpackaged-2026-q2');
    try {
      // site-3 pooled: its pairs are never carried even untouched, while
      // the all-packaged pair site-1+site-2 carries.
      await stageCarryRoundOne(networkId, controlRoot, [
        carryHomeSite('site-1', true, 'hero-bytes-one'),
        carryHomeSite('site-2', true, 'hero-bytes-two'),
        carryHomeSite('site-3', false, 'hero-bytes-three')
      ]);
      await swapCarryPhotos(networkRoot, ['site-1']);
      await withCaptureStub(() => prepareRenderedReview(networkId));
      const carry = readVarietyCarry(networkRoot);
      const lattice = carryLatticeKeys(['site-1', 'site-2', 'site-3']);
      const touchesPooled = (key: string): boolean => (JSON.parse(key) as [string[], string, string])[0].includes('site-3');
      const pooledPairs = new Set([...lattice].filter(touchesPooled));
      const packagedPairs = new Set([...lattice].filter((key) => !touchesPooled(key)));
      const judged = carryKeysOf(carry.judge);
      const carried = carryKeysOf(carry.carried);
      if (judged.size !== pooledPairs.size || ![...pooledPairs].every((key) => judged.has(key))) {
        fail('pairs touching the unpackaged site are not all judged: ' + JSON.stringify([...judged]));
      }
      if (carried.size !== packagedPairs.size || ![...packagedPairs].every((key) => carried.has(key))) {
        fail('the all-packaged pair did not carry: ' + JSON.stringify([...carried]));
      }
      if (carry.design_keys['site-3'] !== undefined) fail('a design key recorded for the unpackaged site');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('variety-pair-carry criteria 3/4: findings without stored keys — none, a keyless file, or a pre-leaf 1.1.0 file — judge every position once', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-carry-no-keys-2026-q2');
    try {
      const twoSites = [carryHomeSite('site-1', true, 'hero-bytes-one'), carryHomeSite('site-2', true, 'hero-bytes-two')];
      const lattice = carryLatticeKeys(['site-1', 'site-2']);
      await writeReviewNetwork(networkId, controlRoot, twoSites, { updateCycles: [varietyCycle('site-1', 'site-2')] });
      // Round one: no findings at all — the first round carries nothing and
      // judges every lattice position.
      await withCaptureStub(() => prepareRenderedReview(networkId));
      let carry = readVarietyCarry(networkRoot);
      if (carry.carried.length !== 0) fail('first round carried verdicts');
      if (carryKeysOf(carry.judge).size !== lattice.size) fail('first round does not judge the full lattice');
      assertCarryDesignKeys(carry, ['site-1', 'site-2'], 'first round');
      // Round two: findings written without design_keys, as the very first
      // post-leaf round leaves them — still everything judged, keys
      // recorded for the round after.
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), varietyFindingsFixture(networkRoot, ['site-1', 'site-2'], []));
      for (const siteId of ['site-1', 'site-2']) {
        const siteRoot = join(networkRoot, siteId);
        await writeBuildRecord(siteRoot, { ...await parseBuildRecord(siteRoot), renderer_version: '1.0.1' });
      }
      await withCaptureStub(() => prepareRenderedReview(networkId));
      carry = readVarietyCarry(networkRoot);
      if (carry.carried.length !== 0) fail('keyless findings carried verdicts');
      if (carryKeysOf(carry.judge).size !== lattice.size) fail('keyless round does not judge the full lattice');
      // Round three: a pre-leaf 1.1.0 findings file — unparseable under the
      // current schema, carried the photo-carry way: nothing.
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), {
        ...varietyFindingsFixture(networkRoot, ['site-1', 'site-2'], []),
        _schema_version: '1.1.0'
      });
      for (const siteId of ['site-1', 'site-2']) {
        const siteRoot = join(networkRoot, siteId);
        await writeBuildRecord(siteRoot, { ...await parseBuildRecord(siteRoot), renderer_version: '1.0.2' });
      }
      await withCaptureStub(() => prepareRenderedReview(networkId));
      carry = readVarietyCarry(networkRoot);
      if (carry.carried.length !== 0) fail('a pre-leaf 1.1.0 findings file carried verdicts');
      if (carryKeysOf(carry.judge).size !== lattice.size) fail('the pre-leaf round does not judge the full lattice');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('verify routes a repeated verdict to the fresh member of the pair', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-request-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true),
        varietyReviewSite('site-2', true)
      ], {}, { updateCycles: [varietyCycle('site-1', 'site-2')] });
      // site-2's allowance is already spent on this walk: a second
      // look-alike verdict can never re-repair site-2 (the per-site
      // allowance bound), but site-1 is fresh and the pair routes its one
      // repair request there (brief criterion 3: a pair with a holding
      // member still gets the one design-repair request).
      const manifest2Path = join(networkRoot, 'site-2', '05-design-system', 'site-design', 'manifest.json');
      const manifest2 = readJsonFile<Record<string, unknown>>(manifest2Path);
      writeJson(manifest2Path, { ...manifest2, repairs_used: 1, repair_cycle_id: varietyCycleId });
      await refreshRecordedInputs(join(networkRoot, 'site-2'));
      await writeFreshSiteReview(networkId, 'site-2', { result: 'pass', findings: [] });
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), varietyFindingsFixture(networkRoot, ['site-1', 'site-2'], [
        { sites: ['site-2', 'site-1'], same_design: true, reasons: varietyReasons(true) }
      ]));
      const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      const request = readJsonFile<{ reasons: string[] }>(join(networkRoot, 'site-1', '05-design-system', 'design-review-request.json'));
      if (!request.reasons.some((reason) => reason.includes('composition'))) fail('request missing the reviewer reasons');
      if (existsSync(join(networkRoot, 'site-2', '05-design-system', 'design-review-request.json'))) fail('request written for exhausted site-2');
      if (envelope.repairs.length !== 1) fail('envelope.repairs.length !== 1: ' + JSON.stringify(envelope.repairs));
      const designEntry = envelope.repairs[0] as { unit_id: string; kind: string; producer?: string; judgment?: string };
      if (designEntry.unit_id !== 'site-1' || designEntry.kind !== 'design' || designEntry.producer !== 'operator' || designEntry.judgment !== 'design-repair') fail('design entry ' + JSON.stringify(designEntry));
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // leftover-pairs-reach-gate criterion 1: a same_design pair whose two
  // members sit in one open update cycle, both spent, in scope, produces no
  // repair request, no envelope entry and no operator rows anywhere — the
  // pair stays only in variety-findings.json. Verify succeeds with an empty
  // repairs envelope and assertReviewedBuilds passes on the same network.
  results.push(await captureCase('a leftover pair with no holder passes verify and approval', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-blocked-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true),
        varietyReviewSite('site-2', true)
      ], {}, { updateCycles: [varietyCycle('site-1', 'site-2')] });
      for (const siteId of ['site-1', 'site-2']) {
        const manifestPath = join(networkRoot, siteId, '05-design-system', 'site-design', 'manifest.json');
        const manifest = readJsonFile<Record<string, unknown>>(manifestPath);
        writeJson(manifestPath, { ...manifest, repairs_used: 1, repair_cycle_id: varietyCycleId });
        await refreshRecordedInputs(join(networkRoot, siteId));
        await writeFreshSiteReview(networkId, siteId, { result: 'pass', findings: [] });
      }
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), varietyFindingsFixture(networkRoot, ['site-1', 'site-2'], [
        { sites: ['site-1', 'site-2'], same_design: true, reasons: varietyReasons(true) }
      ]));
      const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      // Approval leg first, captured rather than raised, so every assertion
      // below runs red at planning instead of stopping at the first one.
      const ledgerPath = networkLedgerPath(networkId);
      const ledger = readJsonFile<Record<string, unknown>>(ledgerPath);
      const phaseLog: Array<Record<string, unknown>> = [];
      for (const siteId of ['site-1', 'site-2']) {
        const record = await parseBuildRecord(join(networkRoot, siteId));
        phaseLog.push({
          phase: 'site-render',
          site_id: siteId,
          started_at: '2026-05-10T00:00:00.000Z',
          completed_at: '2026-05-10T00:00:00.000Z',
          status: 'completed',
          input_hash: 'recorded',
          output_hash: record.dist_tree_hash,
          deliverables: [],
          error: null
        });
      }
      writeJson(ledgerPath, { ...ledger, phase_log: phaseLog });
      let approvalError: string | null = null;
      let approved: typeof envelope | null = null;
      try {
        approved = await assertReviewedBuilds(networkId, await readNetworkLedger(networkId), await readSatelliteConfig(networkId));
      } catch (error) {
        approvalError = (error as Error).message;
      }
      // Every condition is collected into one failure list so a red run
      // shows the state of all of them at once (plan red evidence).
      const failures: string[] = [];
      if (envelope.repairs.length !== 0) failures.push('envelope.repairs.length !== 0: ' + JSON.stringify(envelope.repairs));
      for (const siteId of ['site-1', 'site-2']) {
        if (existsSync(join(networkRoot, siteId, '05-design-system', 'design-review-request.json'))) failures.push('request written for spent ' + siteId);
      }
      // No operator-disposition rows anywhere: no file under 00-network
      // carries a blocked name.
      const networkEntries = existsSync(join(networkRoot, '00-network')) ? readdirSync(join(networkRoot, '00-network')) : [];
      if (networkEntries.some((entry) => entry.includes('blocked'))) failures.push('blocked artifact in 00-network: ' + networkEntries.join(','));
      // The envelope is written with an empty repairs list.
      const writtenEnvelope = parseReviewEnvelopeValue(readJsonFile<unknown>(join(networkRoot, '08-review', 'repairs.json')), join(networkRoot, '08-review', 'repairs.json'));
      if (!Array.isArray(writtenEnvelope.repairs) || writtenEnvelope.repairs.length !== 0) failures.push('written envelope repairs not empty');
      // Approval passes on the same network: the stamped phase log plus the
      // empty repairs list let assertReviewedBuilds resolve.
      if (approvalError !== null) failures.push('approval refused: ' + approvalError);
      if (approved === null || !approved.review_results.every((entry) => entry.result === 'pass')) failures.push('approval review_results not all pass');
      if (failures.length > 0) fail(failures.join('\n'));
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // envelope-one-path criterion 4: the gate log stamp's repairs count is the
  // final envelope's repairs.length, including the operator-produced
  // design-repair entry the merged request writes (here one holder pair).
  results.push(await captureCase('gate log stamp counts design repairs', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('stamp-design-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true),
        varietyReviewSite('site-2', true)
      ], {}, { updateCycles: [varietyCycle('site-1', 'site-2')] });
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), varietyFindingsFixture(networkRoot, ['site-1', 'site-2'], [
        { sites: ['site-1', 'site-2'], same_design: true, reasons: varietyReasons(true) }
      ]));
      const gatePath = reviewGateHandoff(networkId, controlRoot);
      const envelope = await verifyRenderedReview(gatePath);
      if (envelope.repairs.length !== 1) fail('holder pair does not write exactly one design entry: ' + JSON.stringify(envelope.repairs));
      const gateLogContent = readFileSync(join(networkRoot, '08-review', 'logs', 'gate.log.json'), 'utf8');
      const stamp = JSON.parse(removeFrontmatter(gateLogContent)) as { repairs?: number };
      if (stamp.repairs !== envelope.repairs.length) fail('stamp.repairs ' + JSON.stringify(stamp.repairs) + ' !== envelope.repairs.length ' + envelope.repairs.length);
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('verify merges the reasons of two pairs onto one repair request', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-merge-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true),
        varietyReviewSite('site-2', true),
        varietyReviewSite('site-3', true)
      ], {}, { updateCycles: [varietyCycle('site-1', 'site-2', 'site-3')] });
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), varietyFindingsFixture(networkRoot, ['site-1', 'site-2', 'site-3'], [
        { sites: ['site-1', 'site-2'], same_design: true, reasons: varietyReasons(true) },
        { sites: ['site-1', 'site-3'], same_design: true, reasons: { ...varietyReasons(true), composition: 'mirrored columns' } },
        { sites: ['site-2', 'site-3'], same_design: false, reasons: varietyReasons(false) }
      ]));
      const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      const request = readJsonFile<{ reasons: string[]; pairs?: Array<[string, string]> }>(join(networkRoot, 'site-1', '05-design-system', 'design-review-request.json'));
      if (request.reasons.length !== 8) fail('merged reasons.length !== 8, got ' + request.reasons.length);
      if (JSON.stringify(request.pairs) !== JSON.stringify([['site-1', 'site-2'], ['site-1', 'site-3']])) fail('merged pairs');
      for (const siteId of ['site-2', 'site-3']) {
        if (existsSync(join(networkRoot, siteId, '05-design-system', 'design-review-request.json'))) fail('request written for ' + siteId);
      }
      if (envelope.repairs.length !== 1 || (envelope.repairs[0] as { unit_id: string }).unit_id !== 'site-1') fail('merged envelope.repairs');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // package-layout-repair: design findings carry url_path + failure, cite a
  // package file or selector, and route to the design-request merge at any
  // site count; the content/photo halts still run before any merge write.

  results.push(await captureCase('verify writes the design request for a failed review carrying a design finding', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('design-finding-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true), varietyReviewSite('site-2', false)
      ], {
        'site-1': { result: 'fail', findings: [{ kind: 'design', url_path: '/', failure: 'site.css hides the h1 under .nav-menu' }] }
      }, { updateCycles: [varietyCycle('site-1', 'site-2')] });
      const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      const requestPath = join(networkRoot, 'site-1', '05-design-system', 'design-review-request.json');
      if (!existsSync(requestPath)) fail('design request not written for site-1');
      const request = readJsonFile<{ reasons: string[]; pairs: string[][]; source: string }>(requestPath);
      if (JSON.stringify(request.reasons) !== JSON.stringify(['/: site.css hides the h1 under .nav-menu'])) fail('request reasons ' + JSON.stringify(request.reasons));
      if (JSON.stringify(request.pairs) !== '[]') fail('request pairs ' + JSON.stringify(request.pairs));
      if (request.source !== 'network-variety') fail('request.source ' + request.source);
      if (existsSync(join(networkRoot, 'site-2', '05-design-system', 'design-review-request.json'))) fail('request written for peer site-2');
      if (envelope.repairs.length !== 1) fail('envelope.repairs.length !== 1');
      const entry = envelope.repairs[0] as { unit_id: string; path: string; kind: string; producer?: string; judgment?: string; spec_path?: string };
      if (entry.unit_id !== 'site-1' || entry.kind !== 'design' || entry.producer !== 'operator' || entry.judgment !== 'design-repair') fail('design entry ' + JSON.stringify(entry));
      if (entry.path !== 'site-1/05-design-system/design-review-request.json') fail('entry path ' + entry.path);
      if (entry.spec_path !== 'site-1/08-review/site-review.json') fail('entry spec_path ' + entry.spec_path);
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('verify writes the design request on a one-site network', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('design-one-site-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true)
      ], {
        // The committed finding shape carries url_path + failure only; the
        // staging writer runs the pre-change schema, so a heading field is
        // planted through writeFreshSiteReview and stripped from the file.
        'site-1': { result: 'fail', findings: [{ kind: 'design', url_path: '/', heading: 'h1', failure: 'site.css wraps the Menu label' } as ReviewFinding] }
      });
      const reviewPath = join(networkRoot, 'site-1', '08-review', 'site-review.json');
      const review = readJsonFile<Record<string, unknown>>(reviewPath);
      delete ((review.findings as Array<Record<string, unknown>>)[0]).heading;
      writeJson(reviewPath, review);
      const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      const requestPath = join(networkRoot, 'site-1', '05-design-system', 'design-review-request.json');
      if (!existsSync(requestPath)) fail('design request not written on a one-site network');
      const request = readJsonFile<{ reasons: string[]; pairs: string[][]; source: string }>(requestPath);
      if (JSON.stringify(request.reasons) !== JSON.stringify(['/: site.css wraps the Menu label'])) fail('request reasons ' + JSON.stringify(request.reasons));
      if (request.source !== 'network-variety') fail('request.source ' + request.source);
      if (envelope.repairs.length !== 1) fail('envelope.repairs.length !== 1');
      const entry = envelope.repairs[0] as { unit_id: string; kind: string; producer?: string; judgment?: string };
      if (entry.unit_id !== 'site-1' || entry.kind !== 'design' || entry.judgment !== 'design-repair') fail('design entry ' + JSON.stringify(entry));
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('verify folds a design finding and a same_design pair into one request', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('design-merge-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true), varietyReviewSite('site-2', true)
      ], {
        // A review that still carries the legacy heading key stays
        // parseable; the request reason is url_path + failure only.
        'site-1': { result: 'fail', findings: [{ kind: 'design', url_path: '/', heading: 'h1', failure: 'site.css hides the h1 under .nav-menu' } as ReviewFinding] }
      }, { updateCycles: [varietyCycle('site-1', 'site-2')] });
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), varietyFindingsFixture(networkRoot, ['site-1', 'site-2'], [
        { sites: ['site-1', 'site-2'], same_design: true, reasons: varietyReasons(true) }
      ]));
      const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      const requestPath = join(networkRoot, 'site-1', '05-design-system', 'design-review-request.json');
      if (!existsSync(requestPath)) fail('request not written for site-1');
      const request = readJsonFile<{ reasons: string[]; pairs: Array<[string, string]> }>(requestPath);
      if (request.reasons.length !== 5) fail('request reasons.length !== 5: ' + JSON.stringify(request.reasons));
      if (request.reasons[0] !== '/: site.css hides the h1 under .nav-menu') fail('finding reason is not first: ' + JSON.stringify(request.reasons));
      if (JSON.stringify(request.pairs) !== JSON.stringify([['site-1', 'site-2']])) fail('request pairs ' + JSON.stringify(request.pairs));
      if (existsSync(join(networkRoot, 'site-2', '05-design-system', 'design-review-request.json'))) fail('request written for site-2');
      if (envelope.repairs.length !== 1 || (envelope.repairs[0] as { unit_id: string }).unit_id !== 'site-1') fail('envelope.repairs ' + JSON.stringify(envelope.repairs));
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // leftover-pairs-reach-gate criterion 4: a spent packaged site whose own
  // failed review carries a design finding cannot hold the merged request,
  // so verify halts DESIGN_REPAIR_REQUIRED naming the site and the
  // operator_named_sites redesign route. Collected beside the other repair
  // classes: with a page_content finding added, the halt code rises as
  // REPAIR_REQUIRED and both classes are inside one message.
  results.push(await captureCase('a design finding on a spent site halts DESIGN_REPAIR_REQUIRED', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('design-halt-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true), varietyReviewSite('site-2', true)
      ], {}, { updateCycles: [varietyCycle('site-1', 'site-2')] });
      for (const siteId of ['site-1', 'site-2']) {
        const manifestPath = join(networkRoot, siteId, '05-design-system', 'site-design', 'manifest.json');
        const manifest = readJsonFile<Record<string, unknown>>(manifestPath);
        writeJson(manifestPath, { ...manifest, repairs_used: 1, repair_cycle_id: varietyCycleId });
      }
      await writeFreshSiteReview(networkId, 'site-1', { result: 'fail', findings: [{ kind: 'design', url_path: '/', failure: 'site.css wraps the Menu label' }] });
      await writeFreshSiteReview(networkId, 'site-2', { result: 'pass', findings: [] });
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), varietyFindingsFixture(networkRoot, ['site-1', 'site-2'], [
        { sites: ['site-1', 'site-2'], same_design: true, reasons: varietyReasons(true) }
      ]));
      // Alone: the halt keeps the DESIGN_REPAIR_REQUIRED code. The
      // verifyHaltMessage helper is defined further down the file, so this
      // case inlines the capture.
      const captureMessage = async (): Promise<string> => {
        try {
          await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
        } catch (error) {
          if (error instanceof FixtureFail) throw error;
          return (error as Error).message;
        }
        return fail('verifyRenderedReview did not halt');
      };
      let message = await captureMessage();
      if (!message.includes('DESIGN_REPAIR_REQUIRED')) fail('halt code missing DESIGN_REPAIR_REQUIRED: ' + message);
      if (!message.includes('site-1')) fail('halt message does not name site-1: ' + message);
      if (!message.includes('site.css wraps the Menu label')) fail('halt message missing the finding text: ' + message);
      if (!message.includes('operator_named_sites') || !message.includes('00-network/homepage-design-request.json')) fail('halt message missing the redesign route: ' + message);
      if (existsSync(join(networkRoot, '08-review', 'repairs.json'))) fail('envelope written on halt');
      for (const siteId of ['site-1', 'site-2']) {
        if (existsSync(join(networkRoot, siteId, '05-design-system', 'design-review-request.json'))) fail('request written for spent ' + siteId);
      }
      const networkEntries = existsSync(join(networkRoot, '00-network')) ? readdirSync(join(networkRoot, '00-network')) : [];
      if (networkEntries.some((entry) => entry.includes('blocked'))) fail('blocked artifact in 00-network: ' + networkEntries.join(','));
      // Beside another class: the halt rises as REPAIR_REQUIRED with both
      // classes inside one collected message.
      await writeFreshSiteReview(networkId, 'site-1', { result: 'fail', findings: [
        { kind: 'design', url_path: '/', failure: 'site.css wraps the Menu label' },
        { kind: 'page_content', url_path: '/', failure: 'H1 missing the city' }
      ] });
      message = await captureMessage();
      if (!message.includes('REPAIR_REQUIRED')) fail('halt code missing REPAIR_REQUIRED: ' + message);
      if (!message.includes('DESIGN_REPAIR_REQUIRED')) fail('collected halt missing the design class: ' + message);
      if (!message.includes('PAGE_CONTENT_REPAIR_REQUIRED')) fail('collected halt missing the page-content class: ' + message);
      if (existsSync(join(networkRoot, '08-review', 'repairs.json'))) fail('envelope written on collected halt');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('a photo finding halts before any design request is written', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('photo-halt-2026-q2');
    try {
      // photo-verdict-carry: a photo finding names a photos.json entry, so
      // site-1 places one photo on its home page and judges it.
      await stageReviewNetwork(networkId, controlRoot, [
        { ...varietyReviewSite('site-1', true), pages: [{ url_path: '/', page_kind: 'home', photos: [{ file: 'hero.webp', bytes: 'hero-bytes' }] }] },
        varietyReviewSite('site-2', true)
      ], {
        'site-1': { result: 'fail', findings: [{ kind: 'photo', photos_path: 'site-1/06-images/photos.json', entry_index: 0, failure: 'hero photo visibly broken' }] }
      }, { updateCycles: [varietyCycle('site-1', 'site-2')] });
      writeKeyedPhotoVerdicts(networkRoot, 'site-1', [{ entry_index: 0, url_path: '/', asset_href: photoAssetHref('home', 'hero-bytes', 'webp'), rule_version: PHOTO_RELEVANCE_RULE_VERSION, result: 'pass', shows: 'a treatment room' }]);
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), varietyFindingsFixture(networkRoot, ['site-1', 'site-2'], [
        { sites: ['site-1', 'site-2'], same_design: true, reasons: varietyReasons(true) }
      ]));
      let message = '';
      try {
        await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
        fail('verifyRenderedReview did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        message = (error as Error).message;
      }
      if (!message.includes('PHOTO_REPAIR_REQUIRED')) fail('halt code ' + message);
      // halt-record: the design merge runs before the collected halt, so
      // the same_design pair's request exists (the pair touches no
      // convergence group); only repairs.json stays unwritten.
      // planner correction: a same_design pair yields ONE request on the
      // picked member (the merge unit case pins requests.get('site-2') for
      // an ordered pair) — pair.sites[0] site-1 is picked here and site-2
      // carries no request of its own.
      if (!existsSync(join(networkRoot, 'site-1', '05-design-system', 'design-review-request.json'))) fail('request not written before the photo halt: site-1');
      if (existsSync(join(networkRoot, 'site-2', '05-design-system', 'design-review-request.json'))) fail('unexpected request on unpicked member site-2');
      if (existsSync(join(networkRoot, '08-review', 'repairs.json'))) fail('envelope written on halt');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // ---------- homepage-photo-subjects-vary: converged home photos route to photo repair ----------
  // Verify routes a converged homepage_photos group by the approved-photo
  // fact (each home entry's file and image bytes equal the current deployed
  // snapshot tree's), halting PHOTO_REPAIR_REQUIRED before any design-request
  // write; an all-approved group prints one line and passes. The halt names
  // the sites to change as change=<csv> and the other members as context=<csv>.
  const HOME_SUBJECT = 'empty treatment room with a reclining chair';
  const homePhotoSite = (siteId: string, designed: boolean, bytes: string): ReviewSiteSpec =>
    ({ siteId, pages: [{ url_path: '/', page_kind: 'home', photos: [{ file: 'hero.webp', bytes }] }], designed });
  const homePhotoVerdicts = (networkRoot: string, siteId: string, bytes: string): void =>
    writeKeyedPhotoVerdicts(networkRoot, siteId, [{ entry_index: 0, url_path: '/', asset_href: photoAssetHref('home', bytes, 'webp'), rule_version: PHOTO_RELEVANCE_RULE_VERSION, result: 'pass', shows: 'an empty treatment room' }]);
  const writeConvergence = (networkRoot: string, siteIds: string[], groups: Array<{ sites: string[]; subject: string }>, samePairs: VarietyPairFixture[] = []): void =>
    writeJson(join(networkRoot, '08-review', 'variety-findings.json'), {
      ...varietyFindingsFor(networkRoot, siteIds, samePairs),
      homepage_photos: {
        sites: siteIds.map((site) => ({ site, photos: ['an empty treatment room with a reclining chair'] })),
        call: groups.length > 0 ? 'converged' : 'not_converged',
        reason: groups.length > 0 ? 'every home hero shows the same empty treatment room' : 'each home page shows a different business scene',
        groups
      }
    });
  const deploySnapshot = async (networkId: string, siteId: string): Promise<void> => {
    await publishSnapshot(networkId, siteId, join(networkArtifactRoot(networkId), siteId), {
      revision: 'rev-1',
      dist_tree_hash: sha256('dist|' + siteId),
      version_id: null,
      deployed_at: '2026-05-10T00:00:00.000Z'
    });
  };
  const verifyHaltMessage = async (networkId: string, controlRoot: string): Promise<string> => {
    try {
      await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
    } catch (error) {
      if (error instanceof FixtureFail) throw error;
      return (error as Error).message;
    }
    return fail('verifyRenderedReview did not halt');
  };
  const haltSiteSets = (message: string, key: 'change' | 'context'): string[][] =>
    [...message.matchAll(new RegExp('\\b' + key + '=(\\S+)', 'g'))].map((match) => match[1].split(',').sort());
  const captureStdout = async <T>(run: () => Promise<T>): Promise<{ value: T; out: string }> => {
    const original = process.stdout.write.bind(process.stdout);
    let out = '';
    process.stdout.write = ((chunk: string | Uint8Array): boolean => {
      out += typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8');
      return true;
    }) as typeof process.stdout.write;
    try {
      return { value: await run(), out };
    } finally {
      process.stdout.write = original;
    }
  };
  const hasGroupLine = (out: string, siteIds: string[]): boolean =>
    out.split('\n').some((line) => line.includes(HOME_SUBJECT) && siteIds.every((siteId) => line.includes(siteId)));

  results.push(await captureCase('photo convergence: a never-deployed converged network halts PHOTO_REPAIR_REQUIRED before any design request and again on rerun', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('photo-converge-new-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [homePhotoSite('site-1', true, 'room-1'), homePhotoSite('site-2', true, 'room-2')], {}, { updateCycles: [varietyCycle('site-1', 'site-2')], writeVariety: false });
      homePhotoVerdicts(networkRoot, 'site-1', 'room-1');
      homePhotoVerdicts(networkRoot, 'site-2', 'room-2');
      // A same_design pair rides along: the convergence halt must still leave
      // no design request anywhere (design decision 7).
      writeConvergence(networkRoot, ['site-1', 'site-2'], [{ sites: ['site-1', 'site-2'], subject: HOME_SUBJECT }], [
        { sites: ['site-1', 'site-2'], same_design: true, reasons: varietyReasons(true) }
      ]);
      for (const run of ['first run', 'rerun with no photo changed']) {
        const message = await verifyHaltMessage(networkId, controlRoot);
        if (!message.includes('PHOTO_REPAIR_REQUIRED')) fail(run + ': halt code ' + message);
        if (JSON.stringify(haltSiteSets(message, 'change')) !== JSON.stringify([['site-1', 'site-2']])) fail(run + ': change sites ' + message);
        for (const siteId of ['site-1', 'site-2']) {
          if (existsSync(join(networkRoot, siteId, '05-design-system', 'design-review-request.json'))) fail(run + ': design request written for ' + siteId);
        }
        const networkEntries = existsSync(join(networkRoot, '00-network')) ? readdirSync(join(networkRoot, '00-network')) : [];
        if (networkEntries.some((entry) => entry.includes('blocked'))) fail(run + ': blocked artifact in 00-network');
        if (existsSync(join(networkRoot, '08-review', 'repairs.json'))) fail(run + ': envelope written on halt');
        // halt-record: the halt is still recorded on the gate log as
        // FAILED + halt.
        const gateHandoffPath = reviewGateHandoff(networkId, controlRoot);
        const logAbs = resolveRepoPathField((readJsonFile<ParsedHandoff>(gateHandoffPath).outputs as { log_path: string }).log_path);
        if (!existsSync(logAbs)) fail(run + ': halted gate wrote no log');
        const facts = readLogFacts(logAbs, contextFromHandoff(readJsonFile<ParsedHandoff>(gateHandoffPath), 'test-audit-satellite-network'));
        if (facts.outcome !== 'FAILED' || facts.halt !== 'PHOTO_REPAIR_REQUIRED') fail(run + ': halt log facts ' + JSON.stringify(facts));
      }
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('photo convergence: a deployed converged group with unchanged home photos passes and prints the group line, also after a copy and alt edit', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('photo-converge-deployed-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [homePhotoSite('site-1', false, 'room-1'), homePhotoSite('site-2', false, 'room-2')], {}, { updateCycles: [varietyCycle('site-1', 'site-2')], writeVariety: false });
      homePhotoVerdicts(networkRoot, 'site-1', 'room-1');
      homePhotoVerdicts(networkRoot, 'site-2', 'room-2');
      await deploySnapshot(networkId, 'site-1');
      await deploySnapshot(networkId, 'site-2');
      writeConvergence(networkRoot, ['site-1', 'site-2'], [{ sites: ['site-1', 'site-2'], subject: HOME_SUBJECT }]);
      const before = await captureStdout(() => verifyRenderedReview(reviewGateHandoff(networkId, controlRoot)));
      if (!hasGroupLine(before.out, ['site-1', 'site-2'])) fail('no group line naming both sites and the subject: ' + before.out);
      // Copy and alt edits on unchanged photos: alt and decorative change on
      // the home entry and the home page source gains a sentence.
      const siteRoot = join(networkRoot, 'site-1');
      const photosPath = join(siteRoot, '06-images', 'photos.json');
      const photos = readJsonFile<{ entries: Array<Record<string, unknown>> }>(photosPath);
      writeJson(photosPath, { ...photos, entries: photos.entries.map((entry) => ({ ...entry, decorative: false, alt: 'a calm treatment room' })) });
      const homeSource = join(siteRoot, '04-content', 'pages', 'home.md');
      writeText(homeSource, readFileSync(homeSource, 'utf8') + 'an edited home sentence for the copy edit case\n');
      homePhotoVerdicts(networkRoot, 'site-1', 'room-1');
      // The edits land inside hashed build inputs: model the re-render they
      // would require so the gate sees a rebuilt site, not a stale record.
      await refreshRecordedInputs(siteRoot);
      const after = await captureStdout(() => verifyRenderedReview(reviewGateHandoff(networkId, controlRoot)));
      if (!hasGroupLine(after.out, ['site-1', 'site-2'])) fail('no group line after the copy and alt edit: ' + after.out);
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('photo convergence: a deployed site whose home image bytes changed under the same file name halts', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('photo-converge-bytes-2026-q2');
    try {
      // site-2 is an out-of-cycle peer, so its changed source bytes reach the
      // convergence route instead of the affected-site verdict binding.
      await stageReviewNetwork(networkId, controlRoot, [homePhotoSite('site-1', false, 'room-1'), homePhotoSite('site-2', false, 'room-2')], {}, { updateCycles: [varietyCycle('site-1')], writeVariety: false });
      homePhotoVerdicts(networkRoot, 'site-1', 'room-1');
      await deploySnapshot(networkId, 'site-1');
      await deploySnapshot(networkId, 'site-2');
      writeText(join(networkRoot, 'site-2', '06-images', 'pages', 'home', 'hero.webp'), 'room-2-regenerated');
      // Regenerated bytes model a rebuild whose new asset still differs from
      // the deployed copy: the record must re-pin the edited inputs.
      await refreshRecordedInputs(join(networkRoot, 'site-2'));
      writeConvergence(networkRoot, ['site-1', 'site-2'], [{ sites: ['site-1', 'site-2'], subject: HOME_SUBJECT }]);
      const message = await verifyHaltMessage(networkId, controlRoot);
      if (!message.includes('PHOTO_REPAIR_REQUIRED')) fail('halt code ' + message);
      if (JSON.stringify(haltSiteSets(message, 'change')) !== JSON.stringify([['site-2']])) fail('change sites ' + message);
      if (JSON.stringify(haltSiteSets(message, 'context')) !== JSON.stringify([['site-1']])) fail('context sites ' + message);
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('photo convergence: a partial repair leaving one unapproved site in the group still halts naming only that site', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('photo-converge-partial-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [homePhotoSite('site-1', false, 'room-1'), homePhotoSite('site-2', false, 'room-2'), homePhotoSite('site-3', false, 'room-3')], {}, { updateCycles: [varietyCycle('site-1', 'site-2', 'site-3')], writeVariety: false });
      for (const [siteId, bytes] of [['site-1', 'room-1'], ['site-2', 'room-2'], ['site-3', 'room-3']] as const) homePhotoVerdicts(networkRoot, siteId, bytes);
      await deploySnapshot(networkId, 'site-1');
      await deploySnapshot(networkId, 'site-2');
      writeConvergence(networkRoot, ['site-1', 'site-2', 'site-3'], [{ sites: ['site-1', 'site-2', 'site-3'], subject: HOME_SUBJECT }]);
      const message = await verifyHaltMessage(networkId, controlRoot);
      if (!message.includes('PHOTO_REPAIR_REQUIRED')) fail('halt code ' + message);
      if (JSON.stringify(haltSiteSets(message, 'change')) !== JSON.stringify([['site-3']])) fail('change sites ' + message);
      if (JSON.stringify(haltSiteSets(message, 'context')) !== JSON.stringify([['site-1', 'site-2']])) fail('context sites ' + message);
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('photo convergence: a not-converged call passes with never-deployed home photos', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('photo-converge-none-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [homePhotoSite('site-1', false, 'room-1'), homePhotoSite('site-2', false, 'room-2')], {}, { updateCycles: [varietyCycle('site-1', 'site-2')], writeVariety: false });
      homePhotoVerdicts(networkRoot, 'site-1', 'room-1');
      homePhotoVerdicts(networkRoot, 'site-2', 'room-2');
      writeConvergence(networkRoot, ['site-1', 'site-2'], []);
      const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      if (envelope.review_results.length !== 2) fail('review_results ' + envelope.review_results.length);
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('photo convergence: a variety file without the homepage_photos block fails loud', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('photo-converge-missing-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [homePhotoSite('site-1', false, 'room-1'), homePhotoSite('site-2', false, 'room-2')], {}, { updateCycles: [varietyCycle('site-1', 'site-2')], writeVariety: false });
      homePhotoVerdicts(networkRoot, 'site-1', 'room-1');
      homePhotoVerdicts(networkRoot, 'site-2', 'room-2');
      writeConvergence(networkRoot, ['site-1', 'site-2'], []);
      const findingsPath = join(networkRoot, '08-review', 'variety-findings.json');
      const { homepage_photos: _dropped, ...withoutBlock } = readJsonFile<Record<string, unknown>>(findingsPath);
      writeJson(findingsPath, withoutBlock);
      const message = await verifyHaltMessage(networkId, controlRoot);
      if (!message.includes('VARIETY_FINDINGS_INVALID') || !message.includes('homepage_photos')) fail('halt ' + message);
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // ---------- photo-relevance-review: verdict coverage, binding and routing ----------
  // Two pages of the same kind (article) are staged so the real
  // capturePageSet leaves /filler uncaptured; every photos.json entry still
  // needs a verdict — criterion 1's coverage boundary is entry coverage, not
  // capture coverage. Verdicts are hand-written fixtures proving mechanics
  // only; catch rate is out of scope for this leaf.

  const photoSiteWith = (siteId: string, bytes: [string, string]): ReviewSiteSpec => ({
    siteId,
    pages: [
      { url_path: '/', page_kind: 'home' },
      { url_path: '/laser', page_kind: 'article', depth: 2, photos: [{ file: 'laser.webp', bytes: bytes[0] }] },
      { url_path: '/filler', page_kind: 'article', depth: 2, photos: [{ file: 'filler.webp', bytes: bytes[1] }] }
    ]
  });
  const PHOTO_TWO_PAGE_SITES: ReviewSiteSpec[] = [
    photoSiteWith('site-1', ['laser-bytes', 'filler-bytes']),
    { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
  ];
  const photoVerdict = (entryIndex: number, urlPath: string, slug: string, bytes: string, result = 'pass', version = PHOTO_RELEVANCE_RULE_VERSION): Record<string, unknown> => ({
    entry_index: entryIndex,
    url_path: urlPath,
    asset_href: photoAssetHref(slug, bytes, 'webp'),
    rule_version: version,
    result,
    shows: 'fixture subject ' + entryIndex
  });
  const photoVerdicts = (): Record<string, unknown>[] => [
    photoVerdict(0, '/laser', 'laser', 'laser-bytes'),
    photoVerdict(1, '/filler', 'filler', 'filler-bytes')
  ];

  results.push(await captureCase('photo verdicts cover every current entry even on a page the capture set skips', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('photo-verdicts-cover-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, PHOTO_TWO_PAGE_SITES, {}, photoCycle('site-1'));
      const captured = captureManifest(networkRoot, 'site-1').pages.map((page) => page.url_path);
      if (!captured.includes('/laser')) fail('/laser uncaptured: ' + captured.join(','));
      if (captured.includes('/filler')) fail('/filler captured: ' + captured.join(','));
      writeKeyedPhotoVerdicts(networkRoot, 'site-1', photoVerdicts());
      const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      return envelope.review_results.every((entry) => entry.result === 'pass') ? 'pass' : fail(JSON.stringify(envelope.review_results));
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await expectVerifyHalt(
    'photo verdicts missing an entry on an uncaptured page halt PHOTO_VERDICTS_INVALID',
    'photo-verdicts-uncaptured-2026-q2',
    PHOTO_TWO_PAGE_SITES, {},
    ['PHOTO_VERDICTS_INVALID', 'site-1', 'entry=1'],
    photoCycle('site-1'),
    async (networkRoot) => writeKeyedPhotoVerdicts(networkRoot, 'site-1', [photoVerdict(0, '/laser', 'laser', 'laser-bytes')])
  ));

  results.push(await expectVerifyHalt(
    'photo verdicts naming an entry that does not exist halt PHOTO_VERDICTS_INVALID',
    'photo-verdicts-phantom-2026-q2',
    PHOTO_TWO_PAGE_SITES, {},
    ['PHOTO_VERDICTS_INVALID', 'site-1', 'entry=5'],
    photoCycle('site-1'),
    async (networkRoot) => writeKeyedPhotoVerdicts(networkRoot, 'site-1', [...photoVerdicts(), photoVerdict(5, '/filler', 'filler', 'filler-bytes')])
  ));

  results.push(await expectVerifyHalt(
    'photo verdicts naming an asset absent from the entry built page halt PHOTO_VERDICTS_INVALID',
    'photo-verdicts-href-2026-q2',
    [
      photoSiteWith('site-1', ['shared-photo-bytes', 'shared-photo-bytes']),
      { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
    ], {},
    ['PHOTO_VERDICTS_INVALID', 'site-1', 'entry=0', 'filler'],
    photoCycle('site-1'),
    // Identical source bytes on both entries isolate the page-binding leg:
    // the byte check cannot rescue a href that ships on the other page.
    async (networkRoot) => writeKeyedPhotoVerdicts(networkRoot, 'site-1', [
      { ...photoVerdict(0, '/laser', 'laser', 'shared-photo-bytes'), asset_href: photoAssetHref('filler', 'shared-photo-bytes', 'webp') },
      photoVerdict(1, '/filler', 'filler', 'shared-photo-bytes')
    ])
  ));

  results.push(await expectVerifyHalt(
    'photo verdicts over a source replaced after the build halt PHOTO_VERDICTS_INVALID',
    'photo-verdicts-bytes-2026-q2',
    PHOTO_TWO_PAGE_SITES, {},
    ['PHOTO_VERDICTS_INVALID', 'site-1', 'entry=0'],
    photoCycle('site-1'),
    async (networkRoot) => {
      writeKeyedPhotoVerdicts(networkRoot, 'site-1', photoVerdicts());
      // The verdict bound the old bytes; the source was swapped and the site
      // rebuilt (record re-pinned), so the recorded href no longer matches.
      writeText(join(networkRoot, 'site-1', '06-images', 'pages', 'laser', 'laser.webp'), 'swapped-source-bytes');
      await refreshRecordedInputs(join(networkRoot, 'site-1'));
    }
  ));

  results.push(await expectVerifyHalt(
    'photo verdicts carrying a different rule version halt PHOTO_VERDICTS_INVALID',
    'photo-verdicts-version-2026-q2',
    PHOTO_TWO_PAGE_SITES, {},
    ['PHOTO_VERDICTS_INVALID', 'site-1', 'entry=0', '0.0.0'],
    photoCycle('site-1'),
    async (networkRoot) => writeKeyedPhotoVerdicts(networkRoot, 'site-1', [
      photoVerdict(0, '/laser', 'laser', 'laser-bytes', 'pass', '0.0.0'),
      photoVerdict(1, '/filler', 'filler', 'filler-bytes')
    ])
  ));

  results.push(await expectVerifyHalt(
    'a fail photo verdict in a passing review halts PHOTO_VERDICTS_INVALID',
    'photo-verdicts-fail-pass-2026-q2',
    PHOTO_TWO_PAGE_SITES, {},
    ['PHOTO_VERDICTS_INVALID', 'site-1', 'entry=1'],
    photoCycle('site-1'),
    async (networkRoot) => writeKeyedPhotoVerdicts(networkRoot, 'site-1', [
      photoVerdict(0, '/laser', 'laser', 'laser-bytes'),
      photoVerdict(1, '/filler', 'filler', 'filler-bytes', 'fail')
    ])
  ));

  results.push(await captureCase('a fail photo verdict with a matching photo finding halts PHOTO_REPAIR_REQUIRED naming the re-place route', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('photo-verdicts-fail-route-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, PHOTO_TWO_PAGE_SITES,
        { 'site-1': { result: 'fail', findings: [{ kind: 'photo', photos_path: 'site-1/06-images/photos.json', entry_index: 1, failure: 'off-topic filler photo' }] } },
        photoCycle('site-1'));
      writeKeyedPhotoVerdicts(networkRoot, 'site-1', [
        photoVerdict(0, '/laser', 'laser', 'laser-bytes'),
        photoVerdict(1, '/filler', 'filler', 'filler-bytes', 'fail')
      ]);
      let message = '';
      try {
        await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
        fail('verifyRenderedReview did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        message = (error as Error).message;
      }
      if (!message.includes('PHOTO_REPAIR_REQUIRED')) fail('halt code ' + message);
      for (const token of ['site-1', '06-images/photos.json', 'entry=1', '--reply done', '--placements', 'rebuild', 'rendered review']) {
        if (!message.includes(token)) fail('halt message misses ' + token + ': ' + message);
      }
      if (existsSync(join(networkRoot, '08-review', 'repairs.json'))) fail('envelope written on halt');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // ---------- halt-record: gate log on every exit after handoff (criteria 1-3) ----------

  results.push(await captureCase('halt-record: a halted gate writes a FAILED log carrying its halt code', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('gate-halt-log-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot,
        [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
        {});
      rmSync(join(networkRoot, 'site-1', '08-review', 'site-review.json'), { force: true });
      const gatePath = reviewGateHandoff(networkId, controlRoot);
      let message = '';
      try {
        await verifyRenderedReview(gatePath);
        fail('verifyRenderedReview did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        message = (error as Error).message;
        if (!message.includes('SITE_REVIEW_MISSING')) throw error;
      }
      const logAbs = resolveRepoPathField((readJsonFile<ParsedHandoff>(gatePath).outputs as { log_path: string }).log_path);
      if (!existsSync(logAbs)) fail('halted gate wrote no log');
      const logContent = readFileSync(logAbs, 'utf8');
      const facts = readLogFacts(logAbs, contextFromHandoff(readJsonFile<ParsedHandoff>(gatePath), 'test-audit-satellite-network'));
      if (facts.outcome !== 'FAILED') fail('halt log outcome ' + String(facts.outcome));
      if (facts.coverage.kind !== 'complete') fail('halt log coverage');
      if (facts.halt !== 'SITE_REVIEW_MISSING') fail('halt log halt ' + String(facts.halt));
      if (!logContent.includes(message)) fail('halt log body misses the halt message');
      if (existsSync(join(networkRoot, '08-review', 'repairs.json'))) fail('envelope written on halt');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('halt-record: a halted gate whose log write fails still exits with its own code and message', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('gate-halt-unwritable-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot,
        [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
        {});
      rmSync(join(networkRoot, 'site-1', '08-review', 'site-review.json'), { force: true });
      const gatePath = join(controlRoot, '08-review-gate.json');
      const handoff = readJsonFile<ParsedHandoff>(reviewGateHandoff(networkId, controlRoot));
      writeJson(gatePath, {
        ...handoff,
        outputs: { log_path: '/proc/akrogon-unwritable/gate.log.json' }
      });
      const run = spawnSync(process.execPath, [
        resolve(repoRoot(), '.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts'),
        gatePath
      ], { encoding: 'utf8', env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: REVIEW_SPEC_ROOT } });
      if (run.status !== 1) fail('status ' + String(run.status) + ' stderr=' + run.stderr);
      if (!run.stderr.includes('HALT: SITE_REVIEW_MISSING')) fail('stderr ' + run.stderr);
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // halt-record check.fix F1: a shared-reader halt (SATELLITE_CONFIG_SCHEMA_MISMATCH
  // is an ordinary Error with the HALT: shape, never a GateHalt) must write the
  // same FAILED log through the exit path. Red today: the wrapper tests
  // instanceof GateHalt, so the shared-reader halt leaves no log and completion
  // would report the run killed — issue #854's own misreport.
  results.push(await captureCase('halt-record: a shared-reader halt writes a FAILED log carrying its halt code', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('gate-shared-halt-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot,
        [{ siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
        {});
      const configAbs = join(controlRoot, 'satellite-network-config.json');
      const broken = readJsonFile<Record<string, unknown>>(configAbs);
      broken._schema_version = 'old';
      delete broken.network_id;
      writeJson(configAbs, broken);
      const gatePath = reviewGateHandoff(networkId, controlRoot);
      let message = '';
      try {
        await verifyRenderedReview(gatePath);
        fail('verifyRenderedReview did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        message = (error as Error).message;
        if (!message.includes('SATELLITE_CONFIG_SCHEMA_MISMATCH')) throw error;
      }
      const logAbs = resolveRepoPathField((readJsonFile<ParsedHandoff>(gatePath).outputs as { log_path: string }).log_path);
      if (!existsSync(logAbs)) fail('shared-reader halt wrote no log');
      const logContent = readFileSync(logAbs, 'utf8');
      const facts = readLogFacts(logAbs, contextFromHandoff(readJsonFile<ParsedHandoff>(gatePath), 'test-audit-satellite-network'));
      if (facts.outcome !== 'FAILED') fail('halt log outcome ' + String(facts.outcome));
      if (facts.halt !== 'SATELLITE_CONFIG_SCHEMA_MISMATCH') fail('halt log halt ' + String(facts.halt));
      if (!logContent.includes(message)) fail('halt log body misses the halt message');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // halt-record check.fix F3: an unwritable log destination — here a directory
  // occupying the declared log path, which makes the stale-log cleanup itself
  // fail with EISDIR — must never replace the halt's own code and message.
  // Red today: initializePrepLog's rmSync throws before the try, so the run
  // reports EISDIR instead of SITEMAP_PAGE_MISSING.
  results.push(await captureCase('halt-record: a halted prep whose log path is unwritable still exits with its own code and message', () => withCaptureStub(async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('prep-unwritable-2026-q2');
    try {
      await writeReviewNetwork(networkId, controlRoot, [{
        siteId: 'site-1',
        pages: [{ url_path: '/', page_kind: 'home' }, { url_path: '/gone', page_kind: 'about' }]
      }]);
      rmSync(join(networkRoot, 'site-1', '07-build', 'dist', 'gone'), { recursive: true, force: true });
      rebindRecordDist(join(networkRoot, 'site-1'));
      const handoffPath = reviewPrepHandoff(networkId, controlRoot);
      const handoff = readJsonFile<ParsedHandoff>(handoffPath);
      const logAbs = resolveRepoPathField((handoff.outputs as { log_path: string }).log_path);
      mkdirSync(logAbs, { recursive: true });
      const run = spawnSync(process.execPath, [
        resolve(repoRoot(), '.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts'),
        networkId, handoffPath
      ], { encoding: 'utf8', env: { ...process.env, SATELLITE_REVIEW_CAPTURE_STUB: '1', TAMDOMA_TEST_SPEC_ROOT: REVIEW_SPEC_ROOT } });
      if (run.status !== 1) fail('status ' + String(run.status) + ' stderr=' + run.stderr);
      if (!run.stderr.includes('HALT: SITEMAP_PAGE_MISSING')) fail('stderr masks the halt: ' + run.stderr);
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  })));

  results.push(await captureCase('halt-record: one halt names every repair class and route after the design requests are written', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('one-halt-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot,
        [photoSiteWith('site-1', ['laser-bytes', 'filler-bytes']),
          { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] },
          varietyReviewSite('site-3', true)],
        { 'site-1': { result: 'fail', findings: [
            { kind: 'page_content', url_path: '/laser', failure: 'phone number stale' },
            { kind: 'photo', photos_path: 'site-1/06-images/photos.json', entry_index: 1, failure: 'off-topic filler photo' }
          ] },
          'site-3': { result: 'fail', findings: [{ kind: 'design', url_path: '/', failure: 'site.css hides the h1 under .nav-menu' }] } },
        photoCycle('site-1', 'site-3'));
      writeKeyedPhotoVerdicts(networkRoot, 'site-1', [
        photoVerdict(0, '/laser', 'laser', 'laser-bytes'),
        photoVerdict(1, '/filler', 'filler', 'filler-bytes', 'fail')
      ]);
      const gatePath = reviewGateHandoff(networkId, controlRoot);
      let message = '';
      try {
        await verifyRenderedReview(gatePath);
        fail('verifyRenderedReview did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        message = (error as Error).message;
      }
      if (!message.includes('REPAIR_REQUIRED')) fail('halt code ' + message);
      if (!message.includes('PAGE_CONTENT_REPAIR_REQUIRED')) fail('halt misses page_content class ' + message);
      if (!message.includes('PHOTO_REPAIR_REQUIRED')) fail('halt misses photo class ' + message);
      // planner correction: the staged '--site site-1' token names no real
      // flag — photo-gate takes '--sites' (plural), the unit-pinned class
      // details carry neither form, and 'site-1'/'entry=1' already pin the
      // site specifics. 'PHOTO_REPAIR_REQUIRED' is strictly stronger: the
      // combined halt must carry both class labels.
      for (const token of ['site-1', 'entry=1', '--placements', 'PHOTO_REPAIR_REQUIRED', 'design-review-request.json written for site-3']) {
        if (!message.includes(token)) fail('halt message misses ' + token + ': ' + message);
      }
      // The design request landed before the halt threw; the photo-finding
      // site holds no request, and the envelope stays unwritten.
      if (!existsSync(join(networkRoot, 'site-3', '05-design-system', 'design-review-request.json'))) fail('design request not written for site-3');
      if (existsSync(join(networkRoot, 'site-1', '05-design-system', 'design-review-request.json'))) fail('request written for photo-finding site-1');
      if (existsSync(join(networkRoot, '08-review', 'repairs.json'))) fail('envelope written on halt');
      const logAbs = resolveRepoPathField((readJsonFile<ParsedHandoff>(gatePath).outputs as { log_path: string }).log_path);
      if (!existsSync(logAbs)) fail('halted gate wrote no log');
      const facts = readLogFacts(logAbs, contextFromHandoff(readJsonFile<ParsedHandoff>(gatePath), 'test-audit-satellite-network'));
      if (facts.outcome !== 'FAILED' || facts.halt !== 'REPAIR_REQUIRED') fail('halt log facts ' + JSON.stringify(facts));
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  // ---------- photo-verdict-carry: prep writes the carry file (criteria 1-2) ----------
  // The prior review holds keyed verdicts for entries 0 (/ hero), 1 (/laser)
  // and 2 (/filler); one key input changes, the dist is touched so the next
  // prep is a fresh request, and the carry file must carry every unchanged
  // entry and list only the changed one for judging. Red at planning:
  // photoInputKey and photo-carry.json do not exist.
  type CarryVerdict = Record<string, unknown> & { entry_index: number; input_key?: string; result: string; shows: string };
  interface CarryFile { site_id: string; carried: CarryVerdict[]; judge: number[]; no_carry_reason: string | null }
  type RuleIdentity = { text: string; version: string };
  type KeyFn = (siteRoot: string, siteId: string, entryIndex: number, rule?: RuleIdentity) => string;
  const carryRecords = async (): Promise<{ photoInputKey: KeyFn; PHOTO_RULE_IDENTITY: RuleIdentity }> => {
    const records = await import('../../_shared/libraries/satellite-review-records') as unknown as { photoInputKey?: KeyFn; PHOTO_RULE_IDENTITY?: RuleIdentity };
    if (records.photoInputKey === undefined || records.PHOTO_RULE_IDENTITY === undefined) fail('satellite-review-records exports no photoInputKey / PHOTO_RULE_IDENTITY');
    return { photoInputKey: records.photoInputKey!, PHOTO_RULE_IDENTITY: records.PHOTO_RULE_IDENTITY! };
  };
  const CARRY_SITES: ReviewSiteSpec[] = [
    { siteId: 'site-1', pages: [
      { url_path: '/', page_kind: 'home', photos: [{ file: 'hero.webp', bytes: 'hero-bytes' }] },
      { url_path: '/laser', page_kind: 'article', photos: [{ file: 'laser.webp', bytes: 'laser-bytes' }] },
      { url_path: '/filler', page_kind: 'article', photos: [{ file: 'filler.webp', bytes: 'filler-bytes' }] }
    ] },
    { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }
  ];
  const CARRY_URLS = ['/', '/laser', '/filler'];
  const carryPath = (networkRoot: string): string => join(networkRoot, 'site-1', '08-review', 'photo-carry.json');
  const readCarry = (networkRoot: string): CarryFile => {
    if (!existsSync(carryPath(networkRoot))) fail('photo-carry.json missing at ' + carryPath(networkRoot));
    return readJsonFile<CarryFile>(carryPath(networkRoot));
  };
  const touchDist = async (networkRoot: string): Promise<void> => {
    // Fake the rebuild the changed inputs would require: dist bytes move and
    // the record's input_hashes re-pin over the edited tree.
    const siteRoot = join(networkRoot, 'site-1');
    appendFileSync(join(siteRoot, '07-build', 'dist', 'index.html'), '<!--rebuilt ' + Math.random().toString(36).slice(2) + '-->');
    await refreshRecordedInputs(siteRoot);
  };
  // Prior verdicts carry the keys of the inputs as staged: a rule override
  // builds them under another rule identity (the rule-change cases).
  const priorVerdicts = async (networkRoot: string, rule?: RuleIdentity): Promise<CarryVerdict[]> => {
    const { photoInputKey } = await carryRecords();
    const siteRoot = join(networkRoot, 'site-1');
    const slugs = ['home', 'laser', 'filler'];
    const files = ['hero.webp', 'laser.webp', 'filler.webp'];
    return [0, 1, 2].map((index) => ({
      entry_index: index,
      url_path: CARRY_URLS[index],
      asset_href: photoAssetHref(slugs[index], readFileSync(join(siteRoot, '06-images', 'pages', slugs[index], files[index]), 'utf8'), 'webp'),
      rule_version: '1.0.0',
      result: 'pass',
      shows: 'prior subject ' + index,
      input_key: rule === undefined ? photoInputKey(siteRoot, 'site-1', index) : photoInputKey(siteRoot, 'site-1', index, rule)
    }));
  };
  // Stage, run a first fresh prep, write the prior review with keyed
  // verdicts, apply the case's change, then run the fresh prep under test.
  const carryPrep = async (netId: string, prior: (networkRoot: string) => Promise<unknown>, change: (networkRoot: string) => void | Promise<void>): Promise<string> => {
    const { networkId, networkRoot, controlRoot } = reviewNet(netId);
    await writeReviewNetwork(networkId, controlRoot, CARRY_SITES);
    await withCaptureStub(() => prepareRenderedReview(networkId));
    await writeFreshSiteReview(networkId, 'site-1', { result: 'pass', findings: [] });
    writePhotoVerdicts(networkRoot, 'site-1', await prior(networkRoot));
    await change(networkRoot);
    await touchDist(networkRoot);
    await withCaptureStub(() => prepareRenderedReview(networkId));
    return networkRoot;
  };
  const expectCarry = (networkRoot: string, carriedIndexes: number[], judge: number[], prior: CarryVerdict[], rebind: (index: number) => number = (index) => index): void => {
    const carry = readCarry(networkRoot);
    if (carry.site_id !== 'site-1') fail('carry site_id ' + carry.site_id);
    if (carry.no_carry_reason !== null) fail('unexpected no_carry_reason ' + carry.no_carry_reason);
    if (JSON.stringify(carry.judge) !== JSON.stringify(judge)) fail('judge ' + JSON.stringify(carry.judge) + ' != ' + JSON.stringify(judge));
    const carried = [...carry.carried].sort((a, b) => a.entry_index - b.entry_index);
    if (JSON.stringify(carried.map((verdict) => verdict.entry_index)) !== JSON.stringify(carriedIndexes.map(rebind))) fail('carried entries ' + JSON.stringify(carried.map((verdict) => verdict.entry_index)));
    carriedIndexes.forEach((priorIndex, position) => {
      const verdict = carried[position];
      const source = prior[priorIndex];
      if (verdict.input_key !== source.input_key || verdict.shows !== source.shows || verdict.result !== source.result) fail('carried verdict for prior entry ' + priorIndex + ' differs: ' + JSON.stringify(verdict));
    });
  };
  const expectNoCarry = (networkRoot: string): void => {
    const carry = readCarry(networkRoot);
    if (carry.carried.length !== 0) fail('carried ' + JSON.stringify(carry.carried));
    if (JSON.stringify(carry.judge) !== JSON.stringify([0, 1, 2])) fail('judge ' + JSON.stringify(carry.judge));
    if (typeof carry.no_carry_reason !== 'string' || carry.no_carry_reason.trim() === '') fail('no_carry_reason missing: ' + JSON.stringify(carry.no_carry_reason));
  };
  const carryCase = (name: string, netId: string, change: (networkRoot: string) => void | Promise<void>, carriedIndexes: number[], judge: number[], options: { rule?: () => Promise<RuleIdentity>; rebind?: (index: number) => number } = {}): Promise<CaseResult> =>
    captureCase('photo-carry prep: ' + name, async () => {
      try {
        let prior: CarryVerdict[] = [];
        const networkRoot = await carryPrep(netId, async (root) => {
          prior = await priorVerdicts(root, options.rule === undefined ? undefined : await options.rule());
          return prior;
        }, change);
        expectCarry(networkRoot, carriedIndexes, judge, prior, options.rebind);
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
    });
  const editPhotos = (networkRoot: string, edit: (entries: Array<Record<string, unknown>>) => Array<Record<string, unknown>>): void => {
    const file = join(networkRoot, 'site-1', '06-images', 'photos.json');
    const photos = readJsonFile<{ entries: Array<Record<string, unknown>> }>(file);
    writeJson(file, { ...photos, entries: edit(photos.entries) });
  };
  const editSitemapRow = (networkRoot: string, urlPath: string, edit: (row: Record<string, unknown>) => Record<string, unknown>): void => {
    const file = join(networkRoot, 'site-1', '03-ia', 'sitemap.json');
    const sitemap = readJsonFile<{ pages: Array<Record<string, unknown>> }>(file);
    writeJson(file, { ...sitemap, pages: sitemap.pages.map((row) => row.url_path === urlPath ? edit(row) : row) });
  };

  results.push(await carryCase('unchanged inputs carry every prior verdict', 'carry-unchanged-2026-q4', () => undefined, [0, 1, 2], []));
  results.push(await carryCase('changed asset bytes judge only that entry', 'carry-asset-2026-q4',
    (root) => writeText(join(root, 'site-1', '06-images', 'pages', 'laser', 'laser.webp'), 'laser-bytes-v2'), [0, 2], [1]));
  results.push(await carryCase('changed page_kind judges only that page entry', 'carry-kind-2026-q4',
    (root) => editSitemapRow(root, '/filler', (row) => ({ ...row, page_kind: 'topic_hub' })), [0, 1], [2]));
  results.push(await carryCase('changed target judges only that entry', 'carry-target-2026-q4',
    (root) => editPhotos(root, (entries) => entries.map((entry, index) => index === 1 ? { ...entry, target: '1:after' } : entry)), [0, 2], [1]));
  results.push(await carryCase('changed page source file judges only that page entry', 'carry-source-2026-q4',
    (root) => appendFileSync(join(root, 'site-1', '04-content', 'pages', 'filler.md'), 'an added source sentence\n'), [0, 1], [2]));
  results.push(await carryCase('changed home-display.json judges only the home page entry', 'carry-home-display-2026-q4',
    (root) => writeJson(join(root, 'site-1', '04-content', 'home-display.json'), { schema_version: 1, headline: { text: 'new headline', claims: [] }, lines: [] }), [1, 2], [0]));
  results.push(await carryCase('changed rule text judges every entry', 'carry-rule-text-2026-q4', () => undefined, [], [0, 1, 2],
    { rule: async () => ({ ...(await carryRecords()).PHOTO_RULE_IDENTITY, text: 'an earlier photo relevance rule' }) }));
  results.push(await carryCase('changed rule version judges every entry', 'carry-rule-version-2026-q4', () => undefined, [], [0, 1, 2],
    { rule: async () => ({ ...(await carryRecords()).PHOTO_RULE_IDENTITY, version: '0.9.0' }) }));
  results.push(await carryCase('a prepended entry rebinds carried verdicts to their current index', 'carry-prepend-2026-q4',
    (root) => {
      writeText(join(root, 'site-1', '06-images', 'pages', 'laser', 'extra.webp'), 'extra-bytes');
      editPhotos(root, (entries) => [{ file: 'extra.webp', page: 'laser', placement: 'inline', target: '1:after', decorative: true }, ...entries]);
    }, [0, 1, 2], [0], { rebind: (index) => index + 1 }));

  const noCarryCase = (name: string, netId: string, prior: (networkRoot: string) => Promise<unknown>, after: (networkRoot: string) => void = () => undefined): Promise<CaseResult> =>
    captureCase('photo-carry prep: ' + name, async () => {
      try {
        const networkRoot = await carryPrep(netId, prior, after);
        expectNoCarry(networkRoot);
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
    });
  results.push(await noCarryCase('an absent prior review carries nothing and says why', 'carry-absent-2026-q4',
    (root) => priorVerdicts(root),
    (root) => rmSync(join(root, 'site-1', '08-review', 'site-review.json'), { force: true })));
  results.push(await noCarryCase('an unparseable prior review carries nothing and says why', 'carry-unparseable-2026-q4',
    (root) => priorVerdicts(root),
    (root) => writeText(join(root, 'site-1', '08-review', 'site-review.json'), '{ not json')));
  results.push(await noCarryCase('prior verdicts without input_key carry nothing and say why', 'carry-unkeyed-2026-q4',
    async (root) => (await priorVerdicts(root)).map(({ input_key: _key, ...rest }) => rest)));

  results.push(await captureCase('photo-carry prep: a duplicate prior key with different results is judged', async () => {
    try {
      let prior: CarryVerdict[] = [];
      // The fail twin of entry 0's key sits first: a scan that stops at the
      // first match would carry it.
      const networkRoot = await carryPrep('carry-duplicate-2026-q4', async (root) => {
        prior = await priorVerdicts(root);
        return [{ ...prior[0], entry_index: 3, result: 'fail', failure: 'an older verdict on the same key' }, ...prior];
      }, () => undefined);
      expectCarry(networkRoot, [1, 2], [0], prior);
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  const carryRefusal = (name: string, netId: string, change: (networkRoot: string) => void, tokens: (networkRoot: string) => string[]): Promise<CaseResult> =>
    captureCase('photo-carry prep: ' + name, async () => {
      try {
        let message = '';
        let root = '';
        try {
          await carryPrep(netId, (networkRoot) => { root = networkRoot; return priorVerdicts(networkRoot); }, change);
          fail('prep did not refuse');
        } catch (error) {
          if (error instanceof FixtureFail) throw error;
          message = (error as Error).message;
        }
        for (const token of ['PHOTO_KEY_INPUT_INVALID', ...tokens(root)]) {
          if (!message.includes(token)) fail('refusal misses ' + token + ': ' + message);
        }
        return 'pass' as const;
      } finally {
        cleanupReviewNets();
      }
    });
  results.push(await carryRefusal('a missing page source file refuses naming the pages folder', 'carry-no-page-2026-q4',
    (root) => rmSync(join(root, 'site-1', '04-content', 'pages', 'filler.md')),
    (root) => [join(root, 'site-1', '04-content', 'pages'), '/filler']));
  results.push(await carryRefusal('an entry with no sitemap row refuses naming the sitemap', 'carry-no-row-2026-q4',
    (root) => {
      writeText(join(root, 'site-1', '06-images', 'pages', 'ghost', 'filler.webp'), 'filler-bytes');
      editPhotos(root, (entries) => entries.map((entry, index) => index === 2 ? { ...entry, page: 'ghost' } : entry));
    },
    (root) => [join(root, 'site-1', '03-ia', 'sitemap.json'), 'ghost']));
  results.push(await carryRefusal('two page files with one url_path refuse naming both', 'carry-twin-page-2026-q4',
    (root) => writeText(join(root, 'site-1', '04-content', 'pages', 'filler-copy.md'), '---\nslug: filler-copy\nurl_path: /filler\n---\n\ncopy\n'),
    (root) => [join(root, 'site-1', '04-content', 'pages', 'filler.md'), join(root, 'site-1', '04-content', 'pages', 'filler-copy.md')]));

  results.push(await captureCase('photo-carry prep: a resumed request keeps the original carry file', async () => {
    try {
      const networkRoot = await carryPrep('carry-resume-2026-q4', (root) => priorVerdicts(root), () => undefined);
      const before = readFileSync(carryPath(networkRoot), 'utf8');
      // Unkeyed prior verdicts would write a no-carry file if resume rewrote it.
      writePhotoVerdicts(networkRoot, 'site-1', (await priorVerdicts(networkRoot)).map(({ input_key: _key, ...rest }) => rest));
      const networkId = REVIEW_NET_PREFIX + 'carry-resume-2026-q4';
      await withCaptureStub(() => prepareRenderedReview(networkId));
      if (readFileSync(carryPath(networkRoot), 'utf8') !== before) fail('resume rewrote photo-carry.json');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('a peer review without photo verdicts still passes the gate', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('photo-verdicts-peer-2026-q2');
    try {
      // The peer carries its own photos.json entries: the verdict exemption
      // is peer status, not an empty photo set.
      await stageReviewNetwork(networkId, controlRoot,
        [photoSiteWith('site-1', ['laser-bytes', 'filler-bytes']), photoSiteWith('site-2', ['peer-laser', 'peer-filler'])],
        {}, photoCycle('site-1'));
      writeKeyedPhotoVerdicts(networkRoot, 'site-1', photoVerdicts());
      const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      return envelope.review_results.every((entry) => entry.result === 'pass') ? 'pass' : fail(JSON.stringify(envelope.review_results));
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('an affected site whose photos.json has no entries needs no verdicts', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('photo-verdicts-empty-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot,
        [{ siteId: 'site-1', emptyPhotosJson: true, pages: [{ url_path: '/', page_kind: 'home' }] }, { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }] }],
        {}, photoCycle('site-1'));
      const envelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      return envelope.review_results.every((entry) => entry.result === 'pass') ? 'pass' : fail(JSON.stringify(envelope.review_results));
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('a passing verify records acceptance on each designed site and the report states the check scope', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-accept-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true),
        varietyReviewSite('site-2', true)
      ], {}, { updateCycles: [varietyCycle('site-1', 'site-2')] });
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), varietyFindingsFixture(networkRoot, ['site-1', 'site-2'], [
        { sites: ['site-1', 'site-2'], same_design: false, reasons: varietyReasons(false) }
      ]));
      await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      const manifestPath = join(networkRoot, 'site-1', '05-design-system', 'site-design', 'manifest.json');
      const manifest = readJsonFile<{ acceptance: { design_hash?: string; build_record_hash?: string; review_record?: string } | null }>(manifestPath);
      if (manifest.acceptance === null || manifest.acceptance === undefined) fail('acceptance missing');
      const acceptance = manifest.acceptance as { design_hash: string; build_record_hash: string; review_record: string };
      if (acceptance.design_hash !== await sitePackageHash(join(networkRoot, 'site-1'))) fail('acceptance.design_hash');
      const review = await parseSiteReview(join(networkRoot, 'site-1'));
      if (acceptance.build_record_hash !== review.build_record_hash) fail('acceptance.build_record_hash');
      if (acceptance.review_record !== '08-review/repairs.json') fail('acceptance.review_record');
      // A later render-input change makes the recorded acceptance stale.
      writeJson(manifestPath, { ...manifest, direction: 'a different direction' });
      if (await sitePackageHash(join(networkRoot, 'site-1')) === acceptance.design_hash) fail('acceptance stayed fresh after a render-input change');
      const status = readFileSync(join(networkRoot, 'STATUS.html'), 'utf8');
      if (!status.includes('DOM') || !status.includes('design-system')) fail('STATUS missing check scope');
      if (!status.includes('appearance')) fail('STATUS missing the appearance scope');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('a site named by a same-design pair keeps acceptance null', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-noaccept-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true),
        varietyReviewSite('site-2', true)
      ], {}, { updateCycles: [varietyCycle('site-1', 'site-2')] });
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), varietyFindingsFixture(networkRoot, ['site-1', 'site-2'], [
        { sites: ['site-1', 'site-2'], same_design: true, reasons: varietyReasons(true) }
      ]));
      await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      if (!existsSync(join(networkRoot, 'site-1', '05-design-system', 'design-review-request.json'))) fail('request not written for site-1');
      for (const siteId of ['site-1', 'site-2']) {
        const manifest = readJsonFile<{ acceptance: unknown }>(join(networkRoot, siteId, '05-design-system', 'site-design', 'manifest.json'));
        if (manifest.acceptance !== null) fail(siteId + ' acceptance written despite a named pair');
      }
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await expectVerifyHalt(
    'verify halts VARIETY_FINDINGS_MISSING when a designed site has no findings file',
    'variety-missing-2026-q2',
    [varietyReviewSite('site-1', true), varietyReviewSite('site-2', false)],
    {},
    ['VARIETY_FINDINGS_MISSING'],
    { updateCycles: [varietyCycle('site-1', 'site-2')], writeVariety: false }
  ));

  results.push(await expectVerifyHalt(
    'verify halts VARIETY_COVERAGE_MISSING when the findings drop a compared site',
    'variety-coverage-2026-q2',
    [varietyReviewSite('site-1', true), varietyReviewSite('site-2', false)],
    {},
    ['VARIETY_COVERAGE_MISSING', 'site-2'],
    { updateCycles: [varietyCycle('site-1', 'site-2')] },
    async (networkRoot) => {
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), varietyFindingsFixture(networkRoot, ['site-1'], []));
    }
  ));

  results.push(await captureCase('variety acceptance stays null for a failed site review', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('variety-failed-acceptance-2026-q2');
    try {
      await stageReviewNetwork(networkId, controlRoot, [
        varietyReviewSite('site-1', true), varietyReviewSite('site-2', true)
      ], {
        'site-1': { result: 'fail', findings: [{ kind: 'chrome', field: 'nav.font_family', failure: 'judged chrome failure' }] }
      }, { updateCycles: [varietyCycle('site-1', 'site-2')] });
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), varietyFindingsFixture(networkRoot, ['site-1', 'site-2'], [
        { sites: ['site-1', 'site-2'], same_design: false, reasons: varietyReasons(false) }
      ]));
      const envelope: RenderedReviewEnvelope = await verifyRenderedReview(reviewGateHandoff(networkId, controlRoot));
      if (envelope.repairs.length !== 1) fail('expected the failed review repair');
      const manifest: { acceptance: object | null } = readJsonFile(join(networkRoot, 'site-1', '05-design-system', 'site-design', 'manifest.json'));
      if (manifest.acceptance !== null) fail('failed review received acceptance');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await expectVerifyHalt(
    'variety verify rejects findings that omit an unordered pair',
    'variety-missing-pair-2026-q2',
    [varietyReviewSite('site-1', true), varietyReviewSite('site-2', false)],
    {},
    ['VARIETY_COVERAGE_MISSING'],
    { updateCycles: [varietyCycle('site-1', 'site-2')] },
    async (networkRoot) => {
      // Dropping site-2's entries leaves the file under-covered: verify
      // halts VARIETY_COVERAGE_MISSING naming the gap.
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), varietyFindingsFixture(networkRoot, ['site-1'], []));
    }
  ));

  results.push(await expectVerifyHalt(
    'verify halts VARIETY_FINDINGS_STALE when a recorded capture hash no longer matches',
    'variety-stale-2026-q2',
    [varietyReviewSite('site-1', true), varietyReviewSite('site-2', false)],
    {},
    ['VARIETY_FINDINGS_STALE', 'site-2'],
    { updateCycles: [varietyCycle('site-1', 'site-2')] },
    async (networkRoot) => {
      const findings = varietyFindingsFixture(networkRoot, ['site-1', 'site-2'], [
        { sites: ['site-1', 'site-2'], same_design: false, reasons: varietyReasons(false) }
      ]);
      (findings.capture_manifest_hashes as Record<string, string>)['site-2'] = 'deadbeef'.repeat(8);
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), findings);
    }
  ));

  results.push(await expectVerifyHalt(
    'verify halts VARIETY_FINDINGS_INVALID on a malformed findings file',
    'variety-invalid-2026-q2',
    [varietyReviewSite('site-1', true), varietyReviewSite('site-2', false)],
    {},
    ['VARIETY_FINDINGS_INVALID'],
    { updateCycles: [varietyCycle('site-1', 'site-2')] },
    async (networkRoot) => {
      writeJson(join(networkRoot, '08-review', 'variety-findings.json'), { not: 'findings' });
    }
  ));

  // jsonld-slot-fill criterion 5: check-schema-validity refuses a package
  // site's built page carrying content-weaver:, naming the page and the
  // repin; pooled sites are not scanned. makeSite's ld+json carries no
  // _identity_binding_hash, so assertIdentityBinding is a no-op and the
  // check resolves unless the marker scan fires first.
  const markerLd = '{"@context":"https://schema.org","@graph":[{"@type":"Organization","description":{"$ref":"content-weaver:page_description"}},{"@type":"WebPage","name":"Fixture"}]}';
  const writeSiteDesignManifest = (siteRoot: string): void =>
    writeJson(join(siteRoot, '05-design-system', 'site-design', 'manifest.json'), { manifest_version: 2 });
  const injectMarker = (siteRoot: string): string => {
    const indexPath = join(siteRoot, '07-build', 'dist', 'index.html');
    const html = readFileSync(indexPath, 'utf8');
    const updated = html.replace(/<script type="application\/ld\+json">[^<]+<\/script>/, '<script type="application/ld+json">' + markerLd + '</script>');
    if (updated === html) fail('dist ld+json block not found for marker injection');
    writeText(indexPath, updated);
    return indexPath;
  };

  results.push(await captureCase('check-schema-validity refuses a package site whose dist carries content-weaver', async () => {
    reset();
    const siteRoot = makeSite('site-1');
    writeSiteDesignManifest(siteRoot);
    injectMarker(siteRoot);
    try {
      await runNamedCheck('check-schema-validity', perSiteHandoff('site-1', siteRoot));
      return fail('runNamedCheck did not halt');
    } catch (error) {
      if (error instanceof FixtureFail) throw error;
      if (!(error instanceof AuditHalt) || error.code !== 'JSON_LD_MARKER_UNRESOLVED') throw error;
      const message = error.message;
      if (!message.includes('site-1')) return fail('halt message misses the site: ' + message);
      if (!message.includes('index.html') && !message.includes('/')) return fail('halt message misses the page: ' + message);
      if (!/1\.\d+\.\d+/.test(message)) return fail('halt message misses the repin version: ' + message);
    }
  }));

  results.push(await captureCase('check-schema-validity passes a marker-free package dist', async () => {
    reset();
    const siteRoot = makeSite('site-1');
    writeSiteDesignManifest(siteRoot);
    await runNamedCheck('check-schema-validity', perSiteHandoff('site-1', siteRoot));
  }));

  results.push(await captureCase('check-schema-validity does not scan a pooled site carrying markers', async () => {
    reset();
    const siteRoot = makeSite('site-1');
    injectMarker(siteRoot);
    await runNamedCheck('check-schema-validity', perSiteHandoff('site-1', siteRoot));
  }));

  // -----------------------------------------------------------------------
  // network-text-gates (criterion 6): the same collector gate runs at
  // review-prep - repeats, input failures and package content violations
  // refuse before capture; a clean network prepares exactly as today
  // (the variety-prep cases above are that clean-path coverage).
  // -----------------------------------------------------------------------

  results.push(await captureCase('text-gate prep halts NETWORK_TEXT_REPEAT on a shared authored chrome string before any capture', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('textgate-repeat-2026-q2');
    try {
      await writeReviewNetwork(networkId, controlRoot, [
        { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }], designed: true, footerLine: 'Shared footer line across the network.' },
        { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }], designed: true, footerLine: 'Shared footer line across the network.' },
        { siteId: 'site-3', pages: [{ url_path: '/', page_kind: 'home' }], designed: false }
      ], { updateCycles: [varietyCycle('site-1')] });
      try {
        await withCaptureStub(() => prepareRenderedReview(networkId));
        return fail('prepareRenderedReview did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        const message = (error as Error).message;
        if (!message.includes('NETWORK_TEXT_REPEAT')) return fail('halt code: ' + message);
        if (!message.includes('site-1') || !message.includes('site-2')) return fail('halt misses a site: ' + message);
        if (!message.includes('Shared footer line across the network.')) return fail('halt misses the text: ' + message);
      }
      // The refusal precedes capture and handoff writes.
      if (existsSync(join(networkRoot, '08-review'))) return fail('08-review written before refusal');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('text-gate prep halts NETWORK_TEXT_INPUT naming a missing required late source', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('textgate-input-2026-q2');
    try {
      await writeReviewNetwork(networkId, controlRoot, [
        { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }], designed: true },
        { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }], designed: false }
      ], { updateCycles: [varietyCycle('site-1')] });
      rmSync(join(networkRoot, 'site-1', '04-content', 'home-display.json'));
      try {
        await withCaptureStub(() => prepareRenderedReview(networkId));
        return fail('prepareRenderedReview did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        const message = (error as Error).message;
        if (!message.includes('NETWORK_TEXT_INPUT')) return fail('halt code: ' + message);
        if (!message.includes('site-1') || !message.includes('home-display.json')) return fail('halt misses site or file: ' + message);
      }
      if (existsSync(join(networkRoot, '08-review'))) return fail('08-review written before refusal');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('text-gate prep does not refuse on an unbuilt non-worked site missing a late source', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('textgate-unbuilt-2026-q2');
    try {
      await writeReviewNetwork(networkId, controlRoot, [
        { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }], designed: true },
        { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }], designed: false },
        { siteId: 'site-3', pages: [{ url_path: '/', page_kind: 'home' }], designed: true, state: 'building', buildRecord: false }
      ], { updateCycles: [varietyCycle('site-1')] });
      rmSync(join(networkRoot, 'site-3', '04-content', 'home-display.json'));
      await withCaptureStub(() => prepareRenderedReview(networkId));
      const manifest = reviewManifest(networkRoot);
      if (!manifest.units.some((unit) => unit.unit_id === 'site-1')) return fail('site-1 unit missing');
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  results.push(await captureCase('text-gate prep refuses a package content value that produces words', async () => {
    const { networkId, networkRoot, controlRoot } = reviewNet('textgate-css-2026-q2');
    try {
      await writeReviewNetwork(networkId, controlRoot, [
        { siteId: 'site-1', pages: [{ url_path: '/', page_kind: 'home' }], designed: true, stylesheet: 'a::before { content: "Read more now"; }\n' },
        { siteId: 'site-2', pages: [{ url_path: '/', page_kind: 'home' }], designed: true, stylesheet: 'a::before { content: "\u2192"; }\n.b::after { content: counter(item); }\n' }
      ], { updateCycles: [varietyCycle('site-1')] });
      try {
        await withCaptureStub(() => prepareRenderedReview(networkId));
        return fail('prepareRenderedReview did not halt');
      } catch (error) {
        if (error instanceof FixtureFail) throw error;
        const message = (error as Error).message;
        if (!message.includes('NETWORK_TEXT_REPEAT')) return fail('halt code: ' + message);
        if (!message.includes('site-1')) return fail('halt misses site-1: ' + message);
        if (!message.includes('SITE_PACKAGE_CSS_CONTENT')) return fail('halt misses the rule: ' + message);
      }
      return 'pass' as const;
    } finally {
      cleanupReviewNets();
    }
  }));

  return results;
}

let results: CaseResult[];
try {
  results = Bun.argv.includes('--selfcheck')
    ? [
        { name: 'selfcheck-ok', status: 'pass' },
        await capture('selfcheck-condition', () => fail('selfcheck label')),
        await capture('selfcheck-throw', () => { throw new Error('selfcheck boom'); }),
        await capture('selfcheck-nonerror', () => { throw 'selfcheck-string'; }),
        await lighthouseNonZeroExitCase('not json')
      ]
    : await run();
} finally {
  process.chdir(checkoutRoot);
  dilutorServer.stop(true);
  rmSync(scratchRoot, { recursive: true, force: true });
}
printResults(results);
if (ONLY !== null && results.every((result) => result.status === 'skip')) {
  fail('--only ' + JSON.stringify(ONLY) + ' matched no fixture cases');
}
const failed = results.filter((result) => result.status === 'fail');
if (failed.length > 0) {
  throw new Error(`fixture failures: ${failed.map((result) => result.name).join(', ')}`);
}
