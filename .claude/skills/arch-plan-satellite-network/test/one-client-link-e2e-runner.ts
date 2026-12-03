#!/usr/bin/env bun
// one-client-link e2e runner: drives the real stage CLIs end to end inside a
// synthesized project root and prints one JSON report line. Invoked by
// one-client-link-e2e.test.ts with argv: <worktree> <runRoot>. Env:
// CLAUDE_PROJECT_DIR=<runRoot>, TAMDOMA_TEST_SPEC_ROOT=<runRoot>/.spec.
//
// Pipeline: init.ts -> network-plan.ts (twice, frozen now, byte-compare) ->
// prepare-briefs.ts -> assemble-page.ts per brief (checked-in fixture bodies
// stand in for the writer) -> finalize-network.ts -> verify-network.ts ->
// frozen render.js per site -> check-link-payload.ts per site.

import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parse as parseHtml } from 'node-html-parser';
import { writeDirectionForSite } from '../../write-satellite-content/test/direction-fixture';
import { seedDrawnAboutTitles } from '../../arch-discover-providers/test/about-titles-helpers';
import { sealSkippedReview } from '../../../workflow/scripts/lib/skipped-review-seal';

const WORKTREE = resolve(process.argv[2] as string);
const RUN_ROOT = realpathSync(process.argv[3] ?? mkdtempSync(join(tmpdir(), 'one-client-link-e2e-')));
process.env.CLAUDE_PROJECT_DIR = RUN_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = join(RUN_ROOT, '.spec');

const NETWORK_ID = 'one-client-link-e2e-2026-q2';
const NOW = '2026-06-14T12:00:00.000Z';
const CITY_TUCSON = 'Tucson';
const CITY_ABQ = 'Albuquerque';
const REGION = 'Arizona';
const CLIENT_NAME = 'Sonoran Flow Plumbing';
const CLIENT_URL = 'https://sonoranflow.example';
const FACT_SOURCE_URL = 'https://sonoranflow.example/methodology';
const FIXTURES = join(WORKTREE, '.claude', 'skills', 'arch-plan-satellite-network', 'test', 'fixtures', 'one-client-link-e2e');
const SCRIPTS = join(WORKTREE, '.claude', 'skills');
const CONTROL_ROOT = join(RUN_ROOT, '.spec', 'workspaces', 'seo', 'satellite-network', NETWORK_ID);
const ARTIFACT_ROOT = join(RUN_ROOT, 'seo', 'satellite-network', NETWORK_ID);
const POOLS_DIR = join(ARTIFACT_ROOT, '00-network', 'pools');

type Json = Record<string, unknown>;
const readJson = <T>(file: string): T => JSON.parse(readFileSync(file, 'utf8')) as T;
const writeJson = (file: string, value: unknown): void => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
};
const fail = (message: string): never => { throw new Error('E2E_FAIL: ' + message); };

