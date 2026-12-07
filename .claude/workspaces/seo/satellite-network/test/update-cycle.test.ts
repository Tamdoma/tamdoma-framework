import { afterAll, describe, test, expect } from 'bun:test';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as nodePath from 'node:path';
import { dirname } from 'node:path';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { networkControlRoot, networkLedgerPath } from '../lib/network-paths';
import {
  createNetworkLedger,
  newLedgerHeader,
  updateNetworkLedger,
  type NetworkLedger,
  type SatelliteNetworkConfig
} from '../scripts/satellite-ledger';
import {
  addOpenCycleSite,
  affectedSites,
  appendCycleIdeas,
  closeCycleSite,
  cycleBaseline,
  effectiveIdeas,
  openCycleSite,
  openUpdateCycle,
  setGateIntent,
  setIdeaOutcome,
  setPlannedSlug,
  siteOwesDeploy,
  type CycleSite,
  type IdeaOutcome,
  type UpdateCycle,
  type UpdateIdea
} from '../lib/update-cycle';

const hex = (ch: string): string => ch.repeat(64);

function articleIdea(ideaId: string): UpdateIdea {
  return { kind: 'new_article', idea_id: ideaId, subject: 'Subject ' + ideaId, title: 'Title ' + ideaId, slug: 'slug-' + ideaId, page_kind: 'blog_post', group: null, rationale: 'r' };
}

function refreshIdea(ideaId: string): UpdateIdea {
  return { kind: 'refresh', idea_id: ideaId, slug: 'old-slug', source_body_sha256: hex('b'), angle: 'a', rationale: 'r' };
}

function cycleSite(siteId: string, ideas: UpdateIdea[], state: CycleSite['state'] = 'open'): CycleSite {
  return {
    site_id: siteId,
    suggestions_sha256: hex('a'),
    baseline_revision: hex('b'),
    baseline_dist_tree_hash: hex('c'),
    ideas: ideas.map((idea) => ({ idea, outcome: { status: 'pending' }, planned_slug: null })),
    state
  };
}

function cycle(cycleId: string, sites: CycleSite[]): UpdateCycle {
  return { cycle_id: cycleId, opened_at: '2026-05-10T00:00:00.000Z', sites, gate_intent: null };
}

function ledgerWithCycles(cycles: UpdateCycle[] | null | undefined): NetworkLedger {
  const ledger: NetworkLedger = { network_id: 'n', current_state: 'live', sites: [], phase_log: [] };
  if (cycles !== undefined) ledger.update_cycles = cycles;
  return ledger;
}

function configWithSites(siteIds: string[]): SatelliteNetworkConfig {
  return {
    _schema_version: '1.0.0',
    network_id: 'n',
    client: { industry: 'x' },
    geography: { region: 'r', country: 'c' },
    strategy: { audit_evidence_ttl_days: 30 },
    sites: siteIds.map((id) => ({
      site_id: id,
      site_type: 'info_or_blog',
      target_city: 't',
      domain: { mode: 'new', preferred_name: 'p' }
    })),
    per_site_overrides: []
  };
}

const appliedOutcome: IdeaOutcome = { status: 'applied', slugs: ['slug-a'], dilutor_url: null };
const rejectedOutcome: IdeaOutcome = { status: 'rejected', reason: 'SOURCE_MISSING', detail: 'd' };

test('affectedSites returns every config site in config order when no cycle exists', () => {
  const config = configWithSites(['site-1', 'site-2']);
  const all = ['site-1', 'site-2'];
  expect(affectedSites(ledgerWithCycles(undefined), config)).toEqual(all);
  expect(affectedSites(ledgerWithCycles(null), config)).toEqual(all);
  expect(affectedSites(ledgerWithCycles([]), config)).toEqual(all);
});

test('affectedSites returns the last cycle open sites in config order', () => {
  const config = configWithSites(['site-1', 'site-2', 'site-3']);
  const ledger = ledgerWithCycles([
    cycle('c1', [cycleSite('site-2', [], 'open'), cycleSite('site-3', [], 'deployed'), cycleSite('site-1', [], 'open')])
  ]);
  expect(affectedSites(ledger, config)).toEqual(['site-1', 'site-2']);
});

