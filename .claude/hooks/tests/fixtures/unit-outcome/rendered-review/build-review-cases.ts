#!/usr/bin/env bun
/**
 * build-review-cases.ts — deterministic builder for the rendered-review
 * spine cases (review-profile-teeth).
 *
 *   bun .claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts [--case distinct-15]
 *
 * Builds one 15-site satellite network per case inside a scratch repo root,
 * through the same code the spine exercises: seeded sitemap/persona/schema/
 * content inputs, deterministic variant assignments (font-sharing profiles
 * unique profiles otherwise), the frozen renderer
 * bundle per site, real favicon commits, real build records, real per-site
 * audits (recorded lighthouse/contrast outputs committed beside this script),
 * and real captures through managed Chromium. Case dirs under
 * <this dir>/<name>/case/ carry only what the seeder copies.
 *
 * Determinism: all timestamps pinned (FROZEN), recorded audit outputs and
 * dilutor liveness stubbed through the same seams run-fixtures uses, and
 * captured request_hosts normalized (the only nondeterministic measured
 * field — it embeds the capture server's ephemeral port).
 */

import {
  cpSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { caseNavLabels, NAV_WRAP_CTA, NAV_WRAP_LABELS } from './case-nav-labels';

// One seeded content page: pagesFor authors these, the sitemap/link-plan/
// manifest writers consume the same fields.
interface SeedPage {
  slug: string;
  url: string;
  title: string;
  kind: string;
  parent: string | null;
  depth: number;
  noindex?: boolean;
}

// 08-review/capture/manifest.json fields the prior-review seed reads.
interface CaptureManifest {
  dist_tree_hash: string;
  pages: { url_path: string; captures: { width: number; state: string }[] }[];
}

// Field normalizeCaptures rewrites in a measured capture json (the ephemeral
// capture-server port is the one nondeterministic value).
interface MeasuredJsonFile {
  request_hosts?: unknown[];
}

// The pass gate's read of a measured capture. Default captures carry no
// state and the page-measure fields; each state capture names its state and
// keeps the state payload under the hyphenless field name.
type PassGateCapture =
  | {
      state?: undefined;
      failed_requests: string[];
      overflow_x_px: number;
      console_errors: string[];
    }
  | {
      state: 'menu-open';
      failed_requests: string[];
      menu_open: {
        open: boolean;
        controls: number;
        last_link_visible: boolean;
        closes: { tap: { closed: boolean; focus_on_toggle: boolean } };
        js_off: { opens: boolean; closes: boolean };
      };
    }
  | {
      state: 'header';
      width: number;
      failed_requests: string[];
      header_fit: {
        form?: string;
        wrapped?: boolean;
        broken_labels?: number;
        overflow_px?: number;
        brand_clipped?: boolean;
        overflow_x_px?: number;
        toggle_visible?: boolean;
        label_lines: { text: string; lines: number }[];
      };
    }
  | {
      state: 'scrolled' | 'anchor' | 'nav-groups';
      failed_requests: string[];
      [key: string]: unknown;
    };

const FIXTURE_ROOT = dirname(fileURLToPath(import.meta.url));
const REPO = join(FIXTURE_ROOT, '..', '..', '..', '..', '..', '..');
const SCRATCH = mkdtempSync(join(tmpdir(), 'u6-review-cases-'));
const NETWORK_ID = 'u6-review-net-2026-07';
const REVIEWED = 'site-1';
const FROZEN = '2026-07-20T00:00:00.000Z';
const SITE_IDS = [...Array(15)].map((_, i) => 'site-' + (i + 1));

process.env.CLAUDE_PROJECT_DIR = SCRATCH;
process.env.TAMDOMA_TEST_SPEC_ROOT = join(SCRATCH, '.spec');
process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = '12.4.0';
process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = '13.10';
// Recorded audit evidence is staged per site (audit_evidence_dir), not via
// the global envs: page slugs differ across sites, so no single file fits.
delete process.env.CHROME_PATH;
delete process.env.CDP_BROWSER_BINARY;
delete process.env.SATELLITE_REVIEW_CAPTURE_STUB;

const { resetRepoRootCache } = await import(REPO + '/.claude/skills/_shared/libraries/repo-paths/index.ts');
resetRepoRootCache();
const { setTestSpecRoot } = await import(REPO + '/.claude/hooks/infrastructure/paths.ts');
setTestSpecRoot(join(SCRATCH, '.spec'));
const { ensureDilutorLivenessStub } = await import(REPO + '/.claude/skills/test-audit-satellite-network/test/dilutor-liveness-stub.ts');
ensureDilutorLivenessStub();

const { siteArtifactRoot, networkControlRoot } = await import(REPO + '/.claude/workspaces/seo/satellite-network/lib/network-paths.ts');
const { renderSites } = await import(REPO + '/.claude/skills/dev-render-satellite/scripts/render-sites.ts');
const { captureSite } = await import(REPO + '/.claude/skills/_shared/libraries/satellite-site-capture.ts');
const { launchIsolatedBrowser, closeBrowser } = await import(REPO + '/.claude/skills/_shared/libraries/page-measure.mjs');
const { sha256, stableJsonForHash } = await import(REPO + '/.claude/hooks/infrastructure/hash-canonical.ts');
const { identityBindingHash } = await import(REPO + '/.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts');
const { effectiveSiteGeography } = await import(REPO + '/.claude/workspaces/seo/satellite-network/lib/pool-paths.ts');
const { siteSeed } = await import(REPO + '/.claude/skills/arch-plan-satellite-network/scripts/init.ts');

const shaFile = (p: string): string => sha256(readFileSync(p));
const writeJson = (p: string, o: unknown): void => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify(o, null, 2) + '\n'); };
const writeText = (p: string, s: string): void => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s); };

