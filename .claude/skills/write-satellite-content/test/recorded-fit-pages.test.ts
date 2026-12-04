// recorded-fit-pages.test.ts: the leaf's five done-criteria at the real
// boundaries. One staged "recorded" network — completed network-plan entry in
// phase_log, recorded 03-ia/sitemap.json per configured site, frozen QA pools
// below today's need — proves dilutor-fit --preview/--freeze/--check bind the
// recorded sitemap pages with digest counts over the recorded sitemap seed,
// both openers pass PLAN_FIT_STALE, topic-facts binds the same pages, a
// missing or corrupt sitemap halts naming site and file, a marker-less ledger
// still previews the draw, a failed replan keeps the network recorded,
// build-pools --check sees the bound verdict, and a fresh plan still refuses
// a fit bound to other pages.

import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { sha256 } from '../../../hooks/infrastructure/hash-canonical';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { serializeMarkdownDocument } from '../scripts/content-weaver-contract';
import { main as predeployMain } from '../scripts/predeploy-dilutor-swap';
import { main as rebalanceMain } from '../scripts/rebalance-dilutors';
import { configHash, pagesHash } from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { digestMod } from '../../arch-plan-satellite-network/scripts/link-allocator';
import { siteSeed } from '../../arch-plan-satellite-network/scripts/init';
import { main as dilutorFitMain, boundFitInput } from '../../arch-discover-providers/scripts/dilutor-fit';
import { main as topicFactsMain } from '../../arch-discover-providers/scripts/topic-facts';
import { main as buildPoolsMain } from '../../arch-discover-providers/scripts/build-pools';
import { buildProviders } from '../../arch-discover-providers/scripts/build-providers';
import { writeEligibility } from '../../arch-discover-providers/test/fit-helpers';
import { writeBoundOwnership } from '../../arch-discover-providers/test/ownership-helpers';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { seedRun, execNetworkInit, execProviderBuild, execPoolBuild, execDilutorFit, execNetworkPlan, NETWORK_ID as FIXTURE_NETWORK_ID, type Ctx } from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { runMain } from './run-in-process';
import { seedDrawnAboutTitles } from '../../arch-discover-providers/test/about-titles-helpers';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const FIXTURE_CONFIG = path.join(
  WORKTREE,
  '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'
);
const SEED_POOLS = path.join(
  WORKTREE,
  '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/00-network/pools'
);
const NETWORK_ID = 'recorded-fit-2026-11';
const NOW = '2026-11-02T00:00:00Z';
const OLD_URL = 'https://old.example/res';
const NEW_A = 'https://new.example/a';
const NEW_B = 'https://new.example/b';
const NEW_C = 'https://new.example/c';

const tmpRoots: string[] = [];
const projects: Array<{ cleanup: () => void }> = [];
afterEach(() => {
  while (tmpRoots.length > 0) fs.rmSync(tmpRoots.pop()!, { recursive: true, force: true });
  while (projects.length > 0) projects.pop()!.cleanup();
  resetRepoRootCache();
});

interface RepoFixture {
  root: string;
  control: string;
  artifact: string;
}

