// dilutor-fit.test.ts: leaf dilutor-fit done-criteria on a sandboxed plumbing
// fixture network. Staging copies the fixture's control config plus recorded
// 00-network inputs into a temp project root, runs the real build-pools,
// init and fit freeze path, then plans with the real runPlan.
//
// Proves: fitted allocation draws only eligible URLs with reuse across pages
// and no repeats within a page (criterion 1); a shortage halts naming page,
// subject, need and candidates (2); a missing or binding-stale artifact halts
// naming the axis (3); an update preserves drawn-page dilutors except
// recorded swaps on fitted and legacy networks (5); pools frozen with
// eligibility absent never pass as fitted (6, loader half).

import { afterAll, expect, test } from 'bun:test';
import { cpSync, existsSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { networkArtifactRoot, networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { updateNetworkLedger, type NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { closeCycleSite, openUpdateCycle, type CycleIdea, type CycleSite } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { currentSnapshot, publishSnapshot } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { deployedEntryPlacement, republishSite } from '../../admin-satellite-republish/scripts/republish';
import { loadSwapContext, recordSwapIdeas } from '../../write-satellite-content/scripts/dilutor-opener';
import { main as buildPoolsMain } from '../../arch-discover-providers/scripts/build-pools';
import { buildProviders } from '../../arch-discover-providers/scripts/build-providers';
import {
  previewFitInput,
  writeEligibility,
  type FitJudgments
} from '../../arch-discover-providers/test/fit-helpers';
import { writeBoundOwnership } from '../../arch-discover-providers/test/ownership-helpers';
import { loadDilutorEligibility } from '../scripts/dilutor-contract';
import { runInit, siteSeed, type InitDeps } from '../scripts/init';
import { memoryHostingLedger } from '../../_shared/libraries/hosting-ledger/index';
import { allocateDilutors, digestMod, hashOrder } from '../scripts/link-allocator';
import { runPlan } from '../scripts/network-plan';
import { previewSiteDraws, readPlanCitations } from '../../_shared/scripts/site-draws';
import { planFirstBuild, type ReplayCtx } from '../../../workflow/scripts/run-satellite-update-replay';
import { seedDrawnAboutTitles } from '../../arch-discover-providers/test/about-titles-helpers';

const NETWORK_ID = 'dilutor-fit-2026-q1';
const NOW = '2026-10-18T00:00:00.000Z';
const NOW_UPDATE = '2026-10-19T00:00:00.000Z';
const FIXTURE_ROOT = join(import.meta.dir, '../../../workspaces/seo/satellite-network/test/fixture-network');

const project = createTempProjectRoot('dilutor-fit-');
resetRepoRootCache();
const controlRoot = networkControlRoot(NETWORK_ID);
const artifactRoot = networkArtifactRoot(NETWORK_ID);
const configPath = join(controlRoot, 'satellite-network-config.json');
const ledgerPath = join(controlRoot, 'ledger.json');
const net00 = join(artifactRoot, '00-network');
const eligibilityPath = join(net00, 'dilutor-eligibility.json');

let stageCalls = 0;
function stage(): void {
  stageCalls += 1;
  process.env.CLAUDE_PROJECT_DIR = project.root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = join(project.root, '.spec');
  resetRepoRootCache();
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  cpSync(join(FIXTURE_ROOT, 'control'), controlRoot, { recursive: true });
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as { network_id: string };
  config.network_id = NETWORK_ID;
  writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
  for (const rel of ['provider-observations.json', 'pool-observations.json', 'operator-ranking.json']) {
    cpSync(join(FIXTURE_ROOT, '00-network', rel), join(net00, rel));
  }
}

function rebindNetworkId(path: string): void {
  const doc = JSON.parse(readFileSync(path, 'utf8')) as { network_id?: string };
  doc.network_id = NETWORK_ID;
  writeFileSync(path, JSON.stringify(doc, null, 2) + '\n');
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

async function buildInputs(): Promise<void> {
  rebindNetworkId(join(net00, 'pool-observations.json'));
  rebindNetworkId(join(net00, 'provider-observations.json'));
  const providers = buildProviders(
    JSON.parse(readFileSync(join(net00, 'provider-observations.json'), 'utf8')),
    JSON.parse(readFileSync(configPath, 'utf8')),
    { minProviders: 8, operatorRanking: JSON.parse(readFileSync(join(net00, 'operator-ranking.json'), 'utf8')) }
  );
  writeFileSync(join(net00, 'providers.json'), stableJsonForHash(providers as never), 'utf8');
  let stderr = '';
  const code = await buildPoolsMain(
    ['--network-config', configPath, '--observations', join(net00, 'pool-observations.json'), '--output-dir', net00],
    () => undefined,
    (chunk) => { stderr += chunk; }
  );
  expect(code, 'build-pools exit ' + code + ': ' + stderr).toBe(0);
}

function citations(): ReturnType<typeof readPlanCitations> {
  return readPlanCitations(join(net00, 'citations.json'));
}

async function allEligibleJudgments(): Promise<FitJudgments> {
  const input = await previewFitInput(configPath, net00);
  const urls = input.citations.map((citation) => citation.url);
  return { pages: input.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, eligible: urls })) };
}

async function seedFitted(judgments?: FitJudgments): Promise<void> {
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  await seedDrawnAboutTitles(configPath, net00);
  await writeEligibility(configPath, net00, ledgerPath, judgments ?? await allEligibleJudgments(), NOW);
}

interface DilutorsDoc {
  pages: Array<{ slug: string; dilutors: Array<{ url: string }> }>;
}

function siteDilutors(siteId: string): DilutorsDoc {
  return JSON.parse(readFileSync(join(artifactRoot, siteId, '04-content', 'dilutors.json'), 'utf8')) as DilutorsDoc;
}

function siteSitemapSlugs(siteId: string): string[] {
  const sitemap = JSON.parse(readFileSync(join(artifactRoot, siteId, '03-ia', 'sitemap.json'), 'utf8')) as { pages: Array<{ slug: string }> };
  return sitemap.pages.map((page) => page.slug);
}

function eligibleMap(): Map<string, Set<string>> {
  const file = loadDilutorEligibility(eligibilityPath);
  return new Map(file.pages.map((page) => [page.site_id + '/' + page.slug, new Set(page.eligible)]));
}

async function planError(now = NOW): Promise<Error> {
  try {
    await runPlan({ config: configPath, controlRoot, artifactRoot, now });
  } catch (error) {
    return error as Error;
  }
  return new Error('plan completed');
}

test('criterion 1: fitted allocation draws only eligible URLs, keeps the configured count and per-page uniqueness, and reuses URLs across pages', async () => {
  stage();
  await buildInputs();
  await seedFitted();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const eligible = eligibleMap();
  const input = await previewFitInput(configPath, net00);
  const counts = new Map(input.pages.map((page) => [page.site_id + '/' + page.slug, page.count]));
  const urlUsers = new Map<string, number>();
  const urlSites = new Map<string, Set<string>>();
  for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
    const doc = siteDilutors(siteId);
    const slugs = siteSitemapSlugs(siteId);
    for (const page of doc.pages) {
      const key = siteId + '/' + page.slug;
      const set = eligible.get(key);
      expect(set, key + ' should appear in the eligibility artifact').not.toBeUndefined();
      expect(page.dilutors.length, key + ' should keep its configured count').toBe(counts.get(key));
      expect(new Set(page.dilutors.map((entry) => entry.url)).size, key + ' should hold no repeat URL').toBe(page.dilutors.length);
      for (const entry of page.dilutors) {
        expect(set!.has(entry.url), key + ' drew ineligible URL ' + entry.url).toBe(true);
        urlUsers.set(entry.url, (urlUsers.get(entry.url) ?? 0) + 1);
        if (!urlSites.has(entry.url)) urlSites.set(entry.url, new Set());
        urlSites.get(entry.url)!.add(siteId);
      }
    }
    expect(doc.pages.map((page) => page.slug), siteId + ' dilutor pages should cover the sitemap').toEqual(slugs);
  }
  const reused = [...urlUsers.values()].filter((count) => count > 1).length;
  expect(reused, 'at least one URL should serve several pages').toBeGreaterThan(0);
  const maxSites = (await import('../scripts/dilutor-contract')).DILUTOR_MAX_SITES_PER_URL;
  for (const [url, sites] of urlSites) {
    expect(sites.size, url + ' sits on more sites than the cap').toBeLessThanOrEqual(maxSites);
  }
});
// The '<= cap' leg is the binding assertion here: under the cap the
// all-eligible draw happens to land no URL on exactly 3 sites (site-3/4
// picks fan out enough that convergence stops at 2). Binding behavior is
// proven by the contract file's fresh-arm skip and fill cases instead.

