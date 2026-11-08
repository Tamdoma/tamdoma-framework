// pre-deploy dilutor swap opener (brief done-criteria 1-3): on a never-deployed
// network the opener writes one open cycle entry per site with the no-baseline
// form, pending dilutor_refresh ideas on citing sites carrying the intersected
// eligible candidates, and nothing else; an empty candidate set halts after
// only the withdrawal entry is added to the ledger; a second run for another
// URL appends into the open entries.
import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  parseMarkdownDocument,
  serializeMarkdownDocument,
  sha256,
} from '../scripts/content-weaver-contract';
import { isValidChoiceFile } from '../scripts/update-units';
import { main as rebalanceMain } from '../scripts/rebalance-dilutors';
import { main as openerMain } from '../scripts/predeploy-dilutor-swap';
import {
  configHash,
  pagesHash,
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { affectedSites, type UpdateCycle, type UpdateIdea } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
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
const NEW_W = 'https://new.example/w';
const CANDIDATE_URLS = [
  'https://new.example/n1',
  'https://new.example/n2',
  'https://new.example/n3',
  'https://new.example/n4',
  'https://new.example/n5',
  'https://new.example/n6',
  'https://new.example/n7',
];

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

// The staged networks stand in for planned networks: a completed network-plan
// entry keeps the fit binding on the recorded 03-ia sitemaps (recorded-fit-pages
// plan D9), matching the sitemap pages these tests seed and hash.
const PLAN_COMPLETED_ENTRY = {
  site_id: null, phase: 'network-plan', status: 'completed',
  started_at: '2026-10-01T00:00:00Z', completed_at: '2026-10-01T00:00:00Z',
  input_hash: sha256('plan-input'), output_hash: sha256('plan-output'), deliverables: [], error: null
};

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
    phase_log: [PLAN_COMPLETED_ENTRY],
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
  ideas: { idea: { kind: string; idea_id: string; replace_url?: string; candidate_urls?: string[]; slugs?: string[] }; outcome: { status: string } }[];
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

// `count` never-deployed sites each with one article; every article body
// cites `dead` (through CITING_BODY). Sitemap page slug 'page-a'.
function seedCitingSites(repo: RepoFixture, siteIds: string[]): void {
  writeConfig(repo, siteIds);
  writeLedger(repo, siteIds, null);
  for (const siteId of siteIds) {
    writeSitemap(repo, siteId, [{ slug: 'page-a' }]);
    writePageFile(repo, siteId, 'home', 'home', 'home body.\n');
    writePageFile(repo, siteId, 'page-a', 'article', CITING_BODY);
  }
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
      phase_log: [PLAN_COMPLETED_ENTRY, {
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

  test('criterion 2: an empty candidate set halts naming site and URL, only the withdrawal entry added', async () => {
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
    const before = readLedger(repo);

    const result = await runOpener(repo, OLD_URL);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('site-');
    expect(result.stderr).toContain(OLD_URL);
    const { withdrawn_dilutors: withdrawn, ...rest } = readLedger(repo) as { withdrawn_dilutors?: unknown[] } & Record<string, unknown>;
    expect(rest).toEqual(before);
    expect(withdrawn).toEqual([
      { url: OLD_URL, withdrawn_at: expect.any(String), cycle_id: null }
    ]);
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
    const NEW_D = 'https://new.example/d';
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

    // The pending idea reserves every URL it was offered, so the second run
    // can only append after fit is widened with a new citation (Q2's route).
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      { url: OLD2_URL, title: 'Old 2' },
      { url: NEW_A, title: 'A' },
      { url: NEW_B, title: 'B' },
      { url: NEW_C, title: 'C' },
      { url: NEW_D, title: 'D' }
    ]);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, OLD2_URL, NEW_A, NEW_B, NEW_C, NEW_D] }
      }
    });

    const second = await runOpener(repo, OLD2_URL);
    expect(second.code, second.stderr).toBe(0);

    const cycles = (readLedger(repo).update_cycles as { cycle_id: string; sites: CycleSiteLike[] }[]);
    expect(cycles.length).toBe(1);
    expect(cycles[0].cycle_id).toBe(cycleAfterFirst.cycle_id);
    const entry = cycles[0].sites[0];
    expect(entry.state).toBe('open');
    expect(entry.baseline).toBe('none');
    expect(entry.ideas.length).toBe(2);
    // Re-share: the pending idea's list is rewritten in place and the second
    // URL's idea shares the same pool disjointly — nothing is reserved ahead
    // of a joint assignment, so no new citation is needed.
    expect(entry.ideas[0].idea.candidate_urls).toEqual([NEW_A, NEW_C]);
    expect(entry.ideas[0].idea.kind).toBe('dilutor_refresh');
    expect(entry.ideas[0].idea.replace_url).toBe(OLD_URL);
    expect(entry.ideas[0].outcome.status).toBe('pending');
    expect(entry.ideas[1].idea.kind).toBe('dilutor_refresh');
    expect(entry.ideas[1].idea.replace_url).toBe(OLD2_URL);
    expect(entry.ideas[1].idea.candidate_urls).toEqual([NEW_B, NEW_D]);
    expect(entry.ideas[1].outcome.status).toBe('pending');
    expect(JSON.stringify(entry.ideas[0])).not.toBe(firstIdeaJson);
  });

  test('criterion 1 (fair share): seven citing sites each get a candidate and no offered URL ends on more than three sites', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4', 'site-5', 'site-6', 'site-7'];
    seedCitingSites(repo, siteIds);
    // Every site saves dilutors.json carrying the dead URL (its existing
    // carriers); the opener must leave them byte-identical.
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [{ url: OLD_URL, title: 'Old' }] });
    }
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      ...CANDIDATE_URLS.map((url) => ({ url, title: url }))
    ]);
    writeEligibility(repo, {
      pages: Object.fromEntries(siteIds.map((siteId) => [
        siteId,
        { home: [CANDIDATE_URLS[0]], 'page-a': [OLD_URL, ...CANDIDATE_URLS] }
      ]))
    });
    const savedBefore = new Map(siteIds.map((siteId) => [
      siteId,
      fs.readFileSync(path.join(repo.artifact, siteId, '04-content', 'dilutors.json'), 'utf8')
    ]));

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);

    const cycle = lastCycle(repo);
    const bySite = new Map(cycle.sites.map((site) => [site.site_id, site]));
    const offered = new Map<string, Set<string>>();
    for (const siteId of siteIds) {
      const ideas = bySite.get(siteId)!.ideas;
      expect(ideas.length).toBe(1);
      expect(ideas[0].idea.kind).toBe('dilutor_refresh');
      expect(ideas[0].idea.replace_url).toBe(OLD_URL);
      expect(ideas[0].outcome.status).toBe('pending');
      const candidates = ideas[0].idea.candidate_urls ?? [];
      expect(candidates.length).toBeGreaterThan(0);
      for (const url of candidates) {
        const sites = offered.get(url) ?? new Set<string>();
        sites.add(siteId);
        offered.set(url, sites);
      }
    }
    // The 3-site cap bounds every URL offered in this run.
    for (const [url, sites] of offered) {
      expect(sites.size, url + ' offered to ' + [...sites].join(',')).toBeLessThanOrEqual(3);
    }
    // The dead URL's existing carriers are unchanged.
    for (const siteId of siteIds) {
      expect(fs.readFileSync(path.join(repo.artifact, siteId, '04-content', 'dilutors.json'), 'utf8'))
        .toBe(savedBefore.get(siteId));
    }
  });

  test('criterion 2 (fair share): a valid assignment the earlier site\'s greedy pick blocks still gives both ideas a candidate', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedCitingSites(repo, siteIds);
    // site-1 and site-2 do not cite but their saved files fill NEW_A and
    // NEW_B to one free slot each.
    writeDilutorsJson(repo, 'site-1', { 'page-a': [{ url: NEW_A, title: 'A' }, { url: NEW_B, title: 'B' }] });
    writeDilutorsJson(repo, 'site-2', { 'page-a': [{ url: NEW_A, title: 'A' }, { url: NEW_B, title: 'B' }] });
    writePageFile(repo, 'site-1', 'page-a', 'article', 'Unrelated body.\n');
    writePageFile(repo, 'site-2', 'page-a', 'article', 'Unrelated body.\n');
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      { url: NEW_A, title: 'A' },
      { url: NEW_B, title: 'B' }
    ]);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [NEW_A, NEW_B] },
        'site-2': { home: [NEW_A], 'page-a': [NEW_A, NEW_B] },
        'site-3': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B] },
        'site-4': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A] }
      }
    });

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);

    const cycle = lastCycle(repo);
    const bySite = new Map(cycle.sites.map((site) => [site.site_id, site]));
    // site-4 can only take NEW_A; capacity matching leaves NEW_B to site-3,
    // and pass 2 cannot extend site-3 onto the now-full NEW_A.
    expect(bySite.get('site-4')!.ideas[0].idea.candidate_urls).toEqual([NEW_A]);
    expect(bySite.get('site-3')!.ideas[0].idea.candidate_urls).toEqual([NEW_B]);
  });

  test('criterion 4 (fair share): exhaustion names each exhausted site with counts after each filter and writes nothing', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4', 'site-5', 'site-6'];
    seedCitingSites(repo, siteIds);
    // sites 2, 4, 6 cite DEAD; sites 1, 3, 5 are non-citing saved carriers:
    // NEW_B and NEW_D already at cap, NEW_A holding one free slot that
    // site-2's pick reserves. site-4 (pool NEW_A/NEW_B) and site-6 (pool
    // NEW_D) both end uncovered; site-2 stays covered.
    const NEW_D = 'https://new.example/d';
    for (const siteId of ['site-1', 'site-3']) {
      writePageFile(repo, siteId, 'page-a', 'article', 'Unrelated body.\n');
      writeDilutorsJson(repo, siteId, { 'page-a': [{ url: NEW_A, title: 'A' }, { url: NEW_B, title: 'B' }, { url: NEW_D, title: 'D' }] });
    }
    writePageFile(repo, 'site-5', 'page-a', 'article', 'Unrelated body.\n');
    writeDilutorsJson(repo, 'site-5', { 'page-a': [{ url: NEW_B, title: 'B' }, { url: NEW_D, title: 'D' }] });
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      { url: NEW_A, title: 'A' },
      { url: NEW_B, title: 'B' },
      { url: NEW_D, title: 'D' }
    ]);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [NEW_A, NEW_B, NEW_D] },
        'site-2': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A] },
        'site-3': { home: [NEW_A], 'page-a': [NEW_A, NEW_B, NEW_D] },
        'site-4': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B] },
        'site-5': { home: [NEW_A], 'page-a': [NEW_A, NEW_B, NEW_D] },
        'site-6': { home: [NEW_A], 'page-a': [OLD_URL, NEW_D] }
      }
    });
    const before = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');

    const result = await runOpener(repo, OLD_URL);
    expect(result.code).not.toBe(0);
    // Both uncovered sites are named with their per-filter counts; the
    // covered citing site is not.
    expect(result.stderr).toContain('site-4');
    expect(result.stderr).toContain('site-6');
    expect(result.stderr).toContain(OLD_URL);
    expect(result.stderr).not.toContain('site-2');
    // site-4: 3 eligible (incl. replace URL), 2 after linked exclusion, 1
    // takeable, 0 unreserved. site-6: 2, 1, 0, 0.
    expect(result.stderr).toContain('site-4 replace ' + OLD_URL + ' eligible_on_citing_pages=3 after_linked=2 after_cap=1 after_reserved=0');
    expect(result.stderr).toContain('site-6 replace ' + OLD_URL + ' eligible_on_citing_pages=2 after_linked=1 after_cap=0 after_reserved=0');
    // The exhausted halt still writes only the withdrawal entry.
    const { withdrawn_dilutors: withdrawn, ...rest } = readLedger(repo) as { withdrawn_dilutors?: unknown[] } & Record<string, unknown>;
    expect(rest).toEqual(JSON.parse(before));
    expect(withdrawn).toEqual([
      { url: OLD_URL, withdrawn_at: expect.any(String), cycle_id: null }
    ]);
  });

  test('criterion 5 (fair share): a saved carrier is offered its URL without spending cap capacity', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedCitingSites(repo, siteIds);
    // U sits on four saved carriers including site-4 (over cap); site-4 also
    // cites DEAD on page-a while carrying U on page-b. NEW_W is free.
    const U = 'https://old.example/shared';
    writeDilutorsJson(repo, 'site-1', { 'page-a': [{ url: U, title: 'Shared' }] });
    writeDilutorsJson(repo, 'site-2', { 'page-a': [{ url: U, title: 'Shared' }] });
    writeDilutorsJson(repo, 'site-3', { 'page-a': [{ url: U, title: 'Shared' }] });
    writeSitemap(repo, 'site-4', [{ slug: 'page-a' }, { slug: 'page-b' }]);
    writePageFile(repo, 'site-4', 'page-b', 'article', 'Carrier page, no outbound links.\n');
    writeDilutorsJson(repo, 'site-4', { 'page-b': [{ url: U, title: 'Shared' }] });
    writePageFile(repo, 'site-1', 'page-a', 'article', 'Unrelated body.\n');
    writePageFile(repo, 'site-2', 'page-a', 'article', 'Unrelated body.\n');
    writePageFile(repo, 'site-3', 'page-a', 'article', 'Unrelated body.\n');
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      { url: U, title: 'Shared' },
      { url: NEW_W, title: 'W' }
    ]);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_W], 'page-a': [U, NEW_W] },
        'site-2': { home: [NEW_W], 'page-a': [U, NEW_W] },
        'site-3': { home: [NEW_W], 'page-a': [U, NEW_W] },
        'site-4': { home: [NEW_W], 'page-a': [OLD_URL, U, NEW_W], 'page-b': [U, NEW_W] }
      }
    });

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    const cycle = lastCycle(repo);
    const site4 = cycle.sites.find((site) => site.site_id === 'site-4')!;
    // maySiteTakeUrl carrier reuse: U is offered to its carrier site-4 even
    // though four carriers already fill the cap.
    expect(site4.ideas[0].idea.candidate_urls).toContain(U);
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
    // NEW_B has one slot; capacity matching gives it to site-4 and site-5
    // falls back to NEW_C, the only URL left under the cap.
    expect(bySite.get('site-4')!.ideas[0].idea.candidate_urls).toEqual([NEW_B, NEW_C]);
    expect(bySite.get('site-5')!.ideas[0].idea.candidate_urls).toEqual([NEW_C]);
    expect(bySite.get('site-1')!.ideas).toEqual([]);
  });

  test('a rejected predeploy group with identical candidates halts before writing, including legacy ideas', async () => {
    for (const legacy of [false, true]) {
      const repo: RepoFixture = makeRepo();
      seedThreeSites(repo);
      writeEligibility(repo, { pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B] },
        'site-2': { home: [NEW_A], 'page-b': [OLD_URL, NEW_A, NEW_B] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      } });
      const first: Awaited<ReturnType<typeof runOpener>> = await runOpener(repo, OLD_URL);
      expect(first.code, first.stderr).toBe(0);
      const ledger: ReturnType<typeof readLedger> = readLedger(repo);
      const cycles: UpdateCycle[] = ledger.update_cycles as UpdateCycle[];
      const file: string = path.join(repo.control, 'ledger.json');
      writeJson(file, { ...ledger, update_cycles: cycles.map((cycle) => ({
        ...cycle,
        sites: cycle.sites.map((site) => ({
          ...site,
          ideas: site.ideas.map((entry) => {
            const { slugs, ...withoutGroup }: Extract<UpdateIdea, { kind: 'dilutor_refresh' }> = entry.idea as Extract<UpdateIdea, { kind: 'dilutor_refresh' }>;
            return {
              ...entry,
              idea: legacy ? withoutGroup : entry.idea,
              outcome: { status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN', detail: 'choice chose null' }
            };
          })
        }))
      })) });
      const before: string = fs.readFileSync(file, 'utf8');
      const second: Awaited<ReturnType<typeof runOpener>> = await runOpener(repo, OLD_URL);
      expect(second.code).not.toBe(0);
      expect(second.stderr).toContain('REBALANCE_SAME_CANDIDATES');
      expect(fs.readFileSync(file, 'utf8')).toBe(before);
    }
  });

  test('dilutor-page-groups criterion 1: disjoint eligible sets on one citing site open one idea per group', async () => {
    const repo = makeRepo();
    seedThreeSites(repo);
    // site-1's second citing page shares nothing with page-a: the single
    // intersected idea would open with no candidates; groups split it.
    writeSitemap(repo, 'site-1', [{ slug: 'page-a' }, { slug: 'page-d' }]);
    writePageFile(repo, 'site-1', 'page-d', 'article', CITING_BODY);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B], 'page-d': [OLD_URL, NEW_C] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A, NEW_B] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);

    const receipt = JSON.parse(result.stdout) as { mode: string; ideas: { site_id: string; idea_id: string }[] };
    const site1 = lastCycle(repo).sites.find((site) => site.site_id === 'site-1')!;
    // ideasFor returns one idea per group, not one per (site, URL).
    expect(site1.ideas.length).toBe(2);
    expect(site1.ideas.map((entry) => entry.idea.slugs)).toEqual([['page-a'], ['page-d']]);
    expect(site1.ideas[0].idea.idea_id).not.toBe(site1.ideas[1].idea.idea_id);
    expect(site1.ideas[0].idea.candidate_urls).toEqual([NEW_A, NEW_B]);
    expect(site1.ideas[1].idea.candidate_urls).toEqual([NEW_C]);
    expect(receipt.ideas.filter((entry) => entry.site_id === 'site-1').length).toBe(2);
    // site-2's single citing page stays a one-page group.
    const site2 = lastCycle(repo).sites.find((site) => site.site_id === 'site-2')!;
    expect(site2.ideas.length).toBe(1);
    expect(site2.ideas[0].idea.slugs).toEqual(['page-b']);
  });

  test('withdrawal: recorded once before any halt or early return, deduplicated, and a rerun is never refused as unbound', async () => {
    const repo = makeRepo();
    seedThreeSites(repo);
    writeEligibility(repo, {
      pages: {
        // page-a is eligible only for the failed URL itself -> exhausted.
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    const before = readLedger(repo);

    const first = await runOpener(repo, OLD_URL);
    expect(first.code).not.toBe(0);
    expect(first.stderr).toContain('PREDEPLOY_NO_CANDIDATES');
    const { withdrawn_dilutors: withdrawn, ...rest } = readLedger(repo) as { withdrawn_dilutors?: { url: string; cycle_id: string | null }[] } & Record<string, unknown>;
    expect(rest).toEqual(before);
    expect(withdrawn).toHaveLength(1);
    expect(withdrawn![0].url).toBe(OLD_URL);
    expect(withdrawn![0].cycle_id).toBeNull();

    // A rerun for an already withdrawn URL reaches candidate selection: it
    // halts on exhaustion, never on a bound check, and adds no second entry.
    const second = await runOpener(repo, OLD_URL);
    expect(second.code).not.toBe(0);
    expect(second.stderr).toContain('PREDEPLOY_NO_CANDIDATES');
    expect(second.stderr).not.toContain('PREDEPLOY_URL_NOT_BOUND');
    expect((readLedger(repo).withdrawn_dilutors as unknown[]).length).toBe(1);
  });

  test('a withdrawn URL is never offered to a later rebalance run, and rebalance records nothing', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    writeConfig(repo, siteIds);
    writeLedger(repo, siteIds, null);
    const U = 'https://old.example/shared';
    for (const siteId of siteIds) {
      writeSitemap(repo, siteId, [{ slug: 'page-a' }]);
      writePageFile(repo, siteId, 'home', 'home', 'home body.\n');
      writePageFile(repo, siteId, 'page-a', 'article', 'Unrelated body.\n');
      writeDilutorsJson(repo, siteId, { 'page-a': [{ url: U, title: 'Shared' }] });
    }
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      { url: U, title: 'Shared' },
      { url: NEW_A, title: 'A' },
      { url: CANDIDATE_URLS[0], title: 'N1' }
    ]);
    writeEligibility(repo, {
      pages: Object.fromEntries(siteIds.map((siteId) => [
        siteId,
        { home: [NEW_A], 'page-a': [U, OLD_URL, CANDIDATE_URLS[0]] }
      ]))
    });

    const withdraw = await runOpener(repo, OLD_URL);
    // No page cites the URL: a no-idea run still records the withdrawal and
    // creates no cycle.
    expect(withdraw.code, withdraw.stderr).toBe(0);
    expect((readLedger(repo).update_cycles as unknown[] | null) ?? []).toEqual([]);

    const rebalance = await runMain(rebalanceMain, [NETWORK_ID], {
      repoRoot: repo.root,
      specRoot: path.join(repo.root, '.spec')
    });
    expect(rebalance.code, rebalance.stderr).toBe(0);
    const site4 = lastCycle(repo).sites.find((site) => site.site_id === 'site-4')!;
    expect(site4.ideas.length).toBe(1);
    expect(site4.ideas[0].idea.replace_url).toBe(U);
    expect(site4.ideas[0].idea.candidate_urls).toEqual([CANDIDATE_URLS[0]]);
    const withdrawn = readLedger(repo).withdrawn_dilutors as { url: string; cycle_id: string | null }[];
    expect(withdrawn.map((entry) => entry.url)).toEqual([OLD_URL]);

    // A rerun of the withdrawal for the same URL is accepted, records
    // nothing and leaves the ledger byte-identical.
    const bytesBefore = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');
    const rerun = await runOpener(repo, OLD_URL);
    expect(rerun.code, rerun.stderr).toBe(0);
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(bytesBefore);
  });

  test('a stale pending idea whose sources no longer fit is surfaced as exhausted on rerun', async () => {
    const repo = makeRepo();
    seedThreeSites(repo);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A] },
        'site-2': { home: [NEW_A], 'page-b': [OLD_URL, NEW_B] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_C] }
      }
    });
    const first = await runOpener(repo, OLD_URL);
    expect(first.code, first.stderr).toBe(0);

    // Pages stop citing the withdrawn URL and fit refresh shrinks the
    // eligibility rows: the pending idea's recomputed pool is empty, so a
    // rerun halts naming it instead of writing nothing.
    writePageFile(repo, 'site-1', 'page-a', 'article', 'See [A](' + NEW_A + ').\n');
    writePageFile(repo, 'site-2', 'page-b', 'article', 'See [B](' + NEW_B + ').\n');
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [NEW_A] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_B] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_C] }
      }
    });
    const ledgerBytes = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');

    const rerun = await runOpener(repo, OLD_URL);
    expect(rerun.code, rerun.stderr).not.toBe(0);
    expect(rerun.stderr).toContain('PREDEPLOY_NO_CANDIDATES');
    expect(rerun.stderr).toContain('site-1');
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(ledgerBytes);
  });

  test('two citing pages whose only shared eligible URL is withdrawn are grouped separately', async () => {
    const repo = makeRepo();
    seedThreeSites(repo);
    writeSitemap(repo, 'site-1', [{ slug: 'page-a' }, { slug: 'page-d' }]);
    writePageFile(repo, 'site-1', 'page-d', 'article', CITING_BODY);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_W, NEW_A], 'page-d': [OLD_URL, NEW_W, NEW_B] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    // NEW_W is bound on the site-1 rows but linked on no body: a no-idea run
    // records the withdrawal.
    const withdraw = await runOpener(repo, NEW_W);
    expect(withdraw.code, withdraw.stderr).toBe(0);

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    const site1 = lastCycle(repo).sites.find((site) => site.site_id === 'site-1')!;
    expect(site1.ideas.map((entry) => entry.idea.slugs)).toEqual([['page-a'], ['page-d']]);
    expect(site1.ideas[0].idea.candidate_urls).toEqual([NEW_A]);
    expect(site1.ideas[1].idea.candidate_urls).toEqual([NEW_B]);
  });

  test('a pending idea holding a withdrawn URL is drained in place, keeps covering its slugs, and its old choice is rejected', async () => {
    const repo = makeRepo();
    seedThreeSites(repo);
    writeDilutorsJson(repo, 'site-1', { 'page-a': [{ url: OLD_URL, title: 'Old' }] });
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A, NEW_B] }
      }
    });
    const first = await runOpener(repo, OLD_URL);
    expect(first.code, first.stderr).toBe(0);
    const cycleId = lastCycle(repo).cycle_id;
    const ideaId = lastCycle(repo).sites[0].ideas[0].idea.idea_id;
    const eligibilityBytes = fs.readFileSync(path.join(repo.artifact, '00-network', 'dilutor-eligibility.json'), 'utf8');
    const dilutorsBytes = fs.readFileSync(path.join(repo.artifact, 'site-1', '04-content', 'dilutors.json'), 'utf8');

    const second = await runOpener(repo, NEW_B);
    expect(second.code, second.stderr).toBe(0);

    const cycle = lastCycle(repo);
    expect(cycle.cycle_id).toBe(cycleId);
    const site1 = cycle.sites.find((site) => site.site_id === 'site-1')!;
    // Drained in place: no duplicate idea, slugs and pending status kept.
    expect(site1.ideas.length).toBe(1);
    expect(site1.ideas[0].idea.candidate_urls).toEqual([NEW_A]);
    expect(site1.ideas[0].idea.slugs).toEqual(['page-a']);
    expect(site1.ideas[0].outcome.status).toBe('pending');
    const withdrawn = readLedger(repo).withdrawn_dilutors as { url: string; cycle_id: string | null }[];
    expect(withdrawn.map((entry) => entry.url)).toEqual([OLD_URL, NEW_B]);
    // The second withdrawal records the open cycle it landed in.
    expect(withdrawn[1].cycle_id).toBe(cycleId);

    // The choice written against the pre-drain list validated then and no
    // longer validates against the persisted drained list.
    const body = parseMarkdownDocument(
      fs.readFileSync(path.join(repo.artifact, 'site-1', '04-content', 'pages', 'page-a.md'), 'utf8')
    ).body;
    const choice = {
      cycle_id: cycleId,
      idea_id: ideaId,
      candidate_urls: [NEW_A, NEW_B],
      judged_sources: [{ slug: 'page-a', body_sha256: sha256(body) }],
      dilutor_url: NEW_B
    };
    expect(isValidChoiceFile(
      choice,
      { cycle_id: cycleId, idea_id: ideaId, candidate_urls: [NEW_A, NEW_B], replace_url: OLD_URL, slugs: ['page-a'] },
      () => body
    )).toBe(true);
    expect(isValidChoiceFile(
      choice,
      { cycle_id: cycleId, idea_id: ideaId, candidate_urls: site1.ideas[0].idea.candidate_urls!, replace_url: OLD_URL, slugs: site1.ideas[0].idea.slugs },
      () => body
    )).toBe(false);

    // A rerun with no new withdrawal or taint changes nothing: ledger,
    // eligibility and dilutors.json stay byte-identical.
    const ledgerBytes = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');
    const third = await runOpener(repo, NEW_B);
    expect(third.code, third.stderr).toBe(0);
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(ledgerBytes);
    expect(fs.readFileSync(path.join(repo.artifact, '00-network', 'dilutor-eligibility.json'), 'utf8')).toBe(eligibilityBytes);
    expect(fs.readFileSync(path.join(repo.artifact, 'site-1', '04-content', 'dilutors.json'), 'utf8')).toBe(dilutorsBytes);
  });

  test('a drained-to-empty idea is replanned in place by the re-share, not appended a second time', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeSitemap(repo, 'site-1', [{ slug: 'page-a' }]);
    writeSitemap(repo, 'site-2', [{ slug: 'page-b' }]);
    writePageFile(repo, 'site-1', 'home', 'home', 'home body.\n');
    writePageFile(repo, 'site-1', 'page-a', 'article', CITING_BODY);
    writePageFile(repo, 'site-2', 'home', 'home', 'home body.\n');
    writePageFile(repo, 'site-2', 'page-b', 'article', 'Intro.\n\nSee [New A](' + NEW_A + ') here.\n');
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      { url: NEW_A, title: 'A' },
      { url: NEW_B, title: 'B' },
      { url: NEW_C, title: 'C' }
    ]);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A, NEW_B] }
      }
    });
    const first = await runOpener(repo, OLD_URL);
    expect(first.code, first.stderr).toBe(0);
    const ideaId = lastCycle(repo).sites[0].ideas[0].idea.idea_id;

    // Widen site-1's eligibility so the drained idea can be replanned later.
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_C] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A, NEW_B] }
      }
    });

    // Withdrawing NEW_A leaves the pending OLD_URL idea's list empty after
    // subtraction; the re-share replans it in place on the remaining
    // eligibility and site-2 still gets its NEW_A repair idea.
    const second = await runOpener(repo, NEW_A);
    expect(second.code, second.stderr).toBe(0);
    const cycle = lastCycle(repo);
    const site1 = cycle.sites.find((site) => site.site_id === 'site-1')!;
    expect(site1.ideas.length).toBe(1);
    expect(site1.ideas[0].idea.idea_id).toBe(ideaId);
    expect(site1.ideas[0].idea.candidate_urls).toEqual([NEW_C]);
    expect(site1.ideas[0].outcome.status).toBe('pending');
    const site2 = cycle.sites.find((site) => site.site_id === 'site-2')!;
    expect(site2.ideas.length).toBe(1);
    expect(site2.ideas[0].idea.replace_url).toBe(NEW_A);
    expect(site2.ideas[0].idea.candidate_urls).toEqual([NEW_B]);

    // A rerun for the drained idea's own URL is a no-op: the re-shared list
    // reproduces deterministically and nothing is appended a second time.
    const ledgerBytes = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');
    const third = await runOpener(repo, OLD_URL);
    expect(third.code, third.stderr).toBe(0);
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(ledgerBytes);
    const site1After = lastCycle(repo).sites.find((site) => site.site_id === 'site-1')!;
    expect(site1After.ideas.length).toBe(1);
    expect(site1After.ideas[0].idea.candidate_urls).toEqual([NEW_C]);
  });

  // swap-candidate-reshare: pending ideas without a valid choice re-enter the
  // selector beside the run's new ideas under a tally rebuilt without them.
  describe('swap candidate re-share', () => {
    function writeChoiceFile(repo: RepoFixture, cycleId: string, ideaId: string, candidateUrls: string[], slug: string): string {
      const body = parseMarkdownDocument(
        fs.readFileSync(path.join(repo.artifact, 'site-1', '04-content', 'pages', slug + '.md'), 'utf8')
      ).body;
      const file = path.join(repo.artifact, 'site-1', '04-content', 'update-choices', cycleId, ideaId + '.json');
      writeJson(file, {
        cycle_id: cycleId,
        idea_id: ideaId,
        candidate_urls: candidateUrls,
        judged_sources: [{ slug, body_sha256: sha256(body) }],
        dilutor_url: null
      });
      return file;
    }

    function seedTwoPages(repo: RepoFixture, pageBEligible: string[]): void {
      writeConfig(repo, ['site-1']);
      writeLedger(repo, ['site-1'], null);
      writeSitemap(repo, 'site-1', [{ slug: 'page-a' }, { slug: 'page-b' }]);
      writePageFile(repo, 'site-1', 'home', 'home', 'home body.\n');
      writePageFile(repo, 'site-1', 'page-a', 'article', CITING_BODY);
      writePageFile(repo, 'site-1', 'page-b', 'article',
        'Intro.\n\nSee [Old Two](' + OLD2_URL + ') here.\n');
      writeCitations(repo, [
        { url: OLD_URL, title: 'Old' },
        { url: OLD2_URL, title: 'Old 2' },
        { url: NEW_A, title: 'A' },
        { url: NEW_B, title: 'B' },
        { url: NEW_C, title: 'C' }
      ]);
      writeEligibility(repo, {
        pages: {
          'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B, NEW_C], 'page-b': pageBEligible }
        }
      });
    }

    function site1Ideas(repo: RepoFixture): CycleSiteLike['ideas'] {
      return lastCycle(repo).sites.find((site) => site.site_id === 'site-1')!.ideas;
    }

    test('F3: unchanged mutable lists make neither opener replace the ledger file', async () => {
      const repo = makeRepo();
      seedTwoPages(repo, [OLD2_URL, NEW_A]);
      const first = await runOpener(repo, OLD_URL);
      expect(first.code, first.stderr).toBe(0);
      const ledgerPath = path.join(repo.control, 'ledger.json');
      const bytes = fs.readFileSync(ledgerPath, 'utf8');
      const runs: { main: (args: string[]) => Promise<number>; args: string[] }[] = [
        { main: openerMain, args: [NETWORK_ID, OLD_URL] },
        { main: rebalanceMain, args: [NETWORK_ID] }
      ];
      const unchanged: boolean[] = [];
      for (const run of runs) {
        const inode = fs.statSync(ledgerPath).ino;
        const result = await runMain(run.main, run.args, {
          repoRoot: repo.root,
          specRoot: path.join(repo.root, '.spec')
        });
        expect(result.code, result.stderr).toBe(0);
        unchanged.push(fs.statSync(ledgerPath).ino === inode);
        expect(fs.readFileSync(ledgerPath, 'utf8')).toBe(bytes);
      }
      expect(unchanged).toEqual([true, true]);
    });

    test('F2: a drained and reshared idea still appends the newly withdrawn same-site group', async () => {
      const repo = makeRepo();
      seedTwoPages(repo, [NEW_A, NEW_B]);
      writePageFile(repo, 'site-1', 'page-b', 'article', 'See [A](' + NEW_A + ').\n');
      writeEligibility(repo, {
        pages: {
          'site-1': { home: [NEW_B], 'page-a': [OLD_URL, NEW_A], 'page-b': [NEW_A, NEW_B] }
        }
      });

      const first = await runOpener(repo, OLD_URL);
      expect(first.code, first.stderr).toBe(0);
      const firstId = site1Ideas(repo)[0].idea.idea_id;
      writeEligibility(repo, {
        pages: {
          'site-1': { home: [NEW_B], 'page-a': [OLD_URL, NEW_A, NEW_C], 'page-b': [NEW_A, NEW_B] }
        }
      });

      const second = await runOpener(repo, NEW_A);
      expect(second.code, second.stderr).toBe(0);
      const ideas = site1Ideas(repo);
      expect(ideas.map((entry) => entry.idea.replace_url)).toEqual([OLD_URL, NEW_A]);
      expect(ideas[0].idea.idea_id).toBe(firstId);
      expect(ideas[0].idea.candidate_urls).toEqual([NEW_C]);
      expect(ideas[1].idea.candidate_urls).toEqual([NEW_B]);
    });

    test('a second same-site withdrawal moves the pending idea to its remaining candidate', async () => {
      const repo = makeRepo();
      seedTwoPages(repo, [OLD2_URL, NEW_A]);

      const first = await runOpener(repo, OLD_URL);
      expect(first.code, first.stderr).toBe(0);
      expect(site1Ideas(repo)[0].idea.candidate_urls).toEqual([NEW_A, NEW_B, NEW_C]);
      const firstId = site1Ideas(repo)[0].idea.idea_id;

      // Pending {A,B,C} holds A and B; the later idea can only take A, so the
      // joint assignment moves the earlier idea to B and gives it A. The
      // round-robin then extends the earlier idea over its remaining C offer.
      const second = await runOpener(repo, OLD2_URL);
      expect(second.code, second.stderr).toBe(0);
      const ideas = site1Ideas(repo);
      expect(ideas.length).toBe(2);
      expect(ideas[0].idea.idea_id).toBe(firstId);
      expect(ideas[0].idea.candidate_urls).toEqual([NEW_B, NEW_C]);
      expect(ideas[1].idea.replace_url).toBe(OLD2_URL);
      expect(ideas[1].idea.candidate_urls).toEqual([NEW_A]);
    });

    test('a second same-site withdrawal leaves every pending group nonempty, disjoint and inside the cap', async () => {
      const repo = makeRepo();
      seedTwoPages(repo, [OLD2_URL, NEW_B, NEW_C]);
      writeDilutorsJson(repo, 'site-1', { 'page-a': [{ url: OLD_URL, title: 'Old' }] });
      const savedBytes = fs.readFileSync(path.join(repo.artifact, 'site-1', '04-content', 'dilutors.json'), 'utf8');

      const first = await runOpener(repo, OLD_URL);
      expect(first.code, first.stderr).toBe(0);
      const second = await runOpener(repo, OLD2_URL);
      expect(second.code, second.stderr).toBe(0);

      const ideas = site1Ideas(repo);
      expect(ideas.length).toBe(2);
      const first_ = ideas[0].idea.candidate_urls!;
      const second_ = ideas[1].idea.candidate_urls!;
      expect(first_.length).toBeGreaterThan(0);
      expect(second_.length).toBeGreaterThan(0);
      for (const url of first_) expect(second_).not.toContain(url);
      // No candidate is offered to the site more than the 3-site cap allows.
      for (const url of [...first_, ...second_]) {
        const offered = [first_, second_].filter((list) => list.includes(url));
        expect(offered.length, url).toBeLessThanOrEqual(1);
      }
      expect(fs.readFileSync(path.join(repo.artifact, 'site-1', '04-content', 'dilutors.json'), 'utf8'))
        .toBe(savedBytes);
    });

    test('a pending idea holding a valid choice keeps its list and choice bytes, and blocks a new idea by name', async () => {
      const repo = makeRepo();
      seedTwoPages(repo, [OLD2_URL, NEW_A]);
      const first = await runOpener(repo, OLD_URL);
      expect(first.code, first.stderr).toBe(0);
      const cycleId = lastCycle(repo).cycle_id;
      const firstId = site1Ideas(repo)[0].idea.idea_id;
      const choicePath = writeChoiceFile(repo, cycleId, firstId, [NEW_A, NEW_B, NEW_C], 'page-a');
      const choiceBytes = fs.readFileSync(choicePath, 'utf8');
      const cyclesAfterFirst = readLedger(repo).update_cycles;

      // The pending's fixed list alone holds A, the only URL the new idea
      // can take: the run halts naming the pending idea and records nothing.
      const second = await runOpener(repo, OLD2_URL);
      expect(second.code).not.toBe(0);
      expect(second.stderr).toContain('PREDEPLOY_NO_CANDIDATES');
      expect(second.stderr).toContain('blocked_by=site-1/' + firstId);
      const ledger = readLedger(repo);
      expect(ledger.update_cycles).toEqual(cyclesAfterFirst);
      const ideas = site1Ideas(repo);
      expect(ideas.length).toBe(1);
      expect(ideas[0].idea.idea_id).toBe(firstId);
      expect(ideas[0].idea.candidate_urls).toEqual([NEW_A, NEW_B, NEW_C]);
      expect(fs.readFileSync(choicePath, 'utf8')).toBe(choiceBytes);
    });

    test('a pending idea on another site gives up its last cap slot and keeps a guaranteed candidate', async () => {
      const repo = makeRepo();
      const X = 'https://new.example/x';
      const M1 = 'https://new.example/m1';
      writeConfig(repo, ['site-1', 'site-2', 'site-3', 'site-4']);
      writeLedger(repo, ['site-1', 'site-2', 'site-3', 'site-4'], null);
      for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
        writeSitemap(repo, siteId, [{ slug: 'page-a' }]);
        writePageFile(repo, siteId, 'home', 'home', 'home body.\n');
      }
      writePageFile(repo, 'site-1', 'page-a', 'article', CITING_BODY);
      writePageFile(repo, 'site-2', 'page-a', 'article',
        'Intro.\n\nSee [Old Two](' + OLD2_URL + ') here.\n');
      writePageFile(repo, 'site-3', 'page-a', 'article', 'Unrelated body.\n');
      writePageFile(repo, 'site-4', 'page-a', 'article', 'Unrelated body.\n');
      // X's last free cap slot sits in site-1's pending list (carriers
      // site-3 and site-4 plus site-1 fill the 3-site cap).
      writeDilutorsJson(repo, 'site-3', { 'page-a': [{ url: X, title: 'X' }] });
      writeDilutorsJson(repo, 'site-4', { 'page-a': [{ url: X, title: 'X' }] });
      writeCitations(repo, [
        { url: OLD_URL, title: 'Old' },
        { url: OLD2_URL, title: 'Old 2' },
        { url: X, title: 'X' },
        { url: M1, title: 'M1' }
      ]);
      writeEligibility(repo, {
        pages: {
          'site-1': { home: [M1], 'page-a': [OLD_URL, X, M1] },
          'site-2': { home: [M1], 'page-a': [OLD2_URL, X] },
          'site-3': { home: [M1], 'page-a': [X, M1] },
          'site-4': { home: [M1], 'page-a': [X, M1] }
        }
      });

      const first = await runOpener(repo, OLD_URL);
      expect(first.code, first.stderr).toBe(0);
      const site1First = lastCycle(repo).sites.find((site) => site.site_id === 'site-1')!;
      expect(site1First.ideas[0].idea.candidate_urls).toEqual([X, M1]);

      const second = await runOpener(repo, OLD2_URL);
      expect(second.code, second.stderr).toBe(0);
      const cycle = lastCycle(repo);
      const site1 = cycle.sites.find((site) => site.site_id === 'site-1')!;
      const site2 = cycle.sites.find((site) => site.site_id === 'site-2')!;
      expect(site1.ideas.length).toBe(1);
      // The pending's stored X loses the joint assignment to site-2's
      // idea; the re-share keeps the remaining takeable offer.
      expect(site1.ideas[0].idea.candidate_urls).toEqual([M1]);
      expect(site2.ideas.length).toBe(1);
      expect(site2.ideas[0].idea.candidate_urls).toEqual([X]);
    });

    test('an unchanged rerun writes nothing and touches no choice file', async () => {
      const repo = makeRepo();
      seedTwoPages(repo, [OLD2_URL, NEW_A]);
      const first = await runOpener(repo, OLD_URL);
      expect(first.code, first.stderr).toBe(0);
      const cycleId = lastCycle(repo).cycle_id;
      const firstId = site1Ideas(repo)[0].idea.idea_id;
      const choicePath = writeChoiceFile(repo, cycleId, firstId, [NEW_A, NEW_B, NEW_C], 'page-a');
      const choiceBytes = fs.readFileSync(choicePath, 'utf8');
      // Age the recorded choice: the judged page body changed, so the file
      // no longer validates and the first idea is re-shareable again. The
      // file must still sit untouched when nothing changes.
      writePageFile(repo, 'site-1', 'page-a', 'article', CITING_BODY + '\nExtra judged paragraph.\n');

      const second = await runOpener(repo, OLD2_URL);
      expect(second.code, second.stderr).toBe(0);
      const afterSecond = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');
      const cyclesAfterSecond = readLedger(repo).update_cycles as unknown[];

      // Same withdrawal again: no new idea, no taint and the re-share
      // reproduces the stored lists — ledger bytes and the recorded choice
      // file stay identical and no empty cycle opens.
      const third = await runOpener(repo, OLD2_URL);
      expect(third.code, third.stderr).toBe(0);
      expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(afterSecond);
      expect(readLedger(repo).update_cycles).toHaveLength(cyclesAfterSecond.length);
      expect(fs.readFileSync(choicePath, 'utf8')).toBe(choiceBytes);
      const ideas = site1Ideas(repo);
      expect(ideas.length).toBe(2);
      expect(ideas[0].idea.candidate_urls).toEqual([NEW_B, NEW_C]);
      expect(ideas[1].idea.candidate_urls).toEqual([NEW_A]);
    });

    test('completed and closed entries are never rewritten', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1']);
      writeLedger(repo, ['site-1'], [{
        cycle_id: 'cycle-open',
        opened_at: '2026-10-01T00:00:00Z',
        gate_intent: null,
        sites: [{
          site_id: 'site-1',
          state: 'open',
          suggestions_sha256: sha256('suggestions'),
          baseline: 'none',
          ideas: [
            {
              idea: { kind: 'dilutor_refresh', idea_id: 'idea-applied', replace_url: 'https://old.example/gone', candidate_urls: [NEW_C] },
              outcome: { status: 'applied', slugs: ['page-a'], dilutor_url: NEW_C },
              planned_slug: null
            },
            {
              idea: { kind: 'dilutor_refresh', idea_id: 'idea-rejected', replace_url: 'https://old.example/gone', candidate_urls: [NEW_B] },
              outcome: { status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN', detail: 'chose null' },
              planned_slug: null
            }
          ]
        }]
      }]);
      writeSitemap(repo, 'site-1', [{ slug: 'page-a' }]);
      writePageFile(repo, 'site-1', 'home', 'home', 'home body.\n');
      writePageFile(repo, 'site-1', 'page-a', 'article', CITING_BODY);
      writeCitations(repo, [
        { url: OLD_URL, title: 'Old' },
        { url: NEW_A, title: 'A' },
        { url: NEW_B, title: 'B' },
        { url: NEW_C, title: 'C' }
      ]);
      writeEligibility(repo, {
        pages: { 'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B] } }
      });
      const completedBefore = lastCycle(repo).sites[0].ideas;

      const result = await runOpener(repo, OLD_URL);
      expect(result.code, result.stderr).toBe(0);
      const ideas = site1Ideas(repo);
      expect(ideas.length).toBe(3);
      // Completed outcomes keep their entries byte-for-byte (deep equality
      // across the ledger's canonical key order).
      expect(ideas[0]).toEqual(completedBefore[0]);
      expect(ideas[1]).toEqual(completedBefore[1]);
      expect(ideas[2].idea.replace_url).toBe(OLD_URL);
    });
  });
});
