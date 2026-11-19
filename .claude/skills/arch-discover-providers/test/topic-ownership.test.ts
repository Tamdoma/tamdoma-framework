// topic-ownership.test.ts: done-criteria 1-4 of topic-stock-contract, at the
// real pool build (build-pools.ts --ownership) and the shared preview
// (previewSiteDraws) called with the frozen ownership record.
//
// The network is the plumbing fixture network without its partner site:
// site-2 review_or_comparison, site-3 info_or_blog, site-4 local_qa. Its
// topical stock is replaced, inside the test, with labelled synthetic stock in
// three narrow themes per pair; each site owns one theme of its own kinds and
// the other two themes stay unowned surplus. The ownership binding is read
// from the pools a build without ownership froze over the same observations.

import { afterAll, expect, test } from 'bun:test';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { networkArtifactRoot, networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { slugify } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import { main as buildPoolsMain } from '../scripts/build-pools';
import { buildProviders } from '../scripts/build-providers';
import { configHash } from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { previewSiteDraws, type DrawPreview, type PreviewArgs } from '../../_shared/scripts/site-draws';
import { seedDrawnAboutTitles } from './about-titles-helpers';

const NETWORK_ID = 'topic-ownership-2026-q4';
const FIXTURE_ROOT = join(import.meta.dir, '../../../workspaces/seo/satellite-network/test/fixture-network');
const SOURCE = { source_url: 'https://pools.example.com/topic-ownership', observed_at: '2026-11-13' };

const project = createTempProjectRoot('topic-ownership-');
afterAll(() => project.cleanup());
resetRepoRootCache();
const controlRoot = networkControlRoot(NETWORK_ID);
const artifactRoot = networkArtifactRoot(NETWORK_ID);
const configPath = join(controlRoot, 'satellite-network-config.json');
const net00 = join(artifactRoot, '00-network');
const poolsDir = join(net00, 'pools');
const ownershipPath = join(net00, 'topic-ownership-judgments.json');
const frozenPath = join(poolsDir, 'topic-ownership.json');

const WORDS = ['alder', 'basil', 'cedar', 'delta', 'ember', 'fjord', 'garnet', 'harbor', 'indigo', 'juniper', 'kestrel', 'lumen', 'maple', 'nectar', 'orchid', 'pewter', 'quartz', 'russet'];
const THEMES = {
  info: ['Tank Heater', 'Sump Pump', 'Gas Line'],
  review: ['Pipe Relining', 'Hydro Jetting', 'Slab Leak'],
  qa: ['Frozen Pipes', 'Water Pressure', 'Septic Systems']
} as const;
const TOPIC_KINDS = new Set(['topic_hub', 'article', 'topn_list', 'comparison', 'topic_cluster', 'question_detail']);

interface RecordObservation {
  subject: string;
  title: string;
  slug: string;
  group: string;
  page_kind: string;
  route_key: string;
  source_url: string;
  observed_at: string;
}

interface QuestionObservation {
  question: string;
  slug: string;
  group: string;
  source_url: string;
  observed_at: string;
}

interface Stock {
  records: RecordObservation[];
  topics: string[];
  questions: QuestionObservation[];
}

interface OwnershipRow {
  site_id: string;
  record_ids: string[];
  qa_topics: string[];
  qa_question_slugs: string[];
}

interface Binding {
  config_sha256: string;
  page_records_sha256: string;
  qa_topics_sha256: string;
  qa_questions_sha256: string;
}

interface Ownership {
  _schema_version: '1.0.0';
  binding: Binding;
  sites: OwnershipRow[];
}

interface CliResult {
  code: number;
  stdout: string;
  stderr: string;
}

function record(kind: string, group: string, title: string): RecordObservation {
  return { subject: title.toLowerCase(), title, slug: slugify(title), group, page_kind: kind, route_key: 'default', ...SOURCE };
}

// Labelled synthetic stock. Per info theme: 4 hubs, 6 articles each. Per
// review theme: 4 top-N lists, 2 comparisons each. Per QA theme: 6 topics,
// 14 questions each. Any seeded count fits one theme; a theme is a strict
// subset of its kinds' stock.
function syntheticStock(): Stock {
  const records: RecordObservation[] = [];
  THEMES.info.forEach((theme) => {
    for (let hub = 0; hub < 4; hub += 1) {
      const group = theme + ' ' + WORDS[hub];
      records.push(record('topic_hub', group, theme + ' ' + WORDS[hub] + ' hub'));
      for (let article = 0; article < 6; article += 1) {
        records.push(record('article', group, theme + ' ' + WORDS[hub] + ' ' + WORDS[article + 4] + ' notes'));
      }
    }
  });
  THEMES.review.forEach((theme) => {
    for (let list = 0; list < 4; list += 1) {
      const group = theme + ' ' + WORDS[list];
      records.push(record('topn_list', group, theme + ' ' + WORDS[list] + ' crews'));
      for (let comparison = 0; comparison < 2; comparison += 1) {
        records.push(record('comparison', group, theme + ' ' + WORDS[list] + ' ' + WORDS[comparison + 10] + ' versus'));
      }
    }
  });
  const topics: string[] = [];
  const questions: QuestionObservation[] = [];
  THEMES.qa.forEach((theme) => {
    for (let topic = 0; topic < 6; topic += 1) {
      const name = theme + ' ' + WORDS[topic];
      topics.push(name);
      for (let question = 0; question < 14; question += 1) {
        const text = name + ' ' + WORDS[question + 4] + ' ' + String(question) + ' asked?';
        questions.push({ question: text, slug: slugify(name + ' ' + WORDS[question + 4] + ' q'), group: name, ...SOURCE });
      }
    }
  });
  return { records, topics, questions };
}

function stage(): Stock {
  process.env.CLAUDE_PROJECT_DIR = project.root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = join(project.root, '.spec');
  resetRepoRootCache();
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  cpSync(join(FIXTURE_ROOT, 'control'), controlRoot, { recursive: true });
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as { network_id: string; sites: Array<{ site_id: string }> };
  config.network_id = NETWORK_ID;
  config.sites = config.sites.filter((site) => site.site_id !== 'site-1');
  writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
  for (const rel of ['provider-observations.json', 'pool-observations.json']) {
    cpSync(join(FIXTURE_ROOT, '00-network', rel), join(net00, rel));
    const path = join(net00, rel);
    const doc = JSON.parse(readFileSync(path, 'utf8')) as { network_id?: string };
    doc.network_id = NETWORK_ID;
    writeFileSync(path, JSON.stringify(doc, null, 2) + '\n');
  }
  const stock = syntheticStock();
  const obsPath = join(net00, 'pool-observations.json');
  const obs = JSON.parse(readFileSync(obsPath, 'utf8')) as Record<string, unknown>;
  obs.page_records = stock.records;
  obs.qa_topics = stock.topics.map((value) => ({ value, ...SOURCE }));
  obs.qa_questions = stock.questions;
  writeFileSync(obsPath, JSON.stringify(obs, null, 2) + '\n');
  const providers = buildProviders(
    JSON.parse(readFileSync(join(net00, 'provider-observations.json'), 'utf8')),
    JSON.parse(readFileSync(configPath, 'utf8')),
    { minProviders: 8, operatorRanking: JSON.parse(readFileSync(join(FIXTURE_ROOT, '00-network', 'operator-ranking.json'), 'utf8')) }
  );
  writeFileSync(join(net00, 'providers.json'), stableJsonForHash(providers as never), 'utf8');
  return stock;
}

async function buildPools(ownership?: string): Promise<CliResult> {
  let stdout = '';
  let stderr = '';
  const code = await buildPoolsMain(
    [
      '--network-config', configPath,
      '--observations', join(net00, 'pool-observations.json'),
      '--output-dir', net00,
      ...(ownership === undefined ? [] : ['--ownership', ownership])
    ],
    (chunk) => { stdout += chunk; },
    (chunk) => { stderr += chunk; }
  );
  return { code, stdout, stderr };
}

// The binding a judgment over the frozen stock carries: the config hash and
// the hashes of the three stock files the pool build froze.
function frozenBinding(): Binding {
  const fileHash = (name: string): string => sha256(readFileSync(join(poolsDir, name)));
  return {
    config_sha256: configHash(JSON.parse(readFileSync(configPath, 'utf8'))),
    page_records_sha256: fileHash('page-records.json'),
    qa_topics_sha256: fileHash('qa-topics.json'),
    qa_questions_sha256: fileHash('qa-questions.json')
  };
}

// Theme 0 of each pair belongs to its site; rows carry empty lists for kinds
// the site lacks.
function themedRows(stock: Stock): OwnershipRow[] {
  const recordIdsOf = (themes: readonly string[]): string[] =>
    stock.records.filter((entry) => entry.group.startsWith(themes[0] + ' ')).map((entry) => entry.slug);
  const qaTopics = stock.topics.filter((topic) => topic.startsWith(THEMES.qa[0] + ' '));
  return [
    { site_id: 'site-2', record_ids: recordIdsOf(THEMES.review), qa_topics: [], qa_question_slugs: [] },
    { site_id: 'site-3', record_ids: recordIdsOf(THEMES.info), qa_topics: [], qa_question_slugs: [] },
    {
      site_id: 'site-4',
      record_ids: [],
      qa_topics: qaTopics,
      qa_question_slugs: stock.questions.filter((entry) => qaTopics.includes(entry.group)).map((entry) => entry.slug)
    }
  ];
}

function writeOwnership(binding: Binding, sites: OwnershipRow[]): string {
  const doc: Ownership = { _schema_version: '1.0.0', binding, sites };
  writeFileSync(ownershipPath, JSON.stringify(doc, null, 2) + '\n');
  return ownershipPath;
}

function previewArgs(): PreviewArgs {
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as PreviewArgs['config'];
  return {
    config: {
      ...config,
      dilutor_count_range: config.dilutor_count_range ?? { min: 0, max: 0 },
      per_site_overrides: config.per_site_overrides ?? []
    },
    config_hash: configHash(config),
    artifact_root: artifactRoot,
    ledger: null
  };
}

function readFrozen(): Ownership {
  return JSON.parse(readFileSync(frozenPath, 'utf8')) as Ownership;
}

async function preview(ownership?: Ownership): Promise<DrawPreview> {
  const args = previewArgs();
  return previewSiteDraws(ownership === undefined ? args : ({ ...args, ownership } as PreviewArgs));
}

// Plan D1: only a live network draws with no record, so the theme-blind draw
// is the live path.
async function livePreview(): Promise<DrawPreview> {
  return previewSiteDraws({ ...previewArgs(), live: true });
}

// The topical pages of one drawn site, each with the id the ownership names.
function topicalIds(preview: DrawPreview, siteId: string): Array<{ kind: string; id: string; list: keyof OwnedLists }> {
  const site = preview.sites.find((entry) => entry.site_id === siteId);
  expect(site?.status, siteId + ' should draw: ' + JSON.stringify(site?.failure?.code)).toBe('drawn');
  return site!.sitemap!.pages.filter((page) => TOPIC_KINDS.has(page.page_kind)).map((page) =>
    page.page_kind === 'topic_cluster'
      ? { kind: page.page_kind, id: page.group as string, list: 'qa_topics' as const }
      : page.page_kind === 'question_detail'
        ? { kind: page.page_kind, id: page.slug, list: 'qa_question_slugs' as const }
        : { kind: page.page_kind, id: page.record_id as string, list: 'record_ids' as const });
}

type OwnedLists = Omit<OwnershipRow, 'site_id'>;

// Criterion 1's check: every topical page of every site comes from that
// site's owned set, and no id appears on two sites.
function ownedViolations(preview: DrawPreview, ownership: Ownership): string[] {
  const violations: string[] = [];
  const holder = new Map<string, string>();
  for (const row of ownership.sites) {
    for (const page of topicalIds(preview, row.site_id)) {
      if (!row[page.list].includes(page.id)) violations.push(row.site_id + ' ' + page.kind + ' ' + page.id + ' is not owned');
      const key = page.list + '/' + page.id;
      const other = holder.get(key);
      if (other !== undefined && other !== row.site_id) violations.push(page.id + ' is on ' + other + ' and ' + row.site_id);
      holder.set(key, row.site_id);
    }
  }
  return violations;
}

function kindCounts(preview: DrawPreview): Record<string, Record<string, number>> {
  return Object.fromEntries(preview.sites.map((site) => [
    site.site_id,
    (site.sitemap?.pages ?? []).reduce<Record<string, number>>((counts, page) => {
      counts[page.page_kind] = (counts[page.page_kind] ?? 0) + 1;
      return counts;
    }, {})
  ]));
}

function previewBytes(preview: DrawPreview): string {
  return JSON.stringify(preview.sites.map((site) => ({
    site_id: site.site_id,
    status: site.status,
    sitemap: site.sitemap,
    record_draws: site.record_draws,
    dilutor_counts: site.dilutor_counts
  })));
}

function treeBytes(root: string): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (dir: string, rel: string): void => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      const key = rel === '' ? entry.name : rel + '/' + entry.name;
      if (entry.isDirectory()) walk(path, key);
      else out.set(key, readFileSync(path, 'utf8'));
    }
  };
  walk(root, '');
  return out;
}

