import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { afterAll, describe, expect, test } from 'bun:test';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { networkArtifactRoot, networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { updateNetworkLedger, writeSiteDomain, type NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import type { SatelliteNetworkConfig, SiteDomainConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { networkPoolPaths, geoKey, slugify } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import type { SiteGeography } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import type { PageRecord } from '../../../workspaces/seo/satellite-network/lib/page-records';
import type { PageKind } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { contactPairs } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { addOpenCycleSite, appendCycleIdeas, closeCycleSite, openUpdateCycle, setIdeaOutcome, type CycleIdea, type UpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { runMain } from '../../write-satellite-content/test/run-in-process';
import { main as swapMain } from '../../write-satellite-content/scripts/predeploy-dilutor-swap';
import { main as finalizeMain } from '../../write-satellite-content/scripts/finalize-network';
import { main as prepareBriefsMain } from '../../write-satellite-content/scripts/prepare-briefs';
import { forecastContent } from '../../write-satellite-content/scripts/forecast-content';
import { evaluateAttempt } from '../../_shared/scripts/unit-outcomes';
import { resetRepoRootCache, setRepoRootOverride } from '../../_shared/libraries/repo-paths';
import { assertRendererBuildFresh } from '../../dev-cf-pages-deploy/subroutines/validation/preflight';
import { currentBuildInputHashes, writeBuildRecord } from '../../_shared/libraries/build-record';
import { treeHash } from '../../_shared/libraries/tree-hash';
import { serializeMarkdownDocument, parseMarkdownDocument, bodyLinks } from '../../write-satellite-content/scripts/content-weaver-contract';
import { loadPoolSmellBans, poolCopyGroupsFromData, smellPoolValues } from '../../_shared/scripts/pool-smell';
import { writeDirectionForSite } from '../../write-satellite-content/test/direction-fixture';
import { currentSnapshot, deployedSnapshotRoot, publishSnapshot, snapshotTreeHash } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { previewFitInput, writeAllEligible, writeEligibilityOnly, type FitJudgments } from '../../arch-discover-providers/test/fit-helpers';
import { boundFitInput } from '../../arch-discover-providers/scripts/dilutor-fit';
import { readFrozenStock, wholeKindRows, writeBoundOwnership } from '../../arch-discover-providers/test/ownership-helpers';
import type { TopicOwnershipRow } from '../../../workspaces/seo/satellite-network/lib/topic-ownership';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { satelliteConfigFixture } from '../../../hooks/tests/harness/satellite-config-fixture';
import { assignPersonaCell, generatePersona, selectEditorialIdentity, type BlacklistCell, type EditorialIdentity, type Persona } from '../../arch-define-entity/scripts/generate-persona';
import { requiredPoolCounts, type GenerateInput } from '../../arch-differentiate-satellite-anatomy/scripts/generate-sitemap';
import { runInit, siteSeed, type InitDeps } from '../scripts/init';
import { memoryHostingLedger } from '../../_shared/libraries/hosting-ledger/index';
import { hashOrder } from '../scripts/link-allocator';
import { assignSiteAnchors, planSitePlacements, runPlan } from '../scripts/network-plan';
import type { SitePlacementSpec } from '../scripts/network-plan';
import { renderSiteSchema, type Sitemap } from '../scripts/schema-mapper';
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import { loadPersona } from '../../arch-define-entity/scripts/persona-contract';
import { previewSiteDraws, projectEmittedTitles } from '../../_shared/scripts/site-draws';
import { main as buildPoolsMain } from '../../arch-discover-providers/scripts/build-pools';
import { seedDrawnAboutTitles } from '../../arch-discover-providers/test/about-titles-helpers';

const project = createTempProjectRoot('network-plan-');
const networkId = 'network-plan-2026-q3';
const controlRoot = networkControlRoot(networkId);
const artifactRoot = networkArtifactRoot(networkId);
const ledgerPath = join(controlRoot, 'ledger.json');
const poolsDir = join(artifactRoot, '00-network', 'pools');
const NOW = '2026-09-26T12:00:00.000Z';
const NOW_RERUN = '2026-09-27T12:00:00.000Z';
// persona name pools are a skill asset; pin them file-relative like network-plan does.
const namePoolDir = resolve(import.meta.dir, '../../arch-define-entity/data/name-pools');

interface TestSite {
  site_id: string;
  site_type: string;
  working_title: string;
  persona_angle: string;
  target_city: string;
  region?: string;
  target_keywords: string[];
  domain: SiteDomainConfig;
  business_name_override?: string;
  entity_intake?: Record<string, unknown>;
  client_target_url?: string;
}

function testSite(siteId: string, siteType: string, city: string): TestSite {
  const site: TestSite = {
    site_id: siteId,
    site_type: siteType,
    working_title: 'Fixture ' + siteId.slice(5),
    persona_angle: 'Fixture publisher',
    target_city: city,
    target_keywords: ['fixture keyword'],
    domain: { mode: 'new', preferred_name: siteId + '.example' }
  };
  if (siteType === 'partner_business') {
    site.entity_intake = {
      streetAddress: '12 Fixture Way',
      addressLocality: city,
      addressRegion: 'IL',
      addressCountry: 'US',
      postalCode: '60614',
      telephone: '+1-773-555-0142',
      geo: { latitude: 41.9, longitude: -87.6 },
      openingHours: 'Mo-Fr 08:00-17:00',
      priceRange: '$$',
      relationship_to_client: 'authorized_partner',
      authorization_note: 'fixture'
    };
  }
  return site;
}

interface FullConfig extends SatelliteNetworkConfig {
  client: SatelliteNetworkConfig['client'] & { name: string; primary_site: string; expert_name?: string; expert_title?: string };
}

function testConfig(sites: TestSite[]): FullConfig {
  const config = satelliteConfigFixture({ network_id: networkId, sites: sites as SatelliteNetworkConfig['sites'] }) as FullConfig;
  config.per_site_overrides = [];
  // The schema's allOf ties site_type_distribution counts to the declared
  // sites; a local_qa test site needs local_qa >= 1 or validation refuses.
  const distribution = { partner_business: 0, info_or_blog: 0, review_or_comparison: 0, local_qa: 0 };
  for (const site of sites) distribution[site.site_type as keyof typeof distribution] += 1;
  config.strategy.site_type_distribution = distribution;
  return config;
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

function geography(config: FullConfig, site: TestSite): SiteGeography {
  return { city: site.target_city, region: config.geography.region, country: config.geography.country };
}

const CITATION_COUNT = 400;

// Pools are written in two stages: generic pools first (name-topics is required
// before personas can be probed), then personas are generated exactly as plan
// does, then requiredPoolCounts sizes the geo/keyed pools to the real draw.
function writeGenericPools(config: FullConfig): void {
  writeJson(join(poolsDir, 'name-topics.json'), { topics: ['furnace', 'cooling', 'indoor air', 'maintenance', 'installation', 'thermostat'] });
  writeJson(join(poolsDir, 'qa-questions.json'), { questions: [] });
  writeJson(join(poolsDir, 'qa-topics.json'), { topics: [] });
  for (const site of config.sites as TestSite[]) {
    const key = geoKey(geography(config, site));
    writeJson(join(poolsDir, 'neighborhoods', key + '.json'), { neighborhoods: [] });
    writeJson(join(poolsDir, 'qa-geo-scopes', key + '.json'), { scopes: [] });
  }
}

function probePersonas(config: FullConfig): Map<string, { persona_id: string; brand_archetype: string }> {
  const hash = sha256(stableJsonForHash(config as never));
  const blacklist: BlacklistCell[] = [];
  const identityBlacklist: string[] = [];
  const refs = new Map<string, { persona_id: string; brand_archetype: string }>();
  for (const site of config.sites as TestSite[]) {
    const geo = geography(config, site);
    const dir = join(project.root, 'probe', site.site_id);
    generatePersona({
      $schema: 'handoff-v1',
      inputs: {
        niche: config.client.industry,
        geography: geo.city + ', ' + geo.region,
        site_type: site.site_type as never,
        seed: siteSeed(hash, site.site_id),
        archetype_blacklist: blacklist,
        identity_blacklist: identityBlacklist,
        pool_paths: { ...networkPoolPaths(artifactRoot, geo), name_pool_dir: namePoolDir }
      },
      outputs: { persona_path: join(dir, 'persona.json'), log_path: join(dir, 'log.json') }
    });
    const persona = JSON.parse(readFileSync(join(dir, 'persona.json'), 'utf8')) as Persona;
    blacklist.push({ brand_archetype: persona.brand_archetype, temperament: persona.temperament });
    identityBlacklist.push(persona.editorial_identity.identity_id);
    refs.set(site.site_id, { persona_id: persona.persona_id, brand_archetype: persona.brand_archetype });
  }
  return refs;
}

function letters(index: number): string {
  let out = '';
  let value = index;
  do {
    out = String.fromCharCode(97 + (value % 26)) + out;
    value = Math.floor(value / 26) - 1;
  } while (value >= 0);
  return out;
}

function writeSizedPools(config: FullConfig): void {
  const hash = sha256(stableJsonForHash(config as never));
  const refs = probePersonas(config);
  const slugNeeds = new Map<string, number>();
  const neighborhoodsNeed = new Map<string, number>();
  const qaSiteNeeds: Array<{ questions: number; topics: number }> = [];
  const geoScopeNeed = new Map<string, number[]>();
  // page-record needs keep per-site section/child counts: sites share the file
  // and draw disjoint records, so the pool is sized to the summed sections and
  // to children per group at the ratio minimums (never below).
  const pageRecordNeeds: Array<{ section: PageKind; child: PageKind; sectionNeed: number; childNeed: number }> = [];
  for (const site of config.sites as TestSite[]) {
    const geo = geography(config, site);
    const input: GenerateInput = {
      site_type: site.site_type as never,
      niche: config.client.industry,
      geography: geo,
      seed: siteSeed(hash, site.site_id),
      persona_path: join(project.root, 'probe', site.site_id, 'persona.json'),
      providers_path: join(artifactRoot, '00-network', 'providers.json'),
      pool_paths: { ...networkPoolPaths(artifactRoot, geo), name_pool_dir: namePoolDir }
    };
    const needs = requiredPoolCounts(input, refs.get(site.site_id)! as never);
    let siteQaQuestions = 0;
    let siteQaTopics = 0;
    for (const need of needs) {
      if (need.pool === 'slug') {
        const key = need.page_kind + '/' + need.route_key;
        // network-distinct-slugs: sites share one slug file without
        // replacement, so the pool sizes to the summed need, not the max.
        slugNeeds.set(key, (slugNeeds.get(key) ?? 0) + need.count);
      } else if (need.pool === 'neighborhoods') {
        neighborhoodsNeed.set(geoKey(geo), (neighborhoodsNeed.get(geoKey(geo)) ?? 0) + need.count);
      } else if (need.pool === 'qa_questions') {
        siteQaQuestions = need.count;
      } else if (need.pool === 'qa_topics') {
        siteQaTopics = need.count;
      } else if (need.pool === 'qa_geo_scopes') {
        geoScopeNeed.set(geoKey(geo), [...(geoScopeNeed.get(geoKey(geo)) ?? []), need.count]);
      }
    }
    if (siteQaTopics > 0) qaSiteNeeds.push({ questions: siteQaQuestions, topics: siteQaTopics });
    const recordCount = (kind: PageKind): number =>
      needs.find((need) => need.pool === 'page_records' && need.page_kind === kind)?.count ?? 0;
    for (const pair of [
      { section: 'topic_hub', child: 'article' },
      { section: 'topn_list', child: 'comparison' }
    ] as const) {
      const sectionNeed = recordCount(pair.section);
      if (sectionNeed > 0) {
        pageRecordNeeds.push({ section: pair.section, child: pair.child, sectionNeed, childNeed: recordCount(pair.child) });
      }
    }
  }
  for (const [key, count] of slugNeeds) {
    const [kind, route] = key.split('/');
    const slugs = Array.from({ length: count + 4 }, (_v, i) => route.replace(/_/g, '-') + '-' + kind.replace(/_/g, '-') + '-' + String(i));
    writeJson(join(poolsDir, 'slug-pools', kind, route + '.json'), { slugs });
  }
  for (const [key, count] of neighborhoodsNeed) {
    writeJson(join(poolsDir, 'neighborhoods', key + '.json'), { neighborhoods: Array.from({ length: count + 2 }, (_v, i) => 'Fixture Borough ' + String(i)) });
  }
  for (const [key, counts] of geoScopeNeed) {
    const total = counts.reduce((sum, count) => sum + count, 0) + Math.max(...counts);
    writeJson(join(poolsDir, 'qa-geo-scopes', key + '.json'), { scopes: Array.from({ length: total }, (_v, i) => 'Fixture Scope ' + key + ' ' + letters(i)) });
  }
  // QA needs: sites draw disjoint question slugs, topic slugs and scope values,
  // so shared pools size to the summed need. Every topic group holds enough
  // questions for the largest per-site draw (a later site may pick any subset),
  // and one max-width site's groups are kept spare for an update redraw.
  if (qaSiteNeeds.length > 0) {
    const groupSize = Math.max(...qaSiteNeeds.map((need) => Math.ceil(need.questions / need.topics)));
    const topicCount = qaSiteNeeds.reduce((sum, need) => sum + need.topics, 0)
      + Math.max(...qaSiteNeeds.map((need) => need.topics));
    const topics = Array.from({ length: topicCount }, (_v, index) => 'Fixture Topic ' + letters(index));
    const questions = topics.flatMap((topic, groupIndex) =>
      Array.from({ length: groupSize }, (_v, itemIndex) => ({
        slug: 'fixture-q-' + letters(groupIndex) + '-' + letters(itemIndex),
        question: 'Fixture question ' + letters(groupIndex) + ' ' + letters(itemIndex) + '?',
        group: topic
      })));
    writeJson(join(poolsDir, 'qa-topics.json'), { topics });
    writeJson(join(poolsDir, 'qa-questions.json'), { questions });
  }
  const pageRecords = buildFixturePageRecords(pageRecordNeeds);
  writeJson(join(poolsDir, 'page-records.json'), { _schema_version: '1.0.0', records: pageRecords, sources: ['https://fixture.example/records'] });
}

// One group per summed section need; children fill each group at the 3:1/2:1
// minimum or the worst per-site child-per-section ratio, whichever is higher,
// so a site drawing last still finds a feasible joint selection.
function buildFixturePageRecords(
  needs: Array<{ section: PageKind; child: PageKind; sectionNeed: number; childNeed: number }>
): PageRecord[] {
  const records: PageRecord[] = [];
  const pairs: Array<{ section: 'topic_hub'; child: 'article' } | { section: 'topn_list'; child: 'comparison' }> = [
    { section: 'topic_hub', child: 'article' },
    { section: 'topn_list', child: 'comparison' }
  ];
  for (const pair of pairs) {
    const ratio = pair.child === 'article' ? 3 : 2;
    const sitesNeeds = needs.filter((entry) => entry.section === pair.section);
    const groupCount = sitesNeeds.reduce((sum, entry) => sum + entry.sectionNeed, 0);
    const childrenPerGroup = sitesNeeds.reduce(
      (max, entry) => Math.max(max, Math.ceil(entry.childNeed / entry.sectionNeed)),
      ratio
    );
    for (let group = 0; group < groupCount; group += 1) {
      const groupName = pair.section + '-group-' + String(group);
      records.push({
        record_id: 'fixture-' + pair.section + '-' + String(group),
        subject: 'fixture ' + pair.section + ' ' + String(group),
        title: 'Fixture ' + pair.section.replace(/_/g, ' ') + ' ' + String(group),
        slug: 'fixture-' + pair.section.replace(/_/g, '-') + '-' + String(group),
        group: groupName,
        page_kind: pair.section,
        route_key: 'default'
      });
      for (let i = 0; i < childrenPerGroup; i += 1) {
        records.push({
          record_id: 'fixture-' + pair.child + '-' + String(group) + '-' + String(i),
          subject: 'fixture ' + pair.child + ' ' + String(group) + ' ' + String(i),
          title: 'Fixture ' + pair.child + ' ' + String(group) + ' ' + String(i),
          slug: 'fixture-' + pair.child + '-' + String(group) + '-' + String(i),
          group: groupName,
          page_kind: pair.child,
          route_key: 'default'
        });
      }
    }
  }
  return records;
}

function writeProviders(config: FullConfig): void {
  const cities = [...new Set((config.sites as TestSite[]).map((site) => site.target_city))];
  const geographies = cities.map((city) => {
    const names = [config.client.name, ...Array.from({ length: 9 }, (_v, i) => 'Fixture Provider ' + String.fromCharCode(65 + i) + ' of ' + city)];
    return {
      target_city: city,
      providers: names.map((name, index) => ({
        name,
        website: { value: 'https://' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.example', source_url: 'https://src.example/' + String(index), observed_at: '2026-01-01' },
        city: { value: city, source_url: 'https://src.example/city', observed_at: '2026-01-01' },
        google_rating: { value: 4.9 - index * 0.1, source_url: 'https://src.example/r', observed_at: '2026-01-01' },
        google_review_count: { value: 1000 - index, source_url: 'https://src.example/c', observed_at: '2026-01-01' },
        google_business_profile: null,
        facts: [{ claim: 'fixture fact ' + String(index), source_url: 'https://src.example/f', observed_at: '2026-01-01' }]
      })),
      ranking: {
        criterion: 'google_review_count',
        direction: 'desc',
        evidence: names.map((name, index) => ({ provider: name, value: 1000 - index, source_url: 'https://src.example/e', observed_at: '2026-01-01' })),
        order: names
      }
    };
  });
  writeJson(join(artifactRoot, '00-network', 'providers.json'), {
    _schema_version: '1.0.0',
    network_id: config.network_id,
    active: true,
    client: { name: config.client.name, website: config.client.primary_site },
    geographies
  });
}

function writeCitations(): void {
  writeJson(join(artifactRoot, '00-network', 'citations.json'), {
    citations: Array.from({ length: CITATION_COUNT }, (_v, i) => ({
      url: 'https://authority-' + String(i) + '.example/page-' + String(i),
      title: 'Authority ' + String(i)
    }))
  });
}

function resetRoots(): void {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  rmSync(join(project.root, 'probe'), { recursive: true, force: true });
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

async function setupNetwork(config: FullConfig): Promise<string> {
  resetRoots();
  const configPath = join(project.root, 'config.json');
  writeJson(configPath, config);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  // init freezes cf_hosting_label overrides into the file and hashes the
  // labeled config, so every seed probe must read the post-init bytes.
  const labeled = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
  writeGenericPools(labeled);
  writeSizedPools(labeled);
  writeProviders(labeled);
  writeCitations();
  // Every fresh plan in this suite runs fitted: seed the eligibility artifact
  // binding the just-staged config/pages/citations through the producer helper.
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  return configPath;
}

function artifactBytes(): Map<string, Buffer> {
  const map = new Map<string, Buffer>();
  const walk = (dir: string): void => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (statSync(full).isFile()) map.set(relative(artifactRoot, full).split(sep).join('/'), readFileSync(full));
    }
  };
  walk(artifactRoot);
  return map;
}

function readLedger(): NetworkLedger & { update_cycles?: UpdateCycle[] } {
  return JSON.parse(readFileSync(ledgerPath, 'utf8')) as NetworkLedger & { update_cycles?: UpdateCycle[] };
}

function lastPlanEntry(): { phase: string; status: string; site_id: string | null; input_hash: string; output_hash: string; deliverables: string[]; error: string | null } {
  const entries = readLedger().phase_log;
  return entries[entries.length - 1] as never;
}

interface CycleSiteFixture {
  site_id: string;
  state: 'open' | 'deployed';
  ideas: CycleIdea[];
  // predeploy-replan-route: pre-first-deploy entries carry baseline: 'none'.
  baseline?: 'none';
}

async function pushCycle(cycleId: string, sites: CycleSiteFixture[]): Promise<void> {
  await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
    cycle_id: cycleId,
    opened_at: NOW,
    sites: sites.map((site) => (site.baseline === 'none'
      ? { site_id: site.site_id, suggestions_sha256: 'a'.repeat(64), baseline: 'none' as const, ideas: site.ideas, state: site.state }
      : { site_id: site.site_id, suggestions_sha256: 'a'.repeat(64), baseline_revision: 'b'.repeat(64), baseline_dist_tree_hash: 'c'.repeat(64), ideas: site.ideas, state: site.state })),
    gate_intent: null
  }));
}

// predeploy-replan-route: the replan routes on deploy evidence; a completed
// 09-deploy phase entry anchors a network as live without a snapshot.
async function markDeployed(siteId: string): Promise<void> {
  await updateNetworkLedger(ledgerPath, (ledger) => ({
    ...ledger,
    phase_log: [...ledger.phase_log, {
      phase: '09-deploy',
      site_id: siteId,
      started_at: NOW,
      completed_at: NOW,
      status: 'completed',
      input_hash: 'e'.repeat(64),
      output_hash: 'f'.repeat(64),
      deliverables: [],
      error: null
    }]
  }));
}

async function publishAll(config: FullConfig, revision: string): Promise<void> {
  for (const site of config.sites) {
    await publishSnapshot(networkId, site.site_id, join(artifactRoot, site.site_id), {
      revision: revision + '-' + site.site_id,
      dist_tree_hash: 'd'.repeat(64),
      version_id: null,
      deployed_at: NOW
    });
  }
}

async function planError(configPath: string, now = NOW): Promise<Error> {
  try {
    await runPlan({ config: configPath, controlRoot, artifactRoot, now });
  } catch (error) {
    return error as Error;
  }
  return new Error('plan completed');
}

const twoCityConfig = testConfig([
  testSite('site-1', 'info_or_blog', 'Chicago'),
  testSite('site-2', 'partner_business', 'Evanston')
]);

async function setupForecastNetwork(): Promise<string> {
  const configPath: string = await setupNetwork(twoCityConfig);
  for (const relPath of readdirSync(poolsDir, { recursive: true, encoding: 'utf8' })) {
    if (!relPath.endsWith('.json')) continue;
    const path: string = join(poolsDir, relPath);
    let content: string = readFileSync(path, 'utf8');
    const groups: Array<{ field: string; values: string[] }> = poolCopyGroupsFromData(JSON.parse(content));
    for (const group of groups) {
      for (const [index, value] of group.values.entries()) {
        content = content.split(JSON.stringify(value)).join(JSON.stringify(letters(index) + '-' + value));
      }
    }
    writeFileSync(path, content);
  }
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  for (const site of twoCityConfig.sites) writeDirectionForSite(artifactRoot, site.site_id);
  return configPath;
}

test('replan F3: content redo uses the proposed added and dropped pages', async () => {
  const configPath: string = await setupForecastNetwork();
  const sitemap: Sitemap = loadSitemap(join(artifactRoot, 'site-1/03-ia/sitemap.json'));
  const poolPath: string = join(poolsDir, 'page-records.json');
  const pool: { records: PageRecord[] } = JSON.parse(readFileSync(poolPath, 'utf8'));
  const record: PageRecord = pool.records.find((entry) => sitemap.pages.some((page) => page.slug === entry.slug))!;
  const oldSlug: string = record.slug;
  record.slug = 'fresh-replan-page';
  record.title = 'Fresh Replan Page';
  writeJson(poolPath, pool);
  const oldBody: string = join(artifactRoot, 'site-1/04-content/pages', oldSlug + '.md');
  mkdirSync(dirname(oldBody), { recursive: true });
  writeFileSync(oldBody, 'A dropped page body.');
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW_RERUN);
  const report: string = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
  expect(report).toContain('emit site-1/04-content/pages/fresh-replan-page.md');
  expect(report).toContain('delete site-1/04-content/pages/' + oldSlug + '.md');
});

test('replan F4: preview lists proposed pages awaiting fit without allocating stale links', async () => {
  const configPath: string = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const sitemap: Sitemap = loadSitemap(join(artifactRoot, 'site-1/03-ia/sitemap.json'));
  const poolPath: string = join(poolsDir, 'page-records.json');
  const pool: { records: PageRecord[] } = JSON.parse(readFileSync(poolPath, 'utf8'));
  const record: PageRecord = pool.records.find((entry) => sitemap.pages.some((page) => page.slug === entry.slug))!;
  record.slug = 'awaiting-fresh-fit';
  record.title = 'Awaiting Fresh Fit';
  writeJson(poolPath, pool);
  await writeOwnership(configPath);
  const before: Map<string, Buffer> = artifactBytes();
  const ledgerBefore: Buffer = readFileSync(ledgerPath);
  const report: string = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
  expect(report).toContain('+awaiting-fresh-fit');
  expect(report).toContain('site-1/awaiting-fresh-fit');
  expect(artifactBytes()).toEqual(before);
  expect(readFileSync(ledgerPath)).toEqual(ledgerBefore);
  await expect(runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN }))
    .rejects.toThrow('PLAN_FIT_STALE');
});

test('replan F5: preview exposes identity, redo sizes and empty dropped site records', async () => {
  const configPath: string = await setupForecastNetwork();
  await pushCycle('empty-early-records', [
    { site_id: 'site-1', state: 'open', baseline: 'none', ideas: [] },
    { site_id: 'site-2', state: 'open', baseline: 'none', ideas: [] }
  ]);
  const report: string = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
  for (const site of twoCityConfig.sites) {
    const persona: Persona = loadPersona(join(artifactRoot, site.site_id, '01-persona/persona.json'));
    expect(report).toContain(persona.business_name + ' -> ' + persona.business_name);
    expect(report).toContain(site.site_id + '.example -> ' + site.site_id + '.example');
  }
  expect(report).toMatch(/emit: [1-9][0-9]* units/);
  expect(report).toMatch(/delete: 0 files/);
  expect(report).toMatch(/copy review[^\n]*2 sites/);
  expect(report).toMatch(/homepage design redo: site-1 \([^\n]*\)/);
  expect(report).toMatch(/homepage design redo: site-2 \([^\n]*\)/);
  expect(report).toMatch(/build[^\n]*2 sites/);
  expect(report).toMatch(/rendered review[^\n]*2 sites/);
  expect(report).toMatch(/variety review[^\n]*whole network/);
  const dropped: string = report.split('dropped records:')[1];
  expect(dropped).toContain('site site-1 open');
  expect(dropped).toContain('site site-2 open');
});

test('replan F2: a refused preview preserves the ledger and network bytes', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  rmSync(join(artifactRoot, '00-network/dilutor-eligibility.json'));
  const ledgerBefore = readFileSync(ledgerPath);
  const before = artifactBytes();
  await expect(runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true }))
    .rejects.toThrow('PLAN_FIT_MISSING');
  expect(readFileSync(ledgerPath)).toEqual(ledgerBefore);
  expect(artifactBytes()).toEqual(before);
});

test('replan F1: a live update rerun preserves its pending dilutor choice', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await markDeployed('site-1');
  const idea: CycleIdea['idea'] = {
    kind: 'dilutor_refresh', idea_id: 'saved-choice',
    replace_url: 'https://old.example', candidate_urls: ['https://new.example']
  };
  await pushCycle('saved-cycle', [{
    site_id: 'site-1', state: 'open',
    ideas: [{ idea, planned_slug: null, outcome: { status: 'pending' } }]
  }]);
  const choicePath = join(artifactRoot, 'site-1/04-content/update-choices/saved-cycle/saved-choice.json');
  writeJson(choicePath, {
    cycle_id: 'saved-cycle', idea_id: idea.idea_id, candidate_urls: idea.candidate_urls,
    dilutor_url: null, judged_sources: []
  });
  const before = readFileSync(choicePath);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  expect(readFileSync(choicePath)).toEqual(before);
  expect(readLedger().update_cycles![0].cycle_id).toBe('saved-cycle');
});

test('two-city network: every affected site gets all eight files and the ledger entry shape holds', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const relPaths = [
    '01-persona/persona.json',
    '01-persona/persona-log.json',
    '03-ia/sitemap.json',
    '02-schema/schema.json',
    '04-content/link-plan.json',
    '04-content/dilutors.json',
    '06-images/slot-plan.json'
  ];
  for (const siteId of ['site-1', 'site-2']) {
    for (const rel of relPaths) {
      expect(existsSync(join(artifactRoot, siteId, rel)), siteId + ' should have ' + rel).toBe(true);
    }
  }
  const entry = lastPlanEntry();
  expect(entry.phase === 'network-plan' && entry.status === 'completed' && entry.site_id === 'site-2', 'the run appends one completed network-plan entry per covered site, last one for site-2').toBe(true);
  expect(entry.input_hash.length === 64 && entry.output_hash.length === 64, 'the entry should carry input and output hashes').toBe(true);
  expect(entry.deliverables.length === 7, 'deliverables should list this site\'s written files, got ' + String(entry.deliverables.length)).toBe(true);
  const sitemap1 = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '03-ia/sitemap.json'), 'utf8')) as { site_id: string; pages: Array<{ url_path: string }> };
  const sitemap2 = JSON.parse(readFileSync(join(artifactRoot, 'site-2', '03-ia/sitemap.json'), 'utf8')) as { pages: Array<{ url_path: string }> };
  expect(sitemap1.pages.length >= 10, 'site-1 sitemap should respect the page mix minimum').toBe(true);
  expect(sitemap2.pages.length >= 10, 'site-2 sitemap should respect the page mix minimum').toBe(true);
  const different = sitemap1.pages.map((page) => page.url_path).join(',') !== sitemap2.pages.map((page) => page.url_path).join(',');
  expect(different, 'different site types should draw different routes').toBe(true);
  // B-F1: link-plan.json and dilutors.json carry the config site_id, not the
  // derived sitemap id the schema and sitemap keep.
  const linkPlan1 = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '04-content/link-plan.json'), 'utf8')) as { site_id: string; schema_version: string; site_placement: string; anchor_summary: Record<string, number>; pages: Array<{ slug: string; page_kind: string; client_link?: { position: string } }> };
  const dilutors1 = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '04-content/dilutors.json'), 'utf8')) as { site_id: string };
  const linkPlan2 = JSON.parse(readFileSync(join(artifactRoot, 'site-2', '04-content/link-plan.json'), 'utf8')) as typeof linkPlan1;
  expect(sitemap1.site_id !== 'site-1', 'the sitemap should keep its derived id').toBe(true);
  expect(linkPlan1.site_id === 'site-1', 'link-plan.json should carry the config site_id').toBe(true);
  expect(dilutors1.site_id === 'site-1', 'dilutors.json should carry the config site_id').toBe(true);
  // 0.2.0 one-link-per-site: each site carries a placement, one anchor slot,
  // and only the placement pages carry a client_link.
  for (const [siteId, plan] of [['site-1', linkPlan1], ['site-2', linkPlan2]] as const) {
    expect(plan.schema_version === '0.2.0', siteId + ' should emit the 0.2.0 plan').toBe(true);
    expect(['footer', 'rank', 'home'].includes(plan.site_placement), siteId + ' placement, got ' + plan.site_placement).toBe(true);
    const summary = Object.values(plan.anchor_summary).reduce((sum, count) => sum + count, 0);
    expect(summary === 1, siteId + ' anchor_summary should sum to 1').toBe(true);
    const linked = plan.pages.filter((page) => page.client_link !== undefined);
    if (plan.site_placement === 'footer') {
      expect(linked.length === plan.pages.length && linked.every((page) => page.client_link?.position === 'footer'), siteId + ' footer site should link every page').toBe(true);
    } else {
      expect(linked.length === 1 && linked[0].client_link?.position === 'body', siteId + ' should carry one body link, got ' + JSON.stringify(linked.map((page) => page.slug))).toBe(true);
    }
  }
});

// status-facts criterion 3: a plan run appends one completed network-plan
// entry per covered site, each with the run output hash and only that
// site's deliverables, so a later subset run cannot clear an excluded
// site's failure.
test('a run appends one completed entry per covered site with that site\'s deliverables', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  const entries = readLedger().phase_log.filter((entry) => entry.phase === 'network-plan' && entry.status === 'completed');
  const runEntries = entries.slice(-2);
  expect(runEntries.length === 2, 'one completed entry per covered site, got: ' + JSON.stringify(entries)).toBe(true);
  expect(new Set(runEntries.map((entry) => entry.site_id)).size === 2, 'each covered site records its own entry').toBe(true);
  for (const entry of runEntries) {
    expect(entry.output_hash === runEntries[0].output_hash && entry.output_hash.length === 64, 'every entry carries the run output hash').toBe(true);
    expect(entry.input_hash === runEntries[0].input_hash, 'every entry carries the run input hash').toBe(true);
    expect(entry.deliverables.length > 0, entry.site_id + ' should carry only its own deliverables').toBe(true);
    for (const path of entry.deliverables) {
      expect(path.includes(String(entry.site_id)), entry.site_id + ' deliverable must name its own site: ' + path).toBe(true);
    }
  }
  const union = new Set(runEntries.flatMap((entry) => entry.deliverables));
  const overlap = runEntries[0].deliverables.filter((path) => runEntries[1].deliverables.includes(path));
  expect(overlap.length === 0, 'no deliverable is shared between site entries').toBe(true);
  expect(union.size > 0, 'the per-site union covers the run').toBe(true);
}, { timeout: 120000 });

test('a subset rerun keeps an excluded site\'s failure uncovered', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  await publishAll(twoCityConfig, 'rev');
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  const completedBefore = readLedger().phase_log.filter((entry) => entry.phase === 'network-plan' && entry.status === 'completed').length;
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const appended = readLedger().phase_log.filter((entry) => entry.phase === 'network-plan' && entry.status === 'completed').slice(completedBefore);
  expect(appended.length === 1, 'a one-site subset run appends exactly one completed entry, got: ' + JSON.stringify(appended)).toBe(true);
  expect(appended[0].site_id === 'site-1', 'the subset completion names the covered site').toBe(true);
}, { timeout: 120000 });

test('a rerun with the same --now produces byte-identical artifacts', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  // recorded-fit-pages: once planned the fit binds the recorded sitemaps; the
  // pre-plan artifact is draw-bound, so the recorded refit runs through the
  // same producer helper before the rerun under test.
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  const before = artifactBytes();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const after = artifactBytes();
  expect(after.size === before.size, 'a rerun should write the same file set').toBe(true);
  for (const [path, bytes] of before) {
    expect(after.get(path)?.equals(bytes) === true, path + ' should be byte-identical across reruns').toBe(true);
  }
  // recorded-fit-pages: the recorded refit changed the artifact set after run 1,
  // so the identical-hash pair is run 2 against run 3.
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const entries = readLedger().phase_log.filter((entry) => entry.phase === 'network-plan');
  expect(entries.length === 6, 'each run appends one entry per covered site').toBe(true);
  expect(entries[2].input_hash === entries[4].input_hash && entries[2].output_hash === entries[4].output_hash, 'identical inputs and outputs hash identically').toBe(true);
});

// site-address-lookup criteria 1, 2, 4 and 6: one never-deployed network
// proves the unchanged baseline (arm 1, runs first), the ledger-name rebinding
// (arm 2, the real write-site-domain CLI), and the no-record fallback (arm 4);
// the fixed bytes of criterion 6 are asserted through every arm.
test('a rerun binds the site base URL to the ledger-recorded domain', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  const seedsPath = join(artifactRoot, '00-network', 'persona-seeds.json');
  const configBytesBefore = readFileSync(configPath);
  const seedsBytesBefore = readFileSync(seedsPath);
  const configHashBefore = readLedger().config_hash;
  const assertFixedInputs = (): void => {
    expect(readFileSync(configPath).equals(configBytesBefore), 'config bytes must not move').toBe(true);
    expect(readFileSync(seedsPath).equals(seedsBytesBefore), 'persona seeds must not move').toBe(true);
    expect(readLedger().config_hash === configHashBefore, 'the recorded config hash must not move').toBe(true);
  };

  // Criterion 1, baseline arm: with nothing changed the rerun rewrites every
  // plan file byte-identically, ledger names or not.
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const baseline = artifactBytes();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const after = artifactBytes();
  expect(after.size === baseline.size, 'an unchanged rerun should write the same file set').toBe(true);
  for (const [path, bytes] of baseline) {
    expect(after.get(path)?.equals(bytes) === true, path + ' should be byte-identical across reruns').toBe(true);
  }
  assertFixedInputs();

  // Criterion 2: write-site-domain moves site-1's recorded name. The next run
  // writes the new host into site-owned URLs of site-1's schema, drops the old
  // host from that file, and moves nothing else.
  const written = spawnSync(process.execPath, [
    resolve(import.meta.dir, '../../../workspaces/seo/satellite-network/scripts/satellite-ledger-cli.ts'),
    'write-site-domain',
    '--network', networkId,
    '--site', 'site-1',
    '--mode', 'existing',
    '--name', 'renamed-host.example',
    '--status', 'purchased'
  ], { encoding: 'utf8', env: { ...process.env } });
  expect(written.status === 0, 'write-site-domain should succeed, got: ' + written.stderr).toBe(true);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const changed = artifactBytes();
  const schemaPath = join(artifactRoot, 'site-1', '02-schema', 'schema.json');
  const schema = readFileSync(schemaPath, 'utf8');
  expect(schema.includes('renamed-host.example'), 'the schema should carry the ledger-recorded host').toBe(true);
  expect(schema.includes('site-1.example'), 'the schema must not keep the config host').toBe(false);
  const moved: string[] = [];
  for (const [path, bytes] of changed) {
    if (path === 'site-1/02-schema/schema.json') continue;
    if (baseline.get(path)?.equals(bytes) !== true) moved.push(path);
  }
  expect(moved, 'only site-1/02-schema/schema.json may move, moved: ' + moved.join(', ')).toEqual([]);
  assertFixedInputs();

  // Criterion 4: with no name recorded the site falls back to the config name
  // under the existing override rule, restoring the recorded bytes verbatim.
  const cleared = readLedger();
  cleared.sites.find((site) => site.site_id === 'site-1')!.domain = null;
  writeJson(ledgerPath, cleared);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const afterFallback = artifactBytes();
  expect(afterFallback.size === baseline.size, 'the fallback rerun should write the same file set').toBe(true);
  for (const [path, bytes] of baseline) {
    expect(afterFallback.get(path)?.equals(bytes) === true, path + ' should match the config-name baseline').toBe(true);
  }
  assertFixedInputs();
});