const CITIES = ['Tucson', 'Mesa', 'Chandler', 'Gilbert', 'Tempe', 'Peoria', 'Surprise', 'Goodyear', 'Avondale', 'Flagstaff', 'Prescott', 'Yuma', 'Casa Grande', 'Maricopa', 'Sierra Vista'];
// 16-hex persona ids pinned to light theme (sha256('u6-persona-<i>-<salt>'));
// the pair gets two distinct ids (same persona => same design-system slug).
const PERSONA_IDS = ['39fae990ec514ece', 'bb9817a8af0a5ece', '7c1fa116f10e2486', 'c9132593f6f79e0c', 'd6ae3f100bfd45f6', '6c0ac16f0586e2dd', '7dcba99f3c3e67f4', 'e243de7cd00accdd', 'c717fd7f8dadaca6', 'f3e305963aad8045', '43cb6a0d539a0e5a', '954c29f4498031ed', '745a53da50843460', '2ced518963529423', '6cde5f4c50cd2dcf'];
const BIZ_NAMES = ['Verde', 'Ocotillo', 'Agave', 'Saguaro', 'Cholla', 'Prickly', 'Bighorn', 'Coyote', 'Ironwood', 'Juniper', 'Mesquite', 'Palo Verde', 'Rimrock', 'Sonoran', 'Thunderbird'];
const bizFor = (caseKind: string, i: number): string => 'Mesa ' + BIZ_NAMES[i - 1] + ' Plumbing';
const personaIdFor = (caseKind: string, i: number): string => PERSONA_IDS[i - 1];

const PROFILES = ['prof-serif-led', 'prof-editorial', 'prof-bookish', 'prof-gazette', 'prof-poster', 'prof-worksans', 'prof-softline', 'prof-display-slab', 'prof-quiet-sans', 'prof-ledger', 'prof-antique', 'prof-modern', 'prof-readwell', 'prof-utility', 'prof-warm'];
const profileFor = (caseKind: string, i: number): string => PROFILES[i - 1];

const HEADERS = ['brand-left', 'brand-center', 'nav-minimal', 'brand-right'];
const HEROS = ['hero-lede', 'hero-split', 'hero-plain', 'hero-band'];
const HIERS = ['standard', 'deep-nav'];
const COLS = ['single', 'two-col', 'two-col-left', 'cards'];
const FOOTS = ['single-line', 'grid', 'centered', 'cta'];
const slotsFor = (caseKind: string, i: number): { header_nav: string; hero: string; hierarchy: string; columns: string; footer: string } => {
  const k = (i - 1) % 16;
  return { header_nav: HEADERS[k % 4], hero: HEROS[k % 4], hierarchy: HIERS[Math.floor(k / 4) % 2], columns: COLS[Math.floor(k / 8) % 4], footer: FOOTS[Math.floor(k / 2) % 4] };
};

const domainFor = (i: number): string => 'site-' + i + '-' + (i - 1) + '.spine.test';

// Page sets share page_kinds across all 15 sites but differ in
// slug/url_path: pairwise
// url-slug jaccard must stay under the 0.8 threshold, so section stems carry
// the site's city token.
const stemFor = (i: number): string => CITIES[i - 1].toLowerCase().replaceAll(' ', '-') + '-s' + i;
const pagesFor = (i: number): SeedPage[] => {
  const stem = stemFor(i);
  return [
    { slug: 'index', url: '/', title: 'Plumbers', kind: 'home', parent: null, depth: 0 },
    { slug: stem + '-jobs', url: '/' + stem + '-jobs', title: 'Plumbing Services', kind: 'service', parent: '/', depth: 1 },
    { slug: stem + '-jobs/drain-clear', url: '/' + stem + '-jobs/drain-clear', title: 'Drain Clearing', kind: 'service', parent: '/' + stem + '-jobs', depth: 2 },
    { slug: stem + '-areas', url: '/' + stem + '-areas', title: 'Service Areas', kind: 'geo_cluster', parent: '/', depth: 1 },
    { slug: stem + '-areas/downtown', url: '/' + stem + '-areas/downtown', title: 'Downtown Area', kind: 'service_city', parent: '/' + stem + '-areas', depth: 2 },
    { slug: stem + '-about', url: '/' + stem + '-about', title: 'About Us', kind: 'about', parent: '/', depth: 1 },
    { slug: 'contact', url: '/contact', title: 'Contact', kind: 'contact', parent: '/', depth: 1 },
    { slug: 'contact/thank-you', url: '/contact/thank-you', title: 'Thank You', kind: 'thank_you', parent: '/contact', depth: 2, noindex: true },
  ];
};
const mdFile = (slug: string): string => slug.replaceAll('/', '-') + '.md';

// Body/chrome prose must keep every rendered 5-word span site-unique
// (pairwise content-overlap hashes 5-gram shingles). Each sentence is built
// from six 15-word vocab lists; site i draws row i (plus a shift per slot),
// so no two sites share a word at any position.
const L1 = ['books', 'crews', 'vans', 'techs', 'teams', 'plumbers', 'dispatch', 'routes', 'jobs', 'calls', 'visits', 'shifts', 'crews', 'staff', 'field'];
const L2 = ['scheduled', 'stocked', 'licensed', 'itemized', 'prompt', 'written', 'insured', 'careful', 'seasoned', 'local', 'weekly', 'same-day', 'trained', 'vetted', 'steady'];
const L3 = ['repairs', 'quotes', 'drains', 'lines', 'fixtures', 'valves', 'heaters', 'leaks', 'meters', 'sewers', 'taps', 'toilets', 'backflows', 'filters', 'pumps'];
const L4 = ['priced', 'logged', 'tested', 'warranted', 'documented', 'photographed', 'verified', 'scheduled', 'quoted', 'confirmed', 'filed', 'sealed', 'covered', 'insured', 'backed'];
const L5 = ['before', 'while', 'after', 'during', 'ahead', 'inside', 'across', 'around', 'beyond', 'within', 'between', 'behind', 'beneath', 'beside', 'through'];
const L6 = ['work starts', 'crews arrive', 'the visit ends', 'the quote lands', 'the truck leaves', 'the job file closes', 'the invoice posts', 'the line holds', 'the valve seats', 'the drain runs', 'the meter reads', 'the call is logged', 'the shift ends', 'the route clears', 'the fixture sets'];
const LI = ['preferred', 'trusted', 'recommended', 'chosen', 'leading', 'premier', 'reliable', 'certified', 'esteemed', 'notable', 'top-rated', 'well-known', 'veteran', 'seasoned', 'established'];
const draw = (list: string[], i: number, shift: number): string => list[(i - 1 + shift) % 15];
const sentenceFor = (i: number, shift: number, biz: string, city: string): string =>
  biz + ' ' + draw(L1, i, shift) + ' ' + draw(L2, i, shift) + ' ' + city + ' ' +
  draw(L3, i, shift) + ' ' + draw(L4, i, shift) + ' ' + draw(L5, i, shift) + ' ' + draw(L6, i, shift) + '.';