// Stage, freeze the stock without ownership, and return the stock with the
// binding of the frozen files.
async function frozenStock(): Promise<{ stock: Stock; binding: Binding }> {
  const stock = stage();
  const plain = await buildPools();
  expect(plain.code, 'the synthetic stock must build without ownership: ' + plain.stderr).toBe(0);
  // Identity draws ignore ownership, so the live draw names the titles.
  await seedDrawnAboutTitles(configPath, net00, { ...previewArgs(), live: true });
  return { stock, binding: frozenBinding() };
}

test('criterion 1: the owned pool build and the shared preview give each site only its own topical stock with the seeded counts; the live theme-blind draw fails the same check', async () => {
  const { stock, binding } = await frozenStock();
  const built = await buildPools(writeOwnership(binding, themedRows(stock)));
  expect(built.code, 'the owned build must pass: ' + built.stderr).toBe(0);
  expect(existsSync(frozenPath), 'the build must freeze pools/topic-ownership.json').toBe(true);
  const frozen = readFrozen();
  expect(frozen.binding).toEqual(binding);

  const owned = await preview(frozen);
  expect(ownedViolations(owned, frozen)).toEqual([]);
  for (const row of frozen.sites) {
    const site = owned.sites.find((entry) => entry.site_id === row.site_id)!;
    expect(topicalIds(owned, row.site_id).length, row.site_id + ' should draw topical pages').toBeGreaterThan(0);
    expect(site.status).toBe('drawn');
  }

  expect(previewBytes(await preview()), 'a not-live preview with no record passed draws from the frozen record').toBe(previewBytes(owned));
  const bypassed = await livePreview();
  expect(kindCounts(owned), 'ownership must keep the seeded counts').toEqual(kindCounts(bypassed));
  expect(ownedViolations(bypassed, frozen).length, 'the theme-blind draw must fail the ownership check').toBeGreaterThan(0);
});

