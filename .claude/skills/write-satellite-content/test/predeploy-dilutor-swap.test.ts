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
import { republishSite } from '../../admin-satellite-republish/scripts/republish';
import { ledgerBuildContract } from '../../_shared/libraries/build-record';
import {
  affectedSites,
  openCycleSite,
  updateOpenSite,
  type CycleIdea,
  type UpdateCycle,
  type UpdateIdea,
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { networkLedgerPath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { updateNetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import {
  publishSnapshot,
  snapshotTreeHash,
} from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import {
  configHash,
  pagesHash,
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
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

  test('check.fix F2: a network_id that is not one path segment is refused before any read, naming the value', async () => {
    const repo = makeRepo();
    const control = await runMain(openerMain, ['net-one', 'https://u.example/x'], {
      repoRoot: repo.root,
      specRoot: path.join(repo.root, '.spec')
    });
    expect(control.stderr, 'control: a one-segment network_id is not caught by the segment refusal; stderr=' + control.stderr).not.toContain('network_id is not one path segment');
    for (const bad of ['../escape', 'a/b', 'a\\b', '..', '.']) {
      const run = await runMain(openerMain, [bad, 'https://u.example/x'], {
        repoRoot: repo.root,
        specRoot: path.join(repo.root, '.spec')
      });
      expect(run.code, bad + ': traversal network_id exits non-zero; stderr=' + run.stderr).not.toBe(0);
      expect(run.stderr, bad + ': refusal names the network_id and the one-segment rule; stderr=' + run.stderr).toContain('network_id is not one path segment');
      expect(run.stderr, bad + ': refusal names the offending value; stderr=' + run.stderr).toContain(bad);
    }
  });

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

  // withdrawn-dilutor-drop criterion 1: an empty candidate set on a
  // withdrawn URL no longer halts — the withdrawal is recorded and each
  // citing group opens its idea with an empty candidate list, exit 0. This
  // fixture exercises two exhaustion stages at once: page-a's row offers
  // nothing beyond the failed URL itself (eligibility) except a URL the
  // body already cites (already-linked).
  test('criterion 2: an empty candidate set writes the withdrawal plus empty-candidate ideas and exits 0', async () => {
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

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    expect(result.stderr).not.toContain('PREDEPLOY_NO_CANDIDATES');
    const withdrawn = readLedger(repo).withdrawn_dilutors as { url: string; cycle_id: string | null }[];
    expect(withdrawn).toEqual([
      { url: OLD_URL, withdrawn_at: expect.any(String), cycle_id: null }
    ]);
    // Both sites cite the URL. site-1's row offers nothing beyond the
    // failed URL itself and an already-cited URL, so it takes the
    // empty-candidate idea; site-2's row still fits NEW_A, so its group is
    // covered with a real candidate in the same exit-0 run.
    const cycle = lastCycle(repo);
    const site1 = cycle.sites.find((entry) => entry.site_id === 'site-1')!;
    expect(site1.ideas.length).toBe(1);
    expect(site1.ideas[0].idea.kind).toBe('dilutor_refresh');
    expect(site1.ideas[0].idea.replace_url).toBe(OLD_URL);
    expect(site1.ideas[0].idea.candidate_urls).toEqual([]);
    expect(site1.ideas[0].outcome.status).toBe('pending');
    const site2 = cycle.sites.find((entry) => entry.site_id === 'site-2')!;
    expect(site2.ideas[0].idea.candidate_urls).toEqual([NEW_A]);
    // A rerun is a no-op: the covering empty idea suppresses duplicates.
    const bytes = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');
    const rerun = await runOpener(repo, OLD_URL);
    expect(rerun.code, rerun.stderr).toBe(0);
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(bytes);
  });

  test('criterion 7: a deployed citer that is not live refuses before any write, naming it', async () => {
    const repo = makeRepo();
    seedThreeSites(repo);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B] },
        'site-2': { home: [NEW_A], 'page-b': [OLD_URL, NEW_B] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    // site-2 carries the failed URL and counts as deployed (a snapshot tree
    // with no completed 09-deploy entry) while its current_state is not
    // live: design Q8 refuses it before the first ledger write.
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
    const before = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).not.toBe(0);
    expect(result.stderr).toContain('SATELLITE_REPUBLISH_REFUSED');
    expect(result.stderr).toContain('site-2');
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(before);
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

  // withdrawn-dilutor-drop criterion 1: capacity exhaustion is the same
  // empty-candidate outcome — sites 4 and 6 find no fitting replacement
  // under the cap/reservation filters and take empty-candidate ideas, while
  // site-2's covered group keeps its real candidate list, all in one exit-0
  // run.
  test('criterion 4 (fair share): capacity exhaustion writes empty-candidate ideas beside covered ones', async () => {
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
    expect(result.code, result.stderr).toBe(0);
    expect(result.stderr).not.toContain('PREDEPLOY_NO_CANDIDATES');
    const cycle = lastCycle(repo);
    const bySite = new Map(cycle.sites.map((site) => [site.site_id, site]));
    // The covered citing site keeps its real candidate; the two exhausted
    // sites record the empty-candidate idea for the same withdrawn URL.
    expect(bySite.get('site-2')!.ideas[0].idea.candidate_urls).toEqual([NEW_A]);
    for (const siteId of ['site-4', 'site-6']) {
      const site = bySite.get(siteId)!;
      expect(site.ideas.length, siteId + ' takes one idea').toBe(1);
      expect(site.ideas[0].idea.replace_url).toBe(OLD_URL);
      expect(site.ideas[0].idea.candidate_urls).toEqual([]);
    }
    const withdrawn = readLedger(repo).withdrawn_dilutors as { url: string }[];
    expect(withdrawn.map((entry) => entry.url)).toEqual([OLD_URL]);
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

  // withdrawn-dilutor-drop criterion 4 (non-open arm): the rerun for a
  // withdrawn URL is never refused by the identical-candidates rule — the
  // stored rejection belongs to the old non-withdrawn lane, so the rerun
  // opens a fresh idea for the same group. The refusal keeps firing for a
  // non-withdrawn repeat, proven by the selector-level exemption test.
  test('a rejected predeploy group on a withdrawn URL reopens instead of halting, including legacy ideas', async () => {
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
      const second: Awaited<ReturnType<typeof runOpener>> = await runOpener(repo, OLD_URL);
      expect(second.code, second.stderr).toBe(0);
      expect(second.stderr).not.toContain('REBALANCE_SAME_CANDIDATES');
      for (const siteId of ['site-1', 'site-2']) {
        const ideas = lastCycle(repo).sites.find((site) => site.site_id === siteId)!.ideas;
        const pendings = ideas.filter((entry) => entry.outcome.status === 'pending');
        expect(pendings.length, siteId + ' gains exactly one fresh pending idea').toBe(1);
        expect(pendings[0].idea.replace_url).toBe(OLD_URL);
        expect(pendings[0].idea.candidate_urls!.length > 0, 'the fresh idea carries candidates again').toBe(true);
      }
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

  test('withdrawal: recorded once, deduplicated, and a rerun is never refused as unbound', async () => {
    const repo = makeRepo();
    seedThreeSites(repo);
    writeEligibility(repo, {
      pages: {
        // page-a is eligible only for the failed URL itself -> its group
        // takes the empty-candidate idea under the drop lane.
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });

    const first = await runOpener(repo, OLD_URL);
    expect(first.code, first.stderr).toBe(0);
    const withdrawn = readLedger(repo).withdrawn_dilutors as { url: string; cycle_id: string | null }[];
    expect(withdrawn).toHaveLength(1);
    expect(withdrawn[0].url).toBe(OLD_URL);
    expect(withdrawn[0].cycle_id).toBeNull();

    // A rerun for an already withdrawn URL exits 0 on the covering empty
    // idea, never refuses on a bound check, and adds no second entry.
    const second = await runOpener(repo, OLD_URL);
    expect(second.code, second.stderr).toBe(0);
    expect(second.stderr).not.toContain('PREDEPLOY_URL_NOT_BOUND');
    expect(second.stderr).not.toContain('PREDEPLOY_NO_CANDIDATES');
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

  test('a stale pending idea whose sources no longer fit rewrites to the empty list on rerun', async () => {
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
    // eligibility rows: the mutable pending idea's recomputed pool is
    // empty, so the re-share rewrites it to the empty candidate list
    // (criterion 8) instead of halting.
    writePageFile(repo, 'site-1', 'page-a', 'article', 'See [A](' + NEW_A + ').\n');
    writePageFile(repo, 'site-2', 'page-b', 'article', 'See [B](' + NEW_B + ').\n');
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [NEW_A] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_B] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_C] }
      }
    });

    const rerun = await runOpener(repo, OLD_URL);
    expect(rerun.code, rerun.stderr).toBe(0);
    expect(rerun.stderr).not.toContain('PREDEPLOY_NO_CANDIDATES');
    for (const siteId of ['site-1', 'site-2']) {
      const site = lastCycle(repo).sites.find((entry) => entry.site_id === siteId)!;
      expect(site.ideas.length, siteId + ' keeps exactly its one rewrite').toBe(1);
      expect(site.ideas[0].idea.candidate_urls).toEqual([]);
      expect(site.ideas[0].outcome.status).toBe('pending');
    }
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

    test('a pending idea holding a valid choice keeps its list and choice bytes; the blocked group takes the empty-candidate idea', async () => {
      const repo = makeRepo();
      seedTwoPages(repo, [OLD2_URL, NEW_A]);
      const first = await runOpener(repo, OLD_URL);
      expect(first.code, first.stderr).toBe(0);
      const cycleId = lastCycle(repo).cycle_id;
      const firstId = site1Ideas(repo)[0].idea.idea_id;
      const choicePath = writeChoiceFile(repo, cycleId, firstId, [NEW_A, NEW_B, NEW_C], 'page-a');
      const choiceBytes = fs.readFileSync(choicePath, 'utf8');

      // The pending's fixed list alone holds A, the only URL the new idea
      // can take: blocked by another idea is an exhaustion stage, so the
      // withdrawn-URL group records the empty-candidate idea (brief
      // criterion 1) while the fixed pending is never disturbed.
      const second = await runOpener(repo, OLD2_URL);
      expect(second.code, second.stderr).toBe(0);
      expect(second.stderr).not.toContain('PREDEPLOY_NO_CANDIDATES');
      const ideas = site1Ideas(repo);
      expect(ideas.length).toBe(2);
      expect(ideas[0].idea.idea_id).toBe(firstId);
      expect(ideas[0].idea.candidate_urls).toEqual([NEW_A, NEW_B, NEW_C]);
      expect(ideas[1].idea.replace_url).toBe(OLD2_URL);
      expect(ideas[1].idea.candidate_urls).toEqual([]);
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

// deployed-dilutor-swap (brief done-criteria 1-7): the swap command repairs
// live sites. A live citing site gets an open-cycle entry carrying its
// deployed snapshot baseline and the same grouped dilutor_refresh idea a
// never-deployed citing site gets; every read-only refusal runs before the
// first ledger write; pendings on live open entries follow the withdrawal.
describe('deployed-dilutor-swap live repair', () => {
  const DEPLOYED_OUT = 'd'.repeat(64);
  const W1 = 'https://dead.example/w1';
  const W2 = 'https://dead.example/w2';
  const W3 = 'https://dead.example/w3';
  const W4 = 'https://dead.example/w4';
  const NEW_X = 'https://new.example/x';
  const NEW_X2 = 'https://new.example/x2';
  const NEW_Z3 = 'https://new.example/z3';
  const NEW_E3 = 'https://new.example/e3';

  // Any bound async op on this fixture root: the ledger and snapshot paths
  // resolve through the runMain binding.
  async function runBound<T>(repo: RepoFixture, fn: () => T | Promise<T>): Promise<T> {
    let value: T | undefined;
    const result = await runMain(async () => {
      value = await fn();
      return 0;
    }, [], { repoRoot: repo.root, specRoot: path.join(repo.root, '.spec') });
    if (result.code !== 0) throw new Error('runBound failed: ' + result.stderr);
    return value as T;
  }

  function republish(repo: RepoFixture, siteId: string): Promise<unknown> {
    return runBound(repo, () => republishSite(NETWORK_ID, siteId));
  }

  interface LiveSiteOpts { citing?: { slug: string; body?: string }[]; rebuilt?: boolean }

  // A live site: ledger site current_state 'live', a completed 09-deploy row
  // whose output_hash equals the published snapshot's dist hash. `rebuilt`
  // diverges the site's 07-build after the snapshot: the republish baseline
  // rule ignores the live dist.
  async function seedLiveSite(repo: RepoFixture, siteId: string, opts: LiveSiteOpts = {}): Promise<void> {
    const ledger = readLedger(repo);
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger,
      sites: (ledger.sites as { site_id: string; current_state: string }[]).map((site) =>
        site.site_id === siteId ? { ...site, current_state: 'live' } : site
      ),
      phase_log: [...(ledger.phase_log as unknown[]), {
        site_id: siteId, phase: '09-deploy', status: 'completed',
        started_at: '2026-10-01T00:00:00Z', completed_at: '2026-10-01T00:00:00Z',
        input_hash: sha256('in-' + siteId), output_hash: DEPLOYED_OUT, deliverables: [], error: null
      }]
    });
    for (const page of opts.citing ?? []) {
      writePageFile(repo, siteId, page.slug, 'article', page.body ?? CITING_BODY);
    }
    const siteRoot = path.join(repo.artifact, siteId);
    fs.mkdirSync(path.join(siteRoot, '07-build', 'dist'), { recursive: true });
    fs.writeFileSync(path.join(siteRoot, '07-build', 'dist', 'index.html'), '<title>' + siteId + '</title>\n');
    await runBound(repo, () => publishSnapshot(NETWORK_ID, siteId, siteRoot, {
      revision: sha256('rev-' + siteId),
      dist_tree_hash: DEPLOYED_OUT,
      version_id: null,
      deployed_at: '2026-10-01T00:00:00Z'
    }));
    if (opts.rebuilt === true) {
      fs.writeFileSync(path.join(siteRoot, '07-build', 'dist', 'index.html'), '<title>' + siteId + ' rebuilt</title>\n');
    }
  }

  async function republishAll(repo: RepoFixture, siteIds: string[]): Promise<void> {
    for (const siteId of siteIds) await republish(repo, siteId);
  }

  // A pending idea appended into the site's open entry by the mutator the
  // ledger lock exposes. Entries are producer-made; producers emit no
  // slugs-less or foreign-URL pendings on live entries, so those are seeded.
  async function seedPending(repo: RepoFixture, siteId: string, idea: Record<string, unknown>): Promise<void> {
    await runBound(repo, () =>
      updateNetworkLedger(networkLedgerPath(NETWORK_ID), (current) =>
        updateOpenSite(current, lastCycle(repo).cycle_id, siteId, (site) => ({
          ...site,
          ideas: [...site.ideas, {
            idea: idea as CycleIdea['idea'],
            outcome: { status: 'pending' as const },
            planned_slug: null
          }]
        }))
      )
    );
  }

  // The three-live-site fixture: snapshots match each site's last 09-deploy
  // output; site-1 cites failed_url on two pages that share eligible
  // NEW_A/NEW_B; the citing site's dist is rebuilt since the snapshot.
  // site-2's page-b does not link failed_url: the seed body would make it a
  // body citer whose fit row lacks the URL (review B F1).
  async function liveFixture(repo: RepoFixture): Promise<void> {
    seedThreeSites(repo);
    writeSitemap(repo, 'site-1', [{ slug: 'page-a' }, { slug: 'page-d' }]);
    writePageFile(repo, 'site-1', 'page-d', 'article', CITING_BODY);
    writePageFile(repo, 'site-2', 'page-b', 'article', 'Unrelated body.\n');
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      { url: NEW_A, title: 'A' },
      { url: NEW_B, title: 'B' },
      { url: NEW_C, title: 'C' }
    ]);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B], 'page-d': [OLD_URL, NEW_A, NEW_B] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    await seedLiveSite(repo, 'site-1', { rebuilt: true });
    await seedLiveSite(repo, 'site-2');
    await seedLiveSite(repo, 'site-3');
  }

  test('criterion 1: a live citing site gets a deployed-baseline entry with the grouped idea; withdrawal recorded once', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);

    const ledger = readLedger(repo);
    const withdrawn = ledger.withdrawn_dilutors as { url: string; cycle_id: string | null }[];
    expect(withdrawn.map((entry) => entry.url)).toEqual([OLD_URL]);

    const cycle = lastCycle(repo);
    expect(cycle.sites.map((site) => site.site_id)).toEqual(['site-1']);
    const site1 = cycle.sites[0];
    expect(site1.state).toBe('open');
    expect(site1.baseline_revision).toBe(sha256('rev-site-1'));
    expect(site1.baseline_dist_tree_hash).toBe(DEPLOYED_OUT);
    expect(site1.suggestions_sha256).toBe(sha256('predeploy-dilutor-swap:' + OLD_URL));
    expect(site1.ideas.length).toBe(1);
    expect(site1.ideas[0].idea.kind).toBe('dilutor_refresh');
    expect(site1.ideas[0].idea.replace_url).toBe(OLD_URL);
    expect(site1.ideas[0].idea.slugs).toEqual(['page-a', 'page-d']);
    expect(site1.ideas[0].idea.candidate_urls).toEqual([NEW_A, NEW_B]);
    expect(site1.ideas[0].outcome.status).toBe('pending');

    const ledgerBytes = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');
    const rerun = await runOpener(repo, OLD_URL);
    expect(rerun.code, rerun.stderr).toBe(0);
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(ledgerBytes);
  });

  test('a live page whose body cites a URL its refreshed fit row dropped still gets a repair entry', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    // A fit refresh judges the current citation subset without rewriting
    // page bodies: site-3's page-c still links OLD_URL although its row
    // no longer offers it.
    writePageFile(repo, 'site-3', 'page-c', 'article', CITING_BODY);
    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    const cycle = lastCycle(repo);
    expect(cycle.sites.map((site) => site.site_id)).toEqual(['site-1', 'site-3']);
    const site3 = cycle.sites[1];
    expect(site3.baseline_revision).toBe(sha256('rev-site-3'));
    expect(site3.baseline_dist_tree_hash).toBe(DEPLOYED_OUT);
    expect(site3.ideas.length).toBe(1);
    expect(site3.ideas[0].idea.replace_url).toBe(OLD_URL);
    expect(site3.ideas[0].idea.slugs).toEqual(['page-c']);
    expect(site3.ideas[0].idea.candidate_urls).toEqual([NEW_A]);
  });

  test('placement: the idea appends into the citing site\'s open entry, keeping its baseline, hash and earlier ideas', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    await republishAll(repo, ['site-1', 'site-2']);
    const kept = lastCycle(repo).sites.find((site) => site.site_id === 'site-1')!;
    expect(kept.baseline_revision).toBe(sha256('rev-site-1'));

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    const entry = lastCycle(repo).sites.find((site) => site.site_id === 'site-1')!;
    expect(entry.baseline_revision).toBe(kept.baseline_revision);
    expect(entry.baseline_dist_tree_hash).toBe(kept.baseline_dist_tree_hash);
    expect(entry.suggestions_sha256).toBe(kept.suggestions_sha256);
    expect(entry.ideas.length).toBe(1);
    expect(entry.ideas[0].idea.replace_url).toBe(OLD_URL);
    // site-2's republish entry stays idea-less; site-3 gets nothing.
    expect(lastCycle(repo).sites.find((site) => site.site_id === 'site-2')!.ideas).toEqual([]);
    expect(lastCycle(repo).sites.find((site) => site.site_id === 'site-3')).toBeUndefined();

    // A second withdrawal for a second cited URL appends a second idea into
    // the same entry; the earlier idea stays.
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      { url: OLD2_URL, title: 'Old 2' },
      { url: NEW_A, title: 'A' },
      { url: NEW_B, title: 'B' },
      { url: NEW_C, title: 'C' }
    ]);
    writePageFile(repo, 'site-1', 'page-e', 'article', 'See [Old Two](' + OLD2_URL + ').\n');
    writeSitemap(repo, 'site-1', [{ slug: 'page-a' }, { slug: 'page-d' }, { slug: 'page-e' }]);
    writeEligibility(repo, {
      pages: {
        'site-1': {
          home: [NEW_A],
          'page-a': [OLD_URL, NEW_A, NEW_B],
          'page-d': [OLD_URL, NEW_A, NEW_B],
          'page-e': [OLD2_URL, NEW_A, NEW_C]
        },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    const second = await runOpener(repo, OLD2_URL);
    expect(second.code, second.stderr).toBe(0);
    const after = lastCycle(repo).sites.find((site) => site.site_id === 'site-1')!;
    expect(after.ideas.length).toBe(2);
    expect(after.ideas[1].idea.replace_url).toBe(OLD2_URL);
    expect(after.suggestions_sha256).toBe(kept.suggestions_sha256);
  });

  test('placement: an open cycle gains a deployed entry for the citing site', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    await republish(repo, 'site-2');
    const cycleId = lastCycle(repo).cycle_id;

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    const cycle = lastCycle(repo);
    expect(cycle.cycle_id).toBe(cycleId);
    const site1 = cycle.sites.find((site) => site.site_id === 'site-1')!;
    expect(site1.baseline_revision).toBe(sha256('rev-site-1'));
    expect(site1.baseline_dist_tree_hash).toBe(DEPLOYED_OUT);
    expect(site1.suggestions_sha256).toBe(sha256('predeploy-dilutor-swap:' + OLD_URL));
    expect(site1.ideas.length).toBe(1);
  });

  test('placement: a closed cycle leaves the run opening a new cycle with the deployed entry', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    await republish(repo, 'site-2');
    await runBound(repo, () =>
      updateNetworkLedger(networkLedgerPath(NETWORK_ID), (current) =>
        updateOpenSite(current, lastCycle(repo).cycle_id, 'site-2', (site) => ({ ...site, state: 'deployed' }))
      )
    );
    const closedId = lastCycle(repo).cycle_id;

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    const cycle = lastCycle(repo);
    expect(cycle.cycle_id).not.toBe(closedId);
    expect(cycle.sites.map((site) => site.site_id)).toEqual(['site-1']);
    const site1 = cycle.sites[0];
    expect(site1.baseline_revision).toBe(sha256('rev-site-1'));
    expect(site1.ideas.length).toBe(1);
  });

  test('placement: a closed entry in an open cycle halts REPUBLISH_CYCLE_BUSY with the ledger byte-identical', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    const ledger = readLedger(repo);
    const closedEntry = {
      site_id: 'site-1', state: 'deployed', suggestions_sha256: sha256('closed'),
      baseline_revision: sha256('rev-site-1'), baseline_dist_tree_hash: DEPLOYED_OUT,
      ideas: []
    };
    const openEntry = {
      site_id: 'site-2', state: 'open', suggestions_sha256: sha256('open'),
      baseline_revision: sha256('rev-site-2'), baseline_dist_tree_hash: DEPLOYED_OUT,
      ideas: []
    };
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger,
      update_cycles: [{
        cycle_id: 'cycle-busy', opened_at: '2026-10-01T00:00:00Z', gate_intent: null,
        sites: [closedEntry, openEntry]
      }]
    });
    const before = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');

    const result = await runOpener(repo, OLD_URL);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('REPUBLISH_CYCLE_BUSY');
    expect(result.stderr).toContain('cycle-busy');
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(before);
  });

  test('refusals needing only a read run before the first ledger write', async () => {
    const cases: { name: string; seed: (repo: RepoFixture) => void | Promise<void>; code: string; url?: string }[] = [
      {
        name: 'unbound URL',
        seed: async (repo) => { await liveFixture(repo); },
        code: 'PREDEPLOY_URL_NOT_BOUND',
        url: NEW_C
      },
      {
        name: 'stale fit',
        seed: async (repo) => {
          await liveFixture(repo);
          const file = path.join(repo.artifact, '00-network', 'dilutor-eligibility.json');
          const doc = JSON.parse(fs.readFileSync(file, 'utf8')) as { binding: { config_sha256: string } };
          doc.binding.config_sha256 = 'f'.repeat(64);
          writeJson(file, doc);
        },
        code: 'PLAN_FIT_STALE'
      },
      {
        name: 'citing page without an eligibility row',
        seed: async (repo) => {
          await liveFixture(repo);
          const file = path.join(repo.artifact, '00-network', 'dilutor-eligibility.json');
          const doc = JSON.parse(fs.readFileSync(file, 'utf8')) as { pages: { site_id: string; slug: string }[] };
          doc.pages = doc.pages.filter((page) => !(page.site_id === 'site-1' && page.slug === 'page-a'));
          writeJson(file, doc);
        },
        code: 'PREDEPLOY_FIT_PAGE_MISSING'
      },
      {
        name: 'live citer without a snapshot',
        seed: async (repo) => {
          await liveFixture(repo);
          fs.rmSync(path.join(repo.control, 'deployed', 'site-1'), { recursive: true, force: true });
        },
        code: 'REPUBLISH_BASELINE_MISSING'
      },
      {
        name: 'snapshot disagreeing with the last deploy',
        seed: async (repo) => {
          await liveFixture(repo);
          const ledger = readLedger(repo);
          writeJson(path.join(repo.control, 'ledger.json'), {
            ...ledger,
            phase_log: (ledger.phase_log as { site_id: string; output_hash: string }[]).map((entry) =>
              entry.site_id === 'site-1' ? { ...entry, output_hash: 'f'.repeat(64) } : entry
            )
          });
        },
        code: 'REPUBLISH_BASELINE_MISMATCH'
      },
      {
        name: 'deployed citer that is not live',
        seed: async (repo) => {
          await liveFixture(repo);
          const ledger = readLedger(repo);
          writeJson(path.join(repo.control, 'ledger.json'), {
            ...ledger,
            sites: (ledger.sites as { site_id: string; current_state: string }[]).map((site) =>
              site.site_id === 'site-1' ? { ...site, current_state: 'approved' } : site
            )
          });
        },
        code: 'SATELLITE_REPUBLISH_REFUSED'
      }
    ];
    for (const kase of cases) {
      const repo = makeRepo();
      await kase.seed(repo);
      const before = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');
      const result = await runOpener(repo, kase.url ?? OLD_URL);
      expect(result.code, kase.name + ': ' + result.stdout).not.toBe(0);
      expect(result.stderr, kase.name).toContain(kase.code);
      expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8'), kase.name).toBe(before);
    }
  });

  test('an already-withdrawn URL that is no longer bound still reaches pending reconciliation', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    await republish(repo, 'site-2');
    // W is withdrawn and unbound (no eligibility row, no citation): a
    // pending on site-2's open entry holding it still drains.
    const ledger = readLedger(repo);
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger,
      withdrawn_dilutors: [{ url: W1, withdrawn_at: '2026-10-01T00:00:00Z', cycle_id: null }]
    });
    await seedPending(repo, 'site-2', {
      kind: 'dilutor_refresh', idea_id: 'pend-w', replace_url: 'https://old.example/z',
      candidate_urls: [W1, NEW_A], slugs: ['page-b']
    });
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B], 'page-d': [OLD_URL, NEW_A, NEW_B] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A, NEW_B] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    const result = await runOpener(repo, W1);
    expect(result.code, result.stderr).toBe(0);
    expect(result.stderr).not.toContain('PREDEPLOY_URL_NOT_BOUND');
    const site2 = lastCycle(repo).sites.find((site) => site.site_id === 'site-2')!;
    expect(site2.ideas[0].idea.candidate_urls).not.toContain(W1);
  });

  test('live pendings follow the withdrawal: drain, re-share, fixed lists and reservations', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    await republishAll(repo, ['site-1', 'site-2', 'site-3']);
    // site-1: mutable pending whose pool shrinks and a fixed pending whose
    // post-subtraction list keeps a recorded valid choice.
    await seedPending(repo, 'site-1', {
      kind: 'dilutor_refresh', idea_id: 'pend-m', replace_url: 'https://old.example/m',
      candidate_urls: [W2, NEW_X2], slugs: ['page-a']
    });
    await seedPending(repo, 'site-1', {
      kind: 'dilutor_refresh', idea_id: 'pend-f', replace_url: 'https://old.example/f',
      candidate_urls: [W2, NEW_X], slugs: ['page-a']
    });
    // The fixed pending's choice was recorded against the post-subtraction
    // list, so the drain leaves it valid and the idea stays fixed.
    const bodyA = parseMarkdownDocument(
      fs.readFileSync(path.join(repo.artifact, 'site-1', '04-content', 'pages', 'page-a.md'), 'utf8')
    ).body;
    const cycleId = lastCycle(repo).cycle_id;
    writeJson(path.join(repo.artifact, 'site-1', '04-content', 'update-choices', cycleId, 'pend-f.json'), {
      cycle_id: cycleId, idea_id: 'pend-f', candidate_urls: [NEW_X],
      judged_sources: [{ slug: 'page-a', body_sha256: sha256(bodyA) }], dilutor_url: null
    });
    // site-2: a slugs-less (cadence) pending — fixed, never re-shared.
    await seedPending(repo, 'site-2', {
      kind: 'dilutor_refresh', idea_id: 'pend-c', replace_url: 'https://old.example/c',
      candidate_urls: [W3, NEW_C]
    });
    // site-3: a mutable pending re-shares beyond mere subtraction.
    await seedPending(repo, 'site-3', {
      kind: 'dilutor_refresh', idea_id: 'pend-r', replace_url: 'https://old.example/r',
      candidate_urls: [W3, NEW_Z3], slugs: ['page-c']
    });
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      { url: W2, title: 'W2' }, { url: W3, title: 'W3' },
      { url: NEW_A, title: 'A' }, { url: NEW_B, title: 'B' }, { url: NEW_C, title: 'C' },
      { url: NEW_X, title: 'X' }, { url: NEW_X2, title: 'X2' },
      { url: NEW_Z3, title: 'Z3' }, { url: NEW_E3, title: 'E3' }
    ]);
    writeEligibility(repo, {
      pages: {
        'site-1': {
          home: [NEW_A],
          'page-a': [OLD_URL, NEW_A, NEW_B, NEW_X, NEW_X2, W2],
          'page-d': [OLD_URL, NEW_A, NEW_B]
        },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A, NEW_C] },
        'site-3': { home: [NEW_A], 'page-c': [W3, NEW_Z3, NEW_E3] }
      }
    });
    // Withdraw W2 and W3 first so this run's pendings already hold
    // withdrawn URLs; the run URL is the citing site's OLD_URL, so the
    // group is planned while the live pendings drain and reconcile.
    const ledger = readLedger(repo);
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger,
      withdrawn_dilutors: [
        { url: W2, withdrawn_at: '2026-10-01T00:00:00Z', cycle_id: null },
        { url: W3, withdrawn_at: '2026-10-01T00:00:00Z', cycle_id: null }
      ]
    });
    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    const receipt = JSON.parse(result.stdout) as {
      drained: { site_id: string; idea_id: string }[];
      reshared: { site_id: string; idea_id: string; to: string[] }[];
    };
    const cycle = lastCycle(repo);
    const site1 = cycle.sites.find((site) => site.site_id === 'site-1')!;
    const site2 = cycle.sites.find((site) => site.site_id === 'site-2')!;
    const site3 = cycle.sites.find((site) => site.site_id === 'site-3')!;
    expect(receipt.drained.map((entry) => entry.site_id + '/' + entry.idea_id).sort())
      .toEqual(['site-1/pend-f', 'site-1/pend-m', 'site-2/pend-c', 'site-3/pend-r'].sort());

    // Mutable: re-entered the selector — the persisted list beats pure
    // subtraction ([NEW_X2] alone would be the drain result).
    const pendM = site1.ideas.find((entry) => entry.idea.idea_id === 'pend-m')!;
    expect(pendM.idea.candidate_urls).not.toContain(W2);
    expect(pendM.idea.candidate_urls!.length).toBeGreaterThan(1);
    // Fixed: the drain is its only rewrite; no re-share row; X stays
    // reserved — the new OLD_URL idea on site-1 cannot take NEW_X.
    const pendF = site1.ideas.find((entry) => entry.idea.idea_id === 'pend-f')!;
    expect(pendF.idea.candidate_urls).toEqual([NEW_X]);
    expect(receipt.reshared.some((entry) => entry.idea_id === 'pend-f')).toBe(false);
    const newIdea = site1.ideas.find((entry) => entry.idea.replace_url === OLD_URL)!;
    expect(newIdea.idea.candidate_urls).not.toContain(NEW_X);
    // Cadence pending: subtraction persisted, never re-shared.
    const pendC = site2.ideas.find((entry) => entry.idea.idea_id === 'pend-c')!;
    expect(pendC.idea.candidate_urls).toEqual([NEW_C]);
    expect(receipt.reshared.some((entry) => entry.idea_id === 'pend-c')).toBe(false);
    // Live mutable re-share extends past subtraction.
    const pendR = site3.ideas.find((entry) => entry.idea.idea_id === 'pend-r')!;
    expect(pendR.idea.candidate_urls).toEqual([NEW_Z3, NEW_E3]);
  });

  test('a cadence pending on a live site drained to empty is reported in unreplanned and the run exits 0', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    await republishAll(repo, ['site-1', 'site-2']);
    await seedPending(repo, 'site-2', {
      kind: 'dilutor_refresh', idea_id: 'pend-empty', replace_url: 'https://old.example/g',
      candidate_urls: [W4]
    });
    const ledger = readLedger(repo);
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger,
      withdrawn_dilutors: [{ url: W4, withdrawn_at: '2026-10-01T00:00:00Z', cycle_id: null }]
    });
    const result = await runOpener(repo, W4);
    expect(result.code, result.stderr).toBe(0);
    const receipt = JSON.parse(result.stdout) as {
      unreplanned: { site_id: string; idea_id: string; cadence: boolean }[];
    };
    expect(receipt.unreplanned).toEqual([
      { site_id: 'site-2', idea_id: 'pend-empty', replace_url: 'https://old.example/g', lost: [W4], cadence: true }
    ]);
    const site2 = lastCycle(repo).sites.find((site) => site.site_id === 'site-2')!;
    expect(site2.ideas[0].idea.candidate_urls).toEqual([]);
  });

  test('a cadence idea drained to empty preserves a new repair group on the same live site', async () => {
    const repo: RepoFixture = makeRepo();
    await liveFixture(repo);
    writePageFile(repo, 'site-2', 'page-b', 'article', 'Plain body.\n');
    await republish(repo, 'site-1');
    await seedPending(repo, 'site-1', {
      kind: 'dilutor_refresh', idea_id: 'cadence-old', replace_url: OTHER_URL,
      candidate_urls: [OLD_URL]
    });
    writePageFile(repo, 'site-3', 'page-c', 'article', 'See [W4](' + W4 + ').\n');
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      { url: NEW_A, title: 'A' },
      { url: NEW_B, title: 'B' },
      { url: NEW_C, title: 'C' },
      { url: W4, title: 'W4' }
    ]);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B], 'page-d': [OLD_URL, NEW_A, NEW_B] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A] },
        'site-3': { home: [NEW_A], 'page-c': [W4] }
      }
    });

    // withdrawn-dilutor-drop adaptation: the drain and the repair group now
    // share ONE run. Before this leaf the withdrawal run halted
    // PREDEPLOY_NO_CANDIDATES and discarded its rewrite, so the cadence drain
    // only surfaced in the next run; with the halt removed the withdrawal run
    // itself subtracts the withdrawn URL from cadence-old while opening the
    // repair group — the same ledger-mutation interaction 6c47f20aba fixed.
    const result: Awaited<ReturnType<typeof runOpener>> = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    const ideas: CycleSiteLike['ideas'] = lastCycle(repo).sites[0].ideas;
    expect(ideas.map((entry) => entry.idea.replace_url)).toEqual([OTHER_URL, OLD_URL]);
    expect(ideas[0].idea.candidate_urls).toEqual([]);
    expect(ideas[1].idea.candidate_urls).toEqual([NEW_A, NEW_B]);
    expect(ideas[1].idea.slugs).toEqual(['page-a', 'page-d']);
    const receipt: {
      ideas: { site_id: string; idea_id: string }[];
      unreplanned: { site_id: string; idea_id: string; cadence: boolean }[];
      reshared: { site_id: string; idea_id: string }[];
    } = JSON.parse(result.stdout);
    expect(receipt.ideas).toEqual([{ site_id: 'site-1', idea_id: ideas[1].idea.idea_id }]);
    expect(receipt.unreplanned).toEqual([
      { site_id: 'site-1', idea_id: 'cadence-old', replace_url: OTHER_URL, lost: [OLD_URL], cadence: true }
    ]);
    expect(receipt.reshared).toEqual([]);
  });

  test('a live pending group drained to empty with no eligible replacement persists its drain before halting', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    await republish(repo, 'site-2');
    await seedPending(repo, 'site-2', {
      kind: 'dilutor_refresh', idea_id: 'pend-halt', replace_url: 'https://old.example/g',
      candidate_urls: [W4], slugs: ['page-b']
    });
    const ledger = readLedger(repo);
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger,
      withdrawn_dilutors: [{ url: W4, withdrawn_at: '2026-10-01T00:00:00Z', cycle_id: null }]
    });
    // The group's fit row offers nothing beyond the withdrawn W4: the
    // mutable pending re-enters the selector, exhausts, and the run
    // persists its drained list before halting (criterion 3; review B F4).
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B], 'page-d': [OLD_URL, NEW_A, NEW_B] },
        'site-2': { home: [NEW_A], 'page-b': [W4] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    const halted = await runOpener(repo, W4);
    expect(halted.code).not.toBe(0);
    expect(halted.stderr).toContain('PREDEPLOY_NO_CANDIDATES');
    expect(halted.stderr).toContain('site-2/pend-halt');
    const site2 = lastCycle(repo).sites.find((site) => site.site_id === 'site-2')!;
    expect(site2.ideas[0].idea.candidate_urls).toEqual([]);
  });

  test('a swap-made grouped live pending drained by a later swap keeps its empty list and exits 0', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    // Both pending and withdrawal come from real swap runs: the first swap
    // creates the grouped pending holding only NEW_A, the second withdraws
    // NEW_A and the mutable rewrite keeps the drained empty list
    // (withdrawn-dilutor-drop criterion 8) instead of halting.
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A], 'page-d': [OLD_URL, NEW_A] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    const first = await runOpener(repo, OLD_URL);
    expect(first.code, first.stderr).toBe(0);
    const site1 = lastCycle(repo).sites.find((site) => site.site_id === 'site-1')!;
    expect(site1.ideas[0].idea.candidate_urls).toEqual([NEW_A]);
    const second = await runOpener(repo, NEW_A);
    expect(second.code, second.stderr).toBe(0);
    expect(second.stderr).not.toContain('PREDEPLOY_NO_CANDIDATES');
    const ledger = readLedger(repo);
    const withdrawn = ledger.withdrawn_dilutors as { url: string }[];
    expect(withdrawn.map((entry) => entry.url)).toEqual([OLD_URL, NEW_A]);
    const site1After = lastCycle(repo).sites.find((site) => site.site_id === 'site-1')!;
    expect(site1After.ideas[0].idea.candidate_urls).toEqual([]);
    expect(site1After.ideas[0].outcome.status).toBe('pending');
  });

  test('an exhausted live group drains beside a healthy pending and is byte-quiet on retry', async () => {
    const repo: RepoFixture = makeRepo();
    await liveFixture(repo);
    writePageFile(repo, 'site-2', 'page-b', 'article', 'See [Old Two](' + OLD2_URL + ').\n');
    writeCitations(repo, [
      { url: OLD_URL, title: 'Old' },
      { url: OLD2_URL, title: 'Old Two' },
      { url: NEW_A, title: 'A' },
      { url: NEW_B, title: 'B' }
    ]);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A], 'page-d': [OLD_URL, NEW_A] },
        'site-2': { home: [NEW_A], 'page-b': [OLD2_URL, NEW_B] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    const first: Awaited<ReturnType<typeof runOpener>> = await runOpener(repo, OLD_URL);
    expect(first.code, first.stderr).toBe(0);
    const second: Awaited<ReturnType<typeof runOpener>> = await runOpener(repo, OLD2_URL);
    expect(second.code, second.stderr).toBe(0);
    expect(lastCycle(repo).sites.map((site) => site.ideas[0].idea.candidate_urls)).toEqual([[NEW_A], [NEW_B]]);
    const healthy: CycleSiteLike = lastCycle(repo).sites[1];

    const third: Awaited<ReturnType<typeof runOpener>> = await runOpener(repo, NEW_A);
    expect(third.code, third.stderr).toBe(0);
    expect(third.stderr).not.toContain('PREDEPLOY_NO_CANDIDATES');
    expect(lastCycle(repo).sites[0].ideas[0].idea.candidate_urls).toEqual([]);
    expect(lastCycle(repo).sites[1]).toEqual(healthy);

    const bytes: string = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');
    const retried: Awaited<ReturnType<typeof runOpener>> = await runOpener(repo, NEW_A);
    expect(retried.code, retried.stderr).toBe(0);
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(bytes);
  });

  test('a mutable live group drained to empty re-enters the selector and takes the refreshed fit', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    // site-2's page-b cites OLD_URL and its row offers it: the first swap
    // records a grouped pending on the site's open entry.
    writePageFile(repo, 'site-2', 'page-b', 'article', CITING_BODY);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B], 'page-d': [OLD_URL, NEW_A, NEW_B] },
        'site-2': { home: [NEW_A], 'page-b': [OLD_URL, NEW_A] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    const first = await runOpener(repo, OLD_URL);
    expect(first.code, first.stderr).toBe(0);
    const site2 = lastCycle(repo).sites.find((site) => site.site_id === 'site-2')!;
    expect(site2.ideas[0].idea.candidate_urls).toEqual([NEW_A]);
    // The fit refresh widens the group's row with NEW_C; the second swap
    // withdraws the pending's only candidate, so it re-enters the
    // selector and lands on NEW_C (review B F2's two-swap sequence).
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [NEW_A, NEW_B], 'page-d': [NEW_A, NEW_B] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A, NEW_C] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    const second = await runOpener(repo, NEW_A);
    expect(second.code, second.stderr).toBe(0);
    const site2After = lastCycle(repo).sites.find((site) => site.site_id === 'site-2')!;
    expect(site2After.ideas[0].idea.candidate_urls).toEqual([NEW_C]);
  });

  test('a fixed live pending drained to empty is the post-write halt with the drain persisted', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    await republish(repo, 'site-2');
    await seedPending(repo, 'site-2', {
      kind: 'dilutor_refresh', idea_id: 'pend-fixed', replace_url: 'https://old.example/g',
      candidate_urls: [W4], slugs: ['page-b']
    });
    const bodyB = parseMarkdownDocument(
      fs.readFileSync(path.join(repo.artifact, 'site-2', '04-content', 'pages', 'page-b.md'), 'utf8')
    ).body;
    const cycleId = lastCycle(repo).cycle_id;
    writeJson(path.join(repo.artifact, 'site-2', '04-content', 'update-choices', cycleId, 'pend-fixed.json'), {
      cycle_id: cycleId, idea_id: 'pend-fixed', candidate_urls: [],
      judged_sources: [{ slug: 'page-b', body_sha256: sha256(bodyB) }], dilutor_url: null
    });
    const ledger = readLedger(repo);
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger,
      withdrawn_dilutors: [{ url: W4, withdrawn_at: '2026-10-01T00:00:00Z', cycle_id: null }]
    });
    const halted = await runOpener(repo, W4);
    expect(halted.code).not.toBe(0);
    expect(halted.stderr).toContain('PREDEPLOY_NO_CANDIDATES');
    const site2 = lastCycle(repo).sites.find((site) => site.site_id === 'site-2')!;
    expect(site2.ideas[0].idea.candidate_urls).toEqual([]);
  });

  test('deploy acceptance: swap-written live entries carry the inputs the deploy preflight accepts', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    await republishAll(repo, ['site-1', 'site-2', 'site-3']);
    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);

    const ledger = readLedger(repo);
    const config = JSON.parse(fs.readFileSync(path.join(repo.control, 'satellite-network-config.json'), 'utf8')) as never;
    expect(affectedSites(ledger as never, config)).toEqual(['site-1', 'site-2', 'site-3']);
    // The inputs preflight reads for a live redeploy: renderer build
    // contract, live state and a non-null open entry. The freshness half of
    // the contract needs a build record this leaf does not produce.
    expect(ledgerBuildContract(ledger as never)).toBe('renderer');
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      const site = (ledger.sites as { site_id: string; current_state: string }[]).find((entry) => entry.site_id === siteId)!;
      expect(site.current_state).toBe('live');
      const entry = openCycleSite(ledger as never, siteId);
      expect(entry).toBeDefined();
      const entrySite = entry!.site as { baseline_revision?: string; baseline_dist_tree_hash?: string };
      expect(entrySite.baseline_revision).toBe(sha256('rev-' + siteId));
      expect(entrySite.baseline_dist_tree_hash).toBe(DEPLOYED_OUT);
    }
  });

  test('receipt: write and no-write runs state the permanent withdrawal, planned ideas and next build targets', async () => {
    const repo = makeRepo();
    await liveFixture(repo);
    await republishAll(repo, ['site-1', 'site-2']);
    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    const written = JSON.parse(result.stdout) as {
      withdrawn_url: string; withdrawal_effect: string; affected_sites: string[];
      ideas: { site_id: string; idea_id: string }[]; not_covered: string[]; written: boolean;
    };
    expect(written.written).toBe(true);
    expect(written.withdrawn_url).toBe(OLD_URL);
    expect(written.withdrawal_effect).toContain('permanent');
    expect(written.affected_sites).toEqual(['site-1', 'site-2']);
    expect(written.ideas.map((entry) => entry.site_id)).toEqual(['site-1']);
    expect(written.not_covered).not.toContain('site-2');

    const rerun = await runOpener(repo, OLD_URL);
    expect(rerun.code, rerun.stderr).toBe(0);
    const quiet = JSON.parse(rerun.stdout) as {
      withdrawn_url: string; withdrawal_effect: string; affected_sites: string[];
      ideas: unknown[]; not_covered: string[]; written: boolean;
    };
    expect(quiet.written).toBe(false);
    expect(quiet.withdrawn_url).toBe(OLD_URL);
    expect(quiet.withdrawal_effect).toContain('permanent');
    expect(quiet.affected_sites).toEqual(['site-1', 'site-2']);
    expect(quiet.ideas).toEqual([]);
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      expect(quiet.not_covered).not.toContain(siteId);
    }
  });

  test('docs: the header, runbook, liveness halt text and verify remedy name the command for live sites', () => {
    const opener = fs.readFileSync(path.join(WORKTREE, '.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts'), 'utf8');
    const header = opener.slice(0, opener.indexOf('import '));
    expect(header).toContain('live');

    const runbook = fs.readFileSync(path.join(WORKTREE, '.claude/workspaces/seo/satellite-network/runbook.md'), 'utf8');
    const swapPara = runbook.split('\n').find((line) => line.includes('predeploy_dilutor_swap'))!;
    expect(swapPara).toContain('live');
    expect(swapPara).toContain('/satellite-republish');
    expect(swapPara).toContain('content-review');
    const verifyPara = runbook.split('\n').find((line) => line.includes('`verify-network`'))!;
    expect(verifyPara).toContain('predeploy-dilutor-swap.ts');
    expect(verifyPara).not.toContain('publish cadence');

    const liveness = fs.readFileSync(
      path.join(WORKTREE, '.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md'), 'utf8'
    );
    expect(liveness).toContain('predeploy-dilutor-swap.ts');
    expect(liveness).not.toContain('run-drip-cadence` covers deployed networks');

    const verify = fs.readFileSync(path.join(WORKTREE, '.claude/skills/write-satellite-content/scripts/verify-network.ts'), 'utf8');
    expect(verify).not.toContain('publish cadence');
  });
});