// No headings: an h2 id would add an anchor capture, and the fragment
// scroll lands sub-pixel differently across runs (flaky byte output). The
// capture spec still covers default/scrolled/menu-open/header states.
const bodyFor = (i: number, biz: string, city: string, page: SeedPage): string =>
  sentenceFor(i, page.depth * 2 + 0, biz, city) + '\n\n' +
  sentenceFor(i, page.depth * 2 + 1, biz, city) + '\n\n' +
  sentenceFor(i, page.depth * 3 + 2, biz, city) + '\n\n' +
  sentenceFor(i, page.depth * 5 + 3, biz, city);
const footerLineFor = (i: number, biz: string, city: string): string =>
  biz + ' ' + draw(L1, i, 4) + ' ' + draw(L2, i, 4) + ' ' + city + ' ' + draw(L3, i, 4) + ' ' + draw(L4, i, 4) + ' ' + draw(L5, i, 4) + ' ' + draw(L6, i, 4) + '.';
const notFoundBodyFor = (i: number, biz: string, city: string): string =>
  'This ' + biz + ' ' + draw(L1, i, 7) + ' page ' + draw(L2, i, 7) + ' ' + draw(L3, i, 7) + ' ' + draw(L4, i, 7) + ' ' + draw(L5, i, 7) + ' ' + city + '.';
const anchorTextFor = (i: number, biz: string): string => 'the ' + biz + ' ' + draw(LI, i, 0) + ' plumbing partner';

const personaFor = (caseKind: string, i: number, biz: string, city: string) => ({
  _schema_version: '1.1.0',
  persona_id: personaIdFor(caseKind, i),
  business_name: biz,
  brand_archetype: 'family_owned',
  temperament: 'neutral',
  tone_of_voice: 'Plain, practical and courteous; every claim tied to a real ' + city + ' service detail.',
  writing_instructions: 'Write short declarative sentences about ' + city + ' plumbing work. Lead with the job detail, keep quotes itemized, avoid adjectives stacked two deep, and end each section with a concrete next step.',
  voice_seed: {
    sentence_length_band: { min: 8, max: 22, target_mean: 14, target_variance: 5 },
    formality: 2,
    signature_transitions: ['So', 'That', 'Then', 'Next', 'After that', 'For now'],
    banned_transitions: ['Moreover', 'Furthermore', 'In conclusion', 'It is worth noting', 'Notably'],
    sensory_preference: 'mixed',
    clause_depth_target: 2,
  },
  editorial_identity: {
    identity_id: 'ed-0' + (i % 10),
    site_reason: biz + ' documents licensed plumbing work across ' + city + ' for homeowners comparing providers.',
    topic_focus: city + ' residential plumbing services, pricing and scheduling.',
    research_method: 'Job logs, written estimates and dispatch notes from ' + city + ' crews.',
    voice: 'Direct service notes from ' + city,
  },
});

const sitemapFor = (i: number, biz: string, city: string, pages: SeedPage[]) => ({
  _schema_version: '1.0.0',
  site_id: 'site-' + i,
  generated_at: FROZEN,
  site_type: 'partner_business',
  site_url: 'https://' + domainFor(i),
  geography: { city, region: 'AZ', country: 'US' },
  seed: 'site-' + i,
  favicon: { letter: biz[0], mark_index: i },
  pages: pages.map((p) => ({
    slug: p.slug,
    url_path: p.url,
    display_title: p.title,
    page_kind: p.kind,
    parent_url_path: p.parent,
    depth: p.depth,
    ...(p.noindex ? { noindex: true } : {}),
  })),
  internal_link_count: 0,
  client_link_count: 0,
  dilutor_link_count: 0,
  external_source_count: 0,
});

// Label fields may not repeat across a network's sites at any word count
// (short-label-variety), so the seeded chrome varies each label while keeping
// it destination-true; prose fields keep the four-word floor and the shared
// short strings stay exempt.
const chromeFor = (i: number, siteId: string, biz: string, city: string) => {
  const stem = stemFor(i);
  return {
    _schema_version: '1.0.0',
    site_id: siteId,
    nav_labels: caseNavLabels(i, stem),
    menu_label: 'Menu',
    strapline: biz + ' - ' + city,
    not_found: {
      heading: 'Page not found',
      body: notFoundBodyFor(i, biz, city),
      return_link: 'Back to ' + biz + ' home',
    },
    footer_line: footerLineFor(i, biz, city),
  };
};

const linkPlanFor = (i: number, siteId: string, biz: string, pages: SeedPage[]) => ({
  _schema_version: '1.0.0',
  network_id: NETWORK_ID,
  site_id: siteId,
  client_url: 'https://cottonwood-plumbing.example/',
  site_placement: 'footer',
  pages: pages.map((p) => ({
    slug: p.slug,
    page_kind: p.kind,
    client_link: {
      url: 'https://cottonwood-plumbing.example/',
      anchor_text: anchorTextFor(i, biz),
      position: 'footer',
      anchor_type: 'branded',
    },
    cross_links: [],
  })),
});

const metaFor = (i: number, biz: string, city: string, p: SeedPage): string => biz + ' ' + draw(L1, i, 9) + ' ' + draw(L3, i, 9) + ' ' + city + ' ' + draw(L4, i, 9) + ' ' + draw(L5, i, 9) + ' ' + draw(L6, i, 9) + '.';

