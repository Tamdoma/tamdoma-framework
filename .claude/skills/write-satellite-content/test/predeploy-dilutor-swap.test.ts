// pre-deploy dilutor swap opener (brief done-criteria 1-3): on a never-deployed
// network the opener writes one open cycle entry per site with the no-baseline
// form, pending dilutor_refresh ideas on citing sites carrying the intersected
// eligible candidates, and nothing else; an empty candidate set halts before
// any ledger write; a second run for another URL appends into the open entries.
import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  serializeMarkdownDocument,
  sha256,
} from '../scripts/content-weaver-contract';
import { main as openerMain } from '../scripts/predeploy-dilutor-swap';
import {
  configHash,
  pagesHash,
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { affectedSites } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { snapshotTreeHash } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { runMain } from './run-in-process';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const FIXTURE_CONFIG = path.join(
  WORKTREE,
  '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'
);
const NETWORK_ID = 'predeploy-test-2026-10';
const OLD_URL = 'https://old.example/res';
const OLD2_URL = 'https://old.example/res-2';
const OTHER_URL = 'https://other.example/ref';
const NEW_A = 'https://new.example/a';
const NEW_B = 'https://new.example/b';
const NEW_C = 'https://new.example/c';

const tmpRoots: string[] = [];
afterEach(() => {
  while (tmpRoots.length > 0) fs.rmSync(tmpRoots.pop()!, { recursive: true, force: true });
});

interface RepoFixture {
  root: string;
  control: string;
  artifact: string;
}

function makeRepo(): RepoFixture {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'predeploy-swap-')));
  tmpRoots.push(root);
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

function writeConfig(repo: RepoFixture, siteIds: string[]): void {
  const template = JSON.parse(fs.readFileSync(FIXTURE_CONFIG, 'utf8')) as Record<string, unknown>;
  const siteTemplate = (template.sites as Record<string, unknown>[])[0];
  writeJson(path.join(repo.control, 'satellite-network-config.json'), {
    ...template,
    network_id: NETWORK_ID,
    sites: siteIds.map((id) => ({
      ...siteTemplate,
      site_id: id,
      target_city: 'Tucson',
      domain: { mode: 'new', preferred_name: id.replace('-', '') + '.example' }
    })),
    per_site_overrides: []
  });
}