// attested-dilutor-sources: the swap removes the withdrawn URL's attestation
// row in its withdrawal write; attest-dilutor.ts writes one row per cited URL
// and refuses an uncited URL, a withdrawn URL and a blank note. The attest
// module is imported per case so the swap cases above load without it.
interface AttestationLike {
  url: string;
  attested_at: string;
  note: string;
}

const ATTESTED_EARLIER = '2026-10-02T00:00:00.000Z';

function patchLedger(repo: RepoFixture, patch: Record<string, unknown>): void {
  writeJson(path.join(repo.control, 'ledger.json'), { ...readLedger(repo), ...patch });
}

function ledgerBytes(repo: RepoFixture): string {
  return fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');
}

async function runAttest(repo: RepoFixture, args: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  const { main } = await import('../scripts/attest-dilutor');
  return runMain(main, args, { repoRoot: repo.root, specRoot: path.join(repo.root, '.spec') });
}

// seedThreeSites plus saved dilutors.json files: site-1 cites OLD_URL and
// OTHER_URL, site-2 cites OLD_URL; NEW_A is a citation no site cites.
function seedAttestable(repo: RepoFixture): void {
  seedThreeSites(repo);
  writeDilutorsJson(repo, 'site-1', { 'page-a': [{ url: OLD_URL, title: 'Old' }, { url: OTHER_URL, title: 'Other' }] });
  writeDilutorsJson(repo, 'site-2', { 'page-b': [{ url: OLD_URL, title: 'Old' }] });
}

