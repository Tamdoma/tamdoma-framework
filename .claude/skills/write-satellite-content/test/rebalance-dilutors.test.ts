// rebalance-dilutors opener (brief done-criteria 1-4): on a never-deployed
// network with a dilutor URL on more than DILUTOR_MAX_SITES_PER_URL sites, the
// opener writes one open cycle entry per never-deployed site with the
// no-baseline form and one pending dilutor_refresh idea per never-deployed
// non-keeper per over-cap URL; candidates are eligible on every citing page
// (dilutors.json rows), unlinked on those pages, and newly takeable under the
// projected tally that each site's new lists join before the next site's.
// Stale fit, empty candidate sets and identical rejected lists halt before
// the single ledger write; a pending idea for the pair opens nothing new.
import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  serializeMarkdownDocument,
  sha256,
} from '../scripts/content-weaver-contract';
import { main as rebalanceMain } from '../scripts/rebalance-dilutors';
import { main as predeployMain } from '../scripts/predeploy-dilutor-swap';
import { republishSite } from '../../admin-satellite-republish/scripts/republish';
import {
  updateOpenSite,
  type CycleIdea,
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { networkLedgerPath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { updateNetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import {
  configHash,
  pagesHash,
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import {
  publishSnapshot,
  snapshotTreeHash,
} from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { runMain } from './run-in-process';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const FIXTURE_CONFIG = path.join(
  WORKTREE,
  '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'
);
const NETWORK_ID = 'rebalance-test-2026-10';
const U = 'https://old.example/shared';
const U2 = 'https://old.example/shared-2';
const NEW_A = 'https://new.example/a';
const NEW_B = 'https://new.example/b';
const NEW_C = 'https://new.example/c';
const NEW_X = 'https://new.example/x';
const V = 'https://old.example/shared-v';
const NEW_P = 'https://new.example/p';
const NEW_Q = 'https://new.example/q';
const NEW_T = 'https://new.example/t';
const U_PEND = 'https://new.example/pending-candidate';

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
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'rebalance-dilutors-')));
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

// write-network-link-plan/dilutors.schema.json shape; a row on slug means the
// page carries the URL (the citing page the opener measures).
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

interface CycleSiteLike {
  site_id: string;
  state: string;
  baseline?: unknown;
  baseline_revision?: string;
  baseline_dist_tree_hash?: string;
  ideas: { idea: { kind: string; idea_id: string; replace_url?: string; candidate_urls?: string[]; slugs?: string[] }; outcome: { status: string; reason?: string } }[];
}

function lastCycle(repo: RepoFixture): { cycle_id: string; sites: CycleSiteLike[] } {
  const cycles = (readLedger(repo).update_cycles as { cycle_id: string; sites: CycleSiteLike[] }[] | undefined) ?? [];
  return cycles[cycles.length - 1];
}

function ledgerBytes(repo: RepoFixture): string {
  return fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');
}

function runRebalance(repo: RepoFixture): Promise<{ code: number; stdout: string; stderr: string }> {
  return runMain(rebalanceMain, [NETWORK_ID], {
    repoRoot: repo.root,
    specRoot: path.join(repo.root, '.spec')
  });
}

function runPredeploy(repo: RepoFixture, url: string): Promise<{ code: number; stdout: string; stderr: string }> {
  return runMain(predeployMain, [NETWORK_ID, url], {
    repoRoot: repo.root,
    specRoot: path.join(repo.root, '.spec')
  });
}

const CARRIER_ENTRY = { url: U, title: 'Shared' };
const CARRIER_ENTRY_2 = { url: U2, title: 'Shared 2' };

// Five never-deployed sites, every one with one article 'page-a' whose body
// links nothing (bodies carry no outbound links, so the not-linked filter
// never fires). writeDilutorsJson decides who carries which URL.
function seedSites(repo: RepoFixture, siteIds: string[]): void {
  writeConfig(repo, siteIds);
  writeLedger(repo, siteIds, null);
  for (const siteId of siteIds) {
    writeSitemap(repo, siteId, [{ slug: 'page-a' }]);
    writePageFile(repo, siteId, 'home', 'home', 'home body.\n');
    writePageFile(repo, siteId, 'page-a', 'article', 'Intro paragraph, no outbound links.\n');
  }
  writeCitations(repo, [
    { url: U, title: 'Shared' },
    { url: U2, title: 'Shared 2' },
    { url: NEW_A, title: 'A' },
    { url: NEW_B, title: 'B' },
    { url: NEW_C, title: 'C' },
    { url: NEW_X, title: 'X' }
  ]);
}

// spec: site_id -> slug -> eligible URLs; 'home' defaults to [NEW_A] when a
// site map omits it. A flat string[] applies to 'page-a' on every site.
function eligibilityFor(siteIds: string[], spec: Record<string, Record<string, string[]>> | string[]): EligibilitySpec {
  const pages: Record<string, Record<string, string[]>> = {};
  for (const siteId of siteIds) {
    if (Array.isArray(spec)) {
      pages[siteId] = { home: [NEW_A], 'page-a': spec };
    } else {
      pages[siteId] = { home: [NEW_A], ...(spec[siteId] ?? {}) };
    }
  }
  return { pages };
}

describe('rebalance-dilutors opener', () => {
  test('criterion 1: over-cap URL gets one pending idea per never-deployed non-keeper, keepers and deployed get none, one ledger write', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4', 'site-5'];
    seedSites(repo, siteIds);
    // U on five sites: keepers site-1..site-3, non-keepers site-4, site-5.
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_A, NEW_B] },
      'site-5': { 'page-a': [U, NEW_A, NEW_C] }
    }));

    const before = ledgerBytes(repo);
    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);

    const ledger = readLedger(repo);
    const cycles = ledger.update_cycles as { cycle_id: string; opened_at: string; sites: CycleSiteLike[] }[];
    // One ledger write: exactly one cycle was appended to a null list.
    expect(cycles.length).toBe(1);
    const cycle = cycles[0];
    expect(cycle.cycle_id.startsWith('rebalance-dilutors-')).toBe(true);
    expect(cycle.sites.map((site) => site.site_id)).toEqual(siteIds);
    for (const site of cycle.sites) {
      expect(site.state).toBe('open');
      expect(site.baseline).toBe('none');
    }
    const bySite = new Map(cycle.sites.map((site) => [site.site_id, site]));
    for (const keeper of ['site-1', 'site-2', 'site-3']) {
      expect(bySite.get(keeper)!.ideas).toEqual([]);
    }
    for (const nonKeeper of ['site-4', 'site-5']) {
      const ideas = bySite.get(nonKeeper)!.ideas;
      expect(ideas.length).toBe(1);
      expect(ideas[0].idea.kind).toBe('dilutor_refresh');
      expect(ideas[0].idea.replace_url).toBe(U);
      expect(ideas[0].outcome.status).toBe('pending');
      // Candidates: eligible on every citing page, not the replaced URL, not
      // linked on the citing pages (empty bodies link nothing), takeable.
      expect(ideas[0].idea.candidate_urls).not.toContain(U);
      for (const url of ideas[0].idea.candidate_urls ?? []) {
        expect(url).not.toBe(U);
      }
    }
    expect(bySite.get('site-4')!.ideas[0].idea.candidate_urls).toEqual([NEW_A, NEW_B]);
    expect(bySite.get('site-5')!.ideas[0].idea.candidate_urls).toEqual([NEW_A, NEW_C]);

    const receipt = JSON.parse(result.stdout) as { network_id: string; cycle_id: string; mode: string; ideas: { site_id: string; idea_id: string }[]; not_covered: string[] };
    expect(receipt.network_id).toBe(NETWORK_ID);
    expect(receipt.mode).toBe('create');
    expect(receipt.cycle_id).toBe(cycle.cycle_id);
    expect(receipt.ideas.map((entry) => entry.site_id).sort()).toEqual(['site-4', 'site-5']);
    expect(receipt.not_covered).toEqual([]);

    // The ledger file grew by exactly the one cycle; a second write would
    // have either appended a second cycle or mutated entries in place.
    expect(ledgerBytes(repo)).not.toBe(before);
  });

  test('criterion 3 (fair share): several over-cap URLs in one run give every non-keeper idea a candidate when an assignment exists', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4', 'site-5', 'site-6', 'site-7'];
    seedSites(repo, siteIds);
    // U over cap on sites 1-5 (non-keepers site-4, site-5); V over cap on
    // sites 1,2,3,5 (non-keeper site-5). NEW_P and NEW_Q each hold one free
    // slot on non-citing carriers site-6 and site-7.
    const V_ENTRY = { url: V, title: 'Shared V' };
    for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY, V_ENTRY] });
    }
    writeDilutorsJson(repo, 'site-5', { 'page-a': [CARRIER_ENTRY, V_ENTRY] });
    writeDilutorsJson(repo, 'site-6', { 'page-a': [{ url: NEW_P, title: 'P' }, { url: NEW_Q, title: 'Q' }] });
    writeDilutorsJson(repo, 'site-7', { 'page-a': [{ url: NEW_P, title: 'P' }, { url: NEW_Q, title: 'Q' }] });
    writeCitations(repo, [
      { url: U, title: 'Shared' },
      { url: V, title: 'Shared V' },
      { url: NEW_P, title: 'P' },
      { url: NEW_Q, title: 'Q' }
    ]);
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, V, NEW_P] },
      'site-2': { 'page-a': [U, V, NEW_P] },
      'site-3': { 'page-a': [U, V, NEW_P] },
      'site-4': { 'page-a': [U, NEW_P, NEW_Q] },
      'site-5': { 'page-a': [U, NEW_P, NEW_Q] },
      'site-6': { 'page-a': [NEW_P, NEW_Q] },
      'site-7': { 'page-a': [NEW_P, NEW_Q] }
    }));

    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);

    const cycle = lastCycle(repo);
    const bySite = new Map(cycle.sites.map((site) => [site.site_id, site]));
    // site-4's one idea and both of site-5's ideas each hold a candidate.
    const site4Ideas = bySite.get('site-4')!.ideas;
    const site5Ideas = bySite.get('site-5')!.ideas;
    expect(site4Ideas.length).toBe(1);
    expect(site5Ideas.length).toBe(2);
    expect(site4Ideas[0].idea.replace_url).toBe(U);
    expect(site5Ideas[0].idea.replace_url).toBe(U);
    expect(site5Ideas[1].idea.replace_url).toBe(V);
    for (const entry of [...site4Ideas, ...site5Ideas]) {
      expect(entry.idea.candidate_urls!.length, entry.idea.idea_id).toBeGreaterThan(0);
    }
    // No two ideas of site-5 share a candidate.
    for (const url of site5Ideas[0].idea.candidate_urls!) {
      expect(site5Ideas[1].idea.candidate_urls).not.toContain(url);
    }
    // site-5's V idea can take its own saved U back by carrier reuse.
    expect(site5Ideas[1].idea.candidate_urls).toContain(U);
  });

  test('criterion 3 same-site disjointness (fair share): a site\'s pending ideas from earlier runs bound its new lists', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeCitations(repo, [
      { url: U, title: 'Shared' },
      { url: U_PEND, title: 'Pending candidate' },
      { url: NEW_T, title: 'T' }
    ]);
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, U_PEND, NEW_T] }
    }));
    // site-4 already holds a pending idea for another URL.
    writeLedger(repo, siteIds, [{
      cycle_id: 'cycle-open',
      opened_at: '2026-10-01T00:00:00Z',
      gate_intent: null,
      sites: [{
        site_id: 'site-4',
        state: 'open',
        suggestions_sha256: sha256('suggestions'),
        baseline: 'none',
        ideas: [{
          idea: { kind: 'dilutor_refresh', idea_id: 'site-dilutor-other', replace_url: NEW_X, candidate_urls: [U_PEND] },
          outcome: { status: 'pending' },
          planned_slug: null
        }]
      }]
    }]);

    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);
    const cycle = lastCycle(repo);
    const site4 = cycle.sites.find((site) => site.site_id === 'site-4')!;
    const pending = site4.ideas.find((entry) => entry.idea.idea_id === 'site-dilutor-other')!;
    const newIdea = site4.ideas.find((entry) => entry.idea.replace_url === U)!;
    // Re-share: the unchosen pending re-enters the selector beside the new
    // idea; site-4's two same-site lists stay disjoint and the pending keeps
    // a nonempty list (U back by carrier reuse plus its U_PEND pick).
    expect(pending.idea.candidate_urls).toEqual([U, U_PEND]);
    expect(newIdea.idea.candidate_urls).toEqual([NEW_T]);
    for (const url of pending.idea.candidate_urls!) {
      expect(newIdea.idea.candidate_urls).not.toContain(url);
    }
  });

  test('criterion 1 same-site arm: two over-cap URLs on the same site each get an idea with disjoint candidate lists by carrier reuse', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    // U and U2 both sit on all four sites: site-4 is the sole non-keeper and
    // gets one idea per URL. The site's own second over-cap URL remains
    // eligible as a candidate for the first idea because a carrier's reuse
    // is always takeable (K1).
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY, CARRIER_ENTRY_2] });
    }
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, U2, NEW_A] },
      'site-2': { 'page-a': [U, U2, NEW_A] },
      'site-3': { 'page-a': [U, U2, NEW_A] },
      'site-4': { 'page-a': [U, U2, NEW_A, NEW_B] }
    }));

    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);
    const cycle = lastCycle(repo);
    const site4 = cycle.sites.find((site) => site.site_id === 'site-4')!;
    expect(site4.ideas.length).toBe(2);
    expect(site4.ideas[0].idea.replace_url).toBe(U);
    expect(site4.ideas[1].idea.replace_url).toBe(U2);
    const firstList = site4.ideas[0].idea.candidate_urls!;
    const secondList = site4.ideas[1].idea.candidate_urls!;
    // Disjoint per-site lists: the first idea keeps carrier-reuse of U2, the
    // second of U, and NEW_A/NEW_B split round-robin between them.
    expect(firstList[0]).toBe(U2);
    expect(secondList[0]).toBe(U);
    for (const url of firstList) {
      expect(secondList).not.toContain(url);
    }
    expect(site4.ideas[0].idea.idea_id).not.toBe(site4.ideas[1].idea.idea_id);
  });

  test('criterion 1 deployed arm: a deployed carrier is a keeper-adjacent not_covered entry, never an idea', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4', 'site-5'];
    seedSites(repo, siteIds);
    // site-1 is deployed (snapshot only, no 09-deploy entry) and carries U:
    // it is keeper rank 1 among carriers, and lands in not_covered.
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_A, NEW_B] },
      'site-5': { 'page-a': [U, NEW_A, NEW_C] }
    }));
    const treeRoot = path.join(repo.control, 'deployed', 'site-1', 'revisions', 'rev-1', 'tree');
    fs.mkdirSync(path.join(treeRoot, '04-content'), { recursive: true });
    fs.writeFileSync(path.join(treeRoot, '04-content', 'dilutors.json'), '{}\n');
    writeJson(path.join(repo.control, 'deployed', 'site-1', 'revisions', 'rev-1', 'snapshot.json'), {
      revision: 'rev-1',
      dist_tree_hash: 'd'.repeat(64),
      tree_hash: snapshotTreeHash(treeRoot),
      version_id: null,
      deployed_at: '2026-10-01T00:00:00Z'
    });
    writeJson(path.join(repo.control, 'deployed', 'site-1', 'current.json'), { revision: 'rev-1' });

    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);
    const receipt = JSON.parse(result.stdout) as { not_covered: string[]; ideas: { site_id: string }[] };
    expect(receipt.not_covered).toContain('site-1');
    const cycle = lastCycle(repo);
    // Deployed site-1 gets no open entry; keepers site-2, site-3 get entries
    // with no ideas; non-keepers site-4, site-5 get the two ideas.
    expect(cycle.sites.map((site) => site.site_id)).toEqual(['site-2', 'site-3', 'site-4', 'site-5']);
    const bySite = new Map(cycle.sites.map((site) => [site.site_id, site]));
    expect(bySite.get('site-2')!.ideas).toEqual([]);
    expect(bySite.get('site-3')!.ideas).toEqual([]);
    expect(bySite.get('site-4')!.ideas.length).toBe(1);
    expect(bySite.get('site-5')!.ideas.length).toBe(1);
  });

  test('F1: deployed-only over-cap carriers remain in not_covered', async (): Promise<void> => {
    const repo: RepoFixture = makeRepo();
    const overCapSiteIds: string[] = ['site-1', 'site-2', 'site-3', 'site-4'];
    const siteIds: string[] = [...overCapSiteIds, 'site-5'];
    seedSites(repo, siteIds);
    for (const siteId of overCapSiteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeDilutorsJson(repo, 'site-5', { 'page-a': [CARRIER_ENTRY_2] });
    writeEligibility(repo, eligibilityFor(siteIds, [U, U2, NEW_A]));
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...readLedger(repo),
      phase_log: [PLAN_COMPLETED_ENTRY, ...siteIds.map((siteId) => ({
        site_id: siteId,
        phase: '09-deploy',
        status: 'completed',
        started_at: '2026-10-01T00:00:00Z',
        completed_at: '2026-10-01T00:00:00Z',
        input_hash: sha256('in-' + siteId),
        output_hash: sha256('out-' + siteId),
        deliverables: [],
        error: null
      }))]
    });

    const result: Awaited<ReturnType<typeof runRebalance>> = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);
    const receipt: { not_covered: string[]; ideas: { site_id: string; idea_id: string }[] } = JSON.parse(result.stdout);
    expect(receipt.not_covered).toEqual(overCapSiteIds);
    expect(receipt.ideas).toEqual([]);
  });

  test('criterion 1 citing-page arm: a candidate linked on a citing page, or not eligible on every citing page, never lists', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    // U sits on all four sites; site-4 is the sole non-keeper and carries it
    // on two citing pages. page-a's body already links NEW_C, and NEW_B is
    // eligible only on page-a: each filter must drop its candidate.
    writeSitemap(repo, 'site-4', [{ slug: 'page-a' }, { slug: 'page-b' }]);
    writePageFile(repo, 'site-4', 'page-a', 'article',
      'Intro paragraph.\nSee [Already There](' + NEW_C + ') for context.\n');
    writePageFile(repo, 'site-4', 'page-b', 'article', 'Second citing page, no outbound links.\n');
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeDilutorsJson(repo, 'site-4', { 'page-a': [CARRIER_ENTRY], 'page-b': [CARRIER_ENTRY] });
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_A, NEW_B, NEW_C], 'page-b': [U, NEW_A, NEW_C] }
    }));

    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);
    const cycle = lastCycle(repo);
    const site4 = cycle.sites.find((site) => site.site_id === 'site-4')!;
    expect(site4.ideas.length).toBe(1);
    expect(site4.ideas[0].idea.replace_url).toBe(U);
    // NEW_C is eligible on both citing pages but linked on page-a; NEW_B is
    // unlinked but not eligible on page-b. Only NEW_A clears both filters.
    expect(site4.ideas[0].idea.candidate_urls).toEqual([NEW_A]);
  });

  test('criterion 2: a candidate URL reserved by the first site in config order is denied to the second', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4', 'site-5'];
    seedSites(repo, siteIds);
    // U over cap; NEW_X is carried by saved carriers site-6? No: NEW_X must
    // reach the cap only through site-4's same-run reservation. NEW_X sits on
    // two saved carriers, so admitting it to site-4 makes it at-cap and
    // site-5 cannot list it.
    const site6 = 'site-6';
    const site7 = 'site-7';
    const all = [...siteIds, site6, site7];
    seedSites(repo, all);
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeDilutorsJson(repo, site6, { 'page-a': [{ url: NEW_X, title: 'X' }] });
    writeDilutorsJson(repo, site7, { 'page-a': [{ url: NEW_X, title: 'X' }] });
    writeEligibility(repo, eligibilityFor(all, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_X, NEW_B] },
      'site-5': { 'page-a': [U, NEW_X, NEW_C] },
      'site-6': { 'page-a': [NEW_X, NEW_A] },
      'site-7': { 'page-a': [NEW_X, NEW_A] }
    }));

    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);
    const cycle = lastCycle(repo);
    const bySite = new Map(cycle.sites.map((site) => [site.site_id, site]));
    // site-4 (earlier in config order) lists NEW_X; site-5 must not.
    expect(bySite.get('site-4')!.ideas[0].idea.candidate_urls).toEqual([NEW_X, NEW_B]);
    expect(bySite.get('site-5')!.ideas[0].idea.candidate_urls).toEqual([NEW_C]);
  });

  test('criterion 3: stale fit halts PLAN_FIT_STALE and leaves the ledger byte-identical', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeEligibility(repo, eligibilityFor(siteIds, [U, NEW_A]));
    // Corrupt the binding after the well-formed write: a schema-valid hash
    // that does not match the config bytes, so assertFitCurrent fires.
    const file = path.join(repo.artifact, '00-network', 'dilutor-eligibility.json');
    const doc = JSON.parse(fs.readFileSync(file, 'utf8')) as { binding: { config_sha256: string } };
    doc.binding.config_sha256 = sha256('stale-config');
    fs.writeFileSync(file, JSON.stringify(doc, null, 2) + '\n');
    const before = ledgerBytes(repo);

    const result = await runRebalance(repo);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('PLAN_FIT_STALE');
    expect(ledgerBytes(repo)).toBe(before);
  });

  test('criterion 3: an empty candidate set halts REBALANCE_NO_CANDIDATES naming site and URL, ledger byte-identical', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    // site-4's citing page is eligible only for the replaced URL itself.
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U] }
    }));
    const before = ledgerBytes(repo);

    const result = await runRebalance(repo);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('REBALANCE_NO_CANDIDATES');
    expect(result.stderr).toContain('site-4');
    expect(result.stderr).toContain(U);
    // Exhaustion names the count after each filter: eligible on the citing
    // page (U only), after already-linked exclusion, after the cap and after
    // same-run reservations.
    expect(result.stderr).toContain('eligible_on_citing_pages=1');
    expect(result.stderr).toContain('after_linked=0');
    expect(result.stderr).toContain('after_cap=0');
    expect(result.stderr).toContain('after_reserved=0');
    expect(ledgerBytes(repo)).toBe(before);
  });

  test('criterion 3: an identical rejected list halts REBALANCE_SAME_CANDIDATES, ledger byte-identical', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_A, NEW_B] }
    }));
    // A closed earlier cycle records the same rejected list for site-4 + U.
    const rejectedEntry = {
      site_id: 'site-4',
      state: 'discarded',
      suggestions_sha256: sha256('suggestions'),
      baseline: 'none',
      ideas: [{
        idea: { kind: 'dilutor_refresh', idea_id: 'site-dilutor-old', replace_url: U, candidate_urls: [NEW_A, NEW_B] },
        outcome: { status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN', detail: 'rejected' },
        planned_slug: null
      }]
    };
    writeLedger(repo, siteIds, [{ cycle_id: 'cycle-closed', opened_at: '2026-10-01T00:00:00Z', gate_intent: null, sites: [rejectedEntry] }]);
    const before = ledgerBytes(repo);

    const result = await runRebalance(repo);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('REBALANCE_SAME_CANDIDATES');
    expect(result.stderr).toContain('site-4');
    expect(ledgerBytes(repo)).toBe(before);
  });

  test('criterion 4: a second run while the ideas are pending opens no new idea and writes nothing new', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_A, NEW_B] }
    }));

    const first = await runRebalance(repo);
    expect(first.code, first.stderr).toBe(0);
    const afterFirst = ledgerBytes(repo);

    const second = await runRebalance(repo);
    expect(second.code, second.stderr).toBe(0);
    const receipt = JSON.parse(second.stdout) as { mode: string; ideas: unknown[] };
    expect(receipt.mode).toBe('append');
    expect(receipt.ideas).toEqual([]);
    const cycle = lastCycle(repo);
    expect(cycle.sites.find((site) => site.site_id === 'site-4')!.ideas.length).toBe(1);
    // No new idea and no new cycle entry: the sites list is unchanged.
    expect(ledgerBytes(repo)).toBe(afterFirst);
  });
});