test('a recorded www hostname survives the write-site-domain plan boundary', async () => {
  const configPath: string = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const baseline: Map<string, Buffer> = artifactBytes();
  const recordedName: string = 'www.renamed-host.example';
  const written = spawnSync(process.execPath, [
    resolve(import.meta.dir, '../../../workspaces/seo/satellite-network/scripts/satellite-ledger-cli.ts'),
    'write-site-domain', '--network', networkId, '--site', 'site-1',
    '--mode', 'existing', '--name', recordedName, '--status', 'purchased'
  ], { encoding: 'utf8', env: { ...process.env } });
  expect(written.status, written.stderr).toBe(0);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const schema: string = readFileSync(join(artifactRoot, 'site-1', '02-schema', 'schema.json'), 'utf8');
  expect(schema).toContain('https://' + recordedName);
  expect(schema).not.toContain('https://renamed-host.example');
  const after: Map<string, Buffer> = artifactBytes();
  expect(after.size).toBe(baseline.size);
  for (const [path, bytes] of baseline) {
    if (path === 'site-1/02-schema/schema.json') continue;
    expect(after.get(path)?.equals(bytes), path).toBe(true);
  }
});

// site-address-lookup criterion 3: a recorded name that is not a valid domain
// name stops the run before any plan file is written, naming site and value;
// the config name is never used in its place.
test('an invalid ledger-recorded domain name halts the run before any plan file write', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const baseline = artifactBytes();
  const entriesBefore = readLedger().phase_log.length;
  await writeSiteDomain(networkId, 'site-1', { mode: 'new', name: 'not a domain', status: 'planned' });
  const error = await planError(configPath, NOW);
  expect(error.message === 'plan completed', 'the plan run must halt').toBe(false);
  expect(error.message, 'the halt must name the site and the recorded value').toContain('site-1');
  expect(error.message).toContain('not a domain');
  const after = artifactBytes();
  expect(after.size === baseline.size, 'the refused run must write no plan file, new: ' + [...after.keys()].filter((path) => !baseline.has(path)).join(', ')).toBe(true);
  for (const [path, bytes] of baseline) {
    expect(after.get(path)?.equals(bytes) === true, path + ' must not move').toBe(true);
  }
  const entries = readLedger().phase_log;
  expect(entries.length === entriesBefore + 1 && entries[entries.length - 1].status === 'failed', 'the run may only append the failed phase entry').toBe(true);
});

test('recorded URL components halt the plan before writing artifacts', async () => {
  const configPath: string = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  const invalidNames: readonly string[] = ['file:///tmp', 'user@x.com', 'x.com/path', 'x.com?key=value', 'x.com#part'];
  for (const name of invalidNames) {
    await writeSiteDomain(networkId, 'site-1', { mode: 'new', name: 'site-1.example', status: 'planned' });
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    const baseline: Map<string, Buffer> = artifactBytes();
    const configBefore: Buffer = readFileSync(configPath);
    const configHashBefore: NetworkLedger['config_hash'] = readLedger().config_hash;
    const entriesBefore: number = readLedger().phase_log.length;
    await writeSiteDomain(networkId, 'site-1', { mode: 'new', name, status: 'planned' });
    const error: Error = await planError(configPath, NOW);
    expect(error.message, name).toContain('site-1');
    expect(error.message, name).toContain(name);
    const after: Map<string, Buffer> = artifactBytes();
    expect(after.size, name).toBe(baseline.size);
    for (const [path, bytes] of baseline) {
      expect(after.get(path)?.equals(bytes), name + ': ' + path).toBe(true);
    }
    expect(readFileSync(configPath).equals(configBefore), name).toBe(true);
    expect(readLedger().config_hash, name).toBe(configHashBefore);
    expect(readLedger().phase_log.length, name).toBe(entriesBefore + 1);
    expect(lastPlanEntry().status, name).toBe('failed');
  }
});

interface SchemaAuthor {
  '@type'?: string;
  name?: string;
  jobTitle?: string;
  url?: string;
  sameAs?: string;
}

function questionDetailAuthors(siteId: string): SchemaAuthor[] {
  const schema = JSON.parse(readFileSync(join(artifactRoot, siteId, '02-schema/schema.json'), 'utf8')) as {
    pages: Record<string, { page_kind: string; payload: Record<string, unknown>[] }>
  };
  return Object.values(schema.pages)
    .filter((page) => page.page_kind === 'question_detail')
    .map((page) => {
      const qaPage = page.payload.find((node) => node['@type'] === 'QAPage') as { mainEntity: { acceptedAnswer: { author: SchemaAuthor } } };
      return qaPage.mainEntity.acceptedAnswer.author;
    });
}

function assertAuthorIdentity(siteId: string, primary: string): void {
  const authors = questionDetailAuthors(siteId);
  expect(authors.length > 0, siteId + ' should emit question_detail pages').toBe(true);
  for (const author of authors) {
    expect(author.url, siteId + ' author url stays on primary_site').toBe(primary);
    expect(author.sameAs, siteId + ' author sameAs stays on primary_site').toBe(primary);
  }
}

function schemaStrings(node: unknown, out: string[]): string[] {
  if (typeof node === 'string') out.push(node);
  else if (Array.isArray(node)) {
    for (const item of node) schemaStrings(item, out);
  } else if (node !== null && typeof node === 'object') {
    for (const value of Object.values(node as Record<string, unknown>)) schemaStrings(value, out);
  }
  return out;
}

// Criterion 2: a site's emitted schema never resolves client identity to its
// location target; target paths only appear in link plans and rendered links.
function assertNoTargetInSchema(siteId: string): void {
  const schema = JSON.parse(readFileSync(join(artifactRoot, siteId, '02-schema/schema.json'), 'utf8'));
  const strings = schemaStrings(schema, []);
  expect(strings.some((s) => s.includes('/locations/')), siteId + ' schema carries a location target string').toBe(false);
}

interface QaSiteNeeds {
  questions: number;
  topics: number;
  scopes: number;
}

// The pool needs of one site exactly as the planner computes them: config
// hash, persona probe and requiredPoolCounts with the file-pinned name pool dir.
function siteNeeds(labeled: FullConfig, site: TestSite, refs: Map<string, { persona_id: string; brand_archetype: string }>): ReturnType<typeof requiredPoolCounts> {
  const hash = sha256(stableJsonForHash(labeled as never));
  const geo = geography(labeled, site);
  const input: GenerateInput = {
    site_type: site.site_type as never,
    niche: labeled.client.industry,
    geography: geo,
    seed: siteSeed(hash, site.site_id),
    persona: refs.get(site.site_id)! as never,
    providers_path: join(artifactRoot, '00-network', 'providers.json'),
    pool_paths: { ...networkPoolPaths(artifactRoot, geo), name_pool_dir: namePoolDir }
  };
  return requiredPoolCounts(input, refs.get(site.site_id)! as never);
}

function qaNeeds(labeled: FullConfig, site: TestSite): QaSiteNeeds {
  const needs = siteNeeds(labeled, site, probePersonas(labeled));
  return {
    questions: needs.find((need) => need.pool === 'qa_questions')?.count ?? 0,
    topics: needs.find((need) => need.pool === 'qa_topics')?.count ?? 0,
    scopes: needs.find((need) => need.pool === 'qa_geo_scopes')?.count ?? 0
  };
}

// Whole-kind ownership with page-record groups split by need: same-type sites
// take contiguous groups sized to their own section need in config order (the
// fixture holds one group per summed section need), the last site the rest.
function sizedRows(configPath: string): TopicOwnershipRow[] {
  const net00 = join(artifactRoot, '00-network');
  const labeled = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
  const records = readFrozenStock(net00).records;
  const rows = wholeKindRows(configPath, net00).map((row) => ({ ...row, record_ids: [] as string[] }));
  const refs = probePersonas(labeled);
  for (const [siteType, section, child] of [['info_or_blog', 'topic_hub', 'article'], ['review_or_comparison', 'topn_list', 'comparison']] as const) {
    const owners = (labeled.sites as TestSite[]).filter((site) => site.site_type === siteType);
    if (owners.length === 0) continue;
    const ends = owners.reduce<number[]>((acc, site) => [...acc, (acc.at(-1) ?? 0) + (siteNeeds(labeled, site, refs).find((need) => need.pool === 'page_records' && need.page_kind === section)?.count ?? 0)], []);
    const groups = [...new Set(records.filter((entry) => entry.page_kind === section).map((entry) => entry.group))];
    const ownerOf = (group: string): string => {
      const at = Math.max(0, groups.indexOf(group));
      const index = ends.findIndex((end) => at < end);
      return owners[index < 0 ? owners.length - 1 : index].site_id;
    };
    for (const entry of records.filter((record) => record.page_kind === section || record.page_kind === child)) {
      rows.find((row) => row.site_id === ownerOf(entry.group))!.record_ids.push(entry.record_id);
    }
  }
  return rows;
}

async function writeOwnership(configPath: string): Promise<void> {
  writeBoundOwnership(configPath, join(artifactRoot, '00-network'), sizedRows(configPath));
  await seedDrawnAboutTitles(configPath, join(artifactRoot, '00-network'));
}

// A staged peer holding another site's draw owns that site's stock: the two
// rows swap so each row matches the pages its site's records hold.
function peerSwappedRows(rows: TopicOwnershipRow[], peer: string, drawn: string): TopicOwnershipRow[] {
  const stockOf = (siteId: string): TopicOwnershipRow => rows.find((row) => row.site_id === siteId) as TopicOwnershipRow;
  return rows.map((row) => row.site_id === peer ? { ...stockOf(drawn), site_id: peer }
    : row.site_id === drawn ? { ...stockOf(peer), site_id: drawn } : row);
}

interface QaIdentities {
  questions: Set<string>;
  topics: Set<string>;
  scopes: Set<string>;
}

// The three QA identities a sitemap carries: question_detail by slug,
// topic_cluster by topic_slug, geo_cluster by slugified geo_scope.
function qaIdentities(siteId: string): QaIdentities {
  const sitemap = JSON.parse(readFileSync(join(artifactRoot, siteId, '03-ia/sitemap.json'), 'utf8')) as {
    pages: Array<{ slug: string; page_kind: string; topic_slug?: string; geo_scope?: string }>
  };
  return {
    questions: new Set(sitemap.pages.filter((page) => page.page_kind === 'question_detail').map((page) => page.slug)),
    topics: new Set(sitemap.pages.filter((page) => page.page_kind === 'topic_cluster').map((page) => page.topic_slug as string)),
    scopes: new Set(sitemap.pages.filter((page) => page.page_kind === 'geo_cluster').map((page) => slugify(page.geo_scope as string)))
  };
}

const localQaSites = [
  testSite('site-3', 'local_qa', 'Albuquerque'),
  testSite('site-2', 'info_or_blog', 'Evanston')
];

// The config schema ties a local_qa site to site_type_distribution.local_qa >= 1.
function localQaConfig(): FullConfig {
  const config = testConfig(localQaSites);
  (config.strategy.site_type_distribution as Record<string, number>).local_qa = 1;
  return config;
}

test('client expert fields make every question_detail author a named Person', async () => {
  const config = localQaConfig();
  config.client.expert_name = 'Jordan Fixture';
  config.client.expert_title = 'Master Technician';
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const authors = questionDetailAuthors('site-3');
  expect(authors.length > 0, 'the local_qa site should emit question_detail pages').toBe(true);
  for (const author of authors) {
    expect(author['@type'], 'expert configs emit a Person author').toBe('Person');
    expect(author.name).toBe('Jordan Fixture');
    expect(author.jobTitle).toBe('Master Technician');
  }
});

test('no expert fields leaves every question_detail author an Organization without jobTitle', async () => {
  const config = localQaConfig();
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const authors = questionDetailAuthors('site-3');
  expect(authors.length > 0, 'the local_qa site should emit question_detail pages').toBe(true);
  for (const author of authors) {
    expect(author['@type'], 'no expert falls back to an Organization author').toBe('Organization');
    expect(author.name).toBe(config.client.name);
    expect('jobTitle' in author, 'Organization authors carry no jobTitle key').toBe(false);
  }
});

// qa-disjoint-draws criterion 1+6: question slugs, topic slugs and slugified
// geo-scope values drawn by one site are excluded from every later site's
// draw, including against a read-only peer's recorded sitemap. The pool holds
// exactly the summed draws, so a repeat on the base is guaranteed; sizing
// slack for the update redraw comes from writeSizedPools' spare groups, and
// the test rewrites the QA pools to the exact shape its assertions need.
test('two local_qa sites draw disjoint QA identities against each other and a staged peer, reruns byte-identical', async () => {
  const config = testConfig([
    testSite('site-1', 'local_qa', 'Chicago'),
    testSite('site-2', 'local_qa', 'Evanston'),
    testSite('site-3', 'local_qa', 'Naperville')
  ]);
  const configPath = await setupLegacyNetwork(config, legacyFixtureTitles(config));
  const labeled = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
  const n1 = qaNeeds(labeled, config.sites[0] as TestSite);
  const n2 = qaNeeds(labeled, config.sites[1] as TestSite);
  const n3 = qaNeeds(labeled, config.sites[2] as TestSite);
  const groupSize = Math.max(n1.questions / n1.topics, n2.questions / n2.topics, n3.questions / n3.topics);
  const topicCount = n1.topics + n2.topics + n3.topics;
  const topics = Array.from({ length: topicCount }, (_v, index) => 'Disjoint Topic ' + letters(index));
  const questions = topics.flatMap((topic, groupIndex) =>
    Array.from({ length: Math.ceil(groupSize) }, (_v, itemIndex) => ({
      slug: 'disjoint-q-' + letters(groupIndex) + '-' + letters(itemIndex),
      question: 'Disjoint question ' + letters(groupIndex) + ' ' + letters(itemIndex) + '?',
      group: topic
    })));
  writeJson(join(poolsDir, 'qa-topics.json'), { topics });
  writeJson(join(poolsDir, 'qa-questions.json'), { questions });
  // The topics hold exactly the summed need, so each site owns a slice sized to its own need.
  const offsets = [0, n1.topics, n1.topics + n2.topics, topicCount];
  const qaRows: TopicOwnershipRow[] = config.sites.map((site, index) => {
    const owned = topics.slice(offsets[index], offsets[index + 1]);
    return { site_id: site.site_id, record_ids: [], qa_topics: owned, qa_question_slugs: questions.filter((entry) => owned.includes(entry.group)).map((entry) => entry.slug) };
  });
  writeBoundOwnership(configPath, join(artifactRoot, '00-network'), qaRows);
  await seedDrawnAboutTitles(configPath, join(artifactRoot, '00-network'));
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });

  const assertQaDisjoint = (): void => {
    const ids = ['site-1', 'site-2', 'site-3'].map((siteId) => ({ siteId, ids: qaIdentities(siteId) }));
    for (const kind of ['questions', 'topics', 'scopes'] as const) {
      const union = new Set<string>();
      for (const { siteId, ids: identity } of ids) {
        for (const value of identity[kind]) {
          expect(union.has(value), siteId + ' repeats a ' + kind + ' identity drawn earlier: ' + value).toBe(false);
          union.add(value);
        }
      }
    }
  };
  assertQaDisjoint();

  // Criterion 6: a fresh rerun with the same inputs redraws byte-identically.
  // recorded-fit-pages: once planned the fit binds the recorded sitemaps, so
  // the recorded refit runs through the producer helper before the rerun.
  writeBoundOwnership(configPath, join(artifactRoot, '00-network'), qaRows);
  await seedDrawnAboutTitles(configPath, join(artifactRoot, '00-network'));
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  const freshBytes = artifactBytes();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const freshRerun = artifactBytes();
  expect(freshRerun.size === freshBytes.size, 'a rerun should write the same file set').toBe(true);
  for (const [path, bytes] of freshBytes) {
    expect(freshRerun.get(path)?.equals(bytes) === true, path + ' should be byte-identical across reruns').toBe(true);
  }

  // Peer leg: site-3 becomes a read-only peer holding site-1's first draw,
  // and a cycle reopens site-1 plus site-2. The peer's QA identities are
  // reserved before either affected site draws.
  const site3SitemapPath = join(artifactRoot, 'site-3', '03-ia/sitemap.json');
  writeFileSync(site3SitemapPath, readFileSync(join(artifactRoot, 'site-1', '03-ia/sitemap.json')));
  const peerSitemapBytes = readFileSync(site3SitemapPath);
  writeBoundOwnership(configPath, join(artifactRoot, '00-network'), peerSwappedRows(qaRows, 'site-3', 'site-1'));
  await seedDrawnAboutTitles(configPath, join(artifactRoot, '00-network'));
  await markDeployed('site-1');
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'open', ideas: [] },
    { site_id: 'site-2', state: 'open', ideas: [] }
  ]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  expect(readFileSync(site3SitemapPath).equals(peerSitemapBytes), 'the unaffected peer keeps its sitemap byte-identical').toBe(true);
  assertQaDisjoint();

  // Criterion 6 under an open cycle: the update rerun stays byte-identical.
  const updateBytes = artifactBytes();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const updateRerun = artifactBytes();
  expect(updateRerun.size === updateBytes.size, 'an update rerun should write the same file set').toBe(true);
  for (const [path, bytes] of updateBytes) {
    expect(updateRerun.get(path)?.equals(bytes) === true, path + ' should be byte-identical across update reruns').toBe(true);
  }
}, { timeout: 300000 });

// qa-disjoint-draws criterion 2: one geo-scope value present in two different
// geography pool files is drawn by at most one site. Chicago's file holds the
// shared value plus exactly c1 entries, so site-1 must draw it; Evanston's
// file holds it plus c2 unique fillers, so after exclusion Evanston draws
// every filler and the shared value can land on at most one sitemap. File
// names follow geoKey: <city slug>-<lowercase region>.
test('a geo-scope value in two geography files is drawn by at most one site', async () => {
  const config = testConfig([
    testSite('site-1', 'local_qa', 'Chicago'),
    testSite('site-2', 'local_qa', 'Evanston')
  ]);
  const configPath = await setupNetwork(config);
  const labeled = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
  const n1 = qaNeeds(labeled, config.sites[0] as TestSite);
  const n2 = qaNeeds(labeled, config.sites[1] as TestSite);
  const shared = 'Fixture Shared County';
  writeJson(join(poolsDir, 'qa-geo-scopes', 'chicago-illinois.json'), {
    scopes: [shared, ...Array.from({ length: Math.max(0, n1.scopes - 1) }, (_v, i) => 'Chicago Fixture Reach ' + letters(i))]
  });
  const evanstonFillers = Array.from({ length: n2.scopes }, (_v, i) => 'Evanston Fixture Reach ' + letters(i));
  writeJson(join(poolsDir, 'qa-geo-scopes', 'evanston-illinois.json'), { scopes: [shared, ...evanstonFillers] });
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });

  const ids1 = qaIdentities('site-1');
  const ids2 = qaIdentities('site-2');
  const sharedSlug = slugify(shared);
  expect(ids1.scopes.has(sharedSlug), 'site-1 draws the shared scope; it holds the file sized to its need').toBe(true);
  expect(ids2.scopes.has(sharedSlug), 'site-2 must not redraw the shared scope').toBe(false);
  const evanstonScopes = new Set(evanstonFillers.map((value) => slugify(value)));
  for (const slug of evanstonScopes) {
    expect(ids2.scopes.has(slug), 'site-2 draws every filler once the shared value is excluded: ' + slug).toBe(true);
  }
}, { timeout: 300000 });

// site-client-target leaf: an optional per-site client_target_url on the
// primary_site origin routes that site's link plan; identity stays on
// primary_site.
const LOCATION_URLS = [
  'https://www.lakefrontcomfort.example/locations/des-plaines-il/',
  'https://www.lakefrontcomfort.example/locations/milford-oh/',
  'https://www.lakefrontcomfort.example/locations/new-baltimore-mi/',
  'https://www.lakefrontcomfort.example/locations/oak-lawn-il/',
  'https://www.lakefrontcomfort.example/locations/columbus-westerville-oh/'
];

function siteWithTarget(siteId: string, siteType: string, city: string, target?: string): TestSite {
  const site = testSite(siteId, siteType, city);
  if (target !== undefined) site.client_target_url = target;
  return site;
}

interface LinkPlanPageRow {
  slug: string;
  client_link?: { url: string; anchor_type: string; anchor_text: string; position: string };
}

function readLinkPlan(siteId: string): { client_url: string; pages: LinkPlanPageRow[] } {
  return JSON.parse(readFileSync(join(artifactRoot, siteId, '04-content', 'link-plan.json'), 'utf8')) as {
    client_url: string;
    pages: LinkPlanPageRow[];
  };
}

function assertPlanTargets(siteIds: string[], expected: Map<string, string>): void {
  for (const siteId of siteIds) {
    const plan = readLinkPlan(siteId);
    const target = expected.get(siteId) ?? '';
    expect(plan.client_url, siteId + ' link-plan client_url must be its own target').toBe(target);
    const links = plan.pages.flatMap((page) => page.client_link === undefined ? [] : [page.client_link]);
    expect(links.length > 0, siteId + ' should carry at least one client link').toBe(true);
    for (const link of links) {
      expect(link.url, siteId + ' client link must use its own target').toBe(target);
    }
  }
}

test('ten-site config with five client_target_url values routes every site to its own target', async () => {
  const types = ['partner_business', 'partner_business', 'info_or_blog', 'info_or_blog', 'review_or_comparison',
    'partner_business', 'partner_business', 'info_or_blog', 'info_or_blog', 'local_qa'];
  const cities = ['Chicago', 'Evanston', 'Naperville', 'Aurora', 'Springfield',
    'Peoria', 'Rockford', 'Joliet', 'Waukegan', 'Cicero'];
  const sites = types.map((type, index) =>
    siteWithTarget('site-' + String(index + 1), type, cities[index], LOCATION_URLS[Math.floor(index / 2)]));
  const config = testConfig(sites);
  (config.package as { size: number }).size = 10;
  (config.strategy.site_type_distribution as Record<string, number>).local_qa = 1;
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const expected = new Map(sites.map((site, index) => [site.site_id, LOCATION_URLS[Math.floor(index / 2)]]));
  assertPlanTargets(sites.map((site) => site.site_id), expected);
  // Criterion 2: emitted client identity stays on client.primary_site on
  // every site even when the site carries a location target — no schema
  // string may carry a location path, and the local_qa site's author nodes
  // keep url and sameAs on primary_site.
  for (const site of sites) {
    assertNoTargetInSchema(site.site_id);
  }
  assertAuthorIdentity('site-10', config.client.primary_site);
}, { timeout: 120000 });

test('sites omitting client_target_url fall back to primary_site and identity stays on primary_site', async () => {
  const primary = 'https://www.lakefrontcomfort.example';
  const target = LOCATION_URLS[0];
  const config = testConfig([
    siteWithTarget('site-1', 'info_or_blog', 'Chicago', target),
    siteWithTarget('site-2', 'local_qa', 'Evanston', LOCATION_URLS[1]),
    siteWithTarget('site-3', 'info_or_blog', 'Naperville', undefined)
  ]);
  (config.strategy.site_type_distribution as Record<string, number>).local_qa = 1;
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  assertPlanTargets(['site-1', 'site-2', 'site-3'], new Map([['site-1', target], ['site-2', LOCATION_URLS[1]], ['site-3', primary]]));
  // Criterion 2 on the mixed network: the target-bearing local_qa site keeps
  // its author identity on client.primary_site despite routing links to its
  // location page, and no site's schema carries a location target string.
  assertNoTargetInSchema('site-1');
  assertNoTargetInSchema('site-2');
  assertNoTargetInSchema('site-3');
  assertAuthorIdentity('site-2', primary);
}, { timeout: 120000 });

test('adding client_target_url to a copy of a bound config refuses CONFIG_HASH_MISMATCH', async () => {
  const config = twoCityConfig;
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const copied = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
  (copied.sites[0] as TestSite).client_target_url = config.client.primary_site + '/locations/new/';
  writeJson(configPath, copied);
  const entriesBefore = readLedger().phase_log.length;
  const error = await planError(configPath, NOW_RERUN);
  expect(error.message.includes('CONFIG_HASH_MISMATCH'), 'bound config change must halt CONFIG_HASH_MISMATCH, got: ' + error.message).toBe(true);
  expect(readLedger().phase_log.length, 'the refused replan must append no ledger entry').toBe(entriesBefore);
}, { timeout: 120000 });

test('two affected sites draw disjoint record_ids, exclude the peer, and rerun byte-identical', async () => {
  const config = testConfig([
    testSite('site-1', 'info_or_blog', 'Chicago'),
    testSite('site-2', 'info_or_blog', 'Evanston'),
    testSite('site-3', 'info_or_blog', 'Naperville')
  ]);
  const configPath = await setupNetwork(config);
  const poolPath = join(poolsDir, 'page-records.json');
  // Spare groups keep every redraw feasible whichever records the staged peer
  // claims: each spare group carries enough articles to fill a site's need.
  const recordPool = JSON.parse(readFileSync(poolPath, 'utf8')) as { records: PageRecord[] };
  for (let group = 0; group < 8; group += 1) {
    const groupName = 'spare-group-' + String(group);
    recordPool.records.push({
      record_id: 'spare-topic_hub-' + String(group),
      subject: 'spare topic hub ' + String(group),
      title: 'Spare Topic Hub ' + String(group),
      slug: 'spare-topic-hub-' + String(group),
      group: groupName,
      page_kind: 'topic_hub',
      route_key: 'default'
    });
    for (let i = 0; i < 8; i += 1) {
      recordPool.records.push({
        record_id: 'spare-article-' + String(group) + '-' + String(i),
        subject: 'spare article ' + String(group) + ' ' + String(i),
        title: 'Spare Article ' + String(group) + ' ' + String(i),
        slug: 'spare-article-' + String(group) + '-' + String(i),
        group: groupName,
        page_kind: 'article',
        route_key: 'default'
      });
    }
  }
  writeJson(poolPath, recordPool);
  // The pool mutation changes the drawn pages, so the eligibility artifact
  // seeded by setupNetwork is stale: re-seed bound to the mutated inputs.
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const recordIds = (bytes: Buffer): Set<string> =>
    new Set(
      (JSON.parse(bytes.toString('utf8')) as { pages: Array<{ record_id?: string }> }).pages
        .map((page) => page.record_id)
        .filter((id): id is string => id !== undefined)
    );
  // The peer sorts after both affected sites and its staged sitemap holds
  // site-1's records, so a config-order exclusion lets site-1 redraw them.
  const site3SitemapPath = join(artifactRoot, 'site-3', '03-ia/sitemap.json');
  writeFileSync(site3SitemapPath, readFileSync(join(artifactRoot, 'site-1', '03-ia/sitemap.json')));
  const peerSitemapBytes = readFileSync(site3SitemapPath);
  const peerIds = recordIds(peerSitemapBytes);
  expect(peerIds.size > 0, 'the staged peer should hold drawn record_ids').toBe(true);
  const poolBytes = readFileSync(poolPath);
  writeBoundOwnership(configPath, join(artifactRoot, '00-network'), peerSwappedRows(sizedRows(configPath), 'site-3', 'site-1'));
  await seedDrawnAboutTitles(configPath, join(artifactRoot, '00-network'));
  await markDeployed('site-1');
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'open', ideas: [] },
    { site_id: 'site-2', state: 'open', ideas: [] }
  ]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  expect(readFileSync(site3SitemapPath).equals(peerSitemapBytes), 'the unaffected peer keeps its sitemap byte-identical').toBe(true);
  const site1Ids = recordIds(readFileSync(join(artifactRoot, 'site-1', '03-ia/sitemap.json')));
  const site2Ids = recordIds(readFileSync(join(artifactRoot, 'site-2', '03-ia/sitemap.json')));
  expect(site1Ids.size > 0 && site2Ids.size > 0, 'both affected sites should draw record-backed pages').toBe(true);
  for (const id of site1Ids) {
    expect(!peerIds.has(id), 'site-1 must not redraw a peer record: ' + id).toBe(true);
  }
  for (const id of site2Ids) {
    expect(!peerIds.has(id), 'site-2 must not redraw a peer record: ' + id).toBe(true);
    expect(!site1Ids.has(id), 'site-2 must not redraw a site-1 record: ' + id).toBe(true);
  }
  for (const id of site1Ids) {
    expect(!site2Ids.has(id), 'site-1 must not redraw a site-2 record: ' + id).toBe(true);
  }
  const before = artifactBytes();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const after = artifactBytes();
  expect(after.size === before.size, 'a rerun should write the same file set').toBe(true);
  for (const [path, bytes] of before) {
    expect(after.get(path)?.equals(bytes) === true, path + ' should be byte-identical across reruns').toBe(true);
  }
  expect(readFileSync(poolPath).equals(poolBytes), 'the planner must not write the frozen record pool').toBe(true);
});

// brand-override D2/D3: an override site takes the configured name verbatim;
// working-title-name C1: a site carrying no override takes its working_title.
test('a site business_name_override names the persona; a site without takes its working_title', async () => {
  const sites = [
    testSite('site-1', 'info_or_blog', 'Tucson'),
    testSite('site-2', 'partner_business', 'Tucson')
  ];
  sites[0].business_name_override = 'Cottonwood Plumbing & Heating';
  const config = testConfig(sites);
  config.client.industry = 'plumbing';
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const override = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '01-persona/persona.json'), 'utf8')) as Persona;
  expect(override.business_name).toBe('Cottonwood Plumbing & Heating');
  const planned = JSON.parse(readFileSync(join(artifactRoot, 'site-2', '01-persona/persona.json'), 'utf8')) as Persona;
  expect(planned.business_name, 'a site without the override takes its working_title').toBe(sites[1].working_title);
});

test('one-site network runs clean', async () => {
  const configPath = await setupNetwork(testConfig([testSite('site-1', 'info_or_blog', 'Chicago')]));
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  expect(existsSync(join(artifactRoot, 'site-1', '03-ia/sitemap.json')), 'the single site should be planned').toBe(true);
  expect(lastPlanEntry().status === 'completed', 'the run should complete').toBe(true);
});

test('a slug pool too small halts mid-loop with a failed entry naming the site', async () => {
  const config = testConfig([testSite('site-1', 'partner_business', 'Chicago')]);
  const configPath = await setupNetwork(config);
  // the archetype key depends on the drawn persona; shrink every service pool written
  const serviceDir = join(poolsDir, 'slug-pools', 'service');
  for (const file of readdirSync(serviceDir)) {
    writeJson(join(serviceDir, file), { slugs: ['only-one-service-slug'] });
  }
  const error = await planError(configPath);
  expect(error.message.includes('SLUG_POOL_TOO_SMALL'), 'a shallow pool should halt SLUG_POOL_TOO_SMALL, got: ' + error.message).toBe(true);
  const entry = lastPlanEntry();
  expect(entry.status === 'failed' && entry.site_id === 'site-1', 'the failed entry should name the halting site').toBe(true);
  expect(entry.error !== null && entry.error.includes('SLUG_POOL_TOO_SMALL'), 'the entry should carry the halt').toBe(true);
});

test('a drawn archetype without its slug pool halts SLUG_POOL_MISSING', async () => {
  const config = testConfig([testSite('site-1', 'partner_business', 'Chicago')]);
  const configPath = await setupNetwork(config);
  const probe = JSON.parse(readFileSync(join(project.root, 'probe', 'site-1', 'persona.json'), 'utf8')) as Persona;
  const archetype = probe.brand_archetype;
  rmSync(join(poolsDir, 'slug-pools', 'service', archetype + '.json'), { force: true });
  const error = await planError(configPath);
  const details = (error as { details?: Record<string, string | number> }).details ?? {};
  expect(error.message.includes('SLUG_POOL_MISSING') && details.route_key === archetype, 'the halt should name the drawn archetype route key, got: ' + error.message + ' ' + JSON.stringify(details)).toBe(true);
});

test('an open cycle affects only its sites and appends new_article pages', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const site1Bytes = new Map(
    ['01-persona/persona.json', '03-ia/sitemap.json', '04-content/link-plan.json'].map((rel) => [rel, readFileSync(join(artifactRoot, 'site-1', rel))])
  );
  await markDeployed('site-1');
  await pushCycle('cycle-1', [{
    site_id: 'site-2',
    state: 'open',
    ideas: [{
      idea: {
        kind: 'new_article',
        idea_id: 'idea-1',
        subject: 'boiler care',
        title: 'Fixture Article About Boilers',
        slug: 'winter-boiler-notes',
        page_kind: 'blog_post',
        group: null,
        rationale: 'r'
      },
      outcome: { status: 'pending' },
      planned_slug: null
    }]
  }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  for (const [rel, bytes] of site1Bytes) {
    expect(readFileSync(join(artifactRoot, 'site-1', rel)).equals(bytes), 'unaffected site-1 should keep ' + rel + ' byte-identical').toBe(true);
  }
  const sitemap2 = JSON.parse(readFileSync(join(artifactRoot, 'site-2', '03-ia/sitemap.json'), 'utf8')) as { pages: Array<{ slug: string; page_kind: string; url_path: string; record_id?: string; subject?: string; group?: string }> };
  const appended = sitemap2.pages.filter((page) => page.slug === 'winter-boiler-notes');
  expect(appended.length === 1 && appended[0].page_kind === 'blog_post', 'the idea should append one blog_post page at the authored slug, got ' + JSON.stringify(appended)).toBe(true);
  expect(appended[0].url_path === '/' + appended[0].slug, 'partner_business blog_post parents at root').toBe(true);
  expect(appended[0].record_id === 'winter-boiler-notes' && appended[0].subject === 'boiler care', 'the appended page should persist record_id and subject').toBe(true);
  expect('group' in appended[0], 'a blog_post should omit the group key').toBe(false);
  const ledger = readLedger();
  const idea = ledger.update_cycles?.[0].sites[0].ideas[0];
  expect(idea?.planned_slug === 'winter-boiler-notes', 'the authored slug should be recorded verbatim before the write, got ' + String(idea?.planned_slug)).toBe(true);
});

test('a new_article slug colliding with a drawn slug is rejected TITLE_COLLISION', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const sitemap1 = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '03-ia/sitemap.json'), 'utf8')) as { pages: Array<{ slug: string; page_kind: string }> };
  const drawnArticle = sitemap1.pages.find((page) => page.page_kind === 'article')!;
  await markDeployed('site-1');
  await pushCycle('cycle-1', [{
    site_id: 'site-1',
    state: 'open',
    ideas: [{
      idea: {
        kind: 'new_article',
        idea_id: 'idea-collision',
        subject: 'collision subject',
        title: 'Fixture Collision Candidate',
        slug: drawnArticle.slug,
        page_kind: 'article',
        group: 'drawn-collision-group',
        rationale: 'r'
      },
      outcome: { status: 'pending' },
      planned_slug: null
    }]
  }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const ledger = readLedger();
  const idea = ledger.update_cycles?.[0].sites[0].ideas[0];
  const outcome = idea?.outcome as { status: string; reason?: string };
  expect(outcome.status === 'rejected' && outcome.reason === 'TITLE_COLLISION', 'the colliding idea should be rejected, got ' + JSON.stringify(idea)).toBe(true);
  const sitemap = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '03-ia/sitemap.json'), 'utf8')) as { pages: Array<{ slug: string }> };
  expect(sitemap.pages.filter((page) => page.slug === drawnArticle.slug).length === 1, 'no duplicate page should be appended').toBe(true);
});

