// Criterion 4: the write-satellite-content prep completion gate loads every
// expected chrome.json through parseChromeJson with the real section roots.
// Expected sites come from the validated network config and ledger
// (affectedSites), never from the chrome files found on disk.
import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { sectionRoots, type SiteType } from '../../_shared/libraries/chrome-copy';
import { RENDERER_VERSION } from '../../dev-render-satellite/scripts/render-sites';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const SKILL_DIR = path.join(WORKTREE, '.claude/skills/write-satellite-content');
const GATE_SCRIPT = path.join(SKILL_DIR, 'scripts/check-chrome-set.ts');
const DESIGN_PREP_SCRIPT = path.join(WORKTREE, '.claude/skills/design-satellite-homepage/scripts/design-prep.ts');
const GATES_FILE = path.join(SKILL_DIR, 'verification-gates.json');
const FIXTURE_CONFIG = path.join(
  WORKTREE,
  '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'
);
// A schema-valid partner_business sitemap (roots /furnace-repair and /about).
const FIXTURE_SITEMAP = path.join(SKILL_DIR, 'test/fixtures/writer-handoff-no-layout-key/sitemap.json');
const NETWORK_ID = 'chrome-gate-test-2026-01';

const tmpRoots: string[] = [];
afterEach(() => {
  while (tmpRoots.length > 0) fs.rmSync(tmpRoots.pop()!, { recursive: true, force: true });
});

interface RepoFixture {
  root: string;
  control: string;
  artifact: string;
  configPath: string;
}