test('criterion 2: reordered id lists give a byte-identical preview and frozen record', async () => {
  const { stock, binding } = await frozenStock();
  const rows = themedRows(stock);
  expect((await buildPools(writeOwnership(binding, rows))).code).toBe(0);
  const frozenBytes = readFileSync(frozenPath, 'utf8');
  const first = previewBytes(await preview(readFrozen()));

  const reordered = [...rows].reverse().map((row) => ({
    site_id: row.site_id,
    record_ids: [...row.record_ids].reverse(),
    qa_topics: [...row.qa_topics].reverse(),
    qa_question_slugs: [...row.qa_question_slugs].reverse()
  }));
  rmSync(frozenPath);
  expect((await buildPools(writeOwnership(binding, reordered))).code).toBe(0);
  expect(readFileSync(frozenPath, 'utf8'), 'membership decides the frozen record, not list order').toBe(frozenBytes);
  // The ownership passed to the preview keeps the reordered lists, so the
  // draw itself must not depend on list order.
  const reorderedRecord: Ownership = { _schema_version: '1.0.0', binding, sites: reordered };
  expect(previewBytes(await preview(reorderedRecord))).toBe(first);
});

interface RefusalCase {
  name: string;
  code: string;
  names: string[];
  edit: (rows: OwnershipRow[], binding: Binding, stock: Stock) => { rows: OwnershipRow[]; binding: Binding };
}