test('a new_article with a reserved slug rejects TITLE_COLLISION with the check detail', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await markDeployed('site-1');
  await pushCycle('cycle-1', [{
    site_id: 'site-1',
    state: 'open',
    ideas: [{
      idea: {
        kind: 'new_article',
        idea_id: 'idea-reserved',
        subject: 'reserved subject',
        title: 'Fixture Reserved Slug Note',
        slug: 'sitemap',
        page_kind: 'article',
        group: 'reserved-group',
        rationale: 'r'
      },
      outcome: { status: 'pending' },
      planned_slug: null
    }]
  }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const idea = readLedger().update_cycles?.[0].sites[0].ideas[0];
  const outcome = idea?.outcome as { status: string; reason?: string; detail?: string };
  expect(outcome.status === 'rejected' && outcome.reason === 'TITLE_COLLISION', 'the reserved slug should be rejected, got ' + JSON.stringify(idea)).toBe(true);
  expect(outcome.detail?.includes('slug sitemap is reserved'), 'the detail should carry the check detail, got ' + String(outcome.detail)).toBe(true);
  expect(idea?.planned_slug === null, 'a rejected idea should record no planned_slug').toBe(true);
});

test('a new_article title matching a peer sitemap page rejects TITLE_COLLISION naming the holder', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const sitemap1 = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '03-ia/sitemap.json'), 'utf8')) as { pages: Array<{ slug: string; display_title: string }> };
  const sitemap2 = JSON.parse(readFileSync(join(artifactRoot, 'site-2', '03-ia/sitemap.json'), 'utf8')) as { pages: Array<{ slug: string; display_title: string; record_id?: string }> };
  const records = (JSON.parse(readFileSync(join(poolsDir, 'page-records.json'), 'utf8')) as { records: PageRecord[] }).records;
  const recordTitles = new Set(records.map((record) => record.title.trim().toLowerCase()));
  const site1Titles = new Set(sitemap1.pages.map((page) => page.display_title.trim().toLowerCase()));
  const bans = loadPoolSmellBans();
  const peerPage = sitemap2.pages.find((page) =>
    page.record_id === undefined &&
    !recordTitles.has(page.display_title.trim().toLowerCase()) &&
    !site1Titles.has(page.display_title.trim().toLowerCase()) &&
    smellPoolValues([page.display_title], bans).length === 0
  )!;
  expect(peerPage !== undefined, 'the peer should hold a clean title not claimed elsewhere').toBe(true);
  await markDeployed('site-1');
  await pushCycle('cycle-1', [{
    site_id: 'site-1',
    state: 'open',
    ideas: [{
      idea: {
        kind: 'new_article',
        idea_id: 'idea-peer-title',
        subject: 'peer title subject',
        title: peerPage.display_title,
        slug: 'peer-title-note',
        page_kind: 'article',
        group: 'peer-title-group',
        rationale: 'r'
      },
      outcome: { status: 'pending' },
      planned_slug: null
    }]
  }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const idea = readLedger().update_cycles?.[0].sites[0].ideas[0];
  const outcome = idea?.outcome as { status: string; reason?: string; detail?: string };
  expect(outcome.status === 'rejected' && outcome.reason === 'TITLE_COLLISION', 'the peer-title idea should be rejected, got ' + JSON.stringify(idea)).toBe(true);
  expect(outcome.detail?.includes('site-2/' + peerPage.slug), 'the detail should name the peer page holder, got ' + String(outcome.detail)).toBe(true);
});

test('identical pending new_article ideas across open sites record one slug and reject one TITLE_COLLISION', async () => {
  const config = testConfig([
    testSite('site-1', 'info_or_blog', 'Chicago'),
    testSite('site-2', 'info_or_blog', 'Evanston')
  ]);
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const hubGroup = (siteId: string): string => {
    const drawn = JSON.parse(readFileSync(join(artifactRoot, siteId, '03-ia/sitemap.json'), 'utf8')) as { pages: Array<{ page_kind: string; group?: string }> };
    return drawn.pages.find((page) => page.page_kind === 'topic_hub' && page.group !== undefined)!.group as string;
  };
  const dupIdea = (siteId: string, ideaId: string): CycleIdea => ({
    idea: {
      kind: 'new_article',
      idea_id: ideaId,
      subject: 'cross-site duplicate subject',
      title: 'Cross Site Duplicate Note',
      slug: 'cross-site-dup',
      page_kind: 'article',
      group: hubGroup(siteId),
      rationale: 'r'
    },
    outcome: { status: 'pending' },
    planned_slug: null
  });
  await markDeployed('site-1');
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'open', ideas: [dupIdea('site-1', 'idea-dup-1')] },
    { site_id: 'site-2', state: 'open', ideas: [dupIdea('site-2', 'idea-dup-2')] }
  ]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const sites = readLedger().update_cycles?.[0].sites ?? [];
  const entries = ['site-1', 'site-2'].map((siteId) => sites.find((site) => site.site_id === siteId)!.ideas[0]);
  const planned = entries.filter((entry) => entry.planned_slug === 'cross-site-dup');
  const rejected = entries.filter((entry) => entry.outcome.status === 'rejected');
  expect(planned.length === 1 && rejected.length === 1, 'exactly one site should record the slug and the other reject, got ' + JSON.stringify(entries)).toBe(true);
  const outcome = rejected[0].outcome as { status: string; reason?: string; detail?: string };
  expect(outcome.reason === 'TITLE_COLLISION' && outcome.detail?.includes('pending idea'), 'the loser should reject TITLE_COLLISION naming the pending holder, got ' + JSON.stringify(outcome)).toBe(true);
  for (const siteId of ['site-1', 'site-2']) {
    const sitemap = JSON.parse(readFileSync(join(artifactRoot, siteId, '03-ia/sitemap.json'), 'utf8')) as { pages: Array<{ slug: string }> };
    expect(sitemap.pages.filter((page) => page.slug === 'cross-site-dup').length <= 1, siteId + ' should hold the slug at most once').toBe(true);
  }
});

test('a new_article appends under the drawn topic_hub sharing its group', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const drawn = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '03-ia/sitemap.json'), 'utf8')) as { pages: Array<{ slug: string; page_kind: string; url_path: string; group?: string }> };
  const hubs = drawn.pages.filter((page) => page.page_kind === 'topic_hub' && page.group !== undefined);
  expect(hubs.length >= 2, 'the draw should hold more than one grouped topic_hub').toBe(true);
  const hub = hubs[hubs.length - 1];
  await markDeployed('site-1');
  await pushCycle('cycle-1', [{
    site_id: 'site-1',
    state: 'open',
    ideas: [{
      idea: {
        kind: 'new_article',
        idea_id: 'idea-grouped',
        subject: 'grouped subject',
        title: 'Fixture Grouped Article',
        slug: 'fixture-grouped-article',
        page_kind: 'article',
        group: hub.group as string,
        rationale: 'r'
      },
      outcome: { status: 'pending' },
      planned_slug: null
    }]
  }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const sitemap = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '03-ia/sitemap.json'), 'utf8')) as { pages: Array<{ slug: string; url_path: string; parent_url_path: string; group?: string }> };
  const appended = sitemap.pages.find((page) => page.slug === 'fixture-grouped-article')!;
  expect(appended !== undefined, 'the single sibling-free article should plan clean').toBe(true);
  expect(appended.parent_url_path === hub.url_path && appended.url_path === hub.url_path + '/fixture-grouped-article', 'the article should parent under the group-matching hub, got ' + JSON.stringify(appended)).toBe(true);
});

test('a new_article group with no matching section halts PLAN_IDEA_UNPLACEABLE', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await markDeployed('site-1');
  await pushCycle('cycle-1', [{
    site_id: 'site-1',
    state: 'open',
    ideas: [{
      idea: {
        kind: 'new_article',
        idea_id: 'idea-unplaceable',
        subject: 'unplaceable subject',
        title: 'Fixture Unplaceable Article',
        slug: 'fixture-unplaceable-article',
        page_kind: 'article',
        group: 'ghost-group',
        rationale: 'r'
      },
      outcome: { status: 'pending' },
      planned_slug: null
    }]
  }]);
  const error = await planError(configPath, NOW_RERUN);
  expect(error.message.includes('HALT: PLAN_IDEA_UNPLACEABLE: site-1: idea-unplaceable: group ghost-group'), 'the halt should name site, idea and group, got: ' + error.message).toBe(true);
});

test('a pool edit on a snapshot-covered site plans byte-equal drawn pages without halt', async () => {
  // snapshot-page-reuse criterion 5: a covered site's drawn pages are its
  // snapshot's, so a post-deploy pool edit never reaches them; the run
  // completes and the committed sitemap bytes stand.
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await publishAll(twoCityConfig, 'rev-1');
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  const sitemapBefore = readFileSync(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json'));
  const poolPath = join(poolsDir, 'page-records.json');
  const pool = JSON.parse(readFileSync(poolPath, 'utf8')) as { records: Array<{ slug: string }> };
  pool.records = pool.records.map((record) => ({ ...record, slug: record.slug + '-moved' }));
  writeJson(poolPath, pool);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const staged = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json'), 'utf8')) as { pages: Array<Record<string, unknown>> };
  const snapshot = loadSitemap(join(deployedSnapshotRoot(networkId, 'site-1'), 'revisions', 'rev-1-site-1', 'tree', '03-ia', 'sitemap.json'));
  expect(stableJsonForHash(staged.pages as never), 'the drawn pages should equal the snapshot pages byte for byte').toBe(stableJsonForHash(snapshot.pages as never));
  expect(readFileSync(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json')).equals(sitemapBefore), 'the reuse plan must not move the sitemap bytes').toBe(true);
  expect(lastPlanEntry().status === 'completed', 'the pool-edit update should complete, got: ' + JSON.stringify(lastPlanEntry())).toBe(true);
});

test('a PLAN_DRIFT on the second affected site leaves every final path untouched (bytes + mtimes)', async () => {
  // snapshot-page-reuse criterion 5, atomicity half: covered sites reuse
  // snapshot pages so a pool mutation no longer moves a redraw; the drift
  // source becomes a recorded link-plan anchor the re-derived plan cannot
  // match — the same fixture the standalone link-plan drift test plants.
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await publishAll(twoCityConfig, 'rev-1');
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'open', ideas: [] },
    { site_id: 'site-2', state: 'open', ideas: [] }
  ]);
  const finalPaths = [...artifactBytes().keys()].filter(
    (rel) => (rel.startsWith('site-1/') || rel.startsWith('site-2/')) && !rel.endsWith('.plan-tmp')
  );
  const before = new Map(finalPaths.map((rel) => {
    const full = join(artifactRoot, rel);
    return [rel, { bytes: readFileSync(full), mtime: statSync(full).mtimeMs }] as const;
  }));
  const revision = 'rev-1-site-2';
  const snapshotSiteRoot = join(deployedSnapshotRoot(networkId, 'site-2'), 'revisions', revision, 'tree');
  const snapshotLinkPlanPath = join(snapshotSiteRoot, '04-content', 'link-plan.json');
  const plan = JSON.parse(readFileSync(snapshotLinkPlanPath, 'utf8')) as {
    anchor_summary: Record<string, number>;
    pages: Array<{ slug: string; client_link?: { anchor_type: string; anchor_text: string; body_link_planning?: { suggested_anchor: string; suggested_anchor_type: string } } }>
  };
  const linked = plan.pages.find((page) => page.client_link !== undefined)!;
  linked.client_link!.anchor_type = 'exact_match';
  linked.client_link!.anchor_text = 'recorded drifted anchor';
  if (linked.client_link!.body_link_planning !== undefined) {
    linked.client_link!.body_link_planning.suggested_anchor = 'recorded drifted anchor';
    linked.client_link!.body_link_planning.suggested_anchor_type = 'exact_match';
  }
  plan.anchor_summary = { branded: 0, partial_match: 0, naked: 0, exact_match: 1 };
  writeJson(snapshotLinkPlanPath, plan);
  const snapshotRoot = deployedSnapshotRoot(networkId, 'site-2');
  writeJson(join(snapshotRoot, 'revisions', revision, 'snapshot.json'), {
    revision,
    dist_tree_hash: 'd'.repeat(64),
    version_id: null,
    deployed_at: NOW,
    tree_hash: snapshotTreeHash(join(snapshotRoot, 'revisions', revision, 'tree'))
  });
  const error = await planError(configPath);
  expect(error.message.includes('PLAN_DRIFT'), 'a recorded link-plan drift should halt PLAN_DRIFT, got: ' + error.message).toBe(true);
  expect((error as { planSiteId?: string }).planSiteId === 'site-2', 'the halt should be attributed to site-2, got: ' + String((error as { planSiteId?: string }).planSiteId)).toBe(true);
  for (const [rel, prior] of before) {
    const full = join(artifactRoot, rel);
    const stat = statSync(full);
    expect(readFileSync(full).equals(prior.bytes) && stat.mtimeMs === prior.mtime, 'no final-path file should change after the halt: ' + rel).toBe(true);
  }
  const entry = lastPlanEntry();
  expect(entry.status === 'failed' && entry.site_id === 'site-2', 'the failed entry should name site-2').toBe(true);
});

// snapshot-page-reuse criterion 1: two same-type covered sites with the
// affected one first plus a record-bearing trailing peer. Ownership is bound
// only on a not-live run, so the record is removed between the initial plan
// and the update; at head the affected site's redraw excludes the peers'
// record ids and halts PLAN_DRIFT.
const threeSiteRecords = (): FullConfig => testConfig([
  testSite('site-1', 'info_or_blog', 'Chicago'),
  testSite('site-2', 'info_or_blog', 'Evanston'),
  testSite('site-3', 'info_or_blog', 'Naperville')
]);

test('snapshot-page-reuse: a covered affected site plans an update with no PLAN_DRIFT and snapshot-equal drawn pages', async () => {
  const configPath = await setupNetwork(threeSiteRecords());
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await publishAll(threeSiteRecords(), 'rev-1');
  rmSync(join(poolsDir, 'topic-ownership.json'));
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const staged = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json'), 'utf8')) as { pages: Array<Record<string, unknown>> };
  const snapshot = loadSitemap(join(deployedSnapshotRoot(networkId, 'site-1'), 'revisions', 'rev-1-site-1', 'tree', '03-ia', 'sitemap.json'));
  expect(stableJsonForHash(staged.pages as never), 'the affected site\'s drawn pages should equal its snapshot pages byte for byte').toBe(stableJsonForHash(snapshot.pages as never));
  expect(lastPlanEntry().status === 'completed', 'the covered update should complete without PLAN_DRIFT, got: ' + JSON.stringify(lastPlanEntry())).toBe(true);
});

// snapshot-page-reuse criterion 2: a local_qa pair in one city (shared
// qa-geo-scopes file) with topic-ownership bound. Ownership holds site-1's
// topic/question pools fixed; only its geo scopes meet the peer's exclusion.
// The peer's recorded sitemap is doctored to carry site-1's geo scopes, so at
// head the exclusion provably strips every deployed scope and the drift lands
// on a geo_cluster page.
test('snapshot-page-reuse: an owned local_qa pair plans the first site with no PLAN_DRIFT and unchanged geo-scope pages', async () => {
  const qaPair = testConfig([
    testSite('site-1', 'local_qa', 'Chicago'),
    testSite('site-2', 'local_qa', 'Chicago')
  ]);
  const configPath = await setupNetwork(qaPair);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const site1Scopes = loadSitemap(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json')).pages
    .filter((page) => page.page_kind === 'geo_cluster')
    .map((page) => page.geo_scope as string);
  expect(site1Scopes.length > 0, 'site-1 should draw geo_cluster pages').toBe(true);
  const peerPath = join(artifactRoot, 'site-2', '03-ia', 'sitemap.json');
  const peer = loadSitemap(peerPath);
  const geoPages = peer.pages.filter((page) => page.page_kind === 'geo_cluster');
  const rewritten = peer.pages.map((page) => {
    if (page.page_kind !== 'geo_cluster') return page;
    const scope = site1Scopes[geoPages.indexOf(page) % site1Scopes.length];
    const slug = slugify(scope);
    return {
      ...page,
      slug,
      geo_scope: scope,
      display_title: scope,
      url_path: (page.parent_url_path === '/' ? '' : page.parent_url_path) + '/' + slug
    };
  });
  writeJson(peerPath, { ...peer, pages: rewritten });
  await publishAll(qaPair, 'rev-1');
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const staged = loadSitemap(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json'));
  const snapshot = loadSitemap(join(deployedSnapshotRoot(networkId, 'site-1'), 'revisions', 'rev-1-site-1', 'tree', '03-ia', 'sitemap.json'));
  expect(stableJsonForHash(staged.pages as never), 'the drawn pages should equal the snapshot pages byte for byte').toBe(stableJsonForHash(snapshot.pages as never));
  const stagedScopes = staged.pages.filter((page) => page.page_kind === 'geo_cluster').map((page) => page.geo_scope);
  const snapshotScopes = snapshot.pages.filter((page) => page.page_kind === 'geo_cluster').map((page) => page.geo_scope);
  expect(stagedScopes, 'the geo-scope set should be unchanged').toEqual(snapshotScopes);
  expect(lastPlanEntry().status === 'completed', 'the owned local_qa update should complete without PLAN_DRIFT, got: ' + JSON.stringify(lastPlanEntry())).toBe(true);
});

// snapshot-page-reuse criterion 3a: a fresh earlier affected site must draw
// none of a later covered site's record ids, whatever config order; the
// covered site keeps all of its own. Shrinking the record pool to the drawn
// ids makes site-2's covered ids the only unheld stock, so the fresh site's
// unreserved pool is its own plus the covered ids and a missing or delayed
// covered reservation makes the draw collide.
test('snapshot-page-reuse: a fresh site draws none of a later covered site\'s record ids', async () => {
  const configPath = await setupNetwork(threeSiteRecords());
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const drawnIds = new Set(
    ['site-1', 'site-2', 'site-3'].flatMap((id) =>
      loadSitemap(join(artifactRoot, id, '03-ia', 'sitemap.json')).pages
        .map((page) => page.record_id)
        .filter((value): value is string => value !== undefined)
    )
  );
  const recordPoolPath = join(poolsDir, 'page-records.json');
  const recordPool = JSON.parse(readFileSync(recordPoolPath, 'utf8')) as { records: Array<{ record_id: string }> };
  const site2Ids = new Set(
    loadSitemap(join(artifactRoot, 'site-2', '03-ia', 'sitemap.json')).pages
      .map((page) => page.record_id)
      .filter((id): id is string => id !== undefined)
  );
  const drawnRecords = recordPool.records.filter((record) => drawnIds.has(record.record_id));
  // Covered records interleave with the fresh site's own so every fixed
  // draw position lands on a covered record unless the reservation strips
  // them first.
  const coveredRecords = drawnRecords.filter((record) => site2Ids.has(record.record_id));
  const otherRecords = drawnRecords.filter((record) => !site2Ids.has(record.record_id));
  const interleaved: typeof drawnRecords = [];
  for (let at = 0; at < Math.max(coveredRecords.length, otherRecords.length); at += 1) {
    if (at < otherRecords.length) interleaved.push(otherRecords[at]);
    if (at < coveredRecords.length) interleaved.push(coveredRecords[at]);
  }
  writeJson(recordPoolPath, { records: interleaved });
  // Ownership binds every record id to a site on live update draws, which
  // would mask the covered reservation the same way a doctored peer does.
  rmSync(join(poolsDir, 'topic-ownership.json'));
  await publishSnapshot(networkId, 'site-2', join(artifactRoot, 'site-2'), {
    revision: 'rev-1-site-2',
    dist_tree_hash: 'd'.repeat(64),
    version_id: null,
    deployed_at: NOW
  });
  const coveredIds = new Set(
    (loadSitemap(join(artifactRoot, 'site-2', '03-ia', 'sitemap.json')).pages)
      .map((page) => page.record_id)
      .filter((id): id is string => id !== undefined)
  );
  await markDeployed('site-1');
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'open', ideas: [] },
    { site_id: 'site-2', state: 'open', ideas: [] }
  ]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const freshIds = loadSitemap(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json')).pages
    .map((page) => page.record_id)
    .filter((id): id is string => id !== undefined);
  for (const id of freshIds) {
    expect(coveredIds.has(id), 'site-1 should hold no covered record id ' + id).toBe(false);
  }
  const keptIds = new Set(
    loadSitemap(join(artifactRoot, 'site-2', '03-ia', 'sitemap.json')).pages
      .map((page) => page.record_id)
      .filter((id): id is string => id !== undefined)
  );
  expect(keptIds, 'the covered site should keep every recorded id').toEqual(coveredIds);
  expect(lastPlanEntry().status === 'completed', 'the mixed update should complete, got: ' + JSON.stringify(lastPlanEntry())).toBe(true);
});

// snapshot-page-reuse criterion 3b: same shape over QA identities — question,
// topic and geo-scope slugs — with all local_qa sites sharing one city so
// every QA pool file is shared. The QA pool files are shrunk to the drawn
// identities for the same sole-holder reason as criterion 3a.
test('snapshot-page-reuse: a fresh site draws none of a later covered site\'s QA identities', async () => {
  const qaTriple = testConfig([
    testSite('site-1', 'local_qa', 'Chicago'),
    testSite('site-2', 'local_qa', 'Chicago'),
    testSite('site-3', 'local_qa', 'Chicago')
  ]);
  const configPath = await setupNetwork(qaTriple);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const drawnQa = ['site-1', 'site-2', 'site-3'].reduce((acc, id) => {
    const identities = qaIdentities(id);
    for (const kind of ['questions', 'topics', 'scopes'] as const) {
      for (const value of identities[kind]) acc[kind].add(value);
    }
    return acc;
  }, { questions: new Set<string>(), topics: new Set<string>(), scopes: new Set<string>() });
  const questionPoolPath = join(poolsDir, 'qa-questions.json');
  const questions = JSON.parse(readFileSync(questionPoolPath, 'utf8')) as { questions: Array<{ slug: string }> };
  writeJson(questionPoolPath, { questions: questions.questions.filter((record) => drawnQa.questions.has(record.slug)) });
  const topicPoolPath = join(poolsDir, 'qa-topics.json');
  const topics = JSON.parse(readFileSync(topicPoolPath, 'utf8')) as { topics: string[] };
  writeJson(topicPoolPath, { topics: topics.topics.filter((topic) => drawnQa.topics.has(slugify(topic))) });
  const scopePoolPath = join(poolsDir, 'qa-geo-scopes', geoKey(geography(qaTriple, (qaTriple.sites as TestSite[])[0])) + '.json');
  const scopes = JSON.parse(readFileSync(scopePoolPath, 'utf8')) as { scopes: string[] };
  writeJson(scopePoolPath, { scopes: scopes.scopes.filter((scope) => drawnQa.scopes.has(slugify(scope))) });
  rmSync(join(poolsDir, 'topic-ownership.json'));
  await publishSnapshot(networkId, 'site-2', join(artifactRoot, 'site-2'), {
    revision: 'rev-1-site-2',
    dist_tree_hash: 'd'.repeat(64),
    version_id: null,
    deployed_at: NOW
  });
  const coveredQa = qaIdentities('site-2');
  await markDeployed('site-1');
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'open', ideas: [] },
    { site_id: 'site-2', state: 'open', ideas: [] }
  ]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const freshQa = qaIdentities('site-1');
  for (const kind of ['questions', 'topics', 'scopes'] as const) {
    for (const value of freshQa[kind]) {
      expect(coveredQa[kind].has(value), 'site-1 should hold no covered ' + kind + ' identity ' + value).toBe(false);
    }
  }
  const keptQa = qaIdentities('site-2');
  expect(keptQa.questions, 'the covered site keeps its question slugs').toEqual(coveredQa.questions);
  expect(keptQa.topics, 'the covered site keeps its topic slugs').toEqual(coveredQa.topics);
  expect(keptQa.scopes, 'the covered site keeps its geo-scope slugs').toEqual(coveredQa.scopes);
  expect(lastPlanEntry().status === 'completed', 'the mixed update should complete, got: ' + JSON.stringify(lastPlanEntry())).toBe(true);
});

// snapshot-page-reuse criterion 4: a second update cycle on a covered site
// re-emits the cycle-1 article exactly once at its recorded position, both in
// the committed sitemap and in the dilutor-fit page list.
test('snapshot-page-reuse: a second cycle re-emits a recorded article exactly once at its position in sitemap and fit list', async () => {
  const configPath = await setupNetwork(threeSiteRecords());
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const drawn1 = loadSitemap(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json'));
  const hub = drawn1.pages.find((page) => page.page_kind === 'topic_hub' && page.group !== undefined)!;
  const plannedSlug = 'snapshot-reuse-cycle-article';
  const pendingIdea = {
    kind: 'new_article' as const,
    idea_id: 'idea-reuse-1',
    subject: 'reuse cycle subject',
    title: 'Snapshot Reuse Cycle Article',
    slug: plannedSlug,
    page_kind: 'article' as const,
    group: hub.group as string,
    rationale: 'r'
  };
  await publishAll(threeSiteRecords(), 'rev-1');
  rmSync(join(poolsDir, 'topic-ownership.json'));
  await pushCycle('cycle-1', [{
    site_id: 'site-1',
    state: 'open',
    ideas: [{ idea: pendingIdea, outcome: { status: 'pending' }, planned_slug: null }]
  }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  await publishAll(threeSiteRecords(), 'rev-2');
  await updateNetworkLedger(ledgerPath, (ledger) => setIdeaOutcome(ledger, 'cycle-1', 'site-1', 'idea-reuse-1', { status: 'applied', slugs: [plannedSlug], dilutor_url: null }));
  await updateNetworkLedger(ledgerPath, (ledger) => closeCycleSite(ledger, 'cycle-1', 'site-1', 'deployed'));
  await pushCycle('cycle-2', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const snapshotV2 = loadSitemap(join(deployedSnapshotRoot(networkId, 'site-1'), 'revisions', 'rev-2-site-1', 'tree', '03-ia', 'sitemap.json'));
  const stagedV2 = loadSitemap(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json'));
  expect(stableJsonForHash(stagedV2.pages as never), 'the staged sitemap should equal the snapshot page list').toBe(stableJsonForHash(snapshotV2.pages as never));
  expect(stagedV2.pages.filter((page) => page.slug === plannedSlug).length, 'the article should emit exactly once').toBe(1);
  const fitInput = await boundFitInput(configPath, join(artifactRoot, '00-network'), ledgerPath, 'plan');
  const fitSlugs = fitInput.input.pages.filter((page) => page.site_id === 'site-1').map((page) => page.slug);
  expect(fitSlugs.filter((slug) => slug === plannedSlug).length, 'the fit page list should hold the article exactly once').toBe(1);
  expect(fitSlugs.indexOf(plannedSlug), 'the article\'s fit position should match its sitemap position').toBe(stagedV2.pages.findIndex((page) => page.slug === plannedSlug));
  expect(lastPlanEntry().status === 'completed', 'the second cycle should complete, got: ' + JSON.stringify(lastPlanEntry())).toBe(true);
});

// snapshot-page-reuse criterion 6: for each covered site the update preview's
// drawn pages and record_draws equal the ones the initial plan's preview
// returned (the emitted-title projection the plan commits).
test('snapshot-page-reuse: the update preview\'s drawn pages and record_draws equal the initial plan\'s preview', async () => {
  const configPath = await setupNetwork(threeSiteRecords());
  const labeled = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
  const initial = await previewSiteDraws({
    config: labeled as never,
    config_hash: sha256(stableJsonForHash(labeled as never)),
    artifact_root: artifactRoot,
    ledger: null
  });
  expect(initial.run_failures, 'the initial preview should certify').toEqual([]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await publishAll(threeSiteRecords(), 'rev-1');
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'open', ideas: [] },
    { site_id: 'site-2', state: 'open', ideas: [] }
  ]);
  const ledger = readLedger();
  const update = await previewSiteDraws({
    config: labeled as never,
    config_hash: ledger.config_hash as string,
    artifact_root: artifactRoot,
    ledger
  });
  expect(update.run_failures, 'the update preview should certify').toEqual([]);
  for (const siteId of ['site-1', 'site-2']) {
    const before = initial.sites.find((site) => site.site_id === siteId)!;
    const after = update.sites.find((site) => site.site_id === siteId)!;
    const committed = projectEmittedTitles(before)!;
    expect(
      stableJsonForHash(after.sitemap!.pages as never),
      siteId + ' update drawn pages should equal the initial preview\'s committed pages'
    ).toBe(stableJsonForHash(committed.pages as never));
    expect(
      stableJsonForHash(after.record_draws as never),
      siteId + ' update record_draws should equal the initial preview\'s'
    ).toBe(stableJsonForHash(before.record_draws as never));
  }
});

test('an update replan halts PLAN_DRIFT on a snapshot-covered link-plan whose recorded anchor differs', async () => {
  // anchor-peer-charge design question: a live network replanned after the
  // peer-charge fix trips PLAN_DRIFT for affected sites whose recorded plan
  // predates it. checkDrift compares snapshot link-plan page entries
  // canonical-equal, so a recorded anchor the corrected allocator would not
  // re-derive drifts. The fixture stands in for the pre-change plan by
  // rewriting the snapshot's client_link anchor to exact_match — a type the
  // allocator never emits — and restamping the tree hash.
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await publishAll(twoCityConfig, 'rev-1');
  const revision = 'rev-1-site-1';
  const snapshotSiteRoot = join(deployedSnapshotRoot(networkId, 'site-1'), 'revisions', revision, 'tree');
  const snapshotLinkPlanPath = join(snapshotSiteRoot, '04-content', 'link-plan.json');
  const plan = JSON.parse(readFileSync(snapshotLinkPlanPath, 'utf8')) as {
    anchor_summary: Record<string, number>;
    pages: Array<{ slug: string; client_link?: { anchor_type: string; anchor_text: string; body_link_planning?: { suggested_anchor: string; suggested_anchor_type: string } } }>
  };
  const linked = plan.pages.find((page) => page.client_link !== undefined)!;
  linked.client_link!.anchor_type = 'exact_match';
  linked.client_link!.anchor_text = 'recorded drifted anchor';
  if (linked.client_link!.body_link_planning !== undefined) {
    linked.client_link!.body_link_planning.suggested_anchor = 'recorded drifted anchor';
    linked.client_link!.body_link_planning.suggested_anchor_type = 'exact_match';
  }
  plan.anchor_summary = { branded: 0, partial_match: 0, naked: 0, exact_match: 1 };
  writeJson(snapshotLinkPlanPath, plan);
  const snapshotRoot = deployedSnapshotRoot(networkId, 'site-1');
  writeJson(join(snapshotRoot, 'revisions', revision, 'snapshot.json'), {
    revision,
    dist_tree_hash: 'd'.repeat(64),
    version_id: null,
    deployed_at: NOW,
    tree_hash: snapshotTreeHash(join(snapshotRoot, 'revisions', revision, 'tree'))
  });
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  const error = await planError(configPath, NOW_RERUN);
  expect(error.message.includes('PLAN_DRIFT') && error.message.includes('04-content/link-plan.json') && error.message.includes(linked.slug),
    'a recorded anchor differing from the re-derived one should halt PLAN_DRIFT on the link-plan page entry, got: ' + error.message).toBe(true);
  expect(lastPlanEntry().status === 'failed', 'the replan should record a failed entry, got: ' + JSON.stringify(lastPlanEntry())).toBe(true);
});

test('a divergent --control-root halts INIT_CONTROL_ROOT_MISMATCH', async () => {
  resetRoots();
  const configPath = join(project.root, 'config.json');
  writeJson(configPath, twoCityConfig);
  const wrongRoot = join(project.root, 'other-control-root');
  let message = '';
  try {
    await runPlan({ config: configPath, controlRoot: wrongRoot, artifactRoot, now: NOW });
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.includes('INIT_CONTROL_ROOT_MISMATCH'), 'a divergent control root should halt, got: ' + message).toBe(true);
  expect(message.includes(wrongRoot) && message.includes(controlRoot), 'the halt should name both roots, got: ' + message).toBe(true);
});

test('a deployed cycle re-emits a recorded planned_slug at its position without drift', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const drawn1 = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '03-ia/sitemap.json'), 'utf8')) as { pages: Array<{ slug: string; page_kind: string; url_path: string; group?: string }> };
  const hub = drawn1.pages.find((page) => page.page_kind === 'topic_hub' && page.group !== undefined)!;
  const plannedSlug = 'fixture-article-about-furnaces';
  const pendingIdea = {
    kind: 'new_article' as const,
    idea_id: 'idea-1',
    subject: 'furnace upkeep',
    title: 'Fixture Article About Furnaces',
    slug: plannedSlug,
    page_kind: 'article' as const,
    group: hub.group as string,
    rationale: 'r'
  };
  await publishAll(twoCityConfig, 'rev-1');
  await pushCycle('cycle-1', [{
    site_id: 'site-1',
    state: 'open',
    ideas: [{ idea: pendingIdea, outcome: { status: 'pending' }, planned_slug: null }]
  }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const sitemapV1 = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '03-ia/sitemap.json'), 'utf8')) as { pages: Array<{ slug: string; url_path: string; parent_url_path: string; record_id?: string; subject?: string; group?: string }> };
  const countV1 = sitemapV1.pages.length;
  const appended = sitemapV1.pages[countV1 - 1];
  expect(appended.slug === plannedSlug, 'the appended page should sit after the drawn pages').toBe(true);
  expect(appended.parent_url_path === hub.url_path && appended.url_path === hub.url_path + '/' + plannedSlug, 'the article should append under the group-matching topic_hub').toBe(true);
  expect(appended.record_id === plannedSlug && appended.subject === 'furnace upkeep' && appended.group === hub.group, 'the appended page should persist record_id, subject and group').toBe(true);
  await publishAll(twoCityConfig, 'rev-2');
  // close cycle-1 site-1 as deployed with the idea applied, then open cycle-2
  // carrying the identical idea: the replay reuses the recorded slug instead of
  // colliding with the deployed sitemap page.
  await updateNetworkLedger(ledgerPath, (ledger) => setIdeaOutcome(ledger, 'cycle-1', 'site-1', 'idea-1', { status: 'applied', slugs: [plannedSlug], dilutor_url: null }));
  await updateNetworkLedger(ledgerPath, (ledger) => closeCycleSite(ledger, 'cycle-1', 'site-1', 'deployed'));
  await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
    cycle_id: 'cycle-2',
    opened_at: NOW_RERUN,
    sites: [{ site_id: 'site-1', suggestions_sha256: 'a'.repeat(64), baseline_revision: 'b'.repeat(64), baseline_dist_tree_hash: 'c'.repeat(64), ideas: [{ idea: pendingIdea, outcome: { status: 'pending' }, planned_slug: null }], state: 'open' }],
    gate_intent: null
  }));
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const sitemapV2 = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '03-ia/sitemap.json'), 'utf8')) as { pages: Array<{ slug: string }> };
  expect(sitemapV2.pages.length === countV1 && sitemapV2.pages[countV1 - 1].slug === plannedSlug, 'the deployed idea re-emits its recorded slug at position').toBe(true);
  expect(sitemapV2.pages.filter((page) => page.slug === plannedSlug).length === 1, 'the replay should not emit a duplicate page').toBe(true);
  const cycle2Idea = readLedger().update_cycles?.[1].sites[0].ideas[0];
  const cycle2Outcome = cycle2Idea?.outcome as { status: string; reason?: string };
  expect(cycle2Idea?.planned_slug === plannedSlug && cycle2Outcome.status === 'pending', 'the replay should reuse the deployed planned_slug without rejecting, got ' + JSON.stringify(cycle2Idea)).toBe(true);
  expect(lastPlanEntry().status === 'completed', 'the re-emission run should complete without drift').toBe(true);
});