// research-worker-commands cutover: the scripts refuse path arguments
// outside the project and spec roots, so every fixture repo lives inside a
// temp project root the env binds for the in-process runs.
function makeRepo(): RepoFixture {
  const project = createTempProjectRoot('recorded-fit-');
  projects.push(project);
  resetRepoRootCache();
  const root = project.root;
  const control = path.join(root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
  const artifact = path.join(root, 'seo/satellite-network', NETWORK_ID);
  fs.mkdirSync(control, { recursive: true });
  fs.mkdirSync(artifact, { recursive: true });
  return { root, control, artifact };
}

function writeJson(file: string, value: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

const QA_SITE_IDS = ['site-1', 'site-2'];
const INFO_SITE_IDS = ['site-3', 'site-4'];
const SITE_IDS = [...QA_SITE_IDS, ...INFO_SITE_IDS];
const SITE_TYPES: Record<string, string> = {
  'site-1': 'local_qa',
  'site-2': 'local_qa',
  'site-3': 'info_or_blog',
  'site-4': 'info_or_blog',
};

function writeConfig(repo: RepoFixture, siteIds: string[] = SITE_IDS): void {
  const template = JSON.parse(fs.readFileSync(FIXTURE_CONFIG, 'utf8')) as Record<string, unknown>;
  const siteTemplate = (template.sites as Record<string, unknown>[])[0];
  const distribution = { partner_business: 0, info_or_blog: 0, review_or_comparison: 0, local_qa: 0 };
  for (const id of siteIds) distribution[SITE_TYPES[id] as keyof typeof distribution] += 1;
  writeJson(path.join(repo.control, 'satellite-network-config.json'), {
    ...template,
    network_id: NETWORK_ID,
    strategy: { ...(template.strategy as Record<string, unknown>), site_type_distribution: distribution },
    sites: siteIds.map((id) => ({
      ...siteTemplate,
      site_id: id,
      site_type: SITE_TYPES[id],
      target_city: 'Tucson',
      domain: { mode: 'new', preferred_name: id.replace('-', '') + '.example' }
    })),
    dilutor_count_range: { min: 2, max: 4 },
    per_site_overrides: []
  });
}

// A completed network-plan entry makes the ledger "recorded" for this leaf;
// the variant marker shapes (failed replan, other phases) are per-case edits.
function planEntry(status: string, at: string): Record<string, unknown> {
  return {
    site_id: null,
    phase: 'network-plan',
    status,
    started_at: at,
    completed_at: at,
    input_hash: sha256('input-' + status),
    output_hash: sha256('output-' + status),
    deliverables: [],
    error: status === 'completed' ? null : 'replan failed'
  };
}

function writeLedger(repo: RepoFixture, phaseLog: unknown[] = [planEntry('completed', NOW)]): void {
  writeJson(path.join(repo.control, 'ledger.json'), {
    _schema_version: '0.4.0',
    network_id: NETWORK_ID,
    config_hash: configHash(JSON.parse(fs.readFileSync(path.join(repo.control, 'satellite-network-config.json'), 'utf8'))),
    current_state: 'building',
    created_at: NOW,
    updated_at: NOW,
    sites: SITE_IDS.map((id) => ({
      site_id: id,
      site_type: SITE_TYPES[id],
      current_state: 'approved',
      artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/' + id,
      domain: { mode: 'new', name: id.replace('-', '') + '.example', status: 'purchased' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: NOW
    })),
    phase_log: phaseLog,
    drip_history: null,
    teardown: null,
    indexing: null,
    operator_intents: null,
    update_cycles: null
  });
}

// The two local_qa sites deliberately share the same QA slugs — the recorded
// pages stay bound even though a redraw would refuse or diverge.
const QA_PAGES = [
  { url_path: '/plumbing-repairs', slug: 'plumbing-repairs', page_kind: 'topic_cluster', parent_url_path: '/', display_title: 'Plumbing repairs', depth: 1, topic_slug: 'plumbing-repairs' },
  { url_path: '/plumbing-repairs/water-heater-leaking', slug: 'water-heater-leaking', page_kind: 'question_detail', parent_url_path: '/plumbing-repairs', display_title: 'Why is my water heater leaking?', depth: 2, question_text: 'Why is my water heater leaking?' },
  { url_path: '/plumbing-repairs/low-water-pressure', slug: 'low-water-pressure', page_kind: 'question_detail', parent_url_path: '/plumbing-repairs', display_title: 'Why is my water pressure low?', depth: 2, question_text: 'Why is my water pressure low?' }
];

function writeQaSitemap(repo: RepoFixture, siteId: string): void {
  writeJson(path.join(repo.artifact, siteId, '03-ia', 'sitemap.json'), {
    _schema_version: '0.1.0',
    site_id: siteId,
    site_type: 'local_qa',
    niche: 'fixture',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    // Recorded draw seed: never equal to siteSeed(liveConfigHash, siteId).
    seed: 'recorded-seed-' + siteId,
    pages: [
      { url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: siteId + ' answers', depth: 0 },
      ...QA_PAGES
    ]
  });
}

function writeInfoSitemap(repo: RepoFixture, siteId: string, extraSlug: string): void {
  writeJson(path.join(repo.artifact, siteId, '03-ia', 'sitemap.json'), {
    _schema_version: '0.1.0',
    site_id: siteId,
    site_type: 'info_or_blog',
    niche: 'fixture',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: 'recorded-seed-' + siteId,
    pages: [
      { url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: siteId + ' blog', depth: 0 },
      { url_path: '/' + extraSlug, slug: extraSlug, page_kind: 'article', parent_url_path: '/', display_title: extraSlug, depth: 1 },
      { url_path: '/about', slug: 'about', page_kind: 'about', parent_url_path: '/', display_title: 'About', depth: 1 }
    ]
  });
}

function writeSitemaps(repo: RepoFixture): void {
  for (const id of QA_SITE_IDS) writeQaSitemap(repo, id);
  writeInfoSitemap(repo, 'site-3', 'repair-costs');
  writeInfoSitemap(repo, 'site-4', 'maintenance-guide');
}

function writeCitations(repo: RepoFixture): void {
  const citations = [
    { url: OLD_URL, title: 'Old' },
    { url: NEW_A, title: 'A' },
    { url: NEW_B, title: 'B' },
    { url: NEW_C, title: 'C' }
  ].map((entry) => ({ ...entry, source_url: entry.url, observed_at: '2026-11-02' }));
  writeJson(path.join(repo.artifact, '00-network', 'citations.json'), {
    _schema_version: '1.0.0',
    citations,
    item_sources: Object.fromEntries(
      citations.map((entry) => [entry.url, { observed_at: entry.observed_at, source_url: entry.url }])
    ),
    sources: citations.map((entry) => entry.url)
  });
}

// Copy the committed chain pools then either truncate the QA files below any
// single site's need (undersized) or append distinct synthetic entries so a
// redraw would succeed for all four sites (adequate). QA draws consume
// distinct topics/questions, so lengthening by duplication does not work.
function writePools(repo: RepoFixture, mode: 'undersized' | 'adequate'): void {
  fs.cpSync(SEED_POOLS, path.join(repo.artifact, '00-network', 'pools'), { recursive: true });
  const poolsDir = path.join(repo.artifact, '00-network', 'pools');
  const readPool = (file: string): Record<string, unknown> =>
    JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  const writePool = (file: string, doc: Record<string, unknown>): void => {
    fs.writeFileSync(file, JSON.stringify(doc, null, 2) + '\n');
  };
  const topicsPath = path.join(poolsDir, 'qa-topics.json');
  const questionsPath = path.join(poolsDir, 'qa-questions.json');
  if (mode === 'undersized') {
    const topics = readPool(topicsPath);
    topics.topics = (topics.topics as string[]).slice(0, 1);
    writePool(topicsPath, topics);
    const questions = readPool(questionsPath);
    questions.questions = (questions.questions as unknown[]).slice(0, 1);
    writePool(questionsPath, questions);
    return;
  }
  // Phrase keys must stay unique: poolPhraseKey strips digits, so every added
  // entry carries a distinct alphabetic token.
  const token = (index: number): string =>
    'abcdefghijklmnopqrstuvwxyz'[index % 26] + 'abcdefghijklmnopqrstuvwxyz'[Math.floor(index / 26) % 26];
  const topics = readPool(topicsPath);
  const addedTopics = Array.from({ length: 12 }, (_v, index) => 'Adequate ' + token(index) + ' topic');
  topics.topics = [...(topics.topics as string[]), ...addedTopics];
  writePool(topicsPath, topics);
  const questions = readPool(questionsPath);
  const addedQuestions = addedTopics.flatMap((topic, topicIndex) =>
    Array.from({ length: 18 }, (_v, questionIndex) => ({
      group: topic,
      slug: 'adequate-' + token(topicIndex * 18 + questionIndex) + '-question',
      question: 'Adequate ' + token(topicIndex * 18 + questionIndex) + ' question?'
    }))
  );
  questions.questions = [...(questions.questions as unknown[]), ...addedQuestions];
  writePool(questionsPath, questions);
  const visit = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        visit(full);
        continue;
      }
      if (full === topicsPath || full === questionsPath) continue;
      const doc = readPool(full);
      const itemSources = doc.item_sources as Record<string, unknown> | undefined;
      for (const [key, value] of Object.entries(doc)) {
        if (key === 'item_sources' || !Array.isArray(value) || value.length === 0) continue;
        if (typeof value[0] === 'string') {
          const added = Array.from({ length: 12 }, (_v, index) => 'adequate-' + token(index) + '-' + entry.name.replace(/\.json$/, ''));
          doc[key] = [...value, ...added];
          if (itemSources !== undefined) {
            for (const item of added) {
              itemSources[item] = { observed_at: '2026-11-02', source_url: 'https://example.com/adequate' };
            }
          }
        } else if (entry.name === 'page-records.json') {
          doc[key] = [
            ...value,
            ...Array.from({ length: 24 }, (_v, index) => ({
              ...(value[index % value.length] as Record<string, unknown>),
              record_id: 'adequate-' + token(index) + '-record',
              slug: 'adequate-' + token(index) + '-record',
              title: 'Adequate ' + token(index) + ' Record'
            }))
          ];
        }
      }
      writePool(full, doc);
    }
  };
  visit(poolsDir);
}