// dilutor-page-groups: one dilutor_refresh idea per page group instead of one
// per (site, URL). A page's grouping set is its eligibility minus the URL
// being replaced, URLs already linked on the page and URLs the site may not
// newly take (a carried URL stays takeable); in dilutors.json order each
// citing page joins the first earlier group it still shares a filtered
// candidate with, else starts one.
describe('dilutor page groups', () => {
  test('criterion 1: disjoint eligible sets on one site open one grouped idea per group where the base halts', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    // site-4 (sole non-keeper) cites U on two pages whose eligible sets share
    // nothing: the single-idea intersection is empty, so the base halts
    // REBALANCE_NO_CANDIDATES.
    writeSitemap(repo, 'site-4', [{ slug: 'page-a' }, { slug: 'page-b' }]);
    writePageFile(repo, 'site-4', 'page-b', 'article', 'Second citing page.\n');
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeDilutorsJson(repo, 'site-4', { 'page-a': [CARRIER_ENTRY], 'page-b': [CARRIER_ENTRY] });
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_A], 'page-b': [U, NEW_B] }
    }));

    const before = ledgerBytes(repo);
    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);
    expect(ledgerBytes(repo)).not.toBe(before);

    const site4 = lastCycle(repo).sites.find((site) => site.site_id === 'site-4')!;
    expect(site4.ideas.length).toBe(2);
    for (const entry of site4.ideas) {
      expect(entry.idea.kind).toBe('dilutor_refresh');
      expect(entry.idea.replace_url).toBe(U);
      expect(entry.outcome.status).toBe('pending');
    }
    // dilutors.json order forms the groups: page-a starts one, page-b starts
    // the second.
    expect(site4.ideas[0].idea.slugs).toEqual(['page-a']);
    expect(site4.ideas[1].idea.slugs).toEqual(['page-b']);
    expect(site4.ideas[0].idea.idea_id).not.toBe(site4.ideas[1].idea.idea_id);
    const first = site4.ideas[0].idea.candidate_urls!;
    const second = site4.ideas[1].idea.candidate_urls!;
    for (const url of first) {
      expect(second).not.toContain(url);
    }
    expect(first).toContain(NEW_A);
    expect(second).toContain(NEW_B);
  });

  test('criterion 2: eligible {A},{B},{A} pages form two groups the selector assigns disjointly', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    writeSitemap(repo, 'site-4', [{ slug: 'page-a' }, { slug: 'page-b' }, { slug: 'page-c' }]);
    writePageFile(repo, 'site-4', 'page-b', 'article', 'Second citing page.\n');
    writePageFile(repo, 'site-4', 'page-c', 'article', 'Third citing page.\n');
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeDilutorsJson(repo, 'site-4', {
      'page-a': [CARRIER_ENTRY],
      'page-b': [CARRIER_ENTRY],
      'page-c': [CARRIER_ENTRY]
    });
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_A], 'page-b': [U, NEW_B], 'page-c': [U, NEW_A] }
    }));

    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);
    const site4 = lastCycle(repo).sites.find((site) => site.site_id === 'site-4')!;
    // page-c first-fits into page-a's group; page-b stays its own.
    expect(site4.ideas.length).toBe(2);
    expect(site4.ideas[0].idea.slugs).toEqual(['page-a', 'page-c']);
    expect(site4.ideas[1].idea.slugs).toEqual(['page-b']);
    const first = site4.ideas[0].idea.candidate_urls!;
    const second = site4.ideas[1].idea.candidate_urls!;
    expect(first.length).toBeGreaterThan(0);
    expect(second.length).toBeGreaterThan(0);
    for (const url of first) {
      expect(second).not.toContain(url);
    }
  });

  test('criterion 2 linked arm: a candidate already linked on the first page is removed before grouping', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    // Eligible {A,B} then {A,C}, but A is already linked on page-a: page-a's
    // grouping set is {B}, page-b's is {A,C}, so they split.
    writeSitemap(repo, 'site-4', [{ slug: 'page-a' }, { slug: 'page-b' }]);
    writePageFile(repo, 'site-4', 'page-a', 'article',
      'Intro.\n\nSee [Already There](' + NEW_A + ') for context.\n');
    writePageFile(repo, 'site-4', 'page-b', 'article', 'Second citing page.\n');
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeDilutorsJson(repo, 'site-4', { 'page-a': [CARRIER_ENTRY], 'page-b': [CARRIER_ENTRY] });
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_A, NEW_B], 'page-b': [U, NEW_A, NEW_C] }
    }));

    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);
    const site4 = lastCycle(repo).sites.find((site) => site.site_id === 'site-4')!;
    expect(site4.ideas.length).toBe(2);
    expect(site4.ideas[0].idea.slugs).toEqual(['page-a']);
    expect(site4.ideas[1].idea.slugs).toEqual(['page-b']);
    const first = site4.ideas[0].idea.candidate_urls!;
    const second = site4.ideas[1].idea.candidate_urls!;
    for (const url of first) {
      expect(second).not.toContain(url);
    }
  });

  test('criterion 2 shared arm: citing pages sharing a candidate keep one idea, and a carrier URL stays takeable', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    writeSitemap(repo, 'site-4', [{ slug: 'page-a' }, { slug: 'page-b' }]);
    writePageFile(repo, 'site-4', 'page-b', 'article', 'Second citing page.\n');
    // NEW_X sits on exactly three saved carriers (the cap) including site-4:
    // site-3 carries only the shared URL so NEW_X never goes over-cap.
    writeDilutorsJson(repo, 'site-1', { 'page-a': [CARRIER_ENTRY, { url: NEW_X, title: 'X' }] });
    writeDilutorsJson(repo, 'site-2', { 'page-a': [CARRIER_ENTRY, { url: NEW_X, title: 'X' }] });
    writeDilutorsJson(repo, 'site-3', { 'page-a': [CARRIER_ENTRY] });
    writeDilutorsJson(repo, 'site-4', {
      'page-a': [CARRIER_ENTRY],
      'page-b': [CARRIER_ENTRY, { url: NEW_X, title: 'X' }]
    });
    writeCitations(repo, [
      { url: U, title: 'Shared' },
      { url: NEW_A, title: 'A' },
      { url: NEW_X, title: 'X' }
    ]);
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_A, NEW_X], 'page-b': [U, NEW_A, NEW_X] }
    }));

    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);
    const site4 = lastCycle(repo).sites.find((site) => site.site_id === 'site-4')!;
    // NEW_A on both pages holds one group: exactly one idea, as before.
    expect(site4.ideas.length).toBe(1);
    expect(site4.ideas[0].idea.slugs).toEqual(['page-a', 'page-b']);
    // At-cap NEW_X is offered back to its carrier site-4.
    expect(site4.ideas[0].idea.candidate_urls).toContain(NEW_X);
  });

  test('criterion 3: a group with no takeable candidate halts naming site, URL, group slugs and the four counts', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    writeSitemap(repo, 'site-4', [{ slug: 'page-a' }, { slug: 'page-b' }]);
    writePageFile(repo, 'site-4', 'page-b', 'article', 'Second citing page.\n');
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeDilutorsJson(repo, 'site-4', { 'page-a': [CARRIER_ENTRY], 'page-b': [CARRIER_ENTRY] });
    // page-a is eligible only for the replaced URL: its group exhausts while
    // page-b's would take NEW_B.
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U], 'page-b': [U, NEW_B] }
    }));
    const before = ledgerBytes(repo);

    const result = await runRebalance(repo);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('REBALANCE_NO_CANDIDATES');
    expect(result.stderr).toContain('site-4');
    expect(result.stderr).toContain(U);
    // The halt names the group: its member slugs plus the count after fit,
    // linked exclusion, capacity and same-run reservation.
    expect(result.stderr).toContain('page-a');
    expect(result.stderr).toContain('eligible_on_citing_pages=1');
    expect(result.stderr).toContain('after_linked=0');
    expect(result.stderr).toContain('after_cap=0');
    expect(result.stderr).toContain('after_reserved=0');
    expect(ledgerBytes(repo)).toBe(before);
  });

  test('criterion 5: a rerun with a pending group adds an idea only for uncovered pages', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    writeSitemap(repo, 'site-4', [{ slug: 'page-a' }, { slug: 'page-b' }]);
    writePageFile(repo, 'site-4', 'page-b', 'article', 'Second citing page.\n');
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeDilutorsJson(repo, 'site-4', { 'page-a': [CARRIER_ENTRY], 'page-b': [CARRIER_ENTRY] });
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_A], 'page-b': [U, NEW_B] }
    }));
    // site-4 already holds a pending grouped idea covering only page-a.
    writeLedger(repo, siteIds, [{
      cycle_id: 'cycle-open',
      opened_at: '2026-10-01T00:00:00Z',
      gate_intent: null,
      sites: [{
        site_id: 'site-4',
        state: 'open',
        suggestions_sha256: sha256('suggestions'),
        baseline: 'none',
        ideas: [{
          idea: { kind: 'dilutor_refresh', idea_id: 'site-dilutor-pend', replace_url: U, candidate_urls: [NEW_A], slugs: ['page-a'] },
          outcome: { status: 'pending' },
          planned_slug: null
        }]
      }]
    }]);

    // Under E1's violation (pending coverage dropped), page-a re-opens a
    // duplicate group idea and this count fails.
    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);
    const site4 = lastCycle(repo).sites.find((site) => site.site_id === 'site-4')!;
    // page-a stays covered; only page-b's group opens.
    expect(site4.ideas.length).toBe(2);
    const added = site4.ideas.find((entry) => entry.idea.idea_id !== 'site-dilutor-pend')!;
    expect(added.idea.slugs).toEqual(['page-b']);
    expect(added.idea.candidate_urls).toEqual([NEW_B]);
  });

  test('criterion 5: full pending coverage adds nothing, and a legacy pending idea covers every citing page', async () => {
    for (const pending of [
      { kind: 'dilutor_refresh', idea_id: 'site-dilutor-pend', replace_url: U, candidate_urls: [NEW_A], slugs: ['page-a', 'page-b'] },
      { kind: 'dilutor_refresh', idea_id: 'site-dilutor-pend', replace_url: U, candidate_urls: [NEW_A] }
    ]) {
      const repo = makeRepo();
      const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
      seedSites(repo, siteIds);
      writeSitemap(repo, 'site-4', [{ slug: 'page-a' }, { slug: 'page-b' }]);
      writePageFile(repo, 'site-4', 'page-b', 'article', 'Second citing page.\n');
      for (const siteId of ['site-1', 'site-2', 'site-3']) {
        writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
      }
      writeDilutorsJson(repo, 'site-4', { 'page-a': [CARRIER_ENTRY], 'page-b': [CARRIER_ENTRY] });
      writeEligibility(repo, eligibilityFor(siteIds, {
        'site-1': { 'page-a': [U, NEW_A] },
        'site-2': { 'page-a': [U, NEW_A] },
        'site-3': { 'page-a': [U, NEW_A] },
        'site-4': { 'page-a': [U, NEW_A], 'page-b': [U, NEW_B] }
      }));
      writeLedger(repo, siteIds, [{
        cycle_id: 'cycle-open',
        opened_at: '2026-10-01T00:00:00Z',
        gate_intent: null,
        sites: [
          // Every never-deployed site holds an open entry so a true no-op
          // run lands no missing-row write (plan D7).
          ...['site-1', 'site-2', 'site-3'].map((siteId) => ({
            site_id: siteId,
            state: 'open' as const,
            suggestions_sha256: sha256('suggestions'),
            baseline: 'none' as const,
            ideas: []
          })),
          {
            site_id: 'site-4',
            state: 'open' as const,
            suggestions_sha256: sha256('suggestions'),
            baseline: 'none' as const,
            ideas: [{ idea: pending, outcome: { status: 'pending' }, planned_slug: null }]
          }
        ]
      }]);
      // A valid recorded choice makes the pending fixed: the re-share never
      // touches it, so the run writes nothing.
      writeJson(path.join(
        repo.artifact, 'site-4', '04-content', 'update-choices', 'cycle-open', 'site-dilutor-pend.json'
      ), {
        cycle_id: 'cycle-open',
        idea_id: 'site-dilutor-pend',
        candidate_urls: [NEW_A],
        judged_sources: [
          { slug: 'page-a', body_sha256: sha256('\nIntro paragraph, no outbound links.\n') },
          { slug: 'page-b', body_sha256: sha256('\nSecond citing page.\n') }
        ],
        dilutor_url: null
      });
      const before = ledgerBytes(repo);

      const result = await runRebalance(repo);
      expect(result.code, result.stderr).toBe(0);
      const receipt = JSON.parse(result.stdout) as { ideas: unknown[] };
      expect(receipt.ideas).toEqual([]);
      const site4 = lastCycle(repo).sites.find((site) => site.site_id === 'site-4')!;
      expect(site4.ideas.length).toBe(1);
      expect(ledgerBytes(repo)).toBe(before);
    }
  });

  test('criterion 5: REBALANCE_SAME_CANDIDATES halts only for a rejected idea of the same group', async () => {
    // Same group, identical candidates: halt before any ledger write.
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    writeSitemap(repo, 'site-4', [{ slug: 'page-a' }, { slug: 'page-b' }]);
    writePageFile(repo, 'site-4', 'page-b', 'article', 'Second citing page.\n');
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeDilutorsJson(repo, 'site-4', { 'page-a': [CARRIER_ENTRY], 'page-b': [CARRIER_ENTRY] });
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_A], 'page-b': [U, NEW_B] }
    }));
    writeLedger(repo, siteIds, [{
      cycle_id: 'cycle-closed',
      opened_at: '2026-10-01T00:00:00Z',
      gate_intent: null,
      sites: [{
        site_id: 'site-4',
        state: 'discarded',
        suggestions_sha256: sha256('suggestions'),
        baseline: 'none',
        ideas: [
          {
            idea: { kind: 'dilutor_refresh', idea_id: 'site-dilutor-old', replace_url: U, candidate_urls: [NEW_A], slugs: ['page-a'] },
            outcome: { status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN', detail: 'rejected' },
            planned_slug: null
          }
        ]
      }]
    }]);
    const before = ledgerBytes(repo);
    const result = await runRebalance(repo);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('REBALANCE_SAME_CANDIDATES');
    expect(result.stderr).toContain('site-4');
    expect(result.stderr).toContain('page-a');
    expect(ledgerBytes(repo)).toBe(before);

    // A rejected idea of a different group does not block a new group even
    // with identical candidates.
    const repo2 = makeRepo();
    seedSites(repo2, siteIds);
    writeSitemap(repo2, 'site-4', [{ slug: 'page-a' }, { slug: 'page-b' }]);
    writePageFile(repo2, 'site-4', 'page-b', 'article', 'Second citing page.\n');
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      writeDilutorsJson(repo2, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeDilutorsJson(repo2, 'site-4', { 'page-a': [CARRIER_ENTRY], 'page-b': [CARRIER_ENTRY] });
    writeEligibility(repo2, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_A], 'page-b': [U, NEW_B] }
    }));
    writeLedger(repo2, siteIds, [{
      cycle_id: 'cycle-closed',
      opened_at: '2026-10-01T00:00:00Z',
      gate_intent: null,
      sites: [{
        site_id: 'site-4',
        state: 'discarded',
        suggestions_sha256: sha256('suggestions'),
        baseline: 'none',
        ideas: [
          {
            idea: { kind: 'dilutor_refresh', idea_id: 'site-dilutor-old', replace_url: U, candidate_urls: [NEW_B], slugs: ['page-a'] },
            outcome: { status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN', detail: 'rejected' },
            planned_slug: null
          }
        ]
      }]
    }]);
    const result2 = await runRebalance(repo2);
    expect(result2.code, result2.stderr).toBe(0);
    const site4b = lastCycle(repo2).sites.find((site) => site.site_id === 'site-4')!;
    expect(site4b.ideas.map((entry) => entry.idea.slugs)).toEqual([['page-a'], ['page-b']]);
  });

  test('criterion 5: idea_id is stable for the same URL and first slug and differs across first slugs', async () => {
    const seed = (repo: RepoFixture, slug: string): void => {
      const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
      seedSites(repo, siteIds);
      writeSitemap(repo, 'site-4', [{ slug }]);
      writePageFile(repo, 'site-4', slug, 'article', 'Citing page.\n');
      for (const siteId of ['site-1', 'site-2', 'site-3']) {
        writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
      }
      writeDilutorsJson(repo, 'site-4', { [slug]: [CARRIER_ENTRY] });
      writeEligibility(repo, eligibilityFor(siteIds, {
        'site-1': { 'page-a': [U, NEW_A] },
        'site-2': { 'page-a': [U, NEW_A] },
        'site-3': { 'page-a': [U, NEW_A] },
        'site-4': { [slug]: [U, NEW_A] }
      }));
    };
    const repoA = makeRepo();
    seed(repoA, 'page-a');
    const repoB = makeRepo();
    seed(repoB, 'page-b');
    const repoA2 = makeRepo();
    seed(repoA2, 'page-a');

    const [runA, runB, runA2] = [await runRebalance(repoA), await runRebalance(repoB), await runRebalance(repoA2)];
    expect(runA.code, runA.stderr).toBe(0);
    expect(runB.code, runB.stderr).toBe(0);
    expect(runA2.code, runA2.stderr).toBe(0);
    const idOf = (repo: RepoFixture): string =>
      lastCycle(repo).sites.find((site) => site.site_id === 'site-4')!.ideas[0].idea.idea_id;
    const idA = idOf(repoA);
    const idB = idOf(repoB);
    const idA2 = idOf(repoA2);
    expect(idA.startsWith('site-dilutor-')).toBe(true);
    // The first slug feeds the hash: the same URL on a different first slug
    // is a different idea id, and the same pair reproduces it.
    expect(idA).not.toBe(idB);
    expect(idA).toBe(idA2);
    expect(idA).toBe('site-dilutor-' + sha256(U + '/' + 'page-a').slice(0, 8));
  });

  test('withdrawal taint: a pending idea holding a withdrawn URL is drained in place even when the run opens no idea for that site', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4', 'site-5'];
    seedSites(repo, siteIds);
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    const W = 'https://dead.example/w';
    writeCitations(repo, [
      { url: U, title: 'Shared' },
      { url: W, title: 'W' },
      { url: NEW_X, title: 'X' },
      { url: NEW_C, title: 'C' }
    ]);
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_C] },
      'site-2': { 'page-a': [U, NEW_C] },
      'site-3': { 'page-a': [U, NEW_C] },
      'site-4': { 'page-a': [U, W, NEW_X, NEW_C] },
      'site-5': { 'page-a': [U, NEW_C] }
    }));
    writeLedger(repo, siteIds, [{
      cycle_id: 'cycle-open',
      opened_at: '2026-10-01T00:00:00Z',
      gate_intent: null,
      sites: [{
        site_id: 'site-4',
        state: 'open',
        suggestions_sha256: sha256('suggestions'),
        baseline: 'none',
        ideas: [{
          idea: { kind: 'dilutor_refresh', idea_id: 'site-dilutor-pend', replace_url: U, candidate_urls: [W, NEW_X], slugs: ['page-a'] },
          outcome: { status: 'pending' },
          planned_slug: null
        }]
      }]
    }]);

    // W dies: nothing cites it, so the withdrawal run opens nothing.
    const withdraw = await runPredeploy(repo, W);
    expect(withdraw.code, withdraw.stderr).toBe(0);

    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);
    const cycle = lastCycle(repo);
    expect(cycle.cycle_id).toBe('cycle-open');
    const site4 = cycle.sites.find((site) => site.site_id === 'site-4')!;
    // The tainted idea re-shares: it keeps its slugs, loses W, extends to
    // NEW_C and is not duplicated; site-4 opens no new U idea.
    expect(site4.ideas.length).toBe(1);
    expect(site4.ideas[0].idea.candidate_urls).toEqual([NEW_X, NEW_C]);
    expect(site4.ideas[0].idea.slugs).toEqual(['page-a']);
    expect(site4.ideas[0].outcome.status).toBe('pending');
    // The withdrawn URL is never offered to site-5's new idea.
    const site5 = cycle.sites.find((site) => site.site_id === 'site-5')!;
    expect(site5.ideas.length).toBe(1);
    expect(site5.ideas[0].idea.replace_url).toBe(U);
    expect(site5.ideas[0].idea.candidate_urls).toEqual([NEW_C]);
  });

  test('a rebalance run that drains a pending idea to an empty list and cannot replan it halts after the write naming the lost URL', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    const W = 'https://dead.example/w';
    const Z = 'https://old.example/z';
    writeCitations(repo, [
      { url: U, title: 'Shared' },
      { url: W, title: 'W' },
      { url: Z, title: 'Z' },
      { url: NEW_C, title: 'C' }
    ]);
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_C] },
      'site-2': { 'page-a': [U, NEW_C] },
      'site-3': { 'page-a': [U, NEW_C] },
      'site-4': { 'page-a': [U, W, NEW_C] }
    }));
    writeLedger(repo, siteIds, [{
      cycle_id: 'cycle-open',
      opened_at: '2026-10-01T00:00:00Z',
      gate_intent: null,
      sites: [{
        site_id: 'site-4',
        state: 'open',
        suggestions_sha256: sha256('suggestions'),
        baseline: 'none',
        ideas: [{
          idea: { kind: 'dilutor_refresh', idea_id: 'site-dilutor-pend', replace_url: Z, candidate_urls: [W], slugs: ['page-a'] },
          outcome: { status: 'pending' },
          planned_slug: null
        }]
      }]
    }]);
    // The withdrawal run re-shares the tainted pending in place: nothing
    // cites W to plan an idea, but the emptied pending re-enters the
    // selector and offers the saved carrier U plus NEW_C.
    const withdraw = await runPredeploy(repo, W);
    expect(withdraw.code, withdraw.stderr).toBe(0);
    const site4 = lastCycle(repo).sites.find((site) => site.site_id === 'site-4')!;
    expect(site4.ideas.length).toBe(1);
    expect(site4.ideas[0].idea.candidate_urls).toEqual([U, NEW_C]);
    expect(site4.ideas[0].outcome.status).toBe('pending');

    // The rebalance caller re-shares the same way on a no-new-idea run:
    // seed the tainted pending list against the recorded withdrawal
    // directly and the emptied pending re-enters the selector.
    const repo2 = makeRepo();
    seedSites(repo2, siteIds);
    // U stays under the three-site cap: no over-cap target, no idea — the
    // mutable pending alone reaches selection.
    for (const siteId of ['site-1', 'site-2']) {
      writeDilutorsJson(repo2, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    writeCitations(repo2, [
      { url: U, title: 'Shared' },
      { url: W, title: 'W' },
      { url: Z, title: 'Z' },
      { url: NEW_C, title: 'C' }
    ]);
    writeEligibility(repo2, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_C] },
      'site-2': { 'page-a': [U, NEW_C] },
      'site-3': { 'page-a': [U, NEW_C] },
      'site-4': { 'page-a': [U, W, NEW_C] }
    }));
    writeLedger(repo2, siteIds, [{
      cycle_id: 'cycle-open',
      opened_at: '2026-10-01T00:00:00Z',
      gate_intent: null,
      sites: [{
        site_id: 'site-4',
        state: 'open',
        suggestions_sha256: sha256('suggestions'),
        baseline: 'none',
        ideas: [{
          idea: { kind: 'dilutor_refresh', idea_id: 'site-dilutor-pend', replace_url: Z, candidate_urls: [W], slugs: ['page-a'] },
          outcome: { status: 'pending' },
          planned_slug: null
        }]
      }]
    }]);
    const ledger2 = readLedger(repo2);
    writeJson(path.join(repo2.control, 'ledger.json'), {
      ...ledger2,
      withdrawn_dilutors: [{ url: W, withdrawn_at: '2026-10-02T00:00:00Z', cycle_id: null }]
    });
    const result = await runRebalance(repo2);
    expect(result.code, result.stderr).toBe(0);
    const drained4 = lastCycle(repo2).sites.find((site) => site.site_id === 'site-4')!;
    expect(drained4.ideas.length).toBe(1);
    expect(drained4.ideas[0].idea.candidate_urls).toEqual([U, NEW_C]);
  });

  test('swap candidate re-share: a rewrite proposing a rejected list is refused with REBALANCE_SAME_CANDIDATES', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    seedSites(repo, siteIds);
    const X = 'https://new.example/x-pool';
    // U over cap on all four sites; site-4 is the only non-keeper but every
    // citing page of U is already covered by a mutable pending. X sits at
    // the cap on sites 1-3 so the pending's re-share lands exactly on the
    // rejected list.
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY] });
    }
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      writeDilutorsJson(repo, siteId, { 'page-a': [CARRIER_ENTRY, { url: X, title: 'X' }] });
    }
    writeCitations(repo, [
      { url: U, title: 'Shared' },
      { url: NEW_A, title: 'A' },
      { url: NEW_B, title: 'B' },
      { url: X, title: 'X' }
    ]);
    writeEligibility(repo, eligibilityFor(siteIds, {
      'site-1': { 'page-a': [U, NEW_A] },
      'site-2': { 'page-a': [U, NEW_A] },
      'site-3': { 'page-a': [U, NEW_A] },
      'site-4': { 'page-a': [U, NEW_A, NEW_B, X] }
    }));
    writeLedger(repo, siteIds, [
      {
        cycle_id: 'cycle-closed',
        opened_at: '2026-10-01T00:00:00Z',
        gate_intent: null,
        sites: [{
          site_id: 'site-4',
          state: 'discarded',
          suggestions_sha256: sha256('suggestions'),
          baseline: 'none',
          ideas: [{
            idea: { kind: 'dilutor_refresh', idea_id: 'site-dilutor-old', replace_url: U, candidate_urls: [NEW_A, NEW_B], slugs: ['page-a'] },
            outcome: { status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN', detail: 'rejected' },
            planned_slug: null
          }]
        }]
      },
      {
        cycle_id: 'cycle-open',
        opened_at: '2026-10-02T00:00:00Z',
        gate_intent: null,
        sites: [{
          site_id: 'site-4',
          state: 'open',
          suggestions_sha256: sha256('suggestions'),
          baseline: 'none',
          ideas: [{
            idea: { kind: 'dilutor_refresh', idea_id: 'site-dilutor-pend', replace_url: U, candidate_urls: [X], slugs: ['page-a'] },
            outcome: { status: 'pending' },
            planned_slug: null
          }]
        }]
      }
    ]);
    const before = ledgerBytes(repo);

    // The unchosen pending re-shares to the same list a rejected idea of its
    // group already failed: the same refusal appends get fires before any
    // write.
    const result = await runRebalance(repo);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('REBALANCE_SAME_CANDIDATES');
    expect(result.stderr).toContain('site-4');
    expect(ledgerBytes(repo)).toBe(before);
  });
});