test('fresh plan titles home pages with the persona business_name and schema/anchors read it', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const labeled = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
  const names = (twoCityConfig.sites as TestSite[]).map((site) => {
    const persona = JSON.parse(readFileSync(join(artifactRoot, site.site_id, '01-persona', 'persona.json'), 'utf8')) as Persona;
    const sitemap = JSON.parse(readFileSync(join(artifactRoot, site.site_id, '03-ia', 'sitemap.json'), 'utf8')) as { pages: Array<{ slug: string; page_kind: string; display_title: string }> };
    const home = sitemap.pages.find((page) => page.page_kind === 'home')!;
    return { site_id: site.site_id, business_name: persona.business_name, title: home.display_title };
  });
  for (const entry of names) {
    expect(entry.title === entry.business_name, entry.site_id + ' home display_title should be the business_name, got ' + JSON.stringify(entry)).toBe(true);
  }
  expect(new Set(names.map((entry) => entry.business_name)).size === names.length, 'fixture personas should carry distinct business names').toBe(true);
  expect(new Set(names.map((entry) => entry.title)).size === names.length, 'two sites with different business names should get different home titles').toBe(true);
  const schema = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '02-schema', 'schema.json'), 'utf8')) as { pages: Record<string, { payload: Array<Record<string, unknown>> }> };
  const site1Name = names.find((entry) => entry.site_id === 'site-1')!.business_name;
  const homePayload = JSON.stringify(schema.pages.home.payload);
  const bound = homePayload.split(JSON.stringify(site1Name)).length - 1;
  expect(bound >= 2, 'info-home binds both persona.business_name and page.display_title; sourced titles make both ' + site1Name + ', got ' + bound).toBe(true);
});

test('fresh plan titles provider_review, service_city and geo_cluster pages from their source fields', async () => {
  const config = testConfig([
    testSite('site-1', 'partner_business', 'Chicago'),
    testSite('site-2', 'review_or_comparison', 'Evanston'),
    testSite('site-4', 'local_qa', 'Naperville')
  ]);
  const configPath = await setupNetwork(config);
  const mixed = 'Ar\u014de Health & Wellness Co.';
  const providersPath = join(artifactRoot, '00-network', 'providers.json');
  const providers = JSON.parse(readFileSync(providersPath, 'utf8')) as {
    geographies: Array<{
      target_city: string;
      providers: Array<{ name: string }>;
      ranking: { order: string[]; evidence: Array<{ provider: string }> };
    }>
  };
  const evanston = providers.geographies.find((entry) => entry.target_city === 'Evanston')!;
  const renamed = evanston.providers[1].name;
  evanston.providers[1].name = mixed;
  evanston.ranking.order = evanston.ranking.order.map((name) => name === renamed ? mixed : name);
  evanston.ranking.evidence = evanston.ranking.evidence.map((entry) => ({ ...entry, provider: entry.provider === renamed ? mixed : entry.provider }));
  writeJson(providersPath, providers);
  // The rename changes provider_review slugs, so the pages_sha256 binding
  // setupNetwork seeded is stale; reseed eligibility against the new bytes.
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const slugFor = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
  const titleized = (slug: string): string => slug.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join(' ');
  const sitemapOf = (siteId: string) => JSON.parse(readFileSync(join(artifactRoot, siteId, '03-ia', 'sitemap.json'), 'utf8')) as {
    pages: Array<{ slug: string; url_path: string; page_kind: string; display_title: string; provider_name?: string; city?: string; geo_scope?: string }>
  };
  const review = sitemapOf('site-2');
  const reviewPages = review.pages.filter((page) => page.page_kind === 'provider_review');
  expect(reviewPages.length, 'a review site should draw provider_review pages').toBeGreaterThan(0);
  for (const page of reviewPages) {
    expect(page.display_title === page.provider_name, 'provider_review title should equal provider_name byte for byte, got ' + JSON.stringify(page)).toBe(true);
    // accent-safe-slugs criterion 1: the accented provider folds to the
    // new-rule literal; ASCII providers keep matching the pre-change oracle.
    const expectedSlug = page.provider_name === mixed ? 'aroe-health-wellness-co' : slugFor(page.provider_name as string);
    expect(page.slug === expectedSlug, 'provider_review slug is ' + expectedSlug + ', got ' + page.slug).toBe(true);
    expect(page.url_path.endsWith('/' + page.slug), 'provider_review url_path is unchanged').toBe(true);
  }
  const mixedPage = reviewPages.find((page) => page.provider_name === mixed)!;
  expect(mixedPage.display_title === mixed, 'casing, &, . and non-ASCII letters survive byte for byte').toBe(true);
  expect(mixedPage.display_title !== titleized(mixedPage.slug), 'the sourced title is not the old titleize output').toBe(true);
  const partner = sitemapOf('site-1');
  const serviceCities = partner.pages.filter((page) => page.page_kind === 'service_city');
  expect(serviceCities.length, 'a partner site should draw service_city pages').toBeGreaterThan(0);
  for (const page of serviceCities) {
    expect(page.display_title === page.city, 'service_city title should equal city byte for byte, got ' + JSON.stringify(page)).toBe(true);
    expect(page.slug === slugFor(page.city as string), 'service_city slug is unchanged slugify(city)').toBe(true);
    expect(page.url_path.endsWith('/' + page.slug), 'service_city url_path is unchanged').toBe(true);
  }
  const localQa = sitemapOf('site-4');
  const geoClusters = localQa.pages.filter((page) => page.page_kind === 'geo_cluster');
  expect(geoClusters.length, 'a local_qa site should draw geo_cluster pages').toBeGreaterThan(0);
  for (const page of geoClusters) {
    expect(page.display_title === page.geo_scope, 'geo_cluster title should equal geo_scope byte for byte, got ' + JSON.stringify(page)).toBe(true);
    expect(page.slug === slugFor(page.geo_scope as string), 'geo_cluster slug is unchanged slugify(geo_scope)').toBe(true);
    expect(page.url_path.endsWith('/' + page.slug), 'geo_cluster url_path is unchanged').toBe(true);
  }
  for (const [label, doc] of [['partner_business', partner], ['review_or_comparison', review], ['local_qa', localQa]] as const) {
    // about-identity-title: 'about' leaves this loop — its title is the
    // persona's editorial_identity.about_title now; the other kinds stay on
    // titleize(slug).
    for (const page of doc.pages.filter((entry) => ['service', 'contact', 'blog_post', 'thank_you'].includes(entry.page_kind))) {
      expect(page.display_title === titleized(page.slug), label + ' ' + page.page_kind + ' title should stay on titleize(slug), got ' + page.display_title).toBe(true);
    }
    const aboutPage = doc.pages.find((entry) => entry.page_kind === 'about');
    expect(aboutPage !== undefined, label + ' sitemap should carry an about page').toBe(true);
    expect(aboutPage!.display_title !== titleized(aboutPage!.slug), label + ' about title should be the identity about_title, not titleize(slug)').toBe(true);
  }
});

function titleizeSlug(slug: string): string {
  return slug.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join(' ');
}

test('an update replan against a snapshot with old titles completes without PLAN_DRIFT and keeps recorded titles', async () => {
  // site-1/site-3 give the footer quota and the partial_match anchor mix
  // non-review candidates; every site rides the cycle open, so each replans
  // against its own old-titles snapshot.
  const reviewSite = testConfig([
    testSite('site-1', 'partner_business', 'Chicago'),
    testSite('site-2', 'review_or_comparison', 'Evanston'),
    testSite('site-3', 'info_or_blog', 'Naperville')
  ]);
  const configPath = await setupNetwork(reviewSite);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  // Simulate a site planned before sourced titles: the snapshot holds the old
  // generator output (home "Home", titleized provider titles) with the schema
  // the old title values produced.
  const sitemapPath = join(artifactRoot, 'site-2', '03-ia', 'sitemap.json');
  const sitemap = loadSitemap(sitemapPath);
  sitemap.pages = sitemap.pages.map((page) => ({
    ...page,
    display_title: page.page_kind === 'home' ? 'Home' : page.page_kind === 'provider_review' ? titleizeSlug(page.slug) : page.display_title
  }));
  writeJson(sitemapPath, sitemap);
  // Old-generator artifacts for site-1 and site-3 too: titleized titles on
  // their service_city draws, keeping home 'Home' (the old home was 'Home').
  for (const sid of ['site-1', 'site-3']) {
    const peerMapPath = join(artifactRoot, sid, '03-ia', 'sitemap.json');
    const peerMap = loadSitemap(peerMapPath);
    peerMap.pages = peerMap.pages.map((page) => ({
      ...page,
      display_title: page.page_kind === 'home' ? 'Home' : ['service_city', 'geo_cluster', 'provider_review'].includes(page.page_kind) ? titleizeSlug(page.slug) : page.display_title
    }));
    writeJson(peerMapPath, peerMap);
  }
  const labeled = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
  const providersDoc = JSON.parse(readFileSync(join(artifactRoot, '00-network', 'providers.json'), 'utf8')) as {
    geographies: Array<{ target_city: string; providers: Array<{ name: string; website: { value: string } }> }>
  };
  // Schema binds page.display_title, so every site's old snapshot needs the
  // schema re-rendered from its old-title sitemap, not only site-2's.
  for (const cfgSite of reviewSite.sites) {
    const sid = cfgSite.site_id;
    const siteSitemap = loadSitemap(join(artifactRoot, sid, '03-ia', 'sitemap.json'));
    const oldSchema = renderSiteSchema({
      siteType: cfgSite.site_type,
      sitemap: siteSitemap,
      persona: loadPersona(join(artifactRoot, sid, '01-persona', 'persona.json')),
      intake: (cfgSite.entity_intake ?? null) as never,
      geography: { city: cfgSite.target_city, region: labeled.geography.region, country: labeled.geography.country },
      seedHex: siteSeed(sha256(stableJsonForHash(labeled as never)), sid),
      siteBaseUrl: 'https://' + sid + '.example',
      client: { name: labeled.client.name, primary_site: labeled.client.primary_site },
      providers: providersDoc.geographies.find((entry) => entry.target_city === cfgSite.target_city)!.providers
    });
    writeJson(join(artifactRoot, sid, '02-schema', 'schema.json'), oldSchema);
  }
  await publishAll(reviewSite, 'rev-1');
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'open', ideas: [] },
    { site_id: 'site-2', state: 'open', ideas: [] },
    { site_id: 'site-3', state: 'open', ideas: [] }
  ]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  expect(lastPlanEntry().status === 'completed', 'the replan should complete without PLAN_DRIFT, got ' + JSON.stringify(lastPlanEntry())).toBe(true);
  for (const sid of ['site-1', 'site-2', 'site-3']) {
    const snap = (await currentSnapshot(networkId, sid))!;
    const snapSitemap = loadSitemap(join(snap.tree_root, '03-ia', 'sitemap.json'));
    const written = JSON.parse(readFileSync(join(artifactRoot, sid, '03-ia', 'sitemap.json'), 'utf8')) as { pages: Array<{ slug: string; display_title: string }> };
    expect(written.pages.map((page) => page.display_title), sid + ' keeps its recorded titles').toEqual(snapSitemap.pages.map((page) => page.display_title));
  }
  const writtenSitemap = JSON.parse(readFileSync(sitemapPath, 'utf8')) as { pages: Array<{ slug: string; display_title: string }> };
  const home = writtenSitemap.pages.find((page) => page.slug === 'home')!;
  expect(home.display_title === 'Home', 'the snapshot-covered home keeps its recorded title, got ' + home.display_title).toBe(true);
  const site2Snap = (await currentSnapshot(networkId, 'site-2'))!;
  const snapSchema = JSON.parse(readFileSync(join(site2Snap.tree_root, '02-schema', 'schema.json'), 'utf8')) as unknown;
  const writtenSchema = JSON.parse(readFileSync(join(artifactRoot, 'site-2', '02-schema', 'schema.json'), 'utf8')) as unknown;
  expect(stableJsonForHash(writtenSchema as never) === stableJsonForHash(snapSchema as never), 'the schema derived from recorded titles stays unchanged').toBe(true);
});

test('an update cycle keeps a recorded pooled contact slug and title', async () => {
  // site-1's deployed snapshot holds a sitemap drawn before the /contact/
  // rule: its contact entry keeps the pooled slug parking, so the update
  // must reproduce that route and title instead of normalizing to contact.
  const pooledSlug = 'parking';
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const sitemapPath = join(artifactRoot, 'site-1', '03-ia', 'sitemap.json');
  const sitemap = loadSitemap(sitemapPath);
  sitemap.pages = sitemap.pages.map((page) => page.page_kind === 'contact'
    ? { ...page, slug: pooledSlug, url_path: '/parking', display_title: 'Parking' }
    : page.page_kind === 'thank_you'
      ? { ...page, url_path: '/parking/thank-you', parent_url_path: '/parking' }
      : page);
  writeJson(sitemapPath, sitemap);
  const labeled = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
  const providersDoc = JSON.parse(readFileSync(join(artifactRoot, '00-network', 'providers.json'), 'utf8')) as {
    geographies: Array<{ target_city: string; providers: Array<{ name: string; website: { value: string } }> }>
  };
  const cfgSite = (labeled.sites as TestSite[]).find((site) => site.site_id === 'site-1')!;
  const oldSchema = renderSiteSchema({
    siteType: cfgSite.site_type,
    sitemap,
    persona: loadPersona(join(artifactRoot, 'site-1', '01-persona', 'persona.json')),
    intake: (cfgSite.entity_intake ?? null) as never,
    geography: { city: cfgSite.target_city, region: labeled.geography.region, country: labeled.geography.country },
    seedHex: siteSeed(sha256(stableJsonForHash(labeled as never)), 'site-1'),
    siteBaseUrl: 'https://site-1.example',
    client: { name: labeled.client.name, primary_site: labeled.client.primary_site },
    providers: providersDoc.geographies.find((entry) => entry.target_city === cfgSite.target_city)!.providers
  });
  // The snapshot holds only the files the keep and refuse gates read: the
  // recorded persona, the pooled-slug sitemap and its re-rendered schema.
  const revision = 'rev-parking';
  const snapshotSiteRoot = join(deployedSnapshotRoot(networkId, 'site-1'), 'revisions', revision, 'tree');
  mkdirSync(join(snapshotSiteRoot, '01-persona'), { recursive: true });
  mkdirSync(join(snapshotSiteRoot, '03-ia'), { recursive: true });
  mkdirSync(join(snapshotSiteRoot, '02-schema'), { recursive: true });
  writeFileSync(join(snapshotSiteRoot, '01-persona', 'persona.json'), readFileSync(join(artifactRoot, 'site-1', '01-persona', 'persona.json')));
  writeJson(join(snapshotSiteRoot, '03-ia', 'sitemap.json'), sitemap);
  writeJson(join(snapshotSiteRoot, '02-schema', 'schema.json'), oldSchema);
  const snapshotRoot = deployedSnapshotRoot(networkId, 'site-1');
  writeJson(join(snapshotRoot, 'revisions', revision, 'snapshot.json'), {
    revision,
    dist_tree_hash: 'd'.repeat(64),
    version_id: null,
    deployed_at: NOW,
    tree_hash: snapshotTreeHash(join(snapshotRoot, 'revisions', revision, 'tree'))
  });
  writeJson(join(snapshotRoot, 'current.json'), { revision });
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  expect(lastPlanEntry().status === 'completed', 'the update plan should complete, got ' + JSON.stringify(lastPlanEntry())).toBe(true);
  const written = loadSitemap(sitemapPath);
  const contact = written.pages.find((page) => page.page_kind === 'contact')!;
  expect(contact.slug === pooledSlug && contact.url_path === '/parking' && contact.display_title === 'Parking',
    'the recorded pooled route and title should survive the update, got ' + JSON.stringify(contact)).toBe(true);
});

test('an update cycle replays the recorded contact pair instead of redrawing it', async () => {
  // contact-form-profiles: once picks are profile-keyed, a recorded
  // contact_pair must be replayed or every update run drifts on it.
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const sitemapPath = join(artifactRoot, 'site-1', '03-ia', 'sitemap.json');
  const sitemap = loadSitemap(sitemapPath) as Sitemap & { pages: Array<Sitemap['pages'][number] & { contact_pair?: { field_profile: string; layout: string } }> };
  const recorded = sitemap.pages.find((page) => page.page_kind === 'contact')!.contact_pair!;
  const other = contactPairs().find(
    (pair) => pair.field_profile !== recorded.field_profile && pair.layout !== recorded.layout
  )!;
  sitemap.pages = sitemap.pages.map((page) => page.page_kind === 'contact' ? { ...page, contact_pair: { ...other } } : page);
  writeJson(sitemapPath, sitemap);
  // Snapshot coverage mirrors the pooled-slug test: persona, the mutated
  // sitemap and the schema the artifact copy already holds.
  const revision = 'rev-pair';
  const snapshotSiteRoot = join(deployedSnapshotRoot(networkId, 'site-1'), 'revisions', revision, 'tree');
  mkdirSync(join(snapshotSiteRoot, '01-persona'), { recursive: true });
  mkdirSync(join(snapshotSiteRoot, '03-ia'), { recursive: true });
  mkdirSync(join(snapshotSiteRoot, '02-schema'), { recursive: true });
  writeFileSync(join(snapshotSiteRoot, '01-persona', 'persona.json'), readFileSync(join(artifactRoot, 'site-1', '01-persona', 'persona.json')));
  writeJson(join(snapshotSiteRoot, '03-ia', 'sitemap.json'), sitemap);
  writeFileSync(join(snapshotSiteRoot, '02-schema', 'schema.json'), readFileSync(join(artifactRoot, 'site-1', '02-schema', 'schema.json')));
  const snapshotRoot = deployedSnapshotRoot(networkId, 'site-1');
  writeJson(join(snapshotRoot, 'revisions', revision, 'snapshot.json'), {
    revision,
    dist_tree_hash: 'd'.repeat(64),
    version_id: null,
    deployed_at: NOW,
    tree_hash: snapshotTreeHash(join(snapshotRoot, 'revisions', revision, 'tree'))
  });
  writeJson(join(snapshotRoot, 'current.json'), { revision });
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  expect(lastPlanEntry().status === 'completed', 'the update plan should complete, got ' + JSON.stringify(lastPlanEntry())).toBe(true);
  const written = loadSitemap(sitemapPath) as Sitemap & { pages: Array<Sitemap['pages'][number] & { contact_pair?: { field_profile: string; layout: string } }> };
  const contact = written.pages.find((page) => page.page_kind === 'contact')!;
  expect(contact.contact_pair, 'the recorded contact pair should be replayed verbatim').toEqual(other);
});

test('a handed-off affected site halts UPDATE_SITE_HANDED_OFF', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await markDeployed('site-1');
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  await updateNetworkLedger(ledgerPath, (ledger) => ({
    ...ledger,
    sites: ledger.sites.map((site) => site.site_id === 'site-1' ? { ...site, current_state: 'handed_off', handed_off: true } : site)
  }));
  const error = await planError(configPath);
  expect(error.message.includes('UPDATE_SITE_HANDED_OFF') && error.message.includes('site-1'), 'the halt should name the handed-off site, got: ' + error.message).toBe(true);
});

test('a trailing 1.1.0 peer reserves its identity and a 1.0.0 peer contributes nothing', async () => {
  const config = testConfig([
    testSite('site-1', 'info_or_blog', 'Chicago'),
    testSite('site-2', 'review_or_comparison', 'Evanston'),
    testSite('site-3', 'info_or_blog', 'Naperville')
  ]);
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  // Age site-3's persona to schema 1.0.0 in place: no editorial_identity key.
  const site3PersonaPath = join(artifactRoot, 'site-3', '01-persona', 'persona.json');
  const site3Persona = JSON.parse(readFileSync(site3PersonaPath, 'utf8')) as Record<string, unknown>;
  delete site3Persona.editorial_identity;
  site3Persona._schema_version = '1.0.0';
  writeJson(site3PersonaPath, site3Persona);
  const site2PersonaPath = join(artifactRoot, 'site-2', '01-persona', 'persona.json');
  const site2BytesBefore = readFileSync(site2PersonaPath);
  const site3BytesBefore = readFileSync(site3PersonaPath);
  const site2Identity = (JSON.parse(site2BytesBefore.toString('utf8')) as Persona).editorial_identity.identity_id;
  const site1PersonaPath = join(artifactRoot, 'site-1', '01-persona', 'persona.json');
  const site1BytesBefore = readFileSync(site1PersonaPath);
  // Open a cycle for site-1 only: site-2 and site-3 become read-only peers, and
  // site-2 sits after site-1 in config order, so its id must be pre-reserved.
  await markDeployed('site-1');
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const site1Persona = JSON.parse(readFileSync(site1PersonaPath, 'utf8')) as Persona;
  const site1Identity = site1Persona.editorial_identity.identity_id;
  expect(readFileSync(site1PersonaPath).equals(site1BytesBefore), 'the replanned site should reproduce its persona byte-identically').toBe(true);
  expect(site1Identity !== site2Identity, 'the replanned site should not draw the trailing 1.1.0 peer identity ' + site2Identity).toBe(true);
  expect(readFileSync(site2PersonaPath).equals(site2BytesBefore), 'the 1.1.0 peer persona should be byte-identical').toBe(true);
  expect(readFileSync(site3PersonaPath).equals(site3BytesBefore), 'the 1.0.0 peer persona should be byte-identical').toBe(true);
  expect(lastPlanEntry().status === 'completed', 'the peer-reservation run should complete').toBe(true);
  // Same inputs, same identities: rerun the open cycle unchanged.
  const before = artifactBytes();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const after = artifactBytes();
  for (const [path, bytes] of before) {
    expect(after.get(path)?.equals(bytes) === true, path + ' should be byte-identical across reruns').toBe(true);
  }
  const site1IdentityAgain = (JSON.parse(readFileSync(join(artifactRoot, 'site-1', '01-persona', 'persona.json'), 'utf8')) as Persona).editorial_identity.identity_id;
  expect(site1IdentityAgain === site1Identity, 'a rerun should draw the same identity').toBe(true);
});

test('an affected site that would draw a reserved trailing-peer identity redraws past it', async () => {
  const config = testConfig([
    testSite('site-1', 'info_or_blog', 'Chicago'),
    testSite('site-2', 'review_or_comparison', 'Evanston'),
    testSite('site-3', 'info_or_blog', 'Naperville')
  ]);
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  // site-1 is first in config order, so it always draws under an empty
  // blacklist; stamp that identity onto the trailing peer so the rerun's
  // reproduced pick collides with a reserved id and must retry past it.
  const natural = (JSON.parse(readFileSync(join(project.root, 'probe', 'site-1', 'persona.json'), 'utf8')) as Persona).editorial_identity.identity_id;
  const site2PersonaPath = join(artifactRoot, 'site-2', '01-persona', 'persona.json');
  const site2Persona = JSON.parse(readFileSync(site2PersonaPath, 'utf8')) as Persona;
  site2Persona.editorial_identity.identity_id = natural;
  writeJson(site2PersonaPath, site2Persona);
  const site2BytesBefore = readFileSync(site2PersonaPath);
  await markDeployed('site-1');
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const site1Persona = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '01-persona', 'persona.json'), 'utf8')) as Persona;
  expect(site1Persona.editorial_identity.identity_id !== natural, 'the reserved peer id should force the pick off ' + natural).toBe(true);
  expect(readFileSync(site2PersonaPath).equals(site2BytesBefore), 'the peer persona should be byte-identical').toBe(true);
  expect(lastPlanEntry().status === 'completed', 'the retry run should complete').toBe(true);
});

test('a network larger than the identity pool halts before any write naming both counts', async () => {
  resetRoots();
  const config = testConfig(Array.from({ length: 21 }, (_v, i) => testSite('site-' + String(i + 1), 'info_or_blog', 'Chicago')));
  const configPath = join(project.root, 'config-oversized.json');
  // init requires one distinct hosting account per site, so a 21-site
  // oversized network needs a 21-account pool to reach the plan halt.
  config.infrastructure!.cf_hosting_pool = Array.from({ length: 21 }, (_v, i) => ({
    cf_hosting_label: 'cf-pool-' + String(i + 1),
    account_id: '000000000000000000000000000000' + String(i + 1).padStart(2, '0'),
    account_id_env: 'CF_POOL_' + String(i + 1) + '_ACCOUNT_ID',
    api_token_env: 'CF_POOL_' + String(i + 1) + '_API_TOKEN'
  }));
  writeJson(configPath, config);
  writeProviders(config);
  writeCitations();
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  const error = await planError(configPath);
  expect(error.message.includes('identity_pool_exhausted'), 'an oversized network should halt on the pool fit check, got: ' + error.message).toBe(true);
  expect(error.message.includes('20') && error.message.includes('21'), 'the halt should name the pool size and the site count, got: ' + error.message).toBe(true);
  const strayTemps = [...artifactBytes().keys()].filter((rel) => rel.endsWith('.plan-tmp'));
  expect(strayTemps.length === 0, 'no .plan-tmp files should exist after the halt, got ' + JSON.stringify(strayTemps)).toBe(true);
  expect(existsSync(join(artifactRoot, 'site-1', '01-persona', 'persona.json')), 'no persona should be written').toBe(false);
  const entry = lastPlanEntry();
  expect(entry.status === 'failed' && entry.error !== null && entry.error.includes('identity_pool_exhausted'), 'the failed entry should carry the pool halt').toBe(true);
});

test('the CLI entry runs a full plan and exits 0', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  const result = spawnSync(process.execPath, [
    resolve(import.meta.dir, '../scripts/network-plan.ts'),
    '--config', configPath,
    '--control-root', controlRoot,
    '--artifact-root', artifactRoot,
    '--now', NOW
  ], { encoding: 'utf8', env: { ...process.env } });
  expect(result.status === 0, 'the plan CLI should exit 0, got stderr: ' + result.stderr).toBe(true);
  expect(result.stdout.trim() === ledgerPath, 'the CLI should print the ledger path, got: ' + result.stdout).toBe(true);
});

test('the CLI entry exits 1 with the typed error on a halt', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  const result = spawnSync(process.execPath, [
    resolve(import.meta.dir, '../scripts/network-plan.ts'),
    '--config', configPath,
    '--control-root', controlRoot,
    '--artifact-root', artifactRoot,
    '--now', NOW,
    '--extra', 'flag'
  ], { encoding: 'utf8', env: { ...process.env } });
  // unknown flags are ignored by parseFlags; instead trigger a real halt by removing the ledger
  expect(result.status === 0, 'extra flags are tolerated, got: ' + result.status).toBe(true);
  rmSync(ledgerPath);
  const halted = spawnSync(process.execPath, [
    resolve(import.meta.dir, '../scripts/network-plan.ts'),
    '--config', configPath,
    '--control-root', controlRoot,
    '--artifact-root', artifactRoot
  ], { encoding: 'utf8', env: { ...process.env } });
  expect(halted.status === 1, 'a missing ledger should exit 1, got: ' + String(halted.status)).toBe(true);
  expect(halted.stderr.includes('PLAN_LEDGER_MISSING'), 'stderr should carry the halt, got: ' + halted.stderr).toBe(true);
});

// ---- one-client-link: placement and anchor mix (plan D3/D4) ----

function specSitemap(siteId: string, siteType: string, kinds: Array<[string, string]>): Sitemap {
  return {
    _schema_version: '0.1.0',
    site_id: siteId,
    site_type: siteType as Sitemap['site_type'],
    niche: 'plumbing',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: 'spec-seed',
    pages: kinds.map(([kind, slug]) => ({
      url_path: kind === 'home' ? '/' : '/' + slug,
      slug,
      page_kind: kind as Sitemap['pages'][number]['page_kind'],
      parent_url_path: kind === 'home' ? null : '/',
      display_title: slug,
      depth: kind === 'home' ? 0 : 1
    }))
  };
}

function spec(siteId: string, siteType: string, kinds: Array<[string, string]>): SitePlacementSpec {
  return { site_id: siteId, site_type: siteType as SitePlacementSpec['site_type'], sitemap: specSitemap(siteId, siteType, kinds), seed: 'seed-' + siteId };
}

const nonReview = (siteId: string): SitePlacementSpec => spec(siteId, 'info_or_blog', [['home', 'home'], ['article', 'a-1']]);
const review = (siteId: string): SitePlacementSpec => spec(siteId, 'review_or_comparison', [['home', 'home'], ['topn_list', 'top-a'], ['topn_list', 'top-b']]);

test('placement counts: 1/5/6/10/11 all-non-review sites take 1/1/2/2/3 footer', () => {
  for (const [count, expectedFooter] of [[1, 1], [5, 1], [6, 2], [10, 2], [11, 3]] as const) {
    const sites = Array.from({ length: count }, (_v, i) => nonReview('site-' + String(i + 1)));
    const placements = planSitePlacements(sites, 'pick-seed');
    const footers = [...placements.values()].filter((entry) => entry.placement === 'footer').length;
    const homes = [...placements.values()].filter((entry) => entry.placement === 'home').length;
    expect(footers === expectedFooter && homes === count - expectedFooter, count + ' sites should take ' + expectedFooter + ' footer, got ' + String(footers)).toBe(true);
  }
});

test('review sites rank; the picked page is the first hashOrder topn slug; reruns are stable', () => {
  const sites = [review('site-r'), nonReview('site-1'), nonReview('site-2'), nonReview('site-3'), nonReview('site-4'), nonReview('site-5')];
  const first = planSitePlacements(sites, 'pick-seed');
  const second = planSitePlacements(sites, 'pick-seed');
  expect(first.get('site-r')?.placement).toBe('rank');
  const topn = ['top-a', 'top-b'].sort((a, b) => {
    const left = sha256(a + '|seed-site-r|rank-topn');
    const right = sha256(b + '|seed-site-r|rank-topn');
    return left < right ? -1 : left > right ? 1 : 0;
  });
  expect(first.get('site-r')?.rankSlug).toBe(topn[0]);
  expect([...first.entries()]).toEqual([...second.entries()]);
  expect(first.get('site-r')?.homeSlug).toBeUndefined();
});

test('too few non-review sites halts INSUFFICIENT_FOOTER_CANDIDATES', () => {
  const sites = [review('r-1'), review('r-2'), review('r-3'), review('r-4'), review('r-5'), nonReview('site-1')];
  let message = '';
  try {
    planSitePlacements(sites, 'pick-seed');
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.includes('INSUFFICIENT_FOOTER_CANDIDATES') && message.includes('needed 2') && message.includes('available 1'), 'expected the footer-candidate halt, got: ' + message).toBe(true);
});

test('a review site without a topn_list page halts RANK_TOPN_PAGE_MISSING', () => {
  const sites = [nonReview('site-1'), nonReview('site-2'), spec('site-r', 'review_or_comparison', [['home', 'home']])];
  let message = '';
  try {
    planSitePlacements(sites, 'pick-seed');
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.includes('RANK_TOPN_PAGE_MISSING') && message.includes('site-r'), 'expected the rank halt, got: ' + message).toBe(true);
});

test('a home-placed site without a home page halts HOME_PAGE_MISSING', () => {
  // 2 non-review sites, both missing home: the one that lands outside the
  // footer set must halt; the pick itself cannot save it.
  const sites = [
    spec('site-1', 'info_or_blog', [['article', 'a-1']]),
    spec('site-2', 'info_or_blog', [['article', 'a-1']])
  ];
  let message = '';
  try {
    planSitePlacements(sites, 'pick-seed');
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.includes('HOME_PAGE_MISSING'), 'expected the home halt, got: ' + message).toBe(true);
});

test('anchor mix: rank takes branded, footer takes branded|naked, partial lands on home only', () => {
  const placements = new Map<string, { placement: 'footer' | 'rank' | 'home' }>([
    ['site-r', { placement: 'rank' }],
    ['site-f', { placement: 'footer' }],
    ['site-h1', { placement: 'home' }],
    ['site-h2', { placement: 'home' }],
    ['site-h3', { placement: 'home' }]
  ]);
  const siteIds = [...placements.keys()];
  // desired for 5 sites: raw {3, 1.25, 0.75, 0} -> floors {3,1,0,0} + naked
  // remainder -> {3, 1, 1, 0}; rank consumes one branded, partial goes to a
  // home, footer draws from the branded|naked pool.
  const anchors = assignSiteAnchors(placements, siteIds, { branded: 0.6, partial_match: 0.25, naked: 0.15, exact_match: 0 }, 5, { branded: 0, partial_match: 0, naked: 0, exact_match: 0 }, 'pick-seed');
  expect(anchors.get('site-r')).toBe('branded');
  expect(['branded', 'naked'].includes(anchors.get('site-f') as string)).toBe(true);
  const homeAnchors = ['site-h1', 'site-h2', 'site-h3'].map((id) => anchors.get(id) as string);
  expect(homeAnchors.filter((type) => type === 'partial_match').length).toBe(1);
  const counts = { branded: 0, partial_match: 0, naked: 0, exact_match: 0 };
  for (const type of anchors.values()) counts[type] += 1;
  expect(counts).toEqual({ branded: 3, partial_match: 1, naked: 1, exact_match: 0 });
  const rerun = assignSiteAnchors(placements, siteIds, { branded: 0.6, partial_match: 0.25, naked: 0.15, exact_match: 0 }, 5, { branded: 0, partial_match: 0, naked: 0, exact_match: 0 }, 'pick-seed');
  expect([...rerun.entries()]).toEqual([...anchors.entries()]);
});

test('the #631 shape: drawn peers leave one branded, and an affected rank site takes it', () => {
  // Issue #631: an update cycle halted "rank sites need branded" while one
  // branded anchor was still free — peer anchors were charged once through
  // usedSoFar and again through peerCapacity. Fixture: 6 sites, 5 spent
  // peers whose recorded anchor_summary sums supply one anchor each (three
  // footer peers drew branded, the other footer and the home peer drew
  // partial_match); desired {branded:4, partial_match:1, naked:1} leaves a
  // branded deficit of exactly 1 for the affected rank site.
  const placements = new Map<string, { placement: 'footer' | 'rank' | 'home' }>([
    ['site-r', { placement: 'rank' }],
    ['site-p1', { placement: 'footer' }],
    ['site-p2', { placement: 'footer' }],
    ['site-p3', { placement: 'footer' }],
    ['site-p4', { placement: 'footer' }],
    ['site-p5', { placement: 'home' }]
  ]);
  const used = { branded: 3, partial_match: 2, naked: 0, exact_match: 0 };
  const anchors = assignSiteAnchors(placements, ['site-r'], { branded: 0.6, partial_match: 0.25, naked: 0.15, exact_match: 0 }, 6, used, 'pick-seed');
  expect(anchors.get('site-r')).toBe('branded');
  expect(anchors.size).toBe(1);
});

test('peers holding every desired branded halt the affected rank naming anchor_distribution', () => {
  // Criterion 2: the halt stays when peers already spent the whole branded
  // share, and its message names the recovery — change anchor_distribution
  // or the affected set.
  const placements = new Map<string, { placement: 'footer' | 'rank' | 'home' }>([
    ['site-r', { placement: 'rank' }],
    ['site-p1', { placement: 'footer' }],
    ['site-p2', { placement: 'footer' }],
    ['site-p3', { placement: 'footer' }],
    ['site-p4', { placement: 'footer' }],
    ['site-p5', { placement: 'footer' }]
  ]);
  const used = { branded: 5, partial_match: 0, naked: 0, exact_match: 0 };
  let message = '';
  try {
    assignSiteAnchors(placements, ['site-r'], { branded: 0.6, partial_match: 0.25, naked: 0.15, exact_match: 0 }, 6, used, 'pick-seed');
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.includes('ANCHOR_MIX_UNPLACEABLE') && message.includes('rank sites need branded'), 'the rank halt should fire, got: ' + message).toBe(true);
  expect(message.includes('anchor_distribution') && message.includes('affected'), 'the halt should name the recovery, got: ' + message).toBe(true);
});

test('a partial_match deficit with a peer home but no affected home plans; with no home anywhere it halts', () => {
  // Criterion 3: peerCapacity.home === 0 stays in the halt — a peer home
  // satisfies the network's home need (its recorded draw already covered the
  // placement), so a partial deficit plans; a network with no home at all
  // still halts. The peer home here drew branded, leaving the partial
  // deficit open for the affected sites.
  const mix = { branded: 0.5, partial_match: 0.25, naked: 0.25, exact_match: 0 };
  const withHomePeer = new Map<string, { placement: 'footer' | 'rank' | 'home' }>([
    ['site-r', { placement: 'rank' }],
    ['site-f', { placement: 'footer' }],
    ['site-h', { placement: 'home' }],
    ['site-p1', { placement: 'footer' }],
    ['site-p2', { placement: 'footer' }]
  ]);
  const anchors = assignSiteAnchors(withHomePeer, ['site-r', 'site-f'], mix, 5, { branded: 1, partial_match: 0, naked: 0, exact_match: 0 }, 'pick-seed');
  expect(anchors.get('site-r')).toBe('branded');
  expect(['branded', 'naked'].includes(anchors.get('site-f') as string)).toBe(true);
  const noHome = new Map<string, { placement: 'footer' | 'rank' | 'home' }>([
    ['site-r', { placement: 'rank' }],
    ['site-f', { placement: 'footer' }],
    ['site-p1', { placement: 'footer' }],
    ['site-p2', { placement: 'footer' }],
    ['site-p3', { placement: 'footer' }]
  ]);
  let message = '';
  try {
    assignSiteAnchors(noHome, ['site-r', 'site-f'], mix, 5, { branded: 1, partial_match: 0, naked: 0, exact_match: 0 }, 'pick-seed');
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.includes('ANCHOR_MIX_UNPLACEABLE') && message.includes('partial_match needs a home site'), 'the no-home halt should fire, got: ' + message).toBe(true);
});