function writePageFile(repo: RepoFixture, siteId: string, slug: string, kind: string, body: string): void {
  const pagePath = path.join(repo.artifact, siteId, '04-content', 'pages', slug + '.md');
  fs.mkdirSync(path.dirname(pagePath), { recursive: true });
  fs.writeFileSync(
    pagePath,
    serializeMarkdownDocument({
      slug,
      kind,
      _schema_version: '2.0.0',
      title: slug,
      meta_description: 'Description for ' + slug,
      schema_payload_path: '02-schema/schema.json',
      url_path: '/' + slug,
      _weaver_seed: 'seed',
      _weaver_skill_version: '0.1.0',
      _weave_run_id: 'run-1'
    }, body)
  );
}

function writeDilutorsJson(repo: RepoFixture, siteId: string, bySlug: Record<string, { url: string; title: string }[]>): void {
  writeJson(path.join(repo.artifact, siteId, '04-content', 'dilutors.json'), {
    schema_version: '0.1.0',
    site_id: siteId,
    mode: 'production',
    generated_at: NOW,
    dilutor_count_range: { min: 1, max: 10 },
    pages: Object.entries(bySlug).map(([slug, dilutors]) => ({
      slug,
      dilutors: dilutors.map((dilutor) => ({ ...dilutor, source: 'fresh', verified_at: NOW }))
    }))
  });
}