const pageMd = (i: number, siteId: string, biz: string, city: string, p: SeedPage, body: string): string => [
  '---',
  '_schema_version: "2.0.0"',
  'slug: ' + p.slug,
  'url_path: "' + p.url + '"',
  'title: ' + JSON.stringify(p.title),
  'meta_description: ' + JSON.stringify(metaFor(i, biz, city, p)),
  'kind: ' + p.kind,
  'page_kind: ' + p.kind,
  'parent_url_path: ' + (p.parent === null ? 'null' : JSON.stringify(p.parent)),
  '_weave_run_id: u6-weave-run',
  '_weaver_seed: ' + siteId + '-' + p.slug,
  '---',
  body,
  '',
].join('\n');

function configFor() {
  return {
    _schema_version: '0.6.0',
    network_id: NETWORK_ID,
    package: { size: 15, tier: 'standard' },
    client: {
      name: 'Cottonwood Plumbing & Drain',
      industry: 'plumbing',
      source: 'manual',
      primary_site: 'https://cottonwood-plumbing.example/',
      target_offer: 'Residential plumbing repair and drain service',
      expert_name: 'Marta Ruiz',
      expert_title: 'Master Plumber and Diagnostics Lead',
    },
    geography: { country: 'US', region: 'AZ', city: 'Tucson', service_area: CITIES },
    strategy: {
      network_theme: 'Arizona plumbing guidance and provider discovery',
      site_type_distribution: { partner_business: 15, info_or_blog: 0, review_or_comparison: 0, local_qa: 0 },
      authority_linking: 'client_only',
      approval_mode: 'network',
      audit_evidence_ttl_days: 14,
    },
    anchor_distribution: { branded: 0.6, partial_match: 0.25, naked: 0.1, exact_match: 0.05 },
    cross_link_mode: 'off',
    body_link_target_unsatisfied_policy: 'halt',
    dilutor_count_range: { min: 1, max: 1 },
    weaver_reroll_ceiling_per_run: 100,
    prose_generation_temperature: 0,
    dilutor_placeholder_token: '[[DILUTOR_PLACEHOLDER_<N>]]',
    body_link_anchor_probe_enabled: true,
    network_dilutor_ledger_path: '.spec/workspaces/seo/satellite-network/' + NETWORK_ID + '/ledger.json',
    drip_cadence: {
      quarter_length_days: 90,
      new_article_count_per_quarter: [4, 8],
      refresh_cap_per_page_days: 30,
      internal_link_count_per_quarter: [10, 30],
      internal_link_recency_window_days: 180,
      outbound_authority_count_per_quarter: [4, 10],
      dilutor_refresh_quarter_days: 90,
      banned_outbound_domains: ['banned.example'],
    },
    weaver_voice_seed_shape_version: '1.0.0',
    niche_stopwords_override: [],
    exact_match_anchor_pool: ['plumber tucson'],
    infrastructure: { registrar: 'cloudflare', hosting: 'cloudflare_workers', rotation_strategy: 'balanced' },
    content: { language: 'en', tone: 'local_service', pages_per_site: 9, rewrite_policy: 'unique' },
    images: { strategy: 'generated', folder_mode: 'per_page', alt_text_policy: 'local_relevant' },
    indexing: { provider: 'indexnow', submission_mode: 'after_live' },
    deployment: { strategy: 'cloudflare_workers', hosting_provider: 'cloudflare_workers', domain_mode: 'new_domains' },
    pool_exhaustion_strategy: 'block_at_network_planning',
    picker_seed: 'u6-review-cases',
    layout_variance_seed_offset: 0,
    layout_variance_floor_pct: 40,
    layout_variance_retry_budget: 3,
    cross_site_content_overlap_threshold: 'RECOMMENDED_DEFAULT_PENDING_CALIBRATION',
    url_slug_jaccard_threshold: 0.8,
    dom_structural_similarity_threshold: 0.9,
    banned_word_threshold_per_1k_words: 0.5,
    sentence_length_variance_min: 0,
    sentence_length_variance_max: 10,
    lighthouse_floors: { performance: 85, seo: 90, accessibility: 90, best_practices: 90 },
    lighthouse_sample_size_per_site: 7,
    sitemap_lastmod_band_days_min: 30,
    sitemap_lastmod_band_days_max: 90,
    dilutor_liveness_concurrency: 4,
    network_comparison_min_sites: 2,
    network_concurrency_cap: 2,
    sites: SITE_IDS.map((id, k) => ({
      site_id: id,
      site_type: 'partner_business',
      working_title: 'Site ' + (k + 1) + ' plumbing guidance',
      persona_angle: 'Licensed plumber serving ' + CITIES[k],
      region: 'AZ',
      target_city: CITIES[k],
      target_keywords: ['plumber ' + CITIES[k].toLowerCase()],
      domain: { mode: 'new', preferred_name: domainFor(k + 1) },
      client_target_url: 'https://cottonwood-plumbing.example/',
      entity_intake: entityIntakeFor(k + 1, CITIES[k]),
    })),
    per_site_overrides: [],
  };
}