const site = (rows: OwnershipRow[], siteId: string): OwnershipRow => rows.find((row) => row.site_id === siteId)!;

const REFUSALS: RefusalCase[] = [
  {
    name: 'an unknown record id',
    code: 'TOPIC_OWNERSHIP_INVALID',
    names: ['site-3', 'no-such-record'],
    edit: (rows, binding) => {
      site(rows, 'site-3').record_ids.push('no-such-record');
      return { rows, binding };
    }
  },
  {
    name: 'an unknown QA topic',
    code: 'TOPIC_OWNERSHIP_INVALID',
    names: ['site-4', 'No Such Topic'],
    edit: (rows, binding) => {
      site(rows, 'site-4').qa_topics.push('No Such Topic');
      return { rows, binding };
    }
  },
  {
    name: 'an unknown question slug',
    code: 'TOPIC_OWNERSHIP_INVALID',
    names: ['site-4', 'no-such-question'],
    edit: (rows, binding) => {
      site(rows, 'site-4').qa_question_slugs.push('no-such-question');
      return { rows, binding };
    }
  },
  {
    name: 'a record id on two sites',
    code: 'TOPIC_OWNERSHIP_INVALID',
    names: ['site-2', 'site-3'],
    edit: (rows, binding) => {
      const shared = site(rows, 'site-3').record_ids[0];
      site(rows, 'site-2').record_ids.push(shared);
      return { rows, binding };
    }
  },
  {
    name: 'two QA topics emitting one slug on two sites',
    code: 'TOPIC_OWNERSHIP_INVALID',
    names: ['site-2', 'site-4'],
    edit: (rows, binding) => {
      site(rows, 'site-2').qa_topics.push('Frozen Pipes Álder');
      return { rows, binding };
    }
  },
  {
    name: 'a missing config site',
    code: 'TOPIC_OWNERSHIP_INVALID',
    names: ['site-2'],
    edit: (rows, binding) => ({ rows: rows.filter((row) => row.site_id !== 'site-2'), binding })
  },
  {
    name: 'a repeated site row',
    code: 'TOPIC_OWNERSHIP_INVALID',
    names: ['site-3'],
    edit: (rows, binding) => ({ rows: [...rows, { ...site(rows, 'site-3') }], binding })
  },
  {
    name: 'a binding to other page records',
    code: 'TOPIC_OWNERSHIP_STALE',
    names: ['page_records'],
    edit: (rows, binding) => ({ rows, binding: { ...binding, page_records_sha256: sha256('other stock') } })
  },
  {
    name: 'a binding to another config',
    code: 'TOPIC_OWNERSHIP_STALE',
    names: ['config'],
    edit: (rows, binding) => ({ rows, binding: { ...binding, config_sha256: sha256('other config') } })
  }
];