// The staged recorded network: marker ledger, recorded sitemaps, citations
// citing the swap target, page files and dilutors.json for the openers.
function stageRecordedNetwork(repo: RepoFixture, pools: 'undersized' | 'adequate'): void {
  writeConfig(repo);
  writeJson(path.join(repo.artifact, '00-network', 'providers.json'), buildProviders(
    { network_id: NETWORK_ID, observations: [] },
    JSON.parse(fs.readFileSync(configPath(repo), 'utf8')),
    {}
  ));
  writeLedger(repo);
  writeSitemaps(repo);
  writeCitations(repo);
  writePools(repo, pools);
  // Every sitemap page gets a body file: the openers scan 04-content/pages
  // for the failed URL across the whole recorded page set.
  for (const id of SITE_IDS) {
    const sitemap = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, id, '03-ia', 'sitemap.json'), 'utf8')
    ) as { pages: Array<{ slug: string; page_kind: string }> };
    for (const page of sitemap.pages) {
      writePageFile(repo, id, page.slug, page.page_kind, page.slug + ' body.\n');
    }
  }
  writePageFile(repo, 'site-1', 'water-heater-leaking', 'question_detail', 'Intro.\n\nSee [Old](' + OLD_URL + ') here.\n');
  writePageFile(repo, 'site-3', 'repair-costs', 'article', 'Intro.\n\nSee [Old](' + OLD_URL + ') here.\n');
  for (const id of SITE_IDS) {
    writeDilutorsJson(repo, id, { home: [{ url: NEW_A, title: 'A' }] });
  }
}

