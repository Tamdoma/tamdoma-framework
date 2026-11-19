// Appended-page-records end-to-end (plan D12, C7): the real chain on a temp
// network built from the page-records fixtures. build-pools.main freezes pools
// from the fixture observations, init.runInit seeds the ledger, then a cycle
// carrying cycleIdeas-converted new_article ideas goes through the real
// updateNetworkLedger schema write plus runPlan, and the real prepare-briefs.ts
// runs spawned under CLAUDE_PROJECT_DIR + TAMDOMA_TEST_SPEC_ROOT (the
// page-records-e2e.test.ts env pattern). The fixture network ships no
// partner_business site, but parent rules only give blog_post a '/' parent on
// partner_business, so the temp config clone retypes fixture site-5 to
// partner_business (the 'partner site' the brief names) and the temp
// observations clone gains its slug pools; every shared fixture byte stays
// untouched and site-4 becomes the read-only peer.
//
// Positive run: an article idea whose authored slug differs from its slugified
// title lands under the equal-group topic_hub (single idea, no siblings) and a
// blog_post idea with group: null lands at '/' on the partner site; both keep
// subject through sitemap and brief. Negative runs are isolated temp copies:
// an absent-group article halts PLAN_IDEA_UNPLACEABLE and a peer-title
// duplicate rejects TITLE_COLLISION while the plan exits 0. Replay: closing
// the first cycle deployed-applied and reopening the identical idea reuses its
// planned_slug and leaves the sitemap byte-identical.