function writeLedger(repo: RepoFixture, siteIds: string[], cycles: unknown[] | null): void {
  writeJson(path.join(repo.control, 'ledger.json'), {
    _schema_version: '0.4.0',
    network_id: NETWORK_ID,
    config_hash: 'confighash',
    current_state: 'building',
    created_at: '2026-10-01T00:00:00Z',
    updated_at: '2026-10-01T00:00:00Z',
    sites: siteIds.map((id) => ({
      site_id: id,
      site_type: 'info_or_blog',
      current_state: 'approved',
      artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/' + id,
      domain: { mode: 'new', name: id.replace('-', '') + '.example', status: 'purchased' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-10-01T00:00:00Z'
    })),
    phase_log: [],
    drip_history: null,
    teardown: null,
    indexing: null,
    operator_intents: null,
    update_cycles: cycles
  });
}

interface SitemapPageSpec {
  slug: string;
  page_kind?: string;
}

// The minimal sitemap set the schema accepts: a home root plus the staged
// pages the criterion names.
function writeSitemap(repo: RepoFixture, siteId: string, pages: SitemapPageSpec[]): void {
  writeJson(path.join(repo.artifact, siteId, '03-ia', 'sitemap.json'), {
    _schema_version: '0.1.0',
    site_id: siteId,
    site_type: 'info_or_blog',
    niche: 'fixture',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: 'seed-' + siteId,
    pages: [
      { url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: 'Home', depth: 0 },
      ...pages
        .filter((page) => page.slug !== 'home')
        .map((page) => ({
          url_path: '/' + page.slug,
          slug: page.slug,
          page_kind: page.page_kind ?? 'article',
          parent_url_path: '/',
          display_title: page.slug,
          depth: 1
        }))
    ]
  });
}

function writePageFile(repo: RepoFixture, siteId: string, slug: string, kind: string, body: string): string {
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
  return pagePath;
}

function writeCitations(repo: RepoFixture, urls: { url: string; title: string }[]): void {
  writeJson(path.join(repo.artifact, '00-network', 'citations.json'), urls);
}

interface EligibilitySpec {
  // site_id -> slug -> eligible URLs; every sitemap page needs a row.
  pages: Record<string, Record<string, string[]>>;
}

function writeEligibility(repo: RepoFixture, spec: EligibilitySpec): void {
  const configRaw = JSON.parse(fs.readFileSync(path.join(repo.control, 'satellite-network-config.json'), 'utf8')) as Record<string, unknown>;
  const citationsPath = path.join(repo.artifact, '00-network', 'citations.json');
  const siteIds = (configRaw.sites as { site_id: string }[]).map((site) => site.site_id);
  const pagesHashInput = siteIds.map((siteId) => {
    const sitemap = JSON.parse(fs.readFileSync(path.join(repo.artifact, siteId, '03-ia', 'sitemap.json'), 'utf8')) as {
      pages: { slug: string; display_title: string; page_kind: string }[]
    };
    return { site_id: siteId, sitemap: { pages: sitemap.pages } };
  });
  writeJson(path.join(repo.artifact, '00-network', 'dilutor-eligibility.json'), {
    schema_version: '1.0.0',
    network_id: NETWORK_ID,
    generated_at: '2026-10-01T00:00:00Z',
    binding: {
      config_sha256: configHash(configRaw),
      pages_sha256: pagesHash(pagesHashInput as never),
      citations_sha256: sha256(fs.readFileSync(citationsPath))
    },
    pages: siteIds.flatMap((siteId) =>
      Object.entries(spec.pages[siteId] ?? {}).map(([slug, eligible]) => ({ site_id: siteId, slug, eligible }))
    )
  });
}

function readLedger(repo: RepoFixture): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as Record<string, unknown>;
}

// write-network-link-plan/dilutors.schema.json shape; rows decide which URLs
// a site's saved file carries for the projected tally.
function writeDilutorsJson(repo: RepoFixture, siteId: string, bySlug: Record<string, { url: string; title: string }[]>): void {
  writeJson(path.join(repo.artifact, siteId, '04-content', 'dilutors.json'), {
    schema_version: '0.1.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-10-01T00:00:00Z',
    dilutor_count_range: { min: 1, max: 10 },
    pages: Object.entries(bySlug).map(([slug, dilutors]) => ({
      slug,
      dilutors: dilutors.map((dilutor) => ({ ...dilutor, source: 'fresh', verified_at: '2026-10-01T00:00:00Z' }))
    }))
  });
}

interface CycleSiteLike {
  site_id: string;
  state: string;
  baseline?: unknown;
  baseline_revision?: string;
  baseline_dist_tree_hash?: string;
  ideas: { idea: { kind: string; idea_id: string; replace_url?: string; candidate_urls?: string[] }; outcome: { status: string } }[];
}

function lastCycle(repo: RepoFixture): { cycle_id: string; sites: CycleSiteLike[] } {
  const cycles = (readLedger(repo).update_cycles as { cycle_id: string; sites: CycleSiteLike[] }[] | undefined) ?? [];
  return cycles[cycles.length - 1];
}

function runOpener(repo: RepoFixture, url: string): Promise<{ code: number; stdout: string; stderr: string }> {
  return runMain(openerMain, [NETWORK_ID, url], {
    repoRoot: repo.root,
    specRoot: path.join(repo.root, '.spec')
  });
}

const CITING_BODY = 'Intro paragraph.\n\nSee [Old Resource](' + OLD_URL + ') for details.\n';