test('affectedSites returns [] after the last open site closes', () => {
  const config = configWithSites(['site-1']);
  const open = ledgerWithCycles([cycle('c1', [cycleSite('site-1', [])])]);
  expect(affectedSites(open, config)).toEqual(['site-1']);
  const closed = closeCycleSite(open, 'c1', 'site-1', 'deployed');
  expect(affectedSites(closed, config)).toEqual([]);
});

test('openCycleSite returns the last cycle entry when open and null otherwise', () => {
  const open = cycleSite('site-1', []);
  const ledger = ledgerWithCycles([cycle('c1', [cycleSite('site-1', [], 'deployed')]), cycle('c2', [open])]);
  expect(openCycleSite(ledger, 'site-1')).toEqual({ cycle_id: 'c2', site: open });
  expect(openCycleSite(ledger, 'site-9')).toBeNull();
  const closed = closeCycleSite(ledger, 'c2', 'site-1', 'deployed');
  expect(openCycleSite(closed, 'site-1')).toBeNull();
});

test('openUpdateCycle halts UPDATE_CYCLE_OPEN while a last-cycle site is open and appends when closed', () => {
  const open = ledgerWithCycles([cycle('c1', [cycleSite('site-1', [])])]);
  expect(() => openUpdateCycle(open, cycle('c2', []))).toThrow('HALT: UPDATE_CYCLE_OPEN');
  const closed = ledgerWithCycles([cycle('c1', [cycleSite('site-1', [], 'deployed')])]);
  const next = openUpdateCycle(closed, cycle('c2', []));
  expect((next.update_cycles as UpdateCycle[]).map((c) => c.cycle_id)).toEqual(['c1', 'c2']);
});

test('the same idea_id under two cycle ids is two independent ideas', () => {
  const shared = 'site-1-new-1';
  const ledger = ledgerWithCycles([
    cycle('c1', [cycleSite('site-1', [articleIdea(shared)])]),
    cycle('c2', [cycleSite('site-1', [articleIdea(shared)])])
  ]);
  const next = setIdeaOutcome(ledger, 'c1', 'site-1', shared, appliedOutcome);
  const cycles = next.update_cycles as UpdateCycle[];
  expect(cycles[0].sites[0].ideas[0].outcome.status).toBe('applied');
  expect(cycles[1].sites[0].ideas[0].outcome.status).toBe('pending');
});

test('effectiveIdeas drops discarded-cycle ideas and rejected ideas, keeps deployed-cycle applied ideas', () => {
  const appliedInDeployed = { idea: articleIdea('kept-deployed'), outcome: appliedOutcome, planned_slug: 'slug-a' };
  const discardedSite = cycleSite('site-1', [articleIdea('discarded-applied'), articleIdea('discarded-pending')], 'discarded');
  discardedSite.ideas[0].outcome = appliedOutcome;
  const openSite = cycleSite('site-1', [articleIdea('open-rejected'), articleIdea('open-pending')], 'open');
  openSite.ideas[0].outcome = rejectedOutcome;
  const ledger = ledgerWithCycles([
    cycle('c1', [{ ...cycleSite('site-1', []), state: 'deployed', ideas: [appliedInDeployed] }]),
    cycle('c2', [discardedSite]),
    cycle('c3', [openSite])
  ]);
  expect(effectiveIdeas(ledger, 'site-1').map((entry) => entry.idea.idea_id)).toEqual(['kept-deployed', 'open-pending']);
});