test('criterion 2 (cap): a plan whose draws keep every URL under 3 sites writes the identical dilutor entries the uncapped draw produced', async () => {
  stage();
  await buildInputs();
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  await seedDrawnAboutTitles(configPath, net00);
  const input = await previewFitInput(configPath, net00);
  const urls = input.citations.map((citation) => citation.url);
  // Every URL is eligible on at most two sites, so the cap can never bind and
  // the filtered draw must equal today's unfiltered one.
  const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
  const perSite = new Map(siteIds.map((siteId) => [siteId, new Map<string, string[]>()]));
  for (const page of input.pages) {
    const index = siteIds.indexOf(page.site_id);
    perSite.get(page.site_id)!.set(
      page.slug,
      urls.filter((_, urlIndex) => urlIndex % siteIds.length === index || urlIndex % siteIds.length === (index + 1) % siteIds.length)
    );
  }
  const judgments: FitJudgments = {
    pages: input.pages.map((page) => ({
      site_id: page.site_id,
      slug: page.slug,
      eligible: perSite.get(page.site_id)!.get(page.slug)!
    }))
  };
  await writeEligibility(configPath, net00, ledgerPath, judgments, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const configRaw = JSON.parse(readFileSync(configPath, 'utf8')) as { dilutor_count_range: { min: number; max: number } };
  const netSeed = sha256(stableJsonForHash(configRaw as never));
  const counts = new Map(input.pages.map((page) => [page.site_id + '/' + page.slug, page.count]));
  for (const siteId of siteIds) {
    const seed = siteSeed(netSeed, siteId);
    const doc = siteDilutors(siteId);
    for (const page of doc.pages) {
      const expected = hashOrder(perSite.get(siteId)!.get(page.slug)!, '', seed).slice(0, counts.get(siteId + '/' + page.slug)!);
      expect(
        page.dilutors.map((entry) => entry.url),
        siteId + '/' + page.slug + ' should keep the uncapped draw'
      ).toEqual(expected);
    }
  }
});

test('criterion 3 (cap): a page whose eligible URLs all sit on 3 other sites refuses INSUFFICIENT_AUTHORITIES naming site, page, need, candidates and the at-cap URLs', async () => {
  stage();
  await buildInputs();
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  await seedDrawnAboutTitles(configPath, net00);
  const input = await previewFitInput(configPath, net00);
  const urls = input.citations.map((citation) => citation.url);
  const atCap = urls.slice(0, 2);
  const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
  const shortPage = input.pages.find((page) => page.site_id === 'site-4' && page.slug !== 'home')!;
  const configRaw = JSON.parse(readFileSync(configPath, 'utf8')) as { dilutor_count_range: { min: number; max: number } };
  const netSeed = sha256(stableJsonForHash(configRaw as never));
  // The cap counts drawn URLs, not eligible ones: each of sites 1-3 needs a
  // page that must draw both at-cap URLs. A page whose eligible set equals
  // its count draws all of them, so find one page per site whose seeded
  // count is the range max.
  const forced = new Map<string, string>();
  for (const siteId of ['site-1', 'site-2', 'site-3']) {
    const seed = siteSeed(netSeed, siteId);
    const maxPage = input.pages.find(
      (page) => page.site_id === siteId && digestMod(page.slug + '|' + seed, 3) + 2 === 4
    )!;
    expect(maxPage, siteId + ' needs a page drawing the range max').toBeDefined();
    forced.set(siteId, maxPage.slug);
  }
  const judgments: FitJudgments = {
    pages: input.pages.map((page) => {
      const index = siteIds.indexOf(page.site_id);
      const fillers = urls.slice(2).filter((_, urlIndex) => urlIndex % 4 === index || urlIndex % 4 === (index + 1) % 4);
      if (page.slug === shortPage.slug && page.site_id === 'site-4') {
        return { site_id: page.site_id, slug: page.slug, eligible: atCap };
      }
      if (forced.get(page.site_id) === page.slug) {
        return { site_id: page.site_id, slug: page.slug, eligible: [...atCap, ...fillers.slice(0, 2)] };
      }
      return { site_id: page.site_id, slug: page.slug, eligible: fillers };
    })
  };
  await writeEligibility(configPath, net00, ledgerPath, judgments, NOW);
  const error = await planError();
  expect(error.message.includes('INSUFFICIENT_AUTHORITIES'), 'the halt should be INSUFFICIENT_AUTHORITIES, got: ' + error.message).toBe(true);
  const details = (error as { details?: Record<string, unknown> }).details ?? {};
  expect(details.site_id, 'the details should name the site').toBe('site-4');
  expect(details.page, 'the details should name the page').toBe(shortPage.slug);
  expect(details.subject, 'the details should name the page subject').toBe(shortPage.subject ?? shortPage.display_title);
  expect(details.need, 'the details should carry the needed count').toBe(shortPage.count);
  expect(details.candidates, 'the details should carry the remaining candidate count').toBe(0);
  expect(new Set(details.at_cap as string[]), 'the details should name the skipped at-cap URLs').toEqual(new Set(atCap));
  expect(existsSync(join(artifactRoot, 'site-4', '04-content', 'dilutors.json')), 'no dilutors file should be written on the halt').toBe(false);
});

test('criterion 2: a page with fewer eligible URLs than its count halts naming page, subject, need and candidates, taking nothing from other sets', async () => {
  stage();
  await buildInputs();
  // init freezes the hosting labels and reseeds the draw, so the judged
  // pages must come from the post-init preview.
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  await seedDrawnAboutTitles(configPath, net00);
  const input = await previewFitInput(configPath, net00);
  const urls = input.citations.map((citation) => citation.url);
  // planSites retitles home to the persona business_name after the preview;
  // the halt's subject follows the written title, so a non-home page keeps
  // subject == display_title on both sides.
  const shortPage = (input.pages.find((page) => page.count > 1 && page.slug !== 'home') ?? input.pages.find((page) => page.count > 1))!;
  const judgments: FitJudgments = {
    pages: input.pages.map((page) => ({
      site_id: page.site_id,
      slug: page.slug,
      eligible: page.slug === shortPage.slug ? urls.slice(0, Math.max(0, page.count - 1)) : urls
    }))
  };
  await writeEligibility(configPath, net00, ledgerPath, judgments, NOW);
  const error = await planError();
  expect(error.message.includes('INSUFFICIENT_AUTHORITIES'), 'the halt should be INSUFFICIENT_AUTHORITIES, got: ' + error.message).toBe(true);
  const details = (error as { details?: Record<string, unknown> }).details ?? {};
  expect(details.page, 'the details should name the page').toBe(shortPage.slug);
  expect(details.site_id, 'the details should name the site').toBe(shortPage.site_id);
  expect(details.subject, 'the details should name the page subject').toBe(shortPage.subject ?? shortPage.display_title);
  expect(details.need, 'the details should carry the needed count').toBe(shortPage.count);
  expect(details.candidates, 'the details should carry the candidate count').toBe(shortPage.count - 1);
  expect(existsSync(join(artifactRoot, shortPage.site_id, '04-content', 'dilutors.json')), 'no dilutors file should be written on the halt').toBe(false);
});

test('criterion 3: a missing artifact or a stale config, citations or pages hash fails naming the stale axis', async () => {
  const stageBase = stageCalls;
  stage();
  await buildInputs();
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  await seedDrawnAboutTitles(configPath, net00);

  // Each arm replays one prepared evidence state: a file copy of the control
  // and artifact roots, not a re-staged network.
  type Evidence = { control: string; artifact: string };
  const snapshot = (name: string): Evidence => {
    const dir = join(project.root, 'c3-templates', name);
    rmSync(dir, { recursive: true, force: true });
    cpSync(controlRoot, join(dir, 'control'), { recursive: true });
    cpSync(artifactRoot, join(dir, 'artifact'), { recursive: true });
    return { control: join(dir, 'control'), artifact: join(dir, 'artifact') };
  };
  const restore = (tpl: Evidence): void => {
    rmSync(controlRoot, { recursive: true, force: true });
    rmSync(artifactRoot, { recursive: true, force: true });
    cpSync(tpl.control, controlRoot, { recursive: true });
    cpSync(tpl.artifact, artifactRoot, { recursive: true });
  };

  const tplPreEligibility = snapshot('pre-eligibility');
  await writeEligibility(configPath, net00, ledgerPath, await allEligibleJudgments(), NOW);
  const tplEligible = snapshot('eligible');

  restore(tplPreEligibility);
  const missing = await planError();
  const missingText = missing.message + ' ' + JSON.stringify((missing as { details?: unknown }).details ?? {});
  expect(missingText.includes('missing') || missingText.includes('MISSING'), 'absent artifact should halt naming the missing fit evidence, got: ' + missingText).toBe(true);

  for (const [field, axis] of [['config_sha256', 'config'], ['citations_sha256', 'citations'], ['pages_sha256', 'pages']] as const) {
    restore(tplEligible);
    const file = JSON.parse(readFileSync(eligibilityPath, 'utf8')) as { binding: Record<string, string> };
    file.binding[field] = '0'.repeat(64);
    writeFileSync(eligibilityPath, JSON.stringify(file, null, 2) + '\n');
    const error = await planError();
    const text = error.message + ' ' + JSON.stringify((error as { details?: unknown }).details ?? {});
    expect(text.includes(axis), 'tampered ' + field + ' should halt naming ' + axis + ', got: ' + text).toBe(true);
  }

  restore(tplEligible);
  const citationsDoc = JSON.parse(readFileSync(join(net00, 'citations.json'), 'utf8')) as { citations: unknown[] };
  citationsDoc.citations = citationsDoc.citations.slice(1);
  writeFileSync(join(net00, 'citations.json'), JSON.stringify(citationsDoc, null, 2) + '\n');
  const staleCitations = await planError();
  const staleText = staleCitations.message + ' ' + JSON.stringify((staleCitations as { details?: unknown }).details ?? {});
  expect(staleText.includes('citations'), 'a changed citations.json should halt naming citations, got: ' + staleText).toBe(true);
  expect(
    stageCalls - stageBase,
    'stale-axis arms must restore one prepared evidence template, not re-stage the whole network per arm',
  ).toBe(1);
});

// predeploy-replan-route: a completed 09-deploy entry is the liveness
// anchor; without one a recorded cycle reads as a pre-deploy record the
// fresh route drops.
async function markDeployed(siteIds: string[]): Promise<void> {
  await updateNetworkLedger(ledgerPath, (ledger) => ({
    ...ledger,
    phase_log: [
      ...ledger.phase_log,
      ...siteIds.map((siteId) => ({
        phase: '09-deploy',
        site_id: siteId,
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

async function pushCycle(sites: Array<{ site_id: string; ideas: CycleIdea[] }>): Promise<void> {
  await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
    cycle_id: 'cycle-1',
    opened_at: NOW_UPDATE,
    sites: sites.map((site) => ({
      site_id: site.site_id,
      suggestions_sha256: 'a'.repeat(64),
      baseline_revision: 'b'.repeat(64),
      baseline_dist_tree_hash: 'c'.repeat(64),
      ideas: site.ideas,
      state: 'open'
    })),
    gate_intent: null
  }));
}

test('criterion 5a: a snapshotted fitted network keeps every drawn page dilutor through an update except recorded swaps', async () => {
  stage();
  await buildInputs();
  await seedFitted();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const siteId = 'site-1';
  const before = siteDilutors(siteId);
  for (const sid of ['site-1', 'site-2', 'site-3', 'site-4']) {
    await publishSnapshot(NETWORK_ID, sid, join(artifactRoot, sid), {
      revision: 'rev-1-' + sid,
      dist_tree_hash: 'd'.repeat(64),
      version_id: null,
      deployed_at: NOW
    });
  }
  const swapTarget = before.pages[0];
  const swapUrl = citations().find((citation) => !swapTarget.dilutors.some((entry) => entry.url === citation.url))!.url;
  // Every site cycles so assignSiteAnchors sees the same affected set as the
  // first run and the recorded anchor types stay stable through the update.
  await pushCycle([
    {
      site_id: siteId,
      ideas: [{
        idea: { kind: 'dilutor_refresh', idea_id: 'idea-swap', replace_url: swapTarget.dilutors[0].url, candidate_urls: [swapUrl] },
        outcome: { status: 'applied', slugs: [swapTarget.slug], dilutor_url: swapUrl },
        planned_slug: null
      }]
    },
    { site_id: 'site-2', ideas: [] },
    { site_id: 'site-3', ideas: [] },
    { site_id: 'site-4', ideas: [] }
  ]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_UPDATE });
  const after = siteDilutors(siteId);
  expect(after.pages.map((page) => page.slug)).toEqual(before.pages.map((page) => page.slug));
  for (const page of after.pages) {
    const prior = before.pages.find((entry) => entry.slug === page.slug)!;
    if (page.slug === swapTarget.slug) {
      expect(page.dilutors[0].url, 'the recorded swap should land on the named page').toBe(swapUrl);
      expect(page.dilutors.slice(1).map((entry) => entry.url)).toEqual(prior.dilutors.slice(1).map((entry) => entry.url));
    } else {
      expect(page.dilutors.map((entry) => entry.url), page.slug + ' should keep its dilutors verbatim').toEqual(prior.dilutors.map((entry) => entry.url));
    }
  }
});

test('criterion 5b: a legacy network update keeps its append and swap results with no artifact', async () => {
  stage();
  await buildInputs();
  // A pre-fit network is a fresh plan followed by the artifact being absent.
  // The dilutors the update must preserve are the pre-fit allocator's output:
  // rewrite every site's dilutors.json with what allocateDilutors produced at
  // base (same function, same inputs), so the preserved set is genuinely
  // site-wide unique with the old exclusion rule, not the fitted draw.
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  await seedDrawnAboutTitles(configPath, net00);
  await writeEligibility(configPath, net00, ledgerPath, await allEligibleJudgments(), NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  rmSync(eligibilityPath);
  expect(existsSync(eligibilityPath), 'the legacy path carries no eligibility artifact').toBe(false);
  const configRaw = JSON.parse(readFileSync(configPath, 'utf8')) as { dilutor_count_range: { min: number; max: number } };
  const netSeed = sha256(stableJsonForHash(configRaw as never));
  for (const sid of ['site-1', 'site-2', 'site-3', 'site-4']) {
    const sitemap = JSON.parse(readFileSync(join(artifactRoot, sid, '03-ia', 'sitemap.json'), 'utf8')) as { pages: Array<{ slug: string }> };
    const legacy = allocateDilutors(sitemap.pages as never, sid, citations(), configRaw.dilutor_count_range, siteSeed(netSeed, sid), NOW);
    writeFileSync(join(artifactRoot, sid, '04-content', 'dilutors.json'), stableJsonForHash(legacy as never));
  }
  const siteId = 'site-1';
  const before = siteDilutors(siteId);
  for (const sid of ['site-1', 'site-2', 'site-3', 'site-4']) {
    await publishSnapshot(NETWORK_ID, sid, join(artifactRoot, sid), {
      revision: 'rev-1-' + sid,
      dist_tree_hash: 'd'.repeat(64),
      version_id: null,
      deployed_at: NOW
    });
  }
  const swapTarget = before.pages[0];
  const swapUrl = citations().find((citation) => !before.pages.some((page) => page.dilutors.some((entry) => entry.url === citation.url)))!.url;
  // Every site cycles so assignSiteAnchors sees the same affected set as the
  // first run and the recorded anchor types stay stable through the update.
  await pushCycle([
    {
      site_id: siteId,
      ideas: [
      {
        idea: { kind: 'dilutor_refresh', idea_id: 'idea-swap', replace_url: swapTarget.dilutors[0].url, candidate_urls: [swapUrl] },
        outcome: { status: 'applied', slugs: [swapTarget.slug], dilutor_url: swapUrl },
        planned_slug: null
      },
      {
        idea: { kind: 'new_article', idea_id: 'idea-append', subject: 'appended fixture subject', title: 'Appended Fixture Note', slug: 'appended-fixture-note', page_kind: 'blog_post', group: null, rationale: 'r' },
        outcome: { status: 'pending' },
        planned_slug: null
      }
    ]
    },
    { site_id: 'site-2', ideas: [] },
    { site_id: 'site-3', ideas: [] },
    { site_id: 'site-4', ideas: [] }
  ]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_UPDATE });
  const after = siteDilutors(siteId);
  for (const page of after.pages.filter((entry) => entry.slug !== 'appended-fixture-note')) {
    const prior = before.pages.find((entry) => entry.slug === page.slug)!;
    const urls = page.dilutors.map((entry) => entry.url);
    const priorUrls = prior.dilutors.map((entry) => entry.url);
    if (page.slug === swapTarget.slug) {
      expect(urls[0]).toBe(swapUrl);
      expect(urls.slice(1)).toEqual(priorUrls.slice(1));
    } else {
      expect(urls, page.slug + ' should keep its dilutors verbatim').toEqual(priorUrls);
    }
  }
  const appended = after.pages.find((page) => page.slug === 'appended-fixture-note')!;
  expect(appended, 'the appended page should gain dilutors under its current rule').not.toBeUndefined();
  expect(appended.dilutors.length).toBeGreaterThan(0);
  const excluded = new Set(before.pages.flatMap((page) => page.dilutors.map((entry) => entry.url)));
  for (const entry of appended.dilutors) {
    expect(excluded.has(entry.url), 'appended pages still draw outside the preserved URLs').toBe(false);
  }
});

test('criterion 4 (cap): an update run seeds the tally from preserved files and pending candidates, skips at-cap URLs, and keeps a recorded fit verbatim', async () => {
  stage();
  await buildInputs();
  await seedFitted();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const allCitations = citations();
  const urlPool = allCitations.map((citation) => citation.url);
  const site3Urls = new Set(siteDilutors('site-3').pages.flatMap((page) => page.dilutors.map((entry) => entry.url)));
  // site-3's update-run seed: the ledger's recorded config_hash, drawn the
  // same way runPlan draws it. The appended-page pool excludes site-3's own
  // carried URLs, so rank the free URLs in draw order: the earliest three
  // each sit at cap through a different tally source, the two free ones
  // stay takeable. urlG already has 3 carriers — only the recorded fit
  // admission this criterion names makes site-3 a carrier, letting it reuse
  // urlG as the top-priority pick. urlW carries no saved carrier — only
  // the three pending refresh candidates reserve it.
  const seedHash = (JSON.parse(readFileSync(ledgerPath, 'utf8')) as { config_hash: string }).config_hash;
  const seed3 = siteSeed(seedHash, 'site-3');
  const freeRanked = hashOrder(urlPool.filter((url) => !site3Urls.has(url)), '', seed3);
  const urlG = freeRanked[0];
  const urlX = freeRanked[1];
  const urlW = freeRanked[2];
  const freeUrls = freeRanked.slice(3, 5);
  // Re-write the preserved files: sites 1, 2 and 4 carry urlG and urlX (at
  // cap for a new site admission on each). urlW stays un-carried on every
  // saved file so the pending candidates below are its only tally source.
  for (const [siteId, extra] of [['site-1', [urlG, urlX]], ['site-2', [urlG, urlX]], ['site-4', [urlG, urlX]]] as const) {
    const file = join(artifactRoot, siteId, '04-content', 'dilutors.json');
    const doc = JSON.parse(readFileSync(file, 'utf8')) as { pages: Array<{ slug: string; dilutors: Array<{ url: string; title: string; source: string; verified_at: string }> }> };
    for (const url of extra) doc.pages[0].dilutors.push({ url, title: 'planted', source: 'fresh', verified_at: NOW });
    writeFileSync(file, JSON.stringify(doc, null, 2) + '\n');
  }
  // An appended article on site-3 parents under a topic_hub carrying the
  // idea's group; read the group the first plan drew.
  const sitemap3 = JSON.parse(readFileSync(join(artifactRoot, 'site-3', '03-ia', 'sitemap.json'), 'utf8')) as {
    pages: Array<{ slug: string; page_kind: string; group?: string }>
  };
  const hub = sitemap3.pages.find((page) => page.page_kind === 'topic_hub' && typeof page.group === 'string' && page.group.length > 0)!;
  expect(hub, 'site-3 needs a grouped topic_hub to parent the appended articles').toBeDefined();
  // site-3's appended pages: one recorded-fit page (verbatim) and one drawn
  // page that must reuse urlG (the fit admission makes site-3 a carrier),
  // skip urlX (3 preserved carriers, no admission) and skip urlW (3 pending
  // candidates, no carriers).
  const ideaFit = 'idea-fit-page';
  const ideaDraw = 'idea-draw-page';
  // The drawn page needs count 2 so its drawn set is exactly {urlG, free0}
  // in pool order; pick the slug the seeded count lands on 2 for.
  const drawnSlug = Array.from({ length: 20 }, (_, index) => 'drawn-cap-article-' + index)
    .find((slug) => digestMod(slug + '|' + seed3, 3) + 2 === 2)!;
  expect(drawnSlug, 'a slug whose seeded count is the range minimum must exist').toBeDefined();
  const fitEntry = [
    { url: urlG, title: 'Fit URL' },
    { url: freeUrls[0], title: 'Fit Only' }
  ];
  // Force the proof: the citation pool for the update run holds exactly the
  // three at-cap URLs and the two free ones in the fitted order. Without
  // the fit admission urlG is at-cap like urlX and the draw falls back to
  // the free pair; with it the drawn page takes urlG plus free0.
  const shrunk = {
    ...(JSON.parse(readFileSync(join(net00, 'citations.json'), 'utf8')) as Record<string, unknown>),
    citations: allCitations.filter((citation) => [urlG, urlX, urlW, ...freeUrls].includes(citation.url))
  };
  writeFileSync(join(net00, 'citations.json'), JSON.stringify(shrunk, null, 2) + '\n');
  const articleSpec = (ideaId: string, slug: string, fit?: typeof fitEntry) => ({
    idea_id: ideaId,
    subject: 'cap subject',
    title: 'Cap Bound Article ' + slug,
    slug,
    page_kind: 'article',
    group: hub.group,
    topic_tags: ['cap'],
    rationale: 'r',
    ...(fit === undefined ? {} : { dilutor_fit: fit })
  });
  const proposalSite = {
    site_id: 'site-3',
    output_mode: 'full',
    new_articles: [articleSpec(ideaFit, 'fit-bound-article', fitEntry), articleSpec(ideaDraw, drawnSlug)],
    refresh_without_rewrite: [],
    internal_links: [],
    outbound_authority_links: [],
    dilutor_refreshes: []
  };
  writeFileSync(
    join(controlRoot, 'drip-proposal.json'),
    JSON.stringify({
      _schema_version: '1.0.0',
      network_id: NETWORK_ID,
      generated_at: NOW_UPDATE,
      producer: { skill: 'write-satellite-publish-cadence', skill_version: '1.0.0', model_used: 'cap-fixture' },
      input_binding: { config_hash: '0'.repeat(64), ledger_updated_at: NOW_UPDATE },
      sites: [proposalSite]
    }, null, 2) + '\n'
  );
  // The cap proof runs the update path, so the network must read live.
  await markDeployed(['site-1', 'site-2', 'site-3', 'site-4']);
  const ideaEntry = (spec: ReturnType<typeof articleSpec>) => ({
    idea: {
      kind: 'new_article' as const,
      idea_id: spec.idea_id,
      subject: spec.subject,
      title: spec.title,
      slug: spec.slug,
      page_kind: spec.page_kind as 'article',
      group: spec.group as string,
      rationale: 'r'
    },
    outcome: { status: 'pending' as const },
    planned_slug: null
  });
  await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
    cycle_id: 'cycle-cap',
    opened_at: NOW_UPDATE,
    sites: [
      { site_id: 'site-1', suggestions_sha256: 'a'.repeat(64), baseline: 'none', state: 'open', ideas: [
        { idea: { kind: 'dilutor_refresh' as const, idea_id: 'pend-1', replace_url: 'https://old.example', candidate_urls: [urlW] }, outcome: { status: 'pending' as const }, planned_slug: null }
      ] },
      { site_id: 'site-2', suggestions_sha256: 'a'.repeat(64), baseline: 'none', state: 'open', ideas: [
        { idea: { kind: 'dilutor_refresh' as const, idea_id: 'pend-2', replace_url: 'https://old.example', candidate_urls: [urlW] }, outcome: { status: 'pending' as const }, planned_slug: null }
      ] },
      { site_id: 'site-3', suggestions_sha256: sha256(stableJsonForHash(proposalSite as never)), baseline: 'none', state: 'open', ideas: [ideaEntry(articleSpec(ideaFit, 'fit-bound-article')), ideaEntry(articleSpec(ideaDraw, drawnSlug))] },
      { site_id: 'site-4', suggestions_sha256: 'a'.repeat(64), baseline: 'none', state: 'open', ideas: [
        { idea: { kind: 'dilutor_refresh' as const, idea_id: 'pend-4', replace_url: 'https://old.example', candidate_urls: [urlW] }, outcome: { status: 'pending' as const }, planned_slug: null }
      ] }
    ],
    gate_intent: null
  }));
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_UPDATE });
  const doc = siteDilutors('site-3');
  const fitPage = doc.pages.find((page) => page.slug === 'fit-bound-article');
  expect(fitPage?.dilutors.map((entry) => entry.url), 'the recorded fit stays verbatim').toEqual(fitEntry.map((entry) => entry.url));
  const drawnPage = doc.pages.find((page) => page.slug === drawnSlug);
  expect(drawnPage, 'the drawn appended page should exist').toBeDefined();
  const drawnUrls = drawnPage!.dilutors.map((entry) => entry.url);
  expect(drawnUrls, 'the recorded fit admission makes site-3 a urlG carrier, so reuse stays allowed at cap').toContain(urlG);
  expect(drawnUrls, 'a URL on 3 preserved carriers is at cap').not.toContain(urlX);
  expect(drawnUrls, 'a URL reserved by 3 pending candidates is at cap').not.toContain(urlW);
  expect(drawnUrls.length, 'the drawn page keeps its configured count').toBe(2);
  const allowed = new Set([urlG, ...freeUrls]);
  for (const url of drawnUrls) expect(allowed.has(url), url + ' is not takeable').toBe(true);
});