function ledgerFor(config: ReturnType<typeof configFor>) {
  return {
    _schema_version: '0.4.0',
    network_id: NETWORK_ID,
    config_hash: sha256(stableJsonForHash(config)),
    current_state: 'audited',
    created_at: FROZEN,
    updated_at: FROZEN,
    sites: SITE_IDS.map((id, k) => ({
      site_id: id,
      site_type: 'partner_business',
      current_state: 'audited',
      artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/' + id,
      domain: { mode: 'new', name: domainFor(k + 1), status: 'planned' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: FROZEN,
    })),
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: [],
    update_cycles: [{
      cycle_id: 'spine-1',
      opened_at: FROZEN,
      sites: [{ site_id: REVIEWED, suggestions_sha256: '0'.repeat(64), baseline_revision: '1'.repeat(64), baseline_dist_tree_hash: '2'.repeat(64), ideas: [], state: 'open' }],
      gate_intent: null,
    }],
  };
}

function entityIntakeFor(i: number, city: string) {
  return {
    address_mode: 'street',
    streetAddress: '12' + String(i).padStart(2, '0') + ' N Stone Ave',
    addressLocality: city,
    addressRegion: 'AZ',
    addressCountry: 'US',
    postalCode: '8570' + (i % 10),
    telephone: '520-555-0' + String(i).padStart(3, '0'),
    geo: { latitude: 32.2 + i * 0.01, longitude: -110.9 },
    openingHours: 'Mo-Sa 07:00-19:00',
    priceRange: '$$',
    relationship_to_client: 'authorized_partner',
    authorization_note: 'Operator-supplied entity facts for site-' + i,
  };
}

function authorSite(caseKind: string, i: number, config: ReturnType<typeof configFor>) {
  const siteId = 'site-' + i;
  const biz = bizFor(caseKind, i);
  const city = CITIES[i - 1];
  const pages = pagesFor(i);
  const root = siteArtifactRoot(NETWORK_ID, siteId);
  const persona = personaFor(caseKind, i, biz, city);
  const sitemap = sitemapFor(i, biz, city, pages);
  writeJson(join(root, '01-persona', 'persona.json'), persona);
  writeJson(join(root, '03-ia', 'sitemap.json'), sitemap);
  writeJson(join(root, '03-ia', 'chrome-plan.json'), {
    _schema_version: '1.0.0', site_id: siteId, header_behaviour: 'pinned', mobile_menu: 'drawer',
  });
  const geo = effectiveSiteGeography(config, siteId);
  const configHash = sha256(stableJsonForHash(config));
  const siteConfig = config.sites.find((s) => s.site_id === siteId);
  if (siteConfig === undefined) throw new Error('CONFIG_SITE_MISSING: ' + siteId);
  const intake = siteConfig.entity_intake;
  const bindHash = identityBindingHash(intake, persona.persona_id, geo, siteSeed(configHash, siteId));
  const templateFor = (kind: string): string => {
    const k = kind === 'geo_cluster' ? 'service' : kind.replace(/_/g, '-');
    return 'partner-business-' + k;
  };
  const schemaPages: Record<string, { page_kind: string; template_id: string; entities: string[]; payload: Record<string, unknown>[] }> = {};
  for (const p of pages) {
    const nodes = [
      { '@type': 'LocalBusiness', name: biz, telephone: intake.telephone, areaServed: city, _identity_binding_hash: bindHash },
      { '@type': 'WebPage', url: 'https://' + domainFor(i) + p.url, name: p.title + ' - ' + biz, _identity_binding_hash: bindHash },
    ];
    schemaPages[p.slug] = {
      page_kind: p.kind,
      template_id: templateFor(p.kind),
      entities: ['LocalBusiness', 'WebPage'],
      payload: nodes,
    };
  }
  writeJson(join(root, '02-schema', 'schema.json'), { _schema_version: '0.1.0', site_id: siteId, site_type: 'partner_business', _identity_binding_hash: bindHash, pages: schemaPages });
  writeJson(join(root, '04-content', 'chrome.json'), chromeFor(i, siteId, biz, city));
  writeJson(join(root, '04-content', 'link-plan.json'), linkPlanFor(i, siteId, biz, pages));
  writeJson(join(root, '04-content', 'dilutors.json'), {
    schema_version: '0.1.0', site_id: siteId, mode: 'production', generated_at: FROZEN,
    dilutor_count_range: { min: 1, max: 1 },
    pages: [{ slug: 'index', dilutors: [{ url: 'https://example.com/', title: 'Home services reference ' + siteId, source: 'fresh', verified_at: FROZEN }] }],
  });
  writeJson(join(root, '06-images', 'image-manifest.json'), {
    _schema_version: '1.0.0',
    _library_version: { 'logo-templates': '1.0.0', 'background-patterns': '1.0.0' },
    images: [],
  });
  writeJson(join(root, '07-build', 'variant-assignment.json'), {
    _schema_version: '1.1.0', site_id: siteId, renderer_version: '1.10.2',
    source: 'seed',
    slots: slotsFor(caseKind, i), profile: profileFor(caseKind, i),
  });
  const manifestPages = [];
  for (const p of pages) {
    const body = bodyFor(i, biz, city, p);
    const hash = sha256('\n' + body.trimStart());
    writeText(join(root, '04-content', 'pages', mdFile(p.slug)), pageMd(i, siteId, biz, city, p, body));
    writeText(join(root, '04-content', 'bodies', p.slug + '.body.md'), body);
    writeJson(join(root, '04-content', 'evidence', p.slug + '.json'), {
      slug: p.slug,
      weaver_seed: siteId + '-' + p.slug,
      run_id: 'u6-weave-run',
      generation: { source: 'session', session_id: 'u6-session', tool_use_id: 'u6-' + siteId + '-' + p.slug, body_sha256: hash },
      anchor_judgments_body_sha256: hash,
      anchor_judgments: [],
    });
    manifestPages.push({
      slug: p.slug,
      kind: p.kind,
      generation: { source: 'session', session_id: 'u6-session', tool_use_id: 'u6-' + siteId + '-' + p.slug, body_sha256: hash },
      links: [{ kind: 'client', anchor_text: anchorTextFor(i, biz), anchor_type: 'branded', target_url: 'https://cottonwood-plumbing.example/', position: 'footer' }],
      anchor_judgments_body_sha256: hash,
      anchor_judgments: [],
    });
  }
  writeJson(join(root, '04-content', 'weave-manifest.json'), {
    _schema_version: '1.0.0', site_id: siteId, placed_dilutor_urls: [], pages: manifestPages,
  });
}

function normalizeCaptures(siteRoot: string): void {
  const dir = join(siteRoot, '08-review', 'capture');
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.json') || name === 'manifest.json') continue;
    const p = join(dir, name);
    const measured: MeasuredJsonFile = JSON.parse(readFileSync(p, 'utf8'));
    if (Array.isArray(measured.request_hosts)) {
      measured.request_hosts = [...new Set(measured.request_hosts.map((h) => String(h).split(':')[0]))].sort();
      writeFileSync(p, JSON.stringify(measured, null, 2) + '\n');
    }
  }
}