test('closeCycleSite halts UPDATE_CYCLE_NOT_FOUND when the site has no open entry', () => {
  const closedSite = ledgerWithCycles([cycle('c1', [cycleSite('site-1', [], 'deployed')])]);
  expect(() => closeCycleSite(closedSite, 'c1', 'site-1', 'deployed')).toThrow('HALT: UPDATE_CYCLE_NOT_FOUND');
  const absentSite = ledgerWithCycles([cycle('c1', [cycleSite('site-1', [])])]);
  expect(() => closeCycleSite(absentSite, 'c1', 'site-2', 'deployed')).toThrow('HALT: UPDATE_CYCLE_NOT_FOUND');
  const absentCycle = ledgerWithCycles([cycle('c1', [cycleSite('site-1', [])])]);
  expect(() => closeCycleSite(absentCycle, 'c9', 'site-1', 'deployed')).toThrow('HALT: UPDATE_CYCLE_NOT_FOUND');
});

test('setPlannedSlug records a slug once, re-applies the same slug, halts PLANNED_SLUG_CONFLICT otherwise', () => {
  const site = cycleSite('site-1', [articleIdea('a1'), refreshIdea('r1')]);
  const base = ledgerWithCycles([cycle('c1', [site])]);
  const slugged = setPlannedSlug(base, 'c1', 'site-1', 'a1', 'new-slug');
  const idea = (slugged.update_cycles as UpdateCycle[])[0].sites[0].ideas[0];
  expect(idea.planned_slug).toBe('new-slug');
  const reapplied = setPlannedSlug(slugged, 'c1', 'site-1', 'a1', 'new-slug');
  expect((reapplied.update_cycles as UpdateCycle[])[0].sites[0].ideas[0].planned_slug).toBe('new-slug');
  expect(() => setPlannedSlug(slugged, 'c1', 'site-1', 'a1', 'other-slug')).toThrow('HALT: PLANNED_SLUG_CONFLICT');
  expect(() => setPlannedSlug(slugged, 'c1', 'site-1', 'r1', 'any-slug')).toThrow('HALT: PLANNED_SLUG_CONFLICT');
});

test('mutators do not mutate the input ledger', () => {
  const before = ledgerWithCycles([cycle('c1', [cycleSite('site-1', [articleIdea('a1')])])]);
  const snapshot = JSON.stringify(before);
  const after = setIdeaOutcome(before, 'c1', 'site-1', 'a1', appliedOutcome);
  expect(JSON.stringify(before)).toBe(snapshot);
  expect((after.update_cycles as UpdateCycle[])[0].sites[0].ideas[0].outcome.status).toBe('applied');
});

test('setIdeaOutcome halts UPDATE_CYCLE_NOT_FOUND for unknown cycle, site, idea, or closed site', () => {
  const ledger = ledgerWithCycles([
    cycle('c1', [cycleSite('site-1', [articleIdea('a1')]), cycleSite('site-2', [articleIdea('a2')], 'deployed')])
  ]);
  expect(() => setIdeaOutcome(ledger, 'c9', 'site-1', 'a1', appliedOutcome)).toThrow('HALT: UPDATE_CYCLE_NOT_FOUND');
  expect(() => setIdeaOutcome(ledger, 'c1', 'site-9', 'a1', appliedOutcome)).toThrow('HALT: UPDATE_CYCLE_NOT_FOUND');
  expect(() => setIdeaOutcome(ledger, 'c1', 'site-1', 'a9', appliedOutcome)).toThrow('HALT: UPDATE_CYCLE_NOT_FOUND');
  expect(() => setIdeaOutcome(ledger, 'c1', 'site-2', 'a2', appliedOutcome)).toThrow('HALT: UPDATE_CYCLE_NOT_FOUND');
});

test('setGateIntent records and clears the gate intent on the named cycle', () => {
  const intent = {
    recorded_at: '2026-05-11T00:00:00.000Z',
    reason: 'r',
    discard_sites: ['site-1'],
    halt_sites: ['site-2'],
    sites: [{ site_id: 'site-3', build_record_hash: hex('d'), dist_tree_hash: hex('e') }]
  };
  const ledger = ledgerWithCycles([cycle('c1', [cycleSite('site-1', [])])]);
  const withIntent = setGateIntent(ledger, 'c1', intent);
  expect((withIntent.update_cycles as UpdateCycle[])[0].gate_intent).toEqual(intent);
  const cleared = setGateIntent(withIntent, 'c1', null);
  expect((cleared.update_cycles as UpdateCycle[])[0].gate_intent).toBeNull();
  expect(() => setGateIntent(ledger, 'c9', intent)).toThrow('HALT: UPDATE_CYCLE_NOT_FOUND');
});