test('criterion 6: pools frozen with eligibility absent never pass as fitted, then the artifact completes the plan', async () => {
  stage();
  await buildInputs();
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  await seedDrawnAboutTitles(configPath, net00);
  const missing = await planError();
  const missingText = missing.message + ' ' + JSON.stringify((missing as { details?: unknown }).details ?? {});
  expect(missingText.includes('missing') || missingText.includes('MISSING'), 'frozen pools without eligibility should not pass network-plan, got: ' + missingText).toBe(true);
  await writeEligibility(configPath, net00, ledgerPath, await allEligibleJudgments(), NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const doc = siteDilutors('site-1');
  expect(doc.pages.length, 'the resumed path should write page dilutors').toBeGreaterThan(0);
});

test('a repeated finalize judgment changes the recorded fresh-plan input identity', async () => {
  stage();
  await buildInputs();
  await seedFitted();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const first: NetworkLedger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as NetworkLedger;
  const judgments: FitJudgments = await allEligibleJudgments();
  await writeEligibility(configPath, net00, ledgerPath, {
    pages: judgments.pages.map((page) => ({ ...page, eligible: page.eligible.slice(0, 10) }))
  }, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const second: NetworkLedger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as NetworkLedger;
  expect(second.phase_log.at(-1)!.input_hash).not.toBe(first.phase_log.at(-1)!.input_hash);
});

test('update replay first-build planning refuses a missing research judgment without synthesizing one', async () => {
  stage();
  await buildInputs();
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  await seedDrawnAboutTitles(configPath, net00);
  symlinkSync(join(import.meta.dir, '../../..'), join(project.root, '.claude'), 'dir');
  const preloadPath: string = join(project.root, 'empty-preload.ts');
  writeFileSync(preloadPath, 'export {};\n');
  const ctx: ReplayCtx = {
    consumer: {
      root: project.root, revision: 'synthetic-missing-judgment', env: {},
      trap_log_path: join(project.root, 'trap.jsonl'), trap_preload_flag: '--preload=' + preloadPath, tracked_bytes: []
    },
    seam: {
      bin_dir: project.root, preload_path: preloadPath, calls_path: join(project.root, 'calls.jsonl'),
      state_path: join(project.root, 'state.json'), controls_path: join(project.root, 'controls.json')
    },
    evidenceDir: project.root,
    receipt: { gate_authorization: { kind: 'operator_launched_test_run', started_at: NOW, revision: 'synthetic-missing-judgment' }, criteria: [] },
    networkId: NETWORK_ID, configPath, hosting: { config: null, label: null, hostname: null },
    sessions: [], gates: [], scriptEnv: 'offline'
  };
  await expect(planFirstBuild(ctx)).rejects.toThrow('PLAN_FIT_MISSING');
  expect(existsSync(eligibilityPath)).toBe(false);
});

// proposal-binding-scope (#725): drip-proposal.json binds only open entries
// carrying a new_article idea. The network is planned, made live (09-deploy
// row, deployed snapshot and current_state live, the inputs republishSite and
// the swap's placement check read), and given a proposal listing every site.
const DEPLOYED_OUT = 'e'.repeat(64);
const SITE_IDS = ['site-1', 'site-2', 'site-3', 'site-4'];

function deployedRevision(siteId: string): string {
  return sha256('rev-1-' + siteId);
}

async function plannedLiveNetwork(): Promise<void> {
  stage();
  await buildInputs();
  await seedFitted();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  for (const sid of SITE_IDS) {
    await publishSnapshot(NETWORK_ID, sid, join(artifactRoot, sid), {
      revision: deployedRevision(sid),
      dist_tree_hash: DEPLOYED_OUT,
      version_id: null,
      deployed_at: NOW
    });
  }
  await updateNetworkLedger(ledgerPath, (ledger) => ({
    ...ledger,
    sites: ledger.sites.map((site) => ({ ...site, current_state: 'live' as const })),
    phase_log: [
      ...ledger.phase_log,
      ...SITE_IDS.map((siteId) => ({
        phase: '09-deploy',
        site_id: siteId,
        started_at: NOW,
        completed_at: NOW,
        status: 'completed' as const,
        input_hash: 'd'.repeat(64),
        output_hash: DEPLOYED_OUT,
        deliverables: [],
        error: null
      }))
    ]
  }));
}

interface BindingProposalSite {
  site_id: string;
  output_mode: string;
  new_articles: Array<Record<string, unknown>>;
  refresh_without_rewrite: unknown[];
  internal_links: unknown[];
  outbound_authority_links: unknown[];
  dilutor_refreshes: unknown[];
}

interface BoundArticle {
  ideaId: string;
  slug: string;
  title: string;
  group: string;
  fit: Array<{ url: string; title: string }>;
}

// site-3's bound new_article: parented under a grouped topic_hub the first
// plan drew, its recorded fit two citations site-3 does not carry yet.
function boundArticle(): BoundArticle {
  const sitemap3 = JSON.parse(readFileSync(join(artifactRoot, 'site-3', '03-ia', 'sitemap.json'), 'utf8')) as {
    pages: Array<{ page_kind: string; group?: string }>
  };
  const hub = sitemap3.pages.find((page) => page.page_kind === 'topic_hub' && typeof page.group === 'string' && page.group.length > 0);
  expect(hub, 'site-3 needs a grouped topic_hub to parent the appended article').toBeDefined();
  const carried = new Set(siteDilutors('site-3').pages.flatMap((page) => page.dilutors.map((entry) => entry.url)));
  const free = citations().filter((citation) => !carried.has(citation.url)).slice(0, 2);
  expect(free.length, 'two citations site-3 does not carry').toBe(2);
  return {
    ideaId: 'idea-bound-article',
    slug: 'bound-fit-article',
    title: 'Bound Fit Article',
    group: hub!.group as string,
    fit: free.map((citation, index) => ({ url: citation.url, title: 'Bound Fit ' + String(index + 1) }))
  };
}

function proposalSites(article: BoundArticle): BindingProposalSite[] {
  return SITE_IDS.map((siteId) => ({
    site_id: siteId,
    output_mode: 'full',
    new_articles: siteId !== 'site-3' ? [] : [{
      idea_id: article.ideaId,
      subject: 'bound subject',
      title: article.title,
      slug: article.slug,
      page_kind: 'article',
      group: article.group,
      topic_tags: ['bound'],
      rationale: 'r',
      dilutor_fit: article.fit
    }],
    refresh_without_rewrite: [],
    internal_links: [],
    outbound_authority_links: [],
    dilutor_refreshes: []
  }));
}

function writeProposal(sites: BindingProposalSite[]): void {
  writeFileSync(
    join(controlRoot, 'drip-proposal.json'),
    JSON.stringify({
      _schema_version: '1.0.0',
      network_id: NETWORK_ID,
      generated_at: NOW_UPDATE,
      producer: { skill: 'write-satellite-publish-cadence', skill_version: '1.0.0', model_used: 'binding-fixture' },
      input_binding: { config_hash: '0'.repeat(64), ledger_updated_at: NOW_UPDATE },
      sites
    }, null, 2) + '\n'
  );
}

// The open entry drip apply writes for a processed site: its proposal entry's
// hash and the deployed baseline.
function dripEntry(site: BindingProposalSite, ideas: CycleIdea[]): CycleSite {
  return {
    site_id: site.site_id,
    suggestions_sha256: sha256(stableJsonForHash(site as never)),
    baseline_revision: deployedRevision(site.site_id),
    baseline_dist_tree_hash: DEPLOYED_OUT,
    ideas,
    state: 'open'
  };
}

function articleIdea(article: BoundArticle): CycleIdea {
  return {
    idea: {
      kind: 'new_article',
      idea_id: article.ideaId,
      subject: 'bound subject',
      title: article.title,
      slug: article.slug,
      page_kind: 'article',
      group: article.group,
      rationale: 'r'
    },
    outcome: { status: 'pending' },
    planned_slug: null
  };
}

// The predeploy swap's ledger writer adds site-2's entry into the open cycle
// with its own suggestions hash and a grouped dilutor_refresh idea.
async function swapAddsSite2(): Promise<void> {
  const ctx = await loadSwapContext(NETWORK_ID);
  const snapshot = await currentSnapshot(NETWORK_ID, 'site-2');
  const placement = deployedEntryPlacement(ctx.ledger, NETWORK_ID, 'site-2', snapshot);
  expect(placement.kind, 'the swap adds a deployed-baseline entry for site-2').toBe('add');
  const page = siteDilutors('site-2').pages[0];
  const carried = new Set(siteDilutors('site-2').pages.flatMap((entry) => entry.dilutors.map((dilutor) => dilutor.url)));
  const replacement = citations().find((citation) => !carried.has(citation.url))!.url;
  const failedUrl = page.dilutors[0].url;
  const receipt = await recordSwapIdeas(ctx, {
    cycleName: 'predeploy-swap',
    suggestionsHash: sha256('predeploy-dilutor-swap:' + failedUrl),
    notCovered: [],
    pendingSites: new Set(['site-2']),
    livePlacements: new Map([['site-2', placement]]),
    liveSnapshots: new Map([['site-2', snapshot]]),
    ideasFor: (siteId) => siteId !== 'site-2' ? [] : [{
      kind: 'dilutor_refresh',
      idea_id: 'swap-site-2',
      replace_url: failedUrl,
      candidate_urls: [replacement],
      slugs: [page.slug]
    }]
  });
  expect(receipt.mode, 'the swap appends into the open drip cycle').toBe('append');
}

function readLedgerFile(): NetworkLedger {
  return JSON.parse(readFileSync(ledgerPath, 'utf8')) as NetworkLedger;
}

async function previewDraws(): ReturnType<typeof previewSiteDraws> {
  const ledger = readLedgerFile();
  return previewSiteDraws({
    config: JSON.parse(readFileSync(configPath, 'utf8')) as Parameters<typeof previewSiteDraws>[0]['config'],
    config_hash: ledger.config_hash as string,
    artifact_root: artifactRoot,
    ledger,
    live: true
  });
}

function failureText(error: Error): string {
  return error.message + ' ' + JSON.stringify((error as { details?: unknown }).details ?? {});
}

test('proposal-binding-scope criterion 1: republish and swap entries in an open drip cycle plan unbound while the bound site keeps its recorded fit', async () => {
  await plannedLiveNetwork();
  const article = boundArticle();
  // site-4 is a refresh-only drip entry as cadence apply writes it: the
  // proposal row's refresh_without_rewrite idea becomes a refresh idea and the
  // entry stores that row's hash. The row is then edited on disk, so a reader
  // that binds refresh-only entries refuses site-4.
  const refreshPage = siteSitemapSlugs('site-4').find((slug) => slug !== 'home')!;
  const refreshRow = { idea_id: 'idea-refresh-only', page_id: refreshPage, angle: 'seasonal angle', rationale: 'r' };
  const sites = proposalSites(article).map((site) => site.site_id !== 'site-4' ? site : { ...site, refresh_without_rewrite: [refreshRow] });
  writeProposal(sites);
  await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
    cycle_id: 'drip-cycle',
    opened_at: NOW_UPDATE,
    sites: [
      dripEntry(sites[2], [articleIdea(article)]),
      dripEntry(sites[3], [{
        idea: { kind: 'refresh', idea_id: refreshRow.idea_id, slug: refreshPage, source_body_sha256: sha256('site-4 body ' + refreshPage), angle: refreshRow.angle, rationale: refreshRow.rationale },
        outcome: { status: 'pending' },
        planned_slug: null
      }])
    ],
    gate_intent: null
  }));
  writeProposal(sites.map((site) => site.site_id !== 'site-4' ? site : { ...site, refresh_without_rewrite: [{ ...refreshRow, angle: 'edited after apply' }] }));
  const republished = await republishSite(NETWORK_ID, 'site-1', NOW_UPDATE);
  expect(republished, 'republish adds site-1 into the open drip cycle').toEqual({ outcome: 'republished', cycle_id: 'drip-cycle' });
  await swapAddsSite2();
  const cycle = (readLedgerFile().update_cycles as Array<{ cycle_id: string; sites: CycleSite[] }>).at(-1)!;
  expect(cycle.sites.map((site) => site.site_id).sort(), 'every site holds an open entry in the drip cycle').toEqual(SITE_IDS);

  const draws = await previewDraws();
  expect(draws.run_failures.map((failure) => failure.error.message), 'previewSiteDraws plans with no failure').toEqual([]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_UPDATE, preview: true });
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_UPDATE });
  const fitPage = siteDilutors('site-3').pages.find((page) => page.slug === article.slug);
  expect(fitPage?.dilutors.map((entry) => entry.url), 'the bound site appended page keeps its recorded fit').toEqual(article.fit.map((entry) => entry.url));
});