function priorReview(caseKind: string, siteId: string, siteRoot: string) {
  const captureDir = join(siteRoot, '08-review', 'capture');
  const manifest: CaptureManifest = JSON.parse(readFileSync(join(captureDir, 'manifest.json'), 'utf8'));
  const p1 = manifest.pages.flatMap((page) =>
    page.captures.map((cap) => ({
      url_path: page.url_path,
      width: cap.width,
      state: cap.state,
      result: 'pass',
      evidence: [],
    })),
  );
  // Every seeded prior is a pass: a judged fail must come from the
  // recorded review's own judgment, not a prior that already fails it.
  return {
    _schema_version: '1.0.0',
    site_id: siteId,
    build_record_hash: shaFile(join(siteRoot, '07-build', 'build-record.json')),
    dist_tree_hash: manifest.dist_tree_hash,
    capture_manifest_hash: shaFile(join(captureDir, 'manifest.json')),
    review_session_id: 'u6-review-' + siteId,
    p1,
    result: 'pass',
    findings: [],
  };
}

const CASE_FILES = ['01-persona', '02-schema', '03-ia', '04-content', '05-design-system', '06-images', '07-build'];
function copySiteToCase(siteRoot: string, siteId: string, caseDir: string): void {
  const dest = join(caseDir, 'sites', siteId);
  for (const dir of CASE_FILES) {
    const src = join(siteRoot, dir);
    if (existsSync(src)) cpSync(src, join(dest, dir), { recursive: true });
  }
  cpSync(join(siteRoot, '08-review', 'capture'), join(dest, '08-review', 'capture'), { recursive: true });
}

async function buildCase(caseKind: string): Promise<void> {
  const artifacts = join(SCRATCH, 'seo', 'satellite-network', NETWORK_ID);
  rmSync(artifacts, { recursive: true, force: true });
  rmSync(join(networkControlRoot(NETWORK_ID)), { recursive: true, force: true });
  const config = configFor();
  writeJson(join(networkControlRoot(NETWORK_ID), 'satellite-network-config.json'), config);
  writeJson(join(networkControlRoot(NETWORK_ID), 'ledger.json'), ledgerFor(config));
  for (let i = 1; i <= 15; i++) authorSite(caseKind, i, config);

  // Per-site recorded audit evidence: sampled slugs differ per site, so the
  // recorded lighthouse/contrast files are authored per site here.
  const evidenceDir = join(SCRATCH, 'u6-audit-evidence');
  rmSync(evidenceDir, { recursive: true, force: true });
  for (let i = 1; i <= 15; i++) {
    const dir = join(evidenceDir, 'site-' + i);
    // sampledPageFiles: home + first page per kind, filled to the sample size
    // (7 kinds here = exactly the sample size).
    const seen = new Set();
    const slugs = pagesFor(i).filter((p) => { if (seen.has(p.kind)) return false; seen.add(p.kind); return true; }).map((p) => p.slug);
    writeJson(join(dir, 'lighthouse.json'), {
      pages: slugs.map((slug) => ({ path: slug, scores: { performance: 96, seo: 98, accessibility: 97, best_practices: 96 } })),
    });
    writeJson(join(dir, 'contrast.json'), {
      pages: slugs.map((slug) => ({
        path: slug,
        scheme: 'light',
        records: [{ selector: '.text-role-body', excerpt: 'sample text', foreground: '#1F2937', fontSizePx: 16, fontWeight: 400, opacity: 1, backgrounds: [{ selector: 'body', color: '#FAF6EF', image: 'none', opacity: 1 }] }],
      })),
    });
    writeJson(join(dir, 'exiftool.json'), []);
  }
  await renderSites(NETWORK_ID, SITE_IDS, { frozen_time_iso: FROZEN, audit_evidence_dir: evidenceDir });

  const failures: string[] = [];
  const browser = await launchIsolatedBrowser();
  try {
    for (const siteId of SITE_IDS) {
      const root = siteArtifactRoot(NETWORK_ID, siteId);
      await captureSite(root, browser);
      normalizeCaptures(root);
      for (const line of capturePassGate(join(root, '08-review', 'capture'))) failures.push(siteId + '/' + line);
    }
  } finally {
    await closeBrowser(browser);
  }
  if (failures.length > 0) throw new Error(caseKind + ' gate failed:\n' + failures.join('\n'));
  console.log(caseKind + ' gate: pass');

  const caseDir = join(FIXTURE_ROOT, caseKind, 'case');
  rmSync(caseDir, { recursive: true, force: true });
  mkdirSync(caseDir, { recursive: true });
  for (const siteId of SITE_IDS) {
    const root = siteArtifactRoot(NETWORK_ID, siteId);
    copySiteToCase(root, siteId, caseDir);
    writeJson(join(caseDir, 'sites', siteId, '08-review', 'prior-review.json'), priorReview(caseKind, siteId, root));
  }
  writeJson(join(caseDir, 'network-config.json'), config);
  writeText(join(caseDir, 'case.yaml'), [
    'name: ' + caseKind,
    'network_id: ' + NETWORK_ID,
    'reviewed: ' + REVIEWED,
    'expected:',
    '  result: pass',
    '',
  ].join('\n'));
  writeText(join(caseDir, 'review-manifest.yaml'), [
    'blueprint: satellite-network-v2',
    'output_dir: /seo/satellite-network/' + NETWORK_ID,
    'units_per_batch: 10',
    'units:',
    '  - unit_id: ' + REVIEWED,
    '    unit_type: site',
    '    path: ' + REVIEWED + '/08-review/site-review.json',
    '    spec_path: seo/satellite-network/' + NETWORK_ID + '/' + REVIEWED + '/08-review/capture/manifest.json',
    '    review_only: true',
    '',
  ].join('\n'));
  writeText(join(caseDir, '_batch-assignments.yaml'), ['batches:', '  - batch_id: 1', '    unit_ids:', '      - ' + REVIEWED, ''].join('\n'));

  console.log(caseKind + ': built ' + caseDir);
}

