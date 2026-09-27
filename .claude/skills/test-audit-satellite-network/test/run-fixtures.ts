#!/usr/bin/env bun

import { chmodSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { load as loadYaml } from 'js-yaml';
import {
  AuditHalt,
  CheckResultHalt,
  assertRuntimePackageMajor,
  postAudit,
  preflight,
  runNetworkComparison,
  runNamedCheck,
  runPerSite,
  sha256,
  stableJson,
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
  parseLegacyContrastTokens,
  repairLegacyCarrierClasses,
  validateStaticSemanticCarrier,
  type Scheme,
  type TextStyleEvidence
} from '../scripts/contrast-core';
import { runPipelineFromParts } from '../../dev-anonymize-dom/scripts/run-pipeline';
import type { NetworkConfig as AnonymizerNetworkConfig } from '../../dev-anonymize-dom/libraries/contracts';
import { AUDIT_RULES } from '../scripts/audit-rules';
import { assertByteIdentical } from './asserters/byte-identical';
import { normalizeOrigin } from '../../../workspaces/seo/satellite-network/lib/origin';
import { stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { siteSeed } from '../../arch-plan-satellite-network/scripts/init';
import { identityBindingHash, type EntityIntake } from '../../arch-plan-satellite-network/scripts/schema-mapper';
import type { SiteGeography } from '../../../workspaces/seo/satellite-network/lib/pool-paths';

declare const process: { env: Record<string, string | undefined>; exit: (code?: number) => never };
declare const Bun: {
  argv: string[];
  spawnSync: (options: { cmd: string[]; stdout?: 'pipe'; stderr?: 'pipe' }) => { exitCode: number };
};

const tempRoot = Bun.argv.includes('--integration') ? '.temp/test-audit-satellite-network-integration' : '.temp/test-audit-satellite-network';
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
  status: 'pass' | 'fail';
}

interface SiteOptions {
  omitImageManifest?: boolean;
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
  pageBodyTexts?: string[];
  themeMode?: 'light' | 'dark' | 'both';
  malformedDarkTokens?: boolean;
  forceDarkMedia?: boolean;
  renderer?: boolean;
  weakBorder?: boolean;
  legacyTint?: boolean;
  tamperBindingHash?: boolean;
  city?: string;
  region?: string;
  entityIntake?: EntityIntake;
}

interface SiteFixturePage {
  slug: string;
  page_kind: string;
  output_path: string;
  bodyText?: string;
}

interface LocalQaSiteOptions {
  authorType?: 'Person' | 'Organization';
  qaCtas?: boolean[];
  manifestDilutorUrl?: string;
  topicQuestion?: boolean;
  authorUrl?: string;
  missingAnswer?: boolean;
  falseMarkedBody?: boolean;
}

interface LocalQaFixturePage {
  slug: string;
  page_kind: string;
  schema: string;
}

interface ClientLinkPlanPage {
  slug: string;
  page_kind: string;
  qa_client_cta?: boolean;
  client_link: {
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

function validateCrossLeafEnumInventory(): CaseResult {
  const inventory = readJsonFile<EnumInventory>('.claude/skills/test-audit-satellite-network/test/fixtures/cross-leaf-enum-inventory.json');
  const manifestPaths = Array.from(new Set(inventory.surfaces.map((surface) => surface.path))).sort();
  const discoveredPaths = discoveredClosedSetSurfacePaths().sort();
  if (JSON.stringify(manifestPaths) !== JSON.stringify(discoveredPaths)) return { name: 'cross-leaf enum inventory discovery coverage', status: 'fail' };
  for (const surface of inventory.surfaces) {
    const actual = enumValuesForSurface(surface).slice().sort();
    const expected = inventory.expected_site_types.slice().sort();
    if (JSON.stringify(actual) !== JSON.stringify(expected)) return { name: `cross-leaf enum inventory ${surface.path}:${surface.location}`, status: 'fail' };
  }
  return { name: 'cross-leaf enum inventory', status: 'pass' };
}

function discoveredClosedSetSurfacePaths(): string[] {
  const roots = ['.claude/skills', '.claude/workspaces/seo/satellite-network'];
  return Array.from(new Set(roots.flatMap((root) => walkFiles(root))
    .map((path) => path.replace(/\\/g, '/'))
    .filter((path) => isClosedSetSurface(path, readFileSync(path, 'utf8')))));
}

function walkFiles(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(root, entry.name);
    if (entry.isDirectory()) return walkFiles(fullPath);
    return statSync(fullPath).isFile() ? [fullPath] : [];
  });
}

function isClosedSetSurface(path: string, source: string): boolean {
  if (path.includes('/test/') || path.includes('/examples/') || path.includes('/fixtures/')) return false;
  return ['partner_business', 'review_or_comparison', 'info_or_blog', 'local_qa'].every((siteType) => source.includes(siteType));
}

function validateSyntheticEnumDiscovery(): CaseResult {
  const syntheticPath = '.claude/skills/_enum-inventory-synthetic/unfamiliar.surface.txt';
  writeText(syntheticPath, 'partner_business review_or_comparison info_or_blog local_qa');
  try {
    const result = validateCrossLeafEnumInventory();
    return { name: 'cross-leaf enum inventory synthetic discovery', status: result.status === 'fail' ? 'pass' : 'fail' };
  } finally {
    rmSync('.claude/skills/_enum-inventory-synthetic', { recursive: true, force: true });
  }
}

function validateAuditRuleCoverage(): CaseResult {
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
  if (JSON.stringify(actualPairs) !== JSON.stringify(expectedPairs.sort())) return { name: 'audit rule coverage', status: 'fail' };
  const localQaClusterRules = AUDIT_RULES.filter((rule) => rule.site_type === 'local_qa' && (rule.page_kind === 'topic_cluster' || rule.page_kind === 'geo_cluster'));
  const footerOnly = localQaClusterRules.every((rule) => JSON.stringify(rule.allowed_client_positions) === JSON.stringify(['footer']));
  const allRulesHavePositions = AUDIT_RULES.every((rule) => rule.allowed_client_positions.length > 0);
  return { name: 'audit rule coverage', status: footerOnly && allRulesHavePositions ? 'pass' : 'fail' };
}

function reset(): void {
  rmSync(tempRoot, { recursive: true, force: true });
  mkdirSync(tempRoot, { recursive: true });
  writeBaseConfig({});
  writeLedger('0.3.0');
}

function writeLedger(schemaVersion: '0.3.0' | '0.4.0'): void {
  writeJson(ledgerPath, {
    _schema_version: schemaVersion,
    network_id: 'fixture-network-2026-q2',
    config_hash: 'hash',
    current_state: 'building',
    created_at: '2026-05-09T00:00:00.000Z',
    updated_at: '2026-05-09T00:00:00.000Z',
    sites: [{
      site_id: 'site-1',
      site_type: 'partner_business',
      current_state: 'built',
      artifact_root: 'seo/satellite-network/fixture-network-2026-q2/site-1',
      domain: null,
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-05-09T00:00:00.000Z'
    }],
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  });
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
    sites: [{ site_id: 'site-1' }, { site_id: 'site-2' }],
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

function writeLinkPlan(siteRoot: string, siteId: string, pages: ClientLinkPlanPage[]): void {
  writeJson(join(siteRoot, '04-content', 'link-plan.json'), {
    schema_version: '0.1.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-05-10T00:00:00.000Z',
    client_url: 'https://client.example/',
    total_pages: pages.length,
    anchor_summary: {
      branded: pages.filter((page) => page.client_link.anchor_type === 'branded').length,
      partial_match: pages.filter((page) => page.client_link.anchor_type === 'partial_match').length,
      naked: pages.filter((page) => page.client_link.anchor_type === 'naked').length,
      exact_match: pages.filter((page) => page.client_link.anchor_type === 'exact_match').length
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

function siteFixtureHtml(siteId: string, options: SiteOptions, bodyText: string = options.bodyText ?? `Distinct fixture paragraph for ${siteId}.`): string {
  const tic = options.llmTic ? ' delve delve delve delve delve delve delve delve delve delve' : '';
  const schema = options.invalidSchema ? '{"@context":' : '{"@context":"https://schema.org","@type":"WebPage","name":"Fixture"}';
  const generator = options.generatorMetadata ? '<meta name="generator" content="Astro">' : '';
  const darkMedia = options.themeMode === 'both' || options.forceDarkMedia ? '<style>@media (prefers-color-scheme: dark) { body { background:#111; color:#fff; } }</style>' : '';
  const tintStyle = options.legacyTint ? '<style>.bg-surface-tint { background: #F8EEE1; }</style>' : '';
  const tintSection = options.legacyTint ? '<section class="bg-surface-tint"><h2 class="text-role-heading">Hero</h2><p class="text-role-body">Hero copy</p></section>' : '';
  return `<html><head>${generator}${darkMedia}${tintStyle}<script type="application/ld+json">${schema}</script></head><body class="bg-surface-base"><main>${tintSection}<p class="text-role-body">${bodyText}${tic}</p><a class="text-role-link" href="https://client.example/">Client</a><img src="/logo.jpg"></main></body></html>`;
}

function writeSiteDist(siteRoot: string, siteId: string, options: SiteOptions): SiteFixturePage[] {
  const pages = siteFixturePages(siteRoot, options);
  pages.forEach((page) => { writeText(page.output_path, siteFixtureHtml(siteId, options, page.bodyText ?? options.bodyText)); });
  writeText(join(siteRoot, '07-build', 'dist', 'robots.txt'), options.invalidSitemap ? 'bad robots' : 'User-agent: *\nAllow: /\n');
  writeText(join(siteRoot, '07-build', 'dist', 'sitemap.xml'), options.invalidSitemap ? '<bad />' : '<urlset><url><loc>/</loc></url></urlset>');
  writeText(join(siteRoot, '07-build', 'dist', 'logo.jpg'), 'fixture image');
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
  writeJson(join(siteRoot, 'exiftool-recorded.json'), [{
    SourceFile: join(siteRoot, '07-build', 'dist', 'logo.jpg'),
    ...(options.exifLeak ? { 'EXIF:Make': 'FixtureCam' } : {})
  }]);
  if (!options.omitImageManifest) {
    writeJson(join(siteRoot, '06-images', 'image-manifest.json'), { slots: [{ path: options.missingImageSlot ? '07-build/dist/missing.jpg' : '07-build/dist/logo.jpg', exif_stripped: true }] });
  }
}

const schemePalettes: Record<Scheme, { surfaces: [string, string, string]; text: [string, string, string]; brand: [string, string, string]; border: string }> = {
  light: { surfaces: ['#ffffff', '#f5f5f5', '#eeeeee'], text: ['#111111', '#222222', '#444444'], brand: ['#005577', '#003344', '#ffffff'], border: '#5f5f5f' },
  dark: { surfaces: ['#111111', '#222222', '#333333'], text: ['#ffffff', '#eeeeee', '#dddddd'], brand: ['#99ddff', '#bbecff', '#111111'], border: '#9a9a9a' }
};

function schemeYaml(scheme: Scheme, options: SiteOptions): string {
  const palette = schemePalettes[scheme];
  const border = options.weakBorder ? (scheme === 'light' ? '#cccccc' : '#666666') : palette.border;
  const tint = options.legacyTint ? '        tint: "#F8EEE1"\n' : '';
  return `    ${scheme}:\n      surface:\n        base: "${palette.surfaces[0]}"\n        card: "${palette.surfaces[1]}"\n        elevated: "${palette.surfaces[2]}"\n${tint}      text:\n        primary: "${palette.text[0]}"\n        secondary: "${palette.text[1]}"\n        muted: "${palette.text[2]}"\n        inverse: "${palette.text[0]}"\n      border:\n        default: "${border}"\n      brand:\n        accent: "${palette.brand[0]}"\n        accentHover: "${palette.brand[1]}"\n        onAccent: "${palette.brand[2]}"\n      surface_foreground:\n        base: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }\n        card: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }\n        elevated: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }\n`;
}

// Tokens carry meta.site_id so renderer design_system_slug (tokens-<hash12>) differs per site.
function writeContrastTokens(siteRoot: string, siteId: string, options: SiteOptions): void {
  const mode = options.themeMode ?? 'light';
  const schemes = mode === 'both' ? ['light', 'dark'] as const : [mode];
  const emitted = options.malformedDarkTokens && mode !== 'light' ? schemes.filter((scheme) => scheme !== 'dark') : schemes;
  writeText(join(siteRoot, '05-design-system', 'tokens.yaml'), `meta:\n  theme_mode: "${mode}"\n  site_id: "${siteId}"\nsemantic:\n  colors:\n${emitted.map((scheme) => schemeYaml(scheme, options)).join('')}`);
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
  writeJson(join(siteRoot, '03-ia', 'sitemap.json'), { pages: pages.map(({ slug, page_kind }) => ({ slug: slug === 'index' ? 'home' : slug, url_path: slug === 'index' ? '/' : `/${slug}`, page_kind })) });
  writeLinkPlan(siteRoot, siteId, pages.map((page) => ({
    slug: page.slug === 'index' ? 'home' : page.slug,
    page_kind: page.page_kind,
    client_link: {
      url: 'https://client.example/',
      anchor_type: 'branded',
      anchor_text: 'Client',
      position: 'body'
    },
    cross_links: []
  })));
  writeJson(join(siteRoot, '04-content', 'dilutors.json'), { urls: [{ url: 'https://dilutor.example/', status: options.deadDilutor ? 500 : 200, live: !options.deadDilutor }] });
  writeJson(join(siteRoot, '04-content', 'weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    placed_dilutor_urls: [],
    pages: pages.map((page) => ({ slug: page.slug, kind: page.page_kind, links: [] }))
  });
  if (!options.renderer) {
    writeJson(join(siteRoot, '05-design-system', 'chosen-ds.json'), { design_system_slug: options.designSystemSlug ?? `ds-${siteId}` });
  }
  writeContrastTokens(siteRoot, siteId, options);
  if (options.renderer) writeRendererArtifacts(siteRoot, siteId, options);
  else writeJson(join(siteRoot, '07-build', 'anonymizer-summary.json'), { generator_metadata_found: false });
  return siteRoot;
}

// Renderer-contract inputs (ledger 0.4.0): schema.json carries the binding hash the
// plan script wrote, and 07-build/build-record.json replaces anonymizer-summary.
function writeRendererArtifacts(siteRoot: string, siteId: string, options: SiteOptions): void {
  const config = readJsonFile<{ geography?: { region?: string; country?: string }; sites?: Array<{ site_id: string; region?: string; target_city?: string; entity_intake?: EntityIntake | null }> }>(configPath);
  const site = (config.sites || []).find((entry) => entry.site_id === siteId);
  const city = options.city ?? site?.target_city ?? 'Tucson';
  const geography: SiteGeography = { city, region: options.region ?? site?.region ?? 'AZ', country: config.geography?.country ?? 'US' };
  const intake = options.entityIntake ?? site?.entity_intake ?? null;
  const seed = siteSeed(sha256(stableJsonForHash(config as never)), siteId);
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
  const distHash = sha256(readdirSync(distRoot, { recursive: true }).map(String).filter((name) => statSync(join(distRoot, name)).isFile()).sort().map((name) => sha256(readFileSync(join(distRoot, name), 'utf8'))).join('|'));
  writeJson(join(siteRoot, '07-build', 'build-record.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    renderer_version: '1.0.0',
    site_url: `https://${siteId}.fixture.test`,
    dist_tree_hash: distHash,
    input_hashes: {
      persona: sha256(readFileSync(join(siteRoot, '01-persona', 'persona.json'), 'utf8')),
      sitemap: sha256(readFileSync(join(siteRoot, '03-ia', 'sitemap.json'), 'utf8')),
      page_schema: sha256(readFileSync(join(siteRoot, '02-schema', 'schema.json'), 'utf8')),
      link_plan: sha256(readFileSync(join(siteRoot, '04-content', 'link-plan.json'), 'utf8')),
      dilutors: sha256(readFileSync(join(siteRoot, '04-content', 'dilutors.json'), 'utf8')),
      content: sha256(`${siteId}|content`),
      weave_manifest: sha256(`${siteId}|weave`),
      tokens: sha256(readFileSync(join(siteRoot, '05-design-system', 'tokens.yaml'), 'utf8')),
      images: sha256(readFileSync(join(siteRoot, '06-images', 'image-manifest.json'), 'utf8')),
      variant_assignment: sha256(`${siteId}|variant`)
    },
    built_at: '2026-05-10T00:00:00.000Z'
  });
}

function localQaFixturePages(options: Required<LocalQaSiteOptions>): LocalQaFixturePage[] {
  const authorName = options.authorType === 'Person' ? 'Alex Morgan' : 'Client Example';
  return [
    { slug: 'index', page_kind: 'home', schema: '{"@context":"https://schema.org","@type":"Organization","name":"QA Publisher"}' },
    { slug: 'page-2', page_kind: 'question_detail', schema: qaSchema(options.authorType, authorName, 'Why does the unit short cycle?', options.authorUrl, !options.missingAnswer) },
    { slug: 'page-3', page_kind: 'question_detail', schema: qaSchema(options.authorType, authorName, 'When should filters be changed?', options.authorUrl, true) },
    { slug: 'page-4', page_kind: 'question_detail', schema: qaSchema(options.authorType, authorName, 'How loud should startup be?', options.authorUrl, true) },
    { slug: 'page-5', page_kind: 'topic_cluster', schema: options.topicQuestion ? '{"@context":"https://schema.org","@graph":[{"@type":"CollectionPage","name":"Airflow basics"},{"@type":"Question","name":"Out of place question","acceptedAnswer":{"@type":"Answer","text":"Out of place answer"}}]}' : '{"@context":"https://schema.org","@type":"CollectionPage","name":"Airflow basics"}' },
    { slug: 'page-6', page_kind: 'geo_cluster', schema: '{"@context":"https://schema.org","@type":"CollectionPage","name":"Phoenix service area"}' }
  ];
}

function localQaPlannedPages(pages: LocalQaFixturePage[], options: Required<LocalQaSiteOptions>): ClientLinkPlanPage[] {
  return pages.map((page, index): ClientLinkPlanPage => ({
    slug: page.slug === 'index' ? 'home' : page.slug,
    page_kind: page.page_kind,
    qa_client_cta: page.page_kind === 'question_detail' ? options.qaCtas[index - 1] : false,
    client_link: {
      url: 'https://client.example/',
      anchor_type: 'branded',
      anchor_text: 'Client',
      position: page.page_kind === 'question_detail' && (options.qaCtas[index - 1] || (options.falseMarkedBody && page.slug === 'page-3')) ? 'body' : 'footer'
    },
    cross_links: []
  }));
}

function writeLocalQaPages(siteRoot: string, siteId: string, rows: Array<{ page: LocalQaFixturePage; plannedPage: ClientLinkPlanPage }>): void {
  for (const { page, plannedPage } of rows) {
    const pagePath = page.slug === 'index' ? join(siteRoot, '07-build', 'dist', 'index.html') : join(siteRoot, '07-build', 'dist', page.slug, 'index.html');
    const clientLink = '<a href="https://client.example/">Client</a>';
    const placement = plannedPage.client_link.position === 'footer' ? `</main><footer>${clientLink}</footer>` : `${clientLink}</main>`;
    writeText(pagePath, `<html><head><script type="application/ld+json">${page.schema}</script></head><body class="bg-surface-base"><main><p class="text-role-body">Local QA answer text for ${siteId}.</p>${placement.replace('<a ', '<a class="text-role-link" ')}<img src="/logo.jpg"></body></html>`);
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

function makeLocalQaSite(siteId: string, input: LocalQaSiteOptions = {}): string {
  const options: Required<LocalQaSiteOptions> = {
    authorType: input.authorType ?? 'Person',
    qaCtas: input.qaCtas ?? [true, false, false],
    manifestDilutorUrl: input.manifestDilutorUrl ?? 'https://dilutor.example/',
    topicQuestion: input.topicQuestion ?? false,
    authorUrl: input.authorUrl ?? 'https://client.example/',
    missingAnswer: input.missingAnswer ?? false,
    falseMarkedBody: input.falseMarkedBody ?? false
  };
  const siteRoot = makeSite(siteId, {
    pages: 6,
    pageKinds: ['home', 'question_detail', 'question_detail', 'question_detail', 'topic_cluster', 'geo_cluster'],
    bodyText: `Local QA answer text for ${siteId}.`
  });
  const pages = localQaFixturePages(options);
  const plannedPages = localQaPlannedPages(pages, options);
  writeLocalQaPages(siteRoot, siteId, pages.map((page, index) => ({ page, plannedPage: plannedPages[index] })));
  writeLocalQaLighthouseFixture(siteRoot);
  writeLinkPlan(siteRoot, siteId, plannedPages);
  writeJson(join(siteRoot, '04-content', 'weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    placed_dilutor_urls: [{ site_id: siteId, page_slug: 'page-2', url: options.manifestDilutorUrl }],
    pages: pages.map((page) => ({
      slug: page.slug,
      kind: page.page_kind,
      links: page.slug === 'page-2' ? [
        { kind: 'client', target_url: 'https://client.example/', position: 'body' },
        { kind: 'dilutor', target_url: 'https://dilutor.example/', position: 'dilutor' }
      ] : []
    }))
  });
  return siteRoot;
}

type ClientLinkScenario = 'all-present' | 'one-missing' | 'all-missing' | 'missing-page' | 'wrong-page' | 'wrong-position' | 'raw-markdown' | 'url-mismatch';
type ClientLinkFailureScenario = Exclude<ClientLinkScenario, 'all-present'>;

interface ClientLinkMissingEvidence {
  slug: string;
  route: string;
  url: string;
  position: 'footer' | 'body';
  reason: 'planned_page_missing' | 'rendered_anchor_missing' | 'planned_position_mismatch';
}

const clientLinkHomeUrl = 'https://client.example/home-path?campaign=home#cta';
const clientLinkNestedUrl = 'https://client.example/service-path?campaign=nested#details';
const homeMissing = (reason: ClientLinkMissingEvidence['reason']): ClientLinkMissingEvidence => ({
  slug: 'home',
  route: '/',
  url: clientLinkHomeUrl,
  position: 'footer',
  reason
});
const nestedMissing = (reason: ClientLinkMissingEvidence['reason']): ClientLinkMissingEvidence => ({
  slug: 'page-2',
  route: '/page-2',
  url: clientLinkNestedUrl,
  position: 'body',
  reason
});
const expectedClientLinkMissing: Record<ClientLinkFailureScenario, ClientLinkMissingEvidence[]> = {
  'one-missing': [nestedMissing('rendered_anchor_missing')],
  'all-missing': [homeMissing('rendered_anchor_missing'), nestedMissing('rendered_anchor_missing')],
  'missing-page': [nestedMissing('planned_page_missing')],
  'wrong-page': [homeMissing('rendered_anchor_missing'), nestedMissing('rendered_anchor_missing')],
  'wrong-position': [homeMissing('planned_position_mismatch'), nestedMissing('planned_position_mismatch')],
  'raw-markdown': [homeMissing('rendered_anchor_missing'), nestedMissing('rendered_anchor_missing')],
  'url-mismatch': [homeMissing('rendered_anchor_missing'), nestedMissing('rendered_anchor_missing')]
};

function makeClientLinkSite(scenario: ClientLinkScenario): string {
  const siteRoot = makeSite('site-1', { pages: 2 });
  writeLinkPlan(siteRoot, 'site-1', [
    {
      slug: 'home',
      page_kind: 'home',
      client_link: { url: clientLinkHomeUrl, anchor_type: 'branded', anchor_text: 'Home client', position: 'footer' },
      cross_links: []
    },
    {
      slug: 'page-2',
      page_kind: 'kind-2',
      client_link: { url: clientLinkNestedUrl, anchor_type: 'partial_match', anchor_text: 'Nested client', position: 'body' },
      cross_links: []
    }
  ]);

  const anchor = (url: string, text: string): string => `<a class="text-role-link" href="${url.replace(/&/g, '&amp;')}">${text}</a>`;
  const homeAnchor = anchor(clientLinkHomeUrl, 'Home client');
  const nestedAnchor = anchor(clientLinkNestedUrl, 'Nested client');
  const mismatchedHome = anchor('https://client.example/other-path?campaign=home#cta', 'Home client');
  const mismatchedNested = anchor('https://client.example/service-path?campaign=other#other', 'Nested client');
  const placements: Record<ClientLinkScenario, { home: string; nested: string }> = {
    'all-present': { home: `<footer>${homeAnchor}</footer>`, nested: nestedAnchor },
    'one-missing': { home: `<footer>${homeAnchor}</footer>`, nested: '' },
    'all-missing': { home: '', nested: '' },
    'missing-page': { home: `<footer>${homeAnchor}</footer>`, nested: nestedAnchor },
    'wrong-page': { home: `<footer>${nestedAnchor}</footer>`, nested: homeAnchor },
    'wrong-position': { home: homeAnchor, nested: `<footer>${nestedAnchor}</footer>` },
    'raw-markdown': { home: `<footer>[Home client](${clientLinkHomeUrl})</footer>`, nested: `[Nested client](${clientLinkNestedUrl})` },
    'url-mismatch': { home: `<footer>${mismatchedHome}</footer>`, nested: mismatchedNested }
  };
  const selected = placements[scenario];
  writeText(
    join(siteRoot, '07-build', 'dist', 'index.html'),
    `<html><head><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Home"}</script></head><body class="bg-surface-base"><main><p class="text-role-body">Home fixture paragraph.</p></main>${selected.home}<img src="/logo.jpg"></body></html>`
  );
  writeText(
    join(siteRoot, '07-build', 'dist', 'page-2', 'index.html'),
    `<html><head><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Nested"}</script></head><body class="bg-surface-base"><main><p class="text-role-body">Nested fixture paragraph.</p>${selected.nested}</main><img src="/logo.jpg"></body></html>`
  );
  if (scenario === 'missing-page') rmSync(join(siteRoot, '07-build', 'dist', 'page-2', 'index.html'));
  return siteRoot;
}

async function clientLinkPassCase(): Promise<CaseResult> {
  reset();
  const readiness = await runPerSite(perSiteHandoff('site-1', makeClientLinkSite('all-present'))) as {
    checks: Array<{ id: string; status: string; details: string }>;
    overall_status: string;
  };
  const check = readiness.checks.find((entry) => entry.id === 'check-link-payload');
  const details = JSON.parse(check?.details || '{}') as { planned?: number; present?: number; missing?: object[] };
  return {
    name: 'client-link all-present evidence and home alias',
    status: readiness.overall_status === 'pass'
      && readiness.checks.length === 11
      && check?.status === 'pass'
      && details.planned === 2
      && details.present === 2
      && details.missing?.length === 0
      ? 'pass'
      : 'fail'
  };
}

async function clientLinkFailureCase(scenario: ClientLinkFailureScenario): Promise<CaseResult> {
  reset();
  const siteRoot = makeClientLinkSite(scenario);
  try {
    await runPerSite(perSiteHandoff('site-1', siteRoot));
    return { name: `client-link ${scenario}`, status: 'fail' };
  } catch (error) {
    if (!(error instanceof AuditHalt) || error.code !== 'CLIENT_LINK_PAYLOAD_MISSING') throw error;
    const readiness = readJsonFile<{
      checks: Array<{ id: string; status: string; severity: string; details: string; evidence_paths: string[] }>;
      halt_code: string;
      overall_status: string;
    }>(join(siteRoot, '08-audit.failed.event-0', 'deploy-readiness.json'));
    const check = readiness.checks[0];
    const expectedMissing = expectedClientLinkMissing[scenario];
    const expectedDetails = stableJson({ planned: 2, present: 2 - expectedMissing.length, missing: expectedMissing });
    const matches = [
      readiness.overall_status === 'fail',
      readiness.halt_code === 'CLIENT_LINK_PAYLOAD_MISSING',
      readiness.checks.length === 1,
      check.id === 'check-link-payload',
      check.status === 'fail',
      check.severity === 'critical',
      check.evidence_paths.length === 0,
      check.details === expectedDetails
    ].every(Boolean);
    return {
      name: `client-link ${scenario}`,
      status: matches ? 'pass' : 'fail'
    };
  }
}

function qaSchema(authorType: 'Person' | 'Organization', authorName: string, question: string, authorUrl: string, includeAnswer: boolean): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [{
      '@type': 'QAPage',
      mainEntity: {
        '@type': 'Question',
        name: question,
        ...(includeAnswer ? { acceptedAnswer: {
          '@type': 'Answer',
          text: 'Use a measured diagnostic sequence before replacing parts.',
          author: {
            '@type': authorType,
            name: authorName,
            url: authorUrl,
            sameAs: authorUrl
          },
          url: authorUrl
        } } : {})
      }
    }]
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

async function expectHalt(name: string, expectedCode: string, action: () => unknown | Promise<unknown>): Promise<CaseResult> {
  try {
    await action();
    return { name, status: 'fail' };
  } catch (error) {
    if (error instanceof AuditHalt && error.code === expectedCode) return { name, status: 'pass' };
    throw error;
  }
}

async function withEnv(values: Record<string, string>, action: () => CaseResult | Promise<CaseResult>): Promise<CaseResult> {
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
  const site1 = makeSite('site-1', { bodyText: 'Alpha service text with local examples.' });
  const site2 = makeSite('site-2', { bodyText: 'Beta directory copy with separate phrasing.', pages: 2 });
  await runPerSite(perSiteHandoff('site-1', site1));
  await runPerSite(perSiteHandoff('site-2', site2));
  const payload1 = join(site1, '08-audit', 'per-site-comparison-payload.json');
  const payload2 = join(site2, '08-audit', 'per-site-comparison-payload.json');
  await runNetworkComparison(networkHandoff([payload1, payload2], 'pass'));
  return { site1, site2, payload1, payload2 };
}

async function runLocalQaNetwork(options: LocalQaSiteOptions = {}): Promise<void> {
  reset();
  writeBaseConfig({
    client: {
      primary_site: 'https://client.example/',
      expert_name: 'Alex Morgan',
      expert_title: 'Senior HVAC diagnostician'
    },
    link_payload_config: {
      qa_client_cta_density: 0.4
    },
    sites: [{ site_id: 'site-1', site_type: 'local_qa' }, { site_id: 'site-2', site_type: 'partner_business' }]
  });
  const site1 = makeLocalQaSite('site-1', options);
  const site2 = makeSite('site-2', { bodyText: 'Separate comparison fixture text.' });
  await runPerSite(perSiteHandoff('site-1', site1));
  await runPerSite(perSiteHandoff('site-2', site2));
  await runNetworkComparison(networkHandoff([
    join(site1, '08-audit', 'per-site-comparison-payload.json'),
    join(site2, '08-audit', 'per-site-comparison-payload.json')
  ], 'local-qa'));
}

async function deterministicCase(): Promise<CaseResult> {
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
  return { name: 'byte-identical', status: 'pass' };
}

async function canonicalPathFieldCase(): Promise<CaseResult> {
  reset();
  const site1 = makeSite('site-1', { bodyText: 'Canonical alpha service text.' });
  const site2 = makeSite('site-2', { bodyText: 'Canonical beta service text.', pages: 2 });
  await runPerSite(canonicalPerSiteHandoff('site-1', site1));
  await runPerSite(canonicalPerSiteHandoff('site-2', site2));
  const payload1 = join(site1, '08-audit', 'per-site-comparison-payload.json');
  const payload2 = join(site2, '08-audit', 'per-site-comparison-payload.json');
  const result = await runNetworkComparison(canonicalNetworkHandoff([payload1, payload2], 'canonical')) as { overall_status: string };
  const perSiteLog = readJsonFile<{ status: string }>(join(site1, '08-audit.log.json'));
  const networkLog = readJsonFile<{ status: string }>(join(tempRoot, 'network-canonical.log.json'));
  return {
    name: 'canonical handoff path fields',
    status: result.overall_status === 'pass' && perSiteLog.status === 'completed' && networkLog.status === 'completed' ? 'pass' : 'fail'
  };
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

function liveLighthouseHandoff(siteRoot: string): AuditHandoff {
  const handoff = perSiteHandoff('site-1', siteRoot);
  handoff.inputs.lighthouse_recorded_output = '';
  return handoff;
}

async function expectCheckResultHalt(name: string, expectedCode: string, action: () => Promise<unknown>): Promise<CaseResult> {
  try {
    await action();
    return { name, status: 'fail' };
  } catch (error) {
    if (!(error instanceof CheckResultHalt) || error.code !== expectedCode) throw error;
    const details = JSON.parse(error.checkResult.details) as { findings?: unknown[] };
    return { name, status: details.findings?.length === 1 ? 'pass' : 'fail' };
  }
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

function evaluatorCases(): CaseResult {
  return {
    name: 'contrast evaluator boundaries, alpha composition, opaque scrims, carriers, and unresolved images',
    status: [evaluatorMathPasses(), evaluatorBackgroundPasses(), evaluatorCarrierPasses()].every(Boolean) ? 'pass' : 'fail'
  };
}

async function contentOverlapSensitivityCase(): Promise<CaseResult> {
  reset();
  writeBaseConfig({ cross_site_content_overlap_threshold: 0.3, sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
  const site1 = makeSite('site-1', { bodyText: 'Careful local roofing teams inspect every flashing joint before winter storms arrive across the valley.' });
  const site2 = makeSite('site-2', { bodyText: 'Careful local roofing teams inspect every flashing joint while summer crews document gutters and repair worn tiles.' });
  await runPerSite(perSiteHandoff('site-1', site1));
  await runPerSite(perSiteHandoff('site-2', site2));
  const near = await runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'content-near')) as { overall_status: string; pairwise: Array<{ metric: string; value: number; status: string }> };
  const nearMetric = near.pairwise.find((pair) => pair.metric === 'cross_site_content_overlap');
  const structuralMetrics = ['dom_structural_similarity', 'url_slug_jaccard', 'design_system_uniqueness'] as const;
  const structuralMetricsPass = structuralMetrics.every((metric) => near.pairwise.find((pair) => pair.metric === metric)?.status === 'pass');

  reset();
  writeBaseConfig({ cross_site_content_overlap_threshold: 0.3, sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
  const site3 = makeSite('site-1', { bodyText: 'Roof specialists assess slate condition, chimney seals, drainage routes, and attic ventilation during a complete property survey.' });
  const site4 = makeSite('site-2', { bodyText: 'Homeowners receive practical guidance about weatherproof materials, maintenance schedules, qualified contractors, warranties, and seasonal leak prevention.' });
  await runPerSite(perSiteHandoff('site-1', site3));
  await runPerSite(perSiteHandoff('site-2', site4));
  const distinct = await runNetworkComparison(networkHandoff([join(site3, '08-audit', 'per-site-comparison-payload.json'), join(site4, '08-audit', 'per-site-comparison-payload.json')], 'content-distinct')) as { overall_status: string; pairwise: Array<{ metric: string; value: number }> };
  const distinctMetric = distinct.pairwise.find((pair) => pair.metric === 'cross_site_content_overlap');
  return {
    name: 'content overlap is text-sensitive and retains blocking authority',
    status: near.overall_status === 'blocked'
      && nearMetric?.status === 'fail'
      && structuralMetricsPass
      && nearMetric.value > 0
      && nearMetric.value < 1
      && distinct.overall_status === 'pass'
      && distinctMetric !== undefined
      && nearMetric.value > distinctMetric.value
      ? 'pass'
      : 'fail'
  };
}

async function contentShingleSuppressionCase(): Promise<CaseResult> {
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
  await runPerSite(perSiteHandoff('site-1', site));
  await runPerSite(perSiteHandoff('site-2', peer));
  const payload = readJsonFile<{ content_shingles: Array<{ shingle_hashes: string[] }> }>(join(site, '08-audit', 'per-site-comparison-payload.json'));
  const hashes = payload.content_shingles.flatMap((page) => page.shingle_hashes);
  const comparison = await runNetworkComparison(networkHandoff([
    join(site, '08-audit', 'per-site-comparison-payload.json'),
    join(peer, '08-audit', 'per-site-comparison-payload.json')
  ], 'shared-chrome')) as { overall_status: string };
  return {
    name: 'content shingles suppress shared chrome, preserve page prose, and remain canonical',
    status: comparison.overall_status === 'pass'
      && hashes.length > 0
      && hashes.every((hash) => /^[0-9a-f]{16}$/.test(hash))
      && payload.content_shingles.every((page) => JSON.stringify(page.shingle_hashes) === JSON.stringify([...new Set(page.shingle_hashes)].sort()))
      ? 'pass'
      : 'fail'
  };
}

async function emptyContentOverlapCase(): Promise<CaseResult> {
  reset();
  writeBaseConfig({ cross_site_content_overlap_threshold: 0, sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
  const site1 = makeSite('site-1', { bodyText: 'Tiny text.' });
  const site2 = makeSite('site-2', { bodyText: 'Brief copy.' });
  await runPerSite(perSiteHandoff('site-1', site1));
  await runPerSite(perSiteHandoff('site-2', site2));
  const result = await runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'content-empty')) as { overall_status: string; pairwise: Array<{ metric: string; value: number; status: string }> };
  const metric = result.pairwise.find((pair) => pair.metric === 'cross_site_content_overlap');
  return {
    name: 'empty content overlap is zero and threshold equality passes',
    status: result.overall_status === 'pass' && metric?.value === 0 && metric.status === 'pass' ? 'pass' : 'fail'
  };
}


async function manifestShingleSelectionCase(): Promise<CaseResult> {
  reset();
  writeBaseConfig({ cross_site_content_overlap_threshold: 0.3, sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
  const site1 = makeSite('site-1', { bodyText: 'Careful local roofing teams inspect every flashing joint before winter storms arrive across the valley.' });
  const site2 = makeSite('site-2', { bodyText: 'Homeowners receive practical guidance about weatherproof materials, maintenance schedules, warranties, and seasonal leak prevention.' });
  const identical404 = '<html><head><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"404"}</script></head><body class="bg-surface-base"><main><p class="text-role-body">Page not found. Return to the homepage.</p><a class="text-role-link" href="https://client.example/">Client</a><img src="/logo.jpg"></main></body></html>';
  writeText(join(site1, '07-build', 'dist', '404.html'), identical404);
  writeText(join(site2, '07-build', 'dist', '404.html'), identical404);
  await runPerSite(perSiteHandoff('site-1', site1));
  await runPerSite(perSiteHandoff('site-2', site2));
  const payloadPath1 = join(site1, '08-audit', 'per-site-comparison-payload.json');
  const payloadPath2 = join(site2, '08-audit', 'per-site-comparison-payload.json');
  const payload1 = readJsonFile<{ content_shingles: Array<{ page_slug: string }>; structural_digests: Array<{ page_slug: string }>; url_slugs: string[] }>(payloadPath1);
  const pass = await runNetworkComparison(networkHandoff([payloadPath1, payloadPath2], 'manifest-clean')) as { overall_status: string; pairwise: Array<{ metric: string; status: string }> };

  writeText(join(site2, '07-build', 'dist', 'index.html'), readFileSync(join(site1, '07-build', 'dist', 'index.html'), 'utf8'));
  await runPerSite(perSiteHandoff('site-2', site2));
  const copied = await runNetworkComparison(networkHandoff([payloadPath1, join(site2, '08-audit', 'per-site-comparison-payload.json')], 'manifest-copied')) as { overall_status: string; pairwise: Array<{ metric: string; status: string }> };
  const copiedOverlap = copied.pairwise.find((pair) => pair.metric === 'cross_site_content_overlap');
  return {
    name: 'overlap audit shingles only weave-manifest pages; identical 404s pass, copied editorial fails',
    status: pass.overall_status === 'pass'
      && payload1.content_shingles.every((page) => page.page_slug === 'index')
      && payload1.structural_digests.some((page) => page.page_slug === '404')
      && payload1.url_slugs.includes('404')
      && copied.overall_status === 'blocked'
      && copiedOverlap?.status === 'fail'
      ? 'pass'
      : 'fail'
  };
}

async function run(): Promise<CaseResult[]> {
  const results: CaseResult[] = [validateCrossLeafEnumInventory(), validateSyntheticEnumDiscovery(), validateAuditRuleCoverage(), evaluatorCases(), await deterministicCase(), await canonicalPathFieldCase()];

  results.push({
    name: 'origin normalization helper strips path and preserves ports',
    status: normalizeOrigin('https://client.example/path?x=1') === 'https://client.example'
      && normalizeOrigin('https://client.example:8443/path?x=1') === 'https://client.example:8443'
      && normalizeOrigin('https://blog.client.example/') !== normalizeOrigin('https://client.example/')
      ? 'pass'
      : 'fail'
  });

  results.push(await expectHalt('STALE_PAYLOAD_DETECTED', 'STALE_PAYLOAD_DETECTED', async () => {
    const fixture = await runPassingNetwork();
    writeText(join(fixture.site1, '07-build', 'dist', 'index.html'), '<html><body><main><p>Mutated paragraph after audit.</p><a href="https://client.example/">Client</a></main></body></html>');
    await runNetworkComparison(networkHandoff([fixture.payload1, fixture.payload2], 'stale'));
  }));

  results.push(await contentOverlapSensitivityCase(), await contentShingleSuppressionCase(), await emptyContentOverlapCase(), await manifestShingleSelectionCase());

  results.push(await expectHalt('PAYLOAD_SCHEMA_VERSION_MISMATCH', 'PAYLOAD_SCHEMA_VERSION_MISMATCH', async () => {
    const fixture = await runPassingNetwork();
    const payload = readJsonFile<Record<string, object | string>>(fixture.payload1);
    writeJson(fixture.payload1, { ...payload, _schema_version: '1.0.0' });
    await runNetworkComparison(networkHandoff([fixture.payload1, fixture.payload2], 'old-payload'));
  }));

  results.push({
    name: 'network DOM similarity fails',
    status: await (async () => {
      reset();
      writeBaseConfig({ dom_structural_similarity_threshold: 0 });
      const site1 = makeSite('site-1');
      const site2 = makeSite('site-2');
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      const result = await runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'dom-fail')) as { overall_status: string; failed_pairs: Array<{ metric: string }> };
      return result.overall_status === 'blocked' && result.failed_pairs.some((pair) => pair.metric === 'dom_structural_similarity') ? 'pass' : 'fail';
    })()
  });

  results.push({
    name: 'network URL slug Jaccard fails',
    status: await (async () => {
      reset();
      writeBaseConfig({ url_slug_jaccard_threshold: 0.1 });
      const site1 = makeSite('site-1');
      const site2 = makeSite('site-2');
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      const result = await runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'slug-fail')) as { overall_status: string; failed_pairs: Array<{ metric: string }> };
      return result.overall_status === 'blocked' && result.failed_pairs.some((pair) => pair.metric === 'url_slug_jaccard') ? 'pass' : 'fail';
    })()
  });

  results.push({
    name: 'network design-system uniqueness fails',
    status: await (async () => {
      reset();
      const site1 = makeSite('site-1', { designSystemSlug: 'same-ds' });
      const site2 = makeSite('site-2', { designSystemSlug: 'same-ds', pages: 2 });
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      const result = await runNetworkComparison(networkHandoff([join(site1, '08-audit', 'per-site-comparison-payload.json'), join(site2, '08-audit', 'per-site-comparison-payload.json')], 'design-fail')) as { overall_status: string; failed_pairs: Array<{ metric: string }> };
      return result.overall_status === 'blocked' && result.failed_pairs.some((pair) => pair.metric === 'design_system_uniqueness') ? 'pass' : 'fail';
    })()
  });

  results.push(await expectHalt('THRESHOLDS_NOT_CALIBRATED', 'THRESHOLDS_NOT_CALIBRATED', async () => {
    reset();
    writeBaseConfig({ cross_site_content_overlap_threshold: 'RECOMMENDED_DEFAULT_PENDING_CALIBRATION' });
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  }));

  results.push(await expectHalt('MISSING_INPUTS', 'MISSING_INPUTS', async () => {
    reset();
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { omitImageManifest: true })));
  }));

  results.push({
    name: 'readiness records resolved peer versions and fixture hash',
    status: await (async () => {
      reset();
      const site = makeSite('site-1');
      await runPerSite(perSiteHandoff('site-1', site));
      const readiness = JSON.parse(readFileSync(join(site, '08-audit', 'deploy-readiness.json'), 'utf8')) as {
        _lighthouse_version: string;
        _exiftool_version: string;
      };
      return readiness._lighthouse_version === process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION
        && readiness._exiftool_version === process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION
        ? 'pass'
        : 'fail';
    })()
  });

  results.push(await expectHalt('LIGHTHOUSE_SAMPLE_TOO_SMALL', 'LIGHTHOUSE_SAMPLE_TOO_SMALL', async () => {
    reset();
    writeBaseConfig({ lighthouse_sample_size_per_site: 5 });
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { pages: 8 })));
  }));

  results.push({
    name: 'Lighthouse sample covers page kinds',
    status: await (async () => {
      reset();
      writeBaseConfig({ lighthouse_sample_size_per_site: 3, sentence_length_variance_min: 0.2 });
      const site = makeSite('site-1', {
        pages: 8,
        pageKinds: ['home', 'service', 'service', 'service', 'service', 'article', 'article', 'article']
      });
      await runPerSite(perSiteHandoff('site-1', site, lighthouseRecorded({ performance: 100, seo: 100, accessibility: 100, best_practices: 100 }, ['index', 'page-2', 'page-6'])));
      return 'pass' as const;
    })()
  });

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

  results.push(await (async (): Promise<CaseResult> => {
    const name = 'lighthouse chrome flags disable crash reporter';
    reset();
    const handoff = liveLighthouseHandoff(makeSite('site-1'));
    const env = installLighthouseStub(lighthouseStubReport, 0);
    const status = (await withEnv(env, async () => {
      try {
        await runNamedCheck('check-lighthouse', handoff);
        return { name, status: 'pass' as const };
      } catch {
        return { name, status: 'fail' as const };
      }
    })).status;
    return { name, status: status === 'pass' && readFileSync(env.LIGHTHOUSE_STUB_ARGV, 'utf8').includes('--disable-crash-reporter') ? 'pass' : 'fail' };
  })());

  results.push(await (async (): Promise<CaseResult> => {
    const name = 'lighthouse accepts report json on non-zero exit';
    reset();
    const handoff = liveLighthouseHandoff(makeSite('site-1'));
    return await withEnv(installLighthouseStub(lighthouseStubReport, 1), async () => {
      try {
        await runNamedCheck('check-lighthouse', handoff);
        return { name, status: 'pass' };
      } catch {
        return { name, status: 'fail' };
      }
    });
  })());

  results.push(await (async (): Promise<CaseResult> => {
    const name = 'LIGHTHOUSE_RUN_FAILED';
    reset();
    const handoff = liveLighthouseHandoff(makeSite('site-1'));
    return await withEnv(installLighthouseStub('not json', 1), async () => {
      try {
        return await expectHalt(name, 'LIGHTHOUSE_RUN_FAILED', () => runNamedCheck('check-lighthouse', handoff));
      } catch {
        return { name, status: 'fail' as const };
      }
    });
  })());

  results.push(await expectHalt('CONTRAST_BELOW_AA dark foreground/background desync', 'CONTRAST_BELOW_AA', async () => {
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
    await runPerSite(perSiteHandoff('site-1', site, undefined, recorded));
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

  results.push(await expectHalt('CONTRAST_BACKGROUND_UNRESOLVED unsupported compositing', 'CONTRAST_BACKGROUND_UNRESOLVED', async () => {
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
    await runPerSite(perSiteHandoff('site-1', site, undefined, recorded));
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

  results.push(await expectHalt('unsampled page role rejects a 1:1 token pair', 'CONTRAST_BACKGROUND_UNRESOLVED', async () => {
    reset();
    writeBaseConfig({ lighthouse_sample_size_per_site: 1, sentence_length_variance_min: 0, sentence_length_variance_max: 100 });
    const site = makeSite('site-1', { pages: 2, pageKinds: ['home', 'home'] });
    writeText(join(site, '07-build', 'dist', 'page-2', 'index.html'), '<html><body class="bg-surface-base"><p class="text-role-muted">Unsampled unreadable text</p><a class="text-role-link" href="https://client.example/">Client</a></body></html>');
    const tokenPath = join(site, '05-design-system', 'tokens.yaml');
    writeText(tokenPath, readFileSync(tokenPath, 'utf8').replace('muted: "#444444"', 'muted: "#ffffff"'));
    const lighthouse = lighthouseRecorded({ performance: 100, seo: 100, accessibility: 100, best_practices: 100 }, ['index']);
    const contrast = contrastRecorded({ pages: [{ path: 'index', scheme: 'light', records: passingEvidence() }] });
    await runPerSite(perSiteHandoff('site-1', site, lighthouse, contrast));
  }));

  results.push({
    name: 'contrast light-only performs one light pass',
    status: await (async () => {
      reset();
      const site = makeSite('site-1', { themeMode: 'light' });
      const readiness = await runPerSite(perSiteHandoff('site-1', site)) as { checks: Array<{ id: string; details: string }> };
      const details = JSON.parse(readiness.checks.find((check) => check.id === 'check-rendered-contrast')?.details || '{}') as { pages?: number };
      return details.pages === 1 ? 'pass' : 'fail';
    })()
  });

  results.push({
    name: 'contrast light-only ignores dark-media text outside CSS',
    status: await (async () => {
      reset();
      const site = makeSite('site-1', { themeMode: 'light', bodyText: 'The phrase prefers-color-scheme: dark is prose, not CSS.' });
      await runPerSite(perSiteHandoff('site-1', site));
      return 'pass' as const;
    })()
  });

  results.push({
    name: 'contrast dark-only performs one dark base pass',
    status: await (async () => {
      reset();
      const site = makeSite('site-1', { themeMode: 'dark' });
      const readiness = await runPerSite(perSiteHandoff('site-1', site)) as { checks: Array<{ id: string; details: string }> };
      const details = JSON.parse(readiness.checks.find((check) => check.id === 'check-rendered-contrast')?.details || '{}') as { pages?: number };
      return details.pages === 1 ? 'pass' : 'fail';
    })()
  });

  results.push(await expectHalt('dark-only output rejects duplicate dark media pass', 'CONTRAST_DARK_SCHEME_INVALID', async () => {
    reset();
    const site = makeSite('site-1', { themeMode: 'dark', forceDarkMedia: true });
    await runPerSite(perSiteHandoff('site-1', site));
  }));

  results.push({
    name: 'contrast both performs light and forced-dark passes',
    status: await (async () => {
      reset();
      const site = makeSite('site-1', { themeMode: 'both' });
      const readiness = await runPerSite(perSiteHandoff('site-1', site)) as { checks: Array<{ id: string; details: string }> };
      const details = JSON.parse(readiness.checks.find((check) => check.id === 'check-rendered-contrast')?.details || '{}') as { pages?: number };
      return details.pages === 2 ? 'pass' : 'fail';
    })()
  });

  results.push(await expectHalt('malformed dark token structure', 'CONTRAST_BACKGROUND_UNRESOLVED', async () => {
    reset();
    const site = makeSite('site-1', { themeMode: 'both', malformedDarkTokens: true });
    await runPerSite(perSiteHandoff('site-1', site));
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

  results.push(await withEnv({ AUDIT_SATELLITE_BROWSER_CORE_CONNECTION: 'lost' }, () => expectHalt('BROWSER_CORE_CONNECTION_LOST', 'BROWSER_CORE_CONNECTION_LOST', async () => {
    reset();
    preflight(perSiteHandoff('site-1', makeSite('site-1')));
  })));

  results.push(await clientLinkPassCase());
  results.push(await clientLinkFailureCase('one-missing'));
  results.push(await clientLinkFailureCase('all-missing'));
  results.push(await clientLinkFailureCase('missing-page'));
  results.push(await clientLinkFailureCase('wrong-page'));
  results.push(await clientLinkFailureCase('wrong-position'));
  results.push(await clientLinkFailureCase('raw-markdown'));
  results.push(await clientLinkFailureCase('url-mismatch'));

  results.push(await expectHalt('DILUTOR_LIVENESS_FAILED', 'DILUTOR_LIVENESS_FAILED', async () => {
    reset();
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { deadDilutor: true })));
  }));

  results.push(await expectHalt('LLM_TIC_DETECTED', 'LLM_TIC_DETECTED', async () => {
    reset();
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { llmTic: true })));
  }));

  results.push(await expectHalt('SENTENCE_LENGTH_VARIANCE', 'LLM_TIC_DETECTED', async () => {
    reset();
    writeBaseConfig({ sentence_length_variance_min: 0.9 });
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { bodyText: 'One two three. Four five six.' })));
  }));

  results.push(await expectHalt('IMAGE_SLOT_MISSING', 'IMAGE_SLOT_MISSING', async () => {
    reset();
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { missingImageSlot: true })));
  }));

  results.push(await expectHalt('IMAGE_EXIF_NOT_STRIPPED', 'IMAGE_EXIF_NOT_STRIPPED', async () => {
    reset();
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { exifLeak: true })));
  }));

  results.push(await expectHalt('GENERATOR_METADATA_FOUND', 'GENERATOR_METADATA_FOUND', async () => {
    reset();
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { generatorMetadata: true })));
  }));

  results.push(await expectHalt('JSON_LD_PARSE_FAILED', 'JSON_LD_PARSE_FAILED', async () => {
    reset();
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { invalidSchema: true })));
  }));

  results.push({
    name: 'local QA network checks pass',
    status: await (async () => {
      await runLocalQaNetwork();
      return 'pass' as const;
    })()
  });

  results.push(await expectHalt('QA_CTA_DENSITY_OUT_OF_BAND', 'QA_CTA_DENSITY_OUT_OF_BAND', async () => {
    await runLocalQaNetwork({ qaCtas: [true, true, false] });
  }));

  results.push(await expectHalt('QA_BODY_LINK_PLAN_VIOLATION', 'QA_BODY_LINK_PLAN_VIOLATION', async () => {
    await runLocalQaNetwork({ falseMarkedBody: true });
  }));

  results.push(await expectHalt('ANSWER_AUTHOR_SHAPE_INCONSISTENT', 'ANSWER_AUTHOR_SHAPE_INCONSISTENT', async () => {
    await runLocalQaNetwork({ authorType: 'Organization' });
  }));

  results.push(await expectHalt('local QA Question/Answer placement rule', 'ENTITY_PLACEMENT_VIOLATION', async () => {
    await runLocalQaNetwork({ topicQuestion: true });
  }));

  results.push(await expectHalt('local QA missing Answer min field', 'MIN_FIELD_VIOLATION', async () => {
    await runLocalQaNetwork({ missingAnswer: true });
  }));

  results.push(await expectHalt('CLIENT_ORIGIN_VIOLATION', 'CLIENT_ORIGIN_VIOLATION', async () => {
    await runLocalQaNetwork({ authorUrl: 'https://blog.client.example/' });
  }));

  results.push(await expectHalt('DILUTOR_LEDGER_MISSING', 'DILUTOR_LEDGER_MISSING', async () => {
    await runLocalQaNetwork({ manifestDilutorUrl: 'https://other-dilutor.example/' });
  }));

  results.push(await expectHalt('SITEMAP_OR_ROBOTS_INVALID', 'SITEMAP_OR_ROBOTS_INVALID', async () => {
    reset();
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { invalidSitemap: true })));
  }));

  results.push({
    name: 'INSUFFICIENT_SITES',
    status: await (async () => {
      reset();
      const site = makeSite('site-1');
      await runPerSite(perSiteHandoff('site-1', site));
      const result = await runNetworkComparison(networkHandoff([join(site, '08-audit', 'per-site-comparison-payload.json')], 'one-site')) as { overall_status: string; halt_code: string };
      return result.overall_status === 'skipped' && result.halt_code === 'INSUFFICIENT_SITES' ? 'pass' : 'fail';
    })()
  });

  results.push(await expectHalt('WEAVE_MANIFEST_MISSING', 'WEAVE_MANIFEST_MISSING', async () => {
    reset();
    const site = makeSite('site-1');
    rmSync(join(site, '04-content', 'weave-manifest.json'));
    await runPerSite(perSiteHandoff('site-1', site));
  }));

  results.push(await expectHalt('POST_AUDIT_VALIDATION_FAILED', 'POST_AUDIT_VALIDATION_FAILED', async () => {
    reset();
    const site = makeSite('site-1');
    const handoff = perSiteHandoff('site-1', site);
    await runPerSite(handoff);
    writeJson(join(site, '08-audit', 'deploy-readiness.json'), {});
    postAudit(handoff);
  }));

  // C18/D10: renderer contract end to end: 0.4.0 ledger, build record required,
  // payload 3.0.0 with build_record_hash, tokens-<hash> slug, identity binding pass.
  results.push({
    name: 'renderer contract payload and identity binding',
    status: await (async () => {
      reset();
      writeLedger('0.4.0');
      writeBaseConfig({
        geography: { region: 'AZ', country: 'US' },
        sites: [
          { site_id: 'site-1', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ', entity_intake: { streetAddress: '4411 E Speedway Blvd', addressLocality: 'Tucson', addressRegion: 'AZ', addressCountry: 'US', postalCode: '85712', telephone: '+15205550117', relationship_to_client: 'authorized_partner' } },
          { site_id: 'site-2', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ' }
        ]
      });
      const site1 = makeSite('site-1', { renderer: true });
      const site2 = makeSite('site-2', { renderer: true, pages: 2 });
      await runPerSite(perSiteHandoff('site-1', site1));
      await runPerSite(perSiteHandoff('site-2', site2));
      const payload = readJsonFile<Payload>(join(site1, '08-audit', 'per-site-comparison-payload.json'));
      const record = readJsonFile<{ input_hashes: { tokens: string } }>(join(site1, '07-build', 'build-record.json'));
      const recordHash = sha256(readFileSync(join(site1, '07-build', 'build-record.json'), 'utf8'));
      const comparison = await runNetworkComparison(networkHandoff([
        join(site1, '08-audit', 'per-site-comparison-payload.json'),
        join(site2, '08-audit', 'per-site-comparison-payload.json')
      ], 'renderer-pass')) as { overall_status: string };
      return payload._schema_version === '3.0.0'
        && payload.source_artifact_hashes.build_record_hash === recordHash
        && payload.source_artifact_hashes.anonymizer_summary_hash === undefined
        && payload.design_system_slug === 'tokens-' + record.input_hashes.tokens.slice(0, 12)
        && comparison.overall_status === 'pass' ? 'pass' : 'fail';
    })()
  });

  results.push(await expectHalt('IDENTITY_BINDING_MISMATCH', 'IDENTITY_BINDING_MISMATCH', async () => {
    reset();
    writeLedger('0.4.0');
    writeBaseConfig({
      geography: { region: 'AZ', country: 'US' },
      sites: [{ site_id: 'site-1', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ' }]
    });
    await runPerSite(perSiteHandoff('site-1', makeSite('site-1', { renderer: true, tamperBindingHash: true })));
  }));

  results.push(await expectHalt('MISSING_INPUTS renderer build record', 'MISSING_INPUTS', async () => {
    reset();
    writeLedger('0.4.0');
    writeBaseConfig({
      geography: { region: 'AZ', country: 'US' },
      sites: [{ site_id: 'site-1', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ' }]
    });
    const site = makeSite('site-1', { renderer: true });
    writeJson(join(site, '07-build', 'anonymizer-summary.json'), { status: 'already_anonymized' });
    rmSync(join(site, '07-build', 'build-record.json'));
    await runPerSite(perSiteHandoff('site-1', site));
  }));

  results.push(await expectHalt('MISSING_INPUTS legacy anonymizer summary', 'MISSING_INPUTS', async () => {
    reset();
    const site = makeSite('site-1');
    rmSync(join(site, '07-build', 'anonymizer-summary.json'));
    await runPerSite(perSiteHandoff('site-1', site));
  }));

  // checkSatellitePairs: a weak border.default passes surface contrast (>=4.5+0.5
  // token gate) but fails the pair table (>=3+0.5); the renderer contract must
  // surface the pair finding while the legacy contract does not check it.
  results.push({
    name: 'renderer border.default pair finding',
    status: await (async () => {
      reset();
      writeLedger('0.4.0');
      writeBaseConfig({
        geography: { region: 'AZ', country: 'US' },
        sites: [{ site_id: 'site-1', site_type: 'partner_business', target_city: 'Tucson', region: 'AZ' }]
      });
      const site = makeSite('site-1', { renderer: true, weakBorder: true });
      try {
        await runPerSite(perSiteHandoff('site-1', site));
        return 'fail' as const;
      } catch (error) {
        if (!(error instanceof CheckResultHalt) || error.code !== 'CONTRAST_BELOW_AA') return 'fail' as const;
        const findings = (JSON.parse(error.checkResult.details) as { findings: Array<{ excerpt: string }> }).findings;
        return findings.some((finding) => finding.excerpt.includes('border.default')) ? 'pass' as const : 'fail' as const;
      }
    })()
  });

  // Legacy must ignore the satellite pair table entirely.
  results.push({
    name: 'legacy tokens skip the satellite pair table',
    status: await (async () => {
      reset();
      const site = makeSite('site-1', { weakBorder: true });
      await runPerSite(perSiteHandoff('site-1', site));
      return 'pass' as const;
    })().then(() => 'pass' as const, () => 'fail' as const)
  });

  // C21 / #59: legacy tokens ship surface.tint; the legacy parser tolerates the
  // extra fill-only key while the strict parser halts; the real anonymizer
  // pipeline repairs bg-surface-tint onto a legal carrier role in dist, and the
  // site passes end to end.
  results.push({
    name: '#59 legacy surface.tint end to end',
    status: await (async () => {
      reset();
      const site = makeSite('site-1', { legacyTint: true });
      const tokenPath = join(site, '05-design-system', 'tokens.yaml');
      const parsed = loadYaml(readFileSync(tokenPath, 'utf8')) as Parameters<typeof parseContrastTokens>[0];
      try {
        parseContrastTokens(parsed);
        return 'fail' as const;
      } catch {
        // strict parser must refuse the extra surface key
      }
      try {
        parseLegacyContrastTokens(parsed);
      } catch {
        return 'fail' as const;
      }
      if (JSON.stringify(repairLegacyCarrierClasses(['bg-surface-tint', 'bg-surface-base'])) !== JSON.stringify(['bg-surface-base'])) return 'fail' as const;
      const dist = join(site, '07-build', 'dist');
      if (!readFileSync(join(dist, 'index.html'), 'utf8').includes('bg-surface-tint')) return 'fail' as const;
      // the real legacy build path: the astro asset dir must exist even when the
      // build inlined every stylesheet
      mkdirSync(join(dist, '_astro'), { recursive: true });
      const pipeline = await runPipelineFromParts(dist, 'seed-site-1', anonymizerConfigFor(), 'site-1');
      if (pipeline.status !== 'ok') return 'fail' as const;
      const shipped = readFileSync(join(dist, 'index.html'), 'utf8');
      const surfaceClasses = [...shipped.matchAll(/class="([^"]*)"/g)]
        .flatMap((match) => (match[1] ?? '').split(/\s+/))
        .filter((token) => token.startsWith('bg-surface-'));
      if (shipped.includes('bg-surface-tint')) return 'fail' as const;
      if (!surfaceClasses.every((token) => /^bg-surface-(base|card|elevated)$/.test(token))) return 'fail' as const;
      await runPerSite(perSiteHandoff('site-1', site));
      return 'pass' as const;
    })().then((result) => result, () => 'fail' as const)
  });

  results.push({
    name: 'audit source serves pages over http, no file urls',
    status: readFileSync(join('.', '.claude', 'skills', 'test-audit-satellite-network', 'scripts', 'audit-core.ts'), 'utf8').includes('file://') ? 'fail' : 'pass'
  });

  return results;
}

const results = await run();
const failed = results.filter((result) => result.status === 'fail');
for (const result of results) {
  console.log(`${result.status.toUpperCase()} ${result.name}`);
}
if (failed.length > 0) {
  throw new Error(`fixture failures: ${failed.map((result) => result.name).join(', ')}`);
}
