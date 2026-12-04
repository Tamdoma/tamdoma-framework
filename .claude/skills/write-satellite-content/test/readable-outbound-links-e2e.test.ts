// readable-outbound-links e2e (plan D17, brief AC5): real build-pools from
// recorded probe-outcome fixtures (no network), real build-providers, schema-
// validated brief fixtures standing in for prep, checked-in bodies standing in
// for the writer, real assemble-page.ts, real verify-network.ts, and the real
// dev-render-satellite renderPage on one review site plus one informational
// site. Negative cases mutate the positive inputs and must fail with their
// named errors.
import { afterAll, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { buildProviders } from '../../arch-discover-providers/scripts/build-providers';
import { main as buildPoolsMain } from '../../arch-discover-providers/scripts/build-pools';
import { writeAllEligible } from '../../arch-discover-providers/test/fit-helpers';
import { writeBoundOwnership } from '../../arch-discover-providers/test/ownership-helpers';
import { configHash } from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { main as assembleMain } from '../scripts/assemble-page';
import { main as verifyMain } from '../scripts/verify-network';
import { renderSitePackage } from '../../dev-render-satellite/scripts/site-package-render';
import {
  bodyLinks,
  injectClientLink,
  loadProvidersDossier,
  parseMarkdownDocument,
  sha256,
  serializeMarkdownDocument,
  type AnchorJudgment,
  type ClaimBinding,
  type LinkPlanPage
} from '../scripts/content-weaver-contract';
import { runMain } from './run-in-process';
import { resetWorkspaceCache } from '../../../hooks/infrastructure/paths';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { seedDrawnAboutTitles } from '../../arch-discover-providers/test/about-titles-helpers';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const FIXTURES = path.join(import.meta.dir, 'fixtures', 'readable-outbound-links');
const BRIEF_SCHEMA = path.join(WORKTREE, '.claude/skills/write-satellite-content/data/page-brief.schema.json');
const EVIDENCE_SCHEMA = path.join(WORKTREE, '.claude/skills/write-satellite-content/data/page-evidence.schema.json');
const NETWORK_ID = 'rol-e2e-2026-q1';
const OBS = '2026-09-26';
const CLIENT_URL = 'https://sunriseair.example/';
const GBP_SUNRISE = 'https://www.google.com/maps/place/Sunrise-Air-Tucson';
const GBP_VALLEY = 'https://www.google.com/maps/place/Valley-Comfort-Tucson';
const GBP_SAGUARO = 'https://www.google.com/maps/place/Saguaro-Climate-Care-Tucson';
const DILUTOR_REVIEW = 'https://energy.example/coil-cleaning';
const DILUTOR_INFO = 'https://standards.example/refrigerant-handling';
const TOPN_SLUG = 'best-tucson-hvac';
const ARTICLE_SLUG = 'phoenix-ac-coil-care';
const REVIEW_SITE = 'site-1';
const INFO_SITE = 'site-2';
// Writer-valid persona (arch-define-entity/data/persona.schema.json 1.1.0).
const PERSONA = {
  _schema_version: '1.1.0',
  persona_id: '4bac4a58ea96d8ba',
  business_name: 'Field Summit Dispatch',
  brand_archetype: 'pragmatic',
  temperament: 'neutral',
  tone_of_voice: 'Field Summit Dispatch sounds measured, clear, and observant, through the pragmatic lens for hvac in Tucson, AZ.',
  writing_instructions: 'Write as Field Summit Dispatch: Favor plain comparisons, evidence order, and restrained claims that give readers room to decide, keep the pragmatic stance visible, and make Tucson, AZ feel specific without overloading copy with place names.',
  voice_seed: {
    sentence_length_band: { min: 8, max: 22, target_mean: 16, target_variance: 5 },
    formality: 3,
    signature_transitions: [
      'for day to day decisions, the working test is',
      'with that context, the choice often turns on',
      'in practical terms, the service angle is',
      'in local use, the useful distinction is',
      'on the ground, the better question is',
      'after the basics, the evidence points to',
      'from the reader side, the next point is'
    ],
    banned_transitions: [
      'worth noting, it goes without saying',
      'in a world where, the landscape is changing',
      'it is important to mention, this is a game changer',
      'at the end of the day, one must consider',
      'in conclusion, this solution unlocks',
      'moving forward, there are many factors',
      'needless to say, readers should remember'
    ],
    sensory_preference: 'tactile',
    clause_depth_target: 2
  },
  editorial_identity: {
    identity_id: 'ed-01',
    site_reason: 'Help Tucson homeowners compare cooling service.',
    topic_focus: 'Residential cooling repair and upkeep',
    research_method: 'Provider documentation and permit records',
    voice: 'Plain-spoken local explainer'
  }
};

const ajv = addFormats(new Ajv2020({ allErrors: true, strict: false }));
const validateBrief = ajv.compile(JSON.parse(fs.readFileSync(BRIEF_SCHEMA, 'utf8')) as object);
const validateEvidence = ajv.compile(JSON.parse(fs.readFileSync(EVIDENCE_SCHEMA, 'utf8')) as object);

const readFixtureJson = (rel: string): unknown => JSON.parse(fs.readFileSync(path.join(FIXTURES, rel), 'utf8'));
const readBrief = (slug: string): Record<string, unknown> => readFixtureJson('briefs/' + slug + '.json') as Record<string, unknown>;
const readBody = (slug: string): string => fs.readFileSync(path.join(FIXTURES, 'bodies', slug + '.body.md'), 'utf8');
const readEvidence = (slug: string): Record<string, unknown> => readFixtureJson('evidence/' + slug + '.json') as Record<string, unknown>;

type RunResult = { code: number; stdout: string; stderr: string };
const lines: string[] = [];
const capture = (label: string, text: string): void => {
  lines.push('== ' + label + ' ==', text.trimEnd(), '');
};

function contentDir(repo: string, siteId: string): string {
  return path.join(repo, 'seo', 'satellite-network', NETWORK_ID, siteId, '04-content');
}

function writeFile(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}
const writeJson = (file: string, value: unknown): void => writeFile(file, JSON.stringify(value, null, 2) + '\n');

// Shape-valid chrome.json for the verify chrome gate: one nav label per
// section root of the site's sitemap. Every string embeds the site id like
// run-fixtures' chromeJsonFixture.
function chromeJsonFor(siteId: string, navLabels: Record<string, string>): Record<string, unknown> {
  return {
    _schema_version: '1.0.0',
    site_id: siteId,
    nav_routes: Object.keys(navLabels),
    nav_labels: navLabels,
    menu_label: 'Menu ' + siteId,
    not_found: { heading: 'Not found ' + siteId, body: 'Missing page copy for ' + siteId + '.', return_link: 'Return ' + siteId },
    footer_line: 'Footer line for ' + siteId + '.'
  };
}

// The final body exactly as assembly produces it: session body through the
// client-link injector, serialized and re-parsed so the leading newline lands
// like the page file.
function finalBodyOf(brief: Record<string, unknown>, sessionBody: string): string {
  const planPage: LinkPlanPage = {
    slug: brief.slug as string,
    page_kind: brief.page_kind as string,
    client_link: brief.client_link as LinkPlanPage['client_link'],
    cross_links: []
  };
  const linked = injectClientLink(sessionBody, planPage);
  if (linked.refusal !== null) throw new Error('fixture must place the client link: ' + brief.slug);
  return parseMarkdownDocument(serializeMarkdownDocument({ slug: planPage.slug }, '\n' + linked.body.trimStart())).body;
}

function judgmentsFor(body: string): AnchorJudgment[] {
  return bodyLinks(body).map((link, index) => ({
    anchor_text: link.anchor_text,
    target_url: link.target_url,
    verdict: 'YES',
    rationale: 'Anchor ' + index + ' fits the surrounding sentence.',
    session_id: 'session-1',
    tool_use_id: 'toolu-1'
  }));
}

// A mutated session body's evidence draft: judgments and judged hash recomputed
// over the mutated final body so claim checks (not the stale-hash gate) run.
function draftFor(brief: Record<string, unknown>, sessionBody: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const finalBody = finalBodyOf(brief, sessionBody);
  return {
    ...(readEvidence(brief.slug as string)),
    anchor_judgments_body_sha256: sha256(finalBody),
    anchor_judgments: judgmentsFor(finalBody),
    ...overrides
  };
}

async function assemble(root: string, briefPath: string, bodyPath: string): Promise<RunResult> {
  return runMain(assembleMain, [briefPath, bodyPath], { repoRoot: root });
}

// Shared mutation setup: write the mutated body plus a rebound evidence
// draft under a fresh content dir and run real assembly, no exit assertions.
async function assembleMutated(name: string, mutate: (body: string) => string, opts: { slug?: string; briefOverrides?: Record<string, unknown>; draftOverrides?: Record<string, unknown>; stale?: boolean } = {}): Promise<{ res: RunResult; dir: string; slug: string }> {
  const slug = opts.slug ?? TOPN_SLUG;
  const brief = { ...readBrief(slug), ...(opts.briefOverrides ?? {}) };
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'rol-neg-')));
  const dir = contentDir(root, REVIEW_SITE);
  const briefPath = path.join(dir, 'briefs', slug + '.json');
  const bodyPath = path.join(dir, 'bodies', slug + '.body.md');
  const mutated = mutate(readBody(slug));
  const draft = opts.stale === true
    ? readEvidence(slug) // bound to the unmutated body: stale-hash guard fires first
    : draftFor(brief, mutated, opts.draftOverrides ?? {});
  writeJson(briefPath, brief);
  writeFile(bodyPath, mutated);
  writeJson(path.join(dir, 'evidence', slug + '.json'), draft);
  const res = await assemble(root, briefPath, bodyPath);
  capture('neg ' + name + ' exit=' + res.code, res.stdout + res.stderr);
  return { res, dir, slug };
}

