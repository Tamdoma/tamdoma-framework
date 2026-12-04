// Page-records end-to-end (plan C9): the real chain on a self-contained fixture
// network under os.tmpdir(). build-pools.main freezes pools from observations,
// init.runInit seeds the ledger, network-plan.runPlan runs generateSitemap per
// affected site, then the real prepare-briefs.ts runs as a spawned script with
// CLAUDE_PROJECT_DIR plus TAMDOMA_TEST_SPEC_ROOT pointed at the run (the env
// pattern of prepare-briefs-live-plan.test.ts). A read-only peer ordered after
// the affected sites is staged from fixture bytes and an open update cycle
// keeps the ledger marking it unaffected; its tree stays byte-identical while
// affected sites draw around its record_ids.

import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { main as buildPoolsMain } from '../../arch-discover-providers/scripts/build-pools';
import { createTempProjectRoot, type TempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { writeAllEligible } from '../../arch-discover-providers/test/fit-helpers';
import { readFrozenStock, wholeKindRows, writeBoundOwnership } from '../../arch-discover-providers/test/ownership-helpers';
import type { TopicOwnershipRow } from '../../../workspaces/seo/satellite-network/lib/topic-ownership';
import { runInit, type InitDeps } from '../../arch-plan-satellite-network/scripts/init';
import { memoryHostingLedger } from '../../_shared/libraries/hosting-ledger/index';
import { runPlan } from '../../arch-plan-satellite-network/scripts/network-plan';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { updateNetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { openUpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { trap } from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import type { PageRecord } from '../../../workspaces/seo/satellite-network/lib/page-records';
import { writeDirectionForSite } from '../../write-satellite-content/test/direction-fixture';
import { seedDrawnAboutTitles } from '../../arch-discover-providers/test/about-titles-helpers';

const WORKTREE = resolve(import.meta.dir, '..', '..', '..', '..');
const FIXTURES = join(import.meta.dir, 'fixtures', 'page-records');
const PREP = join(WORKTREE, '.claude', 'skills', 'write-satellite-content', 'scripts', 'prepare-briefs.ts');
const NETWORK_ID = 'page-records-e2e-2026-q1';
const NOW = '2026-09-28T12:00:00.000Z';
const NOW_RERUN = '2026-09-29T12:00:00.000Z';
const PEER_ID = 'site-5';
const AFFECTED = ['site-1', 'site-2', 'site-3', 'site-4'];
const RECORD_CHILD_PARENT: Record<string, string> = { article: 'topic_hub', comparison: 'topn_list' };
const ARCHETYPE_TOKENS = [
  'family-owned', 'clinical', 'editorial', 'local-expert', 'luxury', 'eco', 'pragmatic',
  'disruptor', 'master-practitioner', 'patient-teacher', 'field-veteran', 'methodical-diagnostician'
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

// Observation entries carry source fields but no record_id; build-pools mints
// record_id from the slug when it freezes the pool.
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

interface ObsDoc {
  network_id: string;
  page_records: RecordObservation[];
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

function walkFiles(root: string, base = ''): string[] {
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    return entry.isDirectory() ? walkFiles(path, join(base, entry.name)) : statSync(path).isFile() ? [join(base, entry.name)] : [];
  });
}

// Sorted path+content digest of a tree; equal digest means zero bytes moved.
function treeHash(root: string): string {
  const hash = createHash('sha256');
  for (const rel of walkFiles(root)) {
    hash.update(rel);
    hash.update(readFileSync(join(root, rel)));
  }
  return hash.digest('hex');
}

function recordIds(sitemapPath: string): Set<string> {
  return new Set(
    readJson<SitemapDoc>(sitemapPath).pages
      .map((page) => page.record_id)
      .filter((id): id is string => id !== undefined)
  );
}

// The staged peer's fixture pages hold whole record groups, so the peer owns
// those groups and site-1/site-2 alternate over the remaining info groups.
function peerFixtureRows(configPath: string, net00: string, peerSitemapPath: string): TopicOwnershipRow[] {
  const stock = readFrozenStock(net00);
  const groupOf = new Map(stock.records.map((entry) => [entry.record_id, entry.group]));
  const peerGroups = new Set([...recordIds(peerSitemapPath)].map((id) => groupOf.get(id) as string));
  const infoKinds = ['topic_hub', 'article'];
  const restGroups = [...new Set(stock.records.filter((entry) => entry.page_kind === 'topic_hub' && !peerGroups.has(entry.group)).map((entry) => entry.group))];
  const ownerOf = (group: string): string => peerGroups.has(group) ? PEER_ID : restGroups.indexOf(group) % 2 === 0 ? 'site-1' : 'site-2';
  const infoIds = (siteId: string): string[] => stock.records
    .filter((entry) => infoKinds.includes(entry.page_kind) && ownerOf(entry.group) === siteId)
    .map((entry) => entry.record_id);
  return wholeKindRows(configPath, net00).map((row) =>
    [PEER_ID, 'site-1', 'site-2'].includes(row.site_id) ? { ...row, record_ids: infoIds(row.site_id) } : row);
}

function copyPeerFixtures(runArtifactRoot: string): void {
  for (const rel of ['01-persona/persona.json', '03-ia/sitemap.json', '04-content/link-plan.json', '04-content/dilutors.json']) {
    const dst = join(runArtifactRoot, PEER_ID, rel);
    mkdirSync(dirname(dst), { recursive: true });
    copyFileSync(join(FIXTURES, 'sites', PEER_ID, rel), dst);
  }
}

describe('page-records end-to-end (plan C9)', () => {
  test('real chain: pools, init, plan, briefs, peer exclusion, rerun identity', async () => {
    // mkdtemp, never a fixed name: macOS /var -> /private/var symlink needs realpath.
    const runRoot = realpathSync(mkdtempSync(join(tmpdir(), 'page-records-e2e-')));
    const artifactRoot = join(runRoot, 'seo', 'satellite-network', NETWORK_ID);
    const controlRoot = join(runRoot, '.spec', 'workspaces', 'seo', 'satellite-network', NETWORK_ID);
    const configPath = join(controlRoot, 'satellite-network-config.json');
    console.log('page-records e2e temp run:', runRoot);

    const prevProjectDir = process.env.CLAUDE_PROJECT_DIR;
    const prevSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
    const prevCwd = process.cwd();
    const untrap = trap();
    try {
      symlinkSync(join(WORKTREE, '.claude'), join(runRoot, '.claude'), 'dir');
      mkdirSync(controlRoot, { recursive: true });
      mkdirSync(join(artifactRoot, '00-network'), { recursive: true });
      copyFileSync(join(FIXTURES, 'control', 'satellite-network-config.json'), configPath);
      // init freezes one distinct hosting account per site; the pool lands on
      // the run copy only, keeping the committed fixture label-free for the
      // negatives' unmodified build-pools boundary.
      const runConfig = readJson<Record<string, unknown>>(configPath);
      runConfig.infrastructure = {
        ...(runConfig.infrastructure as Record<string, unknown>),
        cf_hosting_pool: (runConfig.sites as unknown[]).map((_site, index) => ({
          cf_hosting_label: 'cf-pages-' + String.fromCharCode(97 + index),
          account_id: '000000000000000000000000000000' + String(index + 1).padStart(2, '0'),
          account_id_env: 'CF_PAGES_' + String.fromCharCode(65 + index) + '_ACCOUNT_ID',
          api_token_env: 'CF_PAGES_' + String.fromCharCode(65 + index) + '_API_TOKEN'
        }))
      };
      writeFileSync(configPath, JSON.stringify(runConfig, null, 2) + '\n');
      copyFileSync(join(FIXTURES, '00-network', 'providers.json'), join(artifactRoot, '00-network', 'providers.json'));
      // research-worker-commands cutover: the script refuses path arguments
      // outside the run root, so the observations input is staged inside it.
      copyFileSync(join(FIXTURES, '00-network', 'pool-observations.json'), join(artifactRoot, '00-network', 'pool-observations.json'));
      process.env.CLAUDE_PROJECT_DIR = runRoot;
      process.env.TAMDOMA_TEST_SPEC_ROOT = join(runRoot, '.spec');
      resetRepoRootCache();
      process.chdir(runRoot);

      let poolStderr = '';
      const poolCode = await buildPoolsMain(
        [
          '--network-config', configPath,
          '--observations', join(artifactRoot, '00-network', 'pool-observations.json'),
          '--output-dir', join(artifactRoot, '00-network')
        ],
        () => undefined,
        (chunk) => { poolStderr += chunk; }
      );
      expect(poolCode, 'build-pools exit ' + poolCode + ': ' + poolStderr).toBe(0);

      const ledgerPath = await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
      writeBoundOwnership(configPath, join(artifactRoot, '00-network'));
      await seedDrawnAboutTitles(configPath, join(artifactRoot, '00-network'));
      await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });

      // Prep's direction step, played by the hand-written fixture files.
      for (const siteId of (readJson<{ sites: { site_id: string }[] }>(configPath)).sites.map((site) => site.site_id)) {
        writeDirectionForSite(artifactRoot, siteId);
      }
      // prepare-briefs as the real spawned script; its batch-lane resolves REPO
      // via git rev-parse, so the run root needs git init (live-plan pattern).
      const git = Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: runRoot, stdout: 'pipe', stderr: 'pipe' });
      expect(git.exitCode, 'git init failed: ' + git.stderr.toString()).toBe(0);
      const prep = Bun.spawnSync({
        cmd: [process.execPath, PREP, NETWORK_ID],
        cwd: runRoot,
        env: { ...process.env, CLAUDE_PROJECT_DIR: runRoot, TAMDOMA_TEST_SPEC_ROOT: join(runRoot, '.spec') },
        stdout: 'pipe',
        stderr: 'pipe'
      });
      expect(prep.exitCode, 'prepare-briefs exit ' + prep.exitCode + ': ' + prep.stderr.toString() + prep.stdout.toString()).toBe(0);

      // Briefs were written from the run-1 sitemaps; snapshot those pages for
      // the subject/title assertions before the cycle run redraws them.
      const run1Sitemaps = new Map<string, SitemapDoc>();
      for (const siteId of AFFECTED) {
        run1Sitemaps.set(siteId, readJson<SitemapDoc>(join(artifactRoot, siteId, '03-ia', 'sitemap.json')));
      }

      // The ledger marks the peer unaffected: an open cycle covers the other
      // four sites, then fixture bytes replace the peer's generated artifacts
      // (the network-plan.test.ts staging pattern) before the exclusion run.
      copyPeerFixtures(artifactRoot);
      writeBoundOwnership(configPath, join(artifactRoot, '00-network'),
        peerFixtureRows(configPath, join(artifactRoot, '00-network'), join(artifactRoot, PEER_ID, '03-ia', 'sitemap.json')));
      await seedDrawnAboutTitles(configPath, join(artifactRoot, '00-network'));
      // predeploy-replan-route: an open cycle is not deployment evidence.
      // Completed 09-deploy entries anchor the cycle sites as live, so the
      // rerun takes the update route and the peer stays unaffected.
      await updateNetworkLedger(ledgerPath, (ledger) => ({
        ...ledger,
        phase_log: [
          ...ledger.phase_log,
          ...AFFECTED.map((site_id) => ({
            phase: '09-deploy',
            site_id,
            started_at: NOW,
            completed_at: NOW,
            status: 'completed',
            input_hash: 'e'.repeat(64),
            output_hash: 'f'.repeat(64),
            deliverables: [] as string[],
            error: null
          }))
        ]
      }));
      await updateNetworkLedger(ledgerPath, (ledger) =>
        openUpdateCycle(ledger, {
          cycle_id: 'cycle-1',
          opened_at: NOW_RERUN,
          sites: AFFECTED.map((site_id) => ({
            site_id,
            suggestions_sha256: 'a'.repeat(64),
            baseline_revision: 'b'.repeat(64),
            baseline_dist_tree_hash: 'c'.repeat(64),
            ideas: [],
            state: 'open' as const
          })),
          gate_intent: null
        })
      );

      const peerDir = join(artifactRoot, PEER_ID);
      const peerHash = treeHash(peerDir);
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
      expect(treeHash(peerDir), 'unaffected peer bytes must stay identical across the run').toBe(peerHash);

      const artifactHash = treeHash(artifactRoot);
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
      expect(treeHash(artifactRoot), 'a second identical run must be hash-identical').toBe(artifactHash);
      expect(treeHash(peerDir), 'unaffected peer bytes must stay identical across the rerun').toBe(peerHash);

      // Disjoint record_id/slug/title ownership plus group-matched parents.
      const frozenRecords = readJson<{ records: PageRecord[] }>(join(artifactRoot, '00-network', 'pools', 'page-records.json')).records;
      const recordById = new Map(frozenRecords.map((record) => [record.record_id, record]));
      const peerSitemapPath = join(artifactRoot, PEER_ID, '03-ia', 'sitemap.json');
      const peerIds = recordIds(peerSitemapPath);
      expect(peerIds.size, 'the peer fixture sitemap must hold record_ids').toBeGreaterThan(0);

      const claimed = new Map<string, string>();
      const ownedSlugs = new Map<string, string>();
      const ownedTitles = new Map<string, string>();
      let recordPageCount = 0;
      let affectedRecordPages = 0;
      for (const siteId of [...AFFECTED, PEER_ID]) {
        const sitemap = readJson<SitemapDoc>(join(artifactRoot, siteId, '03-ia', 'sitemap.json'));
        const byUrl = new Map(sitemap.pages.map((page) => [page.url_path, page]));
        for (const page of sitemap.pages) {
          const tokens = page.slug.split('-');
          for (const banned of ARCHETYPE_TOKENS) {
            const parts = banned.split('-');
            const hit = tokens.some((_t, i) => parts.every((part, j) => tokens[i + j] === part));
            expect(hit, siteId + ' slug ' + page.slug + ' contains archetype token ' + banned).toBe(false);
          }
          if (page.record_id === undefined) continue;
          recordPageCount += 1;
          if (siteId !== PEER_ID) affectedRecordPages += 1;
          const record = recordById.get(page.record_id);
          expect(record, siteId + ' page ' + page.slug + ' references unknown record ' + page.record_id).toBeDefined();
          expect(page.slug, siteId + ' page slug must equal its record slug byte for byte').toBe(record!.slug);
          expect(page.subject, siteId + ' page ' + page.slug + ' missing record subject').toBe(record!.subject);
          expect(page.display_title, siteId + ' page ' + page.slug + ' title must be the record title').toBe(record!.title);
          expect(page.group, siteId + ' page ' + page.slug + ' missing record group').toBe(record!.group);
          const owner = claimed.get(page.record_id);
          expect(owner, 'record ' + page.record_id + ' drawn by both ' + owner + ' and ' + siteId).toBeUndefined();
          claimed.set(page.record_id, siteId);
          const priorSlug = ownedSlugs.get(page.slug);
          expect(priorSlug, 'slug ' + page.slug + ' drawn by both ' + priorSlug + ' and ' + siteId).toBeUndefined();
          ownedSlugs.set(page.slug, siteId);
          const priorTitle = ownedTitles.get(page.display_title);
          expect(priorTitle, 'title ' + page.display_title + ' drawn by both ' + priorTitle + ' and ' + siteId).toBeUndefined();
          ownedTitles.set(page.display_title, siteId);
          const parentKind = RECORD_CHILD_PARENT[page.page_kind];
          if (parentKind !== undefined) {
            const parent = byUrl.get(page.parent_url_path ?? '<none>');
            expect(parent, siteId + ' child ' + page.slug + ' has no parent page').toBeDefined();
            expect(parent!.page_kind, siteId + ' child ' + page.slug + ' parent kind').toBe(parentKind);
            expect(parent!.group, siteId + ' child ' + page.slug + ' parent group must match the child group').toBe(page.group);
          }
        }
      }
      expect(recordPageCount, 'record-backed pages should exist across affected sites').toBeGreaterThan(0);
      // local_qa (site-3) draws question pools, never page records; the record
      // kinds belong to the two info sites and the review site.
      for (const siteId of ['site-1', 'site-2', 'site-4']) {
        const ids = recordIds(join(artifactRoot, siteId, '03-ia', 'sitemap.json'));
        expect(ids.size, siteId + ' should draw record-backed pages').toBeGreaterThan(0);
        for (const id of ids) {
          expect(peerIds.has(id), siteId + ' must not redraw peer record ' + id).toBe(false);
        }
      }
      expect(recordIds(join(artifactRoot, 'site-3', '03-ia', 'sitemap.json')).size, 'local_qa draws no records').toBe(0);

      // Briefs carry the record subject plus title (run before the cycle
      // opened, so every sitemap page earned a brief).
      let briefsChecked = 0;
      for (const siteId of AFFECTED) {
        const sitemap = run1Sitemaps.get(siteId)!;
        for (const page of sitemap.pages) {
          if (page.record_id === undefined) continue;
          const brief = readJson<BriefDoc>(join(artifactRoot, siteId, '04-content', 'briefs', page.slug + '.json'));
          const record = recordById.get(page.record_id)!;
          expect(brief.subject, siteId + '/' + page.slug + ' brief must carry the record subject').toBe(record.subject);
          expect(brief.title, siteId + '/' + page.slug + ' brief must carry the record title').toBe(record.title);
          briefsChecked += 1;
        }
      }
      expect(briefsChecked, 'record-backed pages should all carry briefs').toBe(affectedRecordPages);
    } finally {
      process.chdir(prevCwd);
      untrap();
      if (prevProjectDir === undefined) delete process.env.CLAUDE_PROJECT_DIR;
      else process.env.CLAUDE_PROJECT_DIR = prevProjectDir;
      if (prevSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
      else process.env.TAMDOMA_TEST_SPEC_ROOT = prevSpecRoot;
      resetRepoRootCache();
    }
  }, 240000);
});