// deployed-dilutor-swap criterion 6: a rebalance run leaves every live site's
// entry byte-identical — live coverage belongs to the swap command, so the
// shared drain and pending rules scope to never-deployed sites on this
// caller.
describe('rebalance on a network with live entries', () => {
  const DEPLOYED_OUT = 'd'.repeat(64);
  const W = 'https://dead.example/w';

  async function runBound<T>(repo: RepoFixture, fn: () => T | Promise<T>): Promise<T> {
    let value: T | undefined;
    const result = await runMain(async () => {
      value = await fn();
      return 0;
    }, [], { repoRoot: repo.root, specRoot: path.join(repo.root, '.spec') });
    if (result.code !== 0) throw new Error('runBound failed: ' + result.stderr);
    return value as T;
  }

  test('a live site\'s open entry and tainted pending stay byte-identical through rebalance', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4', 'site-5'];
    seedSites(repo, siteIds);
    for (const siteId of siteIds) {
      writeDilutorsJson(repo, siteId, { 'page-a': [{ url: U, title: 'Shared' }] });
    }
    writeEligibility(repo, eligibilityFor(siteIds, [U, NEW_C]));

    // site-5 is live: live state, a completed 09-deploy row and the matching
    // snapshot, then the real republish opens its entry.
    const ledger = readLedger(repo);
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger,
      sites: (ledger.sites as { site_id: string; current_state: string }[]).map((site) =>
        site.site_id === 'site-5' ? { ...site, current_state: 'live' } : site
      ),
      phase_log: [...(ledger.phase_log as unknown[]), {
        site_id: 'site-5', phase: '09-deploy', status: 'completed',
        started_at: '2026-10-01T00:00:00Z', completed_at: '2026-10-01T00:00:00Z',
        input_hash: sha256('in-site-5'), output_hash: DEPLOYED_OUT, deliverables: [], error: null
      }]
    });
    const siteRoot = path.join(repo.artifact, 'site-5');
    fs.mkdirSync(path.join(siteRoot, '07-build', 'dist'), { recursive: true });
    fs.writeFileSync(path.join(siteRoot, '07-build', 'dist', 'index.html'), '<title>site-5</title>\n');
    await runBound(repo, () =>
      publishSnapshot(NETWORK_ID, 'site-5', siteRoot, {
        revision: sha256('rev-site-5'),
        dist_tree_hash: DEPLOYED_OUT,
        version_id: null,
        deployed_at: '2026-10-01T00:00:00Z'
      })
    );
    await runBound(repo, () => republishSite(NETWORK_ID, 'site-5'));

    // The swap already withdrew W; a pending holding W sits on the live
    // entry the way cadence leaves one behind.
    const cycleId = lastCycle(repo).cycle_id;
    await runBound(repo, () =>
      updateNetworkLedger(networkLedgerPath(NETWORK_ID), (current) =>
        updateOpenSite(current, cycleId, 'site-5', (site) => ({
          ...site,
          ideas: [...site.ideas, {
            idea: {
              kind: 'dilutor_refresh', idea_id: 'pend-live', replace_url: 'https://old.example/g',
              candidate_urls: [W, NEW_C]
            } as CycleIdea['idea'],
            outcome: { status: 'pending' as const },
            planned_slug: null
          }]
        }))
      )
    );
    const ledger2 = readLedger(repo);
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger2,
      withdrawn_dilutors: [{ url: W, withdrawn_at: '2026-10-02T00:00:00Z', cycle_id: null }]
    });
    const liveEntryBefore = lastCycle(repo).sites.find((site) => site.site_id === 'site-5');

    const result = await runRebalance(repo);
    expect(result.code, result.stderr).toBe(0);
    const cycle = lastCycle(repo);
    // Rebalance still plans its never-deployed non-keepers.
    expect(cycle.sites.find((site) => site.site_id === 'site-4')!.ideas.length).toBe(1);
    expect(lastCycle(repo).sites.find((site) => site.site_id === 'site-5')).toEqual(liveEntryBefore);
  });
});