// Three never-deployed sites: no deployed snapshot dir and no completed
// 09-deploy entry. The failed URL is cited on site-1 and site-2 pages.
function seedThreeSites(repo: RepoFixture): void {
  writeConfig(repo, ['site-1', 'site-2', 'site-3']);
  writeLedger(repo, ['site-1', 'site-2', 'site-3'], null);
  writeSitemap(repo, 'site-1', [{ slug: 'page-a' }]);
  writeSitemap(repo, 'site-2', [{ slug: 'page-b' }]);
  writeSitemap(repo, 'site-3', [{ slug: 'page-c' }]);
  writePageFile(repo, 'site-1', 'home', 'home', 'home body.\n');
  writePageFile(repo, 'site-1', 'page-a', 'article', CITING_BODY + '\nAlso [Other](' + OTHER_URL + ').\n');
  writePageFile(repo, 'site-2', 'home', 'home', 'home body.\n');
  writePageFile(repo, 'site-2', 'page-b', 'article', CITING_BODY);
  writePageFile(repo, 'site-3', 'home', 'home', 'home body.\n');
  writePageFile(repo, 'site-3', 'page-c', 'article', 'Unrelated body.\n');
  writeCitations(repo, [
    { url: OLD_URL, title: 'Old' },
    { url: NEW_A, title: 'A' },
    { url: NEW_B, title: 'B' },
    { url: NEW_C, title: 'C' }
  ]);
}