describe('pool-build negatives (plan C9 criterion 4)', () => {
  const OBS_PATH = join(FIXTURES, '00-network', 'pool-observations.json');
  const SRC = { source_url: 'https://research.example.com/mutant', observed_at: '2026-09-28' };

  // research-worker-commands cutover: the script refuses path arguments
  // outside the project and spec roots, so every negative run stages its
  // inputs inside one temp project root the env binds for the in-process run.
  let negativesProject: TempProjectRoot | null = null;
  function negativesRoot(): string {
    if (negativesProject === null) negativesProject = createTempProjectRoot('page-records-neg-root-');
    process.env.CLAUDE_PROJECT_DIR = negativesProject.root;
    process.env.TAMDOMA_TEST_SPEC_ROOT = join(negativesProject.root, '.spec');
    resetRepoRootCache();
    return negativesProject.root;
  }

  // Every negative mutates a clone of the valid fixture observations, then
  // runs the real build-pools.main against a copy of the fixture config.
  async function runMutated(prefix: string, mutate: (doc: ObsDoc) => void): Promise<{ code: number; stdout: string; stderr: string }> {
    const root = negativesRoot();
    const dir = mkdtempSync(join(root, prefix));
    mkdirSync(join(dir, '00-network'));
    copyFileSync(join(FIXTURES, '00-network', 'providers.json'), join(dir, '00-network', 'providers.json'));
    const configPath = join(dir, 'config.json');
    copyFileSync(join(FIXTURES, 'control', 'satellite-network-config.json'), configPath);
    const doc = structuredClone(readJson<ObsDoc>(OBS_PATH));
    mutate(doc);
    writeFileSync(join(dir, 'observations.json'), JSON.stringify(doc));
    let stdout = '';
    let stderr = '';
    const code = await buildPoolsMain(
      [
        '--network-config', configPath,
        '--observations', join(dir, 'observations.json'),
        '--output-dir', join(dir, '00-network')
      ],
      (chunk) => { stdout += chunk; },
      (chunk) => { stderr += chunk; }
    );
    return { code, stdout, stderr };
  }

  async function expectHalt(mutate: (doc: ObsDoc) => void, expected: { code: string; matches: RegExp[] }): Promise<void> {
    const { code, stderr } = await runMutated('neg-', mutate);
    expect(code, 'expected exit 1, stderr: ' + stderr).toBe(1);
    expect(stderr).toContain('HALT: ' + expected.code + ':');
    for (const match of expected.matches) expect(stderr).toMatch(match);
  }

  // research-counts: patterns and group counts print evidence on stdout and
  // the build exits 0.
  async function expectEvidence(mutate: (doc: ObsDoc) => void, expected: { matches: RegExp[] }): Promise<void> {
    const { code, stdout, stderr } = await runMutated('ev-', mutate);
    expect(code, 'expected exit 0, stderr: ' + stderr).toBe(0);
    for (const match of expected.matches) expect(stdout).toMatch(match);
  }

  test('dangling article group names the child slug and group', async () => {
    await expectHalt((doc) => {
      doc.page_records.push({
        subject: 'orphan plumbing topic', title: 'Orphan Plumbing Topic',
        slug: 'orphan-plumbing-topic', group: 'Missing Group', page_kind: 'article', route_key: 'default', ...SRC
      });
    }, { code: 'POOLS_SCHEMA_INVALID', matches: [/orphan-plumbing-topic/, /Missing Group/, /dangling/] });
  });

  test('duplicate record title halts case-insensitively', async () => {
    await expectHalt((doc) => {
      doc.page_records[9].title = doc.page_records[0].title.toUpperCase();
    }, { code: 'POOLS_SCHEMA_INVALID', matches: [/record title duplicates/i] });
  });

  // satellite-research-counts: a pattern hit on a record title is evidence at
  // the aggregate gate (V7 P14), not a per-record halt.
  test('formulaic record title builds with the hit printed as evidence', async () => {
    await expectEvidence((doc) => {
      doc.page_records[0].title = 'Top 7 Water Heaters';
    }, { matches: [/POOL_SMELL_EVIDENCE/, /formulaic pattern: Top 7 Water Heaters/] });
  });

  test('reserved record slug halts POOLS_SCHEMA_INVALID', async () => {
    await expectHalt((doc) => {
      doc.page_records[0].slug = 'sitemap';
    }, { code: 'POOLS_SCHEMA_INVALID', matches: [/sitemap/, /reserved/] });
  });

  test('combined records below summed need names file plus have plus need', async () => {
    await expectHalt((doc) => {
      const groups = ['Water Heaters', 'Drain Care', 'Emergency Leaks'];
      doc.page_records = [
        ...groups.map((group, index) => ({
          subject: 'short pool hub ' + index,
          title: 'Short Pool Hub ' + index, slug: 'short-pool-hub-' + index,
          group, page_kind: 'topic_hub' as const, route_key: 'default', ...SRC
        })),
        ...[0, 1, 2].flatMap((index) => groups.map((group) => ({
          subject: 'short pool child ' + index + ' ' + group,
          title: 'Short Pool Child ' + index + ' ' + group,
          slug: 'short-pool-child-' + index + '-' + group.toLowerCase().replace(/\s+/g, '-'),
          group, page_kind: 'article' as const, route_key: 'default', ...SRC
        })))
      ];
    }, { code: 'POOL_COUNT_INSUFFICIENT', matches: [/page-records\.json/, /have 12/, /need 39/] });
  });

  // satellite-research-counts: group minimums print the count as evidence
  // (V10 P17); a thin group still builds.
  test('topic_hub group below minimum builds and prints its count', async () => {
    await expectEvidence((doc) => {
      doc.page_records.push({
        subject: 'isolated sewer group', title: 'Isolated Sewer Group',
        slug: 'isolated-sewer-group', group: 'Sewer Lines', page_kind: 'topic_hub', route_key: 'default', ...SRC
      });
      doc.page_records.push({
        subject: 'lone sewer child', title: 'Lone Sewer Child',
        slug: 'lone-sewer-child', group: 'Sewer Lines', page_kind: 'article', route_key: 'default', ...SRC
      });
    }, { matches: [/POOLS_EVIDENCE/, /Sewer Lines/, /1 article records? below minimum 3/] });
  });
});