for (const refusal of REFUSALS) {
  test('criterion 3: the pool build refuses ' + refusal.name + ' with ' + refusal.code + ' before writing under pools/', async () => {
    const { stock, binding } = await frozenStock();
    // The QA topic sharing a slug with an owned topic exists in the stock,
    // so only the emitted-slug rule can refuse it.
    if (refusal.name.startsWith('two QA topics')) {
      const obsPath = join(net00, 'pool-observations.json');
      const obs = JSON.parse(readFileSync(obsPath, 'utf8')) as { qa_topics: Array<{ value: string }> };
      obs.qa_topics.push({ value: 'Frozen Pipes Álder', ...SOURCE });
      writeFileSync(obsPath, JSON.stringify(obs, null, 2) + '\n');
      rmSync(poolsDir, { recursive: true, force: true });
      expect((await buildPools()).code).toBe(0);
      const rebound = frozenBinding();
      const edited = refusal.edit(themedRows(stock), rebound, stock);
      const before = treeBytes(poolsDir);
      const result = await buildPools(writeOwnership(edited.binding, edited.rows));
      expect(result.code, 'build must refuse: ' + result.stdout).toBe(1);
      expect(result.stderr).toContain(refusal.code);
      for (const name of [...refusal.names, 'Frozen Pipes Álder']) expect(result.stderr).toContain(name);
      expect(treeBytes(poolsDir), 'no file under pools/ may change').toEqual(before);
      expect(existsSync(frozenPath)).toBe(false);
      return;
    }
    const edited = refusal.edit(themedRows(stock), binding, stock);
    const before = treeBytes(poolsDir);
    const result = await buildPools(writeOwnership(edited.binding, edited.rows));
    expect(result.code, 'build must refuse: ' + result.stdout).toBe(1);
    expect(result.stderr).toContain(refusal.code);
    for (const name of refusal.names) expect(result.stderr).toContain(name);
    expect(treeBytes(poolsDir), 'no file under pools/ may change').toEqual(before);
    expect(existsSync(frozenPath)).toBe(false);
  });
}

test('criterion 3: a missing or unreadable ownership file is refused before writing under pools/', async () => {
  await frozenStock();
  const before = treeBytes(poolsDir);
  const missing = await buildPools(join(net00, 'absent-ownership.json'));
  expect(missing.code).toBe(1);
  expect(missing.stderr).toContain('TOPIC_OWNERSHIP_MISSING');
  writeFileSync(ownershipPath, '{ not json');
  const unreadable = await buildPools(ownershipPath);
  expect(unreadable.code).toBe(1);
  expect(unreadable.stderr).toContain('TOPIC_OWNERSHIP_UNREADABLE');
  expect(treeBytes(poolsDir)).toEqual(before);
});

