// Criterion 6 (D10): verify and finalize reconcile planned work against what
// the run produced. Planned pages missing from the weave manifest fail
// verify; selected pages without evidence fail finalize. Fixtures use
// schema-valid sitemap, persona, link plan and dilutors so the D8 loaders
// accept them.
import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as yaml from 'js-yaml';
import { sectionRoots, type SiteType } from '../../_shared/libraries/chrome-copy';
import {
  bodyLinks,
  pageBodySha256,
  parseMarkdownDocument,
  serializeMarkdownDocument,
  type AnchorJudgment
} from '../scripts/content-weaver-contract';
import { main as verifyMain } from '../scripts/verify-network';
import { main as finalizeMain } from '../scripts/finalize-network';
import { runMain } from './run-in-process';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const FIXTURE_CONFIG = path.join(
  WORKTREE,
  '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'
);
const SPINE_SITE = path.join(WORKTREE, '.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/site-1');
const WRITER_FIXTURE = path.join(WORKTREE, '.claude/skills/write-satellite-content/test/fixtures/writer-handoff-no-layout-key');
const VALID_SITEMAP = path.join(WRITER_FIXTURE, 'sitemap.json');
const NETWORK_ID = 'expected-work-test-2026-01';
const SITE = 'site-1';
const PLANNED_SLUG = 'walking-back-after-a-knee-injury';
const SWAP_SLUG = 'furnace-repair';
const OLD_URL = 'https://old.example/res';
const NEW_A = 'https://new.example/a';
const NEW_B = 'https://new.example/b';

const tmpRoots: string[] = [];
afterEach(() => {
  while (tmpRoots.length > 0) fs.rmSync(tmpRoots.pop()!, { recursive: true, force: true });
});

interface RepoFixture {
  root: string;
  control: string;
  artifact: string;
}

interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

function hash(seed: string): string {
  return seed.replace(/[^0-9a-f]/g, 'a').padEnd(64, '0').slice(0, 64);
}

function writeJson(file: string, value: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

function readJson(file: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
}

function contentDir(repo: RepoFixture): string {
  return path.join(repo.artifact, SITE, '04-content');
}

function makeRepo(): RepoFixture {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'expected-work-')));
  tmpRoots.push(root);
  const control = path.join(root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
  const artifact = path.join(root, 'seo/satellite-network', NETWORK_ID);
  fs.mkdirSync(control, { recursive: true });
  fs.mkdirSync(artifact, { recursive: true });
  return { root, control, artifact };
}

function writeConfig(repo: RepoFixture): void {
  const template = readJson(FIXTURE_CONFIG);
  const siteTemplate = (template.sites as Record<string, unknown>[])[0];
  writeJson(path.join(repo.control, 'satellite-network-config.json'), {
    ...template,
    network_id: NETWORK_ID,
    sites: [{ ...siteTemplate, site_id: SITE, target_city: 'Tucson', domain: { mode: 'new', preferred_name: 'site1.example' } }],
    per_site_overrides: []
  });
}

function writeLedger(repo: RepoFixture, cycleState: 'open' | 'deployed' | null, ideas: Record<string, unknown>[] = []): void {
  writeJson(path.join(repo.control, 'ledger.json'), {
    _schema_version: '0.4.0',
    network_id: NETWORK_ID,
    config_hash: 'confighash',
    current_state: 'live',
    created_at: '2026-09-01T00:00:00Z',
    updated_at: '2026-09-01T00:00:00Z',
    sites: [{
      site_id: SITE,
      site_type: 'partner_business',
      current_state: 'live',
      artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/' + SITE,
      domain: { mode: 'new', name: 'site1.example', status: 'purchased' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-09-01T00:00:00Z'
    }],
    phase_log: [],
    drip_history: null,
    teardown: null,
    indexing: null,
    operator_intents: null,
    update_cycles: cycleState === null ? null : [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [{
        site_id: SITE,
        state: cycleState,
        suggestions_sha256: hash('suggestions'),
        baseline_revision: hash('rev'),
        baseline_dist_tree_hash: hash('dist'),
        ideas
      }],
      gate_intent: null
    }]
  });
}

function writeProviders(repo: RepoFixture): void {
  writeJson(path.join(repo.artifact, '00-network/providers.json'), {
    _schema_version: '1.0.0',
    network_id: NETWORK_ID,
    active: false,
    client: { name: 'Client Co', website: 'https://client.example/' },
    geographies: []
  });
}