describe('dilutor attestations', () => {
  test('swap: withdrawing an attested URL leaves no attestation row for it and keeps the others', async () => {
    const repo = makeRepo();
    seedThreeSites(repo);
    writeEligibility(repo, {
      pages: {
        'site-1': { home: [NEW_A], 'page-a': [OLD_URL, NEW_A, NEW_B, OTHER_URL] },
        'site-2': { home: [NEW_A], 'page-b': [NEW_A, NEW_B] },
        'site-3': { home: [NEW_A], 'page-c': [NEW_A] }
      }
    });
    const other: AttestationLike = { url: OTHER_URL, attested_at: ATTESTED_EARLIER, note: 'Loads by hand.' };
    patchLedger(repo, {
      dilutor_attestations: [{ url: OLD_URL, attested_at: ATTESTED_EARLIER, note: 'Loaded by hand once.' }, other]
    });

    const result = await runOpener(repo, OLD_URL);
    expect(result.code, result.stderr).toBe(0);
    const ledger = readLedger(repo) as { withdrawn_dilutors?: { url: string }[]; dilutor_attestations?: AttestationLike[] };
    expect((ledger.withdrawn_dilutors ?? []).map((entry) => entry.url)).toEqual([OLD_URL]);
    expect(ledger.dilutor_attestations).toEqual([other]);
  });

  test('attest: writes one row for a cited URL and a second attestation replaces it', async () => {
    const repo = makeRepo();
    seedAttestable(repo);

    const first = await runAttest(repo, [NETWORK_ID, OLD_URL, 'Opened it by hand; the article loads.']);
    expect(first.code, first.stderr).toBe(0);
    const firstRows = (readLedger(repo).dilutor_attestations ?? []) as AttestationLike[];
    expect(firstRows.map((row) => [row.url, row.note])).toEqual([[OLD_URL, 'Opened it by hand; the article loads.']]);
    expect(Number.isFinite(Date.parse(firstRows[0].attested_at))).toBe(true);

    const second = await runAttest(repo, [NETWORK_ID, OLD_URL, 'Checked again; still loads.']);
    expect(second.code, second.stderr).toBe(0);
    const secondRows = (readLedger(repo).dilutor_attestations ?? []) as AttestationLike[];
    expect(secondRows.map((row) => [row.url, row.note])).toEqual([[OLD_URL, 'Checked again; still loads.']]);
    expect(Date.parse(secondRows[0].attested_at)).toBeGreaterThanOrEqual(Date.parse(firstRows[0].attested_at));

    const third = await runAttest(repo, [NETWORK_ID, OTHER_URL, 'Loads by hand.']);
    expect(third.code, third.stderr).toBe(0);
    const thirdRows = (readLedger(repo).dilutor_attestations ?? []) as AttestationLike[];
    expect(thirdRows.map((row) => row.url)).toEqual([OLD_URL, OTHER_URL]);
    expect(thirdRows[0]).toEqual(secondRows[0]);
  });

  test('attest: refuses a URL no site cites, leaving the ledger byte-identical', async () => {
    const repo = makeRepo();
    seedAttestable(repo);
    const before = ledgerBytes(repo);
    const result = await runAttest(repo, [NETWORK_ID, NEW_A, 'Opened it by hand.']);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('DILUTOR_ATTEST_NOT_CITED');
    expect(ledgerBytes(repo)).toBe(before);
  });

  test('attest: refuses a withdrawn URL even while a site still cites it, leaving the ledger byte-identical', async () => {
    const repo = makeRepo();
    seedAttestable(repo);
    patchLedger(repo, { withdrawn_dilutors: [{ url: OLD_URL, withdrawn_at: ATTESTED_EARLIER, cycle_id: null }] });
    const before = ledgerBytes(repo);
    const result = await runAttest(repo, [NETWORK_ID, OLD_URL, 'Opened it by hand.']);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('DILUTOR_ATTEST_WITHDRAWN');
    expect(ledgerBytes(repo)).toBe(before);
  });

  test('attest: requires a non-blank note, leaving the ledger byte-identical', async () => {
    const repo = makeRepo();
    seedAttestable(repo);
    const before = ledgerBytes(repo);
    const blank = await runAttest(repo, [NETWORK_ID, OLD_URL, '   ']);
    expect(blank.code).not.toBe(0);
    expect(blank.stderr).toContain('DILUTOR_ATTEST_NOTE_BLANK');
    const missing = await runAttest(repo, [NETWORK_ID, OLD_URL]);
    expect(missing.code).toBe(2);
    expect(missing.stderr).toContain('usage');
    expect(ledgerBytes(repo)).toBe(before);
  });
});