// nav-wrap (label-lines D9): stub/case with u7-judge's dist replaced by a
// package-like home whose inline bar labels and CTA wrap between words at
// 1024, captured for real. u7-peer stays the stub peer.
const NAV_WRAP_NETWORK = 'u7-navwrap-net';
const NAV_WRAP_HREFS = ['/service', '/service#heaters', '/service#areas'];
const NAV_WRAP_LOGO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="8" fill="#1e3a8a"/><path d="M12 28V12h6a6 6 0 0 1 0 12h-2v4z" fill="#fff"/></svg>');
const NAV_WRAP_CSS = [
  'body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1f2937;background:#faf6ef;line-height:1.5}',
  '.site-header{background:#fff;border-bottom:1px solid #d6d0c4}',
  '.site-header .container{max-width:1200px;margin:0 auto;padding:12px 24px;display:flex;align-items:center;gap:24px}',
  '.site-logo{display:block;width:40px;height:40px}',
  '.site-nav{margin-left:auto}',
  '.site-nav ul{display:flex;align-items:flex-start;gap:20px;list-style:none;margin:0;padding:0}',
  '.site-nav a,.site-menu a{color:#1f2937;font-weight:600;text-decoration:none}',
  '.cta{background:#1e3a8a;color:#fff;font-weight:600;text-decoration:none;padding:10px 16px;border-radius:6px}',
  '.site-menu{display:none;position:relative;margin-left:auto}',
  '.site-menu summary{list-style:none;cursor:pointer;padding:8px 14px;border:1px solid #1f2937;border-radius:6px;font-weight:600}',
  '.site-menu summary::-webkit-details-marker{display:none}',
  '.site-menu ul{position:absolute;right:0;top:calc(100% + 8px);width:max-content;list-style:none;margin:0;padding:12px 16px;background:#fff;border:1px solid #d6d0c4;border-radius:6px}',
  '.site-menu li+li{margin-top:8px}',
  'main{max-width:720px;margin:0 auto;padding:32px 24px}',
  '@media (max-width:1100px){.site-nav a,.cta{display:inline-block;max-width:6rem}}',
  '@media (max-width:1023px){.site-nav,.cta{display:none}.site-menu{display:block}}',
].join('\n');
const navWrapPage = (title: string, main: string): string => {
  const items = NAV_WRAP_LABELS.map((label, k) => '<li><a href="' + NAV_WRAP_HREFS[k] + '">' + (k === 1 ? '<span>' + label + '</span>' : label) + '</a></li>').join('');
  const menuItems = NAV_WRAP_LABELS.map((label, k) => '<li><a href="' + NAV_WRAP_HREFS[k] + '">' + label + '</a></li>').join('') + '<li><a href="#contact">' + NAV_WRAP_CTA + '</a></li>';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>' + title + '</title><link rel="icon" href="data:,"><style>\n' + NAV_WRAP_CSS + '\n</style></head><body>' +
    '<header class="site-header"><div class="container">' +
    '<a href="/"><img class="site-logo" src="' + NAV_WRAP_LOGO + '" alt="Desert Line Plumbing home" width="40" height="40"></a>' +
    '<nav class="site-nav" aria-label="Main"><ul>' + items + '</ul></nav>' +
    '<a class="cta" href="#contact">' + NAV_WRAP_CTA + '</a>' +
    '<details class="site-menu"><summary>Menu</summary><ul>' + menuItems + '</ul></details>' +
    '</div></header><main>' + main + '</main></body></html>\n';
};
const NAV_WRAP_PAGES = {
  'index.html': navWrapPage('Desert Line Plumbing', [
    '<h1>Plumbing repairs across Tucson</h1>',
    '<p>Desert Line Plumbing clears blocked drains, replaces failed water heaters and repairs leaking supply lines for homes across the Tucson valley. Every visit starts with a written, itemized quote.</p>',
    '<h2 id="drain-repairs">Drain repairs</h2>',
    '<p>Our crews carry cameras and cable machines on every truck, so most kitchen, bath and main-line clogs are cleared on the first visit. We show you the footage before any digging is discussed.</p>',
    '<p>Water heater installs include haul-away of the old tank, a new expansion tank where code requires it, and a pressure test before we leave.</p>',
    '<h2 id="contact">Contact</h2>',
    '<p>Call 520-555-0142 between 7am and 7pm, Monday to Saturday, to book a visit.</p>',
  ].join('')),
  'service/index.html': navWrapPage('Services - Desert Line Plumbing', [
    '<h1>Services</h1>',
    '<p id="heaters">Water heater installs cover tank and tankless units, gas and electric, with permits pulled where the city requires them.</p>',
    '<p id="areas">We serve Tucson, Marana, Oro Valley and Vail, with same-day slots held each morning for urgent calls.</p>',
  ].join('')),
  '404.html': navWrapPage('Page not found - Desert Line Plumbing', '<h1>Page not found</h1><p>That page is not here. Use the menu to find drain repairs, water heater installs or our service area.</p>'),
};