// Assemble a negative case: exit 1 with the named lowercase finding code and
// no page written.
async function expectAssemblyFailure(name: string, mutate: (body: string) => string, opts: { slug?: string; briefOverrides?: Record<string, unknown>; draftOverrides?: Record<string, unknown>; stale?: boolean } = {}): Promise<RunResult> {
  const { res, dir, slug } = await assembleMutated(name, mutate, opts);
  expect(res.code, name + ' stdout: ' + res.stdout).toBe(1);
  expect(res.stdout, name).toContain('ASSEMBLY_FINDING');
  expect(fs.existsSync(path.join(dir, 'pages', slug + '.md')), name + ' must not write a page').toBe(false);
  return res;
}

// Assemble an accepted case: exit 0, ASSEMBLY_OK, and the page file written.
async function expectAssemblyPass(name: string, mutate: (body: string) => string, opts: { slug?: string; briefOverrides?: Record<string, unknown>; draftOverrides?: Record<string, unknown> } = {}): Promise<{ res: RunResult; dir: string; slug: string }> {
  const { res, dir, slug } = await assembleMutated(name, mutate, opts);
  expect(res.code, name + ' stdout: ' + res.stdout).toBe(0);
  expect(res.stdout, name).toContain('ASSEMBLY_OK ' + slug);
  expect(fs.existsSync(path.join(dir, 'pages', slug + '.md')), name + ' must write a page').toBe(true);
  return { res, dir, slug };
}