// criterion 5: schema interplay through updateNetworkLedger

const project = createTempProjectRoot('update-cycle-');
const networkId = 'update-cycle-2026-q2';
const controlRoot = networkControlRoot(networkId);
const ledgerPath = networkLedgerPath(networkId);
afterAll(() => project.cleanup());

function schemaFixtureSite(siteId: string): Record<string, unknown> {
  return {
    site_id: siteId,
    site_type: 'info_or_blog',
    current_state: 'live',
    artifact_root: 'seo/satellite-network/' + networkId + '/' + siteId,
    domain: null,
    drip_state: 'pending',
    drip_last_run_ts: null,
    last_updated_at: '2026-05-09T00:00:00.000Z'
  };
}

function schemaLedger(version: '0.3.0' | '0.4.0'): Record<string, unknown> {
  return {
    _schema_version: version,
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'live',
    created_at: '2026-05-09T00:00:00.000Z',
    updated_at: '2026-05-09T00:00:00.000Z',
    sites: [schemaFixtureSite('site-1'), schemaFixtureSite('site-2')],
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  };
}

test('a ledger written with update_cycles stays 0.4.0', async () => {
  rmSync(controlRoot, { recursive: true, force: true });
  const base = { ...schemaLedger('0.4.0'), ...newLedgerHeader() } as unknown as NetworkLedger;
  const opened = openUpdateCycle(base, cycle('c1', [cycleSite('site-1', [articleIdea('a1')])]));
  await createNetworkLedger(networkId, opened);
  expect(JSON.parse(readFileSync(ledgerPath, 'utf8'))._schema_version).toBe('0.4.0');
  const next = await updateNetworkLedger(ledgerPath, (ledger) => setIdeaOutcome(ledger, 'c1', 'site-1', 'a1', appliedOutcome));
  expect(next._schema_version).toBe('0.4.0');
  const written = JSON.parse(readFileSync(ledgerPath, 'utf8'));
  expect(written._schema_version).toBe('0.4.0');
  expect(written.update_cycles[0].sites[0].ideas[0].outcome.status).toBe('applied');
});

function noBaselineSite(siteId: string, ideas: UpdateIdea[] = [], state: CycleSite['state'] = 'open'): CycleSite {
  return {
    site_id: siteId,
    suggestions_sha256: hex('a'),
    baseline: 'none',
    ideas: ideas.map((idea) => ({ idea, outcome: { status: 'pending' }, planned_slug: null })),
    state
  };
}

test('cycleBaseline returns the hash pair for deployed entries and null for never-deployed entries', () => {
  const deployed = cycleSite('site-1', []);
  expect(cycleBaseline(deployed)).toEqual({ revision: hex('b'), dist_tree_hash: hex('c') });
  expect(cycleBaseline(noBaselineSite('site-2'))).toBeNull();
});

test('openUpdateCycle accepts a never-deployed site entry carrying no baseline hashes', () => {
  const ledger = ledgerWithCycles(undefined);
  const updated = openUpdateCycle(ledger, {
    cycle_id: 'cycle-1',
    opened_at: '2026-10-23T00:00:00.000Z',
    sites: [noBaselineSite('site-1'), noBaselineSite('site-2')]
  });
  ledger.update_cycles = updated.update_cycles;
  const sites = ledger.update_cycles![0].sites;
  expect(sites.map((site) => site.site_id)).toEqual(['site-1', 'site-2']);
  expect(sites.every((site) => site.state === 'open')).toBe(true);
  expect(cycleBaseline(sites[0])).toBeNull();
});