// Valid planning artifacts: the spine seed's persona, link plan and
// dilutors, plus a valid sitemap and a chrome file with every section root.
function writeSiteArtifacts(repo: RepoFixture): void {
  const siteRoot = path.join(repo.artifact, SITE);
  writeJson(path.join(siteRoot, '01-persona/persona.json'), readJson(path.join(SPINE_SITE, '01-persona/persona.json')));
  fs.mkdirSync(path.join(siteRoot, '02-schema'), { recursive: true });
  fs.copyFileSync(path.join(SPINE_SITE, '02-schema/schema.json'), path.join(siteRoot, '02-schema/schema.json'));
  const sitemap = readJson(VALID_SITEMAP) as {
    site_type: SiteType;
    pages: { url_path: string; page_kind: string; parent_url_path: string | null; noindex?: boolean }[];
  };
  writeJson(path.join(siteRoot, '03-ia/sitemap.json'), { ...sitemap, site_id: SITE });
  writeJson(path.join(contentDir(repo), 'link-plan.json'), readJson(path.join(SPINE_SITE, '04-content/link-plan.json')));
  writeJson(path.join(contentDir(repo), 'dilutors.json'), readJson(path.join(SPINE_SITE, '04-content/dilutors.json')));
  const roots = sectionRoots(sitemap.pages, sitemap.site_type).map((root) => root.route);
  writeJson(path.join(contentDir(repo), 'chrome.json'), {
    _schema_version: '1.0.0',
    site_id: SITE,
    nav_routes: roots,
    nav_labels: Object.fromEntries(roots.map((route, index) => [route, 'Section ' + index])),
    menu_label: 'Menu',
    not_found: { heading: 'Nothing here', body: 'The page moved.', return_link: 'Back to the start ' + SITE },
    footer_line: 'Written locally.'
  });
}

function writeEmptyWeaveManifest(repo: RepoFixture): void {
  writeJson(path.join(contentDir(repo), 'weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: SITE,
    placed_dilutor_urls: [],
    pages: []
  });
}

function writeGateHandoff(repo: RepoFixture): string {
  const file = path.join(repo.control, 'verify', 'handoff.json');
  writeJson(file, {
    $schema: 'handoff-v1',
    id: 'gate-1',
    phase: 'content-verify',
    blueprint: 'satellite-network-v2',
    outputs: { log_path: '/.spec/workspaces/seo/satellite-network/' + NETWORK_ID + '/verify/verify.log' }
  });
  return file;
}

function writePage(repo: RepoFixture, slug: string, body: string): string {
  const pagePath = path.join(contentDir(repo), 'pages', slug + '.md');
  fs.mkdirSync(path.dirname(pagePath), { recursive: true });
  fs.writeFileSync(pagePath, serializeMarkdownDocument({
    slug,
    kind: 'article',
    _schema_version: '2.0.0',
    title: slug,
    meta_description: 'Description for ' + slug,
    schema_payload_path: '02-schema/schema.json',
    url_path: '/' + slug,
    _weaver_seed: 'seed',
    _weaver_skill_version: '0.1.0',
    _weave_run_id: 'run-1'
  }, body));
  return pagePath;
}

// The planned page is current site content: it joins the keep-set through the
// sitemap so finalize admits its evidence.
function writePlannedPage(repo: RepoFixture): string {
  const sitemapPath = path.join(repo.artifact, SITE, '03-ia/sitemap.json');
  const sitemap = readJson(sitemapPath) as { pages: Record<string, unknown>[] };
  writeJson(sitemapPath, {
    ...sitemap,
    pages: [
      ...sitemap.pages,
      { url_path: '/' + PLANNED_SLUG, slug: PLANNED_SLUG, page_kind: 'blog_post', parent_url_path: '/', display_title: PLANNED_SLUG, depth: 1 }
    ]
  });
  return writePage(repo, PLANNED_SLUG, 'Intro paragraph one.\n\nMiddle paragraph two.\n');
}

function judgmentsFor(body: string): AnchorJudgment[] {
  return bodyLinks(body).map((link, index) => ({
    anchor_text: link.anchor_text,
    target_url: link.target_url,
    verdict: 'YES',
    rationale: 'Anchor ' + index + ' fits the sentence.',
    session_id: 'session-1',
    tool_use_id: 'toolu-1'
  }));
}

function writeEvidence(repo: RepoFixture, slug: string, ideaIds: string[] = []): void {
  const pagePath = path.join(contentDir(repo), 'pages', slug + '.md');
  const bodyHash = pageBodySha256(pagePath);
  const body = parseMarkdownDocument(fs.readFileSync(pagePath, 'utf8')).body;
  writeJson(path.join(contentDir(repo), 'evidence', slug + '.json'), {
    _schema_version: '1.0.0',
    slug,
    meta_description: 'Description for ' + slug,
    anchor_judgments_body_sha256: bodyHash,
    anchor_judgments: judgmentsFor(body),
    claim_bindings: [],
    applied_ideas: ideaIds.map((idea_id) => ({ cycle_id: 'cycle-1', idea_id })),
    session_id: 'session-1',
    tool_use_id: 'toolu-1',
    generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu-1', body_sha256: bodyHash }
  });
}