interface FitInputDoc {
  binding: { config_sha256: string; pages_sha256: string; citations_sha256: string };
  pages: Array<{ site_id: string; slug: string; display_title: string; page_kind: string; subject?: string; count: number }>;
  citations: Array<{ url: string; title: string }>;
}

const configPath = (repo: RepoFixture): string => path.join(repo.control, 'satellite-network-config.json');
const ledgerPath = (repo: RepoFixture): string => path.join(repo.control, 'ledger.json');
const net00 = (repo: RepoFixture): string => path.join(repo.artifact, '00-network');

function recordedPageList(repo: RepoFixture): Array<{ site_id: string; slug: string; seed: string; page_kind: string }> {
  return SITE_IDS.flatMap((siteId) => {
    const sitemap = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, siteId, '03-ia', 'sitemap.json'), 'utf8')
    ) as { seed: string; pages: Array<{ slug: string; page_kind: string }> };
    return sitemap.pages.map((page) => ({ site_id: siteId, slug: page.slug, seed: sitemap.seed, page_kind: page.page_kind }));
  });
}

function recordedPagesHash(repo: RepoFixture): string {
  return pagesHash(SITE_IDS.map((siteId) => ({
    site_id: siteId,
    status: 'drawn',
    sitemap: JSON.parse(fs.readFileSync(path.join(repo.artifact, siteId, '03-ia', 'sitemap.json'), 'utf8'))
  })) as never);
}

async function runFit(repo: RepoFixture, argv: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = '';
  let stderr = '';
  const code = await dilutorFitMain(argv, (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
  return { code, stdout, stderr };
}

async function runFacts(repo: RepoFixture, argv: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = '';
  let stderr = '';
  const code = await topicFactsMain(argv, (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
  return { code, stdout, stderr };
}

async function runPools(repo: RepoFixture, argv: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = '';
  let stderr = '';
  const code = await buildPoolsMain(argv, (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
  return { code, stdout, stderr };
}

const fitArgs = (repo: RepoFixture): string[] => ['--network-config', configPath(repo), '--output-dir', net00(repo)];

// Snapshot every input the recorded round trip must leave alone: config,
// each configured sitemap and the complete pools tree (paths plus bytes).
function inputBytes(repo: RepoFixture): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  const take = (file: string): void => {
    files.set(path.relative(repo.root, file), fs.readFileSync(file));
  };
  take(configPath(repo));
  for (const siteId of SITE_IDS) take(path.join(repo.artifact, siteId, '03-ia', 'sitemap.json'));
  const poolsDir = path.join(repo.artifact, '00-network', 'pools');
  const visit = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(full);
      else take(full);
    }
  };
  visit(poolsDir);
  return files;
}

function expectSameBytes(before: Map<string, Buffer>, after: Map<string, Buffer>): void {
  expect([...after.keys()].sort(), 'input file set changed').toEqual([...before.keys()].sort());
  for (const [file, bytes] of before) {
    expect(after.get(file)?.equals(bytes) ?? false, file + ' bytes changed').toBe(true);
  }
}

// Freeze the fit through the real producer: --freeze + --check on judgments
// covering every page of the just-written fit input.
async function freezeRecorded(repo: RepoFixture, input: FitInputDoc): Promise<void> {
  const judgmentsPath = path.join(repo.root, 'fit-judgments.json');
  const urls = input.citations.map((citation) => citation.url);
  fs.writeFileSync(judgmentsPath, JSON.stringify({
    pages: input.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, eligible: urls }))
  }, null, 2) + '\n');
  const freeze = await runFit(repo, ['--freeze', ...fitArgs(repo), '--judgments', judgmentsPath, '--now', NOW]);
  expect(freeze.code, 'freeze stderr: ' + freeze.stderr).toBe(0);
}