interface ShortCase {
  code: string;
  siteId: string;
  kind: string;
  // Returns the short row and the count on hand the refusal must print.
  shorten: (row: OwnershipRow, need: Record<string, number>, stock: Stock) => { row: OwnershipRow; have: number };
}

const recordsOf = (stock: Stock, kind: string, groups: string[]): string[] =>
  stock.records.filter((entry) => entry.page_kind === kind && groups.includes(entry.group)).map((entry) => entry.slug);

const SHORT: ShortCase[] = [
  {
    code: 'PAGE_RECORD_POOL_TOO_SMALL',
    siteId: 'site-3',
    kind: 'topic_hub',
    shorten: (row, need, stock) => {
      const groups = [...new Set(stock.records.filter((entry) => entry.page_kind === 'topic_hub' && row.record_ids.includes(entry.slug)).map((entry) => entry.group))];
      const kept = groups.slice(0, need.topic_hub - 1);
      return { row: { ...row, record_ids: [...recordsOf(stock, 'topic_hub', kept), ...recordsOf(stock, 'article', groups)] }, have: kept.length };
    }
  },
  {
    code: 'PAGE_RECORD_GROUP_CAPACITY',
    siteId: 'site-3',
    kind: 'article',
    shorten: (row, need, stock) => {
      const groups = [...new Set(stock.records.filter((entry) => entry.page_kind === 'topic_hub' && row.record_ids.includes(entry.slug)).map((entry) => entry.group))].slice(0, need.topic_hub);
      const inGroup = recordsOf(stock, 'article', groups).slice(0, need.article - 1);
      const otherTheme = stock.records.filter((entry) => entry.page_kind === 'article' && entry.group.startsWith(THEMES.info[1] + ' ')).map((entry) => entry.slug);
      return { row: { ...row, record_ids: [...recordsOf(stock, 'topic_hub', groups), ...inGroup, ...otherTheme] }, have: inGroup.length };
    }
  },
  {
    code: 'QA_TOPIC_POOL_TOO_SMALL',
    siteId: 'site-4',
    kind: 'topic_cluster',
    shorten: (row, need) => ({ row: { ...row, qa_topics: row.qa_topics.slice(0, need.topic_cluster - 1) }, have: need.topic_cluster - 1 })
  },
  {
    code: 'QA_QUESTION_POOL_TOO_SMALL',
    siteId: 'site-4',
    kind: 'question_detail',
    shorten: (row, need) => ({ row: { ...row, qa_question_slugs: row.qa_question_slugs.slice(0, need.question_detail - 1) }, have: need.question_detail - 1 })
  },
  {
    code: 'QA_TOPIC_GROUP_CAPACITY',
    siteId: 'site-4',
    kind: 'question_detail',
    shorten: (row, need, stock) => {
      const topics = row.qa_topics.slice(0, need.topic_cluster);
      const inGroup = stock.questions.filter((entry) => topics.includes(entry.group)).map((entry) => entry.slug).slice(0, need.question_detail - 1);
      const otherTheme = stock.questions.filter((entry) => entry.group.startsWith(THEMES.qa[1] + ' ')).map((entry) => entry.slug);
      return { row: { ...row, qa_topics: topics, qa_question_slugs: [...inGroup, ...otherTheme] }, have: inGroup.length };
    }
  }
];

for (const short of SHORT) {
  test('criterion 4: owned stock too small for the draw refuses POOL_DRAWS_FAILED with ' + short.code + ' naming site, page kind, need and have', async () => {
    const { stock, binding } = await frozenStock();
    const rows = themedRows(stock);
    // The seeded need is read from the sufficient owned draw of the same network.
    expect((await buildPools(writeOwnership(binding, rows))).code).toBe(0);
    const need = kindCounts(await preview(readFrozen()))[short.siteId];
    rmSync(frozenPath);
    const { row, have } = short.shorten(site(rows, short.siteId), need, stock);
    const result = await buildPools(writeOwnership(binding, rows.map((entry) => (entry.site_id === short.siteId ? row : entry))));
    expect(result.code, 'build must refuse: ' + result.stdout).toBe(1);
    expect(result.stderr).toContain('HALT: POOL_DRAWS_FAILED:');
    expect(result.stderr).toContain(`${short.siteId}: ${short.code} page_kind ${short.kind} need ${need[short.kind]} have ${have}`);
    expect(existsSync(frozenPath)).toBe(false);
  });
}
