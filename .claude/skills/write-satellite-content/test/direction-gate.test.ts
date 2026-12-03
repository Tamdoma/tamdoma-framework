// editorial-direction criteria 1 and 7: the prep gate
// `editorial-direction-complete` loads every affected site's
// 04-content/editorial-direction.json, refuses a schema failure, a missing
// kind and a cross-site intent-sequence collision with one DIRECTION_INVALID
// line each naming site (and kind), and on an update cycle checks only the
// affected site while prepare-briefs leaves the read-only site's briefs
// byte-identical. Gate command is the same line prep.md instructs and the
// verification-gates entry runs; prep is the real script through runMain.

import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { main as prepareBriefsMain } from '../scripts/prepare-briefs';
import { runMain } from './run-in-process';
import { defaultDirection, writeDirection, writeDirectionForSite } from './direction-fixture';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const SKILL_DIR = path.join(WORKTREE, '.claude/skills/write-satellite-content');
const GATE_SCRIPT = path.join(SKILL_DIR, 'scripts/check-editorial-direction.ts');
const GATES_FILE = path.join(SKILL_DIR, 'verification-gates.json');
const FIXTURE_CONFIG = path.join(
  WORKTREE,
  '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'
);
const NETWORK_ID = 'direction-gate-2026-01';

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

function writeFile(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function makeRepo(siteIds: string[]): RepoFixture {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'direction-gate-')));
  tmpRoots.push(root);
  const control = path.join(root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
  const artifact = path.join(root, 'seo/satellite-network', NETWORK_ID);
  fs.mkdirSync(control, { recursive: true });
  fs.mkdirSync(artifact, { recursive: true });
  // The criterion-7 case runs real prepare-briefs; its spawned batch-lane
  // resolves REPO via git.
  Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root });
  writeJson(path.join(root, '.claude/skills/_shared/constants/batch-slot-pool.json'), {
    session_max_claims: 5,
    groups: [
      { name: 'opus', model: 'claude-opus-5-5', effort: 'medium', members: ['meta-batch-slot-1'], capacity: 5 },
      { name: 'sonnet', model: 'claude-sonnet-5-5', effort: 'high', members: ['meta-batch-slot-6'], capacity: 5 }
    ]
  });
  writeFile(path.join(root, '.claude/skills/write-satellite-batch/SKILL.md'),
    '---\nname: write-satellite-batch\ndescription: "Fixture batch worker"\nmodel: claude-sonnet-5-5\neffort: high\nargument-kind: handoff\noutput-type: log\n---\n\n# write-satellite-batch\n');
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
      region: 'AZ',
      domain: { mode: 'new', preferred_name: id.replace('-', '') + '.example' }
    })),
    per_site_overrides: []
  });
  const repo: RepoFixture = { root, control, artifact, configPath };
  for (const siteId of siteIds) writePrepInputs(repo, siteId);
  return repo;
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
      site_type: 'info_or_blog',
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

function updateCycle(sites: Record<string, { state: 'open' | 'deployed' | 'discarded'; ideas?: unknown[] }>): unknown[] {
  return [{
    cycle_id: 'cycle-1',
    opened_at: '2026-09-02T00:00:00Z',
    sites: Object.entries(sites).map(([site_id, entry]) => ({
      site_id,
      state: entry.state,
      suggestions_sha256: hash('suggestions-' + site_id),
      baseline_revision: hash('rev-' + site_id),
      baseline_dist_tree_hash: hash('dist-' + site_id),
      ideas: entry.ideas ?? []
    })),
    gate_intent: null
  }];
}

function writeSitemap(
  repo: RepoFixture,
  siteId: string,
  titles: readonly [string, string, string] = ['Home', 'About', 'Page One'],
  extraPages: readonly { slug: string; page_kind: string; display_title: string }[] = []
): void {
  writeJson(path.join(repo.artifact, siteId, '03-ia/sitemap.json'), {
    _schema_version: '0.1.0',
    site_id: siteId,
    site_type: 'info_or_blog',
    niche: 'plumbing',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: 'seed',
    pages: [
      { url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: titles[0], depth: 0 },
      { url_path: '/about', slug: 'about', page_kind: 'about', parent_url_path: '/', display_title: titles[1], depth: 1 },
      { url_path: '/page-01', slug: 'page-01', page_kind: 'article', parent_url_path: '/', display_title: titles[2], depth: 1 },
      ...extraPages.map((page) => ({
        url_path: '/' + page.slug,
        slug: page.slug,
        page_kind: page.page_kind,
        parent_url_path: '/',
        display_title: page.display_title,
        depth: 1
      }))
    ]
  });
}