test('spent peers leave the deficit for affected sites: counts reach desired and home leftovers stay placeable', () => {
  // Was 'anchor fallback beyond the deficit cycles placeable types': its
  // expected map pinned the double charge (peerCapacity subtracted on top of
  // usedSoFar), so the deficit tokens never reached the affected homes.
  // Rewritten to assert the corrected assignments and totals (signpost 4a).
  // Fixture A — review-B F1 peer skew kept: 8 sites, 4 spent peers
  // (2 footer + 2 home, all branded), 4 affected home sites. desired is
  // {branded:5, partial_match:2, naked:1}; the used branded:4 leaves
  // {branded:1, partial_match:2, naked:1} for the four homes.
  const placementsA = new Map<string, { placement: 'footer' | 'rank' | 'home' }>([
    ['site-1', { placement: 'footer' }],
    ['site-2', { placement: 'footer' }],
    ['site-3', { placement: 'home' }],
    ['site-4', { placement: 'home' }],
    ['site-5', { placement: 'home' }],
    ['site-6', { placement: 'home' }],
    ['site-7', { placement: 'home' }],
    ['site-8', { placement: 'home' }]
  ]);
  const affectedA = ['site-5', 'site-6', 'site-7', 'site-8'];
  const mixA = { branded: 0.6316, partial_match: 0.2632, naked: 0.1052, exact_match: 0 };
  const usedA = { branded: 4, partial_match: 0, naked: 0, exact_match: 0 };
  const anchorsA = assignSiteAnchors(placementsA, affectedA, mixA, 8, usedA, 'pick-seed');
  const homeOrderA = hashOrder(affectedA, '|anchor-home', 'pick-seed');
  expect([...anchorsA.entries()]).toEqual(homeOrderA.map((id, index) => [id, ['partial_match', 'partial_match', 'branded', 'naked'][index]]));
  const totalsA: Record<string, number> = { ...usedA };
  for (const type of anchorsA.values()) totalsA[type] += 1;
  expect(totalsA).toEqual({ branded: 5, partial_match: 2, naked: 1, exact_match: 0 });
  // Fixture B — 11 sites, 6 spent home peers ({branded:5, partial_match:1}),
  // 5 affected homes: the {branded:2, partial_match:2, naked:1} deficit
  // covers every home and the extra branded lands on a home leftover. Every
  // leftover home still takes only a placeable type, never exact_match.
  const placementsB = new Map<string, { placement: 'footer' | 'rank' | 'home' }>([
    ['site-1', { placement: 'home' }],
    ['site-2', { placement: 'home' }],
    ['site-3', { placement: 'home' }],
    ['site-4', { placement: 'home' }],
    ['site-5', { placement: 'home' }],
    ['site-6', { placement: 'home' }],
    ['site-7', { placement: 'home' }],
    ['site-8', { placement: 'home' }],
    ['site-9', { placement: 'home' }],
    ['site-10', { placement: 'home' }],
    ['site-11', { placement: 'home' }]
  ]);
  const affectedB = ['site-7', 'site-8', 'site-9', 'site-10', 'site-11'];
  const usedB = { branded: 5, partial_match: 1, naked: 0, exact_match: 0 };
  const anchorsB = assignSiteAnchors(placementsB, affectedB, mixA, 11, usedB, 'pick-seed');
  const homeOrderB = hashOrder(affectedB, '|anchor-home', 'pick-seed');
  expect([...anchorsB.entries()]).toEqual(homeOrderB.map((id, index) => [id, ['partial_match', 'partial_match', 'branded', 'branded', 'naked'][index]]));
  for (const type of anchorsB.values()) {
    expect(['branded', 'partial_match', 'naked'].includes(type), 'a home leftover must stay placeable, never exact_match, got: ' + type).toBe(true);
  }
});

test('anchor mix halts ANCHOR_MIX_UNPLACEABLE when a desired type cannot be placed', () => {
  const placements = new Map<string, { placement: 'footer' | 'rank' | 'home' }>([
    ['site-1', { placement: 'footer' }],
    ['site-2', { placement: 'footer' }]
  ]);
  const used = { branded: 0, partial_match: 0, naked: 0, exact_match: 0 };
  let exactMessage = '';
  try {
    assignSiteAnchors(placements, ['site-1', 'site-2'], { branded: 0.5, partial_match: 0, naked: 0.3, exact_match: 0.2 }, 5, used, 'pick-seed');
  } catch (error) {
    exactMessage = (error as Error).message;
  }
  expect(exactMessage.includes('ANCHOR_MIX_UNPLACEABLE') && exactMessage.includes('exact_match'), 'exact_match should be unplaceable, got: ' + exactMessage).toBe(true);
  let partialMessage = '';
  try {
    assignSiteAnchors(placements, ['site-1', 'site-2'], { branded: 0.4, partial_match: 0.4, naked: 0.2, exact_match: 0 }, 5, used, 'pick-seed');
  } catch (error) {
    partialMessage = (error as Error).message;
  }
  expect(partialMessage.includes('ANCHOR_MIX_UNPLACEABLE') && partialMessage.includes('partial_match') && partialMessage.includes('"home":0'), 'partial with no home site should halt naming counts, got: ' + partialMessage).toBe(true);
});

test('a 0.5.0 config halts with the existing config error before any planning', async () => {
  resetRoots();
  const config = testConfig([testSite('site-1', 'info_or_blog', 'Chicago')]) as unknown as Record<string, unknown>;
  config['_schema_version'] = '0.5.0';
  const configPath = join(project.root, 'config-050.json');
  writeJson(configPath, config);
  let message = '';
  try {
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.includes('SATELLITE_CONFIG_INVALID'), 'a 0.5.0 config should halt SATELLITE_CONFIG_INVALID, got: ' + message).toBe(true);
  rmSync(configPath, { force: true });
});

// deployed-persona-keep T1 (criterion 1): the snapshot tree holds a persona a
// fresh redraw cannot produce (business_name renamed site-tree-wide so schema
// tokens stay consistent, editorial_identity text rewritten, identity_id kept
// for T3 stamping). On the fix the update run completes staging the snapshot
// bytes; on the base commit the redraw halts PLAN_DRIFT on persona.json.
test('deployed snapshot keeps a recorded persona through the update run', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const site1Root = join(artifactRoot, 'site-1');
  const drawnBytes = readFileSync(join(site1Root, '01-persona', 'persona.json'));
  const drawn = JSON.parse(drawnBytes.toString('utf8')) as Persona;
  const renamed = 'Recorded Fixture Co';
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (statSync(full).isFile()) writeFileSync(full, readFileSync(full, 'utf8').split(drawn.business_name).join(renamed));
    }
  };
  walk(site1Root);
  const personaPath = join(site1Root, '01-persona', 'persona.json');
  const recorded = JSON.parse(readFileSync(personaPath, 'utf8')) as Persona;
  recorded.editorial_identity.site_reason = 'Recorded site reason';
  recorded.editorial_identity.topic_focus = 'recorded topic focus';
  recorded.editorial_identity.research_method = 'recorded research method';
  recorded.editorial_identity.voice = 'recorded voice';
  writeJson(personaPath, recorded);
  expect(recorded.business_name === renamed && recorded.business_name !== drawn.business_name, 'the recorded persona must differ from the drawn one').toBe(true);
  await publishAll(twoCityConfig, 'rev-1');
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const snapshotPersona = readFileSync(join(deployedSnapshotRoot(networkId, 'site-1'), 'revisions', 'rev-1-site-1', 'tree', '01-persona', 'persona.json'));
  expect(readFileSync(personaPath).equals(snapshotPersona), 'the kept site should stage the snapshot persona bytes').toBe(true);
  expect(readFileSync(personaPath).equals(drawnBytes), 'the kept persona must differ from what a fresh draw produced').toBe(false);
  const entry = lastPlanEntry();
  expect(entry.status === 'completed', 'the update run should complete, got: ' + String(entry.error)).toBe(true);
});

// deployed-persona-keep T2 (criterion 2): a recorded persona cell the current
// config cannot produce halts with the named draw-mismatch error.
test('kept site whose recorded cell disagrees with the preview halts naming the site', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const personaPath = join(artifactRoot, 'site-1', '01-persona', 'persona.json');
  const recorded = JSON.parse(readFileSync(personaPath, 'utf8')) as Persona;
  recorded.persona_id = 'f'.repeat(16);
  writeJson(personaPath, recorded);
  await publishAll(twoCityConfig, 'rev-1');
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  const error = await planError(configPath, NOW_RERUN);
  // update-cycle-seed: the recorded persona still matches the used persona, so
  // the preflight refusal reports class binding — the schema binding the
  // mutated persona no longer matches.
  expect(error.message.includes('PLAN_UPDATE_INPUT_REFUSED') && error.message.includes('site-1') && error.message.includes('binding'), 'the recorded-cell mismatch should halt naming the site, got: ' + error.message).toBe(true);
});

// deployed-persona-keep T3 (criterion 4): site-1 is open but has no snapshot,
// site-2 is open and kept. site-1 draws first under an empty identity
// blacklist, so its deterministic pick is predictable; stamping that id onto
// site-2's recorded persona forces a collision that only the kept-site
// reservation + retry resolves.
test('update where a fresh site precedes a kept site never draws the kept identity', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const configHash = sha256(readFileSync(configPath));
  const seed = siteSeed(configHash, 'site-1');
  const identityPool = JSON.parse(readFileSync(resolve(import.meta.dir, '../../arch-define-entity/data/editorial-identities.json'), 'utf8')) as { records: EditorialIdentity[] };
  const keptId = selectEditorialIdentity(identityPool.records, [], sha256([
    twoCityConfig.client.industry,
    'Chicago, ' + twoCityConfig.geography.region,
    'info_or_blog',
    seed,
    ''
  ].join('|'))).identity_id;
  const site2PersonaPath = join(artifactRoot, 'site-2', '01-persona', 'persona.json');
  const site2Persona = JSON.parse(readFileSync(site2PersonaPath, 'utf8')) as Persona;
  site2Persona.editorial_identity.identity_id = keptId;
  writeJson(site2PersonaPath, site2Persona);
  const site2RecordedBytes = readFileSync(site2PersonaPath);
  await publishSnapshot(networkId, 'site-2', join(artifactRoot, 'site-2'), {
    revision: 'rev-1-site-2',
    dist_tree_hash: 'd'.repeat(64),
    version_id: null,
    deployed_at: NOW
  });
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'open', ideas: [] },
    { site_id: 'site-2', state: 'open', ideas: [] }
  ]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const site1Persona = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '01-persona', 'persona.json'), 'utf8')) as Persona;
  expect(site1Persona.editorial_identity.identity_id !== keptId, 'the fresh site should never draw the kept site\'s recorded identity ' + keptId).toBe(true);
  expect(readFileSync(site2PersonaPath).equals(site2RecordedBytes), 'the kept site should stage its recorded persona bytes').toBe(true);
  expect(lastPlanEntry().status === 'completed', 'the keep run should complete').toBe(true);
});

// deployed-persona-keep T4 (criterion 5a): the recorded persona's
// business_name diverges from the configured override, so the keep would
// either ignore operator intent or break the replan lock; it must halt.
test('kept site whose business_name_override differs from the recorded business_name halts', async () => {
  const site1 = testSite('site-1', 'info_or_blog', 'Chicago');
  site1.business_name_override = 'Operator Fixture Name';
  const config = testConfig([site1, testSite('site-2', 'partner_business', 'Evanston')]);
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const site1Root = join(artifactRoot, 'site-1');
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (statSync(full).isFile()) writeFileSync(full, readFileSync(full, 'utf8').split('Operator Fixture Name').join('Recorded Fixture Name'));
    }
  };
  walk(site1Root);
  await publishAll(config, 'rev-1');
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  const error = await planError(configPath, NOW_RERUN);
  expect(error.message.includes('PLAN_KEPT_OVERRIDE_MISMATCH') && error.message.includes('site-1'), 'the override conflict should halt naming the site, got: ' + error.message).toBe(true);
});

// deployed-persona-keep T5 (criterion 5b): a recorded persona that fails the
// current persona schema halts with the named load stop, not a raw exception.
test('kept site whose recorded persona does not parse halts naming the site', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  writeJson(join(artifactRoot, 'site-1', '01-persona', 'persona.json'), { _schema_version: '1.1.0' });
  await publishAll(twoCityConfig, 'rev-1');
  await pushCycle('cycle-1', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
  const error = await planError(configPath, NOW_RERUN);
  expect(error.message.includes('PERSONA_INVALID') && error.message.includes('site-1'), 'the invalid recorded persona should halt naming the site, got: ' + error.message).toBe(true);
});

test('fresh collision retry excludes retired kept identity ids from the handoff', async () => {
  const config: FullConfig = testConfig([
    testSite('site-1', 'info_or_blog', 'Chicago'),
    testSite('site-2', 'partner_business', 'Evanston'),
    testSite('site-3', 'info_or_blog', 'Oak Park')
  ]);
  const configPath: string = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const identityPool: { records: EditorialIdentity[] } = JSON.parse(readFileSync(resolve(import.meta.dir, '../../arch-define-entity/data/editorial-identities.json'), 'utf8')) as { records: EditorialIdentity[] };
  const retiredId: string = 'ed-99';
  expect(identityPool.records.some((record: EditorialIdentity): boolean => record.identity_id === retiredId)).toBe(false);
  const keptId: string = selectEditorialIdentity(identityPool.records, [], sha256([
    config.client.industry,
    'Chicago, ' + config.geography.region,
    'info_or_blog',
    siteSeed(sha256(readFileSync(configPath)), 'site-1'),
    ''
  ].join('|'))).identity_id;
  const recordedBytes: Map<string, Buffer> = new Map();
  for (const [siteId, identityId] of [['site-2', keptId], ['site-3', retiredId]]) {
    const root: string = join(artifactRoot, siteId);
    const personaPath: string = join(root, '01-persona', 'persona.json');
    const recorded: Persona = JSON.parse(readFileSync(personaPath, 'utf8')) as Persona;
    recorded.editorial_identity.identity_id = identityId;
    writeJson(personaPath, recorded);
    recordedBytes.set(siteId, readFileSync(personaPath));
    await publishSnapshot(networkId, siteId, root, {
      revision: 'rev-1-' + siteId,
      dist_tree_hash: 'd'.repeat(64),
      version_id: null,
      deployed_at: NOW
    });
  }
  await pushCycle('cycle-1', config.sites.map((site): { site_id: string; state: 'open'; ideas: CycleIdea[] } => ({ site_id: site.site_id, state: 'open', ideas: [] })));
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const fresh: Persona = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '01-persona', 'persona.json'), 'utf8')) as Persona;
  expect(fresh.editorial_identity.identity_id).not.toBe(keptId);
  for (const [siteId, bytes] of recordedBytes) {
    expect(readFileSync(join(artifactRoot, siteId, '01-persona', 'persona.json')).equals(bytes)).toBe(true);
  }
  expect(lastPlanEntry().status).toBe('completed');
});

test('kept site with a changed temperament halts naming that site', async () => {
  const configPath = await setupNetwork(twoCityConfig);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const personaPath = join(artifactRoot, 'site-2', '01-persona', 'persona.json');
  const recorded: Persona = JSON.parse(readFileSync(personaPath, 'utf8')) as Persona;
  recorded.temperament = recorded.temperament === 'warm' ? 'neutral' : 'warm';
  writeJson(personaPath, recorded);
  await publishAll(twoCityConfig, 'rev-1');
  await pushCycle('cycle-1', [{ site_id: 'site-2', state: 'open', ideas: [] }]);
  const error: Error = await planError(configPath, NOW_RERUN);
  expect(error.message).toContain('PLAN_DRAW_MISMATCH');
  expect(error.message).toContain('site-2');
});

afterAll(() => {
  resetRoots();
  rmSync(join(project.root, 'config.json'), { force: true });
  project.cleanup();
});

// sibling-name-distinct criteria 1, 4 and 5: sibling business names allocate
// from one shared preview so no two written names clash under the locked
// rule, an update's redraw clears the peer's recorded name, and configured
// overrides are reserved before every automatic draw.

test('criterion 1: a 10-site one-topic network plans with no two names clashing', async () => {
  // Sim-verified #322 shape: sites 2/4/6 all land patient_teacher under this
  // industry+domain seed, the equal qa-topics draw satisfies the fixture
  // constraint, and sites 3/4 clash on the base draw.
  const types = [
    'partner_business', 'local_qa', 'review_or_comparison', 'local_qa', 'info_or_blog',
    'local_qa', 'partner_business', 'info_or_blog', 'info_or_blog', 'review_or_comparison'
  ] as const;
  const sites = types.map((siteType, index) => testSite('site-' + String(index + 1), siteType, 'Austin'));
  sites[5] = { ...sites[5], domain: { mode: 'new', preferred_name: 'site-6-v2840.example' } };
  const config = testConfig(sites);
  config.client.industry = 'aesthetics-1-d2840';
  const distribution: Record<string, number> = {};
  for (const siteType of types) distribution[siteType] = (distribution[siteType] ?? 0) + 1;
  config.strategy.site_type_distribution = distribution as never;
  const configPath = await setupLegacyNetwork(config, legacyFixtureTitles(config));
  // One shared topic shrinks every site's renderable names onto the same words;
  // the probe pass already sized pools under the six-topic file.
  writeJson(join(poolsDir, 'name-topics.json'), { topics: ['Lip Enhancement'] });
  // replan-fit-selection: the pool edit changed the drawn names, so the fit
  // re-binds this run's emitted titles before the gate.
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const { businessNamesClash } = await import('../../arch-define-entity/scripts/generate-persona');
  const names: string[] = [];
  const archetypes: string[] = [];
  for (let index = 1; index <= 10; index++) {
    const persona = JSON.parse(readFileSync(join(artifactRoot, 'site-' + String(index), '01-persona', 'persona.json'), 'utf8')) as Persona;
    names.push(persona.business_name);
    archetypes.push(persona.brand_archetype);
  }
  expect([archetypes[1], archetypes[3], archetypes[5]], 'the #322 shape needs three patient_teacher local_qa sites').toEqual(['patient_teacher', 'patient_teacher', 'patient_teacher']);
  expect(new Set(names).size, 'no business_name may repeat: ' + names.join(' | ')).toBe(10);
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      expect(businessNamesClash(names[i], names[j]), `site-${i + 1} "${names[i]}" vs site-${j + 1} "${names[j]}"`).toBe(false);
    }
  }
  expect(lastPlanEntry().status).toBe('completed');
}, 180000);

test('criterion 5: a drawn name never takes a later site\u2019s configured override', async () => {
  // Sim-verified: site-1 draws exactly 'Austin Illinois Lip Enhancement
  // Answers' under this two-site config and one shared topic, which is the
  // literal override site-2 carries. Only the shared reservation can stop it.
  const override = 'Austin Illinois Lip Enhancement Answers';
  const sites = [
    testSite('site-1', 'local_qa', 'Austin'),
    { ...testSite('site-2', 'partner_business', 'Austin'), business_name_override: override }
  ];
  const config = testConfig(sites);
  config.strategy.site_type_distribution = { partner_business: 1, info_or_blog: 0, review_or_comparison: 0, local_qa: 1 } as never;
  const configPath = await setupLegacyNetwork(config, legacyFixtureTitles(config));
  writeJson(join(poolsDir, 'name-topics.json'), { topics: ['Lip Enhancement'] });
  // replan-fit-selection: the pool edit changed the drawn names, so the fit
  // re-binds this run's emitted titles before the gate.
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const { businessNamesClash } = await import('../../arch-define-entity/scripts/generate-persona');
  const persona = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '01-persona', 'persona.json'), 'utf8')) as Persona;
  expect(persona.business_name).not.toBe(override);
  expect(businessNamesClash(persona.business_name, override), `"${persona.business_name}" must clear the override "${override}"`).toBe(false);
  const overridden = JSON.parse(readFileSync(join(artifactRoot, 'site-2', '01-persona', 'persona.json'), 'utf8')) as Persona;
  expect(overridden.business_name).toBe(override);
});

test('criterion 5b: two clashing overrides halt naming both sites', async () => {
  // 'Metric Anchor' shared words >= 2, one-word remainders: a binding clash.
  const sites = [
    { ...testSite('site-1', 'info_or_blog', 'Austin'), business_name_override: 'Metric Anchor Journal' },
    { ...testSite('site-2', 'partner_business', 'Austin'), business_name_override: 'Metric Anchor Notes' }
  ];
  const config = testConfig(sites);
  config.strategy.site_type_distribution = { partner_business: 1, info_or_blog: 1, review_or_comparison: 0, local_qa: 0 } as never;
  const configPath = await setupNetwork(config);
  const error = await planError(configPath);
  expect(error.message).toContain('site-1');
  expect(error.message).toContain('site-2');
  expect(error.message).toContain('BUSINESS_NAME');
});

// update-cycle-seed criterion 1+3: on a ledger with an open cycle, a config
// drifted only in calibration thresholds and drip_cadence must plan through to
// the same outputs an unedited rerun produces; init writes nothing, the ledger
// seed never moves, and the recorded identity stays byte-identical.
test('an update run with calibration and drip_cadence drift replans from the ledger seed', async () => {
  const config = twoCityConfig;
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const pristine = artifactBytes();
  await publishAll(config, 'rev');
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'open', ideas: [] },
    { site_id: 'site-2', state: 'open', ideas: [] }
  ]);
  const recordedHash = readLedger().config_hash as string;

  // The open-cycle rerun rewrites the affected sites against the ledger seed;
  // the ledger-seeded reference the drifted run must match is this unedited
  // update rerun, not the pre-cycle artifacts.
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const unedited = artifactBytes();

  const drifted = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
  drifted.strategy.audit_evidence_ttl_days = 30;
  (drifted as unknown as { drip_cadence: { internal_link_count_per_quarter: number[] } }).drip_cadence.internal_link_count_per_quarter = [5, 9];
  writeJson(configPath, drifted);

  // Init on a cycled ledger accepts the drift and writes nothing.
  const ledgerBytes = readFileSync(ledgerPath);
  const initResult = await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  expect(initResult, 'init on a cycled ledger resolves the ledger path').toBe(ledgerPath);
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'init must write nothing on a cycled ledger').toBe(true);

  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const after = artifactBytes();
  for (const [path, bytes] of unedited) {
    expect(after.get(path)?.equals(bytes) === true, path + ' unchanged by the drifted update run').toBe(true);
  }
  const persona = readFileSync(join(artifactRoot, 'site-1', '01-persona', 'persona.json'));
  expect(persona.equals(pristine.get('site-1/01-persona/persona.json')!), 'kept persona stays byte-identical').toBe(true);
  const schema = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '02-schema', 'schema.json'), 'utf8')) as { _identity_binding_hash: string };
  const pristineSchema = JSON.parse(pristine.get('site-1/02-schema/schema.json')!.toString('utf8')) as { _identity_binding_hash: string };
  expect(schema._identity_binding_hash, 'the identity binding must not move').toBe(pristineSchema._identity_binding_hash);
  expect(readLedger().config_hash as string, 'ledger.config_hash is never rewritten').toBe(recordedHash);
});

// criterion 4: a drifted config on a ledger whose cycle history is non-empty
// but closed writes no phase entry; no affected site exists, and status-facts'
// per-site completions mean an empty covered set appends nothing.
test('a drifted ledger whose last cycle is closed writes no phase entry', async () => {
  const config = twoCityConfig;
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const pristine = artifactBytes();
  await publishAll(config, 'rev');
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'deployed', ideas: [] },
    { site_id: 'site-2', state: 'deployed', ideas: [] }
  ]);
  const drifted = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
  drifted.network_concurrency_cap = 2;
  writeJson(configPath, drifted);
  const entriesBefore = readLedger().phase_log.length;
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  const entries = readLedger().phase_log;
  expect(entries.length, 'a no-target update run appends no phase entry').toBe(entriesBefore);
  const after = artifactBytes();
  for (const [path, bytes] of pristine) {
    expect(after.get(path)?.equals(bytes) === true, path + ' must not move').toBe(true);
  }
});

// criterion 5: once cycles exist the ledger hash is the seed of record; a
// missing or non-string config_hash halts naming the field, never the live
// config.
test('an update run with a missing or non-string ledger config_hash halts naming the field', async () => {
  const config = twoCityConfig;
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await publishAll(config, 'rev');
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'open', ideas: [] },
    { site_id: 'site-2', state: 'open', ideas: [] }
  ]);
  const ledger = readLedger();
  for (const variant of ['missing', 'non-string'] as const) {
    const mutated = { ...ledger } as Record<string, unknown>;
    if (variant === 'missing') delete mutated.config_hash;
    else mutated.config_hash = 42;
    writeJson(ledgerPath, mutated);
    const error = await planError(configPath, NOW_RERUN);
    expect(error.message, variant + ' config_hash must halt naming the field').toContain('LEDGER_CONFIG_HASH_INVALID');
    expect(error.message).toContain('config_hash');
    writeJson(ledgerPath, ledger);
  }
});

// criterion 6+7: identity and served-domain edits on affected sites halt
// before the first mutation naming site and class; a ledger domain recorded
// with a scheme or slash passes; reverting reruns the same open cycle.
test('an update run refuses identity and domain edits before the first mutation', async () => {
  const config = twoCityConfig;
  const configPath = await setupNetwork(config);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const pristine = artifactBytes();
  await publishAll(config, 'rev');
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'open', ideas: [] },
    { site_id: 'site-2', state: 'open', ideas: [] }
  ]);
  const cycleBefore = JSON.stringify(readLedger().update_cycles);

  const readConfig = (): FullConfig & { sites: TestSite[] } =>
    JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig & { sites: TestSite[] };

  const assertHalt = async (siteId: string, klass: string, baseline: Map<string, Buffer>): Promise<void> => {
    const entriesBefore = readLedger().phase_log.length;
    const error = await planError(configPath, NOW_RERUN);
    expect(error.message, 'halt for ' + siteId + '/' + klass).toContain('PLAN_UPDATE_INPUT_REFUSED');
    expect(error.message).toContain(siteId);
    expect(error.message).toContain(klass);
    const entries = readLedger().phase_log;
    expect(entries.length, 'only the failed phase entry may be appended').toBe(entriesBefore + 1);
    expect(entries[entries.length - 1].status).toBe('failed');
    expect(JSON.stringify(readLedger().update_cycles), 'the open cycle must not move').toBe(cycleBefore);
    const after = artifactBytes();
    expect(after.size, 'a refused run writes no artifacts').toBe(baseline.size);
    for (const [path, bytes] of baseline) {
      expect(after.get(path)?.equals(bytes) === true, path + ' must not move').toBe(true);
    }
  };

  // binding: entity_intake on the non-first affected site
  const binding = readConfig();
  binding.sites[1].entity_intake!.streetAddress = '99 Other Way';
  writeJson(configPath, binding);
  await assertHalt('site-2', 'binding', artifactBytes());
  const unbinding = readConfig();
  unbinding.sites[1].entity_intake!.streetAddress = '12 Fixture Way';
  writeJson(configPath, unbinding);

  // domain: preferred_name change vs the ledger-recorded domain
  const domain = readConfig();
  domain.sites[0].domain.preferred_name = 'renamed-site-1.example';
  writeJson(configPath, domain);
  await assertHalt('site-1', 'domain', artifactBytes());
  const restored = readConfig();
  restored.sites[0].domain.preferred_name = 'site-1.example';
  writeJson(configPath, restored);

  // A ledger domain recorded with a scheme and trailing slash equals the
  // configured host canonically and must pass. Runs before the persona arm
  // mutates pools and snapshots, on the exact published state.
  const ledger = readLedger();
  const siteEntry = ledger.sites.find((site) => site.site_id === 'site-1');
  siteEntry!.domain.name = 'https://site-1.example/';
  writeJson(ledgerPath, ledger);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  expect(JSON.stringify(readLedger().update_cycles), 'the canonical-domain rerun must not move the cycle').toBe(cycleBefore);
  const postCanonical = artifactBytes();

  // persona: site-2 with no snapshot redraws; moving it to site-1's city
  // changes only the persona geography input once the pools its Chicago draw
  // needs are staged, so the fresh persona_id differs from the recorded one.
  rmSync(join(deployedSnapshotRoot(networkId, 'site-2'), 'current.json'), { force: true });
  // Probe site-2's cell under the ledger seed behind site-1's recorded cell,
  // then stage the slug and neighborhood pools that draw needs. Every staged
  // byte is reverted after the arm: a non-empty neighborhoods/geo-scopes file
  // for Chicago also feeds site-1's draw (the generator consumes
  // min(pool, count) picks per kind), so leaving it would legitimately drift
  // site-1's rerun sitemap.
  const recordedSite1 = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '01-persona', 'persona.json'), 'utf8')) as Persona;
  const chicagoNeighborhoodsPath = join(poolsDir, 'neighborhoods', 'chicago-illinois.json');
  const chicagoScopesPath = join(poolsDir, 'qa-geo-scopes', 'chicago-illinois.json');
  const chicagoNeighborhoodsBefore = readFileSync(chicagoNeighborhoodsPath);
  const chicagoScopesBefore = readFileSync(chicagoScopesPath);
  const chicagoCell = assignPersonaCell({
    niche: config.client.industry,
    geography: 'Chicago, Illinois',
    site_type: 'partner_business',
    seed: siteSeed(readLedger().config_hash as string, 'site-2'),
    archetype_blacklist: [{ brand_archetype: recordedSite1.brand_archetype, temperament: recordedSite1.temperament }],
    identity_blacklist: [],
    pool_paths: networkPoolPaths(artifactRoot, { city: 'Chicago', region: 'Illinois', country: 'US' })
  });
  const probeSlugs: string[] = [];
  for (const kind of ['service', 'service_city', 'blog_post']) {
    const target = join(poolsDir, 'slug-pools', kind, chicagoCell.brand_archetype + '.json');
    if (!existsSync(target)) {
      writeJson(target, { slugs: Array.from({ length: 12 }, (_v, i) => 'probe-' + kind.replace(/_/g, '-') + '-' + String(i)) });
      probeSlugs.push(target);
    }
  }
  writeJson(chicagoNeighborhoodsPath, {
    neighborhoods: Array.from({ length: 12 }, (_v, i) => 'Fixture Neighborhood ' + String(i))
  });
  writeJson(chicagoScopesPath, {
    scopes: Array.from({ length: 4 }, (_v, i) => 'Fixture Scope ' + String(i))
  });
  const persona = readConfig();
  persona.sites[1].target_city = 'Chicago';
  writeJson(configPath, persona);
  await assertHalt('site-2', 'persona', artifactBytes());
  const unpersona = readConfig();
  unpersona.sites[1].target_city = 'Evanston';
  writeJson(configPath, unpersona);
  // Revert the arm's staged state: config above, the snapshot pointer the arm
  // removed, and every pool byte the arm added or rewrote.
  await publishSnapshot(networkId, 'site-2', join(artifactRoot, 'site-2'), {
    revision: 'rev-site-2',
    dist_tree_hash: 'd'.repeat(64),
    version_id: null,
    deployed_at: NOW
  });
  for (const path of probeSlugs) rmSync(path, { force: true });
  writeFileSync(chicagoNeighborhoodsPath, chicagoNeighborhoodsBefore);
  writeFileSync(chicagoScopesPath, chicagoScopesBefore);

  // Criterion 7: with the edits reverted the same open cycle plans, unchanged.
  // The canonical-domain run above already replanned the cycle, so the fixed
  // points are the cycle payload and byte-identical artifacts against that
  // run's output.
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  expect(JSON.stringify(readLedger().update_cycles), 'the same open cycle stays open with identical ideas').toBe(cycleBefore);
  const afterRevert = artifactBytes();
  for (const [path, bytes] of postCanonical) {
    expect(afterRevert.get(path)?.equals(bytes) === true, path + ' unchanged after revert-and-rerun').toBe(true);
  }
  // restore the ledger domain shape for any later reader
  const ledgerRestored = readLedger();
  ledgerRestored.sites.find((site) => site.site_id === 'site-1')!.domain.name = 'site-1.example';
  writeJson(ledgerPath, ledgerRestored);
});

// criterion 6, region arm: an affected site's sites[].region change moves its
// effective geography into the binding derivation. On a kept site the persona
// compare still passes, so the classed refusal must name binding. A local_qa
// site keeps the staged surface small: its draws touch only default-route
// slugs (shared with the plan's own sizing), the network-keyed qa pools and
// the geo files, all of which this arm stages and reverts.
test('an update run refuses a region override before the first mutation', async () => {
  const config = testConfig([
    testSite('site-1', 'local_qa', 'Chicago'),
    testSite('site-2', 'info_or_blog', 'Evanston')
  ]);
  const configPath = await setupLegacyNetwork(config, legacyFixtureTitles(config));
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await publishAll(config, 'rev');
  await pushCycle('cycle-1', [
    { site_id: 'site-1', state: 'open', ideas: [] },
    { site_id: 'site-2', state: 'open', ideas: [] }
  ]);
  const cycleBefore = JSON.stringify(readLedger().update_cycles);

  const geoFiles = ['neighborhoods/chicago-il.json', 'qa-geo-scopes/chicago-il.json']
    .map((rel) => ({ path: join(poolsDir, rel), neighborhoods: rel.startsWith('neighborhoods') }));
  for (const { path, neighborhoods } of geoFiles) {
    writeJson(path, neighborhoods ? { neighborhoods: ['Fixture Borough 0'] } : { scopes: Array.from({ length: 8 }, (_v, i) => 'Fixture Scope ' + String(i)) });
  }
  const qaTopicsPath = join(poolsDir, 'qa-topics.json');
  const qaQuestionsPath = join(poolsDir, 'qa-questions.json');
  const qaTopicsBefore = readFileSync(qaTopicsPath);
  const qaQuestionsBefore = readFileSync(qaQuestionsPath);
  const topics = Array.from({ length: 12 }, (_v, i) => 'Fixture Region Topic ' + String.fromCharCode(65 + i));
  writeJson(qaTopicsPath, { topics });
  writeJson(qaQuestionsPath, {
    questions: Array.from({ length: 72 }, (_v, i) => ({
      slug: 'region-arm-question-' + String(i),
      question: 'Region arm question ' + String(i) + '?',
      group: topics[i % topics.length]
    }))
  });
  // The swapped QA stock gets its own ownership rows.
  await writeOwnership(configPath);

  const baseline = artifactBytes();
  const entriesBefore = readLedger().phase_log.length;
  const edited = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig & { sites: TestSite[] };
  edited.sites[0].region = 'IL';
  writeJson(configPath, edited);
  const error = await planError(configPath, NOW_RERUN);
  expect(error.message, 'the region edit must refuse naming site and class').toContain('PLAN_UPDATE_INPUT_REFUSED');
  expect(error.message).toContain('site-1');
  expect(error.message).toContain('binding');
  const entries = readLedger().phase_log;
  expect(entries.length, 'only the failed phase entry may be appended').toBe(entriesBefore + 1);
  expect(entries[entries.length - 1].status).toBe('failed');
  expect(JSON.stringify(readLedger().update_cycles), 'the open cycle must not move').toBe(cycleBefore);
  const afterHalt = artifactBytes();
  expect(afterHalt.size, 'a refused run writes no artifacts').toBe(baseline.size);
  for (const [path, bytes] of baseline) {
    expect(afterHalt.get(path)?.equals(bytes) === true, path + ' must not move').toBe(true);
  }

  // Revert config and every staged byte, then rerun: the same open cycle
  // plans and produces byte-identical artifacts (criterion 7).
  const reverted = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig & { sites: TestSite[] };
  delete reverted.sites[0].region;
  writeJson(configPath, reverted);
  for (const { path } of geoFiles) rmSync(path, { force: true });
  writeFileSync(qaTopicsPath, qaTopicsBefore);
  writeFileSync(qaQuestionsPath, qaQuestionsBefore);
  await writeOwnership(configPath);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  expect(JSON.stringify(readLedger().update_cycles), 'the same open cycle plans after revert').toBe(cycleBefore);
});