function writeJson(file: string, value: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

function makeRepo(siteIds: string[]): RepoFixture {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-gate-')));
  tmpRoots.push(root);
  const control = path.join(root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
  const artifact = path.join(root, 'seo/satellite-network', NETWORK_ID);
  fs.mkdirSync(control, { recursive: true });
  fs.mkdirSync(artifact, { recursive: true });
  const template = JSON.parse(fs.readFileSync(FIXTURE_CONFIG, 'utf8')) as Record<string, unknown>;
  const siteTemplate = (template.sites as Record<string, unknown>[])[0];
  const configPath = path.join(control, 'satellite-network-config.json');
  writeJson(configPath, {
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
  return { root, control, artifact, configPath };
}

function writeLedger(repo: RepoFixture, siteIds: string[], cycles: unknown[] | null): void {
  writeJson(path.join(repo.control, 'ledger.json'), {
    _schema_version: '0.4.0',
    network_id: NETWORK_ID,
    config_hash: 'confighash',
    current_state: 'live',
    created_at: '2026-09-01T00:00:00Z',
    updated_at: '2026-09-01T00:00:00Z',
    sites: siteIds.map((id) => ({
      site_id: id,
      site_type: 'partner_business',
      current_state: 'live',
      artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/' + id,
      domain: { mode: 'new', name: id.replace('-', '') + '.example', status: 'purchased' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-09-01T00:00:00Z'
    })),
    phase_log: [],
    drip_history: null,
    teardown: null,
    indexing: null,
    operator_intents: null,
    update_cycles: cycles
  });
}

function hash(seed: string): string {
  return seed.replace(/[^0-9a-f]/g, 'a').padEnd(64, '0').slice(0, 64);
}

function updateCycle(states: Record<string, 'open' | 'deployed' | 'discarded'>): unknown[] {
  return [{
    cycle_id: 'cycle-1',
    opened_at: '2026-09-02T00:00:00Z',
    sites: Object.entries(states).map(([site_id, state]) => ({
      site_id,
      state,
      suggestions_sha256: hash('suggestions-' + site_id),
      baseline_revision: hash('rev-' + site_id),
      baseline_dist_tree_hash: hash('dist-' + site_id),
      ideas: []
    })),
    gate_intent: null
  }];
}

function writeSitemap(repo: RepoFixture, siteId: string, extraPages: { url_path: string; slug: string; page_kind: string; parent_url_path: string | null; display_title?: string; depth?: number; noindex?: boolean }[] = []): string[] {
  const sitemap = JSON.parse(fs.readFileSync(FIXTURE_SITEMAP, 'utf8')) as {
    site_id: string;
    site_type: SiteType;
    pages: { url_path: string; page_kind: string; parent_url_path: string | null; noindex?: boolean }[];
  };
  const pages = [...sitemap.pages, ...extraPages];
  writeJson(path.join(repo.artifact, siteId, '03-ia/sitemap.json'), { ...sitemap, site_id: siteId, pages });
  return sectionRoots(sitemap.pages, sitemap.site_type).map((root) => root.route);
}

function chromeRel(siteId: string): string {
  return siteId + '/04-content/chrome.json';
}

// nav_routes defaults to the label-key order so every existing fixture stays a
// valid selection; pass overrides.nav_routes to diverge, or
// overrides.nav_routes = undefined to emit the pre-selection shape (undefined
// drops out of JSON.stringify).
function writeChrome(repo: RepoFixture, siteId: string, roots: string[], overrides: Record<string, unknown> = {}): void {
  writeJson(path.join(repo.artifact, chromeRel(siteId)), {
    _schema_version: '1.0.0',
    site_id: siteId,
    nav_routes: roots,
    nav_labels: Object.fromEntries(roots.map((route, index) => [route, 'Section ' + index])),
    menu_label: 'Menu',
    not_found: { heading: 'Nothing here', body: 'The page moved.', return_link: 'Back to the start ' + siteId },
    footer_line: 'Written locally.',
    ...overrides
  });
}

// Minimal schema-valid build record: parseBuildRecord requires every field,
// so the pin legs write a full record, not just renderer_version.
function writeBuildRecord(repo: RepoFixture, siteId: string, rendererVersion: string): void {
  const empty = '0'.repeat(64);
  writeJson(path.join(repo.artifact, siteId, '07-build/build-record.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    renderer_version: rendererVersion,
    site_url: 'https://' + siteId + '.example',
    dist_tree_hash: empty,
    input_hashes: Object.fromEntries([
      'persona', 'sitemap', 'page_schema', 'link_plan', 'dilutors', 'content',
      'weave_manifest', 'tokens', 'images', 'variant_assignment', 'chrome',
      'chrome_plan', 'design'
    ].map((key) => [key, empty]))
  });
}

function writeUpgrade(repo: RepoFixture, siteIds: string[]): void {
  writeJson(path.join(repo.artifact, '00-network/renderer-upgrade.json'), {
    _schema_version: '1.0.0',
    created_at: '2026-09-01T00:00:00Z',
    created_by: 'test',
    to_version: '1.12.0',
    site_ids: siteIds,
    mode: 'staged'
  });
}

// Runs the real design-prep against the repo fixture's artifact root: its
// --root mode reads <root>/network.json and treats every site as affected.
// The operator request admits the named sites to a design unit this run.
function runDesignPrep(repo: RepoFixture, siteIds: string[], operatorNamed: string[]): { code: number; output: string } {
  writeJson(path.join(repo.artifact, 'network.json'), {
    network_id: NETWORK_ID,
    sites: siteIds.map((site_id) => ({ site_id }))
  });
  // The validator requires each site's kinds to name exactly the page kinds
  // its sitemap uses, with distinct directions and per-kind ideas.
  writeJson(path.join(repo.artifact, '00-network/homepage-directions.json'), siteIds.map((site_id) => {
    const sitemap = JSON.parse(fs.readFileSync(path.join(repo.artifact, site_id, '03-ia/sitemap.json'), 'utf8')) as {
      pages: { page_kind: string }[];
    };
    const kinds = [...new Set(sitemap.pages.map((page) => page.page_kind))];
    const siteIndex = siteIds.indexOf(site_id);
    return {
      site_id,
      direction: `direction-${site_id}`,
      kinds: Object.fromEntries(kinds.map((kind) => [kind, `${kind}-idea-${site_id}`])),
      arrangements: Object.fromEntries(kinds.map((kind) => [kind, siteIndex % 2 === 0 ? 'one-column' : 'grid'])),
      lockup: 'integrated',
      pinning: 'sticky'
    };
  }));
  writeJson(path.join(repo.artifact, '00-network/homepage-design-request.json'), { operator_named_sites: operatorNamed, operator_reasons: Object.fromEntries(operatorNamed.map((siteId) => [siteId, 'operator reason for ' + siteId])) });
  for (const siteId of siteIds) {
    writeJson(path.join(repo.artifact, siteId, '04-content/home-display.json'), {});
    writeJson(path.join(repo.artifact, siteId, '06-images/photos.json'), {
      _schema_version: '1.0.0', entries: [], _content_hashes: {},
    });
  }
  const proc = Bun.spawnSync([process.execPath, DESIGN_PREP_SCRIPT, NETWORK_ID, '--root', repo.artifact], {
    cwd: repo.root,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: repo.root,
      TAMDOMA_TEST_SPEC_ROOT: path.join(repo.root, '.spec')
    },
    stdout: 'pipe',
    stderr: 'pipe'
  });
  return { code: proc.exitCode ?? -1, output: proc.stdout.toString() + proc.stderr.toString() };
}

function runGate(repo: RepoFixture, gateArgs: string[] = [repo.configPath, repo.artifact, NETWORK_ID]): { code: number; output: string } {
  const proc = Bun.spawnSync([process.execPath, GATE_SCRIPT, ...gateArgs], {
    cwd: repo.root,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: repo.root,
      TAMDOMA_TEST_SPEC_ROOT: path.join(repo.root, '.spec')
    },
    stdout: 'pipe',
    stderr: 'pipe'
  });
  return { code: proc.exitCode ?? -1, output: proc.stdout.toString() + proc.stderr.toString() };
}

describe('chrome-copy-complete gate', () => {
  test('a valid chrome set for every expected site passes', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    for (const site of ['site-1', 'site-2']) writeChrome(repo, site, writeSitemap(repo, site));
    const r = runGate(repo);
    expect(r.code, r.output).toBe(0);
  });

  test('a chrome with labels past the retired character cap passes', { timeout: 30000 }, () => {
    // satellite-spread-copy: labels are non-blank only — a 30-character
    // nav label and menu label validate.
    const repo = makeRepo(['site-1']);
    writeLedger(repo, ['site-1'], null);
    const roots = writeSitemap(repo, 'site-1');
    writeChrome(repo, 'site-1', roots, {
      nav_labels: Object.fromEntries(roots.map((route) => [route, 'A Section Label Past The Cap'])),
      menu_label: 'A Menu Label Past The Cap'
    });
    const r = runGate(repo);
    expect(r.code, r.output).toBe(0);
  });

  test('an expected site whose chrome.json selects a route outside its sitemap fails naming site, file and field', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeChrome(repo, 'site-1', writeSitemap(repo, 'site-1'));
    const roots = writeSitemap(repo, 'site-2');
    writeChrome(repo, 'site-2', [...roots, '/not-a-page']);
    const r = runGate(repo);
    expect(r.code, r.output).toBe(1);
    expect(r.output).toContain('site-2');
    expect(r.output).toContain(chromeRel('site-2'));
    expect(r.output).toContain('nav_routes:/not-a-page');
    expect(r.output).not.toContain(chromeRel('site-1'));
  });

  test('a selected route that is noindex in the sitemap fails naming the route', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1']);
    writeLedger(repo, ['site-1'], null);
    const roots = writeSitemap(repo, 'site-1', [
      { url_path: '/thanks', slug: 'thanks', page_kind: 'thank_you', parent_url_path: '/', display_title: 'Thanks', depth: 1, noindex: true }
    ]);
    writeChrome(repo, 'site-1', [...roots, '/thanks']);
    const r = runGate(repo);
    expect(r.code, r.output).toBe(1);
    expect(r.output).toContain('nav_routes:/thanks');
  });

  test('a route selected twice in nav_routes fails naming the route', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1']);
    writeLedger(repo, ['site-1'], null);
    const roots = writeSitemap(repo, 'site-1');
    writeChrome(repo, 'site-1', roots, { nav_routes: [...roots, '/about'] });
    const r = runGate(repo);
    expect(r.code, r.output).toBe(1);
    expect(r.output).toContain('nav_routes:/about');
  });

  test('an unbuilt site whose chrome.json lacks nav_routes fails naming the field', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeChrome(repo, 'site-1', writeSitemap(repo, 'site-1'), { nav_routes: undefined });
    const r = runGate(repo);
    expect(r.code, r.output).toBe(1);
    expect(r.output).toContain('nav_routes');
  });

  test('an ordered selection covering a subset of section roots passes the gate', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSitemap(repo, 'site-1');
    writeChrome(repo, 'site-1', ['/about']);
    const r = runGate(repo);
    expect(r.code, r.output).toBe(0);
  });

  test('a site pinned below 1.12.0 keeps the section-roots chrome contract', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1']);
    writeLedger(repo, ['site-1'], null);
    const roots = writeSitemap(repo, 'site-1');
    writeBuildRecord(repo, 'site-1', '1.11.3');
    writeChrome(repo, 'site-1', roots, { nav_routes: undefined });
    const r = runGate(repo);
    expect(r.code, r.output).toBe(0);
  });

  test('a site pinned below 1.12.0 refuses chrome.json carrying nav_routes', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1']);
    writeLedger(repo, ['site-1'], null);
    const roots = writeSitemap(repo, 'site-1');
    writeBuildRecord(repo, 'site-1', '1.11.3');
    writeChrome(repo, 'site-1', roots);
    const r = runGate(repo);
    expect(r.code, r.output).toBe(1);
    expect(r.output).toContain('nav_routes');
  });

  test('a pinned site missing a section-root label still fails naming site, file and field', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1']);
    writeLedger(repo, ['site-1'], null);
    const roots = writeSitemap(repo, 'site-1');
    expect(roots).toContain('/about');
    writeBuildRecord(repo, 'site-1', '1.11.3');
    writeChrome(repo, 'site-1', roots.filter((route) => route !== '/about'), { nav_routes: undefined });
    const r = runGate(repo);
    expect(r.code, r.output).toBe(1);
    expect(r.output).toContain(chromeRel('site-1'));
    expect(r.output).toContain('nav_labels:/about');
  });

  test('a pinned site named in a renderer-upgrade intent resolves by the upgrade', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1']);
    writeLedger(repo, ['site-1'], null);
    const roots = writeSitemap(repo, 'site-1');
    writeBuildRecord(repo, 'site-1', '1.11.3');
    writeUpgrade(repo, ['site-1']);
    // Under the upgrade the site renders on 1.12.0, so the selection shape is required.
    writeChrome(repo, 'site-1', roots, { nav_routes: undefined });
    expect(runGate(repo).code).toBe(1);
    writeChrome(repo, 'site-1', roots);
    const r = runGate(repo);
    expect(r.code, r.output).toBe(0);
  });

  test('first cycle (no ledger cycle) expects every configured site: a missing file fails CHROME_COPY_MISSING', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeChrome(repo, 'site-1', writeSitemap(repo, 'site-1'));
    writeSitemap(repo, 'site-2');
    const r = runGate(repo);
    expect(r.code, r.output).toBe(1);
    expect(r.output).toContain('CHROME_COPY_MISSING');
    expect(r.output).toContain(chromeRel('site-2'));
  });

  test('on an update only affected sites are expected: an unaffected site with no or invalid chrome is ignored', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1', 'site-2', 'site-3']);
    writeLedger(repo, ['site-1', 'site-2', 'site-3'], updateCycle({ 'site-1': 'open', 'site-2': 'deployed' }));
    writeChrome(repo, 'site-1', writeSitemap(repo, 'site-1'));
    // site-2 is in the cycle but closed; its chrome is invalid and must not be read.
    writeSitemap(repo, 'site-2');
    writeJson(path.join(repo.artifact, chromeRel('site-2')), { _schema_version: '0.0.1' });
    // site-3 is not in the cycle at all and has no chrome file.
    writeSitemap(repo, 'site-3');
    const r = runGate(repo);
    expect(r.code, r.output).toBe(0);
  });

  test('an affected site missing its chrome.json fails even when other files exist on disk', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], updateCycle({ 'site-1': 'deployed', 'site-2': 'open' }));
    // Only the unaffected site has a file: the gate must still expect site-2.
    writeChrome(repo, 'site-1', writeSitemap(repo, 'site-1'));
    writeSitemap(repo, 'site-2');
    const r = runGate(repo);
    expect(r.code, r.output).toBe(1);
    expect(r.output).toContain('CHROME_COPY_MISSING');
    expect(r.output).toContain(chromeRel('site-2'));
  });

  test('repo-rooted handoff paths (/.spec/..., /seo/...) resolve against the repository root', { timeout: 30000 }, () => {
    const repo = makeRepo(['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeChrome(repo, 'site-1', writeSitemap(repo, 'site-1'));
    const r = runGate(repo, [
      '/' + path.relative(repo.root, repo.configPath),
      '/' + path.relative(repo.root, repo.artifact),
      NETWORK_ID
    ]);
    expect(r.code, r.output).toBe(0);
  });

  test('a below-floor site design-prep admits is upgraded and its migrated chrome passes the gate', { timeout: 30000 }, () => {
    // Criterion 1 end to end: real design-prep lists the site at
    // RENDERER_VERSION, migrates its roots-shape chrome.json to the section
    // roots, and this gate (the content chrome gate) accepts it with no
    // content phase rerun.
    const repo = makeRepo(['site-1']);
    writeLedger(repo, ['site-1'], null);
    const roots = writeSitemap(repo, 'site-1');
    writeBuildRecord(repo, 'site-1', '1.11.3');
    writeChrome(repo, 'site-1', roots, { nav_routes: undefined, nav_labels: { '/furnace-repair': 'Heating Work', '/about': 'The Shop' } });
    const prep = runDesignPrep(repo, ['site-1'], ['site-1']);
    expect(prep.code, prep.output).toBe(0);
    const upgrade = JSON.parse(fs.readFileSync(path.join(repo.artifact, '00-network/renderer-upgrade.json'), 'utf8'));
    expect(upgrade.to_version).toBe(RENDERER_VERSION);
    expect(upgrade.site_ids).toEqual(['site-1']);
    const chrome = JSON.parse(fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/chrome.json'), 'utf8'));
    expect(chrome.nav_routes).toEqual(roots);
    expect(chrome.nav_labels).toEqual({ '/furnace-repair': 'Heating Work', '/about': 'The Shop' });
    const r = runGate(repo);
    expect(r.code, r.output).toBe(0);
  });

  test('each nav contract refusal line names the resolved renderer and its source', { timeout: 30000 }, () => {
    // Criterion 6: the operator must see which renderer the gate resolved and
    // where it came from. Three sources, three repos for one failing site each.
    const upgradeRepo = makeRepo(['site-1']);
    writeLedger(upgradeRepo, ['site-1'], null);
    writeChrome(upgradeRepo, 'site-1', writeSitemap(upgradeRepo, 'site-1'), { nav_routes: undefined });
    writeBuildRecord(upgradeRepo, 'site-1', '1.11.3');
    writeUpgrade(upgradeRepo, ['site-1']);
    const upgradeRun = runGate(upgradeRepo);
    expect(upgradeRun.code).toBe(1);
    expect(upgradeRun.output).toContain('renderer=1.12.0');
    expect(upgradeRun.output).toContain('source=upgrade_intent');

    const recordRepo = makeRepo(['site-1']);
    writeLedger(recordRepo, ['site-1'], null);
    writeChrome(recordRepo, 'site-1', writeSitemap(recordRepo, 'site-1'));
    writeBuildRecord(recordRepo, 'site-1', '1.11.3');
    const recordRun = runGate(recordRepo);
    expect(recordRun.code).toBe(1);
    expect(recordRun.output).toContain('field=nav_routes');
    expect(recordRun.output).toContain('renderer=1.11.3');
    expect(recordRun.output).toContain('source=build_record');

    const currentRepo = makeRepo(['site-1']);
    writeLedger(currentRepo, ['site-1'], null);
    writeChrome(currentRepo, 'site-1', writeSitemap(currentRepo, 'site-1'), { nav_routes: undefined });
    const currentRun = runGate(currentRepo);
    expect(currentRun.code).toBe(1);
    expect(currentRun.output).toContain(`renderer=${RENDERER_VERSION}`);
    expect(currentRun.output).toContain('source=current');
  });

  test('verification-gates.json binds one blocking script gate to the prep route', () => {
    expect(fs.existsSync(GATES_FILE), GATES_FILE).toBe(true);
    const doc = JSON.parse(fs.readFileSync(GATES_FILE, 'utf8')) as { skill: string; gates: Record<string, unknown>[] };
    expect(doc.skill).toBe('write-satellite-content');
    expect(doc.gates.length).toBeGreaterThanOrEqual(2);
    const gate = doc.gates.find((entry) => entry.script === 'scripts/check-chrome-set.ts');
    if (!gate) throw new Error('check-chrome-set gate missing from verification-gates.json');
    expect(gate.routes).toEqual(['prep']);
    expect(gate.blocking).toBe(true);
    expect(gate.phases).toBeUndefined();
    expect(gate.script).toBe('scripts/check-chrome-set.ts');
    expect(gate.args).toEqual(['${network_config_path}', '${network_root}', '${network_id}']);
    expect(typeof gate.description).toBe('string');
    expect((gate.description as string).trim().length).toBeGreaterThan(0);
  });
});