// brief-direction-kinds: the contact and thank_you pair every real
// info_or_blog sitemap carries, added through writeSitemap's extraPages.
const CONTACT_THANK_YOU: readonly { slug: string; page_kind: string; display_title: string }[] = [
  { slug: 'contact', page_kind: 'contact', display_title: 'Contact' },
  { slug: 'thank-you', page_kind: 'thank_you', display_title: 'Thank You' }
];

// Persona fields the brief now carries; schema 1.1.0 requires them anyway.
const PERSONA = {
  _schema_version: '1.1.0',
  persona_id: '4bac4a58ea96d8ba',
  business_name: 'Tucson Plumbing Notes',
  brand_archetype: 'editorial',
  temperament: 'warm',
  tone_of_voice: 'Tucson Plumbing Notes sounds measured and plain.',
  writing_instructions: 'Write as Tucson Plumbing Notes: favor grounded explanations, steady sentences and concrete local detail over sales language.',
  voice_seed: {
    sentence_length_band: { min: 8, max: 22, target_mean: 14, target_variance: 4 },
    formality: 3,
    signature_transitions: ['in practice', 'on that front', 'worth noting', 'in the end', 'as it happens'],
    banned_transitions: ['needless to say', 'it goes without saying', 'as a matter of fact', 'in this day and age', 'at the end of the day'],
    sensory_preference: 'visual',
    clause_depth_target: 2
  },
  editorial_identity: {
    identity_id: 'ed-01',
    site_reason: 'Help Tucson homeowners compare plumbing work.',
    topic_focus: 'Residential plumbing repair and maintenance',
    research_method: 'Permit records and provider documentation',
    voice: 'Plain-spoken local explainer'
  }
};