test('proposal-binding-scope criterion 2: a republish cycle opened after a closed drip cycle plans while drip-proposal.json remains', async () => {
  await plannedLiveNetwork();
  const article = boundArticle();
  const sites = proposalSites(article);
  writeProposal(sites);
  await updateNetworkLedger(ledgerPath, (ledger) => closeCycleSite(
    openUpdateCycle(ledger, { cycle_id: 'drip-cycle', opened_at: NOW_UPDATE, sites: [dripEntry(sites[2], [articleIdea(article)])], gate_intent: null }),
    'drip-cycle',
    'site-3',
    'discarded'
  ));
  const republished = await republishSite(NETWORK_ID, 'site-1', NOW_UPDATE);
  expect(republished.outcome, 'republish opens a new cycle').toBe('republished');
  expect(republished.cycle_id.startsWith('republish-'), 'the new cycle is the republish cycle').toBe(true);
  expect(existsSync(join(controlRoot, 'drip-proposal.json')), 'drip-proposal.json remains').toBe(true);

  const draws = await previewDraws();
  expect(draws.run_failures.map((failure) => failure.error.message), 'previewSiteDraws plans with no failure').toEqual([]);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_UPDATE, preview: true });
});

test('proposal-binding-scope criterion 3: a bound new_article entry whose proposal entry changed after apply refuses PROPOSAL_BINDING_MISMATCH naming the site', async () => {
  await plannedLiveNetwork();
  const article = boundArticle();
  const sites = proposalSites(article);
  writeProposal(sites);
  await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
    cycle_id: 'drip-cycle',
    opened_at: NOW_UPDATE,
    sites: [dripEntry(sites[2], [articleIdea(article)])],
    gate_intent: null
  }));
  writeProposal(sites.map((site) => site.site_id !== 'site-3' ? site : {
    ...site,
    new_articles: site.new_articles.map((entry) => ({ ...entry, title: 'Edited After Apply' }))
  }));

  let direct: Error = new Error('previewSiteDraws completed');
  try {
    await previewDraws();
  } catch (error) {
    direct = error as Error;
  }
  expect(direct.message, 'previewSiteDraws refuses the edited binding').toContain('PROPOSAL_BINDING_MISMATCH');
  expect((direct as { details?: { site_id?: string } }).details?.site_id, 'the refusal names the site').toBe('site-3');

  let viaPlan: Error = new Error('network-plan --preview completed');
  try {
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_UPDATE, preview: true });
  } catch (error) {
    viaPlan = error as Error;
  }
  expect(failureText(viaPlan), 'network-plan --preview refuses the edited binding').toContain('PROPOSAL_BINDING_MISMATCH');
  expect((viaPlan as { details?: { site_id?: string } }).details?.site_id, 'the refusal names the site').toBe('site-3');
});

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  project.cleanup();
});
