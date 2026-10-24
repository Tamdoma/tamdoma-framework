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
import { openUpdateCycle, type CycleIdea } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { publishSnapshot } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { main as buildPoolsMain } from '../../arch-discover-providers/scripts/build-pools';
import { buildProviders } from '../../arch-discover-providers/scripts/build-providers';
import {
  previewFitInput,
  writeEligibility,
  type FitJudgments
} from '../../arch-discover-providers/test/fit-helpers';
import { loadDilutorEligibility } from '../scripts/dilutor-contract';
import { runInit, siteSeed, type InitDeps } from '../scripts/init';
import { memoryHostingLedger } from '../../_shared/libraries/hosting-ledger/index';
import { allocateDilutors } from '../scripts/link-allocator';
import { runPlan } from '../scripts/network-plan';
import { readPlanCitations } from '../../_shared/scripts/site-draws';
import { planFirstBuild, type ReplayCtx } from '../../../workflow/scripts/run-satellite-update-replay';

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
  return { hosting, networkKey: 'test/repo/' + config.network_id };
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
      }
    }
    expect(doc.pages.map((page) => page.slug), siteId + ' dilutor pages should cover the sitemap').toEqual(slugs);
  }
  const reused = [...urlUsers.values()].filter((count) => count > 1).length;
  expect(reused, 'at least one URL should serve several pages').toBeGreaterThan(0);
});

test('criterion 2: a page with fewer eligible URLs than its count halts naming page, subject, need and candidates, taking nothing from other sets', async () => {
  stage();
  await buildInputs();
  // init freezes the hosting labels and reseeds the draw, so the judged
  // pages must come from the post-init preview.
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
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

test('criterion 6: pools frozen with eligibility absent never pass as fitted, then the artifact completes the plan', async () => {
  stage();
  await buildInputs();
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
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

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  project.cleanup();
});