// about-identity-title criteria 1 and 3: a 10-site network whose about slug
// pool meets the summed need emits 10 distinct about display_title values,
// each equal to its site's identity about_title, and 10 distinct slugs
// (network-distinct-slugs); a pool one short of the summed need halts the
// plan SLUG_POOL_TOO_SMALL; the shared preview draws the same identity and
// agrees; schema name, brief title and exact-match anchor copy carry the
// value; a rerun moves nothing; a recorded plan keeps recorded titles
// through an update-cycle replan and the pages hash.
describe('about identity titles', () => {
  const tenSites = Array.from({ length: 10 }, (_v, i) => testSite('site-' + String(i + 1), 'partner_business', 'Chicago'));

  const aboutTitles = (): Map<string, string> => {
    const titles = new Map<string, string>();
    for (const site of tenSites) {
      const sitemap = JSON.parse(readFileSync(join(artifactRoot, site.site_id, '03-ia', 'sitemap.json'), 'utf8')) as Sitemap;
      const about = sitemap.pages.find((page) => page.page_kind === 'about');
      if (about !== undefined) titles.set(site.site_id, about.display_title);
    }
    return titles;
  };

  const aboutIdentities = (): Map<string, string> => {
    const ids = new Map<string, string>();
    for (const site of tenSites) {
      const persona = JSON.parse(readFileSync(join(artifactRoot, site.site_id, '01-persona', 'persona.json'), 'utf8')) as Persona;
      ids.set(site.site_id, persona.editorial_identity.about_title as string);
    }
    return ids;
  };

  test('criterion 1: 10 sites on a summed-size about pool draw 10 distinct identity titles and distinct slugs, and the preview agrees', async () => {
    const configPath = await setupNetwork(testConfig(tenSites));
    // Size the about slug pool to the summed need: every site must draw a
    // slug no peer holds, and titles must still be distinct. Re-seed the
    // eligibility binding over the written pool.
    const aboutPoolPath = join(poolsDir, 'slug-pools', 'about', 'default.json');
    writeJson(aboutPoolPath, { slugs: Array.from({ length: 10 }, (_v, i) => 'about-pool-' + String(i)) });
    await writeOwnership(configPath);
    await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });

    const titles = aboutTitles();
    expect(titles.size, 'every site should emit an about page').toBe(10);
    expect(new Set(titles.values()).size, 'about titles must be distinct across the network').toBe(10);
    // network-distinct-slugs criterion 1: no two sites share the about slug.
    const slugs = tenSites.map((site) => {
      const sitemap = JSON.parse(readFileSync(join(artifactRoot, site.site_id, '03-ia', 'sitemap.json'), 'utf8')) as Sitemap;
      return sitemap.pages.find((page) => page.page_kind === 'about')!.slug;
    });
    expect(new Set(slugs).size, 'about slugs must be distinct across the network').toBe(10);
    const identities = aboutIdentities();
    for (const [siteId, title] of titles) {
      const identityTitle = identities.get(siteId);
      expect(typeof identityTitle, siteId + ' persona should carry an identity about_title').toBe('string');
      expect(title, siteId + ' about display_title should be its identity about_title').toBe(identityTitle);
    }

    // The shared preview read the same identity allocation the committed
    // persona carries (A,C agreement): rerun the preview over the recorded
    // plan's own seed and compare about titles site by site.
    const ledger = readLedger();
    const preview = await previewSiteDraws({
      config: JSON.parse(readFileSync(configPath, 'utf8')) as never,
      config_hash: ledger.config_hash as string,
      artifact_root: artifactRoot,
      ledger: null
    });
    expect(preview.run_failures, 'preview should certify on the staged pools').toEqual([]);
    for (const site of preview.sites) {
      const about = site.sitemap?.pages.find((page) => page.page_kind === 'about');
      expect(about?.display_title, site.site_id + ' preview about title should match the committed plan').toBe(titles.get(site.site_id));
    }

    // Schema name carries the same value: renderSiteSchema binds the about
    // payload name to the sitemap's display_title.
    const schema = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '02-schema', 'schema.json'), 'utf8')) as { pages: Record<string, { payload?: Array<{ '@type'?: string; name?: string }> }> };
    const site1AboutSlug = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json'), 'utf8')) as Sitemap;
    const aboutPage = site1AboutSlug.pages.find((page) => page.page_kind === 'about');
    const aboutPayload = schema.pages[aboutPage!.slug]?.payload?.find((node) => node['@type'] === 'AboutPage');
    expect(aboutPayload?.name, 'AboutPage.name should carry the identity title').toBe(aboutPage!.display_title);

    // Rerunning the plan over the recorded bytes moves nothing.
    const before = artifactBytes();
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    const after = artifactBytes();
    for (const [path, bytes] of before) {
      expect(after.get(path)?.equals(bytes) === true, path + ' should be byte-identical across the rerun').toBe(true);
    }
  });

  // network-distinct-slugs criterion 3 on the plan path: ten sites drawing
  // from a nine-slug about pool cannot place the tenth without repeating a
  // held slug, so the plan halts SLUG_POOL_TOO_SMALL naming the file.
  test('a pool one short of the summed need halts the plan SLUG_POOL_TOO_SMALL', async () => {
    const configPath = await setupNetwork(testConfig(tenSites));
    writeJson(join(poolsDir, 'slug-pools', 'about', 'default.json'), { slugs: Array.from({ length: 9 }, (_v, i) => 'about-pool-' + String(i)) });
    const error = await planError(configPath);
    expect(error.message, 'the plan should halt on the short pool, got: ' + error.message).toContain('SLUG_POOL_TOO_SMALL');
    const last = lastPlanEntry();
    expect(last.status === 'failed' && last.site_id === 'site-10', 'the failed entry should name site-10, got ' + JSON.stringify(last)).toBe(true);
  });

  test('criterion 3: a recorded plan keeps recorded about titles through a replan and the pages hash stays current', async () => {
    const twoSites = [
      testSite('site-1', 'partner_business', 'Chicago'),
      testSite('site-2', 'partner_business', 'Evanston')
    ];
    const configPath = await setupNetwork(testConfig(twoSites));
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    const sitemapOf = (siteId: string): Sitemap => JSON.parse(readFileSync(join(artifactRoot, siteId, '03-ia', 'sitemap.json'), 'utf8')) as Sitemap;
    const aboutOf = (siteId: string) => sitemapOf(siteId).pages.find((page) => page.page_kind === 'about');
    const site2Title = aboutOf('site-2')!.display_title;

    // Age site-1 to the pre-field shape: no about_title on the persona and a
    // titleized recorded sitemap title, the bytes a plan written before this
    // leaf would hold. publishSnapshot copies the mutated artifact tree.
    const personaPath = join(artifactRoot, 'site-1', '01-persona', 'persona.json');
    const persona = JSON.parse(readFileSync(personaPath, 'utf8')) as Persona;
    delete persona.editorial_identity.about_title;
    writeJson(personaPath, persona);
    const sitemapPath = join(artifactRoot, 'site-1', '03-ia', 'sitemap.json');
    const sitemap = sitemapOf('site-1');
    const about = aboutOf('site-1')!;
    const titleized = about.slug.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join(' ');
    sitemap.pages = sitemap.pages.map((page) => page.page_kind === 'about' ? { ...page, display_title: titleized } : page);
    writeJson(sitemapPath, sitemap);
    // The recorded schema ages the same way: a pre-field plan bound
    // AboutPage.name to the titleized display_title it wrote.
    const schemaPath = join(artifactRoot, 'site-1', '02-schema', 'schema.json');
    const agedSchema = JSON.parse(readFileSync(schemaPath, 'utf8')) as { pages: Record<string, { payload?: Array<{ '@type'?: string; name?: string }> }> };
    for (const entry of agedSchema.pages[about.slug]?.payload ?? []) {
      if (entry['@type'] === 'AboutPage') entry.name = titleized;
    }
    writeJson(schemaPath, agedSchema);
    await publishSnapshot(networkId, 'site-1', join(artifactRoot, 'site-1'), {
      revision: 'rev-about-1',
      dist_tree_hash: 'e'.repeat(64),
      version_id: null,
      deployed_at: NOW
    });

    await pushCycle('cycle-about', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
    await writeOwnership(configPath);
    await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW_RERUN);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });

    // The recorded title survives the replan: titleized for the pre-field
    // site, the identity title for the untouched peer.
    expect(aboutOf('site-1')!.display_title, 'the pre-field site keeps its recorded titleized title').toBe(titleized);
    expect(aboutOf('site-2')!.display_title, 'the peer site keeps its recorded identity title').toBe(site2Title);
    expect(lastPlanEntry().status, 'the replan should complete under the reseeded pages hash').toBe('completed');
  });

  test('a kept persona retains its recorded identity and the about title it carries', async () => {
    const twoSites = [
      testSite('site-1', 'partner_business', 'Chicago'),
      testSite('site-2', 'partner_business', 'Evanston')
    ];
    const configPath = await setupNetwork(testConfig(twoSites));
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    const personaPath = join(artifactRoot, 'site-1', '01-persona', 'persona.json');
    const persona = JSON.parse(readFileSync(personaPath, 'utf8')) as Persona;
    const recordedId = persona.editorial_identity.identity_id;
    const recordedTitle = persona.editorial_identity.about_title as string;
    const recordedBytes = readFileSync(personaPath);
    await publishSnapshot(networkId, 'site-1', join(artifactRoot, 'site-1'), {
      revision: 'rev-keep-1',
      dist_tree_hash: 'f'.repeat(64),
      version_id: null,
      deployed_at: NOW
    });
    await pushCycle('cycle-keep', [{ site_id: 'site-1', state: 'open', ideas: [] }]);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    const after = JSON.parse(readFileSync(personaPath, 'utf8')) as Persona;
    expect(readFileSync(personaPath).equals(recordedBytes), 'the kept site stages its recorded persona bytes').toBe(true);
    expect(after.editorial_identity.identity_id, 'a kept identity is retained, never redrawn').toBe(recordedId);
    const sitemap = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json'), 'utf8')) as Sitemap;
    const about = sitemap.pages.find((page) => page.page_kind === 'about');
    expect(about?.display_title, 'the kept site\'s about title stays the recorded identity title').toBe(recordedTitle);
    expect(lastPlanEntry().status).toBe('completed');
  });
});

// network-distinct-slugs criterion 6: a recorded network whose sitemaps
// already repeat a pool-drawn slug keeps every recorded page through an
// update cycle — no PLAN_DRIFT, no pool-size halt, recorded swaps still
// apply — while a site whose recorded sitemap is gone picks fresh and still
// avoids slugs its peers hold.
test('network-distinct-slugs F1: a fresh earlier site avoids a later affected site\'s recorded slug', async () => {
  const configPath: string = await setupNetwork(testConfig([
    testSite('site-1', 'partner_business', 'Chicago'),
    testSite('site-2', 'partner_business', 'Evanston')
  ]));
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const firstPath: string = join(artifactRoot, 'site-1', '03-ia', 'sitemap.json');
  const secondPath: string = join(artifactRoot, 'site-2', '03-ia', 'sitemap.json');
  const first: Sitemap = loadSitemap(firstPath);
  const second: Sitemap = loadSitemap(secondPath);
  const repeatedSlug: string = first.pages.find((page) => page.page_kind === 'about')!.slug;
  const oldSecondSlug: string = second.pages.find((page) => page.page_kind === 'about')!.slug;
  writeJson(secondPath, {
    ...second,
    pages: second.pages.map((page) => page.slug === oldSecondSlug
      ? { ...page, slug: repeatedSlug, url_path: '/' + repeatedSlug }
      : page)
  });
  rmSync(firstPath);
  await markDeployed('site-1');
  await pushCycle('cycle-distinct-fresh-first', [
    { site_id: 'site-1', state: 'open', ideas: [] },
    { site_id: 'site-2', state: 'open', ideas: [] }
  ]);

  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });

  const fresh: Sitemap = loadSitemap(firstPath);
  const recorded: Sitemap = loadSitemap(secondPath);
  expect(recorded.pages.find((page) => page.page_kind === 'about')!.slug).toBe(repeatedSlug);
  expect(fresh.pages.find((page) => page.page_kind === 'about')!.slug).not.toBe(repeatedSlug);
  expect(lastPlanEntry().status).toBe('completed');
});

test('network-distinct-slugs criterion 6: a repeated recorded slug keeps its page through an update cycle and swaps', async () => {
  const twoSites = [
    testSite('site-1', 'partner_business', 'Chicago'),
    testSite('site-2', 'partner_business', 'Evanston')
  ];
  const configPath = await setupNetwork(testConfig(twoSites));
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const sitemapOf = (siteId: string): Sitemap => loadSitemap(join(artifactRoot, siteId, '03-ia', 'sitemap.json'));
  const aboutOf = (siteId: string) => sitemapOf(siteId).pages.find((page) => page.page_kind === 'about');

  // Age the network to the pre-exclusion shape #564 produced: rewrite site-1's
  // recorded about slug to the value site-2 drew, in every slug-keyed
  // artifact a re-plan diffs or preserves.
  const repeatedSlug = aboutOf('site-2')!.slug;
  const oldSlug = aboutOf('site-1')!.slug;
  const renameSlug = (value: unknown): unknown => {
    if (typeof value === 'string') return value.split(oldSlug).join(repeatedSlug);
    if (Array.isArray(value)) return value.map(renameSlug);
    if (value !== null && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
        key.split(oldSlug).join(repeatedSlug),
        renameSlug(entry)
      ]));
    }
    return value;
  };
  for (const rel of ['03-ia/sitemap.json', '02-schema/schema.json', '04-content/link-plan.json', '04-content/dilutors.json', '06-images/slot-plan.json']) {
    const abs = join(artifactRoot, 'site-1', rel);
    writeFileSync(abs, JSON.stringify(renameSlug(JSON.parse(readFileSync(abs, 'utf8'))), null, 2) + '\n');
  }

  // Deploy site-1 with the repeated slug; site-2 keeps its artifact sitemap
  // but loses snapshot coverage. Deleting site-2's recorded copy leaves it
  // unrecorded: its update-cycle picks are fresh under the exclusion.
  await publishSnapshot(networkId, 'site-1', join(artifactRoot, 'site-1'), {
    revision: 'rev-distinct-1',
    dist_tree_hash: 'd'.repeat(64),
    version_id: null,
    deployed_at: NOW
  });
  rmSync(join(artifactRoot, 'site-2', '03-ia', 'sitemap.json'));

  // A recorded dilutor swap on site-1's repeated-slug page must still land.
  const dilutors = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '04-content', 'dilutors.json'), 'utf8')) as { pages: Array<{ slug: string; dilutors: Array<{ url: string }> }> };
  const swapTarget = dilutors.pages.find((page) => page.slug === repeatedSlug)!;
  const citations = (JSON.parse(readFileSync(join(artifactRoot, '00-network', 'citations.json'), 'utf8')) as { citations: Array<{ url: string }> }).citations;
  const swapUrl = citations.find((citation) => !dilutors.pages.some((page) => page.dilutors.some((entry) => entry.url === citation.url)))!.url;

  await pushCycle('cycle-distinct', [
    {
      site_id: 'site-1', state: 'open',
      ideas: [{
        idea: { kind: 'dilutor_refresh', idea_id: 'idea-swap-1', replace_url: swapTarget.dilutors[0].url, candidate_urls: [swapUrl] },
        outcome: { status: 'applied', slugs: [repeatedSlug], dilutor_url: swapUrl },
        planned_slug: null
      } as CycleIdea]
    },
    { site_id: 'site-2', state: 'open', ideas: [] }
  ]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });

  // site-1 kept the repeated slug verbatim and the recorded swap landed.
  const afterAbout1 = aboutOf('site-1')!;
  expect(afterAbout1.slug, 'site-1 keeps its recorded repeated slug').toBe(repeatedSlug);
  const afterDilutors1 = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '04-content', 'dilutors.json'), 'utf8')) as { pages: Array<{ slug: string; dilutors: Array<{ url: string }> }> };
  const swappedPage = afterDilutors1.pages.find((page) => page.slug === repeatedSlug)!;
  expect(swappedPage.dilutors[0].url, 'the recorded swap should land on the repeated-slug page').toBe(swapUrl);

  // site-2 drew fresh under exclusion: every URL-slug pick avoids the slugs
  // site-1 holds, including the repeated slug. service_city files are
  // scoped per geography (Chicago vs Evanston), so a cross-geo repeat is
  // legal and excluded from this sweep.
  const held1 = new Set(sitemapOf('site-1').pages.map((page) => page.page_kind + '/' + page.slug));
  const urlKinds = new Set(['service', 'about', 'blog_post']);
  for (const page of sitemapOf('site-2').pages) {
    if (!urlKinds.has(page.page_kind)) continue;
    expect(held1.has(page.page_kind + '/' + page.slug), 'site-2 should not re-pick a slug site-1 holds: ' + page.page_kind + '/' + page.slug).toBe(false);
  }
  expect(lastPlanEntry().status, 'the update replan should complete').toBe('completed');
});

// working-title-name criteria 1, 2, 4 and 5: a site with no override and no
// recorded persona plans under its working_title; an override still wins; a
// recorded persona keeps its name in every mode; a failing or clashing title
// draws with a plan-log reason only on a cycle-free ledger, fails once update
// cycles exist, and never halts a ledger-less preview.

const titled = (site: TestSite, title: string): TestSite => ({ ...site, working_title: title });
const RESERVATION_TARGET = 'Austin Illinois Lip Enhancement Answers';
const RESERVATION_ANGLE = 'Fixture publisher 0';

const titledTwoCity = (): FullConfig => testConfig([
  titled(testSite('site-1', 'info_or_blog', 'Chicago'), 'Lakefront Drain Journal'),
  titled(testSite('site-2', 'partner_business', 'Evanston'), 'Evanston Pipe Partners')
]);

function personaName(siteId: string): string {
  return loadPersona(join(artifactRoot, siteId, '01-persona', 'persona.json')).business_name;
}

function homeTitle(siteId: string): string | undefined {
  return loadSitemap(join(artifactRoot, siteId, '03-ia', 'sitemap.json')).pages.find((page) => page.slug === 'home')?.display_title;
}

function renameSiteTree(siteId: string, from: string, to: string): void {
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (statSync(full).isFile()) writeFileSync(full, readFileSync(full, 'utf8').split(from).join(to));
    }
  };
  walk(join(artifactRoot, siteId));
}

function editConfigTitle(configPath: string, siteId: string, title: string): void {
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
  (config.sites as TestSite[]).find((site) => site.site_id === siteId)!.working_title = title;
  writeJson(configPath, config);
}

// A ledger initialized before init checked titles: init runs on the given
// valid titles, then the published config takes the legacy titles and the
// ledger plus seeds rebind to its hash as an old init would have recorded
// them; pools and fit evidence are staged under the rebound hash.
async function setupLegacyNetwork(config: FullConfig, legacyTitles: Record<string, string>): Promise<string> {
  resetRoots();
  const configPath = join(project.root, 'config.json');
  writeJson(configPath, config);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  const labeled = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
  for (const site of labeled.sites as TestSite[]) {
    site.working_title = legacyTitles[site.site_id] ?? site.working_title;
  }
  writeJson(configPath, labeled);
  const hash = sha256(stableJsonForHash(labeled as never));
  await updateNetworkLedger(ledgerPath, (ledger) => ({ ...ledger, config_hash: hash }));
  writeJson(join(artifactRoot, '00-network', 'persona-seeds.json'), { seed: hash, sites: labeled.sites.map((site) => site.site_id) });
  writeGenericPools(labeled);
  writeSizedPools(labeled);
  writeProviders(labeled);
  writeCitations();
  await writeOwnership(configPath);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
  return configPath;
}

// The pre-change fixture titles ('site-N Fixture'), which fail the persona
// name rule. Restaging them on a cycle-free ledger keeps a hash-sensitive
// draw proof on the exact seed it was sim-verified under, and its sites draw.
function legacyFixtureTitles(config: FullConfig): Record<string, string> {
  return Object.fromEntries(config.sites.map((site) => [site.site_id, site.site_id + ' Fixture']));
}

function nameDrawEntries(): Array<{ phase: string; site_id: string | null; status: string; error: string | null }> {
  return (readLedger().phase_log as Array<{ phase: string; site_id: string | null; status: string; error: string | null }>)
    .filter((entry) => entry.phase === 'network-plan-name-draw');
}

describe('working-title-name', () => {
  test('C1: a fresh no-override network plans each site under its working_title through persona, sitemap and schema', async () => {
    const config = titledTwoCity();
    const configPath = await setupNetwork(config);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    for (const site of config.sites as TestSite[]) {
      expect(personaName(site.site_id), site.site_id + ' persona business_name').toBe(site.working_title);
      expect(homeTitle(site.site_id), site.site_id + ' sitemap home title').toBe(site.working_title);
      const schema = readFileSync(join(artifactRoot, site.site_id, '02-schema', 'schema.json'), 'utf8');
      expect(schema.includes(JSON.stringify(site.working_title)), site.site_id + ' schema.json should carry the title').toBe(true);
    }
    expect(lastPlanEntry().status).toBe('completed');
    expect(nameDrawEntries(), 'no site drew, so no name-draw reason is logged').toEqual([]);
  });

  test('C2: business_name_override still wins over the working_title', async () => {
    const config = titledTwoCity();
    (config.sites[0] as TestSite).business_name_override = 'Cottonwood Plumbing & Heating';
    const configPath = await setupNetwork(config);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    expect(personaName('site-1'), 'the override names site-1').toBe('Cottonwood Plumbing & Heating');
    expect(personaName('site-2'), 'site-2 has no override and takes its title').toBe('Evanston Pipe Partners');
  });

  test('C4: a pre-cycle replan keeps a recorded persona name over the title', async () => {
    const configPath = await setupNetwork(titledTwoCity());
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    const recorded = 'Recorded Legacy Works';
    renameSiteTree('site-2', personaName('site-2'), recorded);
    expect(personaName('site-2'), 'the staged recorded name').toBe(recorded);
    // replan-fit-selection: the rerun emits the kept name on home, so the fit
    // re-binds this run's pages before the gate.
    await writeOwnership(configPath);
    await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    expect(lastPlanEntry().status, 'the pre-cycle replan should complete, got: ' + String(lastPlanEntry().error)).toBe('completed');
    expect(personaName('site-2'), 'the replan keeps the recorded name').toBe(recorded);
    expect(homeTitle('site-2'), 'the replanned home keeps the recorded name').toBe(recorded);
  });

  test('C4: an update-cycle site with an artifact persona and no snapshot keeps its recorded name over an edited title', async () => {
    const configPath = await setupNetwork(titledTwoCity());
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    const recorded = 'Recorded Legacy Works';
    renameSiteTree('site-2', personaName('site-2'), recorded);
    await markDeployed('site-1');
    await pushCycle('cycle-1', [{ site_id: 'site-2', state: 'open', ideas: [] }]);
    editConfigTitle(configPath, 'site-2', 'Renamed Pipe Partners');
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    expect(lastPlanEntry().status, 'the update run should complete, got: ' + String(lastPlanEntry().error)).toBe('completed');
    expect(personaName('site-2'), 'the update run keeps the recorded name').toBe(recorded);
  });

  test('C5: a cycle-free legacy ledger draws for a failing title and logs why', async () => {
    const configPath = await setupLegacyNetwork(titledTwoCity(), { 'site-2': 'lowercase legacy title' });
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    expect(lastPlanEntry().status, 'the plan should complete, got: ' + String(lastPlanEntry().error)).toBe('completed');
    expect(personaName('site-1'), 'a passing title is still used').toBe('Lakefront Drain Journal');
    const drawn = personaName('site-2');
    expect(drawn.length > 0 && drawn !== 'lowercase legacy title', 'site-2 draws, got: ' + drawn).toBe(true);
    const reasons = nameDrawEntries();
    expect(reasons.map((entry) => entry.site_id), 'one reason entry for the drawing site').toEqual(['site-2']);
    expect(reasons[0].error ?? '', 'the reason names the rule').toContain('WORKING_TITLE_INVALID');
    expect(reasons[0].error ?? '', 'the reason names the title').toContain('lowercase legacy title');
  });

  test('C5: a cycle-free legacy ledger draws for a clashing title, keeps the earlier title and logs why', async () => {
    const config = testConfig([
      titled(testSite('site-1', 'info_or_blog', 'Chicago'), 'Metric Anchor Journal'),
      titled(testSite('site-2', 'partner_business', 'Evanston'), 'Evanston Pipe Partners')
    ]);
    const configPath = await setupLegacyNetwork(config, { 'site-2': 'Metric Anchor Notes' });
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    expect(lastPlanEntry().status, 'the plan should complete, got: ' + String(lastPlanEntry().error)).toBe('completed');
    expect(personaName('site-1'), 'the first title in config order is used').toBe('Metric Anchor Journal');
    const { businessNamesClash } = await import('../../arch-define-entity/scripts/generate-persona');
    const drawn = personaName('site-2');
    expect(businessNamesClash(drawn, 'Metric Anchor Journal'), 'site-2 draws clear of site-1, got: ' + drawn).toBe(false);
    const reasons = nameDrawEntries();
    expect(reasons.map((entry) => entry.site_id)).toEqual(['site-2']);
    expect(reasons[0].error ?? '').toContain('WORKING_TITLE_CLASH');
    expect(reasons[0].error ?? '').toContain('site-1');
  });

  test('C5: titles are reserved before any draw, so a draw never takes a later site’s title', async () => {
    // Sim-verified under this exact config: with titles unreserved, site-1's
    // draw is RESERVATION_TARGET, which is site-2's title.
    const config = testConfig([
      titled(testSite('site-1', 'local_qa', 'Austin'), 'Fixture 1'),
      { ...titled(testSite('site-2', 'partner_business', 'Austin'), RESERVATION_TARGET), persona_angle: RESERVATION_ANGLE }
    ]);
    config.strategy.site_type_distribution = { partner_business: 1, info_or_blog: 0, review_or_comparison: 0, local_qa: 1 } as never;
    const configPath = await setupLegacyNetwork(config, { 'site-1': 'lowercase local title' });
    writeJson(join(poolsDir, 'name-topics.json'), { topics: ['Lip Enhancement'] });
    // replan-fit-selection: the pool edit changed the drawn names, so the fit
    // re-binds this run's emitted titles before the gate.
    await writeOwnership(configPath);
    await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    expect(lastPlanEntry().status, 'the plan should complete, got: ' + String(lastPlanEntry().error)).toBe('completed');
    expect(personaName('site-2'), 'site-2 keeps its title').toBe(RESERVATION_TARGET);
    const { businessNamesClash } = await import('../../arch-define-entity/scripts/generate-persona');
    expect(businessNamesClash(personaName('site-1'), RESERVATION_TARGET), 'site-1 draws clear of the reserved title').toBe(false);
  });

  test('C5: an update-cycle site with no recorded persona and a failing title fails naming the site, the title and the rule', async () => {
    const configPath = await setupNetwork(titledTwoCity());
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    await markDeployed('site-1');
    await pushCycle('cycle-1', [{ site_id: 'site-2', state: 'open', ideas: [] }]);
    editConfigTitle(configPath, 'site-2', 'lowercase update title');
    rmSync(join(artifactRoot, 'site-2', '01-persona'), { recursive: true, force: true });
    const error = await planError(configPath, NOW_RERUN);
    expect(error.message).toContain('WORKING_TITLE_INVALID');
    expect(error.message).toContain('site-2');
    expect(error.message).toContain('lowercase update title');
    expect(lastPlanEntry().status).toBe('failed');
  });

  test('C5: an update-cycle site whose title clashes with a peer’s recorded name fails naming both and the rule', async () => {
    const configPath = await setupNetwork(titledTwoCity());
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    await markDeployed('site-1');
    await pushCycle('cycle-1', [{ site_id: 'site-2', state: 'open', ideas: [] }]);
    const peerName = personaName('site-1');
    editConfigTitle(configPath, 'site-2', peerName);
    rmSync(join(artifactRoot, 'site-2', '01-persona'), { recursive: true, force: true });
    const error = await planError(configPath, NOW_RERUN);
    expect(error.message).toContain('WORKING_TITLE_CLASH');
    expect(error.message).toContain('site-2');
    expect(error.message).toContain('site-1');
    expect(error.message).toContain(peerName);
  });

  test('C5: a ledger-less preview draws for failing or clashing titles and never halts on a name', async () => {
    // Pools and fit evidence are staged under each arm's own config hash, the
    // live seed a ledger-less preview draws under.
    const preview = async (titles: [string, string]) => {
      const configPath = await setupLegacyNetwork(titledTwoCity(), { 'site-1': titles[0], 'site-2': titles[1] });
      const labeled = JSON.parse(readFileSync(configPath, 'utf8')) as FullConfig;
      return previewSiteDraws({
        config: labeled as never,
        config_hash: sha256(stableJsonForHash(labeled as never)),
        artifact_root: artifactRoot,
        ledger: null
      });
    };
    const failing = await preview(['Lakefront Drain Journal', 'lowercase preview title']);
    expect(failing.run_failures, 'no run failure').toEqual([]);
    expect(failing.sites.map((site) => site.status), 'every site draws').toEqual(['drawn', 'drawn']);
    expect(failing.sites[0].business_name, 'a passing title is used').toBe('Lakefront Drain Journal');
    expect(failing.sites[1].business_name !== undefined && failing.sites[1].business_name !== 'lowercase preview title', 'the failing title draws').toBe(true);
    const clashing = await preview(['Metric Anchor Journal', 'Metric Anchor Notes']);
    expect(clashing.sites.map((site) => site.status), 'every site draws').toEqual(['drawn', 'drawn']);
    expect(clashing.sites[0].business_name).toBe('Metric Anchor Journal');
    expect(clashing.sites[1].business_name !== 'Metric Anchor Notes', 'the clashing title draws').toBe(true);
  });
});

// recorded-pair-rederive: a cycle-free rerun on a recorded network derives each
// affected site's link-plan/dilutors pair through the ordinary fresh allocation
// path and compares it with the recorded pair under masked generated_at and
// verified_at (array order kept). On equality the recorded bytes stay; on
// mismatch both files are replaced together inside the existing phase A/B
// boundary, an allocation refusal halts before any rename, and the recorded
// pair is never a fallback.
describe('recorded-pair-rederive', () => {
  interface PairDocs {
    linkPlan: {
      generated_at: string;
      client_url: string;
      total_pages: number;
      pages: Array<{ slug: string; page_kind: string; client_link?: { url: string } }>
    };
    dilutors: {
      generated_at: string;
      pages: Array<{ slug: string; dilutors: Array<{ url: string; verified_at: string }> }>
    };
  }

  const readPair = (siteId: string): { linkPlan: PairDocs['linkPlan']; dilutors: PairDocs['dilutors']; linkPlanBytes: Buffer; dilutorsBytes: Buffer } => {
    const linkPlanBytes = readFileSync(join(artifactRoot, siteId, '04-content/link-plan.json'));
    const dilutorsBytes = readFileSync(join(artifactRoot, siteId, '04-content/dilutors.json'));
    return {
      linkPlan: JSON.parse(linkPlanBytes.toString('utf8')) as PairDocs['linkPlan'],
      dilutors: JSON.parse(dilutorsBytes.toString('utf8')) as PairDocs['dilutors'],
      linkPlanBytes,
      dilutorsBytes
    };
  };

  // Renaming one non-client provider of the named city's geography moves its
  // provider_review slug and title: the prospective draw diverges from the
  // recorded sitemap like the #574 provider change.
  function renameProvider(city: string): { oldName: string; newName: string; oldSlug: string; newSlug: string } {
    const providersPath = join(artifactRoot, '00-network', 'providers.json');
    const doc = JSON.parse(readFileSync(providersPath, 'utf8')) as {
      client: { name: string };
      geographies: Array<{ target_city: string; providers: Array<{ name: string }>; ranking: { order: string[]; evidence: Array<{ provider: string }> } }>
    };
    const geo = doc.geographies.find((entry) => entry.target_city === city);
    expect(geo, 'a ' + city + ' geography should exist').toBeDefined();
    const victim = geo!.providers.find((provider) => provider.name !== doc.client.name);
    expect(victim, 'a non-client provider should exist in ' + city).toBeDefined();
    const oldName = victim!.name;
    const newName = oldName + ' Revisited';
    victim!.name = newName;
    geo!.ranking.order = geo!.ranking.order.map((name) => (name === oldName ? newName : name));
    for (const entry of geo!.ranking.evidence) {
      if (entry.provider === oldName) entry.provider = newName;
    }
    writeJson(providersPath, doc);
    return { oldName, newName, oldSlug: slugify(oldName), newSlug: slugify(newName) };
  }

  const sitemapSlugs = (siteId: string): string[] =>
    (JSON.parse(readFileSync(join(artifactRoot, siteId, '03-ia', 'sitemap.json'), 'utf8')) as { pages: Array<{ slug: string }> }).pages
      .map((page) => page.slug);

  test('criterion 1: a cycle-free rerun on an unchanged recorded network leaves every pair byte-identical under a different --now', async () => {
    const configPath = await setupNetwork(twoCityConfig);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    const pairs = ['site-1', 'site-2'].map((siteId) => [siteId, readPair(siteId)] as const);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    for (const [siteId, before] of pairs) {
      const after = readPair(siteId);
      expect(after.linkPlanBytes.equals(before.linkPlanBytes), siteId + ' link-plan.json must stay byte-identical across a --now-different rerun').toBe(true);
      expect(after.dilutorsBytes.equals(before.dilutorsBytes), siteId + ' dilutors.json must stay byte-identical across a --now-different rerun').toBe(true);
      expect(after.linkPlan.generated_at === NOW, siteId + ' link-plan keeps its recorded generated_at, never restamped').toBe(true);
      expect(after.dilutors.generated_at === NOW, siteId + ' dilutors keeps its recorded generated_at, never restamped').toBe(true);
    }
  });

  test('criterion 2: a provider_review change rebuilds only the semantically changed pair and preserves the others byte-identical', async () => {
    const config = testConfig([
      testSite('site-1', 'info_or_blog', 'Chicago'),
      testSite('site-2', 'info_or_blog', 'Evanston'),
      testSite('site-3', 'review_or_comparison', 'Naperville')
    ]);
    const configPath = await setupNetwork(config);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    const site1 = readPair('site-1');
    const site2 = readPair('site-2');
    const changed = renameProvider('Naperville');
    // The prospective fit must be refrozen for the pages the rerun draws; the
    // recorded-only artifact is PLAN_FIT_STALE on the pages axis.
    await writeOwnership(configPath);
    await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW_RERUN);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });

    const emitted3 = sitemapSlugs('site-3');
    expect(emitted3, 'the review site emits the renamed provider page').toContain(changed.newSlug);
    expect(emitted3, 'the retired provider page is gone').not.toContain(changed.oldSlug);
    const pair3 = readPair('site-3');
    expect(pair3.linkPlan.pages.map((page) => page.slug), 'link-plan covers the emitted drawn pages in sitemap order').toEqual(emitted3);
    expect(pair3.dilutors.pages.map((page) => page.slug), 'dilutors cover the emitted drawn pages in sitemap order').toEqual(emitted3);
    expect(pair3.linkPlan.generated_at, 'the rebuilt pair is stamped by the rerun').toBe(NOW_RERUN);
    for (const page of pair3.dilutors.pages) {
      for (const entry of page.dilutors) {
        expect(entry.verified_at, 'rebuilt dilutor entries are stamped by the rerun').toBe(NOW_RERUN);
      }
    }

    const after1 = readPair('site-1');
    const after2 = readPair('site-2');
    expect(after1.linkPlanBytes.equals(site1.linkPlanBytes) && after1.dilutorsBytes.equals(site1.dilutorsBytes), 'site-1 pair bytes stay because its derived content is unchanged').toBe(true);
    expect(after2.linkPlanBytes.equals(site2.linkPlanBytes) && after2.dilutorsBytes.equals(site2.dilutorsBytes), 'site-2 pair bytes stay because its derived content is unchanged').toBe(true);
  }, { timeout: 120000 });

  test('criterion 3: a recorded pair holding an outdated client target is rebuilt to the effective client_target_url with slugs unchanged', async () => {
    const site = testSite('site-1', 'info_or_blog', 'Chicago');
    const targetUrl = 'https://www.lakefrontcomfort.example/locations/chicago';
    site.client_target_url = targetUrl;
    const config = testConfig([site, testSite('site-2', 'info_or_blog', 'Evanston')]);
    const configPath = await setupNetwork(config);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    const recorded = readPair('site-1');
    const slugs = recorded.linkPlan.pages.map((page) => page.slug);

    // Stale the recorded pair past the mask: a client target recorded under
    // older inputs and one dilutor URL that is not a derived URL.
    const staleLinkPlan = recorded.linkPlan;
    staleLinkPlan.client_url = 'https://stale-target.example/old';
    for (const page of staleLinkPlan.pages) {
      if (page.client_link !== undefined) page.client_link.url = 'https://stale-target.example/old';
    }
    writeFileSync(join(artifactRoot, 'site-1', '04-content/link-plan.json'), stableJsonForHash(staleLinkPlan as never));
    const staleDilutors = recorded.dilutors;
    staleDilutors.pages[0].dilutors[0].url = 'https://retired-authority.example/gone';
    writeFileSync(join(artifactRoot, 'site-1', '04-content/dilutors.json'), stableJsonForHash(staleDilutors as never));

    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    const after = readPair('site-1');
    expect(after.linkPlan.client_url, 'the rebuilt plan carries the effective client_target_url').toBe(targetUrl);
    for (const page of after.linkPlan.pages) {
      if (page.client_link !== undefined) {
        expect(page.client_link.url, 'every client link points at the effective client_target_url').toBe(targetUrl);
      }
    }
    expect(after.linkPlan.pages.map((page) => page.slug), 'page slugs are unchanged').toEqual(slugs);
    expect(after.linkPlan.generated_at, 'the replaced link-plan is stamped by the rerun').toBe(NOW_RERUN);
    expect(after.dilutors.generated_at, 'the pair is replaced together: the stale dilutors file is rewritten too').toBe(NOW_RERUN);
    expect(after.dilutors.pages.flatMap((page) => page.dilutors.map((entry) => entry.url))).not.toContain('https://retired-authority.example/gone');

    const after2 = readPair('site-2');
    expect(after2.linkPlan.generated_at === NOW && after2.dilutors.generated_at === NOW, 'the untouched site keeps its recorded pair').toBe(true);
  }, { timeout: 120000 });

  test('criterion 4: a rerun whose fit lacks eligibility for a drawn page halts the existing refusal before any rename and records no completed entry', async () => {
    const configPath = await setupNetwork(twoCityConfig);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    const completedBefore = readLedger().phase_log.filter((entry) => entry.phase === 'network-plan' && entry.status === 'completed').length;

    const input = await previewFitInput(configPath, join(artifactRoot, '00-network'));
    const stripped = input.pages.find((page) => page.site_id === 'site-1' && page.count > 0);
    expect(stripped, 'site-1 must draw a page needing dilutors').toBeDefined();
    const judgments: FitJudgments = {
      pages: input.pages.map((page) => ({
        site_id: page.site_id,
        slug: page.slug,
        eligible: page === stripped ? [] : input.citations.map((citation) => citation.url)
      }))
    };
    await writeOwnership(configPath);
    await writeEligibilityOnly(configPath, join(artifactRoot, '00-network'), ledgerPath, judgments, NOW_RERUN);
    // The rename check snapshots after the fit reseed: the eligibility file
    // itself legitimately changed and is not a renamed final artifact.
    const before = artifactBytes();

    const error = await planError(configPath, NOW_RERUN);
    const detail = error.message + ' ' + JSON.stringify((error as { details?: unknown }).details ?? {});
    expect(detail.includes('INSUFFICIENT_AUTHORITIES'), 'the allocation refusal must fire, got: ' + detail).toBe(true);
    expect(detail.includes(stripped!.slug), 'the refusal names the uncovered page, got: ' + detail).toBe(true);
    const after = artifactBytes();
    for (const [rel, bytes] of before) {
      expect(after.get(rel)?.equals(bytes) === true, 'no final file is renamed before the halt: ' + rel).toBe(true);
    }
    const entries = readLedger().phase_log;
    const last = entries[entries.length - 1];
    expect(last.phase === 'network-plan' && last.status === 'failed', 'the run records a failed entry, got: ' + JSON.stringify(last)).toBe(true);
    expect(entries.filter((entry) => entry.phase === 'network-plan' && entry.status === 'completed').length, 'no completed network-plan entry is recorded').toBe(completedBefore);
  }, { timeout: 120000 });
});