describe('recorded-fit-pages', () => {
  test('criterion 1: --preview lists recorded pages with recorded-seed counts; --freeze then --check prints OK', async () => {
    const repo = makeRepo();
    stageRecordedNetwork(repo, 'undersized');
    const outPath = path.join(repo.root, 'fit-input.json');
    const inputsBefore = inputBytes(repo);

    const preview = await runFit(repo, ['--preview', ...fitArgs(repo), '--out', outPath]);
    expect(preview.code, 'preview stderr: ' + preview.stderr).toBe(0);
    const input = JSON.parse(fs.readFileSync(outPath, 'utf8')) as FitInputDoc;

    const recorded = recordedPageList(repo);
    expect(input.pages.map((page) => page.site_id + '/' + page.slug)).toEqual(recorded.map((page) => page.site_id + '/' + page.slug));
    for (const [index, page] of input.pages.entries()) {
      const expected = digestMod(recorded[index].slug + '|' + recorded[index].seed, 4 - 2 + 1) + 2;
      expect(page.count, page.site_id + '/' + page.slug + ' count').toBe(expected);
      expect(page.display_title).toBe(
        (JSON.parse(fs.readFileSync(path.join(repo.artifact, recorded[index].site_id, '03-ia', 'sitemap.json'), 'utf8')) as { pages: Array<{ slug: string; display_title: string }> })
          .pages.find((entry) => entry.slug === recorded[index].slug)!.display_title
      );
    }
    // The digest must come from the recorded sitemap seed, not the live seed:
    // at least one page differs under siteSeed(configHash, site_id).
    const rawConfig = JSON.parse(fs.readFileSync(configPath(repo), 'utf8'));
    const liveSeedDiffers = recorded.some((page) => {
      const recordedCount = digestMod(page.slug + '|' + page.seed, 3) + 2;
      const liveCount = digestMod(page.slug + '|' + siteSeed(configHash(rawConfig), page.site_id), 3) + 2;
      return recordedCount !== liveCount;
    });
    expect(liveSeedDiffers, 'fixture must distinguish recorded from live seeds').toBe(true);

    await freezeRecorded(repo, input);
    const check = await runFit(repo, ['--check', ...fitArgs(repo)]);
    expect(check.code, 'check stderr: ' + check.stderr).toBe(0);
    expect(check.stdout).toContain('OK');

    // The recorded round trip writes only its own outputs: config, sitemaps
    // and pool bytes are untouched.
    expectSameBytes(inputsBefore, inputBytes(repo));
  });

  test('criterion 2: both openers pass the fit assertion on the criterion-1 artifact', async () => {
    const repo = makeRepo();
    stageRecordedNetwork(repo, 'undersized');
    const outPath = path.join(repo.root, 'fit-input.json');
    const preview = await runFit(repo, ['--preview', ...fitArgs(repo), '--out', outPath]);
    expect(preview.code, 'preview stderr: ' + preview.stderr).toBe(0);
    await freezeRecorded(repo, JSON.parse(fs.readFileSync(outPath, 'utf8')) as FitInputDoc);

    const swap = await runMain(predeployMain, [NETWORK_ID, OLD_URL], {
      repoRoot: repo.root,
      specRoot: path.join(repo.root, '.spec')
    });
    expect(swap.code, 'predeploy stderr: ' + swap.stderr).toBe(0);
    expect(swap.stderr).not.toContain('PLAN_FIT_STALE');

    const rebalance = await runMain(rebalanceMain, [NETWORK_ID], {
      repoRoot: repo.root,
      specRoot: path.join(repo.root, '.spec')
    });
    expect(rebalance.code, 'rebalance stderr: ' + rebalance.stderr).toBe(0);
    expect(rebalance.stderr).not.toContain('PLAN_FIT_STALE');
  });

  test('criterion 3a: marker plus missing sitemap halts naming site and file for fit and the opener', async () => {
    const repo = makeRepo();
    stageRecordedNetwork(repo, 'undersized');
    fs.rmSync(path.join(repo.artifact, 'site-2', '03-ia', 'sitemap.json'));

    const preview = await runFit(repo, ['--preview', ...fitArgs(repo), '--out', path.join(repo.root, 'fit-input.json')]);
    expect(preview.code).not.toBe(0);
    expect(preview.stderr).toContain('HALT');
    expect(preview.stderr).toContain('site-2');
    expect(preview.stderr).toContain('sitemap.json');

    // The opener's fit assertion needs the artifact present: freeze it on the
    // intact clone, then drop the sitemap.
    const intact = makeRepo();
    stageRecordedNetwork(intact, 'undersized');
    const outPath = path.join(intact.root, 'fit-input.json');
    const fitPreview = await runFit(intact, ['--preview', ...fitArgs(intact), '--out', outPath]);
    expect(fitPreview.code, 'preview stderr: ' + fitPreview.stderr).toBe(0);
    await freezeRecorded(intact, JSON.parse(fs.readFileSync(outPath, 'utf8')) as FitInputDoc);
    fs.cpSync(
      path.join(net00(intact), 'dilutor-eligibility.json'),
      path.join(net00(repo), 'dilutor-eligibility.json')
    );

    const swap = await runMain(predeployMain, [NETWORK_ID, OLD_URL], {
      repoRoot: repo.root,
      specRoot: path.join(repo.root, '.spec')
    });
    expect(swap.code).not.toBe(0);
    expect(swap.stderr).toContain('HALT');
    expect(swap.stderr).toContain('site-2');
    expect(swap.stderr).toContain('sitemap.json');
  });

  test('criterion 3a2: corrupt sitemap also halts naming site and file', async () => {
    const repo = makeRepo();
    stageRecordedNetwork(repo, 'undersized');
    fs.writeFileSync(path.join(repo.artifact, 'site-3', '03-ia', 'sitemap.json'), '{not json');

    const preview = await runFit(repo, ['--preview', ...fitArgs(repo), '--out', path.join(repo.root, 'fit-input.json')]);
    expect(preview.code).not.toBe(0);
    expect(preview.stderr).toContain('HALT');
    expect(preview.stderr).toContain('site-3');
    expect(preview.stderr).toContain('sitemap.json');
  });

  test('criterion 3b: a ledger without a completed network-plan previews the draw, not the recorded pages', async () => {
    const repo = makeRepo();
    stageRecordedNetwork(repo, 'adequate');
    writeLedger(repo, []);
    writeBoundOwnership(configPath(repo), net00(repo));
    await seedDrawnAboutTitles(configPath(repo), net00(repo));

    // replan-fit-selection: the prospective draw is the 'plan' selection.
    const bound = await boundFitInput(configPath(repo), net00(repo), ledgerPath(repo), 'plan');
    const drawn = bound.input.pages.map((page) => page.site_id + '/' + page.slug);
    const recorded = recordedPageList(repo).map((page) => page.site_id + '/' + page.slug);
    expect(drawn.length, 'draw must produce pages on adequate pools').toBeGreaterThan(0);
    expect(drawn).not.toEqual(recorded);
  });

  test('criterion 3c: a failed replan entry after a completed one keeps the network recorded', async () => {
    const repo = makeRepo();
    stageRecordedNetwork(repo, 'undersized');
    writeLedger(repo, [planEntry('completed', NOW), planEntry('failed', '2026-11-03T00:00:00Z')]);

    const bound = await boundFitInput(configPath(repo), net00(repo), ledgerPath(repo), 'recorded');
    const recorded = recordedPageList(repo).map((page) => page.site_id + '/' + page.slug);
    expect(bound.input.pages.map((page) => page.site_id + '/' + page.slug)).toEqual(recorded);
    expect(bound.input.binding.pages_sha256).toBe(recordedPagesHash(repo));
  });

  test('criterion 3d: build-pools --check on adequate pools binds the recorded verdict', async () => {
    const repo = makeRepo();
    stageRecordedNetwork(repo, 'adequate');
    // Seed the bound facts artifact through the producer helper, then write
    // eligibility bound to the recorded sitemap pages directly — the artifact
    // the leaf's recorded --freeze produces. Under the old draw-bound check
    // this reads STALE pages; under the recorded selection it is bound.
    await writeEligibility(configPath(repo), net00(repo), ledgerPath(repo), NOW, undefined, 'recorded');
    const rawConfig = JSON.parse(fs.readFileSync(configPath(repo), 'utf8')) as Record<string, unknown>;
    const citationsBytes = fs.readFileSync(path.join(net00(repo), 'citations.json'));
    const urls = (JSON.parse(citationsBytes.toString('utf8')) as { citations: Array<{ url: string }> }).citations.map((citation) => citation.url);
    writeJson(path.join(net00(repo), 'dilutor-eligibility.json'), {
      schema_version: '1.0.0',
      network_id: NETWORK_ID,
      generated_at: NOW,
      binding: {
        config_sha256: configHash(rawConfig),
        pages_sha256: recordedPagesHash(repo),
        citations_sha256: sha256(citationsBytes)
      },
      pages: recordedPageList(repo).map((page) => ({ site_id: page.site_id, slug: page.slug, eligible: urls }))
    });

    const check = await runPools(repo, [...fitArgs(repo), '--check']);
    expect(check.code, 'check output: ' + check.stdout + check.stderr).toBe(0);
    expect(check.stdout).toContain('OK');
  });

  test('criterion 4: topic-facts --preview binds the recorded pages instead of failing the redraw', async () => {
    const repo = makeRepo();
    stageRecordedNetwork(repo, 'undersized');
    const outPath = path.join(repo.root, 'topic-facts-input.json');

    const preview = await runFacts(repo, ['--preview', ...fitArgs(repo), '--out', outPath]);
    expect(preview.code, 'facts preview stderr: ' + preview.stderr).toBe(0);
    const input = JSON.parse(fs.readFileSync(outPath, 'utf8')) as {
      binding: { pages_sha256: string };
      topic_pages: Array<{ site_id: string; slug: string }>;
    };
    const recorded = new Set(recordedPageList(repo).map((page) => page.site_id + '/' + page.slug));
    for (const page of input.topic_pages) {
      expect(recorded.has(page.site_id + '/' + page.slug), page.site_id + '/' + page.slug + ' not a recorded page').toBe(true);
    }
    expect(input.binding.pages_sha256).toBe(recordedPagesHash(repo));
  });

  test('criterion 5: a fresh plan refuses a fit bound to other pages', async () => {
    const project = createTempProjectRoot('recorded-fit-fresh-');
    projects.push(project);
    const ctx: Ctx = {
      runRoot: project.root,
      artifactRoot: path.join(project.root, 'seo/satellite-network', FIXTURE_NETWORK_ID),
      controlRoot: path.join(project.root, '.spec/workspaces/seo/satellite-network', FIXTURE_NETWORK_ID),
      report: []
    };
    resetRepoRootCache();
    try {
      seedRun(ctx);
      await execNetworkInit(ctx);
      await execProviderBuild(ctx);
      await execPoolBuild(ctx);
      await execDilutorFit(ctx);
      // Fabricate the stale-fit state: eligibility bound to a pages hash this
      // network never drew. The fresh gate must refuse it by name.
      const eligibilityPath = path.join(ctx.artifactRoot, '00-network', 'dilutor-eligibility.json');
      const file = JSON.parse(fs.readFileSync(eligibilityPath, 'utf8')) as { binding: { pages_sha256: string } };
      file.binding.pages_sha256 = '0'.repeat(64);
      fs.writeFileSync(eligibilityPath, JSON.stringify(file, null, 2) + '\n');
      await expect(execNetworkPlan(ctx)).rejects.toThrow('PLAN_FIT_STALE');
    } finally {
      project.cleanup();
      resetRepoRootCache();
    }
  });
});