test('addOpenCycleSite appends a no-baseline entry to the open cycle without touching existing ideas', () => {
  const ledger = ledgerWithCycles([cycle('cycle-1', [noBaselineSite('site-1', [articleIdea('idea-1')])])]);
  const before = JSON.stringify(ledger.update_cycles![0].sites[0]);
  const updated = addOpenCycleSite(ledger, 'cycle-1', noBaselineSite('site-3'));
  const sites = updated.update_cycles![0].sites;
  expect(sites.map((site) => site.site_id)).toEqual(['site-1', 'site-3']);
  expect(JSON.stringify(sites[0])).toBe(before);
  expect(JSON.stringify(updated.update_cycles![0].sites[0])).toBe(before);
  expect(cycleBaseline(sites[1])).toBeNull();
});

test('appendCycleIdeas appends ideas to an open entry only', () => {
  const closed = noBaselineSite('site-2', [], 'deployed');
  const ledger = ledgerWithCycles([cycle('cycle-1', [noBaselineSite('site-1'), closed])]);
  const updated = appendCycleIdeas(ledger, 'cycle-1', 'site-1', [{
    kind: 'dilutor_refresh',
    idea_id: 'idea-d1',
    replace_url: 'https://old.example/res',
    candidate_urls: ['https://new.example/a']
  }]);
  const site1 = updated.update_cycles![0].sites[0];
  expect(site1.ideas.length).toBe(1);
  expect(site1.ideas[0].idea.idea_id).toBe('idea-d1');
  expect(site1.ideas[0].outcome.status).toBe('pending');
  expect(() => appendCycleIdeas(ledger, 'cycle-1', 'site-2', [articleIdea('x')])).toThrow();
});

test('affectedSites still gates first deploy for never-deployed cycle entries', () => {
  const config = configWithSites(['site-1', 'site-2', 'site-3']);
  const ledger = ledgerWithCycles([cycle('cycle-1', [
    noBaselineSite('site-1'),
    noBaselineSite('site-2'),
    noBaselineSite('site-3')
  ])]);
  expect(affectedSites(ledger, config)).toEqual(['site-1', 'site-2', 'site-3']);
});

// rebuilt-attempt-reset D2/D3: a site owes a replacement deploy while the
// ledger holds a resetPendingAttempt marker after its last completed
// 09-deploy entry. The marker text is the production value, written literally
// so a marker-format drift fails here instead of drifting with the constant.
const RESET_MARKER = 'DEPLOY_RESET_SUPERSEDED:attempt-7a14e99a-bd99';

type DebtEntry = {
  site_id?: string;
  phase?: string;
  status?: 'completed' | 'failed' | 'started' | 'skipped';
  error?: string | null;
};

const debtLedger = (entries: DebtEntry[]): NetworkLedger => ({
  network_id: 'n',
  current_state: 'live',
  sites: [],
  phase_log: entries.map((entry, index) => ({
    phase: entry.phase ?? '09-deploy',
    site_id: entry.site_id ?? 'site-1',
    started_at: '2026-05-10T00:00:' + String(index).padStart(2, '0') + 'Z',
    completed_at: '2026-05-10T00:01:' + String(index).padStart(2, '0') + 'Z',
    status: entry.status ?? 'failed',
    input_hash: '',
    output_hash: '',
    deliverables: [],
    error: entry.error ?? null
  }))
});

test('siteOwesDeploy: a reset marker after the last completed deploy creates debt and only a completed entry clears it', () => {
  // No deploy entries at all: no debt.
  expect(siteOwesDeploy(debtLedger([]), 'site-1')).toBe(false);
  // Marker after the last completed 09-deploy: debt.
  expect(siteOwesDeploy(debtLedger([
    { status: 'completed' },
    { error: RESET_MARKER }
  ]), 'site-1')).toBe(true);
  // Marker with no completed entry at all still counts (first publication).
  expect(siteOwesDeploy(debtLedger([{ error: RESET_MARKER }]), 'site-1')).toBe(true);
  // A completed entry after the marker clears the debt.
  expect(siteOwesDeploy(debtLedger([
    { error: RESET_MARKER },
    { status: 'completed' }
  ]), 'site-1')).toBe(false);
  // A marker left over from an earlier attempt does not re-open debt once a
  // completed entry passed it.
  expect(siteOwesDeploy(debtLedger([
    { error: RESET_MARKER },
    { status: 'completed' },
    { status: 'completed' }
  ]), 'site-1')).toBe(false);
});