// A swap-ready site from the writer fixture: valid sitemap and link plan,
// one page that links OLD_URL, and dilutors that list OLD_URL for it.
function writeSwapSite(repo: RepoFixture): string {
  const siteRoot = path.join(repo.artifact, SITE);
  writeJson(path.join(siteRoot, '01-persona/persona.json'), readJson(path.join(SPINE_SITE, '01-persona/persona.json')));
  writeJson(path.join(siteRoot, '03-ia/sitemap.json'), { ...readJson(VALID_SITEMAP), site_id: SITE });
  writeJson(path.join(contentDir(repo), 'link-plan.json'), { ...readJson(path.join(WRITER_FIXTURE, 'link-plan.json')), site_id: SITE });
  const verifiedAt = '2026-09-22T00:00:00.000Z';
  const dilutors = readJson(path.join(WRITER_FIXTURE, 'dilutors.json'));
  writeJson(path.join(contentDir(repo), 'dilutors.json'), {
    ...dilutors,
    site_id: SITE,
    pages: (dilutors.pages as { slug: string; dilutors: unknown[] }[]).map((page) => ({
      slug: page.slug,
      dilutors: [{
        url: page.slug === SWAP_SLUG ? OLD_URL : 'https://example.invalid/fixture/' + page.slug + '/1',
        title: 'Fixture authority ' + page.slug,
        source: 'fresh',
        verified_at: verifiedAt
      }]
    }))
  });
  const pagePath = writePage(repo, SWAP_SLUG, 'Intro.\n\nSee [Old Resource](' + OLD_URL + ') here.\n');
  writeEvidence(repo, SWAP_SLUG);
  writeJson(path.join(contentDir(repo), 'weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: SITE,
    placed_dilutor_urls: [],
    pages: [{ slug: SWAP_SLUG }]
  });
  writeJson(path.join(contentDir(repo), 'update-choices/cycle-1/idea-d1.json'), {
    cycle_id: 'cycle-1',
    idea_id: 'idea-d1',
    candidate_urls: [NEW_A, NEW_B],
    judged_sources: [{ slug: SWAP_SLUG, body_sha256: pageBodySha256(pagePath) }],
    dilutor_url: NEW_A,
    session_id: 'session-1',
    tool_use_id: 'toolu-1'
  });
  return path.join(contentDir(repo), 'dilutors.json');
}

function writeContentManifest(repo: RepoFixture, withUnit = true): void {
  const file = path.join(repo.artifact, '_content-manifest.yaml');
  fs.writeFileSync(file, yaml.dump({
    blueprint: 'satellite-network-v2',
    output_dir: '/seo/satellite-network/' + NETWORK_ID,
    units_per_batch: 8,
    updated: '2000-01-01T00:00:00Z',
    units: withUnit ? [{
      unit_id: SITE + '/' + PLANNED_SLUG,
      unit_type: 'article',
      group: SITE,
      path: SITE + '/04-content/pages/' + PLANNED_SLUG + '.md',
      spec_path: 'seo/satellite-network/' + NETWORK_ID + '/' + SITE + '/04-content/briefs/' + PLANNED_SLUG + '.json',
      evidence_path: 'seo/satellite-network/' + NETWORK_ID + '/' + SITE + '/04-content/evidence/' + PLANNED_SLUG + '.json',
      status: 'pending'
    }] : []
  }));
}

function plannedSlugs(): string[] {
  return (readJson(path.join(SPINE_SITE, '04-content/link-plan.json')).pages as { slug: string }[]).map((page) => page.slug);
}

function runOpts(repo: RepoFixture): { repoRoot: string; specRoot: string } {
  return { repoRoot: repo.root, specRoot: path.join(repo.root, '.spec') };
}

function output(r: RunResult): string {
  return 'exit ' + r.code + ': ' + r.stderr + r.stdout;
}