// The rest of what prepare-briefs needs per site (link plan, dilutors, pools,
// providers), kept in this file so criterion 7 runs the real prep.
function writePrepInputs(repo: RepoFixture, siteId: string): void {
  writeJson(path.join(repo.artifact, siteId, '01-persona/persona.json'), PERSONA);
  writeJson(path.join(repo.artifact, siteId, '02-schema/schema.json'), { pages: {} });
  writeJson(path.join(repo.artifact, siteId, '04-content/link-plan.json'), {
    schema_version: '0.2.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-09-01T00:00:00Z',
    client_url: 'https://client.example/',
    site_placement: 'footer',
    total_pages: 3,
    anchor_summary: { branded: 3, partial_match: 0, naked: 0, exact_match: 0 },
    pages: ['home', 'about', 'page-01'].map((slug) => ({
      slug,
      page_kind: slug === 'home' ? 'home' : slug,
      client_link: { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client Home', position: 'footer' },
      cross_links: []
    }))
  });
  writeJson(path.join(repo.artifact, siteId, '04-content/dilutors.json'), {
    schema_version: '0.1.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-09-01T00:00:00Z',
    dilutor_count_range: { min: 1, max: 1 },
    pages: ['home', 'about', 'page-01'].map((slug) => ({
      slug,
      dilutors: [{ url: 'https://dilutor.example/' + slug, title: 'Dilutor ' + slug, source: 'fresh', verified_at: '2026-09-01T00:00:00Z' }]
    }))
  });
  writeJson(path.join(repo.artifact, '00-network/providers.json'), {
    _schema_version: '1.0.0',
    network_id: NETWORK_ID,
    active: false,
    client: { name: 'Client Co', website: 'https://client.example/' },
    geographies: []
  });
}

function writePools(repo: RepoFixture): void {
  const pools = path.join(repo.artifact, '00-network/pools');
  fs.mkdirSync(path.join(pools, 'slug-pools'), { recursive: true });
  writeJson(path.join(pools, 'name-topics.json'), { topics: ['Drain Notes'] });
  writeJson(path.join(pools, 'qa-questions.json'), {
    questions: [{ question: 'Why does water hammer happen?', slug: 'why-does-water-hammer-happen', group: 'Pipes' }]
  });
  writeJson(path.join(pools, 'qa-topics.json'), { topics: ['Pipe Repair'] });
  writeJson(path.join(pools, 'neighborhoods/tucson-az.json'), { neighborhoods: ['Downtown', 'Midtown'] });
  writeJson(path.join(pools, 'qa-geo-scopes/tucson-az.json'), { scopes: ['Citywide'] });
  writeJson(path.join(pools, 'page-records.json'), { _schema_version: '1.0.0', records: [], sources: [] });
}

function runGate(repo: RepoFixture): { code: number; output: string } {
  const proc = Bun.spawnSync([process.execPath, GATE_SCRIPT, repo.configPath, repo.artifact, NETWORK_ID], {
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

function refuseFact(output: string, siteId: string, index: number, noun: string): void {
  const lines: string[] = output.split('\n').filter((line) =>
    line.includes('site=' + siteId) && line.includes('required_facts/' + index) && line.includes(noun)
  );
  expect(lines, output).toHaveLength(1);
  expect(lines[0]).toContain('DIRECTION_UNLANDABLE_FACT');
  expect(lines[0]).toMatch(/operator.*geography\.service_area/i);
}

describe('editorial-direction required facts', () => {
  test('prep refuses an unlandable fact before publishing writer inputs', async () => {
    const repo: RepoFixture = makeRepo(['site-2']);
    writePools(repo);
    writeLedger(repo, ['site-2'], null);
    writeSitemap(repo, 'site-2', ['notes from North Fulton', 'About', 'Page One']);
    writeDirectionForSite(repo.artifact, 'site-2', { required_facts: ['The site covers North Fulton readers.'] });

    const prep = await runMain(prepareBriefsMain, [NETWORK_ID], {
      repoRoot: repo.root,
      specRoot: path.join(repo.root, '.spec')
    });
    const output: string = prep.stdout + prep.stderr;
    expect(prep.code, output).toBe(1);
    refuseFact(output, 'site-2', 0, 'North Fulton');
    expect(fs.existsSync(path.join(repo.artifact, 'site-2/04-content/briefs'))).toBe(false);
    expect(fs.existsSync(path.join(repo.artifact, '_batch-assignments.yaml'))).toBe(false);
    expect(fs.existsSync(path.join(repo.control, 'content-handoffs'))).toBe(false);
  });

  test('refuses a name sourced on only part of the sitemap', () => {
    const repo: RepoFixture = makeRepo(['site-2']);
    writeLedger(repo, ['site-2'], null);
    writeSitemap(repo, 'site-2', ['notes from North Fulton', 'About', 'Page One']);
    writeDirectionForSite(repo.artifact, 'site-2', { required_facts: ['The site covers North Fulton readers.'] });
    const refused = runGate(repo);
    expect(refused.code, refused.output).toBe(1);
    refuseFact(refused.output, 'site-2', 0, 'North Fulton');
    expect(fs.existsSync(path.join(repo.artifact, 'site-2/04-content/briefs'))).toBe(false);
    expect(fs.existsSync(path.join(repo.artifact, '_batch-assignments.yaml'))).toBe(false);

    writeDirectionForSite(repo.artifact, 'site-2', { required_facts: [] });
    const cleared = runGate(repo);
    expect(cleared.code, cleared.output).toBe(0);
  });

  test('refuses a name every sitemap page allows when a pending article lacks it', () => {
    const repo: RepoFixture = makeRepo(['site-2']);
    writeSitemap(repo, 'site-2', ['notes from North Fulton', 'coverage of North Fulton', 'guides for North Fulton']);
    const fact = 'The site covers North Fulton readers.';
    writeDirectionForSite(repo.artifact, 'site-2', { required_facts: [fact] });
    writeLedger(repo, ['site-2'], null);
    const sitemapOnly = runGate(repo);
    expect(sitemapOnly.code, sitemapOnly.output).toBe(0);

    writeLedger(repo, ['site-2'], updateCycle({
      'site-2': {
        state: 'open',
        ideas: [{
          idea: {
            kind: 'new_article', idea_id: 'fresh', slug: 'fresh-article', page_kind: 'article',
            subject: 'drain repair', title: 'a guide to drain repair', group: 'Pipes', rationale: 'fresh'
          },
          outcome: { status: 'pending' },
          planned_slug: null
        }]
      }
    }));
    const refused = runGate(repo);
    expect(refused.code, refused.output).toBe(1);
    refuseFact(refused.output, 'site-2', 0, 'North Fulton');

    writeDirectionForSite(repo.artifact, 'site-2', { required_facts: [] });
    const cleared = runGate(repo);
    expect(cleared.code, cleared.output).toBe(0);
  });

  test('reports each missing noun for each fact without borrowing another site list', () => {
    const repo: RepoFixture = makeRepo(['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    for (const siteId of ['site-1', 'site-2']) writeSitemap(repo, siteId);
    const config = JSON.parse(fs.readFileSync(repo.configPath, 'utf8')) as Record<string, unknown>;
    writeJson(repo.configPath, {
      ...config,
      per_site_overrides: [{ site_id: 'site-1', overrides: { target_city: 'Mountain Park' } }]
    });
    writeDirectionForSite(repo.artifact, 'site-1', { required_facts: ['Coverage includes Mountain Park readers.'] });
    writeDirectionForSite(repo.artifact, 'site-2', {
      required_facts: ['Coverage includes Mountain Park and Pine Ridge readers.', 'The desk serves Mountain Park residents.']
    });
    const refused = runGate(repo);
    expect(refused.code, refused.output).toBe(1);
    refuseFact(refused.output, 'site-2', 0, 'Mountain Park');
    refuseFact(refused.output, 'site-2', 0, 'Pine Ridge');
    refuseFact(refused.output, 'site-2', 1, 'Mountain Park');
    expect(refused.output).not.toContain('site=site-1');

    writeDirectionForSite(repo.artifact, 'site-2', { required_facts: [] });
    const cleared = runGate(repo);
    expect(cleared.code, cleared.output).toBe(0);
  });

  test('allows the client, effective target city and an operator-added service-area region', () => {
    const repo: RepoFixture = makeRepo(['site-2']);
    writeLedger(repo, ['site-2'], null);
    writeSitemap(repo, 'site-2');
    const config = JSON.parse(fs.readFileSync(repo.configPath, 'utf8')) as { geography: { service_area: string[] } };
    const effectiveConfig = {
      ...config,
      per_site_overrides: [{ site_id: 'site-2', overrides: { target_city: 'Mesa Verde' } }]
    };
    writeJson(repo.configPath, effectiveConfig);
    writeDirectionForSite(repo.artifact, 'site-2', {
      required_facts: ['The partner is Client Co for repairs', 'The guide serves Mesa Verde readers', 'The guide includes North Fulton readers']
    });
    const missingRegion = runGate(repo);
    expect(missingRegion.code, missingRegion.output).toBe(1);
    refuseFact(missingRegion.output, 'site-2', 2, 'North Fulton');

    writeJson(repo.configPath, {
      ...effectiveConfig,
      geography: { ...config.geography, service_area: [...config.geography.service_area, 'North Fulton'] }
    });
    const allowed = runGate(repo);
    expect(allowed.code, allowed.output).toBe(0);
  });

  test('allows a noun backed by each planned page and uses the effective pending slug', () => {
    const siteId = 'site-2';
    const repo: RepoFixture = makeRepo([siteId]);
    writeSitemap(repo, siteId, ['notes from North Fulton', 'About', 'Page One']);
    writeDirectionForSite(repo.artifact, siteId, { required_facts: ['The site covers North Fulton readers.'] });
    writeLedger(repo, [siteId], updateCycle({
      [siteId]: {
        state: 'open',
        ideas: [
          {
            idea: {
              kind: 'new_article', idea_id: 'fresh', slug: 'suggested-article', page_kind: 'article',
              subject: 'drain repair', title: 'a guide to drain repair', group: 'Pipes', rationale: 'fresh'
            },
            outcome: { status: 'pending' }, planned_slug: 'planned-article'
          },
          {
            idea: {
              kind: 'new_article', idea_id: 'removed', slug: 'removed', page_kind: 'article',
              subject: 'drain repair', title: 'an unused title', group: 'Pipes', rationale: 'duplicate'
            },
            outcome: { status: 'rejected', reason: 'TITLE_COLLISION', detail: 'duplicate' }, planned_slug: null
          },
          {
            idea: {
              kind: 'dilutor_refresh', idea_id: 'choice', replace_url: 'https://old.example/',
              candidate_urls: ['https://new.example/']
            },
            outcome: { status: 'pending' }, planned_slug: null
          }
        ]
      }
    }));
    const dilutorsPath = path.join(repo.artifact, siteId, '04-content/dilutors.json');
    const dilutors = JSON.parse(fs.readFileSync(dilutorsPath, 'utf8')) as {
      pages: { slug: string; dilutors: { title: string }[] }[];
    };
    writeJson(dilutorsPath, {
      ...dilutors,
      pages: dilutors.pages.map((page) => page.slug === 'about'
        ? { ...page, dilutors: page.dilutors.map((dilutor) => ({ ...dilutor, title: 'guide to North Fulton' })) }
        : page)
    });
    writeJson(path.join(repo.artifact, '00-network/citations.json'), [
      { url: 'https://dilutor.example/page-01', title: 'drain repair', publisher: 'North Fulton' }
    ]);
    const stamp = '2026-09-01T00:00:00Z';
    const digest: string = hash('facts');
    writeJson(path.join(repo.artifact, '00-network/topic-facts.json'), {
      _schema_version: '1.0.0', network_id: NETWORK_ID, generated_at: stamp,
      binding: { config_sha256: digest, pages_sha256: digest, citations_sha256: digest, captures_sha256: digest },
      pages: [{
        site_id: siteId, slug: 'planned-article', page_kind: 'article', display_title: 'a guide to drain repair',
        facts: [{
          id: digest.slice(0, 16), excerpt: 'a local repair note', source_url: 'https://topic.example/',
          publisher: 'North Fulton', observed_at: stamp, capture_sha256: digest
        }]
      }]
    });
    const allowed = runGate(repo);
    expect(allowed.code, allowed.output).toBe(0);
  });
});

describe('editorial-direction-complete gate', () => {
  test('a direction covering every used kind per affected site exits 0', () => {
    const repo = makeRepo(['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    for (const siteId of ['site-1', 'site-2']) {
      writeSitemap(repo, siteId);
      writeDirectionForSite(repo.artifact, siteId);
    }
    const r = runGate(repo);
    expect(r.code, r.output).toBe(0);
  });

  test('a kind the sitemap uses missing from section_intents fails naming site and kind', () => {
    const repo = makeRepo(['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    for (const siteId of ['site-1', 'site-2']) writeSitemap(repo, siteId);
    writeDirectionForSite(repo.artifact, 'site-1');
    const short = defaultDirection('site-2', ['home', 'article']);
    writeDirection(repo.artifact, 'site-2', short);
    const r = runGate(repo);
    expect(r.code, r.output).toBe(1);
    expect(r.output).toContain('DIRECTION_INVALID');
    expect(r.output).toContain('site-2');
    expect(r.output).toContain('about');
    expect(r.output).not.toContain('site-1');
  });

  test('two sites sharing a kind\'s intent sequence after normalization fails naming site and kind', () => {
    const repo = makeRepo(['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    for (const siteId of ['site-1', 'site-2']) writeSitemap(repo, siteId);
    writeDirectionForSite(repo.artifact, 'site-1');
    // The same article sequence as site-1's default, with case and whitespace
    // drift: normalization must still catch the collision.
    const site1 = defaultDirection('site-1', ['home', 'about', 'article']);
    const drifted = site1.section_intents.article.map((intent) => ' ' + intent.toUpperCase() + '  ');
    const collided = defaultDirection('site-2', ['home', 'about', 'article'], {
      section_intents: {
        home: ['open on the reader problem home poses for site-2'],
        about: ['about intents unique to site-2'],
        article: drifted
      }
    });
    writeDirection(repo.artifact, 'site-2', collided);
    const r = runGate(repo);
    expect(r.code, r.output).toBe(1);
    expect(r.output).toContain('DIRECTION_INVALID');
    expect(r.output).toContain('article');
    expect(r.output).toContain('site-1');
    expect(r.output).toContain('site-2');
  });

  test('a missing file fails; a schema-invalid file fails naming its field', () => {
    const repo = makeRepo(['site-1', 'site-2', 'site-3']);
    writeLedger(repo, ['site-1', 'site-2', 'site-3'], null);
    for (const siteId of ['site-1', 'site-2', 'site-3']) writeSitemap(repo, siteId);
    writeDirectionForSite(repo.artifact, 'site-1');
    writeJson(path.join(repo.artifact, 'site-3', '04-content/editorial-direction.json'), {
      _schema_version: '1.0.0',
      site_id: 'site-3',
      reader_purpose: 'A reader purpose.',
      required_facts: [],
      section_intents: { home: [], about: ['x'], article: ['y'] }
    });
    const r = runGate(repo);
    expect(r.code, r.output).toBe(1);
    expect(r.output).toContain('DIRECTION_MISSING');
    expect(r.output).toContain('site-2');
    expect(r.output).toContain('site-3');
    expect(r.output).toContain('section_intents');
  });

  // Criterion 7: an update cycle checks only the open site, the built
  // (deployed) site's direction and briefs are read-only context for the
  // direction step, and prep leaves its stored briefs byte-identical.
  test('update cycle: unaffected site is skipped by the gate and prep leaves its briefs unchanged', async () => {
    const repo = makeRepo(['site-1', 'site-2']);
    writePools(repo);
    for (const siteId of ['site-1', 'site-2']) {
      writeSitemap(repo, siteId);
    }
    // site-1 is built: stored briefs on disk and no direction file.
    const briefDir = path.join(repo.artifact, 'site-1', '04-content', 'briefs');
    writeJson(path.join(briefDir, 'home.json'), { _schema_version: '1.0.0', site_id: 'site-1', slug: 'home' });
    const briefBytesBefore = fs.readFileSync(path.join(briefDir, 'home.json'), 'utf8');
    writeDirectionForSite(repo.artifact, 'site-2');
    writeLedger(repo, ['site-1', 'site-2'], updateCycle({
      'site-1': { state: 'deployed' },
      // An open site with no pending ideas produces no briefs; one pending
      // new_article is what the direction slice must reach.
      'site-2': {
        state: 'open',
        ideas: [{
          idea: {
            kind: 'new_article',
            idea_id: 'idea-1',
            slug: 'page-02',
            page_kind: 'article',
            subject: 'site-2 update subject',
            title: 'Page Two',
            group: 'Pipes',
            rationale: 'fresh'
          },
          outcome: { status: 'pending' },
          planned_slug: null
        }]
      }
    }));
    const r = runGate(repo);
    expect(r.code, r.output).toBe(0);

    const prep = await runMain(prepareBriefsMain, [NETWORK_ID], {
      repoRoot: repo.root,
      specRoot: path.join(repo.root, '.spec')
    });
    expect(prep.code, prep.stderr + prep.stdout).toBe(0);
    expect(fs.readFileSync(path.join(briefDir, 'home.json'), 'utf8')).toBe(briefBytesBefore);
    // The open site's new-article brief carries its direction.
    const brief = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-2', '04-content', 'briefs', 'page-02.json'), 'utf8')
    ) as { direction: { reader_purpose: string } };
    expect(brief.direction.reader_purpose).toContain('site-2');
  });

  test('verification-gates.json binds the gate to the prep route as blocking', () => {
    const doc = JSON.parse(fs.readFileSync(GATES_FILE, 'utf8')) as { gates: Record<string, unknown>[] };
    const gate = doc.gates.find((entry) => entry.id === 'editorial-direction-complete');
    if (!gate) throw new Error('editorial-direction-complete gate missing from verification-gates.json');
    expect(gate.routes).toEqual(['prep']);
    expect(gate.blocking).toBe(true);
    expect(gate.script).toBe('scripts/check-editorial-direction.ts');
    expect(gate.args).toEqual(['${network_config_path}', '${network_root}', '${network_id}']);
  });
});

// brief-direction-kinds criteria 1-3 (#1004): contact and thank_you join the
// dilutor_choice skip. Direction files holding no contact or thank_you
// intents pass the gate and their briefs carry no direction key; legacy
// files still holding those intents pass even when two sites share them
// byte for byte; required-fact landability ignores the two kinds' pages.
describe('brief-direction-kinds', () => {
  const readBrief = (repo: RepoFixture, siteId: string, slug: string): Record<string, unknown> =>
    JSON.parse(fs.readFileSync(path.join(repo.artifact, siteId, '04-content/briefs', slug + '.json'), 'utf8')) as Record<string, unknown>;

  // Criterion 1: the gate passes a direction that holds no contact or
  // thank_you intents, prep writes briefs for every sitemap page, the two
  // kinds' briefs carry no direction key and every other kind's brief still
  // carries its direction slice. Red at base: the gate requires an entry
  // for every kind the sitemap uses (DIRECTION_INVALID section_intents/contact)
  // and page-brief splices direction into every brief.
  test('direction without contact or thank_you intents passes the gate; those briefs carry no direction', async () => {
    const repo = makeRepo(['site-1']);
    writePools(repo);
    writeLedger(repo, ['site-1'], null);
    writeSitemap(repo, 'site-1', ['Home', 'About', 'Page One'], CONTACT_THANK_YOU);
    const direction = defaultDirection('site-1', ['home', 'about', 'article']);
    writeDirection(repo.artifact, 'site-1', direction);

    const gate = runGate(repo);
    expect(gate.code, gate.output).toBe(0);

    const prep = await runMain(prepareBriefsMain, [NETWORK_ID], {
      repoRoot: repo.root,
      specRoot: path.join(repo.root, '.spec')
    });
    expect(prep.code, prep.stderr + prep.stdout).toBe(0);

    for (const slug of ['contact', 'thank-you']) {
      const brief = readBrief(repo, 'site-1', slug);
      expect(brief.page_kind, slug + ' brief exists').toBe(slug === 'contact' ? 'contact' : 'thank_you');
      expect('direction' in brief, slug + ' brief carries no direction key').toBe(false);
    }
    for (const [slug, kind] of [['home', 'home'], ['about', 'about'], ['page-01', 'article']] as const) {
      const brief = readBrief(repo, 'site-1', slug) as { direction?: { section_intents?: string[] } };
      expect(brief.direction?.section_intents, slug + ' brief keeps its direction slice').toEqual(
        direction.section_intents[kind]
      );
    }
  });

  // Criterion 2: a stored legacy file still holding contact and thank_you
  // intents passes the gate even when two sites share those lists verbatim,
  // and none of the stored intents reaches a brief. Red at base: the
  // collision loop refuses the identical contact and thank_you sequences.
  test('legacy stored contact and thank_you intents identical across two sites pass the gate and reach no brief', async () => {
    const repo = makeRepo(['site-1', 'site-2']);
    writePools(repo);
    writeLedger(repo, ['site-1', 'site-2'], null);
    const legacyContact = ['ask what happens after the reader sends the form', 'confirm the message arrives'];
    const legacyThankYou = ['confirm the message arrived', 'say what happens next'];
    for (const siteId of ['site-1', 'site-2']) {
      writeSitemap(repo, siteId, ['Home', 'About', 'Page One'], CONTACT_THANK_YOU);
      writeDirection(repo.artifact, siteId, defaultDirection(siteId, ['home', 'about', 'article'], {
        section_intents: {
          home: ['open on the reader problem home poses for ' + siteId],
          about: ['about intents unique to ' + siteId],
          article: ['article intents unique to ' + siteId],
          contact: [...legacyContact],
          thank_you: [...legacyThankYou]
        }
      }));
    }

    const gate = runGate(repo);
    expect(gate.code, gate.output).toBe(0);
    expect(gate.output).not.toContain('contact');
    expect(gate.output).not.toContain('thank_you');

    const prep = await runMain(prepareBriefsMain, [NETWORK_ID], {
      repoRoot: repo.root,
      specRoot: path.join(repo.root, '.spec')
    });
    expect(prep.code, prep.stderr + prep.stdout).toBe(0);

    for (const siteId of ['site-1', 'site-2']) {
      for (const slug of ['contact', 'thank-you']) {
        const brief = readBrief(repo, siteId, slug);
        expect('direction' in brief, siteId + '/' + slug + ' brief carries no direction key').toBe(false);
      }
    }
  });

  // Criterion 3: a required fact whose noun every page except the contact
  // and thank_you pages carries produces no DIRECTION_UNLANDABLE_FACT: the
  // two kinds stay out of the landability projection. Red at base: both
  // pages are projected, their titles lack the noun and the fact refuses.
  test('a fact every non-skipped page carries produces no DIRECTION_UNLANDABLE_FACT', () => {
    const repo = makeRepo(['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSitemap(repo, 'site-1', ['notes from North Fulton', 'coverage of North Fulton', 'guides for North Fulton'], CONTACT_THANK_YOU);
    writeDirectionForSite(repo.artifact, 'site-1', { required_facts: ['The site covers North Fulton readers.'] });

    const gate = runGate(repo);
    expect(gate.code, gate.output).toBe(0);
    expect(gate.output).not.toContain('DIRECTION_UNLANDABLE_FACT');
  });
});