// predeploy-replan-route: one shared calculation routes on deploy evidence.
// A network with no completed 09-deploy entry, no snapshot and no leftover
// deploy_pending.json is not live: its plan run drops every pre-first-deploy
// update cycle (keeping withdrawn_dilutors) and replans every site fresh.
// Live + cycles keeps today's update path; live + no cycles refuses before
// any write. The --preview flag prints the same calculation and writes
// nothing network-side.

function maskedValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(maskedValue);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([key]) => key !== 'generated_at' && key !== 'verified_at')
        .map(([key, entry]) => [key, maskedValue(entry)])
    );
  }
  return value;
}

function maskedArtifacts(): Map<string, string> {
  const out = new Map<string, string>();
  for (const [rel, bytes] of artifactBytes()) {
    if (rel.endsWith('.json')) {
      out.set(rel, stableJsonForHash(maskedValue(JSON.parse(bytes.toString('utf8')))));
    } else {
      out.set(rel, sha256(bytes));
    }
  }
  return out;
}

function maskedLedger(): { config_hash: unknown; completed_plan_entries: string[]; update_cycles: unknown } {
  const ledger = readLedger() as NetworkLedger & { update_cycles?: unknown };
  return {
    config_hash: ledger.config_hash,
    completed_plan_entries: (ledger.phase_log ?? [])
      .filter((entry) => entry.phase === 'network-plan' && entry.status === 'completed')
      .map((entry) => stableJsonForHash(maskedValue(entry))),
    update_cycles: ledger.update_cycles
  };
}

const OLD_URL = 'https://retired-authority.example/dead-guide';
const NEW_URL = 'https://authority-0.example/page-0';