test('siteOwesDeploy: other failed entries neither create nor clear debt, and legacy reconcile records never count', () => {
  // Later failed 09-deploy entries of any other error do not clear the debt.
  expect(siteOwesDeploy(debtLedger([
    { status: 'completed' },
    { error: RESET_MARKER },
    { error: 'URL_SMOKE_FAILED' },
    { error: 'DEPLOY_PENDING_RECONCILIATION' }
  ]), 'site-1')).toBe(true);
  // The legacy reset/reconcile-halt record alone creates no debt.
  expect(siteOwesDeploy(debtLedger([
    { status: 'completed' },
    { error: 'DEPLOY_PENDING_RECONCILIATION' }
  ]), 'site-1')).toBe(false);
  // A bare failed entry creates no debt.
  expect(siteOwesDeploy(debtLedger([
    { status: 'completed' },
    { error: 'WRANGLER_DEPLOY_FAILED' }
  ]), 'site-1')).toBe(false);
  // A failed entry alone creates none; the same history ending in a marker does.
  expect(siteOwesDeploy(debtLedger([
    { status: 'completed' },
    { error: 'URL_SMOKE_FAILED' },
    { error: RESET_MARKER }
  ]), 'site-1')).toBe(true);
  // Markers on other phases or other sites do not count.
  expect(siteOwesDeploy(debtLedger([
    { status: 'completed' },
    { phase: 'site-render', error: RESET_MARKER }
  ]), 'site-1')).toBe(false);
  expect(siteOwesDeploy(debtLedger([
    { status: 'completed' },
    { site_id: 'site-2', error: RESET_MARKER }
  ]), 'site-1')).toBe(false);
});

// gateNetworkText routing cases (cut-heavy-satellite F2, moved verbatim from
// the out-of-scope _shared file): replacements for the deleted text-gate
// build-suite — the gate's refusal outputs are judged on tiny hand-built
// trees, one sentence and two sites, instead of a full build run. They sit in
// this file because what the gate compares is the ledger state and cycle
// membership this suite already builds.