// HTML helpers: strip scripts/styles (JSON-LD carries provider website URLs
// legitimately) then every tag, leaving reader-visible text.
function visibleText(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ');
}

// The real chrome emits a breadcrumb <ol> ahead of the body's ranked list,
// so the ranked items live in the page's last <ol>, not the first.
function orderedListItems(html: string): string[] {
  const matches = [...html.matchAll(/<ol[^>]*>([\s\S]*?)<\/ol>/g)];
  const match = matches[matches.length - 1];
  if (match === undefined) return [];
  return [...match[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((item) => item[1]);
}

const SITE_URL = 'https://tucsoncoolingscout.example';
const FIXTURE_PACKAGE = path.join(WORKTREE, '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1');
const SITE_DESIGN_DIR = path.join('05-design-system', 'site-design');

// Stage the committed site-1 package plus the two page-kind templates the
// e2e sitemaps need but site-1 does not declare (topn_list, article). The
// added files reuse the committed binding grammar, so the package stays a
// valid manifest_version 2 package.
function stageDesignPackage(siteRoot: string): void {
  fs.cpSync(FIXTURE_PACKAGE, path.join(siteRoot, SITE_DESIGN_DIR), { recursive: true });
  const manifestPath = path.join(siteRoot, SITE_DESIGN_DIR, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as { templates: Record<string, string> };
  manifest.templates.topn_list = 'templates/topn_list.html';
  manifest.templates.article = 'templates/article.html';
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  fs.writeFileSync(path.join(siteRoot, SITE_DESIGN_DIR, 'templates', 'topn_list.html'),
    '<main>{{page.title}}{{{body}}}{{site.name}}{{{items}}}</main>\n');
  fs.writeFileSync(path.join(siteRoot, SITE_DESIGN_DIR, 'templates', 'article.html'),
    '<main>{{page.title}}{{{body}}}{{site.name}}</main>\n');
  // The package render requires the home-display sidecar since 1.16.0.
  fs.writeFileSync(path.join(siteRoot, '04-content', 'home-display.json'),
    JSON.stringify({ schema_version: 1, headline: { text: 'Readable outbound links home', claims: [] }, lines: [] }) + '\n');
}

// The pooled renderPage entry point was retired by the package cutover; the
// supported boundary is renderSitePackage over the assembled site inputs and
// a hand-written package — the real emitter supplies head, chrome and body.
async function renderAssembled(repoRoot: string, siteId: string, urlPath: string): Promise<string> {
  const siteRoot = path.join(repoRoot, 'seo', 'satellite-network', NETWORK_ID, siteId);
  const { pages } = await renderSitePackage({
    siteId,
    siteRoot,
    siteUrl: SITE_URL,
    seed: null,
    rendererVersion: '1.12.0',
    prepare: false
  });
  const page = pages.find((entry) => entry.urlPath === urlPath);
  if (page === undefined) throw new Error('renderSitePackage produced no page for ' + urlPath);
  return page.html;
}

// One content-verify phase entry: the seo workspace selector plus the
// workspace state whose blueprint/binding/phase/index/entered_at identify
// the cycle verify gates on.
function seedPhaseEntry(root: string): void {
  writeFile(path.join(root, '.spec', 'orchestrator', 'state.md'), '---\nworkspace: seo\n---\n');
  const fields: Record<string, string> = {
    mode: 'blueprint',
    blueprint: 'satellite-network-v2',
    phase: 'content-verify',
    current_phase_index: '7',
    phase_entered_at: '1000',
    blueprint_bindings: '{"network_id":"' + NETWORK_ID + '"}',
    selected_extension_ids: '[]'
  };
  const lines = Object.entries(fields).map(([key, value]) => key + ': ' + value);
  writeFile(path.join(root, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md'),
    '---\n' + lines.join('\n') + '\n---\n\n# state\n');
  resetWorkspaceCache();
}

// research-worker-commands cutover: the research scripts refuse path
// arguments outside the project and spec roots, so the fixture repo lives
// inside a temp project root the env binds for the in-process runs.
function makeRepo(): { root: string; control: string; artifact: string } {
  const project = createTempProjectRoot('rol-e2e-');
  resetRepoRootCache();
  const root = project.root;
  const control = path.join(root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
  const artifact = path.join(root, 'seo/satellite-network', NETWORK_ID);
  fs.mkdirSync(control, { recursive: true });
  fs.mkdirSync(artifact, { recursive: true });
  // copy-judgment-bound: the copy gate binds its cycle to the content-verify
  // phase entry, so every fixture seeds the workspace state the entry read
  // resolves against.
  seedPhaseEntry(root);
  return { root, control, artifact };
}

describe('readable-outbound-links e2e', () => {
  test('AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green', async () => {
    const repo = makeRepo();
    writeJson(path.join(repo.control, 'satellite-network-config.json'), readFixtureJson('network-config.json'));
    writeJson(path.join(repo.control, 'ledger.json'), {
      _schema_version: '0.4.0',
      network_id: NETWORK_ID,
      config_hash: configHash(readFixtureJson('network-config.json')),
      current_state: 'live',
      created_at: '2026-09-01T00:00:00Z',
      updated_at: '2026-09-01T00:00:00Z',
      sites: [
        { site_id: REVIEW_SITE, site_type: 'review_or_comparison', current_state: 'live', artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/' + REVIEW_SITE, domain: { mode: 'new', name: 'tucsoncoolingscout.example', status: 'purchased' }, drip_state: 'pending', drip_last_run_ts: null, last_updated_at: '2026-09-01T00:00:00Z' },
        { site_id: INFO_SITE, site_type: 'info_or_blog', current_state: 'live', artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/' + INFO_SITE, domain: { mode: 'new', name: 'valleycoolingnotes.example', status: 'purchased' }, drip_state: 'pending', drip_last_run_ts: null, last_updated_at: '2026-09-01T00:00:00Z' }
      ],
      phase_log: [],
      drip_history: null,
      teardown: null,
      indexing: null,
      operator_intents: null,
      update_cycles: null
    });

    // Real build-providers over recorded observations -> dossier geography.
    // The dossier lands before the pools build: build-pools draws its provider
    // pool from the dossier the pipeline already wrote.
    const outputDir = path.join(repo.artifact, '00-network');
    const observations = readFixtureJson('provider-observations.json') as never;
    const config = readFixtureJson('network-config.json') as never;
    const dossier = buildProviders(observations, config, { minProviders: 8 });
    writeJson(path.join(outputDir, 'providers.json'), dossier);
    const geography = dossier.geographies[0];
    expect(geography.ranking.order).toEqual([
      'Sunrise Air',
      'Valley Comfort',
      'Saguaro Climate Care',
      'Catalina Air Works',
      'Rincon Heating and Cooling',
      'Desert Peak Mechanical',
      'Sentinel Peak HVAC',
      'Tortolita Comfort Systems'
    ]);
    expect(geography.providers.every((p) => p.google_business_profile !== null)).toBe(true);

    // Real build-pools over recorded probe outcomes, then the fit artifact its
    // --check requires, then the --check pass itself. The observations fixture
    // stages inside the project root: the out-of-root path would be refused.
    const stagedObservations = path.join(outputDir, 'pool-observations.json');
    fs.mkdirSync(outputDir, { recursive: true });
    fs.copyFileSync(path.join(FIXTURES, 'pool-observations.json'), stagedObservations);
    const out: string[] = [];
    const errs: string[] = [];
    const buildCode = await buildPoolsMain(['--network-config', path.join(repo.control, 'satellite-network-config.json'), '--observations', stagedObservations, '--output-dir', outputDir], (c) => out.push(c), (c) => errs.push(c));
    capture('build-pools exit=' + buildCode, errs.join('') + out.join(''));
    expect(buildCode, errs.join('')).toBe(0);
    writeBoundOwnership(path.join(repo.control, 'satellite-network-config.json'), outputDir);
    await seedDrawnAboutTitles(path.join(repo.control, 'satellite-network-config.json'), outputDir);
    await writeAllEligible(path.join(repo.control, 'satellite-network-config.json'), outputDir, path.join(repo.control, 'ledger.json'), '2026-09-26T00:00:00Z');
    const checkCode = await buildPoolsMain(['--network-config', path.join(repo.control, 'satellite-network-config.json'), '--output-dir', outputDir, '--check', '--pages', 'plan'], (c) => out.push(c), (c) => errs.push(c));
    capture('build-pools --check exit=' + checkCode, errs.join('') + out.slice(-3).join(''));
    expect(checkCode).toBe(0);
    const citations = JSON.parse(fs.readFileSync(path.join(outputDir, 'citations.json'), 'utf8')) as { citations: { url: string; title: string }[] };
    expect(citations.citations.map((c) => c.title)).toEqual(['Coil Cleaning Basics', 'Refrigerant Handling Rules', 'Duct Sealing Guide', 'Thermostat Placement Rules']);

    // Brief fixtures validate against page-brief.schema.json and stand in for prep.
    for (const slug of [TOPN_SLUG, ARTICLE_SLUG]) {
      const brief = readBrief(slug);
      expect(validateBrief(brief), slug + ': ' + JSON.stringify(validateBrief.errors)).toBe(true);
    }
    // The checked-in provider_context is exactly what build-providers produced.
    expect(readBrief(TOPN_SLUG).provider_context).toEqual(geography);
    expect(readBrief(TOPN_SLUG).planned_topn_slug).toBe(TOPN_SLUG);

    // Assemble both pages with checked-in bodies and evidence drafts.
    for (const [siteId, slug] of [[REVIEW_SITE, TOPN_SLUG], [INFO_SITE, ARTICLE_SLUG]] as const) {
      const dir = contentDir(repo.root, siteId);
      const briefPath = path.join(dir, 'briefs', slug + '.json');
      writeJson(briefPath, readBrief(slug));
      const bodyPath = path.join(dir, 'bodies', slug + '.body.md');
      writeFile(bodyPath, readBody(slug));
      const draft = readEvidence(slug);
      expect(validateEvidence(draft), slug + ' draft: ' + JSON.stringify(validateEvidence.errors)).toBe(true);
      writeJson(path.join(dir, 'evidence', slug + '.json'), draft);
      const res = await assemble(repo.root, briefPath, bodyPath);
      capture('assemble ' + slug + ' exit=' + res.code, res.stdout + res.stderr);
      expect(res.code, slug + ': ' + res.stdout + res.stderr).toBe(0);
      expect(res.stdout).toContain('ASSEMBLY_OK ' + slug);
      expect(fs.existsSync(path.join(dir, 'pages', slug + '.md'))).toBe(true);
    }

    // Weave manifests mirror finalize-network output (D8: anchors parsed from
    // the body), then the real verify-network gate reruns the checks. The
    // link plans mirror write-network-link-plan output: the review site
    // carries its client link on the ranked top-N page, the info site on its
    // body-linked article page.
    for (const [siteId, slug, kind, clientPosition, placement] of [[REVIEW_SITE, TOPN_SLUG, 'topn_list', 'footer', 'rank'], [INFO_SITE, ARTICLE_SLUG, 'article', 'body', 'home']] as const) {
      const dir = contentDir(repo.root, siteId);
      const siteRoot = path.dirname(dir);
      // Writer-valid sitemap (arch-differentiate-satellite-anatomy/data/sitemap.schema.json):
      // one home page plus the woven page under it. A top-N page under home is a section root.
      writeJson(path.join(siteRoot, '03-ia', 'sitemap.json'), {
        _schema_version: '0.1.0',
        site_id: siteId,
        site_type: kind === 'topn_list' ? 'review_or_comparison' : 'info_or_blog',
        niche: 'hvac',
        geography: { city: 'Tucson', region: 'AZ', country: 'US' },
        seed: 'seed',
        pages: [
          { url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: 'Home ' + siteId, depth: 0 },
          {
            url_path: '/' + slug,
            slug,
            page_kind: kind,
            parent_url_path: '/',
            display_title: 'Page ' + siteId,
            depth: 1,
            ...(kind === 'topn_list' ? { providers: geography.ranking.order } : {})
          },
          // The package renderer requires a contact page and its nested
          // thank_you route on every sitemap (CONTACT_PAGE_MISSING). The
          // staged package is the committed site-1 bundle, drawn 'split_message'.
          { url_path: '/contact', slug: 'contact', page_kind: 'contact', parent_url_path: '/', display_title: 'Contact ' + siteId, depth: 1, contact_pair: { field_profile: 'split_message', layout: 'two-column' } },
          { url_path: '/contact/thank-you', slug: 'contact-thank-you', page_kind: 'thank_you', parent_url_path: '/contact', display_title: 'Thank you ' + siteId, depth: 2 }
        ]
      });
      writeJson(path.join(siteRoot, '01-persona', 'persona.json'), PERSONA);
      // The package renderer loads schema.json and a markdown body for every
      // sitemap route (home included), then validates the design package.
      writeJson(path.join(siteRoot, '02-schema', 'schema.json'), {
        _schema_version: '1.0.0',
        pages: {
          home: { payload: [] },
          [slug]: { payload: readFixtureJson('schema-payloads/' + slug + '.json') },
          contact: { payload: [] },
          'contact-thank-you': { payload: [] }
        }
      });
      writeFile(path.join(dir, 'pages', 'home.md'), [
        '---',
        'slug: home',
        'kind: home',
        'url_path: /',
        'title: Home ' + siteId,
        'meta_description: Home page for ' + siteId,
        '---',
        '',
        'Welcome to ' + siteId + '.'
      ].join('\n'));
      writeFile(path.join(dir, 'pages', 'contact.md'), [
        '---',
        'slug: contact',
        'kind: contact',
        'url_path: /contact',
        'title: Contact ' + siteId,
        'meta_description: Contact ' + siteId,
        '---',
        '',
        'Get in touch with ' + siteId + '.'
      ].join('\n'));
      writeFile(path.join(dir, 'pages', 'contact-thank-you.md'), [
        '---',
        'slug: contact-thank-you',
        'kind: thank_you',
        'url_path: /contact/thank-you',
        'title: Thank you ' + siteId,
        'meta_description: Thanks for contacting ' + siteId,
        '---',
        '',
        'Thanks for reaching out.'
      ].join('\n'));
      stageDesignPackage(siteRoot);
      writeJson(path.join(dir, 'chrome.json'), chromeJsonFor(siteId, kind === 'topn_list' ? { ['/' + slug]: 'Top picks ' + siteId } : {}));
      writeJson(path.join(dir, 'link-plan.json'), {
        schema_version: '0.2.0',
        site_id: siteId,
        mode: 'production',
        generated_at: '2026-09-26T00:00:00Z',
        client_url: CLIENT_URL,
        site_placement: placement,
        ...(placement === 'rank' ? { rank_topn_slug: TOPN_SLUG } : {}),
        total_pages: 1,
        anchor_summary: { branded: 1, partial_match: 0, naked: 0, exact_match: 0 },
        pages: [{
          slug,
          page_kind: kind,
          client_link: { url: CLIENT_URL, anchor_type: 'branded', anchor_text: 'Sunrise Air', position: 'body' },
          cross_links: []
        }]
      });
      const doc = parseMarkdownDocument(fs.readFileSync(path.join(dir, 'pages', slug + '.md'), 'utf8'));
      const bodyHash = sha256(doc.body);
      const draft = readEvidence(slug);
      const brief = readBrief(slug);
      const dilutors = (brief.dilutors as { url: string; title: string }[]).map((d) => ({
        kind: 'dilutor',
        anchor_text: bodyLinks(doc.body).find((l) => l.target_url === d.url)?.anchor_text ?? d.title,
        anchor_type: 'dilutor',
        target_url: d.url,
        position: 'dilutor'
      }));
      writeJson(path.join(dir, 'weave-manifest.json'), {
        _schema_version: '1.0.0',
        site_id: siteId,
        placed_dilutor_urls: dilutors.map((d) => ({ site_id: siteId, page_slug: slug, url: d.target_url, iso_timestamp: '2026-09-26T00:00:00Z' })),
        pages: [{
          slug,
          kind,
          generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu-1', body_sha256: bodyHash },
          links: [{ kind: 'client', anchor_text: 'Sunrise Air', anchor_type: 'branded', target_url: CLIENT_URL, position: clientPosition }, ...dilutors],
          anchor_judgments_body_sha256: bodyHash,
          anchor_judgments: draft.anchor_judgments
        }]
      });
    }
    const handoffPath = path.join(repo.control, 'verify', 'handoff.json');
    writeJson(handoffPath, {
      $schema: 'handoff-v1',
      id: 'gate-rol-e2e',
      phase: 'content-verify',
      blueprint: 'satellite-network-v2',
      outputs: { log_path: '/.spec/workspaces/seo/satellite-network/' + NETWORK_ID + '/verify/verify.log' }
    });
    const runOpts = { repoRoot: repo.root, specRoot: path.join(repo.root, '.spec') };
    const runVerify = async (): ReturnType<typeof runMain> => {
      const first = await runMain(verifyMain, [NETWORK_ID, handoffPath], runOpts);
      // The gate accepts only behind a bound copy verdict: a MISSING/STALE
      // exit gets one hand-written pass verdict bound to the collected
      // evidence hash and one rerun.
      if (first.code !== 0 && /VERIFY_COPY_VERDICT_(MISSING|STALE|INVALID)/.test(first.stderr)) {
        const evidencePath = path.join(repo.artifact, '00-network', 'copy-evidence.json');
        const doc = JSON.parse(fs.readFileSync(evidencePath, 'utf8')) as { evidence_sha256?: string };
        writeJson(path.join(repo.artifact, '00-network', 'copy-verdict.json'), {
          _schema_version: '1.0.0',
          verdict: 'pass',
          bound_evidence_sha256: doc.evidence_sha256,
          provenance: 'hand-written',
          findings: []
        });
        return runMain(verifyMain, [NETWORK_ID, handoffPath], runOpts);
      }
      return first;
    };
    const verify = await runVerify();
    capture('verify-network exit=' + verify.code, verify.stdout + verify.stderr);
    expect(verify.code, verify.stderr).toBe(0);
    const repairs = JSON.parse(fs.readFileSync(path.join(repo.control, 'verify', 'gate-rol-e2e', 'repairs.json'), 'utf8')) as { repairs: unknown[] };
    expect(repairs.repairs).toEqual([]);

    // Positive render assertions on the assembled pages (AC5.1 + AC5.3).
    const topnHtml = await renderAssembled(repo.root, REVIEW_SITE, '/' + TOPN_SLUG);
    capture('render ' + TOPN_SLUG, topnHtml);
    expect(topnHtml).toContain('href="' + DILUTOR_REVIEW + '"');
    expect(topnHtml).toContain('>HVAC maintenance guide<');
    expect(topnHtml).toContain('href="' + GBP_SUNRISE + '"');
    expect(topnHtml).toContain('href="' + GBP_VALLEY + '"');
    expect(topnHtml).toContain('desertpeakmechanical.example');
    expect(topnHtml).not.toContain('href="https://desertpeakmechanical.example');
    const items = orderedListItems(topnHtml);
    expect(items.length).toBe(3);
    expect(items[0]).toContain('href="' + CLIENT_URL + '"');
    for (const item of items.slice(1)) {
      expect(item).not.toContain('href=');
    }
    const topnVisible = visibleText(topnHtml);
    expect(topnVisible).not.toMatch(/https?:\/\//);
    const jsonLdMatch = topnHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(jsonLdMatch).not.toBeNull();
    const graph = (JSON.parse((jsonLdMatch as RegExpMatchArray)[1]) as { '@graph': { '@type'?: string; url?: string }[] })['@graph'];
    const businessUrls = graph.filter((node) => node['@type'] === 'LocalBusiness').map((node) => node.url);
    expect(businessUrls).toEqual(['https://sunriseair.example/', 'https://valleycomfort.example/', 'https://desertpeakmechanical.example/']);

    const articleHtml = await renderAssembled(repo.root, INFO_SITE, '/' + ARTICLE_SLUG);
    capture('render ' + ARTICLE_SLUG, articleHtml);
    expect(articleHtml).toContain('href="' + DILUTOR_INFO + '"');
    expect(articleHtml).toContain('>seasonal service checklist<');
    expect(articleHtml).toContain('href="' + CLIENT_URL + '"');
    expect(visibleText(articleHtml)).not.toMatch(/https?:\/\//);
  });

  test('AC5.2 a raw URL in prose assembles and stays plain text', async () => {
    const { dir } = await expectAssemblyPass('raw-url', (body) => 'Field notes live at https://notes.example/hvac-log in plain view.\n\n' + body);
    // satellite-writer-contract: the address lands on the page as text; no
    // link is created and no finding fires.
    const pageBody = parseMarkdownDocument(fs.readFileSync(path.join(dir, 'pages', TOPN_SLUG + '.md'), 'utf8')).body;
    expect(pageBody).toContain('https://notes.example/hvac-log');
    expect(bodyLinks(pageBody).some((link) => link.target_url === 'https://notes.example/hvac-log')).toBe(false);
  });

  test('AC5.2 a URL inside a code span assembles', async () => {
    const tick = String.fromCharCode(96);
    const { res } = await expectAssemblyPass('code-span-url', (body) => 'Check ' + tick + 'https://notes.example/hvac-log' + tick + ' before quoting.\n\n' + body);
    expect(res.stdout).not.toContain('raw_url_in_text');
  });

  test('AC5.2 linking a provider website fails outbound_link_unplanned', async () => {
    // provider-site-citations: the exact-host veto is deleted; a provider-site
    // link under an anchor naming no provider is an unplanned outbound link.
    const res = await expectAssemblyFailure('provider-website-link', (body) => body.replace('This page draws on', 'Hours sit on [the company site](https://valleycomfort.example/). This page draws on'));
    expect(res.stdout).toContain('outbound_link_unplanned: https://valleycomfort.example/');
  });

  test('AC5.2 a provider profile link inside a rank item assembles', async () => {
    // satellite-writer-contract: a recorded provider profile link is approved
    // for the page, so it may stand inside a numbered rank item.
    const { res } = await expectAssemblyPass('rank-item-profile-link', (body) => body.replace('3. Saguaro Climate Care sits at a 4.5 rating', '3. [Saguaro Climate Care](' + GBP_SAGUARO + ') sits at a 4.5 rating'));
    expect(res.stdout).not.toContain('rank_item_link_forbidden');
  });

  test('AC5.2 an assigned dilutor link inside a rank item assembles', async () => {
    // The recorded dilutor moves from the intro paragraph into rank item 3.
    const { res } = await expectAssemblyPass('rank-item-dilutor-link', (body) =>
      body
        .replace('the [HVAC maintenance guide](https://energy.example/coil-cleaning) and reads', 'the HVAC maintenance guide and reads')
        .replace('3. Saguaro Climate Care sits at a 4.5 rating', '3. Saguaro Climate Care sits at a 4.5 rating; see [HVAC maintenance guide](https://energy.example/coil-cleaning)'));
    expect(res.stdout).not.toContain('rank_item_link_forbidden');
  });

  test('AC5.2 a client link in a later rank item fails client_link_misplaced', async () => {
    const res = await expectAssemblyFailure('client-link-item-2', (body) => body.replace('2. Valley Comfort posts', '2. Valley Comfort posts ([Sunrise Air](https://sunriseair.example/))'));
    expect(res.stdout).toContain('client_link_misplaced: rank item 2');
  });

  test('AC5.2 the item-1 client link fails client_link_misplaced on a non-planned top-N page (QK-O1)', async () => {
    for (const planned_topn_slug of ['other-tucson-topn', null]) {
      const res = await expectAssemblyFailure('client-link-nonplanned-' + String(planned_topn_slug), (body) => body, { briefOverrides: { planned_topn_slug } });
      expect(res.stdout).toContain('client_link_misplaced: rank item 1');
    }
  });

  test('AC5.2 a shared number bound to the wrong provider fails claim_binding_wrong_provider', async () => {
    // 431 is the dossier review count for both Valley Comfort and Desert Peak
    // Mechanical. Rebinding the Valley-attributed sentence to Desert Peak while
    // Desert Peak keeps no profile coverage on the page isolates the wrong
    // provider: its binding is GBP-form but no Desert Peak profile line exists.
    const desertPeak431: ClaimBinding = {
      claim: 'Desert Peak count',
      provider: 'Desert Peak Mechanical',
      dossier_ref: { kind: 'google_review_count', key: 'google_review_count' },
      source_url: 'https://www.google.com/maps/place/Desert-Peak-Mechanical-Tucson',
      observed_at: OBS
    };
    const bindings = (readEvidence(TOPN_SLUG).claim_bindings as ClaimBinding[]).map((binding) =>
      binding.provider === 'Valley Comfort' && binding.dossier_ref.kind === 'google_review_count' ? desertPeak431 : binding
    );
    const res = await expectAssemblyFailure('wrong-provider-shared-431', (body) => body, { draftOverrides: { claim_bindings: bindings } });
    expect(res.stdout).toContain('claim_binding_wrong_provider: 431');
  });

  test('AC5.2 a generic Google search URL as a profile fails PROVIDERS_GBP_INVALID', () => {
    const mutated = JSON.parse(JSON.stringify(readFixtureJson('provider-observations.json'))) as { observations: { name: string; google_business_profile: { value: string; source_url: string; observed_at: string } | null }[] };
    mutated.observations[0].google_business_profile = {
      value: 'https://www.google.com/search?q=sunrise+air+tucson',
      source_url: 'https://profiles.example/sunrise-air',
      observed_at: OBS
    };
    try {
      buildProviders(mutated, readFixtureJson('network-config.json') as never, { minProviders: 3 });
      expect.unreachable('buildProviders must reject a generic search URL profile');
    } catch (error) {
      expect((error as Error).message).toContain('PROVIDERS_GBP_INVALID');
      expect((error as Error).message).toContain('Sunrise Air');
    }
    const dossier = buildProviders(readFixtureJson('provider-observations.json') as never, readFixtureJson('network-config.json') as never, { minProviders: 3 });
    dossier.geographies[0].providers[0].google_business_profile = { value: 'https://www.google.com/search?q=sunrise+air+tucson', source_url: 'https://profiles.example/sunrise-air', observed_at: OBS };
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rol-gbp-')), 'providers.json');
    writeJson(file, dossier);
    expect(() => loadProvidersDossier(file)).toThrow(/PROVIDERS_GBP_INVALID/);
  });

  test('AC5.2 a body edit after evidence binding fails the stale-hash gate', async () => {
    const res = await expectAssemblyFailure('stale-hash', (body) => body + '\nOne more sentence about coil fins.\n', { stale: true });
    expect(res.stdout).toContain('anchor_judgment_body_mismatch');
    expect(res.stdout).not.toContain('claim_binding');
    expect(res.stdout).not.toContain('outbound_link_unplanned');
  });
});

// AC5.4: every captured step output lands in one file under os.tmpdir() and the
// test prints the path.
afterAll(() => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'readable-outbound-links-e2e-')), 'stdout.txt');
  fs.writeFileSync(file, lines.join('\n') + '\n');
  console.log('e2e stdout file: ' + file);
});