describe('predeploy-dilutor-swap opener', () => {
  test('F1: joining a live-site cycle creates ideas for newly added citing sites', async () => {
    const repo = makeRepo();
    seedThreeSites(repo);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [NEW_A, NEW_B] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    const existingSite = {
      site_id: 'site-3', state: 'open', suggestions_sha256: sha256('suggestions'),
      baseline_revision: sha256('revision'), baseline_dist_tree_hash: sha256('dist'),
      ideas: [{
        idea: { kind: 'dilutor_refresh', idea_id: 'existing', replace_url: OTHER_URL, candidate_urls: [NEW_C] },
        outcome: { status: 'pending' }, planned_slug: null
      }]
    };
    const ledger = readLedger(repo);
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger,
      phase_log: [{
        site_id: 'site-3', phase: '09-deploy', status: 'completed',
        started_at: '2026-10-01T00:00:00Z', completed_at: '2026-10-01T00:00:00Z',
        input_hash: sha256('input'), output_hash: sha256('dist'), deliverables: [], error: null
      }],
      update_cycles: [{ cycle_id: 'cadence-live', opened_at: '2026-10-01T00:00:00Z', gate_intent: null, sites: [existingSite] }]
    });

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    const cycle = lastCycle(repo);
    expect(cycle.cycle_id).toBe('cadence-live');
    expect(cycle.sites.find((site) => site.site_id === 'site-3')).toEqual(existingSite);
    for (const siteId of ['site-1', 'site-2']) {
      const site = cycle.sites.find((entry) => entry.site_id === siteId)!;
      expect(site.baseline).toBe('none');
      expect(site.ideas).toHaveLength(1);
      expect(site.ideas[0].idea.replace_url).toBe(OLD_URL);
      expect(site.ideas[0].outcome.status).toBe('pending');
    }
    expect(cycle.sites.find((site) => site.site_id === 'site-1')!.ideas[0].idea.candidate_urls).toEqual([NEW_A, NEW_B]);
    const repeated = await runOpener(repo, OLD_URL);
    expect(repeated.code, repeated.stderr).toBe(0);
    expect(lastCycle(repo)).toEqual(cycle);
  });

  test('criterion 1: one open cycle, no-baseline entries on every site, ideas only where cited', async () => {
    const repo = makeRepo();
    seedThreeSites(repo);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B, OTHER_URL] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A, NEW_B] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);

    const ledger = readLedger(repo);
    const cycles = ledger.update_cycles as { cycle_id: string; gate_intent: unknown; sites: CycleSiteLike[] }[];
    expect(cycles.length).toBe(1);
    const cycle = cycles[0];
    expect(cycle.gate_intent).toBeNull();
    expect(cycle.sites.map((site) => site.site_id)).toEqual(['site-1', 'site-2', 'site-3']);
    for (const site of cycle.sites) {
      expect(site.state).toBe('open');
      expect(site.baseline).toBe('none');
      expect('baseline_revision' in site).toBe(false);
      expect('baseline_dist_tree_hash' in site).toBe(false);
    }
    const site1 = cycle.sites[0];
    const site2 = cycle.sites[1];
    const site3 = cycle.sites[2];
    expect(site1.ideas.length).toBe(1);
    expect(site2.ideas.length).toBe(1);
    expect(site3.ideas).toEqual([]);
    for (const entry of [site1.ideas[0], site2.ideas[0]]) {
      expect(entry.idea.kind).toBe('dilutor_refresh');
      expect(entry.idea.replace_url).toBe(OLD_URL);
      expect(entry.idea.candidate_urls).toEqual([NEW_A, NEW_B]);
      expect(entry.outcome.status).toBe('pending');
    }
    // No drip bookkeeping.
    expect(ledger.drip_history).toBeNull();
    for (const site of ledger.sites as { drip_state: string }[]) {
      expect(site.drip_state).toBe('pending');
    }
    // affectedSites returns every never-deployed site.
    const config = JSON.parse(fs.readFileSync(path.join(repo.control, 'satellite-network-config.json'), 'utf8')) as never;
    expect(affectedSites(ledger as never, config)).toEqual(['site-1', 'site-2', 'site-3']);
  });

  test('criterion 2: an empty candidate set halts naming site and URL, ledger byte-identical', async () => {
    const repo = makeRepo();
    seedThreeSites(repo);
    writeEligibility(repo, {
      pages: {
        // page-a is only eligible for the failed URL itself and a URL it already cites.
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, OTHER_URL] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    const before = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');

    const result = await runOpener(repo, OLD_URL);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('site-');
    expect(result.stderr).toContain(OLD_URL);
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(before);
  });

  test('criterion 7: a site with a deployed snapshot and no 09-deploy entry counts as deployed', async () => {
    const repo = makeRepo();
    seedThreeSites(repo);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B] },
        'site-2': { home: [NEW_A], 'page-b': [OLD_URL, NEW_B] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    // site-2 carries the failed URL but is deployed: a snapshot tree with no
    // completed 09-deploy entry. It must land in not_covered, not the cycle.
    const treeRoot = path.join(repo.control, 'deployed', 'site-2', 'revisions', 'rev-1', 'tree');
    fs.mkdirSync(path.join(treeRoot, '04-content'), { recursive: true });
    fs.writeFileSync(path.join(treeRoot, '04-content', 'dilutors.json'), '{}\n');
    writeJson(path.join(repo.control, 'deployed', 'site-2', 'revisions', 'rev-1', 'snapshot.json'), {
      revision: 'rev-1',
      dist_tree_hash: 'd'.repeat(64),
      tree_hash: snapshotTreeHash(treeRoot),
      version_id: null,
      deployed_at: '2026-10-01T00:00:00Z'
    });
    writeJson(path.join(repo.control, 'deployed', 'site-2', 'current.json'), { revision: 'rev-1' });

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    const receipt = JSON.parse(result.stdout) as { not_covered: string[]; ideas: { site_id: string }[] };
    expect(receipt.not_covered).toContain('site-2');
    expect(receipt.ideas.map((entry) => entry.site_id)).not.toContain('site-2');
    const cycle = lastCycle(repo);
    expect(cycle.sites.map((site) => site.site_id)).toEqual(['site-1', 'site-3']);
    expect(cycle.sites.find((site) => site.site_id === 'site-2')).toBeUndefined();
  });

  test('criterion 3: a second failed URL appends into the open entries, first idea untouched', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSitemap(repo, 'site-1', [{ slug: 'page-a' }]);
    writePageFile(repo, 'site-1', 'home', 'home', 'home body.\n');
    writePageFile(
      repo,
      'site-1',
      'page-a',
      'article',
      'Intro.\n\nSee [Old Resource](' + OLD_URL + ') and [Second Old](' + OLD2_URL + ') here.\n'
    );
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      { url: OLD2_URL, title: 'Old 2' },
      { url: NEW_A, title: 'A' },
      { url: NEW_B, title: 'B' },
      { url: NEW_C, title: 'C' }
    ]);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, OLD2_URL, NEW_A, NEW_B, NEW_C] }
      }
    });

    const first = await runOpener(repo, OLD_URL);
    expect(first.code, first.stderr).toBe(0);
    const cycleAfterFirst = lastCycle(repo);
    const firstIdeaJson = JSON.stringify(cycleAfterFirst.sites[0].ideas[0]);

    const second = await runOpener(repo, OLD2_URL);
    expect(second.code, second.stderr).toBe(0);

    const cycles = (readLedger(repo).update_cycles as { cycle_id: string; sites: CycleSiteLike[] }[]);
    expect(cycles.length).toBe(1);
    expect(cycles[0].cycle_id).toBe(cycleAfterFirst.cycle_id);
    const entry = cycles[0].sites[0];
    expect(entry.state).toBe('open');
    expect(entry.baseline).toBe('none');
    expect(entry.ideas.length).toBe(2);
    expect(JSON.stringify(entry.ideas[0])).toBe(firstIdeaJson);
    expect(entry.ideas[1].idea.kind).toBe('dilutor_refresh');
    expect(entry.ideas[1].idea.replace_url).toBe(OLD2_URL);
    expect(entry.ideas[1].idea.candidate_urls).toEqual([NEW_A, NEW_B, NEW_C]);
    expect(entry.ideas[1].outcome.status).toBe('pending');
  });

  test('criterion 5 (rebalance leaf): candidates a citing site may not newly take never list, including one reserved by an earlier site in the same run', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4', 'site-5'];
    writeConfig(repo, siteIds);
    writeLedger(repo, siteIds, null);
    for (const siteId of siteIds) {
      writeSitemap(repo, siteId, [{ slug: 'page-a' }]);
      writePageFile(repo, siteId, 'home', 'home', 'home body.\n');
    }
    // Saved carriers: NEW_A already sits on site-1..site-3, so no fourth
    // site may newly take it. NEW_B sits on site-1..site-2, one slot free.
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      writePageFile(repo, siteId, 'page-a', 'article', 'Unrelated body.\n');
    }
    writeDilutorsJson(repo, 'site-1', { 'page-a': [{ url: NEW_A, title: 'A' }, { url: NEW_B, title: 'B' }] });
    writeDilutorsJson(repo, 'site-2', { 'page-a': [{ url: NEW_A, title: 'A' }, { url: NEW_B, title: 'B' }] });
    writeDilutorsJson(repo, 'site-3', { 'page-a': [{ url: NEW_A, title: 'A' }] });
    // site-4 and site-5 cite the failed URL; their eligible sets compete.
    writePageFile(repo, 'site-4', 'page-a', 'article', CITING_BODY);
    writePageFile(repo, 'site-5', 'page-a', 'article', CITING_BODY);
    writeDilutorsJson(repo, 'site-4', { 'page-a': [{ url: OTHER_URL, title: 'Other' }] });
    writeDilutorsJson(repo, 'site-5', { 'page-a': [{ url: OTHER_URL, title: 'Other' }] });
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      { url: NEW_A, title: 'A' },
      { url: NEW_B, title: 'B' },
      { url: NEW_C, title: 'C' }
    ]);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [NEW_A, NEW_B] },
        'site-2': { home: [NEW_A], 'page-a': [NEW_A, NEW_B] },
        'site-3': { home: [NEW_A], 'page-a': [NEW_A] },
        'site-4': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B, NEW_C] },
        'site-5': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B, NEW_C] }
      }
    });

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    const cycle = lastCycle(repo);
    const bySite = new Map(cycle.sites.map((site) => [site.site_id, site]));
    // NEW_A is at cap (three saved carriers): neither citing site may list it.
    // NEW_B has one slot; site-4 reserves it first in config order, so
    // site-5's list drops it too.
    expect(bySite.get('site-4')!.ideas[0].idea.candidate_urls).toEqual([NEW_B, NEW_C]);
    expect(bySite.get('site-5')!.ideas[0].idea.candidate_urls).toEqual([NEW_C]);
    expect(bySite.get('site-1')!.ideas).toEqual([]);
  });
});