const gateTmpRoots: string[] = [];
afterAll(() => {
  for (const root of gateTmpRoots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

function gateTmp(): string {
  const root = fs.mkdtempSync(nodePath.join(os.tmpdir(), 'network-text-gate-'));
  gateTmpRoots.push(root);
  return root;
}

const gateWriteSite = (root: string, siteId: string, body: string): void => {
  const dir = nodePath.join(root, siteId, '04-content');
  fs.mkdirSync(nodePath.join(dir, 'pages'), { recursive: true });
  fs.writeFileSync(nodePath.join(dir, 'pages', 'home.md'),
    '---\nslug: home\nkind: about\ntitle: Home\nmeta_description: Short meta.\n---\n\n' + body);
  fs.writeFileSync(nodePath.join(dir, 'weave-manifest.json'),
    JSON.stringify({ _schema_version: '1.0.0', site_id: siteId, placed_dilutor_urls: [], pages: [{ slug: 'home', kind: 'about' }] }));
};

const gateLedgerOf = (sites: { id: string; state: string }[], cycles: unknown = null): NetworkLedger =>
  ({
    sites: sites.map((site) => ({ site_id: site.id, current_state: site.state })),
    phase_log: [],
    update_cycles: cycles,
  }) as unknown as NetworkLedger;

const gateConfigOf = (siteIds: string[]): SatelliteNetworkConfig =>
  ({
    sites: siteIds.map((site_id) => ({ site_id, target_city: 'Tucson' })),
    per_site_overrides: [],
  }) as unknown as SatelliteNetworkConfig;

describe('gateNetworkText routing', () => {
  test('repeated writer body text across two sites surfaces in the gate result naming the writable carrier', async () => {
    const root = gateTmp();
    gateWriteSite(root, 'site-1', 'A leak of the same literal sentence.\n');
    gateWriteSite(root, 'site-2', 'A leak of the same literal sentence.\n');
    const { gateNetworkText } = await import('../../../../skills/_shared/libraries/network-text/gate');
    const result = await gateNetworkText({
      artifactRoot: root,
      ledger: gateLedgerOf([{ id: 'site-1', state: 'built' }, { id: 'site-2', state: 'built' }]),
      config: gateConfigOf(['site-1', 'site-2']),
      workedSiteIds: ['site-1'],
    });
    const group = result.repeatGroups.find((candidate) => candidate.entries[0].text.includes('same literal sentence'));
    expect(group, 'a cross-site repeat group exists').toBeTruthy();
    expect(group!.carriers.map((carrier) => carrier.siteId)).toContain('site-1');
    // the report the build halts on names both sites, the text and the route
    const { gateReport } = await import('../../../../skills/_shared/libraries/network-text/gate');
    const report = gateReport(result);
    expect(report).toContain('same literal sentence');
    expect(report).toMatch(/carrier site-1[^\n]*owner=writer[^\n]*network-homepage-design|carrier site-1[^\n]*owner=writer[^\n]*content-review/);
    expect(report).toContain('site-2');
  });

  test('a missing declared package stylesheet is an input failure naming site and file before any write', async () => {
    const root = gateTmp();
    gateWriteSite(root, 'site-1', 'site one stands alone.\n');
    const dir = nodePath.join(root, 'site-1', '05-design-system', 'site-design');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(nodePath.join(dir, 'manifest.json'), JSON.stringify({
      manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0, theme_mode: 'light',
      direction: 'ltr', palette: {}, fonts: [], acceptance: {}, templates: { about: 'about.html' },
      chrome: 'chrome.html', stylesheet: 'site.css', logo: 'logo.svg', mark: 'mark.svg'
    }));
    // every declared file except site.css
    for (const rel of ['chrome.html', 'about.html', 'logo.svg', 'mark.svg']) {
      fs.writeFileSync(nodePath.join(dir, rel), rel.endsWith('.svg') ? '<svg></svg>' : '<main></main>');
    }
    const { gateNetworkText } = await import('../../../../skills/_shared/libraries/network-text/gate');
    const result = await gateNetworkText({
      artifactRoot: root,
      ledger: gateLedgerOf([{ id: 'site-1', state: 'built' }]),
      config: gateConfigOf(['site-1']),
      workedSiteIds: ['site-1'],
    });
    expect(result.inputFailures.some((failure) =>
      failure.siteId === 'site-1' && failure.file.endsWith(nodePath.join('05-design-system', 'site-design', 'site.css'))
    )).toBe(true);
  });

  test('client dossier identity text repeated verbatim across sites is not exempt from comparison', async () => {
    // P11 reading: private client metadata must never leak verbatim between
    // satellite sites; dossier business names are exempt only as bare labels,
    // so the same sentence embedded in copy still surfaces as a repeat.
    const root = gateTmp();
    gateWriteSite(root, 'site-1', 'Choose C for every repair, the team said.\n');
    gateWriteSite(root, 'site-2', 'Choose C for every repair, the team said.\n');
    const { gateNetworkText } = await import('../../../../skills/_shared/libraries/network-text/gate');
    const result = await gateNetworkText({
      artifactRoot: root,
      ledger: gateLedgerOf([{ id: 'site-1', state: 'built' }, { id: 'site-2', state: 'built' }]),
      config: gateConfigOf(['site-1', 'site-2']),
      workedSiteIds: ['site-1', 'site-2'],
    });
    const hit = result.repeatGroups.find((group) => group.entries[0].text.includes('Choose C'));
    expect(hit, 'verbatim client-name copy across two sites groups as a repeat').toBeTruthy();
  });
});
