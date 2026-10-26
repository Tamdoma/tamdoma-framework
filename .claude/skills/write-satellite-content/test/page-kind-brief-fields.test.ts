import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { main as prepMain } from '../scripts/prepare-briefs';
import { runMain } from './run-in-process';
import { writeDirectionForSite } from './direction-fixture';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const SKILL_DIR = path.join(WORKTREE, '.claude/skills/write-satellite-content');
const BATCH_SKILL = path.join(WORKTREE, '.claude/skills/write-satellite-batch/SKILL.md');
const SCHEMA_PATH = path.join(SKILL_DIR, 'data/page-brief.schema.json');
const INJECT = path.join(WORKTREE, '.claude/skills/_shared/scripts/inject-context.ts');
const FIXTURE_CONFIG = path.join(
  WORKTREE,
  '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'
);
const NETWORK_ID = 'brief-fields-2026-01';
const SITE_ID = 'site-1';

// Built by concatenation so this file never matches its own absence scan.
const RETIRED_LITERALS: string[] = [
  'persona_prompt' + '_fragment',
  'banned_word' + '_prompt_fragment',
  'persona' + '_path',
  'target_word' + '_count_band',
  'page_kind' + '_anatomy',
  'banned' + '_token',
];

interface BriefSchema {
  properties: {
    editorial_identity: { properties: Record<string, unknown> };
    supplied_facts: { properties: Record<string, unknown> };
  };
}

const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8')) as BriefSchema;

function markdownFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? markdownFiles(full) : entry.name.endsWith('.md') ? [full] : [];
  });
}

function allFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? allFiles(full) : [full];
  });
}

describe('page-kind subroutines read only brief fields', () => {
  test('(a) every editorial_identity.<x> and supplied_facts.<x> named in subroutines is a schema property', () => {
    const objects: [string, Record<string, unknown>][] = [
      ['editorial_identity', schema.properties.editorial_identity.properties],
      ['supplied_facts', schema.properties.supplied_facts.properties],
    ];
    const named: { file: string; object: string; field: string }[] = [];
    for (const file of markdownFiles(path.join(SKILL_DIR, 'subroutines'))) {
      const text = fs.readFileSync(file, 'utf8');
      for (const [object] of objects) {
        for (const match of text.matchAll(new RegExp(object + '\\.(\\w+)', 'g'))) {
          named.push({ file: path.basename(file), object, field: match[1] });
        }
      }
    }
    expect(named.length).toBeGreaterThan(0);
    const unknownFields = named.filter(
      ({ object, field }) => !(field in (objects.find(([name]) => name === object) as [string, Record<string, unknown>])[1])
    );
    expect(unknownFields).toEqual([]);
  });

  test('(b) no retired field name appears in subroutines, kit or the batch skill', () => {
    const files = [
      ...allFiles(path.join(SKILL_DIR, 'subroutines')),
      ...allFiles(path.join(SKILL_DIR, 'kit')),
      BATCH_SKILL,
    ];
    const hits = files.flatMap((file) => {
      const text = fs.readFileSync(file, 'utf8');
      return RETIRED_LITERALS.filter((literal) => text.includes(literal)).map(
        (literal) => path.relative(WORKTREE, file) + ': ' + literal
      );
    });
    expect(hits).toEqual([]);
  });
});