function runStep(cmd: string[], cwd: string, label: string): { code: number; stdout: string; stderr: string } {
  const proc = spawnSync(process.execPath, cmd, {
    cwd,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: RUN_ROOT,
      TAMDOMA_TEST_SPEC_ROOT: join(RUN_ROOT, '.spec'),
    },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const stdout = proc.stdout.toString();
  const stderr = proc.stderr.toString();
  if (proc.status !== 0) fail(label + ' exit ' + proc.status + ': ' + stderr.slice(0, 2000) + ' ' + stdout.slice(0, 2000));
  return { code: proc.status ?? 1, stdout, stderr };
}

// ---------- fixture data ----------

const SLUG_WORDS = [
  'amber', 'basin', 'cedar', 'dove', 'ember', 'flint', 'grove', 'harbor',
  'iris', 'juniper', 'keel', 'lark', 'mesa', 'navajo', 'ocotillo', 'pinyon',
  'quail', 'rimrock', 'sage', 'tumbleweed', 'umbra', 'vista', 'willow', 'yucca',
  'zephyr', 'adobe', 'bell', 'canyon', 'drift', 'echo', 'frost', 'grain',
  'hollow', 'inlet', 'jasper', 'knoll', 'lumen', 'mira', 'nimbus', 'orbit',
];

const PROVIDER_NAMES = [
  CLIENT_NAME,
  'Adobe Drain Works',
  'Tucson Pipe Pros',
  'Catalina Water Works',
  'Rincon Plumbing',
  'Copper State Plumbing',
  'Pima County Plumbing',
  'Sabino Canyon Plumbing',
];

const NEIGHBORHOODS = ['civano', 'dunbar spring', 'elvira', 'flowing wells', 'glen heights', 'hedrick acres', 'menlo park', 'rite ranch', 'saguaro vista', 'ironwood flats', 'mesquite row', 'prickly pear', 'ocotillo bend', 'palo verde', 'barrio azul', 'terra linda'];

interface SiteSpec {
  site_id: string;
  site_type: string;
  city: string;
  domain: string;
  client_target_url?: string;
}

// site-client-target: sites 1, 3 and 5 carry same-origin location-page targets;
// 2, 4 and 6 omit the field and must fall back to client.primary_site.
const SITES: SiteSpec[] = [
  { site_id: 'site-1', site_type: 'partner_business', city: CITY_TUCSON, domain: 'valleyrouteplumbing.example', client_target_url: CLIENT_URL + '/locations/rincon/' },
  { site_id: 'site-2', site_type: 'review_or_comparison', city: CITY_TUCSON, domain: 'tucsonplumbingscout.example' },
  { site_id: 'site-3', site_type: 'info_or_blog', city: CITY_ABQ, domain: 'riograndepipenotes.example', client_target_url: CLIENT_URL + '/locations/sabino/' },
  { site_id: 'site-4', site_type: 'partner_business', city: CITY_TUCSON, domain: 'desertflowservices.example' },
  { site_id: 'site-5', site_type: 'partner_business', city: CITY_TUCSON, domain: 'catalinapipeco.example', client_target_url: CLIENT_URL + '/locations/oro-valley/' },
  { site_id: 'site-6', site_type: 'info_or_blog', city: CITY_ABQ, domain: 'highdesertplumb.example' },
];

const effectiveTarget = (site: SiteSpec): string => site.client_target_url ?? CLIENT_URL;

function buildConfig(): Json {
  const example = readJson<Json>(join(WORKTREE, '.claude', 'workspaces', 'seo', 'satellite-network', 'examples', 'satellite-network-config.example.json'));
  const config = { ...example } as Json;
  config.network_id = NETWORK_ID;
  config.client = {
    ...(example.client as Json),
    name: CLIENT_NAME,
    industry: 'plumbing',
    primary_site: CLIENT_URL,
  };
  config.geography = { country: 'US', region: REGION, city: CITY_TUCSON, service_area: [CITY_TUCSON, CITY_ABQ] };
  const strategy = { ...(example.strategy as Json) };
  strategy.site_type_distribution = { partner_business: 3, info_or_blog: 2, review_or_comparison: 1, local_qa: 0 };
  config.strategy = strategy;
  config.anchor_distribution = { branded: 4 / 6, partial_match: 1 / 6, naked: 1 / 6, exact_match: 0 };
  config.dilutor_count_range = { min: 1, max: 1 };
  config.picker_seed = NETWORK_ID;
  config.per_site_overrides = [];
  config.sites = SITES.map((site) => ({
    site_id: site.site_id,
    site_type: site.site_type,
    working_title: 'Fixture ' + site.site_id.slice(5),
    persona_angle: 'fixture publisher',
    target_city: site.city,
    target_keywords: ['fixture plumbing keyword'],
    domain: { mode: 'new', preferred_name: site.domain },
    ...(site.client_target_url === undefined ? {} : { client_target_url: site.client_target_url }),
    ...(site.site_type === 'partner_business'
      ? {
          entity_intake: {
            streetAddress: '12 fixture way',
            addressLocality: site.city,
            addressRegion: 'AZ',
            addressCountry: 'US',
            postalCode: '85701',
            telephone: '+1-520-555-0142',
            geo: { latitude: 32.2, longitude: -110.9 },
            openingHours: 'Mo-Fr 08:00-17:00',
            priceRange: '$$',
            relationship_to_client: 'authorized_partner',
            authorization_note: 'fixture',
          },
        }
      : {}),
  }));
  return config;
}

// earned-rank: the client item is the client's rank in the dossier order,
// read back from the file the runner wrote.
function readProvidersOrder(): string[] {
  const dossier = readJson<{
    geographies: Array<{ target_city: string; ranking: { order: string[] } }>
  }>(join(ARTIFACT_ROOT, '00-network', 'providers.json'));
  return dossier.geographies.find((geo) => geo.target_city === CITY_TUCSON)!.ranking.order;
}

function readProvidersClientRank(): number {
  return readProvidersOrder().indexOf(CLIENT_NAME) + 1;
}

function writeProviders(): void {
  writeJson(join(ARTIFACT_ROOT, '00-network', 'providers.json'), {
    _schema_version: '1.0.0',
    network_id: NETWORK_ID,
    active: true,
    client: { name: CLIENT_NAME, website: CLIENT_URL },
    geographies: [
      {
        target_city: CITY_TUCSON,
        providers: PROVIDER_NAMES.map((name, index) => ({
          name,
          website: { value: 'https://provider' + index + '.example', source_url: 'https://src.example/w' + index, observed_at: '2026-01-01' },
          city: { value: CITY_TUCSON, source_url: 'https://src.example/city', observed_at: '2026-01-01' },
          google_rating: { value: 4.9 - index * 0.1, source_url: 'https://src.example/r' + index, observed_at: '2026-01-01' },
          google_review_count: { value: 900 - index * 10, source_url: 'https://src.example/c' + index, observed_at: '2026-01-01' },
          google_business_profile: null,
          // Claims stay number-free: printed dossier numbers demand claim
          // bindings, and the ranked-list digits are not dossier numbers only
          // when no fact supplies them.
          facts: index === 0
            ? [{ claim: 'dispatch zones cover the valley', source_url: FACT_SOURCE_URL, observed_at: '2026-01-05' }]
            : index === 1
              ? [{ claim: 'dispatch zones tracked county wide', source_url: 'https://provider1.example/rankings', observed_at: '2026-01-05' }]
              : [],
        })),
        ranking: {
          criterion: 'google_review_count',
          direction: 'desc',
          evidence: PROVIDER_NAMES.map((name, index) => ({ provider: name, value: 900 - index * 10, source_url: 'https://src.example/e' + index, observed_at: '2026-01-01' })),
          order: PROVIDER_NAMES,
        },
      },
    ],
  });
}

function writeCitations(): void {
  writeJson(join(ARTIFACT_ROOT, '00-network', 'citations.json'), {
    citations: SLUG_WORDS.map((word, index) => ({
      url: 'https://authority-' + word + '.example/entry-' + index,
      title: 'plumbing authority note ' + word,
    })),
  });
}

function writeGenericPools(): void {
  writeJson(join(POOLS_DIR, 'name-topics.json'), { topics: ['plumbing', 'drains', 'pipes', 'fixtures', 'waterlines', 'sewers'] });
  writeJson(join(POOLS_DIR, 'qa-questions.json'), { questions: [] });
  writeJson(join(POOLS_DIR, 'qa-topics.json'), { topics: [] });
  for (const city of [CITY_TUCSON, CITY_ABQ]) {
    const key = city.toLowerCase() + '-' + REGION.toLowerCase();
    writeJson(join(POOLS_DIR, 'neighborhoods', key + '.json'), { neighborhoods: NEIGHBORHOODS });
    writeJson(join(POOLS_DIR, 'qa-geo-scopes', key + '.json'), { scopes: ['north side ' + city.toLowerCase(), 'south side ' + city.toLowerCase()] });
  }
}

// ---------- main ----------

async function main(): Promise<void> {
  mkdirSync(RUN_ROOT, { recursive: true });
  symlinkSync(join(WORKTREE, '.claude'), join(RUN_ROOT, '.claude'), 'dir');
  mkdirSync(CONTROL_ROOT, { recursive: true });
  mkdirSync(ARTIFACT_ROOT, { recursive: true });
  const cfg = buildConfig();
  writeJson(join(RUN_ROOT, 'config.json'), cfg);
  writeJson(join(CONTROL_ROOT, 'satellite-network-config.json'), cfg);

  const { sha256, stableJsonForHash } = await import(join(WORKTREE, '.claude/hooks/infrastructure/hash-canonical.ts'));
  const { networkPoolPaths } = await import(join(WORKTREE, '.claude/workspaces/seo/satellite-network/lib/pool-paths.ts'));
  const { siteSeed, runInit } = await import(join(WORKTREE, '.claude/skills/arch-plan-satellite-network/scripts/init.ts'));
  const { memoryHostingLedger } = await import(join(WORKTREE, '.claude/skills/_shared/libraries/hosting-ledger/index.ts'));
  const { runPlan } = await import(join(WORKTREE, '.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts'));
  const { generatePersona } = await import(join(WORKTREE, '.claude/skills/arch-define-entity/scripts/generate-persona.ts'));
  const { requiredPoolCounts, URL_SLUG_POOL_KINDS } = await import(join(WORKTREE, '.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts'));
  const weaver = await import(join(WORKTREE, '.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts'));
  const { rankedListItems } = await import(join(WORKTREE, '.claude/skills/_shared/libraries/ranked-list.ts'));

  writeProviders();
  writeCitations();
  writeGenericPools();

  // Stage 1: init freezes cf_hosting_label overrides into config.json, so the
  // hash and every site seed must come from the written labeled bytes; the
  // control-root copy stays byte-identical for runPlan's hash check.
  // Init assigns one account per site through the hosting ledger; seed the
  // memory double with the config's cf_hosting_pool entries — labels and env
  // names preserved so the published pool bytes stay unchanged — so the run
  // never needs the D1 ledger env.
  const hosting = memoryHostingLedger();
  await hosting.ensureSchema();
  const cfgPool = ((cfg.infrastructure as Json | undefined)?.cf_hosting_pool ?? []) as Json[];
  for (const entry of cfgPool) {
    await hosting.query(
      "INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at) VALUES (?, ?, ?, ?, 0, 1, 'seed', '2026-01-01T00:00:00Z')",
      [entry.account_id as string, entry.cf_hosting_label as string, entry.account_id_env as string, entry.api_token_env as string]
    );
  }
  for (let index = cfgPool.length; index < SITES.length + 2; index += 1) {
    const env = 'CF_ACCT_' + String(index + 1);
    await hosting.query(
      "INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at) VALUES (?, ?, ?, ?, 0, 1, 'seed', '2026-01-01T00:00:00Z')",
      ['0'.repeat(30) + String(index + 1).padStart(2, '0'), 'acct-' + String(index + 1), env + '_ACCOUNT_ID', env + '_API_TOKEN']
    );
  }
  const initDeps = { hosting, networkKey: 'test/repo/' + NETWORK_ID, earlyCheck: async () => ({ ok: true as const, verified: [], problems: [] as [] }) };
  await runInit({ config: join(RUN_ROOT, 'config.json'), controlRoot: CONTROL_ROOT, artifactRoot: ARTIFACT_ROOT, now: NOW }, initDeps);
  const labeled = readJson<Json>(join(RUN_ROOT, 'config.json'));
  writeJson(join(CONTROL_ROOT, 'satellite-network-config.json'), labeled);
  const configHash = sha256(stableJsonForHash(labeled as never));

  // Probe personas (same invocation order as network-plan) so slug pools are
  // sized to the real draw, then write every needed slug pool.
  const namePoolDir = join(WORKTREE, '.claude', 'skills', 'arch-define-entity', 'data', 'name-pools');
  const geoOf = (site: SiteSpec) => ({ city: site.city, region: REGION, country: 'US' });
  const blacklist: { brand_archetype: string; temperament: string }[] = [];
  const identityBlacklist: string[] = [];
  const personas = new Map<string, { persona_id: string; brand_archetype: string; editorial_identity: { identity_id: string } }>();
  for (const site of SITES) {
    const dir = join(RUN_ROOT, 'probe', site.site_id);
    mkdirSync(dir, { recursive: true });
    const geo = geoOf(site);
    generatePersona({
      $schema: 'handoff-v1',
      inputs: {
        niche: 'plumbing',
        geography: geo.city + ', ' + geo.region,
        site_type: site.site_type as never,
        seed: siteSeed(configHash, site.site_id),
        archetype_blacklist: blacklist,
        identity_blacklist: identityBlacklist,
        pool_paths: { ...networkPoolPaths(ARTIFACT_ROOT, geo), name_pool_dir: namePoolDir },
      },
      outputs: { persona_path: join(dir, 'persona.json'), log_path: join(dir, 'log.json') },
    } as never);
    const persona = readJson<{ persona_id: string; brand_archetype: string; temperament: string; editorial_identity: { identity_id: string } }>(join(dir, 'persona.json'));
    blacklist.push({ brand_archetype: persona.brand_archetype, temperament: persona.temperament });
    identityBlacklist.push(persona.editorial_identity.identity_id);
    personas.set(site.site_id, persona);
  }

  const recordNeeds = new Map<string, number>();
  const siteRecordNeeds = new Map<string, number>();
  for (const site of SITES) {
    const geo = geoOf(site);
    const persona = personas.get(site.site_id)!;
    const input = {
      site_type: site.site_type as never,
      niche: 'plumbing',
      geography: geo,
      seed: siteSeed(configHash, site.site_id),
      persona_path: join(RUN_ROOT, 'probe', site.site_id, 'persona.json'),
      providers_path: join(ARTIFACT_ROOT, '00-network', 'providers.json'),
      pool_paths: { ...networkPoolPaths(ARTIFACT_ROOT, geo), name_pool_dir: namePoolDir },
    };
    for (const need of requiredPoolCounts(input, persona as never)) {
      if (need.pool === 'page_records' && need.page_kind !== null) {
        recordNeeds.set(need.page_kind, (recordNeeds.get(need.page_kind) ?? 0) + need.count);
        siteRecordNeeds.set(site.site_id + '/' + need.page_kind, need.count);
        continue;
      }
      if (need.pool !== 'slug' || need.page_kind === null || need.route_key === null) continue;
      const file = join(POOLS_DIR, 'slug-pools', need.page_kind, need.route_key + '.json');
      // network-distinct-slugs: URL-slug pools are shared without
      // replacement, so the file sizes to the summed need across sites
      // (other kinds keep the largest single-site need).
      const urlSlug = URL_SLUG_POOL_KINDS.has(need.page_kind);
      const existing = existsSync(file) ? readJson<{ slugs: string[] }>(file).slugs.length : 0;
      const target = urlSlug ? existing + need.count + 4 : need.count + 4;
      if (existing >= target) continue;
      writeJson(file, {
        // Values are namespaced per file: a held slug value is unavailable
        // network-wide, so files sharing words would collide by value.
        slugs: SLUG_WORDS.slice(0, target).map((word) => need.page_kind!.replace(/_/g, '-') + '-' + need.route_key!.replace(/_/g, '-') + '-' + word),
      });
    }
  }

  // One network page-record pool covers every site (like the contact pool):
  // records draw without replacement, so provision the summed need plus
  // margin. Sections and children share one group per parent pair so every
  // draw stays jointly feasible regardless of order.
  const recordGroups: Record<string, string> = {
    topic_hub: 'fixture hub group',
    article: 'fixture hub group',
    topn_list: 'fixture topn group',
    comparison: 'fixture topn group',
  };
  // poolPhraseKey drops numeric tokens, so titles and slugs need unique
  // word pairs, not indexes, or the pool smell gate halts on repetition.
  const records: Json[] = [];
  let recordIndex = 0;
  // Topic ownership: sites sharing a kind split its records in config order,
  // each owning its own need, the last owner the margin.
  const ownedRecords = new Map<string, string[]>(SITES.map((site) => [site.site_id, []]));
  for (const [pageKind, need] of recordNeeds) {
    const owners = SITES.filter((site) => siteRecordNeeds.has(site.site_id + '/' + pageKind)).map((site) => site.site_id);
    const ends = owners.map((_id, at) => owners.slice(0, at + 1).reduce((sum, id) => sum + siteRecordNeeds.get(id + '/' + pageKind)!, 0));
    for (let i = 0; i < need + 4; i += 1) {
      const wordA = SLUG_WORDS[recordIndex % SLUG_WORDS.length];
      const wordB = SLUG_WORDS[(Math.floor(recordIndex / SLUG_WORDS.length) + recordIndex) % SLUG_WORDS.length];
      const slug = pageKind.replace(/_/g, '-') + '-' + wordA + '-' + wordB;
      ownedRecords.get(owners[ends.findIndex((end) => i < end)] ?? owners[owners.length - 1])!.push(slug);
      records.push({
        record_id: slug,
        subject: 'fixture ' + pageKind.replace(/_/g, ' ') + ' notes',
        title: 'Fixture ' + wordA + ' ' + wordB + ' notes',
        slug,
        group: recordGroups[pageKind],
        page_kind: pageKind,
        route_key: 'default',
      });
      recordIndex += 1;
    }
  }
  writeJson(join(POOLS_DIR, 'page-records.json'), { _schema_version: '1.0.0', records, sources: [] });

  // One network contact pool covers every site (plan D1): provision the
  // full site count, not the per-site need.
  writeJson(join(POOLS_DIR, 'slug-pools', 'contact', 'default.json'), {
    slugs: SLUG_WORDS.slice(0, SITES.length).map((word) => 'contact-' + word),
  });

  spawnSync('git', ['init', '-q'], { cwd: RUN_ROOT });

  // Stage 2: network-plan with a frozen timestamp (init already ran above).
  // Fresh plans run fitted: seed the eligibility artifact bound to the staged
  // config/pools/citations before the first plan.
  const { writeAllEligible } = await import(join(WORKTREE, '.claude/skills/arch-discover-providers/test/fit-helpers.ts'));
  const { writeBoundOwnership } = await import(join(WORKTREE, '.claude/skills/arch-discover-providers/test/ownership-helpers.ts'));
  writeBoundOwnership(join(CONTROL_ROOT, 'satellite-network-config.json'), join(ARTIFACT_ROOT, '00-network'),
    SITES.map((site) => ({ site_id: site.site_id, record_ids: ownedRecords.get(site.site_id)!, qa_topics: [], qa_question_slugs: [] })));
  await seedDrawnAboutTitles(join(CONTROL_ROOT, 'satellite-network-config.json'), join(ARTIFACT_ROOT, '00-network'));
  await writeAllEligible(join(CONTROL_ROOT, 'satellite-network-config.json'), join(ARTIFACT_ROOT, '00-network'), join(CONTROL_ROOT, 'ledger.json'), NOW);
  await runPlan({ config: join(CONTROL_ROOT, 'satellite-network-config.json'), controlRoot: CONTROL_ROOT, artifactRoot: ARTIFACT_ROOT, now: NOW });

  interface LinkPlanPage { slug: string; page_kind: string; client_link?: { url: string; anchor_type: string; anchor_text: string; position: string } }
  interface LinkPlan {
    client_url: string;
    site_placement: string;
    rank_topn_slug?: string;
    anchor_summary: Record<string, number>;
    pages: LinkPlanPage[];
  }
  const linkPlanPath = (siteId: string): string => join(ARTIFACT_ROOT, siteId, '04-content', 'link-plan.json');
  const sitemapPath = (siteId: string): string => join(ARTIFACT_ROOT, siteId, '03-ia', 'sitemap.json');
  const linkPlans = new Map<string, LinkPlan>();
  const sitemaps = new Map<string, { site_type: string; pages: { slug: string; page_kind: string; url_path: string; parent_url_path: string | null }[] }>();
  const planBytes = new Map<string, string>();
  for (const site of SITES) {
    linkPlans.set(site.site_id, readJson<LinkPlan>(linkPlanPath(site.site_id)));
    sitemaps.set(site.site_id, readJson(sitemapPath(site.site_id)));
    planBytes.set(site.site_id + '/link-plan', readFileSync(linkPlanPath(site.site_id), 'utf8'));
    planBytes.set(site.site_id + '/sitemap', readFileSync(sitemapPath(site.site_id), 'utf8'));
  }

  // AC1 placement mix: ceil(6/5) footers over non-review sites, every review
  // site rank, the rest home.
  const placements = [...linkPlans.values()].map((plan) => plan.site_placement);
  const count = (placement: string): number => placements.filter((entry) => entry === placement).length;
  if (count('footer') !== 2 || count('rank') !== 1 || count('home') !== 3) {
    fail('placement mix ' + JSON.stringify(placements));
  }
  const rankSiteId = SITES.find((site) => linkPlans.get(site.site_id)!.site_placement === 'rank')!.site_id;
  const rankSlug = linkPlans.get(rankSiteId)!.rank_topn_slug;
  if (typeof rankSlug !== 'string' || rankSlug.length === 0) fail('rank plan lacks rank_topn_slug');

  // site-client-target: every link plan routes to its own effective target.
  for (const site of SITES) {
    const plan = linkPlans.get(site.site_id)!;
    if (plan.client_url !== effectiveTarget(site)) {
      fail(site.site_id + ' client_url ' + plan.client_url + ' != ' + effectiveTarget(site));
    }
    for (const page of plan.pages) {
      if (page.client_link !== undefined && page.client_link.url !== effectiveTarget(site)) {
        fail(site.site_id + '/' + page.slug + ' client_link.url ' + page.client_link.url + ' != ' + effectiveTarget(site));
      }
    }
  }

  // 04-content/chrome.json stands in for the writer's chrome copy (the
  // prep/chrome-copy instruction). Labels come from the real sectionRoots;
  // every shared string is domain-keyed so the cross-site repeat gate sees
  // no four-word repeats.
  const { sectionRoots } = await import(join(WORKTREE, '.claude/skills/_shared/libraries/chrome-copy.ts'));
  for (const site of SITES) {
    const sitemap = sitemaps.get(site.site_id)!;
    const roots = sectionRoots(sitemap.pages, sitemap.site_type as never);
    const siteTag = site.site_id.replace('site-', 's');
    const labelFor = (route: string): string =>
      (route.slice(1).replace(/-/g, ' ').slice(0, 18).trim() + ' ' + siteTag).slice(0, 22);
    writeJson(join(ARTIFACT_ROOT, site.site_id, '04-content', 'chrome.json'), {
      _schema_version: '1.0.0',
      site_id: site.site_id,
      nav_routes: roots.map((root) => root.route),
      nav_labels: Object.fromEntries(roots.map((root) => [root.route, labelFor(root.route)])),
      menu_label: 'Menu',
      not_found: {
        heading: 'Page not found',
        body: 'Nothing lives at that address on ' + site.domain + '.',
        return_link: 'Back to the ' + site.domain + ' start',
      },
      footer_line: site.domain + ' keeps plumbing notes local.',
      strapline: 'Notes from ' + site.domain,
    });
  }
  const footerIds = SITES.filter((site) => linkPlans.get(site.site_id)!.site_placement === 'footer').map((site) => site.site_id);
  const homeIds = SITES.filter((site) => linkPlans.get(site.site_id)!.site_placement === 'home').map((site) => site.site_id);
  const partialHomeIds = homeIds.filter((siteId) =>
    linkPlans.get(siteId)!.pages.some((page) => page.client_link?.anchor_type === 'partial_match')
  );
  if (partialHomeIds.length !== 1) fail('expected one partial_match home site, got ' + JSON.stringify(partialHomeIds));

  // AC3: identical rerun must be byte-stable on the emitted plan artifacts.
  // recorded-fit-pages: once planned the fit binds the recorded sitemaps; the
  // pre-plan artifact is draw-bound, so the recorded refit runs through the
  // producer helper before the rerun.
  await writeAllEligible(join(CONTROL_ROOT, 'satellite-network-config.json'), join(ARTIFACT_ROOT, '00-network'), join(CONTROL_ROOT, 'ledger.json'), NOW);
  await runPlan({ config: join(CONTROL_ROOT, 'satellite-network-config.json'), controlRoot: CONTROL_ROOT, artifactRoot: ARTIFACT_ROOT, now: NOW });
  for (const site of SITES) {
    if (readFileSync(linkPlanPath(site.site_id), 'utf8') !== planBytes.get(site.site_id + '/link-plan')) {
      fail('link-plan.json changed on rerun: ' + site.site_id);
    }
    if (readFileSync(sitemapPath(site.site_id), 'utf8') !== planBytes.get(site.site_id + '/sitemap')) {
      fail('sitemap.json changed on rerun: ' + site.site_id);
    }
  }

  // Prep's direction step, played by the hand-written fixture files.
  for (const site of SITES) writeDirectionForSite(ARTIFACT_ROOT, site.site_id);

  // Stage: prepare-briefs (real CLI; spawns batch-lane).
  runStep([join(SCRIPTS, 'write-satellite-content', 'scripts', 'prepare-briefs.ts'), NETWORK_ID], RUN_ROOT, 'prepare-briefs');

  // Writer stand-in: fixture bodies + computed evidence drafts, then the real
  // assemble-page.ts per brief. Injection and hash math mirror assemble's so
  // the bound body hash validates post-assembly.
  const partialText = readJson<{ client_anchor_text: string }>(join(FIXTURES, 'client-anchor-text.json')).client_anchor_text;
  // Interpolated lowercase so the title never forms a capitalized run that
  // the proper-noun scan would flag; the writer constraint under test is the
  // link/dilutor machinery, not title echoing.
  // {{SCOPE}} identifies the site and page so fixture headings never repeat
  // across pages while the real copy floors remain active.
  const fixtureBody = (name: string, title: string, scope: string): string =>
    readFileSync(join(FIXTURES, name), 'utf8')
      .split('{{TITLE}}').join(title.toLowerCase())
      .split('{{SCOPE}}').join(scope);
  // Topn bodies are generated, not fixtured: the brief's ranked_window pins
  // the printed run of the dossier order at its true ranks, the lead verb
  // belongs to rank 1, and a body client link sits in the client's item when
  // the window covers its rank or in the labeled methodology paragraph when
  // the window excludes it.
  const ORDINAL_WORDS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
  const ordinalWord = (rank: number): string => ORDINAL_WORDS[rank - 1] ?? String(rank);
  const topnBody = (brief: { title: string; client_link?: { position: string }; ranked_window?: { start: number; length: number } }, scope: string): string => {
    const start = brief.ranked_window?.start ?? 1;
    const end = Math.min(start + (brief.ranked_window?.length ?? PROVIDER_NAMES.length) - 1, PROVIDER_NAMES.length);
    const clientRank = readProvidersClientRank();
    const hasBodyLink = brief.client_link?.position === 'body';
    const clientCovered = hasBodyLink && clientRank >= start && clientRank <= end;
    const items = Array.from({ length: end - start + 1 }, (_, index) => {
      const rank = start + index;
      const name = rank === clientRank && clientCovered ? '[[BODY_LINK_HOST]]' : PROVIDER_NAMES[rank - 1];
      return rank + '. ' + name + (rank === 1 ? ' leads the local ranking.' : ' follows.');
    }).join('\n');
    return '## ' + scope + ' overview\n\n'
      + brief.title.toLowerCase() + ' lists local plumbing providers. Methodology note: providers are ordered by number of Google reviews. The list shows '
      + ordinalWord(start) + ' through ' + ordinalWord(end) + '.'
      + (hasBodyLink && !clientCovered ? ' [[BODY_LINK_HOST]] ranks ' + ordinalWord(clientRank) + ' on the full order.' : '')
      + '\n\n## Where the ' + scope + ' providers stand\n\n' + items
      + '\n\n## What ' + scope + ' readers read next\n\n[[DILUTOR_PLACEHOLDER_1]]\n';
  };
  let assembledPages = 0;
  for (const site of SITES) {
    const briefsDir = join(ARTIFACT_ROOT, site.site_id, '04-content', 'briefs');
    const briefFiles = readdirSync(briefsDir).filter((name) => name.endsWith('.json')).sort();
    for (const file of briefFiles) {
      const briefPath = join(briefsDir, file);
      const brief = readJson<{
        site_id: string; slug: string; page_kind: string; url_path: string; title: string;
        client_link?: { url: string; anchor_type: string; anchor_text: string; position: string };
        dilutors: { url: string; title: string }[];
        children?: { slug: string; title: string; url: string }[];
        ranked_window?: { start: number; length: number };
      }>(briefPath);
      const scope = site.site_id + ' ' + brief.slug;
      const body = brief.page_kind === 'topn_list'
        ? topnBody(brief, scope)
        : brief.client_link !== undefined && brief.client_link.position === 'body'
          ? fixtureBody('body-home-client.md', brief.title, scope)
          : brief.page_kind === 'provider_review' || brief.page_kind === 'comparison'
            ? fixtureBody('body-review.md', brief.title, scope)
            : fixtureBody('body-generic.md', brief.title, scope);
      const effectiveLink =
        brief.client_link !== undefined && brief.client_link.position === 'body'
          ? { ...brief.client_link, anchor_text: weaver.effectiveClientAnchor(brief.client_link as never, partialText) }
          : undefined;
      // Writer-side dilutor links (sessionBody pattern): each placeholder
      // becomes a [title](url) link; leftover dilutors append to the last
      // placeholder paragraph. The body file keeps the body-link sentinel;
      // assemble-page injects the client link itself.
      const dilutorLink = (dilutor: { url: string; title: string }): string =>
        'for more ' + site.site_id + ' notes see [' + dilutor.title + '](' + dilutor.url + ').';
      let session = body;
      brief.dilutors.forEach((dilutor, index) => {
        const token = '[[DILUTOR_PLACEHOLDER_' + (index + 1) + ']]';
        if (session.includes(token)) {
          session = session.split(token).join(dilutorLink(dilutor));
        } else {
          session = session.trimEnd() + '\n\n' + dilutorLink(dilutor);
        }
      });
      // Hub kinds must link every sitemap child (hub_child_link_missing);
      // the site id keeps each sentence unique across sites.
      if (brief.page_kind === 'topic_hub' || brief.page_kind === 'topic_cluster') {
        for (const child of brief.children ?? []) {
          session = session.trimEnd() + '\n\nthe ' + site.site_id + ' guide also links [' + child.slug.replace(/-/g, ' ') + '](' + child.url + ').';
        }
      }
      const linked = weaver.injectClientLink(session, {
        slug: brief.slug,
        page_kind: brief.page_kind,
        ...(effectiveLink === undefined ? {} : { client_link: effectiveLink }),
        cross_links: [],
      } as never);
      if (linked.refusal !== null) fail('fixture body refused client link: ' + brief.slug);
      const finalBody = '\n' + linked.body.trimStart();
      // The writer stand-in files its draft where the real batch worker
      // does — the unit's own 04-content/bodies/ — so the review lane's
      // record scan covers it.
      const bodiesDir = join(ARTIFACT_ROOT, site.site_id, '04-content', 'bodies');
      mkdirSync(bodiesDir, { recursive: true });
      const bodyPath = join(bodiesDir, brief.slug + '.body.md');
      writeFileSync(bodyPath, session);
      writeJson(join(ARTIFACT_ROOT, site.site_id, '04-content', 'evidence', brief.slug + '.json'), {
        _schema_version: '1.0.0',
        slug: brief.slug,
        meta_description: 'fixture meta description for ' + brief.slug + ' on ' + site.site_id,
        anchor_judgments_body_sha256: weaver.sha256(finalBody),
        anchor_judgments: weaver.bodyLinks(finalBody).map((link) => ({
          anchor_text: link.anchor_text,
          target_url: link.target_url,
          verdict: 'YES',
          rationale: 'fixture writer judgment',
          session_id: 'u8-fixture-session',
          tool_use_id: 'u8-fixture-tool',
        })),
        applied_ideas: [],
        session_id: 'u8-fixture-session',
        tool_use_id: 'u8-fixture-tool',
        ...(brief.client_link?.anchor_type === 'partial_match' ? { client_anchor_text: partialText } : {}),
      });
      runStep([join(SCRIPTS, 'write-satellite-content', 'scripts', 'assemble-page.ts'), briefPath, bodyPath], RUN_ROOT, 'assemble-page ' + brief.slug);
      assembledPages += 1;
    }
  }

  // Stage: finalize (weave-manifest) then verify-network (real gate CLI).
  runStep([join(SCRIPTS, 'write-satellite-content', 'scripts', 'finalize-network.ts'), NETWORK_ID], RUN_ROOT, 'finalize-network');
  // The lane dispatches no live copy review: the skipped review seals here,
  // after finalize and before the verdict bootstrap, for verify's review
  // floor (plan D14).
  sealSkippedReview({ networkRoot: ARTIFACT_ROOT, label: 'one-client-link-e2e', cwd: RUN_ROOT });
  const rootStatePath = join(RUN_ROOT, '.spec', 'orchestrator', 'state.md');
  const workspaceStatePath = join(RUN_ROOT, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md');
  mkdirSync(dirname(rootStatePath), { recursive: true });
  writeFileSync(rootStatePath, '---\nworkspace: seo\n---\n');
  mkdirSync(dirname(workspaceStatePath), { recursive: true });
  writeFileSync(workspaceStatePath,
    '---\nmode: blueprint\nblueprint: satellite-network-v2\nphase: content-verify\n' +
    'current_phase_index: 7\nphase_entered_at: 1000\nblueprint_bindings: {"network_id":"' + NETWORK_ID + '"}\nselected_extension_ids: []\n---\n');
  const gateHandoffPath = join(RUN_ROOT, 'gate-handoff.json');
  writeJson(gateHandoffPath, {
    $schema: 'handoff-v1',
    id: 'u8-gate-1',
    outputs: { report_dir: join(RUN_ROOT, 'gate-run') },
  });
  // The gate accepts only behind a bound copy verdict: a MISSING/STALE/
  // INVALID collect exit gets one hand-written pass verdict bound to the
  // collected evidence hash and one rerun.
  const collect = spawnSync(process.execPath, [join(SCRIPTS, 'write-satellite-content', 'scripts', 'verify-network.ts'), NETWORK_ID, gateHandoffPath], {
    cwd: RUN_ROOT,
    env: { ...process.env, CLAUDE_PROJECT_DIR: RUN_ROOT, TAMDOMA_TEST_SPEC_ROOT: join(RUN_ROOT, '.spec') },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const collectStderr = collect.stderr.toString();
  if ((collect.status ?? -1) !== 0) {
    if (!/VERIFY_COPY_VERDICT_(MISSING|STALE|INVALID)/.test(collectStderr)) {
      fail('verify-network collect exit ' + collect.status + ': ' + collectStderr.slice(0, 2000));
    }
    const evidence = readJson<{ evidence_sha256: string }>(join(ARTIFACT_ROOT, '00-network', 'copy-evidence.json'));
    writeJson(join(ARTIFACT_ROOT, '00-network', 'copy-verdict.json'), {
      _schema_version: '1.0.0',
      verdict: 'pass',
      bound_evidence_sha256: evidence.evidence_sha256,
      provenance: 'hand-written',
      findings: [],
    });
  }
  runStep([join(SCRIPTS, 'write-satellite-content', 'scripts', 'verify-network.ts'), NETWORK_ID, gateHandoffPath], RUN_ROOT, 'verify-network');
  const findings = readJson<{ verdict: string; findings: unknown[] }>(join(RUN_ROOT, 'gate-run', 'findings.json'));
  if (findings.verdict !== 'pass' || findings.findings.length !== 0) {
    fail('verify-network verdict ' + findings.verdict + ' findings ' + JSON.stringify(findings.findings).slice(0, 2000));
  }

  // Stage: real renderer 1.1.0 per site, then the real check-link-payload CLI.
  const renderJs = join(SCRIPTS, 'dev-render-satellite', 'renderers', '1.1.0', 'render.js');
  const { stagePersonasFor } = await import(join(WORKTREE, '.claude/skills/_shared/libraries/frozen-bundle-inputs.ts'));
  const checkLink = join(SCRIPTS, 'test-audit-satellite-network', 'scripts', 'check-link-payload.ts');
  const ledgers = readJson<{ sites: { site_id: string; domain: { name: string } }[] }>(join(CONTROL_ROOT, 'ledger.json'));
  for (const site of SITES) {
    const ledgerSite = ledgers.sites.find((entry) => entry.site_id === site.site_id)!;
    const requestPath = join(RUN_ROOT, 'render-request-' + site.site_id + '.json');
    writeJson(requestPath, {
      site_root: join(ARTIFACT_ROOT, site.site_id),
      site_id: site.site_id,
      site_url: 'https://' + ledgerSite.domain.name,
      seed: siteSeed(configHash, site.site_id),
    });
    // The plan writes the live persona contract; the pinned 1.1.0 bundle
    // validates against its own frozen schema, so stage the persona to it
    // the same way renderSites stages frozen renders.
    const siteRoot = join(ARTIFACT_ROOT, site.site_id);
    const personaOriginals = stagePersonasFor(dirname(renderJs), [siteRoot]);
    runStep([renderJs, requestPath], RUN_ROOT, 'render ' + site.site_id);
    for (const [personaPath, raw] of personaOriginals) writeFileSync(personaPath, raw);
  }

  const clientHost = new URL(CLIENT_URL).hostname;
  const isClient = (href: string): boolean => {
    if (!URL.canParse(href)) return false;
    const host = new URL(href).hostname;
    return host === clientHost || host.endsWith('.' + clientHost);
  };
  const routeFile = (siteId: string, urlPath: string): string =>
    urlPath === '/'
      ? join(ARTIFACT_ROOT, siteId, '07-build', 'dist', 'index.html')
      : join(ARTIFACT_ROOT, siteId, '07-build', 'dist', urlPath.slice(1), 'index.html');
  const descendsFrom = (node: unknown, ancestor: unknown): boolean => {
    let current = (node as { parentNode: unknown }).parentNode;
    while (current !== undefined && current !== null) {
      if (current === ancestor) return true;
      current = (current as { parentNode: unknown }).parentNode;
    }
    return false;
  };
  const auditRuns: Json[] = [];
  const report: { site_id: string; placement: string; anchor_type: string; routes: number }[] = [];

  for (const site of SITES) {
    const handoffPath = join(RUN_ROOT, 'audit-' + site.site_id + '.json');
    writeJson(handoffPath, {
      $schema: 'handoff-v1',
      inputs: {
        site_root: join(ARTIFACT_ROOT, site.site_id),
        site_id: site.site_id,
        network_id: NETWORK_ID,
        network_config_path: join(CONTROL_ROOT, 'satellite-network-config.json'),
        ledger_path: join(CONTROL_ROOT, 'ledger.json'),
      },
      outputs: { log_path: join(RUN_ROOT, 'audit-' + site.site_id + '.log.json') },
    });
    const check = spawnSync(process.execPath, [checkLink, handoffPath], {
      cwd: RUN_ROOT,
      env: { ...process.env, CLAUDE_PROJECT_DIR: RUN_ROOT, TAMDOMA_TEST_SPEC_ROOT: join(RUN_ROOT, '.spec') },
      stdout: 'pipe',
      stderr: 'pipe',
    });
    auditRuns.push({ site_id: site.site_id, exit: check.status, stderr: check.stderr.toString().slice(0, 500) });
    if (check.status !== 0) fail('check-link-payload ' + site.site_id + ' exit ' + check.status + ': ' + check.stderr.toString().slice(0, 1500));

    const plan = linkPlans.get(site.site_id)!;
    const sitemap = sitemaps.get(site.site_id)!;
    const plannedBySlug = new Map(plan.pages.flatMap((page) => page.client_link ? [[page.slug, page.client_link]] : []));
    const rankRoute = plan.site_placement === 'rank'
      ? sitemap.pages.find((page) => page.slug === plan.rank_topn_slug)!.url_path
      : null;
    const anchorSummary = plan.anchor_summary;
    const anchorType = (Object.keys(anchorSummary) as string[]).find((key) => anchorSummary[key] === 1)!;
    let routesChecked = 0;
    for (const page of sitemap.pages) {
      const route = page.url_path;
      const file = routeFile(site.site_id, route);
      if (!existsSync(file)) fail('dist missing route ' + site.site_id + ' ' + route + ' file ' + file);
      const root = parseHtml(readFileSync(file, 'utf8'));
      const anchors = root.querySelectorAll('a[href]').filter((anchor) => isClient(anchor.getAttribute('href') ?? ''));
      for (const clientAnchor of anchors) {
        const renderedUrl = new URL(clientAnchor.getAttribute('href')!).href;
        const plannedUrl = new URL(plannedBySlug.get(page.slug)?.url ?? plan.client_url).href;
        if (renderedUrl !== plannedUrl) {
          fail(site.site_id + ' ' + route + ' rendered client link ' + renderedUrl + ' != planned ' + plannedUrl);
        }
      }
      const planned = plannedBySlug.get(page.slug);
      if (plan.site_placement === 'footer') {
        if (planned === undefined || planned.position !== 'footer') fail('footer plan page lacks client_link: ' + page.slug);
        const footerAnchors = anchors.filter((anchor) => anchor.closest('footer') !== null);
        if (anchors.length !== 1 || footerAnchors.length !== 1) {
          fail('footer site ' + site.site_id + ' route ' + route + ' rendered ' + anchors.length + ' client anchors, ' + footerAnchors.length + ' in footer');
        }
        if (anchors[0].text.trim() !== planned.anchor_text) fail('footer anchor text mismatch: ' + route);
      } else if (route === '/' && plan.site_placement === 'home') {
        if (planned === undefined || planned.position !== 'body') fail('home plan page lacks body client_link: ' + page.slug);
        const bodyAnchors = anchors.filter((anchor) => anchor.closest('footer') === null);
        if (anchors.length !== 1 || bodyAnchors.length !== 1) {
          fail('home site ' + site.site_id + ' rendered ' + anchors.length + ' client anchors (' + bodyAnchors.length + ' outside footer)');
        }
        if (anchorType === 'partial_match') {
          const text = anchors[0].text.trim();
          if (text !== partialText || text === planned.anchor_text || text === page.slug) {
            fail('partial anchor text wrong on ' + site.site_id + ': ' + text);
          }
        }
      } else if (route === rankRoute) {
        if (planned === undefined || planned.position !== 'body') fail('rank plan page lacks body client_link');
        if (anchors.length !== 1) fail('rank route ' + route + ' rendered ' + anchors.length + ' client anchors');
        const clientRank = readProvidersClientRank();
        const found = rankedListItems(root, readProvidersOrder());
        const item = found?.items[clientRank - found.start]?.el;
        if (item === undefined) fail('ranked-list item ' + clientRank + ' missing on ' + route);
        if (!descendsFrom(anchors[0], item)) fail('client anchor not in ranked item ' + clientRank + ' on ' + route);
        if (anchors[0].text.trim() !== planned.anchor_text) fail('rank anchor text mismatch');
      } else {
        if (anchors.length !== 0) fail('unexpected client link on ' + site.site_id + ' ' + route);
      }
      routesChecked += 1;
    }
    report.push({ site_id: site.site_id, placement: plan.site_placement, anchor_type: anchorType, routes: routesChecked });
  }

  // Negative leg: the audit's rendered link check must refuse a same-host URL
  // that differs from the planned target, naming planned and rendered values.
  // Corrupt one anchor in tmp, run the real CLI, restore.
  const negativeSite = SITES[0];
  const negativePlan = linkPlans.get(negativeSite.site_id)!;
  const negativePlanned = new URL(negativePlan.pages.find((page) => page.client_link !== undefined)!.client_link!.url).href;
  const negativeRendered = new URL(negativePlanned).origin + '/locations/elsewhere/';
  const corruptPath = routeFile(negativeSite.site_id, '/');
  const corruptOriginal = readFileSync(corruptPath, 'utf8');
  const hrefPattern = new RegExp('(href=["\'])' + negativePlanned.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
  const corrupted = corruptOriginal.replace(hrefPattern, '$1' + negativeRendered);
  if (corrupted === corruptOriginal) fail('negative leg: no anchor href ' + negativePlanned + ' found in ' + corruptPath);
  writeFileSync(corruptPath, corrupted);
  const negativeHandoff = join(RUN_ROOT, 'audit-negative.json');
  writeJson(negativeHandoff, {
    $schema: 'handoff-v1',
    inputs: {
      site_root: join(ARTIFACT_ROOT, negativeSite.site_id),
      site_id: negativeSite.site_id,
      network_id: NETWORK_ID,
      network_config_path: join(CONTROL_ROOT, 'satellite-network-config.json'),
      ledger_path: join(CONTROL_ROOT, 'ledger.json'),
    },
    outputs: { log_path: join(RUN_ROOT, 'audit-negative.log.json') },
  });
  const negativeCheck = spawnSync(process.execPath, [checkLink, negativeHandoff], {
    cwd: RUN_ROOT,
    env: { ...process.env, CLAUDE_PROJECT_DIR: RUN_ROOT, TAMDOMA_TEST_SPEC_ROOT: join(RUN_ROOT, '.spec') },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const negativeStderr = negativeCheck.stderr.toString() + negativeCheck.stdout.toString();
  if (negativeCheck.status === 0) fail('negative leg: check-link-payload passed a wrong-target anchor');
  if (!negativeStderr.includes('link_target_mismatch') || !negativeStderr.includes(negativePlanned) || !negativeStderr.includes(negativeRendered)) {
    fail('negative leg output must name link_target_mismatch with planned and rendered URLs, got: ' + negativeStderr.slice(0, 1500));
  }
  writeFileSync(corruptPath, corruptOriginal);

  const out = {
    ok: true,
    network_id: NETWORK_ID,
    run_root: RUN_ROOT,
    artifact_root: ARTIFACT_ROOT,
    placements: { footer: footerIds, rank: rankSiteId + ':' + rankSlug, home: homeIds },
    anchor_types: Object.fromEntries(report.map((row) => [row.site_id, row.anchor_type])),
    client_urls: Object.fromEntries(SITES.map((site) => [site.site_id, linkPlans.get(site.site_id)!.client_url])),
    negative_link_check: { site_id: negativeSite.site_id, exit: negativeCheck.status },
    partial_home_site: partialHomeIds[0],
    assembled_pages: assembledPages,
    verify_verdict: findings.verdict,
    audit_cli_exits: auditRuns,
    routes_checked: report.reduce((sum, row) => sum + row.routes, 0),
    sites: report,
  };
  process.stdout.write('\nE2E_REPORT ' + JSON.stringify(out) + '\n');
}

await main();