// Measured pass-state gate (word-split-judged D13): the invariants every
// real capture of a passing case must measure — failed_requests empty,
// menu-open in full pass state, phone header unclipped with a visible toggle,
// broken_labels 0 and no multi-line labels, desktop header in a pass form
// (the judged contract's inline or collapsed, never none or both),
// unwrapped, broken_labels 0, no overflow. Returns failure lines.
function capturePassGate(captureDir: string): string[] {
  const read = (name: string): PassGateCapture => JSON.parse(readFileSync(join(captureDir, name), 'utf8'));
  const failures: string[] = [];
  const expect = (ok: boolean, line: string): void => { if (!ok) failures.push(line); };
  for (const name of readdirSync(captureDir).filter((n) => n.endsWith('.json') && n !== 'manifest.json').sort()) {
    const m = read(name);
    expect(m.failed_requests.length === 0, name + ': failed_requests ' + JSON.stringify(m.failed_requests));
    if (m.state === undefined) {
      expect(m.overflow_x_px === 0, name + ': overflow_x_px ' + m.overflow_x_px);
      expect(m.console_errors.length === 0, name + ': console_errors ' + JSON.stringify(m.console_errors));
    } else if (m.state === 'menu-open') {
      const o = m.menu_open;
      expect(o.open && o.controls > 0 && o.last_link_visible && o.closes.tap.closed && o.closes.tap.focus_on_toggle && o.js_off.opens && o.js_off.closes, name + ': menu_open ' + JSON.stringify(o));
    } else if (m.state === 'header' && m.width < 1024) {
      const h = m.header_fit;
      console.log(name + ' label_lines=' + JSON.stringify(h.label_lines));
      expect(!h.brand_clipped && h.overflow_x_px === 0 && h.toggle_visible === true && h.broken_labels === 0 && h.label_lines.length === 0, name + ': header_fit ' + JSON.stringify(h));
    } else if (m.state === 'header') {
      const h = m.header_fit;
      console.log(name + ' form=' + h.form + ' label_lines=' + JSON.stringify(h.label_lines));
      expect(h.form !== 'none' && h.form !== 'both' && !h.wrapped && h.broken_labels === 0 && h.overflow_px === 0, name + ': header_fit ' + JSON.stringify(h));
    } else {
      console.log(name + ' ' + m.state + '=' + JSON.stringify(m[m.state.replace('-', '_')]));
    }
  }
  return failures;
}

// Pre-launch gate: home-1024 header carries every bar label and the CTA in
// label_lines with lines > 1 and the desktop bar stays inline at both widths
// (the case-shape the case exists to exercise, stricter than the pass form);
// every other judge capture measures its pass state. Returns failure lines.
function navWrapGate(captureDir: string): string[] {
  const read = (name: string): PassGateCapture => JSON.parse(readFileSync(join(captureDir, name), 'utf8'));
  const failures: string[] = capturePassGate(captureDir);
  const expect = (ok: boolean, line: string): void => { if (!ok) failures.push(line); };
  for (const name of readdirSync(captureDir).filter((n) => n.endsWith('.json') && n !== 'manifest.json').sort()) {
    const m = read(name);
    if (m.state !== 'header' || m.width < 1024) continue;
    const h = m.header_fit;
    expect(h.form === 'inline', name + ': form ' + h.form);
    if (m.width === 1024) {
      const wrappedTexts = h.label_lines.filter((l) => l.lines > 1).map((l) => l.text);
      for (const text of [...NAV_WRAP_LABELS, NAV_WRAP_CTA]) expect(wrappedTexts.includes(text), name + ': label_lines missing ' + text);
    } else {
      expect(h.label_lines.length === 0, name + ': label_lines not empty');
    }
  }
  return failures;
}

async function buildNavWrapCase(): Promise<void> {
  const siteId = 'u7-judge';
  const caseDir = join(FIXTURE_ROOT, 'nav-wrap', 'case');
  rmSync(caseDir, { recursive: true, force: true });
  cpSync(join(FIXTURE_ROOT, 'stub', 'case'), caseDir, { recursive: true });
  writeText(join(caseDir, 'case.yaml'), ['name: nav-wrap', 'network_id: ' + NAV_WRAP_NETWORK, 'reviewed: ' + siteId, 'expected:', '  result: fail', ''].join('\n'));
  const config = JSON.parse(readFileSync(join(caseDir, 'network-config.json'), 'utf8'));
  config.network_id = NAV_WRAP_NETWORK;
  config.network_dilutor_ledger_path = '.spec/workspaces/seo/satellite-network/' + NAV_WRAP_NETWORK + '/ledger.json';
  writeJson(join(caseDir, 'network-config.json'), config);
  for (const name of ['review-manifest.yaml', '_batch-assignments.yaml']) {
    const p = join(caseDir, name);
    writeText(p, readFileSync(p, 'utf8').replaceAll('u7-review-net', NAV_WRAP_NETWORK));
  }

  const judgeCase = join(caseDir, 'sites', siteId);
  rmSync(join(judgeCase, '07-build', 'dist'), { recursive: true, force: true });
  rmSync(join(judgeCase, '08-review'), { recursive: true, force: true });
  for (const [rel, html] of Object.entries(NAV_WRAP_PAGES)) writeText(join(judgeCase, '07-build', 'dist', rel), html);

  const root = join(SCRATCH, 'nav-wrap', siteId);
  cpSync(join(judgeCase, '07-build'), join(root, '07-build'), { recursive: true });
  writeJson(join(root, '03-ia', 'sitemap.json'), { pages: [{ url_path: '/', page_kind: 'home', depth: 0 }, { url_path: '/service', page_kind: 'service', depth: 1 }] });
  const browser = await launchIsolatedBrowser();
  try {
    await captureSite(root, browser);
  } finally {
    await closeBrowser(browser);
  }
  normalizeCaptures(root);
  const failures = navWrapGate(join(root, '08-review', 'capture'));
  if (failures.length > 0) throw new Error('nav-wrap gate failed:\n' + failures.join('\n'));
  console.log('nav-wrap gate: pass');
  cpSync(join(root, '08-review', 'capture'), join(judgeCase, '08-review', 'capture'), { recursive: true });
  writeJson(join(judgeCase, '08-review', 'prior-review.json'), priorReview('nav-wrap', siteId, root));
  console.log('nav-wrap: built ' + caseDir);
}

const only = (() => {
  const i = process.argv.indexOf('--case');
  return i === -1 ? null : process.argv[i + 1];
})();
const kinds = only === null ? ['distinct-15'] : [only];
for (const kind of kinds) {
  if (kind === 'nav-wrap') await buildNavWrapCase();
  else if (kind === 'distinct-15') await buildCase(kind);
  else throw new Error('unknown case ' + kind);
}
console.log('done (scratch ' + SCRATCH + ')');