describe('create handoff over a real prepared brief', () => {
  const tmpRoots: string[] = [];
  afterEach(() => {
    while (tmpRoots.length > 0) fs.rmSync(tmpRoots.pop()!, { recursive: true, force: true });
  });

  function writeJson(file: string, value: unknown): void {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
  }

  // Seed shape copied from prepare-briefs.test.ts: one info_or_blog site, three pages, no providers.
  function seedRepo(): string {
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'brief-fields-')));
    tmpRoots.push(root);
    const control = path.join(root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
    const artifact = path.join(root, 'seo/satellite-network', NETWORK_ID);
    writeJson(path.join(root, '.claude/skills/_shared/constants/batch-slot-pool.json'), {
      session_max_claims: 5,
      groups: [
        { name: 'opus', model: 'claude-opus-5-5', effort: 'medium', members: ['meta-batch-slot-1'], capacity: 5 },
        { name: 'sonnet', model: 'claude-sonnet-5-5', effort: 'high', members: ['meta-batch-slot-6'], capacity: 5 },
      ],
    });
    fs.mkdirSync(path.join(root, '.claude/skills/write-satellite-batch'), { recursive: true });
    fs.writeFileSync(
      path.join(root, '.claude/skills/write-satellite-batch/SKILL.md'),
      '---\nname: write-satellite-batch\ndescription: "Fixture batch worker"\nmodel: claude-sonnet-5-5\neffort: high\nargument-kind: handoff\noutput-type: log\n---\n\n# write-satellite-batch\n'
    );

    const template = JSON.parse(fs.readFileSync(FIXTURE_CONFIG, 'utf8')) as Record<string, unknown>;
    const siteTemplate = (template.sites as Record<string, unknown>[])[0];
    writeJson(path.join(control, 'satellite-network-config.json'), {
      ...template,
      network_id: NETWORK_ID,
      sites: [{
        ...siteTemplate,
        site_id: SITE_ID,
        target_city: 'Tucson',
        region: 'AZ',
        domain: { mode: 'new', preferred_name: 'site1.example' },
      }],
      per_site_overrides: [],
    });
    writeJson(path.join(control, 'ledger.json'), {
      _schema_version: '0.4.0',
      network_id: NETWORK_ID,
      config_hash: 'confighash',
      current_state: 'live',
      created_at: '2026-09-01T00:00:00Z',
      updated_at: '2026-09-01T00:00:00Z',
      sites: [{
        site_id: SITE_ID,
        site_type: 'info_or_blog',
        current_state: 'live',
        artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/' + SITE_ID,
        domain: { mode: 'new', name: 'site1.example', status: 'purchased' },
        drip_state: 'pending',
        drip_last_run_ts: null,
        last_updated_at: '2026-09-01T00:00:00Z',
      }],
      phase_log: [],
      drip_history: null,
      teardown: null,
      indexing: null,
      operator_intents: null,
      update_cycles: null,
    });

    const slugs = ['page-01', 'page-02', 'page-03'];
    // Kinds valid for info_or_blog (arch-differentiate-satellite-anatomy/data/sitemap.schema.json).
    const kinds = ['article', 'home', 'topic_hub'];
    const site = path.join(artifact, SITE_ID);
    // Writer-valid persona (arch-define-entity/data/persona.schema.json 1.1.0).
    writeJson(path.join(site, '01-persona/persona.json'), {
      _schema_version: '1.1.0',
      persona_id: '4bac4a58ea96d8ba',
      business_name: 'Field Summit Dispatch',
      brand_archetype: 'pragmatic',
      temperament: 'neutral',
      tone_of_voice: 'Field Summit Dispatch sounds measured, clear, and observant, through the pragmatic lens for plumbing in Tucson, AZ.',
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
          'from the reader side, the next point is',
        ],
        banned_transitions: [
          'worth noting, it goes without saying',
          'in a world where, the landscape is changing',
          'it is important to mention, this is a game changer',
          'at the end of the day, one must consider',
          'in conclusion, this solution unlocks',
          'moving forward, there are many factors',
          'needless to say, readers should remember',
        ],
        sensory_preference: 'tactile',
        clause_depth_target: 2,
      },
      editorial_identity: {
        identity_id: 'ed-01',
        site_reason: 'Help Tucson homeowners compare plumbing work.',
        topic_focus: 'Residential plumbing repair and maintenance',
        research_method: 'Permit records and provider documentation',
        voice: 'Plain-spoken local explainer',
      },
    });
    writeJson(path.join(site, '02-schema/schema.json'), { pages: {} });
    writeJson(path.join(site, '03-ia/sitemap.json'), {
      _schema_version: '0.1.0',
      site_id: SITE_ID,
      site_type: 'info_or_blog',
      niche: 'plumbing',
      geography: { city: 'Tucson', region: 'AZ', country: 'US' },
      seed: 'seed',
      pages: slugs.map((slug, i) => kinds[i] === 'home'
        ? { url_path: '/', slug, page_kind: kinds[i], parent_url_path: null, display_title: 'Page ' + (i + 1), depth: 0 }
        : { url_path: '/' + slug, slug, page_kind: kinds[i], parent_url_path: '/', display_title: 'Page ' + (i + 1), depth: 1 }),
    });
    writeJson(path.join(site, '04-content/link-plan.json'), {
      schema_version: '0.2.0',
      site_id: SITE_ID,
      mode: 'production',
      generated_at: '2026-09-01T00:00:00Z',
      client_url: 'https://client.example/',
      site_placement: 'footer',
      total_pages: slugs.length,
      anchor_summary: { branded: 1, partial_match: 0, naked: 0, exact_match: 0 },
      pages: slugs.map((slug, i) => ({
        slug,
        page_kind: kinds[i],
        client_link: { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client Home', position: 'footer' },
        cross_links: [],
      })),
    });
    writeJson(path.join(site, '04-content/dilutors.json'), {
      schema_version: '0.1.0',
      site_id: SITE_ID,
      mode: 'production',
      generated_at: '2026-09-01T00:00:00Z',
      dilutor_count_range: { min: 1, max: 1 },
      pages: slugs.map((slug) => ({
        slug,
        dilutors: [{ url: 'https://dilutor.example/drain-care', title: 'Drain Care Basics', source: 'fresh', verified_at: '2026-09-01T00:00:00Z' }],
      })),
    });

    const pools = path.join(artifact, '00-network/pools');
    fs.mkdirSync(path.join(pools, 'slug-pools'), { recursive: true });
    writeJson(path.join(pools, 'name-topics.json'), { topics: ['Drain Notes', 'Pipe Guides'] });
    writeJson(path.join(pools, 'qa-questions.json'), {
      questions: [{ question: 'Why does water hammer happen?', slug: 'why-does-water-hammer-happen', group: 'Pipes' }],
    });
    writeJson(path.join(pools, 'qa-topics.json'), { topics: ['Pipe Repair'] });
    writeJson(path.join(pools, 'neighborhoods/tucson-az.json'), { neighborhoods: ['Downtown', 'Midtown', 'Northside', 'Oldtown'] });
    writeJson(path.join(pools, 'qa-geo-scopes/tucson-az.json'), { scopes: ['Citywide', 'Central'] });
    writeJson(path.join(pools, 'page-records.json'), { _schema_version: '1.0.0', records: [], sources: [] });
    writeJson(path.join(artifact, '00-network/providers.json'), {
      _schema_version: '1.0.0',
      network_id: NETWORK_ID,
      active: false,
      client: { name: 'Client Co', website: 'https://client.example/' },
      geographies: [],
    });
    writeDirectionForSite(artifact, SITE_ID);
    return root;
  }

  function run(root: string, args: string[]): { code: number; stdout: string; stderr: string } {
    const proc = Bun.spawnSync({
      cmd: [process.execPath, ...args],
      cwd: root,
      env: { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec') },
      stdout: 'pipe',
      stderr: 'pipe',
    });
    return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
  }

  test('(c) the prepared brief and the injected writer context carry no ban list', async () => {
    const root = seedRepo();
    const prep = await runMain(prepMain, [NETWORK_ID], {
      repoRoot: root,
      specRoot: path.join(root, '.spec'),
    });
    expect(prep.code, prep.stderr + prep.stdout).toBe(0);

    const briefPath = path.join(root, 'seo/satellite-network', NETWORK_ID, SITE_ID, '04-content/briefs/page-01.json');
    const briefText = fs.readFileSync(briefPath, 'utf8');
    expect(briefText).not.toContain('banned' + '_tokens');

    const handoffDir = path.join(root, '.spec/workspaces/seo/satellite-network', NETWORK_ID, 'content-handoffs/round-1');
    const handoffs = fs.readdirSync(handoffDir).filter((f) => f.endsWith('.json'));
    expect(handoffs.length).toBeGreaterThan(0);
    const render = run(root, [INJECT, 'write-satellite-batch', path.join(handoffDir, handoffs[0])]);
    expect(render.code, render.stderr).toBe(0);
    expect(render.stdout).toContain('## Writing brief');
    expect(render.stdout).not.toContain('banned' + '_tokens');
    expect(render.stdout).not.toMatch(/banned[ _-]?tokens?\b/i);
    expect(render.stdout).not.toMatch(/avoid these banned/i);
  });
});

describe('dilutor-fit criterion 7: topic_cluster dilutor_link_count comes from the brief', () => {
  test('page-kind-topic_cluster.md states the brief dilutors[] length, not a hard-coded range', () => {
    const templatePath = path.join(SKILL_DIR, 'subroutines/targeted/page-kind-topic_cluster.md');
    const text = fs.readFileSync(templatePath, 'utf8');
    const countLine = text.split('\n').find((line) => line.includes('dilutor_link_count'));
    expect(countLine, 'the file should name dilutor_link_count').not.toBeUndefined();
    expect(countLine, 'the count should come from the brief').toContain("the length of the brief's");
    expect(countLine, 'the count should not carry a hard-coded range').not.toMatch(/\d+-\d+/);
  });
});