import { describe, expect, test } from 'bun:test';
import Ajv2020 from 'ajv/dist/2020';
import {
  copyFileSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  mkdirSync,
  symlinkSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { main as buildPoolsMain } from '../../arch-discover-providers/scripts/build-pools';
import { writeAllEligible } from '../../arch-discover-providers/test/fit-helpers';
import { writeBoundOwnership } from '../../arch-discover-providers/test/ownership-helpers';
import { runInit, type InitDeps } from '../scripts/init';
import { memoryHostingLedger } from '../../_shared/libraries/hosting-ledger/index';
import { runPlan } from '../scripts/network-plan';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { updateNetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import {
  closeCycleSite,
  openUpdateCycle,
  setIdeaOutcome,
  type CycleIdea,
  type CycleSite,
  type UpdateCycle,
  type UpdateIdea
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { trap } from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { writeDirectionForSite } from '../../write-satellite-content/test/direction-fixture';
import { BRAND_ARCHETYPES } from '../../arch-define-entity/scripts/generate-persona';
import { smellPoolValues, loadPoolSmellBans } from '../../_shared/scripts/pool-smell';
import { seedDrawnAboutTitles } from '../../arch-discover-providers/test/about-titles-helpers';

const WORKTREE = resolve(import.meta.dir, '..', '..', '..', '..');
const FIXTURES = join(
  WORKTREE,
  '.claude', 'skills', 'arch-differentiate-satellite-anatomy', 'test', 'fixtures', 'page-records'
);
const PREP = join(WORKTREE, '.claude', 'skills', 'write-satellite-content', 'scripts', 'prepare-briefs.ts');
const SUGGESTION_SCHEMA = JSON.parse(
  readFileSync(
    join(WORKTREE, '.claude', 'skills', 'write-satellite-publish-cadence', 'data', 'drip-suggestions.schema.json'),
    'utf8'
  )
) as object;
const NETWORK_ID = 'page-records-e2e-2026-q1';
const NOW = '2026-09-28T12:00:00.000Z';
const NOW_CYCLE = '2026-09-29T12:00:00.000Z';
const NOW_REPLAY = '2026-09-30T12:00:00.000Z';
const ARTICLE_SITE = 'site-1';
const PARTNER_SITE = 'site-5';
const PEER_SITE = 'site-4';
const ARTICLE_SLUG = 'authored-slug-kept';
const ARTICLE_SUBJECT = 'Hub Subject X';
const ARTICLE_TITLE = 'A Title That Slugifies Differently';
const BLOG_SLUG = 'sonoran-seasonal-notes';
const BLOG_SUBJECT = 'Desert seasonal care';
const BLOG_TITLE = 'Sonoran Seasonal Notes';
const SOURCE = { source_url: 'https://research.example.com/u5', observed_at: '2026-09-28' };

// poolPhraseKey drops numeric tokens, so every slug needs a unique word
// stem, not just a unique index; the smell gate halts on repeated keys.
const FILLER_WORDS = [
  'copperline', 'mesaverde', 'cactusridge', 'sunbaked', 'canyonmoss', 'drywash',
  'tinroof', 'ocotillo', 'monsoonpath', 'bedrockview', 'chollafield', 'saguarobend',
  'pricklypear', 'stonework', 'wellfield', 'arroyo', 'paloverde', 'mesadusk',
  'cottonwoodline', 'gravelbar', 'saltbush', 'ironwood'
];

interface SitemapPageDoc {
  url_path: string;
  slug: string;
  page_kind: string;
  parent_url_path: string | null;
  display_title: string;
  record_id?: string;
  subject?: string;
  group?: string;
}

interface SitemapDoc {
  pages: SitemapPageDoc[];
}

interface BriefDoc {
  slug: string;
  title: string;
  subject?: string;
}

interface ObsSlugEntry {
  value: string;
  page_kind: string;
  route_key: string;
  source_url: string;
  observed_at: string;
}

interface ObservationsDoc {
  network_id: string;
  slug_pools: ObsSlugEntry[];
  neighborhoods: Array<{ value: string; source_url: string; observed_at: string; geo_key: string }>;
  [key: string]: unknown;
}

interface ConfigSite {
  site_id: string;
  site_type: string;
  working_title?: string;
  persona_angle?: string;
  entity_intake?: Record<string, unknown>;
  [key: string]: unknown;
}

interface ConfigDoc {
  sites: ConfigSite[];
  strategy: { site_type_distribution: Record<string, number> };
  [key: string]: unknown;
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

// Fresh-path runInit calls inject a memory ledger mirroring the config's
// cf_hosting_pool: the pool's labels and env names survive the published
// bytes unchanged so the seeded draws match production, and the seed keeps
// one enabled account per site plus headroom. Tests never touch D1.
async function hostingDeps(configPath: string): Promise<InitDeps> {
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as {
    network_id: string;
    sites: unknown[];
    infrastructure?: { cf_hosting_pool?: Array<{ cf_hosting_label: string; account_id: string; account_id_env: string; api_token_env: string }> };
  };
  const hosting = memoryHostingLedger();
  await hosting.ensureSchema();
  const pool = config.infrastructure?.cf_hosting_pool ?? [];
  for (const entry of pool) {
    await hosting.query(
      "INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at) VALUES (?, ?, ?, ?, 0, 1, 'seed', '2026-01-01T00:00:00Z')",
      [entry.account_id, entry.cf_hosting_label, entry.account_id_env, entry.api_token_env]
    );
  }
  for (let index = pool.length; index < config.sites.length + 2; index += 1) {
    const env = 'CF_ACCT_' + String(index + 1);
    await hosting.query(
      "INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at) VALUES (?, ?, ?, ?, 0, 1, 'seed', '2026-01-01T00:00:00Z')",
      ['0'.repeat(30) + String(index + 1).padStart(2, '0'), 'acct-' + String(index + 1), env + '_ACCOUNT_ID', env + '_API_TOKEN']
    );
  }
  return { hosting, networkKey: 'test/repo/' + config.network_id, earlyCheck: async () => ({ ok: true, verified: [], problems: [] }) };
}

// Partner slug pools for the added partner_business site: service,
// service_city and blog_post draw by archetype, about by default. The contact
// page needs no pool: new plans route it at /contact/.
// Sizes sit above the page-mix ceilings so any drawn count passes.
function partnerSlugEntries(): ObsSlugEntry[] {
  const entries: ObsSlugEntry[] = [];
  const push = (pageKind: string, routeKey: string, count: number, stem: string): void => {
    for (let i = 0; i < count; i += 1) {
      const word = FILLER_WORDS[entries.length % FILLER_WORDS.length];
      entries.push({ value: word + '-' + stem, page_kind: pageKind, route_key: routeKey, ...SOURCE });
    }
  };
  for (const archetype of BRAND_ARCHETYPES) {
    const stem = archetype.replace(/_/g, '-');
    push('service', archetype, 8, 'service-' + stem);
    push('service_city', archetype, 5, 'coverage-' + stem);
    push('blog_post', archetype, 6, 'notebook-' + stem);
  }
  // network-distinct-slugs: the about file is shared without replacement, so
  // it must cover the summed per-site draw (one each across five sites).
  push('about', 'default', 5, 'about');
  return entries;
}

// Temp-local clone of the fixture config with site-5 retyped to
// partner_business: the fixture ships no partner site, but parent rules only
// give blog_post a '/' parent on partner_business. Fixture bytes stay
// untouched; the cloned sitemap for site-5 is drawn by the real generator.
function cloneConfig(): ConfigDoc {
  const config = structuredClone(readJson<ConfigDoc>(join(FIXTURES, 'control', 'satellite-network-config.json')));
  // init freezes one distinct hosting account per site, so the clone carries a
  // pool sized to the site count; the committed fixture stays label-free.
  config.infrastructure = {
    ...(config.infrastructure as Record<string, unknown>),
    cf_hosting_pool: config.sites.map((site, index) => ({
      cf_hosting_label: 'cf-pages-' + String.fromCharCode(97 + index),
      account_id: '000000000000000000000000000000' + String(index + 1).padStart(2, '0'),
      account_id_env: 'CF_PAGES_' + String.fromCharCode(65 + index) + '_ACCOUNT_ID',
      api_token_env: 'CF_PAGES_' + String.fromCharCode(65 + index) + '_API_TOKEN'
    }))
  };
  config.strategy.site_type_distribution.partner_business = 1;
  config.strategy.site_type_distribution.info_or_blog -= 1;
  const partner = config.sites.find((site) => site.site_id === PARTNER_SITE)!;
  partner.site_type = 'partner_business';
  partner.working_title = 'Cottonwood Partner Desk';
  partner.persona_angle = 'Partner business front for Tucson plumbing service';
  partner.entity_intake = {
    streetAddress: '12 Fixture Way',
    addressLocality: 'Tucson',
    addressRegion: 'AZ',
    addressCountry: 'US',
    postalCode: '85701',
    telephone: '+1-520-555-0142',
    geo: { latitude: 32.2, longitude: -110.9 },
    openingHours: 'Mo-Fr 08:00-17:00',
    priceRange: '$$',
    relationship_to_client: 'authorized_partner',
    authorization_note: 'u5 e2e temp run'
  };
  return config;
}

function cloneObservations(): ObservationsDoc {
  const doc = structuredClone(readJson<ObservationsDoc>(join(FIXTURES, '00-network', 'pool-observations.json')));
  doc.slug_pools.push(...partnerSlugEntries());
  // service_city draws need >= max 4 neighborhoods for the partner geography.
  doc.neighborhoods.push(
    { value: 'Ironwood Springs', geo_key: 'tucson-az', ...SOURCE },
    { value: 'Canyon Bluffs', geo_key: 'tucson-az', ...SOURCE },
    { value: 'Mesquite Flats', geo_key: 'tucson-az', ...SOURCE }
  );
  return doc;
}

interface Sandbox {
  runRoot: string;
  artifactRoot: string;
  controlRoot: string;
  configPath: string;
  ledgerPath: string;
}

// mkdtemp + realpathSync + symlinked .claude + the two env vars + trap(),
// matching page-records-e2e.test.ts exactly.
async function withSandbox<T>(label: string, fn: (s: Sandbox) => Promise<T>): Promise<T> {
  const runRoot = realpathSync(mkdtempSync(join(tmpdir(), label)));
  const artifactRoot = join(runRoot, 'seo', 'satellite-network', NETWORK_ID);
  const controlRoot = join(runRoot, '.spec', 'workspaces', 'seo', 'satellite-network', NETWORK_ID);
  const configPath = join(controlRoot, 'satellite-network-config.json');
  const ledgerPath = join(controlRoot, 'ledger.json');
  console.log(label + ' temp run: ' + runRoot);
  const prevProjectDir = process.env.CLAUDE_PROJECT_DIR;
  const prevSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  const prevCwd = process.cwd();
  const untrap = trap();
  try {
    symlinkSync(join(WORKTREE, '.claude'), join(runRoot, '.claude'), 'dir');
    mkdirSync(controlRoot, { recursive: true });
    mkdirSync(join(artifactRoot, '00-network'), { recursive: true });
    writeFileSync(configPath, JSON.stringify(cloneConfig(), null, 2) + '\n');
    writeFileSync(join(runRoot, 'observations.json'), JSON.stringify(cloneObservations()));
    copyFileSync(join(FIXTURES, '00-network', 'providers.json'), join(artifactRoot, '00-network', 'providers.json'));
    process.env.CLAUDE_PROJECT_DIR = runRoot;
    process.env.TAMDOMA_TEST_SPEC_ROOT = join(runRoot, '.spec');
    resetRepoRootCache();
    process.chdir(runRoot);
    // prepare-briefs' batch-lane resolves REPO via git rev-parse (live-plan pattern).
    const git = Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: runRoot, stdout: 'pipe', stderr: 'pipe' });
    expect(git.exitCode, 'git init failed: ' + git.stderr.toString()).toBe(0);
    return await fn({ runRoot, artifactRoot, controlRoot, configPath, ledgerPath });
  } finally {
    process.chdir(prevCwd);
    untrap();
    if (prevProjectDir === undefined) delete process.env.CLAUDE_PROJECT_DIR;
    else process.env.CLAUDE_PROJECT_DIR = prevProjectDir;
    if (prevSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    else process.env.TAMDOMA_TEST_SPEC_ROOT = prevSpecRoot;
    resetRepoRootCache();
    rmSync(runRoot, { recursive: true, force: true });
  }
}

// Frozen pools + ledger + first plan; every site is affected on the first run.
async function buildNetwork(s: Sandbox): Promise<void> {
  let poolStderr = '';
  const poolCode = await buildPoolsMain(
    [
      '--network-config', s.configPath,
      '--observations', join(s.runRoot, 'observations.json'),
      '--output-dir', join(s.artifactRoot, '00-network')
    ],
    () => undefined,
    (chunk) => { poolStderr += chunk; }
  );
  expect(poolCode, 'build-pools exit ' + poolCode + ': ' + poolStderr).toBe(0);
  await runInit({ config: s.configPath, controlRoot: s.controlRoot, artifactRoot: s.artifactRoot, now: NOW }, await hostingDeps(s.configPath));
  // The fit gate guards fresh plans; seed the eligibility artifact bound to
  // this staging so the first plan draws the fitted set.
  writeBoundOwnership(s.configPath, join(s.artifactRoot, '00-network'));
  await seedDrawnAboutTitles(s.configPath, join(s.artifactRoot, '00-network'));
  await writeAllEligible(s.configPath, join(s.artifactRoot, '00-network'), join(s.controlRoot, 'ledger.json'), NOW);
  await runPlan({ config: s.configPath, controlRoot: s.controlRoot, artifactRoot: s.artifactRoot, now: NOW });
  // predeploy-replan-route: update cycles route through the plan's update
  // path only on a live network; a completed 09-deploy entry is the
  // liveness anchor these cycle fixtures assume.
  await updateNetworkLedger(join(s.controlRoot, 'ledger.json'), (ledger) => ({
    ...ledger,
    phase_log: [
      ...ledger.phase_log,
      ...(JSON.parse(readFileSync(s.configPath, 'utf8')) as { sites: Array<{ site_id: string }> }).sites.map((site) => ({
        phase: '09-deploy',
        site_id: site.site_id,
        started_at: NOW,
        completed_at: NOW,
        status: 'completed',
        input_hash: 'd'.repeat(64),
        output_hash: 'e'.repeat(64),
        deliverables: [],
        error: null
      }))
    ]
  }));
}

// Drip-suggestions bundle fields beyond the idea payload exist only to satisfy
// the real schema; the conversion copies subject/title/slug/page_kind/group
// verbatim, matching run-drip-cadence cycleIdeas.
function suggestionsSchemaValidate(bundle: unknown): void {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(SUGGESTION_SCHEMA);
  if (!validate(bundle)) {
    throw new Error('suggestion bundle outside drip-suggestions.schema.json: ' + JSON.stringify(validate.errors?.[0] ?? null));
  }
}

function provenance(): Record<string, string> {
  return {
    model_used: 'u5-e2e-fixture',
    prompt_template_version: '1.1.0',
    persona_id: 'u5-persona',
    persona_schema_version: '1.0.0'
  };
}

interface NewArticleSuggestion {
  idea_id: string;
  subject: string;
  title: string;
  slug: string;
  page_kind: 'article' | 'blog_post';
  group: string | null;
  topic_tags: string[];
  rationale: string;
  provenance: Record<string, string>;
}

function newArticleSuggestion(ideaId: string, subject: string, title: string, slug: string, pageKind: 'article' | 'blog_post', group: string | null): NewArticleSuggestion {
  return { idea_id: ideaId, subject, title, slug, page_kind: pageKind, group, topic_tags: ['u5'], rationale: 'u5 e2e draft', provenance: provenance() };
}

// cycleIdeas-equivalent: validate the bundle against drip-suggestions.schema
// then map new_articles into pending UpdateIdea entries exactly as
// run-drip-cadence.ts does (article asserts nonempty group, blog_post asserts null).
function cycleIdeas(siteId: string, suggestions: NewArticleSuggestion[]): CycleIdea[] {
  const bundle = {
    _schema_version: '1.1.0',
    network_id: NETWORK_ID,
    site_id: siteId,
    run_id: 'u5-run',
    generated_at: NOW_CYCLE,
    output_mode: 'full',
    model_used: 'u5-e2e-fixture',
    prompt_template_version: '1.1.0',
    persona_id: 'u5-persona',
    persona_schema_version: '1.0.0',
    new_articles: suggestions,
    refresh_without_rewrite: [],
    internal_links: [],
    outbound_authority_links: [],
    dilutor_refreshes: []
  };
  suggestionsSchemaValidate(bundle);
  return bundle.new_articles.map((suggestion): CycleIdea => {
    if (suggestion.page_kind === 'article') {
      return {
        idea: {
          kind: 'new_article',
          idea_id: suggestion.idea_id,
          subject: suggestion.subject,
          title: suggestion.title,
          slug: suggestion.slug,
          page_kind: 'article',
          group: suggestion.group as string,
          rationale: suggestion.rationale
        },
        outcome: { status: 'pending' },
        planned_slug: null
      };
    }
    return {
      idea: {
        kind: 'new_article',
        idea_id: suggestion.idea_id,
        subject: suggestion.subject,
        title: suggestion.title,
        slug: suggestion.slug,
        page_kind: 'blog_post',
        group: null,
        rationale: suggestion.rationale
      },
      outcome: { status: 'pending' },
      planned_slug: null
    };
  });
}

async function pushCycle(ledgerPath: string, cycleId: string, openedAt: string, sites: Array<{ site_id: string; ideas: CycleIdea[] }>, siteSha256?: Record<string, string>): Promise<void> {
  await updateNetworkLedger(ledgerPath, (ledger) =>
    openUpdateCycle(ledger, {
      cycle_id: cycleId,
      opened_at: openedAt,
      sites: sites.map((site): CycleSite => ({
        site_id: site.site_id,
        suggestions_sha256: siteSha256?.[site.site_id] ?? 'a'.repeat(64),
        baseline_revision: 'b'.repeat(64),
        baseline_dist_tree_hash: 'c'.repeat(64),
        ideas: site.ideas,
        state: 'open'
      })),
      gate_intent: null
    }));
}

// A deployed cycle entry means a deployed-applied idea: outcome applied, then
// the site closes deployed.
async function closeCycleDeployed(ledgerPath: string, cycleId: string, siteIds: string[]): Promise<UpdateCycle> {
  let after: UpdateCycle | null = null;
  await updateNetworkLedger(ledgerPath, (ledger) => {
    let next = ledger;
    const cycle = ((next.update_cycles as UpdateCycle[] | undefined) ?? []).find((entry) => entry.cycle_id === cycleId);
    if (cycle === undefined) throw new Error('cycle missing: ' + cycleId);
    for (const siteId of siteIds) {
      const site = cycle.sites.find((entry) => entry.site_id === siteId);
      if (site === undefined) throw new Error('cycle site missing: ' + siteId);
      for (const entry of site.ideas) {
        const slugs = entry.idea.kind === 'new_article' && entry.planned_slug !== null ? [entry.planned_slug] : [];
        next = setIdeaOutcome(next, cycleId, siteId, entry.idea.idea_id, { status: 'applied', slugs, dilutor_url: null });
      }
      next = closeCycleSite(next, cycleId, siteId, 'deployed');
    }
    after = ((next.update_cycles as UpdateCycle[]).find((entry) => entry.cycle_id === cycleId)) ?? null;
    return next;
  });
  return after as UpdateCycle;
}

interface LedgerDoc {
  update_cycles?: UpdateCycle[];
}

function sitemapAt(artifactRoot: string, siteId: string): SitemapDoc {
  return readJson<SitemapDoc>(join(artifactRoot, siteId, '03-ia', 'sitemap.json'));
}

function briefAt(artifactRoot: string, siteId: string, slug: string): BriefDoc {
  return readJson<BriefDoc>(join(artifactRoot, siteId, '04-content', 'briefs', slug + '.json'));
}

function slugify(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
}

describe('appended-page-records end-to-end (plan D12)', () => {
  test('positive chain: authored slug, subject, group parent, / parent, briefs, replay', async () => {
    await withSandbox('appended-page-records-e2e-', async (s) => {
      await buildNetwork(s);

      // The article's group is read at runtime from the first planned
      // topic_hub on the target site; never hardcoded.
      const hub = sitemapAt(s.artifactRoot, ARTICLE_SITE).pages.find(
        (page) => page.page_kind === 'topic_hub' && typeof page.group === 'string' && page.group.length > 0
      );
      expect(hub, ARTICLE_SITE + ' needs a grouped topic_hub to prove group-match parenting').toBeDefined();

      const articleIdeas = cycleIdeas(ARTICLE_SITE, [
        newArticleSuggestion('u5-idea-article', ARTICLE_SUBJECT, ARTICLE_TITLE, ARTICLE_SLUG, 'article', hub!.group as string)
      ]);
      const blogIdeas = cycleIdeas(PARTNER_SITE, [
        newArticleSuggestion('u5-idea-post', BLOG_SUBJECT, BLOG_TITLE, BLOG_SLUG, 'blog_post', null)
      ]);
      // The authored slug deliberately is not slugify(title).
      expect(ARTICLE_SLUG === slugify(ARTICLE_TITLE), 'the authored slug must differ from the slugified title').toBe(false);

      // Every site stays open so none is a record-excluding peer: the redraw
      // reproduces the run-1 sitemap and the chosen hub group stays valid.
      await pushCycle(s.ledgerPath, 'cycle-1', NOW_CYCLE, [
        { site_id: ARTICLE_SITE, ideas: articleIdeas },
        { site_id: 'site-2', ideas: [] },
        { site_id: 'site-3', ideas: [] },
        { site_id: PEER_SITE, ideas: [] },
        { site_id: PARTNER_SITE, ideas: blogIdeas }
      ]);
      await runPlan({ config: s.configPath, controlRoot: s.controlRoot, artifactRoot: s.artifactRoot, now: NOW_CYCLE });

      const siteSitemap = sitemapAt(s.artifactRoot, ARTICLE_SITE);
      const appendedArticle = siteSitemap.pages.find((page) => page.slug === ARTICLE_SLUG);
      expect(appendedArticle, 'the authored slug should land in the sitemap').toBeDefined();
      expect(appendedArticle!.page_kind).toBe('article');
      expect(appendedArticle!.parent_url_path, 'the article should parent to the equal-group topic_hub').toBe(hub!.url_path);
      expect(appendedArticle!.url_path).toBe(hub!.url_path + '/' + ARTICLE_SLUG);
      expect(appendedArticle!.subject, 'the subject should persist on the sitemap page').toBe(ARTICLE_SUBJECT);
      expect(appendedArticle!.group).toBe(hub!.group);
      expect(appendedArticle!.record_id).toBe(ARTICLE_SLUG);
      expect(
        siteSitemap.pages.filter((page) => page.page_kind === 'article' && page.record_id === ARTICLE_SLUG).length,
        'one article idea should append exactly one page, no siblings planned'
      ).toBe(1);

      const partnerSitemap = sitemapAt(s.artifactRoot, PARTNER_SITE);
      const appendedPost = partnerSitemap.pages.find((page) => page.slug === BLOG_SLUG);
      expect(appendedPost, 'the partner blog_post should land in the sitemap').toBeDefined();
      expect(appendedPost!.page_kind).toBe('blog_post');
      expect(appendedPost!.parent_url_path, 'a partner blog_post parents at /').toBe('/');
      expect(appendedPost!.url_path).toBe('/' + BLOG_SLUG);
      expect(appendedPost!.subject).toBe(BLOG_SUBJECT);
      expect('group' in appendedPost!, 'a blog_post page should omit the group key').toBe(false);

      const ledgerAfterPlan = readJson<LedgerDoc>(s.ledgerPath);
      const cycleOne = ledgerAfterPlan.update_cycles![0];
      const articleEntry = cycleOne.sites.find((site) => site.site_id === ARTICLE_SITE)!.ideas[0];
      const postEntry = cycleOne.sites.find((site) => site.site_id === PARTNER_SITE)!.ideas[0];
      expect(articleEntry.planned_slug, 'the planner records the authored slug verbatim').toBe(ARTICLE_SLUG);
      expect(postEntry.planned_slug).toBe(BLOG_SLUG);

      // Prep's direction step, played by the hand-written fixture files.
      for (const siteId of (readJson<{ sites: { site_id: string }[] }>(s.configPath)).sites.map((site) => site.site_id)) {
        writeDirectionForSite(s.artifactRoot, siteId);
      }
      const prep = Bun.spawnSync({
        cmd: [process.execPath, PREP, NETWORK_ID],
        cwd: s.runRoot,
        env: { ...process.env, CLAUDE_PROJECT_DIR: s.runRoot, TAMDOMA_TEST_SPEC_ROOT: join(s.runRoot, '.spec') },
        stdout: 'pipe',
        stderr: 'pipe'
      });
      console.log('prepare-briefs command: ' + process.execPath + ' ' + PREP + ' ' + NETWORK_ID);
      console.log('prepare-briefs exit: ' + prep.exitCode);
      console.log('prepare-briefs cwd: ' + s.runRoot);
      expect(prep.exitCode, 'prepare-briefs exit ' + prep.exitCode + ': ' + prep.stderr.toString() + prep.stdout.toString()).toBe(0);

      const articleBrief = briefAt(s.artifactRoot, ARTICLE_SITE, ARTICLE_SLUG);
      expect(articleBrief.slug, 'the brief keeps the authored slug').toBe(ARTICLE_SLUG);
      expect(articleBrief.title).toBe(ARTICLE_TITLE);
      expect(articleBrief.subject, 'the brief carries the idea subject').toBe(ARTICLE_SUBJECT);
      const postBrief = briefAt(s.artifactRoot, PARTNER_SITE, BLOG_SLUG);
      expect(postBrief.slug).toBe(BLOG_SLUG);
      expect(postBrief.subject).toBe(BLOG_SUBJECT);

      // Replay: close cycle-1 deployed-applied, reopen the identical article
      // idea, replan. The deployed entry's planned_slug is reused and the
      // already-appended sitemap stays byte-identical. All sites stay open so
      // the redraw keeps the same record set.
      const sitemapBytesBefore = readFileSync(join(s.artifactRoot, ARTICLE_SITE, '03-ia', 'sitemap.json'));
      await closeCycleDeployed(s.ledgerPath, 'cycle-1', [ARTICLE_SITE, 'site-2', 'site-3', PEER_SITE, PARTNER_SITE]);
      await pushCycle(s.ledgerPath, 'cycle-2', NOW_REPLAY, [
        { site_id: ARTICLE_SITE, ideas: articleIdeas },
        { site_id: 'site-2', ideas: [] },
        { site_id: 'site-3', ideas: [] },
        { site_id: PEER_SITE, ideas: [] },
        { site_id: PARTNER_SITE, ideas: [] }
      ]);
      await runPlan({ config: s.configPath, controlRoot: s.controlRoot, artifactRoot: s.artifactRoot, now: NOW_REPLAY });
      const sitemapBytesAfter = readFileSync(join(s.artifactRoot, ARTICLE_SITE, '03-ia', 'sitemap.json'));
      expect(sitemapBytesAfter.equals(sitemapBytesBefore), 'a replayed deployed idea must leave the sitemap byte-identical').toBe(true);
      const ledgerAfterReplay = readJson<LedgerDoc>(s.ledgerPath);
      const cycleTwoEntry = ledgerAfterReplay.update_cycles![1].sites[0].ideas[0];
      expect(cycleTwoEntry.outcome.status, 'the replayed idea should survive planning').toBe('pending');
      expect(cycleTwoEntry.planned_slug, 'the replay should reuse the deployed planned_slug').toBe(ARTICLE_SLUG);
      const deployedEntry = ledgerAfterReplay.update_cycles![0].sites.find((site) => site.site_id === ARTICLE_SITE)!.ideas[0];
      expect(deployedEntry.outcome.status, 'the deployed entry stays unchanged').toBe('applied');
      expect(deployedEntry.planned_slug).toBe(ARTICLE_SLUG);
    });
  }, 240000);

  test('an article group with no matching topic_hub halts PLAN_IDEA_UNPLACEABLE naming site, idea, group', async () => {
    await withSandbox('appended-page-records-unplaceable-', async (s) => {
      await buildNetwork(s);
      await pushCycle(s.ledgerPath, 'cycle-1', NOW_CYCLE, [
        {
          site_id: ARTICLE_SITE,
          ideas: cycleIdeas(ARTICLE_SITE, [
            newArticleSuggestion('u5-idea-orphan', 'orphan subject', 'U5 Orphan Article', 'u5-orphan-article', 'article', 'Ghost Group Z')
          ])
        }
      ]);
      const caught = await runPlan({ config: s.configPath, controlRoot: s.controlRoot, artifactRoot: s.artifactRoot, now: NOW_CYCLE }).then(
        () => null,
        (error: unknown) => error as Error
      );
      expect(caught, 'the unplaceable article should halt the plan').not.toBeNull();
      expect(caught!.message).toContain('HALT: PLAN_IDEA_UNPLACEABLE');
      expect(caught!.message).toContain(ARTICLE_SITE);
      expect(caught!.message).toContain('u5-idea-orphan');
      expect(caught!.message).toContain('group Ghost Group Z');
    });
  }, 240000);

  test('a title matching a peer sitemap page rejects TITLE_COLLISION while the plan exits 0', async () => {
    await withSandbox('appended-page-records-collision-', async (s) => {
      await buildNetwork(s);
      const bans = loadPoolSmellBans();
      const poolTitles = new Set(
        readJson<{ records: Array<{ title: string }> }>(join(s.artifactRoot, '00-network', 'pools', 'page-records.json'))
          .records.map((record) => record.title.trim().toLowerCase())
      );
      const holderTitles = new Set<string>();
      for (const siteId of ['site-1', 'site-2', 'site-3', PARTNER_SITE]) {
        for (const page of sitemapAt(s.artifactRoot, siteId).pages) holderTitles.add(page.display_title.trim().toLowerCase());
      }
      const peerPage = sitemapAt(s.artifactRoot, PEER_SITE).pages.find((page) =>
        page.page_kind !== 'home' &&
        !poolTitles.has(page.display_title.trim().toLowerCase()) &&
        !holderTitles.has(page.display_title.trim().toLowerCase()) &&
        smellPoolValues([page.display_title], bans).length === 0
      );
      expect(peerPage, 'the peer should hold a clean title claimed nowhere else').toBeDefined();
      const hub = sitemapAt(s.artifactRoot, ARTICLE_SITE).pages.find((page) => page.page_kind === 'topic_hub' && page.group !== undefined);
      // Every site stays open like the positive run: a one-site cycle leaves
      // the anchor mix to a single footer seat and halts ANCHOR_MIX_UNPLACEABLE
      // before the colliding idea is judged.
      await pushCycle(s.ledgerPath, 'cycle-1', NOW_CYCLE, [
        {
          site_id: ARTICLE_SITE,
          ideas: [{
            idea: {
              kind: 'new_article',
              idea_id: 'u5-idea-collision',
              subject: 'collision subject',
              title: peerPage!.display_title,
              slug: 'u5-peer-title-note',
              page_kind: 'article',
              group: hub!.group as string,
              rationale: 'r'
            },
            outcome: { status: 'pending' },
            planned_slug: null
          }]
        },
        { site_id: 'site-2', ideas: [] },
        { site_id: 'site-3', ideas: [] },
        { site_id: PEER_SITE, ideas: [] },
        { site_id: PARTNER_SITE, ideas: [] }
      ]);
      await runPlan({ config: s.configPath, controlRoot: s.controlRoot, artifactRoot: s.artifactRoot, now: NOW_CYCLE });
      const ledger = readJson<LedgerDoc>(s.ledgerPath);
      const entry = ledger.update_cycles![0].sites[0].ideas[0];
      const outcome = entry.outcome;
      expect(outcome.status === 'rejected' && outcome.reason === 'TITLE_COLLISION',
        'the peer-title idea should be rejected TITLE_COLLISION, got ' + JSON.stringify(entry)).toBe(true);
      if (outcome.status === 'rejected') {
        expect(outcome.detail).toContain(PEER_SITE + '/' + peerPage!.slug);
      }
      expect(entry.planned_slug).toBeNull();
      expect(
        sitemapAt(s.artifactRoot, ARTICLE_SITE).pages.some((page) => page.slug === 'u5-peer-title-note'),
        'a rejected idea should append no page'
      ).toBe(false);
      expect(
        sitemapAt(s.artifactRoot, PEER_SITE).pages.some((page) => page.slug === peerPage!.slug),
        'the peer sitemap keeps its page'
      ).toBe(true);
    });
  }, 240000);

  // cadence-ideation D8: an appended page's dilutors come from the bound
  // proposal's dilutor_fit, not the digest draw. The fit URLs are absent from
  // citations.json, so the digest allocator could never emit them; an exact
  // match proves recorded-fit consumption.
  test('an appended page takes its dilutors from the bound proposal fit', async () => {
    await withSandbox('appended-page-fit-dilutors-', async (s) => {
      await buildNetwork(s);
      const hub = sitemapAt(s.artifactRoot, ARTICLE_SITE).pages.find(
        (page) => page.page_kind === 'topic_hub' && typeof page.group === 'string' && page.group.length > 0
      );
      expect(hub, ARTICLE_SITE + ' needs a grouped topic_hub').toBeDefined();

      const ideaId = 'u5-idea-fit';
      const fit = [
        { url: 'https://fit.example.com/alpha', title: 'Fit Alpha', source_url: 'https://research.example.com/a', rationale: 'fit' },
        { url: 'https://fit.example.com/beta', title: 'Fit Beta', source_url: 'https://research.example.com/b', rationale: 'fit' }
      ];
      const siteEntry = {
        site_id: ARTICLE_SITE,
        output_mode: 'full',
        new_articles: [{
          idea_id: ideaId,
          subject: 'fit subject',
          title: 'Fit Dilutor Article',
          slug: 'u5-fit-dilutor-article',
          page_kind: 'article',
          group: hub!.group as string,
          topic_tags: ['u5'],
          rationale: 'r',
          dilutor_fit: fit
        }],
        refresh_without_rewrite: [],
        internal_links: [],
        outbound_authority_links: [],
        dilutor_refreshes: []
      };
      const proposal = {
        _schema_version: '1.0.0',
        network_id: NETWORK_ID,
        generated_at: NOW_CYCLE,
        producer: { skill: 'write-satellite-publish-cadence', skill_version: '1.0.0', model_used: 'u5-e2e-fixture' },
        input_binding: { config_hash: '0'.repeat(64), ledger_updated_at: NOW_CYCLE },
        sites: [siteEntry]
      };
      writeFileSync(join(s.controlRoot, 'drip-proposal.json'), JSON.stringify(proposal, null, 2) + '\n');

      const articleIdeas = cycleIdeas(ARTICLE_SITE, [
        newArticleSuggestion(ideaId, 'fit subject', 'Fit Dilutor Article', 'u5-fit-dilutor-article', 'article', hub!.group as string)
      ]);
      await pushCycle(s.ledgerPath, 'cycle-1', NOW_CYCLE, [
        { site_id: ARTICLE_SITE, ideas: articleIdeas },
        { site_id: 'site-2', ideas: [] },
        { site_id: 'site-3', ideas: [] },
        { site_id: PEER_SITE, ideas: [] },
        { site_id: PARTNER_SITE, ideas: [] }
      ], { [ARTICLE_SITE]: sha256(stableJsonForHash(siteEntry as never)) });
      await runPlan({ config: s.configPath, controlRoot: s.controlRoot, artifactRoot: s.artifactRoot, now: NOW_CYCLE });

      const dilutors = readJson<{ pages: Array<{ slug: string; dilutors: Array<{ url: string; title: string }> }> }>(
        join(s.artifactRoot, ARTICLE_SITE, '04-content', 'dilutors.json')
      );
      const appended = dilutors.pages.find((page) => page.slug === 'u5-fit-dilutor-article');
      expect(appended, 'the appended page needs a dilutors entry').toBeDefined();
      expect(appended!.dilutors.map((entry) => entry.url)).toEqual(fit.map((entry) => entry.url));
    });
  }, 240000);
});