describe('verify reconciles planned pages', () => {
  test('a link plan that plans pages for an affected site with an empty weave manifest fails VERIFY_PLANNED_PAGES_MISSING', async () => {
    const repo = makeRepo();
    writeConfig(repo);
    writeLedger(repo, null);
    writeProviders(repo);
    writeSiteArtifacts(repo);
    writeEmptyWeaveManifest(repo);
    const r: RunResult = await runMain(verifyMain, [NETWORK_ID, writeGateHandoff(repo)], runOpts(repo));
    expect(r.code, output(r)).not.toBe(0);
    const text = r.stderr + r.stdout;
    expect(text).toContain('VERIFY_PLANNED_PAGES_MISSING');
    expect(text).toContain(SITE);
    for (const slug of plannedSlugs()) expect(text).toContain(slug);
  });

  test('a pending update with no affected sites still passes', async () => {
    const repo = makeRepo();
    writeConfig(repo);
    writeLedger(repo, 'deployed');
    writeProviders(repo);
    writeSiteArtifacts(repo);
    writeEmptyWeaveManifest(repo);
    const r: RunResult = await runMain(verifyMain, [NETWORK_ID, writeGateHandoff(repo)], runOpts(repo));
    expect(r.code, output(r)).toBe(0);
  });

  test('an affected site with no sitemap stops SITEMAP_MISSING naming the file', async () => {
    const repo = makeRepo();
    writeConfig(repo);
    writeLedger(repo, null);
    writeProviders(repo);
    writeSiteArtifacts(repo);
    const sitemapPath = path.join(repo.artifact, SITE, '03-ia/sitemap.json');
    fs.rmSync(sitemapPath);
    writeEmptyWeaveManifest(repo);
    const r: RunResult = await runMain(verifyMain, [NETWORK_ID, writeGateHandoff(repo)], runOpts(repo));
    expect(r.code, output(r)).not.toBe(0);
    const text = r.stderr + r.stdout;
    expect(text).toContain('SITEMAP_MISSING');
    expect(text).toContain(sitemapPath);
  });
});

describe('finalize reconciles selected work', () => {
  test('invalid page input stops before the content manifest is rewritten', async () => {
    const repo: RepoFixture = makeRepo();
    writeConfig(repo);
    writeLedger(repo, null);
    writeSiteArtifacts(repo);
    const page: string = writePlannedPage(repo);
    writeEvidence(repo, PLANNED_SLUG);
    writeContentManifest(repo);
    fs.writeFileSync(page, '---\nslug: ' + PLANNED_SLUG + '\n---\n\nA body with missing kind.\n');
    const manifest: string = path.join(repo.artifact, '_content-manifest.yaml');
    const before: string = fs.readFileSync(manifest, 'utf8');
    const r: RunResult = await runMain(finalizeMain, [NETWORK_ID], runOpts(repo));
    expect(r.code, output(r)).not.toBe(0);
    expect(r.stderr + r.stdout).toContain('FINALIZE_PAGE_KIND_MISSING');
    expect(fs.readFileSync(manifest, 'utf8')).toBe(before);
  });

  test('a site with selected work but no evidence fails FINALIZE_EVIDENCE_MISSING naming site and slug', async () => {
    const repo = makeRepo();
    writeConfig(repo);
    writeLedger(repo, null);
    writeSiteArtifacts(repo);
    writePlannedPage(repo);
    writeContentManifest(repo);
    const r: RunResult = await runMain(finalizeMain, [NETWORK_ID], runOpts(repo));
    expect(r.code, output(r)).not.toBe(0);
    const text = r.stderr + r.stdout;
    expect(text).toContain('FINALIZE_EVIDENCE_MISSING');
    expect(text).toContain(SITE);
    expect(text).toContain(PLANNED_SLUG);
  });

  test('a site with evidence but no link-plan.json stops LINK_PLAN_MISSING', async () => {
    const repo = makeRepo();
    writeConfig(repo);
    writeLedger(repo, null);
    writeSiteArtifacts(repo);
    const linkPlanPath = path.join(contentDir(repo), 'link-plan.json');
    fs.rmSync(linkPlanPath);
    writePlannedPage(repo);
    writeEvidence(repo, PLANNED_SLUG);
    writeContentManifest(repo);
    const r: RunResult = await runMain(finalizeMain, [NETWORK_ID], runOpts(repo));
    expect(r.code, output(r)).not.toBe(0);
    const text = r.stderr + r.stdout;
    expect(text).toContain('LINK_PLAN_MISSING');
    expect(text).toContain(linkPlanPath);
  });

  test('a dilutor swap over an invalid dilutors.json stops DILUTORS_INVALID before writing', async () => {
    const repo = makeRepo();
    writeConfig(repo);
    writeLedger(repo, 'open', [{
      idea: { kind: 'dilutor_refresh', idea_id: 'idea-d1', replace_url: OLD_URL, candidate_urls: [NEW_A, NEW_B] },
      outcome: { status: 'pending' },
      planned_slug: null
    }]);
    const dilutorsPath = writeSwapSite(repo);
    // mode is required by dilutors.schema.json; the swap reads every other field.
    const { mode: _drop, ...invalid } = readJson(dilutorsPath);
    writeJson(dilutorsPath, invalid);
    writeContentManifest(repo, false);
    const before = fs.readFileSync(dilutorsPath);
    const r: RunResult = await runMain(finalizeMain, [NETWORK_ID], runOpts(repo));
    expect(fs.readFileSync(dilutorsPath)).toEqual(before);
    expect(r.code, output(r)).not.toBe(0);
    expect(r.stderr + r.stdout).toContain('DILUTORS_INVALID');
  });
});