describe('predeploy replan route', () => {
  const specRoot = join(project.root, '.spec');

  // The swap opener reads its config/ledger through the resolved network
  // roots; runInit leaves the labeled config at its --config path only.
  function seedControlConfig(configPath: string): void {
    copyFileSync(configPath, join(controlRoot, 'satellite-network-config.json'));
  }

  function sitemapPages(siteId: string): Array<{ slug: string; page_kind: string; url_path: string; display_title: string }> {
    return (loadSitemap(join(artifactRoot, siteId, '03-ia', 'sitemap.json')) as { pages: Array<{ slug: string; page_kind: string; url_path: string; display_title: string }> }).pages;
  }

  // Every sitemap page needs a pages/<slug>.md with the weaver frontmatter:
  // the opener reads each body to build the citing-page universe.
  function writeSiteBodies(siteId: string, link: { slug: string; url: string } | null): void {
    const pagesDir = join(artifactRoot, siteId, '04-content', 'pages');
    mkdirSync(pagesDir, { recursive: true });
    for (const page of sitemapPages(siteId)) {
      const linked = link !== null && link.slug === page.slug;
      writeFileSync(join(pagesDir, page.slug + '.md'), serializeMarkdownDocument({
        slug: page.slug,
        kind: page.page_kind,
        _schema_version: '2.0.0',
        title: page.display_title,
        meta_description: 'Description for ' + page.slug,
        schema_payload_path: '02-schema/schema.json',
        url_path: page.url_path,
        _weaver_seed: 'seed',
        _weaver_skill_version: '0.1.0',
        _weave_run_id: 'run-1'
      }, linked ? 'Intro.\n\nSee [Retired authority guide](' + link.url + ') here.\n' : 'Intro.\n'));
    }
  }

  function firstArticleSlug(siteId: string): string {
    const sitemap = JSON.parse(readFileSync(join(artifactRoot, siteId, '03-ia', 'sitemap.json'), 'utf8')) as { pages: Array<{ slug: string; page_kind: string }> };
    const page = sitemap.pages.find((entry) => entry.page_kind === 'article');
    if (page === undefined) throw new Error('fixture sitemap has no article for ' + siteId);
    return page.slug;
  }

  // Early pre-first-deploy records through the repo's own writers: the real
  // predeploy-dilutor-swap main (withdrawal + baseline:'none' cycle + pending
  // ideas on citing sites), a sibling empty entry, applied/rejected outcomes
  // via setIdeaOutcome, and a dropped choice file under update-choices/.
  async function seedEarlyRecords(configPath: string, opts?: { viaFinalize?: boolean }): Promise<{ cycleId: string; ideaIds: string[] }> {
    seedControlConfig(configPath);
    const citationsPath = join(artifactRoot, '00-network', 'citations.json');
    const citationsDoc = JSON.parse(readFileSync(citationsPath, 'utf8')) as { citations: Array<{ url: string; title: string }> };
    citationsDoc.citations.push({ url: OLD_URL, title: 'Retired authority guide' });
    writeJson(citationsPath, citationsDoc);
    await writeOwnership(configPath);
    await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);

    const slug = firstArticleSlug('site-1');
    writeSiteBodies('site-1', { slug, url: OLD_URL });
    writeSiteBodies('site-2', null);

    const run = await runMain(swapMain, [networkId, OLD_URL], { repoRoot: project.root, specRoot });
    expect(run.code, 'the real swap opener should exit 0, got stderr: ' + run.stderr).toBe(0);

    const cycle = readLedger().update_cycles![0];
    expect(cycle.sites.some((site) => 'baseline' in site && site.baseline === 'none'), 'the opener should write baseline:none rows').toBe(true);
    const site1 = cycle.sites.find((site) => site.site_id === 'site-1')!;
    expect(site1.ideas.length >= 1, 'the opener should leave at least one pending idea, got ' + JSON.stringify(site1.ideas)).toBe(true);
    const openerId = site1.ideas[0].idea.idea_id;

    // The sibling site gains its own empty open entry (the "sibling open
    // entry with no ideas" record class).
    if (!cycle.sites.some((site) => site.site_id === 'site-2')) {
      await updateNetworkLedger(ledgerPath, (ledger) => addOpenCycleSite(ledger, cycle.cycle_id, {
        site_id: 'site-2',
        suggestions_sha256: 'b'.repeat(64),
        baseline: 'none',
        ideas: [],
        state: 'open'
      }));
    }
    // Applied and rejected outcomes sit beside the opener's pending idea; an
    // applied idea carries a dropped choice file and a rejected idea carries
    // the NO_REPLACEMENT_CHOSEN outcome an empty choice writes.
    const appliedId = 'idea-replan-applied';
    const rejectedId = 'idea-replan-rejected';
    await updateNetworkLedger(ledgerPath, (ledger) => appendCycleIdeas(ledger, cycle.cycle_id, 'site-1', [
      { kind: 'dilutor_refresh', idea_id: appliedId, replace_url: OLD_URL, candidate_urls: [NEW_URL], slugs: [slug] },
      { kind: 'dilutor_refresh', idea_id: rejectedId, replace_url: OLD_URL, candidate_urls: [NEW_URL], slugs: [slug] }
    ]));
    const choiceDir = join(artifactRoot, 'site-1', '04-content', 'update-choices', cycle.cycle_id);
    mkdirSync(choiceDir, { recursive: true });
    if (opts?.viaFinalize === true) {
      // The real finalize step resolves both outcomes from written choice
      // files (the AC6.3/AC6.4 recipes): the applied body already links the
      // chosen URL so its judged source reads swapped, and the null choice
      // needs the current body hash to stay valid.
      const page = sitemapPages('site-1').find((entry) => entry.slug === slug)!;
      writeFileSync(join(artifactRoot, 'site-1', '04-content', 'pages', slug + '.md'), serializeMarkdownDocument({
        slug: page.slug,
        kind: page.page_kind,
        _schema_version: '2.0.0',
        title: page.display_title,
        meta_description: 'Description for ' + page.slug,
        schema_payload_path: '02-schema/schema.json',
        url_path: page.url_path,
        _weaver_seed: 'seed',
        _weaver_skill_version: '0.1.0',
        _weave_run_id: 'run-1'
      }, 'Intro.\n\nSee [Fresh authority guide](' + NEW_URL + ') here.\n'));
      const pageBody = parseMarkdownDocument(readFileSync(join(artifactRoot, 'site-1', '04-content', 'pages', slug + '.md'), 'utf8')).body;
      const bodySha = sha256(pageBody);
      // The swapped body already links the chosen URL, so the page's dilutor
      // entry must sit at it too: applyDilutorSwaps leaves an entry already
      // at dilutor_url as is instead of halting SWAP_SOURCE_MISSING.
      const dilutorsPath = join(artifactRoot, 'site-1', '04-content', 'dilutors.json');
      const dilutorsDoc = JSON.parse(readFileSync(dilutorsPath, 'utf8')) as { pages: { slug: string; dilutors: { url: string; title: string; source: string; verified_at: string }[] }[] };
      const dilutorPage = dilutorsDoc.pages.find((entry) => entry.slug === slug)!;
      dilutorPage.dilutors = [{ ...(dilutorPage.dilutors[0] ?? { title: 'Fresh authority guide', source: 'operator', verified_at: NOW }), url: NEW_URL, title: 'Fresh authority guide' }];
      writeJson(dilutorsPath, dilutorsDoc);
      writeJson(join(choiceDir, appliedId + '.json'), {
        cycle_id: cycle.cycle_id,
        idea_id: appliedId,
        candidate_urls: [NEW_URL],
        judged_sources: [{ slug, body_sha256: bodySha }],
        dilutor_url: NEW_URL,
        session_id: 'session-1',
        tool_use_id: 'toolu-1'
      });
      writeJson(join(choiceDir, rejectedId + '.json'), {
        cycle_id: cycle.cycle_id,
        idea_id: rejectedId,
        candidate_urls: [NEW_URL],
        judged_sources: [{ slug, body_sha256: bodySha }],
        dilutor_url: null,
        session_id: 'session-1',
        tool_use_id: 'toolu-1'
      });
      // One evidence row keeps the site's finalize output on; the real
      // producers leave far more, but the outcome writes only need the site
      // not to be skipped. The generation stamp marks the unit committed so
      // finalize never tries to assemble a draft.
      writeJson(join(artifactRoot, 'site-1', '04-content', 'evidence', slug + '.json'), {
        _schema_version: '1.0.0',
        slug,
        meta_description: 'Description for ' + slug,
        anchor_judgments_body_sha256: bodySha,
        anchor_judgments: bodyLinks(pageBody).map((link, index) => ({
          anchor_text: link.anchor_text,
          target_url: link.target_url,
          verdict: 'YES',
          rationale: 'Anchor ' + String(index) + ' fits the sentence.',
          session_id: 'session-1',
          tool_use_id: 'toolu-1'
        })),
        claim_bindings: [],
        applied_ideas: [],
        session_id: 'session-1',
        tool_use_id: 'toolu-1',
        generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu-1', body_sha256: bodySha }
      });
      writeFileSync(join(artifactRoot, '_content-manifest.yaml'), [
        'blueprint: satellite-network-v2',
        'output_dir: /seo/satellite-network/' + networkId,
        'units_per_batch: 8',
        'updated: \'2000-01-01T00:00:00Z\'',
        'units: []',
        ''
      ].join('\n'));
      // A stored rejection on a withdrawn URL exists in the real walk only
      // when the rejection predates the withdrawal: a null choice on an
      // already-withdrawn URL drops under withdrawn-dilutor-drop. The
      // fixture replays that order — lift the withdrawal for the finalize
      // run, then re-record it — so the seeded record class is the real one.
      await updateNetworkLedger(ledgerPath, (ledger) => {
        ledger.withdrawn_dilutors = (ledger.withdrawn_dilutors ?? []).filter((entry) => entry.url !== OLD_URL);
        return ledger;
      });
      const fin = await runMain(finalizeMain, [networkId], { repoRoot: project.root, specRoot });
      expect(fin.code, 'the real finalize produces the outcomes, got ' + fin.stderr).toBe(0);
      const site1Ideas = readLedger().update_cycles![0].sites.find((site) => site.site_id === 'site-1')!.ideas;
      const appliedOutcome = site1Ideas.find((entry) => entry.idea.idea_id === appliedId)?.outcome;
      const rejectedOutcome = site1Ideas.find((entry) => entry.idea.idea_id === rejectedId)?.outcome;
      expect(appliedOutcome?.status === 'applied', 'finalize applies the valid choice, got ' + JSON.stringify(appliedOutcome)).toBe(true);
      expect(rejectedOutcome?.status === 'rejected' && rejectedOutcome.reason === 'NO_REPLACEMENT_CHOSEN', 'finalize rejects the null choice, got ' + JSON.stringify(rejectedOutcome)).toBe(true);
      await updateNetworkLedger(ledgerPath, (ledger) => {
        ledger.withdrawn_dilutors = [...(ledger.withdrawn_dilutors ?? []), { url: OLD_URL, withdrawn_at: NOW, cycle_id: readLedger().update_cycles![0].cycle_id }];
        return ledger;
      });
    } else {
      await updateNetworkLedger(ledgerPath, (ledger) =>
        setIdeaOutcome(ledger, cycle.cycle_id, 'site-1', appliedId, { status: 'applied', slugs: [slug], dilutor_url: NEW_URL }));
      await updateNetworkLedger(ledgerPath, (ledger) =>
        setIdeaOutcome(ledger, cycle.cycle_id, 'site-1', rejectedId, { status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN', detail: 'empty choice' }));
      writeJson(join(choiceDir, appliedId + '.json'), {
        cycle_id: cycle.cycle_id,
        idea_id: appliedId,
        candidate_urls: [NEW_URL],
        judged_sources: [{ slug, body_sha256: 'g'.repeat(64), status: 'unchanged' }],
        dilutor_url: NEW_URL,
        session_id: 'session-1',
        tool_use_id: 'toolu-1'
      });
    }
    return { cycleId: cycle.cycle_id, ideaIds: [appliedId, rejectedId, openerId] };
  }

  test('replan c1: preview of an unchanged planned network reports no change and a run keeps bytes identical', async () => {
    const configPath = await setupNetwork(twoCityConfig);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    const before = artifactBytes();
    const report = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
    expect(report, 'the unchanged report should name no change, got: ' + report).toContain('result: no change');
    expect(report.includes('$'), 'no money anywhere in the report').toBe(false);
    const after = artifactBytes();
    expect([...after.keys()].sort(), 'preview adds no file').toEqual([...before.keys()].sort());
    for (const [rel, bytes] of before) {
      expect(after.get(rel)?.equals(bytes) === true, rel + ' changed by preview').toBe(true);
    }
    const pristine = artifactBytes();
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    const rerun = artifactBytes();
    for (const [rel, bytes] of pristine) {
      expect(rerun.get(rel)?.equals(bytes) === true, rel + ' changed by a cycle-free recorded-plan rerun').toBe(true);
    }
  }, { timeout: 300000 });

  test('replan c2: preview on a network holding early records lists names, addresses, pages, the content redo, waiting links and dropped records, and writes nothing', async () => {
    const configPath = await setupForecastNetwork();
    const baseline = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
    expect(baseline).toContain('result: no change');
    // Early records through the real producers: the swap opener withdraws
    // and opens the cycle, and the real finalize step resolves the applied
    // and empty choices the report names.
    const { cycleId, ideaIds } = await seedEarlyRecords(configPath, { viaFinalize: true });
    const before = artifactBytes();
    const ledgerBefore = readFileSync(ledgerPath);
    const report = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
    expect(report).toContain('route: fresh');
    for (const siteId of ['site-1', 'site-2']) {
      expect(report, 'site block for ' + siteId).toContain(siteId);
      expect(report).toContain('name:');
      expect(report).toContain('address:');
      expect(report).toContain('pages:');
    }
    expect(report).toContain('content redo:');
    expect(report).toContain('links waiting');
    expect(report).toContain('dropped records');
    expect(report).toContain(cycleId);
    expect(report).toContain('applied');
    expect(report).toContain('NO_REPLACEMENT_CHOSEN');
    expect(report).toContain(ideaIds[0]);
    expect(report.includes('$'), 'no money anywhere in the report').toBe(false);
    const after = artifactBytes();
    expect([...after.keys()].sort(), 'preview adds no file').toEqual([...before.keys()].sort());
    for (const [rel, bytes] of before) {
      expect(after.get(rel)?.equals(bytes) === true, rel + ' changed by preview').toBe(true);
    }
    expect(readFileSync(ledgerPath).equals(ledgerBefore), 'the preview leaves the ledger byte-identical').toBe(true);

    // The recorded forecast is real: emit/delete paths the report prints per
    // site are the same sets the content planner answers after the proposed
    // plan lands, so a report that names the old plan's pages goes red.
    const siteBlocks = new Map<string, { emit: string[]; delete: string[] }>();
    let currentSite: string | null = null;
    for (const line of report.split('\n')) {
      const siteMatch = /^site (\S+)$/.exec(line);
      if (siteMatch !== null) {
        currentSite = siteMatch[1];
        siteBlocks.set(currentSite, { emit: [], delete: [] });
        continue;
      }
      if (currentSite === null) continue;
      if (line.startsWith('emit ') && !line.startsWith('emit:')) siteBlocks.get(currentSite)!.emit.push(line.slice('emit '.length));
      if (line.startsWith('delete ') && !line.startsWith('delete:')) siteBlocks.get(currentSite)!.delete.push(line.slice('delete '.length));
    }
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    const post = await forecastContent(networkId);
    for (const site of post.sites) {
      const block = siteBlocks.get(site.site_id);
      expect(block !== undefined, 'the report printed a redo block for ' + site.site_id).toBe(true);
      expect([...block!.emit].sort(), site.site_id + ': emitted paths match the post-apply forecast').toEqual([...(site.emit ?? [])].map((unit) => unit.path).sort());
      expect([...block!.delete].sort(), site.site_id + ': deleted paths match the post-apply forecast').toEqual([...(site.delete ?? [])].sort());
    }
  }, { timeout: 300000 });

  test('replan c3: the run drops every cycle record, keeps withdrawn_dilutors, replans every site and removes update-choices', async () => {
    const configPath = await setupNetwork(twoCityConfig);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    await seedEarlyRecords(configPath);
    const withdrawnBefore = readLedger().withdrawn_dilutors;
    expect((withdrawnBefore ?? []).some((entry) => entry.url === OLD_URL), 'the opener should have withdrawn ' + OLD_URL).toBe(true);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    const ledger = readLedger();
    expect(ledger.update_cycles ?? [], 'the fresh route drops every cycle').toEqual([]);
    expect(ledger.withdrawn_dilutors, 'withdrawn_dilutors is kept verbatim').toEqual(withdrawnBefore);
    expect(existsSync(join(artifactRoot, 'site-1', '04-content', 'update-choices')), 'update-choices is removed with the cycle history').toBe(false);
    expect(lastPlanEntry().status, 'the replan completes, got ' + String(lastPlanEntry().error)).toBe('completed');
    const sitemap = loadSitemap(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json'));
    expect(sitemap.pages.length > 0, 'site-1 is replanned').toBe(true);
  }, { timeout: 300000 });

  test('replan c4: a withdrawn URL never lands in the fresh link pick', async () => {
    const configPath = await setupNetwork(twoCityConfig);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    // Withdraw a URL the first run actually allocated for this slug: the
    // same pick would take it again unless the fresh pick reads the
    // withdrawn list.
    seedControlConfig(configPath);
    const slug = firstArticleSlug('site-1');
    writeSiteBodies('site-1', null);
    writeSiteBodies('site-2', null);
    const firstDilutors = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '04-content', 'dilutors.json'), 'utf8')) as { pages: Array<{ slug: string; dilutors: Array<{ url: string }> }> };
    const doomed = firstDilutors.pages.find((page) => page.slug === slug)!.dilutors[0].url;
    const run = await runMain(swapMain, [networkId, doomed], { repoRoot: project.root, specRoot });
    expect(run.code, 'the opener should accept the citing-free URL, got ' + run.stderr).toBe(0);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    for (const siteId of ['site-1', 'site-2']) {
      const linkPlan = JSON.parse(readFileSync(join(artifactRoot, siteId, '04-content', 'link-plan.json'), 'utf8')) as { pages: Record<string, { url?: string }> };
      const dilutors = JSON.parse(readFileSync(join(artifactRoot, siteId, '04-content', 'dilutors.json'), 'utf8')) as { pages: Array<{ dilutors: Array<{ url: string }> }> };
      const urls = [
        ...Object.values(linkPlan.pages).map((page) => page.url),
        ...dilutors.pages.flatMap((page) => page.dilutors.map((entry) => entry.url))
      ];
      expect(urls.includes(doomed), siteId + ' must never pick the withdrawn URL ' + doomed).toBe(false);
    }
  }, { timeout: 300000 });

  test('replan c5: a pool change is listed by the preview and lands under the fresh run', async () => {
    const configPath = await setupNetwork(twoCityConfig);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    const baseline = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
    expect(baseline).toContain('result: no change');
    const poolPath = join(poolsDir, 'page-records.json');
    const pool = JSON.parse(readFileSync(poolPath, 'utf8')) as { records: Array<{ record_id: string; slug: string; title: string }> };
    // Retain each site's recorded page set: the preview's +/-/~ lists and
    // the writing run's sitemap delta must agree on added and dropped pages.
    const setsBefore = new Map(['site-1', 'site-2'].map((siteId) => [siteId, new Set(sitemapPages(siteId).map((page) => page.slug))]));
    // Rename a record the first run actually drew: appending to the pool
    // reshuffles the draw without guaranteeing the new record lands, while
    // a drawn record's slug/title rename shows up at its sitemap page.
    const drawnIds = new Set(
      ['site-1', 'site-2'].flatMap((siteId) =>
        sitemapPages(siteId).map((page) => (page as { record_id?: string }).record_id).filter((id): id is string => id !== undefined))
    );
    const renamed = pool.records.find((record) => drawnIds.has(record.record_id));
    expect(renamed !== undefined, 'the run should have drawn at least one record').toBe(true);
    const oldSlug = renamed!.slug;
    renamed!.slug = 'replan-added-record';
    renamed!.title = 'Replan Added Record Title';
    writeJson(poolPath, pool);
    await writeOwnership(configPath);
    await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW_RERUN);
    const report = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
    expect(report).toContain('pages:');
    expect(report.includes('replan-added-record'), 'the preview should name the newly drawable record, got: ' + report).toBe(true);
    const reported = new Map<string, { added: Set<string>; dropped: Set<string> }>();
    let reportedSite: string | null = null;
    for (const line of report.split('\n')) {
      const siteMatch = /^site (\S+)$/.exec(line);
      if (siteMatch !== null) {
        reportedSite = siteMatch[1];
        if (!reported.has(reportedSite)) reported.set(reportedSite, { added: new Set(), dropped: new Set() });
        continue;
      }
      if (reportedSite === null) continue;
      const pageMatch = /^pages: (.*)$/.exec(line);
      if (pageMatch === null || pageMatch[1] === 'unchanged') continue;
      for (const token of pageMatch[1].split(' ')) {
        if (token.startsWith('+')) reported.get(reportedSite)!.added.add(token.slice(1));
        if (token.startsWith('-')) reported.get(reportedSite)!.dropped.add(token.slice(1));
      }
    }
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    for (const siteId of ['site-1', 'site-2']) {
      const setAfter = new Set(sitemapPages(siteId).map((page) => page.slug));
      const actuallyAdded = new Set([...setAfter].filter((slug) => !setsBefore.get(siteId)!.has(slug)));
      const actuallyDropped = new Set([...setsBefore.get(siteId)!].filter((slug) => !setAfter.has(slug)));
      const previewed = reported.get(siteId);
      expect(previewed !== undefined, 'the report lists ' + siteId).toBe(true);
      expect([...previewed!.added].sort(), siteId + ': preview added slugs match the run').toEqual([...actuallyAdded].sort());
      expect([...previewed!.dropped].sort(), siteId + ': preview dropped slugs match the run').toEqual([...actuallyDropped].sort());
      const expected = [...setsBefore.get(siteId)!].filter((slug) => !previewed!.dropped.has(slug)).concat([...previewed!.added]).sort();
      expect([...setAfter].sort(), siteId + ': old set minus preview drops plus adds equals the run').toEqual(expected);
    }
    expect([...reported.values()].some((sets) => sets.dropped.has(oldSlug)), 'the preview drops the renamed record\'s old page').toBe(true);
  }, { timeout: 300000 });

  test('replan c6: a deployed network with no cycles refuses before any write', async () => {
    const configPath = await setupNetwork(twoCityConfig);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    await markDeployed('site-1');
    const before = artifactBytes();
    const ledgerBefore = readFileSync(ledgerPath);
    const error = await planError(configPath, NOW_RERUN);
    expect(error.message.includes('PLAN_NETWORK_LIVE'), 'the run refuses the live network, got: ' + error.message).toBe(true);
    let previewError: Error | null = null;
    try {
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
    } catch (caught) {
      previewError = caught as Error;
    }
    expect(previewError !== null && previewError.message.includes('PLAN_NETWORK_LIVE'), 'the preview refuses identically, got: ' + String(previewError)).toBe(true);
    const after = artifactBytes();
    expect([...after.keys()].sort(), 'refusal adds no file').toEqual([...before.keys()].sort());
    for (const [rel, bytes] of before) {
      expect(after.get(rel)?.equals(bytes) === true, rel + ' changed by the refusal').toBe(true);
    }
    expect(readFileSync(ledgerPath).equals(ledgerBefore), 'the refusal appends no failed entry').toBe(true);
  }, { timeout: 300000 });

  test('replan c7: a leftover deploy_pending.json refuses naming the deploy reconciliation', async () => {
    const configPath = await setupNetwork(twoCityConfig);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    const pendingDir = join(artifactRoot, 'site-1', '09-deploy');
    mkdirSync(pendingDir, { recursive: true });
    writeJson(join(pendingDir, 'deploy_pending.json'), { site_id: 'site-1', staged: true });
    const before = artifactBytes();
    const ledgerBefore = readFileSync(ledgerPath);
    const error = await planError(configPath, NOW_RERUN);
    expect(error.message.includes('PLAN_NETWORK_LIVE'), 'a pending holder routes live, got: ' + error.message).toBe(true);
    expect(error.message.includes('deploy') || error.message.includes('reconcil'), 'the refusal names the deploy reconciliation, got: ' + error.message).toBe(true);
    expect(existsSync(join(pendingDir, 'deploy_pending.json')), 'the refusal never clears the pending record').toBe(true);
    const after = artifactBytes();
    for (const [rel, bytes] of before) {
      expect(after.get(rel)?.equals(bytes) === true, rel + ' changed by the refusal').toBe(true);
    }
    expect(readFileSync(ledgerPath).equals(ledgerBefore), 'the refusal appends no failed entry').toBe(true);
  }, { timeout: 300000 });

  test('replan c8: a live network with an open cycle keeps the update path', async () => {
    const configPath = await setupNetwork(twoCityConfig);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    await publishAll(twoCityConfig, 'rev-live');
    await pushCycle('cycle-live', [{ site_id: 'site-2', state: 'open', ideas: [] }]);
    const site1Bytes = readFileSync(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json'));
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    const ledger = readLedger();
    expect((ledger.update_cycles ?? []).length, 'the update path keeps cycle history').toBe(1);
    expect(readFileSync(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json')).equals(site1Bytes), 'the unaffected site keeps its sitemap byte-identical').toBe(true);
    expect(lastPlanEntry().status, 'the update run completes, got ' + String(lastPlanEntry().error)).toBe('completed');
  }, { timeout: 300000 });

  // withdrawn-dilutor-drop criterion 6: an applied drop record
  // (dilutor_url: null) strips replace_url from the preserved dilutors file
  // through the update replan; the emptied slot gains no replacement even
  // though other eligible URLs still fit, and the run never halts
  // DILUTOR_SWAP_SOURCE_MISSING or PLAN_DRIFT. publishSnapshot makes the
  // network live so the update path preserves the recorded file verbatim.
  test('withdrawn-drop replan: a null-URL drop record removes the URL, keeps the row shorter and never refills the slot', async () => {
    const configPath = await setupNetwork(twoCityConfig);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    await publishAll(twoCityConfig, 'rev-drop');
    const dilutorsPath = join(artifactRoot, 'site-1', '04-content', 'dilutors.json');
    const dilutorsBefore = JSON.parse(readFileSync(dilutorsPath, 'utf8')) as {
      pages: Array<{ slug: string; dilutors: Array<{ url: string; title: string }> }>
    };
    const target = dilutorsBefore.pages.find((page) => page.dilutors.length > 0)!;
    const droppedUrl = target.dilutors[0].url;
    const poolUrlSet = new Set((JSON.parse(readFileSync(join(artifactRoot, '00-network', 'citations.json'), 'utf8')) as { citations: Array<{ url: string }> }).citations.map((entry) => entry.url));
    const othersRemain = [...poolUrlSet].filter((url) => url !== droppedUrl && !dilutorsBefore.pages.some((page) => page.dilutors.some((entry) => entry.url === url)));
    expect(othersRemain.length > 0, 'the fixture needs other pool URLs the allocator could wrongly refill with').toBe(true);

    await updateNetworkLedger(ledgerPath, (ledger) => ({
      ...ledger,
      withdrawn_dilutors: [...(ledger.withdrawn_dilutors ?? []), { url: droppedUrl, withdrawn_at: NOW, cycle_id: null }]
    }));
    await pushCycle('cycle-drop', [{
      site_id: 'site-1',
      state: 'open',
      ideas: [{
        idea: { kind: 'dilutor_refresh', idea_id: 'idea-drop', replace_url: droppedUrl, candidate_urls: [], slugs: [target.slug] },
        outcome: { status: 'applied', slugs: [target.slug], dilutor_url: null },
        planned_slug: null
      } as CycleIdea]
    }]);

    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    expect(lastPlanEntry().status, 'the update run completes with no SWAP_SOURCE_MISSING/PLAN_DRIFT halt, got ' + String(lastPlanEntry().error)).toBe('completed');
    const after = JSON.parse(readFileSync(dilutorsPath, 'utf8')) as {
      pages: Array<{ slug: string; dilutors: Array<{ url: string; title: string }> }>
    };
    const rowAfter = after.pages.find((page) => page.slug === target.slug)!;
    expect(rowAfter.dilutors.some((entry) => entry.url === droppedUrl), 'the dropped URL leaves the row').toBe(false);
    expect(rowAfter.dilutors.length, 'the slot gains no replacement even with ' + String(othersRemain.length) + ' other pool URLs free').toBe(target.dilutors.length - 1);
    for (const page of after.pages) {
      const before = dilutorsBefore.pages.find((entry) => entry.slug === page.slug);
      if (page.slug === target.slug) continue;
      expect(page.dilutors.map((entry) => entry.url), page.slug + ' keeps its recorded URLs').toEqual(before!.dilutors.map((entry) => entry.url));
    }
  }, { timeout: 300000 });

  test('replan c9: invalid snapshot evidence is an error, never a fresh plan', async () => {
    const configPath = await setupNetwork(twoCityConfig);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    await publishAll(twoCityConfig, 'rev-corrupt');
    const treeRoot = join(deployedSnapshotRoot(networkId, 'site-1'), 'revisions', 'rev-corrupt-site-1', 'tree');
    writeFileSync(join(treeRoot, '01-persona', 'persona.json'), '{"corrupt": true}');
    const error = await planError(configPath, NOW_RERUN);
    expect(error.message.includes('SNAPSHOT_INVALID'), 'invalid evidence must fail loudly, got: ' + error.message).toBe(true);
    expect(error.message.includes('PLAN_NETWORK_LIVE'), 'invalid evidence is never the live refusal').toBe(false);
  }, { timeout: 300000 });

  test('replan c10: a rerun after a killed writer at each write boundary recovers the same recorded plan', async () => {
    // The uninterrupted run is the reference; each arm spawns a real bun
    // child that self-SIGKILLs at the named point — a dead writer, not a
    // thrown error — then the rerun's masked artifacts and completed-entry
    // multiset must match. A child that exits 0 reached no kill point, so a
    // planKillPoint call removed from the product turns this test red.
    const killChild = resolve(import.meta.dir, 'replan-kill-child.ts');
    const lockPath = ledgerPath + '.lock';
    const runOnce = async (probe: string | null): Promise<{ artifacts: Map<string, string>; ledger: ReturnType<typeof maskedLedger> }> => {
      const configPath = await setupNetwork(twoCityConfig);
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
      await seedEarlyRecords(configPath);
      if (probe !== null) {
        const child = spawn(process.execPath, [killChild, configPath, controlRoot, artifactRoot, NOW_RERUN, probe], {
          // cwd is the worktree: slot-planner reads skill data through
          // relative .claude/skills paths; the spec and config paths passed
          // on argv stay the sandbox's.
          cwd: resolve(import.meta.dir, '../../../..'),
          env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: specRoot },
          stdio: ['ignore', 'ignore', 'pipe']
        });
        const childErr = new Promise<Buffer>((resolveErr) => {
          const chunks: Buffer[] = [];
          child.stderr!.on('data', (chunk: Buffer) => chunks.push(chunk));
          child.stderr!.on('end', () => resolveErr(Buffer.concat(chunks)));
        });
        const exit = await new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((resolveExit) => {
          child.on('exit', (code, signal) => resolveExit({ code, signal }));
        });
        const errText = (await childErr).toString('utf8');
        expect(exit.signal, probe + ': the writer must die by SIGKILL at its point, got exit ' + String(exit.code) + ' stderr: ' + errText).toBe('SIGKILL');
        if (probe.startsWith('ledger-mutation:')) {
          // The writer died holding the lock directory. The documented
          // recovery: the child is dead (its exit event just fired), so the
          // operator removes the stale ledger.json.lock, then reruns.
          expect(existsSync(lockPath), probe + ': the killed writer leaves the stale lock the skill documents').toBe(true);
          rmSync(lockPath, { recursive: true, force: true });
        }
      }
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
      return { artifacts: maskedArtifacts(), ledger: maskedLedger() };
    };
    const reference = await runOnce(null);
    // One kill arm per write step: the cycle drop and its in-lock mutation,
    // every staged file boundary plus the temp-write/rename gap on both
    // configured sites (the mixed link-plan/dilutors pair included), the
    // choices delete, and the phase-log write before, at, and inside the
    // locked mutation.
    const planFiles = [
      '01-persona/persona.json',
      '01-persona/persona-log.json',
      '02-schema/schema.json',
      '03-ia/sitemap.json',
      '04-content/dilutors.json',
      '04-content/link-plan.json',
      '06-images/slot-plan.json'
    ];
    const probes = [
      'cycle-drop',
      'ledger-mutation:cycle-drop',
      ...['site-1', 'site-2'].flatMap((siteId) => planFiles.flatMap((file) => [
        'rename-file:' + siteId + ':' + file,
        'rename-tmp:' + siteId + ':' + file
      ])),
      'choices-delete',
      'phase-entries',
      'ledger-write',
      'ledger-mutation:phase-entries'
    ];
    for (const probe of probes) {
      const arm = await runOnce(probe);
      expect([...arm.artifacts.keys()].sort(), probe + ': file set matches the reference').toEqual([...reference.artifacts.keys()].sort());
      for (const [rel, hash] of arm.artifacts) {
        expect(hash === reference.artifacts.get(rel), probe + ': ' + rel + ' differs across the recovered rerun').toBe(true);
      }
      expect(arm.ledger.completed_plan_entries.sort(), probe + ': completed plan entries match').toEqual(reference.ledger.completed_plan_entries.sort());
      expect(arm.ledger.config_hash, probe + ': config_hash is stable').toEqual(reference.ledger.config_hash);
    }
  }, { timeout: 300000 });

  test('replan c11: the drop mutates only update_cycles; domains, config_hash and recorded names hold', async () => {
    const configPath = await setupNetwork(twoCityConfig);
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    await seedEarlyRecords(configPath);
    const before = readLedger();
    const configBytes = readFileSync(configPath);
    const overrideBefore = before.sites.map((site) => ({ site_id: site.site_id, domain: site.domain }));
    const personaBefore = readFileSync(join(artifactRoot, 'site-2', '01-persona', 'persona.json'));
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
    const after = readLedger();
    expect(after.config_hash, 'config_hash never moves').toBe(before.config_hash);
    expect(readFileSync(configPath).equals(configBytes), 'the config file is never written').toBe(true);
    for (const site of after.sites) {
      const prior = overrideBefore.find((entry) => entry.site_id === site.site_id)!;
      expect(JSON.stringify(site.domain), site.site_id + ' keeps its recorded domain verbatim').toBe(JSON.stringify(prior.domain));
    }
    expect(readFileSync(join(artifactRoot, 'site-2', '01-persona', 'persona.json')).equals(personaBefore), 'an unchanged rerun keeps the recorded persona').toBe(true);
  }, { timeout: 300000 });

  describe('replan walk', () => {
    // replan-walk: after the route's replan, each later step redoes what the
    // plan touched. These proofs run the real replan on this suite's temp
    // network, then the real consumer commands: prepare-briefs, the
    // finalize lane, design-prep and the deploy preflight's freshness check.

    interface SeedUnit { unit_id: string; path: string }

    function pageFileFor(siteId: string, page: { slug: string; page_kind: string; url_path: string; display_title: string }): void {
      const pagesDir = join(artifactRoot, siteId, '04-content', 'pages');
      mkdirSync(pagesDir, { recursive: true });
      writeFileSync(join(pagesDir, page.slug + '.md'), serializeMarkdownDocument({
        slug: page.slug,
        kind: page.page_kind,
        _schema_version: '2.0.0',
        title: page.display_title,
        meta_description: 'Description for ' + page.slug,
        schema_payload_path: '02-schema/schema.json',
        url_path: page.url_path,
        _weaver_seed: 'seed',
        _weaver_skill_version: '0.1.0',
        _weave_run_id: 'run-1'
      }, 'Intro.\n'));
    }

    // batch-lane resolves the batch worker's pool group from the repo's own
    // files; the planner fixture binds them once per temp root.
    function seedBatchWorker(): void {
      const poolPath = join(project.root, '.claude/skills/_shared/constants/batch-slot-pool.json');
      if (existsSync(poolPath)) return;
      writeJson(poolPath, {
        session_max_claims: 5,
        groups: [
          { name: 'opus', model: 'claude-opus-5-5', effort: 'medium', members: ['meta-batch-slot-1'], capacity: 5 },
          { name: 'sonnet', model: 'claude-sonnet-5-5', effort: 'high', members: ['meta-batch-slot-6'], capacity: 5 }
        ]
      });
      const skillPath = join(project.root, '.claude/skills/write-satellite-batch/SKILL.md');
      mkdirSync(dirname(skillPath), { recursive: true });
      writeFileSync(skillPath,
        '---\nname: write-satellite-batch\ndescription: "Fixture batch worker"\ncontext: fork\nmodel: claude-sonnet-5-5\neffort: high\nargument-kind: handoff\noutput-type: log\n---\n\n# write-satellite-batch\n');
    }

    async function runPrep(): Promise<{ code: number; stdout: string; stderr: string }> {
      seedBatchWorker();
      const run = await runMain(prepareBriefsMain, [networkId], { repoRoot: project.root, specRoot });
      return run;
    }

    function roundHandoffPaths(): string[] {
      const handoffsRoot = join(controlRoot, 'content-handoffs');
      if (!existsSync(handoffsRoot)) return [];
      const rounds = readdirSync(handoffsRoot, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && /^round-\d+$/.test(entry.name))
        .map((entry) => Number(entry.name.slice(6)))
        .sort((a, b) => a - b);
      if (rounds.length === 0) return [];
      const latest = join(handoffsRoot, 'round-' + rounds[rounds.length - 1]);
      return readdirSync(latest).filter((name) => name.endsWith('.json')).map((name) => join(latest, name));
    }

    function emittedUnitIds(): string[] {
      const ids: string[] = [];
      for (const file of roundHandoffPaths()) {
        const handoff = JSON.parse(readFileSync(file, 'utf8')) as { work?: { items?: { unit_id?: string }[] } };
        for (const item of handoff.work?.items ?? []) {
          if (typeof item.unit_id === 'string') ids.push(item.unit_id);
        }
      }
      return ids.sort();
    }

    // Completions through the real outcome pipeline: a seeded handoff + DONE
    // log run through evaluateAttempt records real artifact/input revisions.
    function recordOutcomes(units: SeedUnit[]): void {
      const requestManifest = join(artifactRoot, '_content-manifest.yaml');
      const handoff = join(controlRoot, 'seeded-handoff.json');
      writeJson(handoff, {
        $schema: 'handoff-v1',
        id: 'seeded-attempt',
        mode: 'blueprint',
        skill: 'write-satellite-batch',
        blueprint: 'satellite-network-v2',
        phase: 'content-writing',
        inputs: { manifest_path: requestManifest },
        outputs: { log_path: requestManifest + '.seeded.md' },
        work: {
          batchId: 'b1',
          parallel_max: 5,
          items: units.map((u) => ({ unit_id: u.unit_id, ...(u.path === undefined ? {} : { path: u.path }) })),
        },
      });
      const log = requestManifest + '.seeded.md';
      writeFileSync(log, '---\n' + [
        'skill: write-satellite-batch',
        'result: DONE',
        'coverage: complete',
        'units:',
        ...units.flatMap((u) => [
          '  - unit_id: ' + u.unit_id,
          '    result: done',
          '    outputs: [' + (u.path === undefined ? '' : JSON.stringify(u.path)) + ']',
          '    findings: []',
        ]),
      ].join('\n') + '\n---\n\n# seeded\n');
      const prevSpec = process.env.TAMDOMA_TEST_SPEC_ROOT;
      try {
        process.env.TAMDOMA_TEST_SPEC_ROOT = specRoot;
        resetRepoRootCache();
        setRepoRootOverride(project.root);
        const outcomes = evaluateAttempt(handoff, log);
        if (!outcomes.every((o) => o.disposition === 'complete')) {
          throw new Error('seeded outcomes must all complete, got ' + JSON.stringify(outcomes));
        }
      } finally {
        if (prevSpec === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
        else process.env.TAMDOMA_TEST_SPEC_ROOT = prevSpec;
        resetRepoRootCache();
      }
    }

    // One prep run plus a full page-file + completion seeding pass marks
    // every sitemap page of the listed sites finished.
    async function finishAllPages(siteIds: string[]): Promise<void> {
      const prep = await runPrep();
      expect(prep.code, 'prep writes briefs and a request, got ' + prep.stderr).toBe(0);
      const units: SeedUnit[] = [];
      for (const siteId of siteIds) {
        for (const page of sitemapPages(siteId)) {
          pageFileFor(siteId, page);
          // The page unit's own evidence decides its completion: seed a
          // stamped, schema-valid file beside the page before the evaluator
          // records the unit (#800's contract).
          const pageBody = parseMarkdownDocument(readFileSync(join(artifactRoot, siteId, '04-content', 'pages', page.slug + '.md'), 'utf8')).body;
          const bodySha = sha256(pageBody);
          writeJson(join(artifactRoot, siteId, '04-content', 'evidence', page.slug + '.json'), {
            _schema_version: '1.0.0',
            slug: page.slug,
            meta_description: 'Description for ' + page.slug,
            anchor_judgments_body_sha256: bodySha,
            anchor_judgments: [],
            claim_bindings: [],
            applied_ideas: [],
            session_id: 'session-1',
            tool_use_id: 'toolu-1',
            generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu-1', body_sha256: bodySha }
          });
          units.push({
            unit_id: siteId + '/' + page.slug,
            path: '/seo/satellite-network/' + networkId + '/' + siteId + '/04-content/pages/' + page.slug + '.md'
          });
        }
      }
      recordOutcomes(units);
    }

    function previewRedo(report: string, siteId: string): { emit: string[]; del: string[] } {
      const emit: string[] = [];
      const del: string[] = [];
      for (const line of report.split('\n')) {
        const trimmed = line.trim();
        if (trimmed.startsWith('emit ')) emit.push(trimmed.slice(5));
        else if (trimmed.startsWith('delete ')) del.push(trimmed.slice(7));
      }
      return {
        emit: emit.filter((path) => path.startsWith(siteId + '/')).sort(),
        del: del.filter((path) => path.startsWith(siteId + '/')).sort()
      };
    }

    function rewriteRecord(record: PageRecord, slug: string, title: string): void {
      const poolPath = join(poolsDir, 'page-records.json');
      const pool = JSON.parse(readFileSync(poolPath, 'utf8')) as { records: PageRecord[] };
      const entry = pool.records.find((candidate) => candidate.slug === record.slug)!;
      entry.slug = slug;
      entry.title = title;
      writeJson(poolPath, pool);
    }

    test('walk c3: after a title replan, content prep lists the changed page as unfinished and only pages whose recorded input moved', async () => {
      const configPath = await setupForecastNetwork();
      await finishAllPages(['site-1', 'site-2']);
      const before = await runPrep();
      expect(before.stdout, 'a finished network emits nothing, got ' + before.stdout + before.stderr).toContain('NO_UNITS');
      const briefHash = (siteId: string): Map<string, string> => {
        const dir = join(artifactRoot, siteId, '04-content', 'briefs');
        const map = new Map<string, string>();
        if (!existsSync(dir)) return map;
        for (const name of readdirSync(dir)) {
          if (name.endsWith('.json')) map.set(name.slice(0, -5), sha256(readFileSync(join(dir, name))));
        }
        return map;
      };
      const briefsBefore = briefHash('site-1');

      const sitemap = sitemapPages('site-1');
      const pool = JSON.parse(readFileSync(join(poolsDir, 'page-records.json'), 'utf8')) as { records: PageRecord[] };
      const record = pool.records.find((entry) => sitemap.some((page) => page.slug === entry.slug && page.page_kind !== 'home'))!;
      record.title = 'Retitled Walk Page ' + record.slug;
      writeJson(join(poolsDir, 'page-records.json'), pool);
      await writeOwnership(configPath);
      await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW_RERUN);
      const report = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
      const redo = previewRedo(report, 'site-1');
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });

      const prep = await runPrep();
      expect(prep.code, 'prep emits after the replan, got ' + prep.stderr).toBe(0);
      const emitted = emittedUnitIds().filter((id) => id.startsWith('site-1/'));
      expect(emitted, 'the retitled page emits').toContain('site-1/' + record.slug);
      // The finished check's own rule, verified independently: a unit stays
      // finished iff its brief file is byte-identical (plus its page file,
      // which the replan never touches).
      const briefsAfter = briefHash('site-1');
      const expectedSlugs = [...briefsAfter.entries()]
        .filter(([slug, hash]) => briefsBefore.get(slug) !== hash)
        .map(([slug]) => slug)
        .sort();
      expect(emitted.map((id) => id.split('/')[1]).sort(), 'the emitted set is exactly the briefs whose recorded input moved').toEqual(expectedSlugs);
      const previewedSlugs = redo.emit.map((path) => path.replace(/^site-1\/04-content\/pages\//, '').replace(/\.md$/, '')).sort();
      expect(emitted.map((id) => id.split('/')[1]).sort(), 'the emit list equals the preview').toEqual(previewedSlugs);
      expect(redo.del, 'a title change deletes nothing').toEqual([]);
    }, { timeout: 300000 });

    test('walk c4: an added and a dropped page emit the added unit, delete the dropped files and re-emit the preview count', async () => {
      const configPath = await setupForecastNetwork();
      await finishAllPages(['site-1', 'site-2']);

      const sitemap = sitemapPages('site-1');
      const pool = JSON.parse(readFileSync(join(poolsDir, 'page-records.json'), 'utf8')) as { records: PageRecord[] };
      const record = pool.records.find((entry) => sitemap.some((page) => page.slug === entry.slug))!;
      const droppedSlug = record.slug;
      rewriteRecord(record, 'walk-added-page', 'Walk Added Page');
      await writeOwnership(configPath);
      await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW_RERUN);
      const report = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
      const redo = previewRedo(report, 'site-1');
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });

      const prep = await runPrep();
      expect(prep.code, 'prep emits after the replan, got ' + prep.stderr).toBe(0);
      const emitted = emittedUnitIds().filter((id) => id.startsWith('site-1/'));
      expect(emitted, 'the added page emits').toContain('site-1/walk-added-page');
      expect(emitted, 'the dropped page emits nothing').not.toContain('site-1/' + droppedSlug);
      expect(emitted.length, 'the emitted unit count equals the preview emit count').toBe(redo.emit.length);
      for (const rel of redo.del) {
        expect(existsSync(join(artifactRoot, rel)), 'the dropped file is deleted: ' + rel).toBe(false);
      }
      const reemitted = emitted.filter((id) => id !== 'site-1/walk-added-page');
      console.log('walk c4: re-emitted finished pages = ' + reemitted.length + ' (preview said ' + redo.emit.length + ' units)');
    }, { timeout: 300000 });

    test('walk c5: after the early-record drop, content prep emits no idea unit and no saved choice reaches a later step', async () => {
      const configPath = await setupForecastNetwork();
      const { cycleId, ideaIds } = await seedEarlyRecords(configPath, { viaFinalize: true });
      // A surviving dilutor-choice brief file whose cycle is about to drop.
      const staleBrief = join(artifactRoot, 'site-1', '04-content', 'briefs', 'dilutor-choice-' + ideaIds[0] + '.json');
      mkdirSync(dirname(staleBrief), { recursive: true });
      writeJson(staleBrief, { note: 'leftover from a dropped cycle' });
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });

      const ledger = readLedger();
      expect(ledger.update_cycles, 'the replan drops every cycle').toEqual([]);
      expect(existsSync(join(artifactRoot, 'site-1', '04-content', 'update-choices')), 'the choice dir is deleted').toBe(false);

      const prep = await runPrep();
      expect(prep.code, 'prep emits after the replan, got ' + prep.stderr).toBe(0);
      const emitted = emittedUnitIds();
      for (const id of emitted) {
        expect(id.includes('dilutor'), 'no idea unit for ' + id).toBe(false);
        expect(ideaIds.some((ideaId) => id.includes(ideaId)), 'no unit for dropped idea ' + id).toBe(false);
      }
      // A leftover dilutor-choice brief may survive pruning but is never
      // read: no emitted unit or keep-set slug names it.
      if (existsSync(staleBrief)) {
        expect(emitted.some((id) => id.includes('dilutor-choice')), 'the leftover brief emits no unit').toBe(false);
      }

      // The later step that applied saved choices under a cycle is
      // finalize; whatever its exit (evidence checks are unrelated), no
      // dropped record may come back through it.
      await runMain(finalizeMain, [networkId], { repoRoot: project.root, specRoot });
      const after = readLedger();
      expect(after.update_cycles, 'finalize revives no cycle').toEqual([]);
      const serialized = JSON.stringify(after);
      for (const ideaId of ideaIds) {
        expect(serialized.includes(ideaId), 'no outcome applied for dropped idea ' + ideaId).toBe(false);
      }
    }, { timeout: 300000 });

    test('walk c6: a saved design is not admitted for a site whose name or page list moved, and the preview names it', async () => {
      const configPath = await setupForecastNetwork();
      const packageDir = (siteId: string): string => join(artifactRoot, siteId, '05-design-system', 'site-design');
      const planInputsFor = (siteId: string): { site_name: string | null; page_paths: string[] } => ({
        site_name: loadPersona(join(artifactRoot, siteId, '01-persona', 'persona.json')).business_name ?? null,
        page_paths: sitemapPages(siteId).map((page) => page.url_path).sort()
      });
      for (const siteId of ['site-1', 'site-2']) {
        const dir = packageDir(siteId);
        writeJson(join(artifactRoot, siteId, '06-images', 'photos.json'), {
          _schema_version: '1.0.0', entries: [], _content_hashes: {},
        });
        mkdirSync(join(dir, 'templates'), { recursive: true });
        writeJson(join(dir, 'manifest.json'), {
          manifest_version: 2,
          cycle: 1,
          revision: 1,
          repairs_used: 0,
          templates: { home: 'templates/home.html' }
        });
        writeFileSync(join(dir, 'templates', 'home.html'), '<main>{{page.title}}{{{display.lines}}}{{{body}}}</main>');
        writeJson(join(dir, 'plan-inputs.json'), { _schema_version: '1.0.0', ...planInputsFor(siteId) });
        writeJson(join(artifactRoot, siteId, '04-content', 'home-display.json'), {
          schema_version: 1,
          headline: { text: siteId + ' headline', claims: [] },
          lines: [{ text: siteId + ' line', claims: [] }]
        });
      }

      const sitemap = sitemapPages('site-1');
      const pool = JSON.parse(readFileSync(join(poolsDir, 'page-records.json'), 'utf8')) as { records: PageRecord[] };
      const record = pool.records.find((entry) => sitemap.some((page) => page.slug === entry.slug))!;
      rewriteRecord(record, 'walk-moved-page', 'Walk Moved Page');
      await writeOwnership(configPath);
      await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW_RERUN);
      const report = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
      const designLine = report.split('\n').find((line) => line.includes('homepage design redo:')) ?? '';
      expect(designLine, 'the preview names the moved site\n' + report).toContain('site-1');
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });

      // design-prep emits site units only under a valid directions file
      // (emitPlanOnly otherwise); seed the post-replan kind sets.
      const directions = ['site-1', 'site-2'].map((siteId, index) => {
        const kinds = [...new Set(sitemapPages(siteId).map((page) => page.page_kind))];
        return {
          site_id: siteId,
          direction: 'direction-' + index,
          kinds: Object.fromEntries(kinds.map((kind) => [kind, kind + '-idea-' + index])),
          arrangements: Object.fromEntries(kinds.map((kind, kindIndex) => [kind, ['one-column', 'two-column'][(index + kindIndex) % 2]])),
          lockup: 'integrated',
          pinning: 'sticky'
        };
      });
      writeJson(join(artifactRoot, '00-network', 'homepage-directions.json'), directions);

      const SCRIPT = join(import.meta.dir, '..', '..', 'design-satellite-homepage', 'scripts', 'design-prep.ts');
      const result = spawnSync(process.execPath, [SCRIPT, networkId], {
        encoding: 'utf8',
        timeout: 60000,
        env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: specRoot }
      });
      expect(result.status, 'design-prep runs: ' + result.stderr + result.stdout).toBe(0);
      const handoffsDir = join(artifactRoot, '00-network', 'homepage-design-handoffs');
      const emitted = existsSync(handoffsDir) ? readdirSync(handoffsDir).filter((name) => name.endsWith('.json')) : [];
      expect(emitted, 'the moved site gets a design unit').toContain('site-1.json');
      expect(emitted, 'the unchanged site stays finished').not.toContain('site-2.json');
    }, { timeout: 300000 });

    test('replan F1: preview and design prep skip a completed operator redesign after an unchanged replan', async () => {
      const configPath: string = await setupForecastNetwork();
      for (const site of twoCityConfig.sites) {
        writeJson(join(artifactRoot, site.site_id, '06-images', 'photos.json'), {
          _schema_version: '1.0.0', entries: [], _content_hashes: {},
        });
      }
      const siteId: string = 'site-2';
      const root: string = join(artifactRoot, siteId);
      const packageDir: string = join(root, '05-design-system', 'site-design');
      const manifest: { manifest_version: number; cycle: number; revision: number; repairs_used: number; templates: { home: string } } = {
        manifest_version: 2,
        cycle: 1,
        revision: 1,
        repairs_used: 0,
        templates: { home: 'templates/home.html' }
      };
      writeJson(join(packageDir, 'manifest.json'), manifest);
      writeJson(join(packageDir, 'plan-inputs.json'), {
        _schema_version: '1.0.0',
        site_name: loadPersona(join(root, '01-persona', 'persona.json')).business_name,
        page_paths: sitemapPages(siteId).map((page) => page.url_path).sort()
      });
      writeJson(join(root, '04-content', 'home-display.json'), {
        schema_version: 1,
        headline: { text: 'Fixture headline', claims: [] },
        lines: [{ text: 'Fixture line', claims: [] }]
      });
      writeJson(join(artifactRoot, '00-network', 'homepage-directions.json'), ['site-1', siteId].map((id: string, index: number) => {
        const kinds: string[] = [...new Set(sitemapPages(id).map((page) => page.page_kind))];
        return {
          site_id: id,
          direction: 'direction-' + index,
          kinds: Object.fromEntries(kinds.map((kind: string) => [kind, kind + '-idea-' + index])),
          arrangements: Object.fromEntries(kinds.map((kind: string, kindIndex: number) => [kind, ['one-column', 'two-column'][(index + kindIndex) % 2]])),
          lockup: 'integrated',
          pinning: 'sticky'
        };
      }));
      const requestPath: string = join(artifactRoot, '00-network', 'homepage-design-request.json');
      writeJson(requestPath, { operator_named_sites: [siteId], operator_reasons: { [siteId]: 'operator reason for ' + siteId } });
      const pending: string = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
      expect(pending).toContain('homepage design redo: site-2 (operator request)');

      const script: string = join(import.meta.dir, '..', '..', 'design-satellite-homepage', 'scripts', 'design-prep.ts');
      const prep = (): ReturnType<typeof spawnSync> => spawnSync(process.execPath, [script, networkId], {
        encoding: 'utf8',
        timeout: 60000,
        env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: specRoot }
      });
      const first: ReturnType<typeof spawnSync> = prep();
      expect(first.status, String(first.stderr) + String(first.stdout)).toBe(0);
      const consumed: { consumed_at: string; design_revisions: Record<string, number> } = JSON.parse(readFileSync(requestPath, 'utf8'));
      expect(consumed.consumed_at.length).toBeGreaterThan(0);
      expect(consumed.design_revisions[siteId]).toBe(2);
      writeJson(join(packageDir, 'manifest.json'), { ...manifest, revision: consumed.design_revisions[siteId] });

      const report: string = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
      const second: ReturnType<typeof spawnSync> = prep();
      expect(second.status, String(second.stderr) + String(second.stdout)).toBe(0);
      const emitted: string[] = readdirSync(join(artifactRoot, '00-network', 'homepage-design-handoffs'));
      expect(emitted).not.toContain('site-2.json');
      expect(report).not.toContain('homepage design redo: site-2');
    }, { timeout: 300000 });

    test('walk c7: a pre-replan build is refused naming the changed input, and a no-change replan keeps it valid', async () => {
      const configPath = await setupForecastNetwork();
      const siteRoot = join(artifactRoot, 'site-1');
      const distDir = join(siteRoot, '07-build', 'dist');
      mkdirSync(join(distDir, 'assets'), { recursive: true });
      writeFileSync(join(distDir, 'index.html'), '<html>built</html>');
      const siteUrl = 'https://' + (readLedger().sites.find((site) => site.site_id === 'site-1')?.domain?.name ?? 'site-1.example');
      const record = {
        _schema_version: '1.0.0' as const,
        site_id: 'site-1',
        renderer_version: '1.20.0',
        site_url: siteUrl,
        dist_tree_hash: await treeHash(distDir, []),
        input_hashes: await currentBuildInputHashes(siteRoot),
      };
      await writeBuildRecord(siteRoot, record);
      const recordedHash = record.dist_tree_hash;
      await expect(assertRendererBuildFresh(siteRoot, recordedHash, siteUrl)).resolves.toBe(recordedHash);

      const sitemap = sitemapPages('site-1');
      const pool = JSON.parse(readFileSync(join(poolsDir, 'page-records.json'), 'utf8')) as { records: PageRecord[] };
      const target = pool.records.find((entry) => sitemap.some((page) => page.slug === entry.slug))!;
      rewriteRecord(target, 'walk-build-page', 'Walk Build Page');
      await writeOwnership(configPath);
      await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW_RERUN);
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });

      const stale = await assertRendererBuildFresh(siteRoot, recordedHash, siteUrl).then(
        () => 'accepted',
        (error: Error) => error.message
      );
      expect(stale, 'the build predates a changed hashed input').toContain('STALE_BUILD_DETECTED');
      expect(stale, 'the refusal names the changed input').toContain('sitemap');

      // Second arm: a replan that changes nothing leaves the build accepted.
      await setupForecastNetwork();
      const siteRoot2 = join(artifactRoot, 'site-1');
      const distDir2 = join(siteRoot2, '07-build', 'dist');
      mkdirSync(join(distDir2, 'assets'), { recursive: true });
      writeFileSync(join(distDir2, 'index.html'), '<html>built</html>');
      const siteUrl2 = 'https://' + (readLedger().sites.find((site) => site.site_id === 'site-1')?.domain?.name ?? 'site-1.example');
      const record2 = {
        _schema_version: '1.0.0' as const,
        site_id: 'site-1',
        renderer_version: '1.20.0',
        site_url: siteUrl2,
        dist_tree_hash: await treeHash(distDir2, []),
        input_hashes: await currentBuildInputHashes(siteRoot2),
      };
      await writeBuildRecord(siteRoot2, record2);
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
      await expect(assertRendererBuildFresh(siteRoot2, record2.dist_tree_hash, siteUrl2)).resolves.toBe(record2.dist_tree_hash);
    }, { timeout: 300000 });

    // predeploy-topic-stock-refresh criterion 4: the fitted replan (themed
    // stock appended by prospective research, a hand-written judgment frozen
    // by the owned build, fit and facts judged again under --pages plan) is
    // the input; the existing forecast, content prep and build freshness
    // steps redo only what it changed.
    test('stock c4: after a fitted stock replan, forecast, content prep and build freshness redo changed pages and keep unchanged ones', async () => {
      const configPath = await setupForecastNetwork();
      await finishAllPages(['site-1', 'site-2']);
      const net00 = join(artifactRoot, '00-network');
      // build-pools reads the ledger beside the config: run it on the
      // control-root copy of the same config bytes.
      const researchConfig = join(controlRoot, 'satellite-network-config.json');
      copyFileSync(configPath, researchConfig);

      const builds = new Map<string, { hash: string; url: string; inputs: Record<string, string> }>();
      for (const siteId of ['site-1', 'site-2']) {
        const siteRoot = join(artifactRoot, siteId);
        const distDir = join(siteRoot, '07-build', 'dist');
        mkdirSync(join(distDir, 'assets'), { recursive: true });
        writeFileSync(join(distDir, 'index.html'), '<html>built ' + siteId + '</html>');
        const url = 'https://' + (readLedger().sites.find((site) => site.site_id === siteId)?.domain?.name ?? siteId + '.example');
        const inputs = await currentBuildInputHashes(siteRoot);
        const hash = await treeHash(distDir, []);
        await writeBuildRecord(siteRoot, { _schema_version: '1.0.0', site_id: siteId, renderer_version: '1.20.0', site_url: url, dist_tree_hash: hash, input_hashes: inputs });
        builds.set(siteId, { hash, url, inputs: inputs as unknown as Record<string, string> });
      }
      const briefHashes = (siteId: string): Map<string, string> => {
        const dir = join(artifactRoot, siteId, '04-content', 'briefs');
        const map = new Map<string, string>();
        if (!existsSync(dir)) return map;
        for (const name of readdirSync(dir)) if (name.endsWith('.json')) map.set(name.slice(0, -5), sha256(readFileSync(join(dir, name))));
        return map;
      };
      const briefsBefore = new Map(['site-1', 'site-2'].map((siteId) => [siteId, briefHashes(siteId)]));

      // Hand-written themed additions: one new topic hub group sized like
      // the fixture's groups, route key copied from the frozen hub.
      const frozen = JSON.parse(readFileSync(join(poolsDir, 'page-records.json'), 'utf8')) as { records: PageRecord[] };
      const hub = frozen.records.find((entry) => entry.page_kind === 'topic_hub')!;
      const childrenPerGroup = frozen.records.filter((entry) => entry.page_kind === 'article' && entry.group === hub.group).length;
      const source = { source_url: 'https://stock.example.com/themed-hvac-research', observed_at: '2026-11-13' };
      const words = ['ductless', 'zoning', 'airflow', 'humidity', 'filters', 'registers', 'returns', 'dampers', 'insulation', 'sealing'];
      const additions = [
        { subject: 'ductless mini split upkeep', title: 'Ductless Mini Split Upkeep', slug: 'ductless-mini-split-upkeep-hub', group: 'Ductless Systems', page_kind: 'topic_hub', route_key: hub.route_key, ...source },
        ...Array.from({ length: childrenPerGroup }, (_v, index) => ({
          subject: 'ductless ' + words[index] + ' care',
          title: 'Ductless ' + words[index][0].toUpperCase() + words[index].slice(1) + ' Care',
          slug: 'ductless-' + words[index] + '-care',
          group: 'Ductless Systems',
          page_kind: 'article',
          route_key: frozen.records.find((entry) => entry.page_kind === 'article')!.route_key,
          ...source
        }))
      ];
      const observationsPath = join(net00, 'stock-observations.json');
      writeJson(observationsPath, { network_id: networkId, name_topics: [], slug_pools: [], qa_questions: [], qa_topics: [], neighborhoods: [], qa_geo_scopes: [], page_records: additions, citations: [] });
      const build = async (extra: string[]): Promise<{ code: number; stdout: string; stderr: string }> => {
        let stdout = '';
        let stderr = '';
        const code = await buildPoolsMain(['--network-config', researchConfig, '--observations', observationsPath, '--output-dir', net00, '--pages', 'plan', ...extra], (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
        return { code, stdout, stderr };
      };
      const plain = await build([]);
      expect(plain.code, 'the plain prospective build passes: ' + plain.stderr).toBe(0);
      // The binding is the last output: pretty-printed JSON after the label.
      const bindingAt = plain.stdout.indexOf('ownership binding: ');
      expect(bindingAt, 'the plain prospective build prints the binding: ' + plain.stdout).toBeGreaterThanOrEqual(0);

      // The themed judgment: the frozen rows, the new group to site-1, and
      // site-1's first drawn hub left unowned so the replan moves pages.
      const ownership = JSON.parse(readFileSync(join(poolsDir, 'topic-ownership.json'), 'utf8')) as { sites: TopicOwnershipRow[] };
      const droppedHub = (loadSitemap(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json')).pages as Array<{ page_kind: string; record_id?: string }>)
        .find((page) => page.page_kind === 'topic_hub')?.record_id as string;
      expect(droppedHub, 'site-1 drew a topic hub').toBeDefined();
      const rows = ownership.sites.map((row) => (row.site_id === 'site-1'
        ? { ...row, record_ids: [...row.record_ids.filter((id) => id !== droppedHub), ...additions.map((entry) => entry.slug)] }
        : row));
      const judgmentsPath = join(net00, 'topic-ownership-judgments.json');
      writeJson(judgmentsPath, { _schema_version: '1.0.0', binding: JSON.parse(plain.stdout.slice(bindingAt + 'ownership binding: '.length)), sites: rows });
      const owned = await build(['--ownership', judgmentsPath]);
      expect(owned.code, 'the owned prospective build passes: ' + owned.stderr + owned.stdout).toBe(0);
      await writeAllEligible(configPath, net00, ledgerPath, NOW_RERUN);

      const report = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN, preview: true });
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
      expect(sitemapPages('site-1').some((page) => (page as { record_id?: string }).record_id === droppedHub), 'the unowned hub leaves site-1').toBe(false);

      const prep = await runPrep();
      expect(prep.code, 'prep emits after the fitted replan, got ' + prep.stderr).toBe(0);
      const emitted = emittedUnitIds();
      for (const siteId of ['site-1', 'site-2']) {
        const after = briefHashes(siteId);
        const moved = [...after.entries()].filter(([slug, hash]) => briefsBefore.get(siteId)!.get(slug) !== hash).map(([slug]) => slug).sort();
        const siteEmitted = emitted.filter((id) => id.startsWith(siteId + '/')).map((id) => id.split('/')[1]).sort();
        expect(moved.filter((slug) => !siteEmitted.includes(slug)), siteId + ': every page whose brief moved emits').toEqual([]);
        const redo = previewRedo(report, siteId);
        expect(siteEmitted, siteId + ': the emit list equals the forecast').toEqual(redo.emit.map((path) => path.replace(new RegExp('^' + siteId + '/04-content/pages/'), '').replace(/\.md$/, '')).sort());
        for (const rel of redo.del) expect(existsSync(join(artifactRoot, rel)), 'the dropped file is deleted: ' + rel).toBe(false);
        // The finished check keys outcomes by the network-wide request id
        // (requestIdFor hashes every unit), so an added or dropped page
        // re-emits finished pages too; walk c4 records the same count.
        console.log('stock c4: ' + siteId + ' re-emitted finished pages = ' + (siteEmitted.length - moved.length) + ' (preview said ' + redo.emit.length + ' units)');
      }
      expect(emitted.filter((id) => id.startsWith('site-1/')).length, 'the fitted replan redoes site-1 pages').toBeGreaterThan(0);

      const freshness = async (siteId: string): Promise<string> => assertRendererBuildFresh(join(artifactRoot, siteId), builds.get(siteId)!.hash, builds.get(siteId)!.url).then(() => 'accepted', (error: Error) => error.message);
      const site1 = await freshness('site-1');
      expect(site1, 'site-1\'s pre-replan build is refused').toContain('STALE_BUILD_DETECTED');
      expect(site1, 'the refusal names the changed sitemap').toContain('sitemap');
      // site-2 draws no topic record: its hashed build inputs stay put and
      // its earlier build stays accepted.
      expect(await currentBuildInputHashes(join(artifactRoot, 'site-2')), 'site-2 build inputs unchanged by the fitted replan').toEqual(builds.get('site-2')!.inputs as never);
      expect(await freshness('site-2'), 'site-2\'s earlier build stays accepted').toBe('accepted');
    }, { timeout: 300000 });
  });
});
